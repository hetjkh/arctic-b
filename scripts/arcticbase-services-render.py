import bpy,os,sys
STAGE='C:/Users/Admin/Downloads/wings-wheelss/.arcticbase-export/services'
s=bpy.context.scene
# The original film has timeline camera markers. Override them only for QA;
# do not alter the saved tour or the neighbouring room cameras.
for m in s.timeline_markers:
    if m.camera:m.camera=None
for im in bpy.data.images:
    if im.source=='FILE' and not im.filepath and im.packed_file:
        im.filepath_raw=STAGE+'/'+im.name+'.png';im.file_format='PNG';im.save()
s.render.engine='CYCLES';s.cycles.samples=16;s.cycles.use_denoising=True
try:
    prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='OPTIX';prefs.get_devices()
    for d in prefs.devices:d.use=d.type=='OPTIX'
    s.cycles.device='GPU'
except Exception:s.cycles.device='CPU'
s.render.resolution_x=1100;s.render.resolution_y=780;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG'
for camera,file in [('CAM_SERVICES / arrival','blender-overview'),('CAM_SERVICES / film studio','blender-video'),('CAM_SERVICES / brand atelier','blender-brand')]:
    if '--overview' in sys.argv and file!='blender-overview':continue
    s.camera=bpy.data.objects[camera];s.render.filepath=STAGE+'/'+file+'.png';print('RENDER CAMERA',s.camera.name,list(s.camera.location),flush=True);bpy.ops.render.render(write_still=True)
print('SERVICES REVIEW COMPLETE',flush=True)
