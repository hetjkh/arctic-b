import bpy, os, json, shutil
from mathutils import Vector
ROOT=r'C:\Users\Admin\Downloads\wings-wheelss'
PROJECT=r'C:\Users\Admin\Downloads\the-unboxings\Arcticbase_Blender'
DEST=os.path.join(PROJECT,'baked','realism')
os.makedirs(DEST,exist_ok=True)
HERO=[('01 / graphite powdercoat','powdercoat'),('02 / anodized black','anodized'),('03 / smoked European oak','oak'),('04 / honed basalt concrete','basalt'),('07 / saddle leather','leather'),('08 / warm ivory','ivory'),('09 / brushed aluminum','aluminum'),('16 / charcoal woven carpet','carpet')]
def install_maps(start,end):
    for name,slug in HERO[start:end]:
        m=bpy.data.materials[name]
        for suffix in ['color','rough','normal']:
            dest=os.path.join(DEST,slug+'_'+suffix+'.png')
            shutil.copy2(os.path.join(ROOT,'.arcticbase-export','realism-20261126','maps',slug+'_'+suffix+'.png'),dest)
            image=bpy.data.images.load(dest,check_existing=True)
            image.colorspace_settings.name='sRGB' if suffix=='color' else 'Non-Color'
            image.pack()
            node=next(n for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and n.name=='AB_BAKED_'+suffix.upper())
            node.image=image
        m['AB_realism_maps']='Refined unlit color + roughness + tangent normal; originals preserved in baked/'
        print('Installed',name)

def light_scene():
    s=bpy.context.scene
    s.render.engine='CYCLES';s.cycles.device='GPU';s.cycles.samples=256;s.cycles.use_denoising=True
    s.cycles.adaptive_threshold=0.025;s.cycles.max_bounces=10;s.cycles.diffuse_bounces=4;s.cycles.glossy_bounces=4;s.cycles.transmission_bounces=6
    s.cycles.preview_samples=24;s.render.use_simplify=False
    s.view_settings.view_transform='AgX'
    try:s.view_settings.look='AgX - Medium High Contrast'
    except Exception:pass
    s.view_settings.exposure=0.25
    bg=next((n for n in s.world.node_tree.nodes if n.type=='BACKGROUND'),None)
    if bg:bg.inputs['Color'].default_value=(0.46,0.56,0.74,1);bg.inputs['Strength'].default_value=0.09
    for o in s.objects:
        if o.type=='MESH':o.visible_shadow=True
        if o.type!='LIGHT':continue
        if o.name.startswith('Architectural softbox'):
            o.data.energy=280 if o.location.y<2 else 180;o.data.size=2.0
        elif 'ceiling' in o.name:
            o.data.energy=240;o.data.size=1.4
        elif o.name.startswith('Upper warm'):
            o.data.energy=260;o.data.size=2.3
        elif o.name.startswith('Gallery grazing'):
            o.data.energy=190;o.data.size=1.3
        elif o.name=='Welcome key':o.data.energy=330;o.data.size=1.7
        elif o.name=='Welcome amber rim':o.data.energy=100
        o.data.color=(0.82,0.90,1.0)
        if hasattr(o.data,'use_shadow'):o.data.use_shadow=True
    coll=bpy.data.collections.get('ARCTICBASE / photographic lighting')
    if not coll:coll=bpy.data.collections.new('ARCTICBASE / photographic lighting');s.collection.children.link(coll)
    specs=[
      ('Atrium / soft key',(-1.5,-4,5.1),(0,-3.6,0.4),380,2.2),
      ('Meeting / ceiling key',(10.2,-5.8,2.85),(10.2,-6,0.7),160,1.5),
      ('People / facial fill',(-2,-6.7,3.3),(-1,-4,1.2),95,2.0),
      ('Studio / cool rim',(3.5,-0.2,4.6),(0,-3,1.1),180,1.8),
      ('Display bounce / west',(-1.7,-5.75,1.55),(-1.7,-6,0.9),3,0.6),
      ('Display bounce / east',(1.7,-2.45,1.55),(1.7,-2.7,0.9),3,0.6),
    ]
    for name,pos,aim,power,size in specs:
        o=bpy.data.objects.get(name)
        if not o:
            data=bpy.data.lights.new(name,'AREA');o=bpy.data.objects.new(name,data);coll.objects.link(o)
        o.location=pos;o.rotation_euler=(Vector(aim)-o.location).to_track_quat('-Z','Y').to_euler()
        o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=(0.82,0.90,1)
    s['AB_lighting_upgrade']='2026-11-26 / zoned area lights, lower world fill, restored outward geometry normals, no light in albedo'
    print('Lighting hierarchy installed:',sum(o.type=='LIGHT' for o in s.objects),'lights; Cycles GPU 256 samples, AgX')

def fix_display_fronts():
    count=0
    for o in bpy.context.scene.objects:
        if o.type!='MESH' or not o.name.startswith('Display / luminous canvas'):continue
        slot=next((i for i,s in enumerate(o.material_slots) if s.material and s.material.name.startswith('UP / working display /')),None)
        if slot is None:continue
        uv=o.data.uv_layers.active
        # Real front: -Y in local display coordinates. Reproject only the display face.
        xs=[v.co.x for v in o.data.vertices];zs=[v.co.z for v in o.data.vertices]
        for p in o.data.polygons:
            p.material_index=slot if p.normal.y < -0.9 else 0
            if p.material_index==slot and uv:
                for li in p.loop_indices:
                    v=o.data.vertices[o.data.loops[li].vertex_index].co
                    uv.data[li].uv=((v.x-min(xs))/(max(xs)-min(xs)),(v.z-min(zs))/(max(zs)-min(zs)))
        # The canvas sits proud of its backing; give compressed web geometry reliable clearance.
        for v in o.data.vertices:
            if v.co.y<0:v.co.y-=0.006
        o.data.update();count+=1
    print('Real display fronts corrected with UVs:',count)
