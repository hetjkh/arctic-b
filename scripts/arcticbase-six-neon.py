import bpy, json, os, math
from mathutils import Vector, Matrix
ROOT=r'C:\Users\Admin\Downloads\wings-wheelss\.arcticbase-export\six-neon'
os.makedirs(ROOT,exist_ok=True)
S=bpy.context.scene
T_RIG=bpy.data.objects['rig'];T_ROOT=bpy.data.objects['char_grp']
T_MESHES=[o for o in T_RIG.children if o.type=='MESH']
STATE_FILE=os.path.join(ROOT,'original-neon-rig-state.json')
if not os.path.exists(STATE_FILE):
    state={'basis':{b.name:[list(row) for row in b.matrix_basis] for b in T_RIG.pose.bones},'props':{b.name:{k:v for k,v in b.items() if isinstance(v,(int,float,bool,str))} for b in T_RIG.pose.bones},'root':[list(row) for row in T_ROOT.matrix_world]}
    open(STATE_FILE,'w').write(json.dumps(state))
state=json.load(open(STATE_FILE));T_BASIS={k:Matrix(v) for k,v in state['basis'].items()};T_PROPS=state['props'];T_ROOT_MATRIX=Matrix(state['root'])
NEON=[]
for rig in S.objects:
    if rig.type=='ARMATURE' and rig.get('AB_neon_id'):
        NEON.append({'id':rig['AB_neon_id'],'root':rig.parent,'rig':rig,'meshes':[o for o in rig.children if o.type=='MESH'],'collection':rig.users_collection[0]})
NEON.sort(key=lambda x:x['id'])

def move_to(obj,collection):
    for old in list(obj.users_collection):old.objects.unlink(obj)
    collection.objects.link(obj)

def archive_generic():
    coll=bpy.data.collections.get('ARCHIVE / replaced generic people')
    if not coll:coll=bpy.data.collections.new('ARCHIVE / replaced generic people');S.collection.children.link(coll)
    roots=[o for o in S.objects if o.type=='ARMATURE' and o.name.startswith('PERSON /')]
    objects=set(roots)
    for rig in roots:objects.update(rig.children_recursive)
    for obj in objects:move_to(obj,coll)
    coll.hide_render=True;coll.hide_viewport=True
    print('Archived',len(roots),'generic rigs and',len(objects),'character objects; furniture retained')
    return objects

def capture_studio():
    excluded={T_ROOT,T_RIG,*T_MESHES}
    for o in S.objects:
        if o.type=='ARMATURE' and o.name.startswith('PERSON /'):excluded.add(o);excluded.update(o.children_recursive)
    snapshot={o.name:{'matrix':[list(row) for row in o.matrix_world],'type':o.type,'materials':[sl.material.name if sl.material else None for sl in o.material_slots] if o.type=='MESH' else [],'verts':len(o.data.vertices) if o.type=='MESH' else None} for o in S.objects if o not in excluded and not any(c.name in ['Shapes','character1_cs','character1_rig'] for c in o.users_collection)}
    open(os.path.join(ROOT,'studio-before.json'),'w').write(json.dumps(snapshot))
    print('Recorded',len(snapshot),'non-character object transforms and material assignments')

