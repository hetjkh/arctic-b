import bpy, os, sys, json, time
stage=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'before'
s=bpy.context.scene
p=bpy.context.preferences.addons['cycles'].preferences
try:
    p.compute_device_type='OPTIX';p.get_devices()
    for d in p.devices:d.use=d.type=='OPTIX'
    s.cycles.device='GPU'
except Exception:s.cycles.device='CPU'
s.render.engine='CYCLES'
if '--eevee' in sys.argv:
    s.render.engine='BLENDER_EEVEE'
s.frame_set(1);s.camera=bpy.data.objects['CAM_HOME']
if '--preview-cull' in sys.argv:
    from bpy_extras.object_utils import world_to_camera_view
    from mathutils import Vector
    hidden=0
    for obj in s.objects:
        if obj.type not in {'MESH','CURVE','FONT'} or obj.hide_render:continue
        if max(obj.dimensions)>12:continue
        center=sum((obj.matrix_world@Vector(c) for c in obj.bound_box),Vector())/8
        if (center-s.camera.matrix_world.translation).length>12 and 'display' not in obj.name.lower():
            obj.hide_render=True;hidden+=1;continue
        projected=[world_to_camera_view(s,s.camera,obj.matrix_world@Vector(c)) for c in obj.bound_box]
        front=[p for p in projected if p.z>0]
        if not front or max(p.x for p in front)<-0.12 or min(p.x for p in front)>1.12 or max(p.y for p in front)<-0.12 or min(p.y for p in front)>1.12:
            obj.hide_render=True;hidden+=1
    print('Temporary comparison camera cull:',hidden,'off-camera objects skipped; source file is never saved',flush=True)
s.render.resolution_x=960;s.render.resolution_y=600;s.render.resolution_percentage=100
s.render.threads_mode='FIXED';s.render.threads=2
s.cycles.samples=64
s.cycles.use_denoising=True;s.cycles.adaptive_threshold=0.04 if stage=='before' else 0.025
# Limit only comparison-render texture working memory; do not save these temporary limits.
s.render.use_simplify=True;s.render.simplify_subdivision_render=1
s.cycles.texture_limit_render='1024'
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='8'
s.render.filepath=os.path.join(r'C:\Users\Admin\Downloads\wings-wheelss\.arcticbase-export\realism-20261126','blender-'+stage+'.png')
print('Starting',s.render.engine,stage,'camera comparison',flush=True)
start=time.time();bpy.ops.render.render(write_still=True)
open(s.render.filepath+'.json','w').write(json.dumps({'stage':stage,'engine':s.render.engine,'samples':s.cycles.samples,'device':s.cycles.device,'seconds':time.time()-start,'camera':s.camera.name,'comparisonOnly':True,'offCameraCull':'--preview-cull' in sys.argv,'textureLimit':1024,'subdivisionLimit':1}))
