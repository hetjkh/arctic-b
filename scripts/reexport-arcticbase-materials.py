"""
Open Arcticbase_Studio_Updated.blend, bake procedural Color Ramps / noise
into glTF-friendly Principled BSDF solid colors (keeping real image textures),
then export a GLB for the web app.
"""

from __future__ import annotations

import sys
from pathlib import Path

import bpy


BLEND = Path(r"C:\Users\Admin\Downloads\the-unboxings\Arcticbase_Blender\Arcticbase_Studio_Updated.blend")
OUT = Path(r"C:\Users\Admin\Downloads\wings-wheelss\public\models\arcticbase-studio.glb")


def find_principled(node_tree):
    if not node_tree:
        return None
    for node in node_tree.nodes:
        if node.type == "BSDF_PRINCIPLED":
            return node
    return None


def average_ramp_color(node):
    """Average Color Ramp stop colors (linear RGB)."""
    els = getattr(getattr(node, "color_ramp", None), "elements", None)
    if not els or len(els) == 0:
        return None
    r = g = b = a = 0.0
    n = 0
    for e in els:
        c = e.color
        r += c[0]
        g += c[1]
        b += c[2]
        a += c[3] if len(c) > 3 else 1.0
        n += 1
    return [r / n, g / n, b / n, a / n]


def resolve_socket_rgba(socket, depth=0):
    """Return (rgba, image_texture_node_or_None) for a shader socket."""
    if socket is None or depth > 12:
        return None, None

    if socket.is_linked:
        link = socket.links[0]
        from_node = link.from_node

        if from_node.type == "TEX_IMAGE" and from_node.image:
            return None, from_node

        if from_node.type == "RGB":
            return list(from_node.outputs[0].default_value), None

        if from_node.type == "VALTORGB":
            avg = average_ramp_color(from_node)
            if avg:
                return avg, None

        if from_node.type == "RGBTOBW":
            return resolve_socket_rgba(from_node.inputs[0], depth + 1)

        if from_node.type == "GAMMA":
            return resolve_socket_rgba(from_node.inputs[0], depth + 1)

        if from_node.type in {"HUE_SAT", "HUE_SATURATION"}:
            return resolve_socket_rgba(
                from_node.inputs.get("Color") or from_node.inputs[0], depth + 1
            )

        if from_node.type in {"MIX", "MIX_RGB"}:
            for key in ("B", "Color2", "A", "Color1"):
                inp = from_node.inputs.get(key)
                if inp is not None:
                    rgba, tex = resolve_socket_rgba(inp, depth + 1)
                    if rgba or tex:
                        return rgba, tex

        if from_node.type == "GROUP":
            # Prefer group Color / Base Color input defaults when linked through.
            for inp in from_node.inputs:
                if "color" in inp.name.lower() or "base" in inp.name.lower():
                    rgba, tex = resolve_socket_rgba(inp, depth + 1)
                    if rgba or tex:
                        return rgba, tex

        # Do NOT trust Color output default_value on procedural nodes (often 0.8 gray).

    try:
        val = list(socket.default_value)
        if len(val) >= 3:
            # Skip near-default gray unless nothing else is available upstream.
            return (val[:4] if len(val) >= 4 else val + [1.0]), None
    except Exception:
        pass

    return None, None


def is_default_gray(rgba):
    if not rgba or len(rgba) < 3:
        return True
    return all(abs(c - 0.8) < 0.02 for c in rgba[:3])


def unlink(socket):
    if socket is None:
        return
    for link in list(socket.links):
        socket.id_data.links.remove(link)


def ensure_output(node_tree, principled):
    out = None
    for node in node_tree.nodes:
        if node.type == "OUTPUT_MATERIAL":
            out = node
            break
    if out is None:
        out = node_tree.nodes.new("ShaderNodeOutputMaterial")
        out.location = (400, 0)
    for link in list(out.inputs["Surface"].links):
        node_tree.links.remove(link)
    node_tree.links.new(principled.outputs["BSDF"], out.inputs["Surface"])


