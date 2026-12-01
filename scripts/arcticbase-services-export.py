import bpy,os,json,time
ROOT='C:/Users/Admin/Downloads/wings-wheelss';STAGE=ROOT+'/.arcticbase-export/services'
assert bpy.context.scene.get('AB_services_version')
if not bpy.context.scene.get('AB_services_clearance_pass'):
    # Keep the standing social reviewer clear of the spare chair.
    for o in bpy.data.collections['AB_Service_SocialMedia'].objects:
        if o.name.startswith('Chair /'):o.location.x-=.63;o.location.y-=.15
    # Correct caster contact with the thin inset carpet, and ground all six actors.
    for c in bpy.data.collections:
        if c.name.startswith('AB_Service_'):
            for o in c.objects:
                if o.name.startswith('Chair /'):o.location.z+=.037
                if o.name.startswith('Workbench / steel trestle'):
                    for v in o.data.vertices:
                        if v.co.z<0:v.co.z+=.035
    for o in bpy.context.scene.objects:
        if o.type=='EMPTY' and o.get('AB_service'):o.location.z+=.033
    # Attach the camera's top handle with two short risers.
    c=bpy.data.collections['AB_Service_VideoProduction'];p=bpy.data.objects['AB_Service_VideoProduction']
    handle=next(o for o in c.objects if o.name.startswith('Cinema / top handle'))
    for dy in [-.065,.065]:
        ob=handle.copy();ob.data=handle.data.copy();ob.name='Cinema / handle riser';c.objects.link(ob);ob.parent=p;ob.location.y+=dy;ob.location.z-=.033;ob.scale=(1,.12,2.6)
    bpy.context.scene['AB_services_clearance_pass']=True
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=STAGE+'/Arcticbase_Studio_Services_Updated.blend')
# Export-only batching: source furniture stays editable, while the web model has
# one static mesh per material per service, with stable service parent names.
bpy.ops.object.select_all(action='DESELECT')
for col in [c for c in bpy.data.collections if c.name.startswith('AB_Service_') or c.name=='AB / Services architecture']:
    objects=[o for o in col.objects if o.type in ['MESH','FONT']]
    for o in objects:o.select_set(True)
    if objects:
        bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.convert(target='MESH')
    bpy.ops.object.select_all(action='DESELECT')
    groups={}
    for o in col.objects:
        if o.type=='MESH':groups.setdefault(tuple(s.material.name if s.material else '' for s in o.material_slots),[]).append(o)
    for materials,objs in groups.items():
        for o in objs:o.select_set(True)
        bpy.context.view_layer.objects.active=objs[0]
        if len(objs)>1:bpy.ops.object.join()
        objs[0].name=col.name+' / '+(' + '.join(materials))
        bpy.ops.object.select_all(action='DESELECT')
    print('Batched',col.name,'into',len(groups),'meshes',flush=True)
op=bpy.ops.export_scene.gltf;available={p.identifier for p in op.get_rna_type().properties}
args={'filepath':STAGE+'/studio-raw.glb','export_format':'GLB','export_apply':True,'export_materials':'EXPORT','export_texcoords':True,'export_normals':True,'export_yup':True,'export_animations':True,'export_force_sampling':False,'export_frame_range':True,'export_frame_step':4,'export_rest_position_armature':False,'export_current_frame':True,'export_skins':True,'export_def_bones':True,'export_cameras':True,'export_lights':False,'use_visible':True,'use_renderable':True,'use_active_scene':True,'export_extras':True,'export_animation_mode':'ACTIONS'}
args={k:v for k,v in args.items() if k in available}
print('Exporting complete studio',flush=True);op(**args)
print('FULL STUDIO EXPORT COMPLETE',os.path.getsize(args['filepath']),flush=True)
