import bpy
from mathutils import Vector
from pathlib import Path
BLEND = Path(r"C:\Users\Admin\Downloads\the-unboxings\Arcticbase_Blender\Arcticbase_Studio_Updated.blend")
bpy.ops.wm.open_mainfile(filepath=str(BLEND))

# Building bounds for centering reference (same as web: center of visible building)
print("=== ALL CAMERAS ===")
for obj in sorted(bpy.data.objects, key=lambda o: o.name):
    if obj.type != "CAMERA":
        continue
    mw = obj.matrix_world
    loc = mw.translation
    # Camera looks down -Z in local space
    forward = mw.to_3x3() @ Vector((0, 0, -1))
    target = loc + forward.normalized() * 4.0
    print(
        f"CAM name={obj.name!r} "
        f"pos=({loc.x:.4f},{loc.y:.4f},{loc.z:.4f}) "
        f"fwd=({forward.x:.4f},{forward.y:.4f},{forward.z:.4f}) "
        f"look=({target.x:.4f},{target.y:.4f},{target.z:.4f})"
    )

# Landmark anchors for rooms (Blender Z-up)
landmarks = {
    "HOME": "CAM_HOME",
    "LAB": "CAM_LAB",
}
print("=== LANDMARK MESH CENTROIDS ===")
for name in [
    "Reception counter",
    "Lab workbench",
    "Lounge woven rug",
    "Project review table",
    "Meeting room identity",
    "Library shelf",
    "Mezzanine oak finish",
    "Entrance glass door left",
    "Gallery wall exhibition 0",
]:
    obj = bpy.data.objects.get(name)
    if not obj:
        print("missing", name)
        continue
    loc = obj.matrix_world.translation
    print(f"LM {name!r} ({loc.x:.3f},{loc.y:.3f},{loc.z:.3f})")

# Collection object average positions for the 7 nav rooms
print("=== COLLECTION AVERAGES (sample meshes) ===")
wanted = [
    "10 • HOME / welcome to the polar works",
    "11 • PEOPLE / open studio",
    "12 • SERVICES / working tools",
    "13 • SHOWCASE / field gallery",
    "14 • CONTACT / client suite",
    "15 • LAB / signal research",
    "16 • BLOG / editorial mezzanine",
]
for cname in wanted:
    col = bpy.data.collections.get(cname)
    if not col:
        # fuzzy
        col = next((c for c in bpy.data.collections if cname.split(" / ")[0] in c.name), None)
    if not col:
        print("missing col", cname)
        continue
    pts = []
    for obj in col.all_objects:
        if obj.type != "MESH":
            continue
        pts.append(obj.matrix_world.translation.copy())
        if len(pts) >= 80:
            break
    if not pts:
        print("empty", cname)
        continue
    avg = sum(pts, Vector()) / len(pts)
    print(f"COL {col.name!r} n={len(pts)} avg=({avg.x:.3f},{avg.y:.3f},{avg.z:.3f})")
