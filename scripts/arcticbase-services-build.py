"""Rebuild only the existing Brand bay. Run in the original studio, never a new scene."""
import bpy, math, json, os
from mathutils import Vector
ROOT='C:/Users/Admin/Downloads/wings-wheelss'
STAGE=ROOT+'/.arcticbase-export/services'
S=bpy.context.scene
assert '01 • NORTH / four connected service bays' in bpy.data.collections
assert not bpy.data.collections.get('AB / Services architecture'), 'Already built; reopen backup before rebuilding'

def snapshot(o):
    return {'matrix':[list(r) for r in o.matrix_world], 'materials':[s.material.name if s.material else None for s in o.material_slots]}
before={o.name:snapshot(o) for o in S.objects}
archive=bpy.data.collections.new('ARCHIVE / original Brand Room furnishings'); S.collection.children.link(archive)
archive.hide_render=True; archive.hide_viewport=True
archived=[]
for o in list(S.objects):
    p=o.matrix_world.translation
    eligible=any(c.name.startswith(('12 •','UPGRADE 01','UPGRADE 02','UPGRADE 03','BOTANICAL / living')) for c in o.users_collection)
    if eligible and -6.92<p.x<-.08 and 3.18<p.y<8.72 and -.15<p.z<2.65:
        for c in list(o.users_collection): c.objects.unlink(o)
        archive.objects.link(o); archived.append(o.name)
for name in ['02 / BRAND open glass door','02 / BRAND pull']:
    o=bpy.data.objects.get(name)
    if o:
        for c in list(o.users_collection):c.objects.unlink(o)
        archive.objects.link(o);archived.append(o.name)
title=bpy.data.objects['02 / BRAND title'];title.data=title.data.copy();title.data.body='02 / SERVICES'

COL=bpy.data.collections.new('AB / Services architecture');S.collection.children.link(COL)
current=COL;parent=None
def link(o,name,mat=None):
    o.name=name
    for c in list(o.users_collection):c.objects.unlink(o)
    current.objects.link(o)
    if parent:o.parent=parent
    if mat:o.data.materials.append(mat)
    return o
def color(h):
    vals=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in vals)+(1,)
def material(name,h,metal=0,rough=.5,emission=0):
    m=bpy.data.materials.new('AB Services / '+name);m.use_nodes=True
    p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value=color(h);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    if emission:p.inputs['Emission Color'].default_value=color(h);p.inputs['Emission Strength'].default_value=emission
    m.diffuse_color=color(h)
    return m
graphite=material('anodised graphite','20252F',.65,.3)
black=material('midnight','101217',.12,.5)
steel=material('brushed titanium','788396',.8,.27)
ice=material('ice ceramic','B5C6DF',.2,.31)
white=material('frost','E1E8F2',.08,.45)
fabric=material('woven acoustic felt','414958',0,.91)
wood=material('smoked oak','635F59',0,.55)
leather=material('graphite upholstery','20252F',0,.8)
light=material('architectural diffuser','E1E8F2',0,.4,2.5)
blue=material('ice edge','B5C6DF',.2,.4,1.6)
glass=material('ribbed glass','B5C6DF',.1,.2)
gp=next(n for n in glass.node_tree.nodes if n.type=='BSDF_PRINCIPLED');gp.inputs['Alpha'].default_value=.18
glass.surface_render_method='DITHERED'
# Subtle physical surface variation in the editable Blender source.
for mat,scale,strength in [(wood,38,.12),(fabric,190,.16),(leather,95,.08)]:
    nt=mat.node_tree; p=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    noise=nt.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=scale
    bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=strength;bump.inputs['Distance'].default_value=.018
    nt.links.new(noise.outputs['Fac'],bump.inputs['Height']);nt.links.new(bump.outputs['Normal'],p.inputs['Normal'])

