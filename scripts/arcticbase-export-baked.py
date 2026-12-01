import bpy,json,os,time
scene=bpy.context.window.scene
out=globals().get('AB_EXPORT_OUT',r'C:\Users\Admin\Downloads\wings-wheelss\.arcticbase-export\arcticbase-baked-raw.glb')
op=bpy.ops.export_scene.gltf
available={p.identifier for p in op.get_rna_type().properties}
args={'filepath':out,'export_format':'GLB','export_apply':True,'export_materials':'EXPORT','export_texcoords':True,'export_normals':True,'export_yup':True,'export_animations':True,'export_force_sampling':False,'export_frame_range':True,'export_frame_step':4,'export_rest_position_armature':False,'export_current_frame':True,'export_skins':True,'export_def_bones':True,'export_cameras':True,'export_lights':False,'use_visible':True,'use_renderable':True,'use_active_scene':True}
if 'export_animation_mode' in available:
    choices=[i.identifier for i in op.get_rna_type().properties['export_animation_mode'].enum_items]
    if 'ACTIONS' in choices:args['export_animation_mode']='ACTIONS'
args={k:v for k,v in args.items() if k in available}
print('EXPORT START',json.dumps(args),flush=True)
start=time.time();result=op(**args)
print('EXPORT FINISHED',list(result),'bytes',os.path.getsize(out),'seconds',round(time.time()-start,1),flush=True)
