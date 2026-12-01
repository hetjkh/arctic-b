import bpy,json,collections,os
s=bpy.context.scene
r={'modifiers':[],'curves':[],'hidden':[],'collections':[]}
r['savedRender']={'engine':s.render.engine,'device':s.cycles.device,'samples':s.cycles.samples,'denoise':s.cycles.use_denoising,'view':s.view_settings.view_transform,'look':s.view_settings.look,'exposure':s.view_settings.exposure,'simplify':s.render.use_simplify}
r['lights']=sum(o.type=='LIGHT' for o in s.objects)
r['hero']=[]
for mat in bpy.data.materials:
    if not mat.get('AB_baked_hero') or mat.name.startswith('_AB_SOURCE'):continue
    p=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    maps=[]
    for n in mat.node_tree.nodes:
        if n.type=='TEX_IMAGE' and n.name.startswith('AB_BAKED_'):
            maps.append({'node':n.name,'size':list(n.image.size),'space':n.image.colorspace_settings.name,'packed':bool(n.image.packed_file)})
    r['hero'].append({'name':mat.name,'connections':{k:[l.from_node.type for l in p.inputs[k].links] for k in ['Base Color','Roughness','Normal']},'maps':maps,'missingUV':sum(o.type=='MESH' and any(sl.material==mat for sl in o.material_slots) and not o.data.uv_layers for o in s.objects)})
import bmesh
items=json.load(open(r'C:\Users\Admin\Downloads\wings-wheelss\.arcticbase-export\realism-20261126\inward-meshes.json'))
remaining=[];checked=0
for item in items:
    if item['rig']:continue
    obj=bpy.data.objects.get(item['name'])
    if not obj:remaining.append(item['name']+' MISSING');continue
    bm=bmesh.new();bm.from_mesh(obj.data)
    if bm.calc_volume(signed=True)<0:remaining.append(obj.name)
    bm.free();checked+=1
r['normalValidation']={'checked':checked,'remainingInward':remaining}
for c in bpy.data.collections:
    if c.hide_render or c.hide_viewport:r['collections'].append((c.name,c.hide_viewport,c.hide_render,len(c.objects)))
for o in s.objects:
    if o.hide_get() and not o.hide_render:r['hidden'].append((o.name,o.type))
    for m in o.modifiers:
        if m.type in ['SUBSURF','MULTIRES','NODES','PARTICLE_SYSTEM']:
            r['modifiers'].append({'object':o.name,'type':m.type,'render':m.show_render,'view':m.show_viewport,'levels':getattr(m,'levels',None),'render_levels':getattr(m,'render_levels',None)})
    if o.type in ['CURVE','FONT']:
        r['curves'].append({'object':o.name,'res':o.data.resolution_u,'renderRes':o.data.render_resolution_u,'bevel':o.data.bevel_resolution})
path=r'C:\Users\Admin\Downloads\wings-wheelss\.arcticbase-export\realism-20261126\render-audit.json'
open(path,'w').write(json.dumps(r,indent=2))
print('High subdivisions',[(x['object'],x['render_levels']) for x in r['modifiers'] if x['render_levels'] and x['render_levels']>2])
print('Node modifiers',[(x['object'],x['type']) for x in r['modifiers'] if x['type']=='NODES'][:20])
print('Hidden but renderable',len(r['hidden']),r['hidden'][:15]);print('Hidden collections',r['collections'])
print('Max curve render resolution',max((v['renderRes'] for v in r['curves']),default=0))
print('Saved render',r['savedRender']);print('Normal verification',r['normalValidation']);print('Hero UV and packed maps',[(x['name'],x['missingUV'],all(m['packed'] for m in x['maps'])) for x in r['hero']])
