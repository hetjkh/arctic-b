import bpy
from pathlib import Path
BLEND = Path(r"C:\Users\Admin\Downloads\the-unboxings\Arcticbase_Blender\Arcticbase_Studio_Updated.blend")
bpy.ops.wm.open_mainfile(filepath=str(BLEND))

print("=== COLLECTIONS ===")
for c in bpy.data.collections:
    print("COL", c.name, "objs", len(c.objects))

print("=== ROOMISH OBJECTS ===")
terms = ("NAV","ROOM","Room","room","Meet","meet","Collab","collab","Project","project",
         "Lounge","lounge","Library","library","Services","services","Showcase","showcase",
         "People","people","Blog","blog","Contact","contact","Lab ","LAB","Exhibit","exhibit",
         "Field","field","Entrance","entrance","Reception","reception","Kitchen","kitchen",
         "Workstation","workstation","Desk bay","bay","zone","Zone","AREA","Area",
         "HOME","SIGN","Sign","signage","Hanging","hanging","Mezzanine","mezzanine")
seen=set()
for obj in bpy.data.objects:
    n=obj.name
    if n in seen: continue
    if any(t in n for t in terms):
        seen.add(n)
        loc=tuple(round(v,3) for v in obj.matrix_world.translation)
        print(f"{obj.type:8} loc={loc} {n}")

print("=== CAMERAS ===")
for obj in bpy.data.objects:
    if obj.type=="CAMERA":
        loc=tuple(round(v,3) for v in obj.matrix_world.translation)
        print("CAM", loc, obj.name)
