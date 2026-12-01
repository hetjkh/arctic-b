import bpy,os,json,time
from mathutils import Vector
BAKE_DIR=r'C:\Users\Admin\Downloads\the-unboxings\Arcticbase_Blender\baked'
HERO=[('01 / graphite powdercoat','powdercoat'),('02 / anodized black','anodized'),('03 / smoked European oak','oak'),('04 / honed basalt concrete','basalt'),('07 / saddle leather','leather'),('08 / warm ivory','ivory'),('09 / brushed aluminum','aluminum'),('16 / charcoal woven carpet','carpet')]
AB_MAIN=bpy.context.window.scene
AB_BAKE=bpy.data.scenes.new('_AB_MATERIAL_BAKE');AB_BAKE.render.engine='CYCLES';AB_BAKE.cycles.samples=16;AB_BAKE.cycles.use_denoising=False
cp=bpy.context.preferences.addons['cycles'].preferences
try:
    cp.compute_device_type='OPTIX';cp.get_devices()
    for d in cp.devices:d.use=d.type=='OPTIX'
    AB_BAKE.cycles.device='GPU';print('BAKE GPU',[(d.name,d.type) for d in cp.devices if d.use])
except Exception:
    cp.compute_device_type='CUDA';cp.get_devices()
    for d in cp.devices:d.use=d.type=='CUDA'
    AB_BAKE.cycles.device='GPU'
mesh=bpy.data.meshes.new('_AB_BAKE_PLANE_UV');mesh.from_pydata([(0,0,0),(1,0,0),(1,1,0),(0,1,0)],[],[(0,1,2,3)]);mesh.update()
uv=mesh.uv_layers.new(name='UVMap')
for li,co in zip(mesh.polygons[0].loop_indices,[(0,0),(1,0),(1,1),(0,1)]):uv.data[li].uv=co
AB_PLANE=bpy.data.objects.new('_AB_BAKE_PLANE',mesh);AB_BAKE.collection.objects.link(AB_PLANE);AB_PLANE.location=(1000,1000,1000)
AB_BAKE.render.bake.use_pass_direct=False;AB_BAKE.render.bake.use_pass_indirect=False;AB_BAKE.render.bake.use_pass_color=True;AB_BAKE.render.bake.margin=8
AB_REPORT=[]
def ab_bake_one(index):
    name,slug=HERO[index];original=bpy.data.materials[name]
    if original.get('AB_baked_hero'):return print('ALREADY BAKED',name)
    source=original.copy();source.name='_AB_SOURCE / '+name;source.use_fake_user=True
    p=next(n for n in source.node_tree.nodes if n.type=='BSDF_PRINCIPLED');metal=p.inputs['Metallic'].default_value
    AB_PLANE.data.materials.clear();AB_PLANE.data.materials.append(source)
    win=bpy.context.window;previous=win.scene;win.scene=AB_BAKE
    AB_PLANE.select_set(True);bpy.context.view_layer.objects.active=AB_PLANE
    images={};start=time.time()
    try:
        for suffix,kind in [('color','DIFFUSE'),('rough','ROUGHNESS'),('normal','NORMAL')]:
            image=bpy.data.images.new('AB / '+slug+' / '+suffix,width=1024,height=1024,alpha=False,float_buffer=suffix=='normal')
            image.colorspace_settings.name='sRGB' if suffix=='color' else 'Non-Color'
            target=source.node_tree.nodes.new('ShaderNodeTexImage');target.name='_AB_BAKE_TARGET_'+suffix;target.image=image
            for n in source.node_tree.nodes:n.select=False
            target.select=True;source.node_tree.nodes.active=target
            p.inputs['Metallic'].default_value=0 if suffix=='color' else metal
            kwargs={'type':kind,'margin':8,'use_clear':True}
            if suffix=='color':kwargs['pass_filter']={'COLOR'}
            if suffix=='normal':kwargs['normal_space']='TANGENT'
            bpy.ops.object.bake(**kwargs)
            image.filepath_raw=os.path.join(BAKE_DIR,slug+'_'+suffix+'.png');image.file_format='PNG'
            if suffix=='normal':
                AB_BAKE.view_settings.view_transform='Raw';AB_BAKE.render.image_settings.file_format='PNG';AB_BAKE.render.image_settings.color_mode='RGB';AB_BAKE.render.image_settings.color_depth='16';image.save_render(image.filepath_raw,scene=AB_BAKE)
            else:image.save()
            image.pack();images[suffix]=image
            print('BAKED',slug,suffix,image.size[:],flush=True)
    finally:
        p.inputs['Metallic'].default_value=metal;win.scene=previous
    nodes=original.node_tree.nodes;links=original.node_tree.links;bsdf=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
    for slot in ['Base Color','Roughness','Normal']:
        for link in list(bsdf.inputs[slot].links):links.remove(link)
    for suffix in ['color','rough','normal']:
        node=nodes.new('ShaderNodeTexImage');node.name='AB_BAKED_'+suffix.upper();node.label=slug+' / '+suffix;node.image=images[suffix];node.location=(-650,250-260*['color','rough','normal'].index(suffix))
        if suffix=='normal':
            normal=nodes.new('ShaderNodeNormalMap');normal.location=(-330,-260);links.new(node.outputs['Color'],normal.inputs['Color']);links.new(normal.outputs['Normal'],bsdf.inputs['Normal'])
        else:links.new(node.outputs['Color'],bsdf.inputs['Base Color' if suffix=='color' else 'Roughness'])
    original['AB_baked_hero']=True
    item={'material':name,'maps':{k:v.filepath_raw for k,v in images.items()},'resolution':1024,'seconds':round(time.time()-start,2),'base_color_source':bsdf.inputs['Base Color'].links[0].from_node.type}
    AB_REPORT.append(item)
    open(os.path.join(BAKE_DIR,'bake_report.json'),'w').write(json.dumps(AB_REPORT,indent=2))
    print('MATERIAL COMPLETE',json.dumps(item),flush=True)
print('BAKE SETUP READY / original scene preserved')
