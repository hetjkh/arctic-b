import bpy,os,json,io,contextlib,time
ROOT=r'C:\Users\Admin\Downloads\wings-wheelss'
STAGE=os.path.join(ROOT,'.arcticbase-export','six-neon')
s=bpy.context.scene
rigs=[o for o in s.objects if o.type=='ARMATURE' and o.get('AB_neon_id')]
assert len(rigs)==6 and len({o.data.as_pointer() for o in rigs})==6
report=json.load(open(os.path.join(STAGE,'blender-validation.json')))
assert not report['studioChanges']
assert all(not row['deepFurnitureBoundsContacts'] and not row['foreignRigBindings'] for row in report['characters'])
assert report['archiveHidden'] and report['archivedGenericRigs']==10
operator=bpy.ops.export_scene.gltf
available={p.identifier for p in operator.get_rna_type().properties}
args={'filepath':os.path.join(STAGE,'studio-raw.glb'),'export_format':'GLB','export_apply':True,'export_materials':'EXPORT','export_texcoords':True,'export_normals':True,'export_yup':True,'export_animations':True,'export_force_sampling':False,'export_frame_range':True,'export_frame_step':4,'export_rest_position_armature':False,'export_current_frame':True,'export_skins':True,'export_def_bones':True,'export_cameras':True,'export_lights':False,'use_visible':True,'use_renderable':True,'use_active_scene':True,'export_extras':True,'export_animation_mode':'ACTIONS'}
args={k:v for k,v in args.items() if k in available}
print('Exporting six original Neon rigs to staging',flush=True)
log=io.StringIO();start=time.time()
with contextlib.redirect_stdout(log):result=operator(**args)
open(os.path.join(STAGE,'export.log'),'w').write(log.getvalue())
print('Finished',list(result),'bytes',os.path.getsize(args['filepath']),'seconds',round(time.time()-start,1),flush=True)