def bake_material_for_gltf(mat):
    if not mat or not mat.use_nodes or not mat.node_tree:
        return "skip-no-nodes"

    tree = mat.node_tree
    principled = find_principled(tree)
    created = False
    if principled is None:
        principled = tree.nodes.new("ShaderNodeBsdfPrincipled")
        principled.location = (0, 0)
        created = True

    base_in = principled.inputs.get("Base Color")
    rgba, tex_node = resolve_socket_rgba(base_in)

    # Prefer real Blender viewport / diffuse when procedural resolved to default gray.
    dc = list(mat.diffuse_color)
    if rgba is None or is_default_gray(rgba):
        if not is_default_gray(dc):
            rgba = [dc[0], dc[1], dc[2], dc[3] if len(dc) > 3 else 1.0]

    if tex_node is not None:
        if not base_in.is_linked or base_in.links[0].from_node != tex_node:
            unlink(base_in)
            tree.links.new(tex_node.outputs.get("Color") or tex_node.outputs[0], base_in)
        # Still bake roughness / metallic scalars below.
        status = "kept-texture"
    else:
        unlink(base_in)
        if rgba is None:
            rgba = [dc[0], dc[1], dc[2], dc[3] if len(dc) > 3 else 1.0]
        base_in.default_value = (
            float(rgba[0]),
            float(rgba[1]),
            float(rgba[2]),
            float(rgba[3] if len(rgba) > 3 else 1.0),
        )
        mat.diffuse_color = base_in.default_value
        status = "created-principled" if created else "set-color"

    # Bake scalar Roughness / Metallic from linked procedural graphs.
    for key in ("Roughness", "Metallic", "Specular IOR Level", "IOR"):
        sock = principled.inputs.get(key)
        if sock is None or not sock.is_linked:
            continue
        from_node = sock.links[0].from_node
        # Keep image textures for roughness/metalness maps.
        if from_node.type == "TEX_IMAGE" and from_node.image:
            continue
        # Map Range / math / noise → keep the socket default (artists set it).
        value = float(sock.default_value)
        unlink(sock)
        sock.default_value = value

    # Drop procedural bump/normal (noise) — glTF can't keep it without baking.
    for key in ("Normal", "Coat Normal"):
        sock = principled.inputs.get(key)
        if sock is None or not sock.is_linked:
            continue
        from_node = sock.links[0].from_node
        if from_node.type == "TEX_IMAGE":
            continue
        # Normal Map node with image texture: keep if image-backed.
        if from_node.type == "NORMAL_MAP":
            color_in = from_node.inputs.get("Color")
            if color_in and color_in.is_linked and color_in.links[0].from_node.type == "TEX_IMAGE":
                continue
        unlink(sock)

    ensure_output(tree, principled)
    return status


def main():
    if not BLEND.exists():
        print(f"ERROR missing blend: {BLEND}", file=sys.stderr)
        sys.exit(1)

    OUT.parent.mkdir(parents=True, exist_ok=True)

    bpy.ops.wm.open_mainfile(filepath=str(BLEND))

    report = {"kept-texture": 0, "set-color": 0, "created-principled": 0, "skip-no-nodes": 0}
    samples = []
    for mat in bpy.data.materials:
        result = bake_material_for_gltf(mat)
        report[result] = report.get(result, 0) + 1
        if mat.name.startswith(("01 ", "02 ", "03 ", "07 ", "08 ", "09 ", "16 ")):
            p = find_principled(mat.node_tree) if mat.node_tree else None
            if p:
                c = list(p.inputs["Base Color"].default_value)
                samples.append(f"{mat.name} -> {[round(x, 4) for x in c]} rough={round(p.inputs['Roughness'].default_value, 3)}")

    print("material_fix", report)
    for s in samples:
        print("sample", s)

    bpy.ops.export_scene.gltf(
        filepath=str(OUT),
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="AUTO",
        export_animations=True,
        export_skins=True,
        export_morph=True,
        export_yup=True,
    )

    print(f"WROTE {OUT} bytes={OUT.stat().st_size}")


if __name__ == "__main__":
    main()
