import bpy
from pathlib import Path
BLEND = Path(r"C:\Users\Admin\Downloads\the-unboxings\Arcticbase_Blender\Arcticbase_Studio_Updated.blend")
bpy.ops.wm.open_mainfile(filepath=str(BLEND))
print("OBJECTS", len(bpy.data.objects))
keys = ("room","ROOM","NAV","nav","meet","Meet","collab","Collab","project","Project","lounge","Lab","lab","library","Library","services","Services","showcase","Showcase","people","People","blog","Blog","contact","Contact","entry","Entry","kitchen","Kitchen","office","Office","desk","Desk","exhibit","Exhibit","field","Field","zone","Zone","area","Area","camera","Camera","Empty")
for obj in bpy.data.objects:
    n = obj.name
    if any(k in n for k in keys) or obj.type in {"EMPTY","CAMERA"}:
        print(f"{obj.type:8} {n}")
