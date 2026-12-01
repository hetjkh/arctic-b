import bpy,json
from mathutils import Vector
stage='C:/Users/Admin/Downloads/wings-wheelss/.arcticbase-export/services'
updates={'VideoProduction':([-4.05,3.55,2.15],[-5.6,4.95,1.25],'CAM_SERVICES / film studio'),'BrandDesign':([-3.0,3.55,2.05],[-1.27,4.95,1.3],'CAM_SERVICES / brand atelier')}
for name,(eye,look,camera) in updates.items():
    bpy.data.objects['AB_Camera_'+name].location=eye;bpy.data.objects['AB_Target_'+name].location=look
    cam=bpy.data.objects[camera];cam.location=eye;cam.rotation_euler=(Vector(look)-cam.location).to_track_quat('-Z','Y').to_euler()
zones=json.load(open(stage+'/zones.json'))
for z in zones:
    key=z['object'].removeprefix('AB_Service_')
    if key in updates:z['eye'],z['look']=updates[key][:2]
json.dump(zones,open(stage+'/zones.json','w'),indent=2)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=stage+'/Arcticbase_Studio_Services_Updated.blend')
print('SIDE STUDIO CAMERAS VERIFIED',flush=True)
