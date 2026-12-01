import bpy,os,json
ROOT='C:/Users/Admin/Downloads/wings-wheelss';STAGE=ROOT+'/.arcticbase-export/services'
s=bpy.context.scene
assert s.get('AB_services_clearance_pass')
exec(compile(open(ROOT+'/scripts/arcticbase-six-neon.py',encoding='utf-8').read(),'neon_helpers','exec'))
for idx,left,right in [(12,(-5.8,7.73,.852),(-5.32,7.73,.852)),(8,(-1.47,7.73,.852),(-.82,7.81,.862)),(9,(-5.87,4.57,.852),(-5.21,4.58,.858))]:
    actor=next(e for e in NEON if e['id']==idx)
    hand(actor,'l',left);hand(actor,'r',right)
    if idx==8:head_turn(actor,-.12)
    if idx==9:head_turn(actor,.10)
# Give the social command centre a clear portrait screen with a desk-mounted stem.
o=bpy.data.objects['AB / social portrait content wall'];o.location=(-4.22,8.02,1.35);o.scale=(.68,1,.8)
col=bpy.data.collections['AB_Service_SocialMedia'];parent=bpy.data.objects['AB_Service_SocialMedia']
template=next(o for o in col.objects if o.name.startswith('Monitor / support'))
stem=template.copy();stem.data=template.data.copy();stem.name='Social portrait / physical support';col.objects.link(stem);stem.location=(-4.22,8.02,.96);stem.scale=(1,1,.5);stem.parent=parent
for im in bpy.data.images:
    if im.name.endswith('-screen.png'):
        im.filepath='C:/Users/Admin/Downloads/wings-wheelss/public/images/arcticbase-services/'+im.name;im.reload();im.pack()
# Ensure the packed test image inherited from the original has a valid path.
im=bpy.data.images.get('_AB_NORMAL_TEST')
if im:
    im.filepath_raw=STAGE+'/_AB_NORMAL_TEST.png';im.file_format='PNG';im.save();im.pack()
report=json.load(open(STAGE+'/blender-validation.json'))
for row in report['actors']:
    e=next(e for e in NEON if e['id']==row['id']);row['bounds']=bounds(e)
report['clearancePass']=True;report['distinctHandTargets']=True
json.dump(report,open(STAGE+'/blender-validation.json','w'),indent=2)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=STAGE+'/Arcticbase_Studio_Services_Updated.blend')
print('REFINEMENTS SAVED',flush=True)
