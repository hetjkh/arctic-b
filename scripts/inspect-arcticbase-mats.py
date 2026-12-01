import bpy
from pathlib import Path

BLEND = Path(r"C:\Users\Admin\Downloads\the-unboxings\Arcticbase_Blender\Arcticbase_Studio_Updated.blend")
bpy.ops.wm.open_mainfile(filepath=str(BLEND))

TARGETS = [
    "03 / smoked European oak",
    "02 / anodized black",
    "09 / brushed aluminum",
    "01 / graphite powdercoat",
    "16 / charcoal woven carpet",
    "07 / saddle leather",
    "08 / warm ivory",
    "04 / honed basalt concrete",
]

for name in TARGETS:
    mat = bpy.data.materials.get(name)
    print("\n====", name, "====")
    if not mat:
        print("MISSING")
        continue
    print("diffuse_color", list(mat.diffuse_color))
    if not mat.use_nodes or not mat.node_tree:
        print("no nodes")
        continue
    for node in mat.node_tree.nodes:
        print(f"NODE type={node.type} name={node.name}")
        if node.type == "TEX_IMAGE":
            print("  image=", getattr(node.image, "name", None))
        if node.type in {"RGB", "BSDF_PRINCIPLED", "MIX", "MIX_RGB", "GROUP", "VALTORGB", "HUE_SAT"}:
            for inp in node.inputs:
                if not hasattr(inp, "default_value"):
                    continue
                try:
                    val = list(inp.default_value)
                except Exception:
                    try:
                        val = inp.default_value
                    except Exception:
                        continue
                linked = bool(inp.is_linked)
                if linked or (isinstance(val, list) and len(val) >= 3):
                    print(f"  in[{inp.name}] linked={linked} default={val}")
            for out in node.outputs:
                if out.is_linked:
                    print(f"  out[{out.name}] -> {[l.to_node.name for l in out.links]}")