def create(index):
    existing=next((e for e in NEON if e['id']==index),None)
    if existing:return existing
    coll=bpy.data.collections.new('NEON / %02d'%index);S.collection.children.link(coll)
    if index==1:
        root,rig,meshes=T_ROOT,T_RIG,T_MESHES
        for o in [root,rig,*meshes]:move_to(o,coll)
    else:
        root=T_ROOT.copy();root.name='NEON_%02d / placement'%index;coll.objects.link(root)
        root.matrix_world=T_ROOT_MATRIX.copy()
        rig=T_RIG.copy();rig.data=T_RIG.data.copy();rig.name='NEON_%02d / rig'%index
        coll.objects.link(rig);rig.parent=root;rig.matrix_parent_inverse=T_RIG.matrix_parent_inverse.copy();rig.matrix_basis=T_RIG.matrix_basis.copy()
        meshes=[]
        for original in T_MESHES:
            obj=original.copy();obj.name='NEON_%02d / '%index+original.name;coll.objects.link(obj)
            obj.parent=rig;obj.matrix_parent_inverse=original.matrix_parent_inverse.copy();obj.matrix_basis=original.matrix_basis.copy()
            for mod in obj.modifiers:
                if mod.type=='ARMATURE' and mod.object==T_RIG:mod.object=rig
            meshes.append(obj)
        for bone in rig.pose.bones:
            for constraint in bone.constraints:
                if hasattr(constraint,'target') and constraint.target==T_RIG:constraint.target=rig
        for owner in [rig,rig.data,*meshes]:
            if owner.animation_data:
                for curve in owner.animation_data.drivers:
                    for variable in curve.driver.variables:
                        for target in variable.targets:
                            if target.id==T_RIG:target.id=rig
    rig.hide_render=False;rig.hide_viewport=False;rig.hide_set(False)
    for bone in rig.pose.bones:
        bone.matrix_basis=T_BASIS[bone.name]
        for key,value in T_PROPS[bone.name].items():bone[key]=value
    root['AB_neon_id']=index;rig['AB_neon_id']=index
    for obj in meshes:obj['AB_neon_id']=index;obj.hide_render=False;obj.hide_set(False)
    root.matrix_world=T_ROOT_MATRIX.copy()
    NEON.append({'id':index,'root':root,'rig':rig,'meshes':meshes,'collection':coll})
    bpy.context.view_layer.update()
    print('Created independent Neon',index,'with',len(meshes),'original meshes and',len(rig.data.bones),'bones')
    return NEON[-1]

def update():
    for entry in NEON:entry['rig'].update_tag(refresh={'OBJECT','DATA'})
    bpy.context.view_layer.update()

def delta_pose(rig,name,delta):
    b=rig.pose.bones[name];mat=b.matrix.copy();mat.translation+=Vector(delta);b.matrix=mat

def hand(entry,side,world,fingers_forward=True):
    rig=entry['rig'];b=rig.pose.bones['c_hand_ik.'+side]
    b['ik_fk_switch']=0.0;b['auto_stretch']=0.0
    update()
    if fingers_forward:
        # Bone +Y follows the fingers; bone -Z is the back-of-hand side on this asset.
        mat=Matrix(((1,0,0,0),(0,-1,0,0),(0,0,-1,0),(0,0,0,1)))
    else:mat=rig.pose.bones['c_hand_fk.'+side].matrix.copy()
    mat.translation=rig.matrix_world.inverted()@Vector(world);b.matrix=mat
    for control in ['c_hand_fk.'+side,'c_hand_ik.'+side]:
        pb=rig.pose.bones.get(control)
        if pb and 'fingers_grasp' in pb:pb['fingers_grasp']=0.12
    update()

def standing(entry,position,angle):
    root=entry['root'];root.location=position;root.rotation_euler=(0,0,angle);root.scale=(1.3344,)*3
    update()

def seated(entry,position,angle=math.pi):
    standing(entry,position,angle)
    rig=entry['rig']
    delta_pose(rig,'c_root_master.x',(0,0,-0.26));update()
    for side in ['l','r']:
        delta_pose(rig,'c_foot_ik.'+side,(0,-0.29,0));update()
    rig.pose.bones['c_spine_01.x'].rotation_mode='XYZ'
    rig.pose.bones['c_spine_01.x'].rotation_euler.x=math.radians(10)
    update()

def bounds(entry):
    points=[obj.matrix_world@Vector(c) for obj in entry['meshes'] for c in obj.bound_box]
    return [[min(p[i] for p in points) for i in range(3)],[max(p[i] for p in points) for i in range(3)]]

def relax(entry):
    rig=entry['rig'];mirror=Matrix.Diagonal((-1,1,1,1))
    for stem in ['c_arm_fk','c_forearm_fk','c_hand_fk']:
        rig.pose.bones[stem+'.l'].matrix=mirror@rig.pose.bones[stem+'.r'].matrix@mirror
        update()

def local_hand(entry,side,local):
    hand(entry,side,entry['rig'].matrix_world@Vector(local))

def head_turn(entry,radians):
    bone=entry['rig'].pose.bones['c_head.x'];mat=bone.matrix.copy();position=mat.translation.copy()
    mat=Matrix.Rotation(radians,4,'Z')@mat;mat.translation=position;bone.matrix=mat;update()

def bones_world(entry,names):
    rig=entry['rig']
    return {n:list(rig.matrix_world@rig.pose.bones[n].head) for n in names}

print('Neon integration helpers ready; geometry and materials are linked to the original asset')