def box(name,p,d,mat,bevel=.015):
    verts=[(a*d[0]/2,b*d[1]/2,c*d[2]/2) for a,b,c in [(-1,-1,-1),(-1,-1,1),(-1,1,-1),(-1,1,1),(1,-1,-1),(1,-1,1),(1,1,-1),(1,1,1)]]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],[(0,4,6,2),(1,3,7,5),(0,1,5,4),(2,6,7,3),(0,2,3,1),(4,5,7,6)])
    o=bpy.data.objects.new(name,mesh);current.objects.link(o);o.location=p
    if parent:o.parent=parent
    mesh.materials.append(mat)
    if bevel:
        b=o.modifiers.new('Machined edge radius','BEVEL');b.width=min(bevel,min(d)*.35);b.segments=2
        o.modifiers.new('Weighted corner normals','WEIGHTED_NORMAL')
    return o
def rod(name,a,b,r,mat):
    a,b=Vector(a),Vector(b);d=b-a
    n=16;verts=[(r*math.cos(i*math.tau/n),r*math.sin(i*math.tau/n),z*d.length/2) for z in [-1,1] for i in range(n)]
    faces=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces)
    o=bpy.data.objects.new(name,mesh);current.objects.link(o);o.location=(a+b)*.5;o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    if parent:o.parent=parent
    mesh.materials.append(mat);return o
def text(body,p,size=.1,mat=white):
    cu=bpy.data.curves.new('Services lettering','FONT');cu.body=body;cu.size=size;cu.extrude=.0007
    o=bpy.data.objects.new('AB / '+body,cu);current.objects.link(o);o.location=p;o.rotation_euler=(math.pi/2,0,0)
    if parent:o.parent=parent
    cu.materials.append(mat);return o
