import bpy, json, os
from mathutils import Vector
ROOT=r'C:\Users\Admin\Downloads\wings-wheelss\.arcticbase-export\six-neon'
s=bpy.context.scene;deps=bpy.context.evaluated_depsgraph_get()
rigs=sorted([o for o in s.objects if o.type=='ARMATURE' and o.get('AB_neon_id')],key=lambda o:o['AB_neon_id'])
assert len(rigs)==6
assert len({o.data.as_pointer() for o in rigs})==6
before=json.load(open(os.path.join(ROOT,'studio-before.json')))
changes=[]
for name,old in before.items():
    obj=bpy.data.objects.get(name)
    if not obj:changes.append(name+' missing');continue
    if any(abs(obj.matrix_world[r][c]-old['matrix'][r][c])>0.0001 for r in range(4) for c in range(4)):changes.append(name+' transform')
    if obj.type=='MESH':
        if len(obj.data.vertices)!=old['verts']:changes.append(name+' geometry')
        if [sl.material.name if sl.material else None for sl in obj.material_slots]!=old['materials']:changes.append(name+' materials')

def box(obj):
    points=[obj.matrix_world@Vector(c) for c in obj.bound_box]
    return Vector([min(p[i] for p in points) for i in range(3)]),Vector([max(p[i] for p in points) for i in range(3)])

furniture=[]
for obj in s.objects:
    if obj.type!='MESH' or obj.get('AB_neon_id') or not obj.visible_get():continue
    name=obj.name.lower()
    if any(k in name for k in ['desk / solid oak','reception counter','reception basalt','conference sculpted','upholstered seat','ergonomic backrest','soft armrest']):furniture.append((obj,*box(obj)))
rows=[]
for rig in rigs:
    ident=rig['AB_neon_id'];meshes=[o for o in rig.children if o.type=='MESH']
    shoe=next(o for o in meshes if 'NeonShoes' in o.name);sole=box(shoe)[0].z
    surface=0.0575 if ident in [1,4,5] else (0.06 if ident==6 else 0.017)
    foreign=[]
    for b in rig.pose.bones:
        for c in b.constraints:
            if hasattr(c,'target') and c.target and c.target!=rig:foreign.append(c.target.name)
    for f in rig.animation_data.drivers:
        for v in f.driver.variables:
            for t in v.targets:
                if t.id and t.id!=rig:foreign.append(t.id.name)
    penetrations=[]
    for obj in meshes:
        if not any(k in obj.name for k in ['NeonSkin','NeonBandage','NeonDress','NeonShoes']):continue
        low,high=box(obj)
        nearby=[(f,a,b) for f,a,b in furniture if all(low[i]<b[i] and high[i]>a[i] for i in range(3))]
        if not nearby:continue
        evaluated=obj.evaluated_get(deps);mesh=evaluated.to_mesh()
        points=[evaluated.matrix_world@v.co for v in mesh.vertices]
        for f,a,b in nearby:
            inside=sum(all(a[i]+0.02<p[i]<b[i]-0.02 for i in range(3)) for p in points)
            if inside:penetrations.append({'part':obj.name,'furniture':f.name,'verticesMoreThan2cmInsideBox':inside})
        evaluated.to_mesh_clear()
    assert len(meshes)==14
    row={'id':ident,'root':rig.parent.name,'rig':rig.name,'position':list(rig.parent.location),'meshCount':len(meshes),'bones':len(rig.data.bones),'soleZ':sole,'supportZ':surface,'gap':sole-surface,'foreignRigBindings':sorted(set(foreign)),'deepFurnitureBoundsContacts':penetrations}
    rows.append(row)
archive=bpy.data.collections['ARCHIVE / replaced generic people']
report={'characters':rows,'studioChanges':changes,'archivedGenericRigs':sum(o.type=='ARMATURE' and o.name.startswith('PERSON /') for o in archive.objects),'archiveHidden':archive.hide_render and archive.hide_viewport,'studioObjectsChecked':len(before)}
open(os.path.join(ROOT,'blender-validation.json'),'w').write(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
