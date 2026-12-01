import bpy
from pathlib import Path
BLEND = Path(r"C:\Users\Admin\Downloads\the-unboxings\Arcticbase_Blender\Arcticbase_Studio_Updated.blend")
bpy.ops.wm.open_mainfile(filepath=str(BLEND))
print("IMAGES", len(bpy.data.images))
for img in bpy.data.images:
    if img.name in {".", "Render Result", "Viewer Node"}: continue
    users = img.users
    print(f"IMG {img.name!r} size={getattr(img,'size',[0,0])[:]} users={users} packed={img.packed_file is not None}")
print("--- materials with TEX_IMAGE ---")
for mat in bpy.data.materials:
    if not mat.node_tree: continue
    imgs = []
    for n in mat.node_tree.nodes:
        if n.type=="TEX_IMAGE" and n.image:
            imgs.append(n.image.name)
    if imgs:
        print(mat.name, "->", imgs)
