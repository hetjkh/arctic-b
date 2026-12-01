import bpy
from pathlib import Path
BLEND = Path(r"C:\Users\Admin\Downloads\the-unboxings\Arcticbase_Blender\Arcticbase_Studio_Updated.blend")
bpy.ops.wm.open_mainfile(filepath=str(BLEND))
for name in ["03 / smoked European oak","02 / anodized black","09 / brushed aluminum","08 / warm ivory","07 / saddle leather","16 / charcoal woven carpet"]:
    mat = bpy.data.materials.get(name)
    print("\n====", name, "====")
    for node in mat.node_tree.nodes:
        if node.type == "VALTORGB":
            els = node.color_ramp.elements
            print("ramp elements", len(els))
            for e in els:
                print(" ", e.position, list(e.color))
        if node.type == "TEX_IMAGE":
            print("TEX", node.image.name if node.image else None)
    # roughness linked source
    p = next(n for n in mat.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
    r = p.inputs["Roughness"]
    print("roughness linked", r.is_linked, "default", r.default_value)
    if r.is_linked:
        fn = r.links[0].from_node
        print(" from", fn.type, fn.name)