def screen(name,x,y,z,w,h,slug):
    box(name+' / machined bezel',(x,y,z),(w+.045,.055,h+.045),black)
    m=bpy.data.materials.get('AB Services / screen '+slug)
    if not m:
        m=material('screen '+slug,'FFFFFF',0,.5)
        nt=m.node_tree;p=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
        im=nt.nodes.new('ShaderNodeTexImage');im.image=bpy.data.images.load(ROOT+'/public/images/arcticbase-services/'+slug+'-screen.png',check_existing=True);im.image.pack()
        nt.links.new(im.outputs['Color'],p.inputs['Base Color']);nt.links.new(im.outputs['Color'],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=.65
    mesh=bpy.data.meshes.new(name+' / UV panel');mesh.from_pydata([(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2)],[],[(0,1,2,3)])
    uv=mesh.uv_layers.new(name='UVMap')
    for loop,coord in zip(uv.data,[(0,0),(1,0),(1,1),(0,1)]):loop.uv=coord
    o=bpy.data.objects.new(name+' / portfolio display',mesh);current.objects.link(o);o.location=(x,y-.031,z)
    if parent:o.parent=parent
    mesh.materials.append(m)
    return o
def chair(x,y):
    box('Chair / padded seat',(x,y,.47),(.49,.46,.095),leather,.045)
    box('Chair / upholstered back',(x,y-.21,.77),(.47,.08,.49),leather,.035)
    rod('Chair / lift',(x,y,.12),(x,y,.43),.035,steel)
    for i in range(5):
        a=i*math.tau/5;b=(x+.29*math.cos(a),y+.29*math.sin(a),.075)
        rod('Chair / star foot',(x,y,.14),b,.018,graphite)
        rod('Chair / caster',(b[0]-.025,b[1],.06),(b[0]+.025,b[1],.06),.042,black)
    for dx in [-.29,.29]:
        rod('Chair / arm support',(x+dx,y,.45),(x+dx,y,.67),.014,steel)
        box('Chair / arm pad',(x+dx,y,.68),(.065,.29,.035),leather)
def desk(x,y,w=1.8,slug='web',chair_at=True):
    box('Workbench / smoked oak',(x,y,.77),(w,.72,.065),wood,.025)
    for dx in [-w/2+.13,w/2-.13]:
        box('Workbench / steel trestle',(x+dx,y,.39),(.06,.62,.74),graphite)
    box('Cable management',(x,y+.23,.66),(w-.3,.12,.08),black)
    box('Keyboard / aluminium',(x-.05,y-.18,.824),(.43,.15,.028),steel,.009)
    for i in range(12):
        for j in range(4):box('Keyboard / key',(x-.24+i*.034,y-.235+j*.033,.845),(.028,.025,.012),black,.002)
    box('Trackpad',(x+.36,y-.18,.818),(.12,.16,.02),graphite)
    rod('Monitor / support',(x,y+.19,.81),(x,y+.19,1.22),.025,steel)
    box('Monitor / foot',(x,y+.17,.812),(.32,.19,.02),steel)
    screen('Workstation '+slug,x,y+.22,1.27,1.12,.5,slug)
    box('Computer / tower',(x+w/2-.27,y+.12,1.04),(.17,.3,.46),graphite)
    box('Computer / status',(x+w/2-.27,y-.035,1.1),(.105,.008,.009),blue,0)
    # USB cable physically joins keyboard to cable tray.
    rod('USB cable',(x+.15,y-.09,.82),(x+.15,y+.16,.82),.004,black)
    if chair_at:chair(x,y-.71)
def tablet(x,y):
    box('Pen display / angled tablet',(x,y,.831),(.36,.24,.026),black)
    box('Pen display / interface',(x,y,.847),(.32,.2,.004),ice,.002)
    rod('Stylus',(x+.21,y-.1,.837),(x+.21,y+.09,.837),.005,steel)
def phone(x,y):
    box('Phone / titanium frame',(x,y,.834),(.077,.15,.018),steel)
    box('Phone / app prototype',(x,y,.844),(.068,.13,.003),ice,.002)
    for j in range(3):box('Phone / UI tile',(x,y-.035+j*.035,.846),(.054,.024,.002),graphite,.001)
def book(x,y,z):
    box('Guideline / paper block',(x,y,z),(.22,.29,.035),white)
    box('Guideline / cloth cover',(x,y,z+.02),(.23,.3,.006),graphite,.002)

# Keep the existing architecture, floor, shared partitions and mezzanine unchanged.
box('AB / inset services floor',(-3.5,6,.031),(6.77,5.55,.018),black,.002)
for x in [-4.12,-2.88]:box('AB / aisle inlay',(x,5.05,.043),(.012,3.4,.006),blue,0)
box('AB / rear gallery fascia',(-3.5,8.62,2.48),(6.68,.075,.23),graphite)
text('ARCTICBASE  /  THE SERVICES ATELIER',(-6.65,8.57,2.44),.13)
for x in [-6.8,-4.55,-2.45,-.2]:
    box('AB / ceiling track',(x,6,2.63),(.045,5.35,.05),graphite)
    box('AB / linear diffuser',(x,6,2.599),(.022,4.9,.012),light,.002)
for x in [-4.58,-2.43]:
    box('AB / low glass separator',(x,7.83,1.13),(.026,1.18,.64),glass,.002)
    for y in [7.24,8.42]:rod('AB / glass support',(x,y,.04),(x,y,1.46),.012,steel)

zones=[('WebDevelopment','web',-5.68,7.91,'01 / DIGITAL ENGINEERING'),('SocialMedia','social',-3.5,7.91,'02 / SOCIAL COMMAND'),('GraphicDesign','graphic',-1.32,7.91,'03 / GRAPHIC LAB'),('VideoProduction','video',-5.72,4.75,'04 / FILM & MOTION'),('BrandDesign','brand',-1.27,4.75,'05 / IDENTITY ATELIER')]
manifest=[]
for name,slug,x,y,label in zones:
    current=bpy.data.collections.new('AB_Service_'+name);S.collection.children.link(current)
    parent=bpy.data.objects.new('AB_Service_'+name,None);current.objects.link(parent);parent['serviceId']=slug
    anchor=bpy.data.objects.new('AB_Anchor_'+name,None);current.objects.link(anchor);anchor.parent=parent;anchor.location=(x,y+.2,1.65)
    anchor['serviceId']=slug
    box('Zone / woven floor field',(x,y-.18,.048),(2.02,1.9,.014),fabric,.004)
    box('Zone / display backing',(x,y+.51,1.64),(1.99,.085,1.26),graphite)
    box('Zone / ice reveal',(x,y+.455,2.28),(1.99,.018,.012),blue,.002)
    text(label,(x-.9,y+.448,2.14),.085)
    if slug in ['web','social','graphic']:
        desk(x,y,1.83,slug)
        screen('Presentation '+slug,x,y+.45,1.81,1.65,.46,slug)
    elif slug=='video':
        desk(x,y,1.7,slug)
        for dx in [-.57,.57]:
            box('Nearfield monitor',(x+dx,y+.2,1.18),(.16,.15,.28),black)
            rod('Speaker / driver',(x+dx,y+.11,1.19),(x+dx,y+.1,1.19),.05,graphite)
        for i in range(9):box('Acoustic / absorber',(x-.88+i*.22,y+.445,1.83),(.15,.07,.43),fabric)
        screen('Portrait / short form',x+.65,y+.38,1.84,.32,.54,'video')
        # Compact cinema setup on the aisle side of this zone.
        cx,cy=x+.85,y-1.0
        for a in [0,math.tau/3,2*math.tau/3]:rod('Cinema / tripod',(cx,cy,1.05),(cx+.29*math.cos(a),cy+.29*math.sin(a),.06),.017,graphite)
        box('Cinema / camera body',(cx,cy,1.15),(.23,.14,.16),black)
        rod('Cinema / lens',(cx,cy-.08,1.15),(cx,cy-.26,1.15),.058,graphite)
        rod('Cinema / lens glass',(cx,cy-.263,1.15),(cx,cy-.27,1.15),.048,ice)
        box('Cinema / top handle',(cx,cy,1.29),(.025,.21,.025),steel)
        for dx in [-.72,.72]:
            rod('Softbox / stand',(x+dx,y+.18,.05),(x+dx,y+.18,2.05),.013,steel)
            box('Softbox / housing',(x+dx,y+.18,2.03),(.29,.08,.32),black)
            box('Softbox / diffuser',(x+dx,y+.134,2.03),(.25,.012,.28),light)
    else:
        # A standing material library and a round collaboration table, distinct from desks.
        screen('Brand / system wall',x,y+.45,1.72,1.73,.71,'brand')
        box('Material library / credenza',(x,y+.24,.47),(1.85,.48,.86),wood)
        for i in range(5):
            box('Packaging / box',(x-.68+i*.31,y+.18,.98),(.19,.17,.22+i%2*.09),[white,graphite,ice][i%3])
            box('Packaging / label',(x-.68+i*.31,y+.089,.98),(.13,.004,.04),steel,.001)
        rod('Discussion / round oak table',(x-.18,y-1.05,.7325),(x-.18,y-1.05,.7875),.53,wood)
        rod('Discussion / pedestal',(x-.18,y-1.05,.04),(x-.18,y-1.05,.73),.12,graphite)
        rod('Discussion / grounded base',(x-.18,y-1.05,.0375),(x-.18,y-1.05,.0725),.32,graphite)
        for i in range(3):book(x-.37+i*.15,y-1.05,.81+i*.004)
    if slug=='web':phone(x+.58,y-.17);tablet(x-.6,y-.1)
    if slug=='social':
        phone(x+.6,y-.16)
        rod('Headphones / headband',(x-.67,y-.1,.84),(x-.67,y+.1,.97),.014,graphite)
        for dy in [-.1,.1]:box('Headphones / earpad',(x-.67,y+dy,.85),(.065,.05,.08),leather)
        # Content calendar on the front edge of the real display backing.
        for i in range(6):box('Planning / calendar tile',(x-.71+i*.28,y+.398,1.6),(.22,.012,.12),[ice,steel,white][i%3])
    if slug=='graphic':
        tablet(x+.5,y-.1)
        for i in range(7):box('Pantone / paper swatch',(x-.68+i*.06,y-.12,.812),(.052,.18,.003),[ice,steel,white,wood,graphite][i%5],.001)
        for i in range(3):book(x-.6+i*.21,y+.08,.824)
    eye=[x,y-2.0,1.7];look=[x,y+.2,1.4]
    # Side bays are viewed from the central aisle to avoid the entrance glazing.
    if slug=='video':eye=[-3.7,4.9,1.85];look=[x,y+.05,1.35]
    if slug=='brand':eye=[-3.4,4.85,1.85];look=[x,y+.1,1.35]
    for suffix,pos in [('Camera',eye),('Target',look)]:
        e=bpy.data.objects.new('AB_'+suffix+'_'+name,None);current.objects.link(e);e.parent=parent;e.location=pos
    manifest.append({'id':slug,'object':'AB_Service_'+name,'anchor':'AB_Anchor_'+name,'eye':eye,'look':look,'label':label})
    # Local area lighting under the mezzanine, rather than lights above the slab.
    ld=bpy.data.lights.new('AB Services / '+slug,'AREA');ld.energy=85;ld.shape='DISK';ld.size=1.8;ld.color=(.78,.86,1)
    lo=bpy.data.objects.new(ld.name,ld);current.objects.link(lo);lo.location=(x,y-.1,2.5)
    parent=None

# Reuse original Neon meshes and the already verified IK posing helpers.
exec(compile(open(ROOT+'/scripts/arcticbase-six-neon.py',encoding='utf-8').read(),'neon_helpers','exec'))
placements=[(2,(-5.68,7.20,.023),True,'web'),(7,(-3.50,6.88,.03),False,'social'),(8,(-1.32,7.20,.023),True,'graphic'),(9,(-5.72,4.04,.023),True,'video'),(10,(-.74,3.93,.025),False,'brand'),(11,(-2.14,4.03,.025),False,'brand')]
actors=[]
for idx,pos,sit,slug in placements:
    e=create(idx);relax(e)
    if sit:seated(e,pos)
    else:standing(e,pos,math.pi if idx==7 else (math.pi/2 if idx==10 else -math.pi/2))
    if sit:
        hand(e,'l',(pos[0]-.12,pos[1]+.52,.85));hand(e,'r',(pos[0]+.22,pos[1]+.52,.85))
    elif idx==7:
        hand(e,'r',(-3.18,7.12,1.37),False);head_turn(e,.12)
    elif idx==10:
        hand(e,'r',(-1.15,4.08,1.06),False);head_turn(e,-.18)
    else:
        hand(e,'l',(-1.85,4.12,.98),False);head_turn(e,.2)
    e['root']['AB_service']=slug
    actors.append({'id':idx,'root':e['root'].name,'service':slug,'seated':sit,'bounds':bounds(e)})

S['AB_services_version']='services-20261127-v1'
os.makedirs(STAGE,exist_ok=True)
json.dump(manifest,open(STAGE+'/zones.json','w'),indent=2)
json.dump(archived,open(STAGE+'/archived-objects.json','w'),indent=2)
allowed=set(archived+['02 / BRAND title'])
for e in NEON:
    if e['id']==2:allowed.update(o.name for o in [e['root'],e['rig'],*e['meshes']])
changes=[n for n,v in before.items() if n not in allowed and (n not in bpy.data.objects or snapshot(bpy.data.objects[n])!=v)]
assert not changes, 'Changes outside Brand room: '+str(changes)
report={'archivedObjects':len(archived),'unchangedOriginalObjects':len(before)-len(allowed),'outsideRoomChanges':changes,'zones':manifest,'actors':actors}
json.dump(report,open(STAGE+'/blender-validation.json','w'),indent=2)
for im in bpy.data.images:
    if im.source=='FILE' and not im.packed_file:
        try:im.pack()
        except Exception:pass
bpy.ops.wm.save_as_mainfile(filepath=STAGE+'/Arcticbase_Studio_Services_Updated.blend')
print('SERVICES BUILD COMPLETE',json.dumps({'zones':len(manifest),'actors':len(actors),'archived':len(archived),'outsideChanges':changes}))
