import bpy,os,time
ROOT=r'C:\Users\Admin\Downloads\wings-wheelss\.arcticbase-export\six-neon'

def flatten_hair_color(material_name,filename,width,height):
    """Evaluate only the asset's existing colour graph, in an isolated export helper scene."""
    main=bpy.context.window.scene;scene=bpy.data.scenes.new('_AB_NEON_COLOR_EXPORT')
    scene.render.engine='CYCLES';scene.cycles.samples=1;scene.cycles.device='GPU'
    prefs=bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type='OPTIX';prefs.get_devices()
        for d in prefs.devices:d.use=d.type=='OPTIX'
    except Exception:scene.cycles.device='CPU'
    mat=bpy.data.materials[material_name].copy();mat.name='_AB_EXPORT_ONLY / '+material_name
    group=next(n for n in mat.node_tree.nodes if n.type=='GROUP' and any(s.type=='SHADER' for s in n.outputs))
    inputs={i.name:{'value':tuple(i.default_value) if i.type in ['RGBA','VECTOR'] else i.default_value if i.type=='VALUE' else None,'links':[l.from_socket for l in i.links]} for i in group.inputs}
    tree=group.node_tree.copy()
    color_input=next(n.inputs['Color'] for n in tree.nodes if n.type=='GROUP' and n.inputs.get('Color') and n.inputs['Color'].is_linked and n.inputs['Color'].links[0].from_node.type=='MIX')
    tree.interface.new_socket(name='AB_Export_Color',in_out='OUTPUT',socket_type='NodeSocketColor')
    output=next(n for n in tree.nodes if n.type=='GROUP_OUTPUT')
    tree.links.new(color_input.links[0].from_socket,output.inputs['AB_Export_Color'])
    group.node_tree=tree
    for name,stored in inputs.items():
        socket=group.inputs[name]
        if stored['value'] is not None:socket.default_value=stored['value']
        for old in list(socket.links):mat.node_tree.links.remove(old)
        for source in stored['links']:mat.node_tree.links.new(source,socket)
    emission=mat.node_tree.nodes.new('ShaderNodeEmission')
    mat.node_tree.links.new(group.outputs['AB_Export_Color'],emission.inputs['Color'])
    output=next(n for n in mat.node_tree.nodes if n.type=='OUTPUT_MATERIAL')
    for link in list(output.inputs['Surface'].links):mat.node_tree.links.remove(link)
    mat.node_tree.links.new(emission.outputs[0],output.inputs['Surface'])
    image=bpy.data.images.new('_AB_EXPORT_COLOR / '+material_name,width=width,height=height,alpha=False)
    image.colorspace_settings.name='sRGB'
    target=mat.node_tree.nodes.new('ShaderNodeTexImage');target.image=image;mat.node_tree.nodes.active=target
    mesh=None;plane=None;start=time.time()
    try:
        bpy.context.window.scene=scene
        bpy.ops.mesh.primitive_plane_add(size=2)
        plane=bpy.context.object;mesh=plane.data;plane.data.materials.append(mat)
        bpy.ops.object.bake(type='EMIT',margin=2,use_clear=True)
        image.file_format='PNG';image.filepath_raw=os.path.join(ROOT,filename);image.save()
        print('Export-only original colour graph:',material_name,width,height,'seconds',round(time.time()-start,1))
    finally:
        bpy.context.window.scene=main
        if plane:bpy.data.objects.remove(plane,do_unlink=True)
        if mesh:bpy.data.meshes.remove(mesh)
        bpy.data.scenes.remove(scene);bpy.data.materials.remove(mat);bpy.data.node_groups.remove(tree);bpy.data.images.remove(image)
