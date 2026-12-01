import bpy,json
stage='C:/Users/Admin/Downloads/wings-wheelss/.arcticbase-export/services'
final='C:/Users/Admin/Downloads/the-unboxings/Arcticbase_Blender/Arcticbase_Studio_Services_Updated.blend'
assert bpy.context.scene.get('AB_services_version')
zones=json.load(open(stage+'/zones.json'));added=[]
positions={'web':(-5.68,7.91),'social':(-3.5,7.91),'graphic':(-1.32,7.91),'video':(-5.72,4.75),'brand':(-1.27,4.75)}
mat=bpy.data.materials['AB Services / anodised graphite']
for zone in zones:
    x,y=positions[zone['id']];col=bpy.data.collections[zone['object']];parent=bpy.data.objects[zone['object']]
    for dx in [-.91,.91]:
        for label,p,d in [('upright',(x+dx,y+.535,1.175),(.055,.055,2.19)),('baseplate',(x+dx,y+.635,.0675),(.22,.3,.025))]:
            name='AB / grounded display '+label+' / '+zone['id']+' / '+str(dx)
            assert not bpy.data.objects.get(name)
            verts=[(a*d[0]/2,b*d[1]/2,c*d[2]/2) for a,b,c in [(-1,-1,-1),(-1,-1,1),(-1,1,-1),(-1,1,1),(1,-1,-1),(1,-1,1),(1,1,-1),(1,1,1)]]
            me=bpy.data.meshes.new(name);me.from_pydata(verts,[],[(0,4,6,2),(1,3,7,5),(0,1,5,4),(2,6,7,3),(0,2,3,1),(4,5,7,6)]);me.materials.append(mat)
            o=bpy.data.objects.new(name,me);col.objects.link(o);o.parent=parent;o.location=p;added.append(o)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=final)
bpy.ops.object.select_all(action='DESELECT')
for o in added:o.select_set(True)
op=bpy.ops.export_scene.gltf;available={p.identifier for p in op.get_rna_type().properties}
args={'filepath':stage+'/services-supports.glb','export_format':'GLB','use_selection':True,'export_yup':True,'export_extras':True,'export_animations':False,'export_cameras':False,'export_lights':False,'export_materials':'EXPORT'}
op(**{k:v for k,v in args.items() if k in available})
print('GROUNDED DISPLAY SUPPORTS SAVED',len(added),flush=True)
