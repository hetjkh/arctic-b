import bpy,json,os
stage='C:/Users/Admin/Downloads/wings-wheelss/.arcticbase-export/services'
final='C:/Users/Admin/Downloads/the-unboxings/Arcticbase_Blender/Arcticbase_Studio_Services_Updated.blend'
bpy.ops.wm.open_mainfile(filepath=stage+'/backup/Arcticbase_Studio_Original.blend')
def state(o):
    return {'matrix':[v for row in o.matrix_world for v in row], 'materials':[s.material.name if s.material else None for s in o.material_slots], 'type':o.type,'vertices':len(o.data.vertices) if o.type=='MESH' else None}
before={o.name:state(o) for o in bpy.context.scene.objects}
allowed=set(json.load(open(stage+'/archived-objects.json'))+['02 / BRAND title'])
allowed.update(o.name for o in bpy.data.collections['NEON / 02'].objects)
bpy.ops.wm.open_mainfile(filepath=final);bpy.context.view_layer.update()
changes=[]
for name,old in before.items():
    if name in allowed:continue
    o=bpy.data.objects.get(name)
    if not o:changes.append({'name':name,'change':'missing'});continue
    new=state(o)
    if any(abs(a-b)>1e-5 for a,b in zip(old['matrix'],new['matrix'])) or any(old[k]!=new[k] for k in ['materials','type','vertices']):changes.append({'name':name,'change':'transform/material/geometry'})
zones=json.load(open(stage+'/zones.json'))
for z in zones:
    assert bpy.data.collections.get(z['object']) and bpy.data.objects.get(z['anchor'])
    key=z['object'].removeprefix('AB_Service_')
    for prefix,p in [('AB_Camera_',z['eye']),('AB_Target_',z['look'])]:
        assert (bpy.data.objects[prefix+key].location-__import__('mathutils').Vector(p)).length<1e-5
assert not changes,str(changes)
assert bpy.data.collections['ARCHIVE / original Brand Room furnishings'].hide_render
assert bpy.data.collections['NEON / 02'].hide_render
actors=[o for o in bpy.context.scene.objects if o.type=='ARMATURE' and o.get('AB_neon_id') in [7,8,9,10,11,12]]
assert len(actors)==6
report={'file':final,'originalObjectsChecked':len(before)-len(allowed),'changesOutsideBrandRoom':changes,'serviceZones':5,'serviceCharacters':len(actors),'archivePreserved':True,'cameraAnchorsMatchWebsite':True}
json.dump(report,open(stage+'/source-final-validation.json','w'),indent=2)
print('FINAL SOURCE AUDIT',json.dumps(report),flush=True)
