import bpy,os,json,math,sys
from mathutils import Vector
ROOT='C:/Users/Admin/Downloads/wings-wheelss';STAGE=ROOT+'/.arcticbase-export/services'
S=bpy.context.scene
assert S.get('AB_services_version')
# The previous in-room character retained a double crouch from its old action.
# Preserve that source placement in an excluded collection and use a clean original Neon rig.
exec(compile(open(ROOT+'/scripts/arcticbase-six-neon.py',encoding='utf-8').read(),'helpers','exec'))
old=next(e for e in NEON if e['id']==2)
old['collection'].hide_render=True;old['collection'].hide_viewport=True
e=create(12);relax(e);seated(e,(-5.68,7.20,.023))
hand(e,'l',(-5.8,7.72,.85));hand(e,'r',(-5.46,7.72,.85))
e['root']['AB_service']='web'
report=json.load(open(STAGE+'/blender-validation.json'))
report['actors'][0]={'id':12,'root':e['root'].name,'service':'web','seated':True,'bounds':bounds(e)}
json.dump(report,open(STAGE+'/blender-validation.json','w'),indent=2)
for image in bpy.data.images:
    if image.name.endswith('video-screen.png'):
        image.filepath='//../../public/images/arcticbase-services/video-screen.png'
        image.filepath=os.path.join('C:/Users/Admin/Downloads/wings-wheelss/public/images/arcticbase-services','video-screen.png')
        image.reload();image.pack()
# A social content wall with a real portrait preview, distinct from the code desk.
def extra_screen():
    col=bpy.data.collections['AB_Service_SocialMedia'];root=bpy.data.objects['AB_Service_SocialMedia']
    mat=bpy.data.materials['AB Services / screen social']
    mesh=bpy.data.meshes.new('Portrait content display / UV')
    mesh.from_pydata([(-.24,0,-.42),(.24,0,-.42),(.24,0,.42),(-.24,0,.42)],[],[(0,1,2,3)])
    uv=mesh.uv_layers.new()
    for l,c in zip(uv.data,[(0,0),(1,0),(1,1),(0,1)]):l.uv=c
    o=bpy.data.objects.new('AB / social portrait content wall',mesh);col.objects.link(o);o.parent=root;o.location=(-3.5,8.336,1.78);mesh.materials.append(mat)
extra_screen()
def camera(name,eye,aim,lens=23):
    data=bpy.data.cameras.new(name);data.lens=lens
    o=bpy.data.objects.new(name,data);S.collection.objects.link(o);o.location=eye;o.rotation_euler=(Vector(aim)-o.location).to_track_quat('-Z','Y').to_euler();return o
cam=camera('CAM_SERVICES / arrival',(-3.5,3.48,2.25),(-3.5,6.65,1.15))
camera('CAM_SERVICES / film studio',(-3.8,4.75,1.85),(-5.72,4.85,1.25),25)
camera('CAM_SERVICES / brand atelier',(-3.35,4.8,1.85),(-1.27,4.8,1.3),25)
S.camera=cam
bpy.ops.wm.save_as_mainfile(filepath=STAGE+'/Arcticbase_Studio_Services_Updated.blend')
print('SOURCE SAVED; six service actors and five zones',flush=True)
if '--render' in sys.argv:
    S.render.engine='CYCLES';S.cycles.samples=20;S.cycles.use_denoising=True
    try:
        prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='OPTIX';prefs.get_devices()
        for d in prefs.devices:d.use=d.type=='OPTIX'
        S.cycles.device='GPU'
    except Exception:S.cycles.device='CPU'
    S.render.resolution_x=1200;S.render.resolution_y=850;S.render.resolution_percentage=100
    S.render.image_settings.file_format='PNG'
    for name,filename in [('CAM_SERVICES / arrival','blender-overview'),('CAM_SERVICES / film studio','blender-video'),('CAM_SERVICES / brand atelier','blender-brand')]:
        S.camera=bpy.data.objects[name];S.render.filepath=STAGE+'/'+filename+'.png';bpy.ops.render.render(write_still=True)
    print('REVIEW RENDERS COMPLETE',flush=True)
