import bpy, json, os, contextlib, io
ROOT=r'C:\Users\Admin\Downloads\wings-wheelss'
stage=os.path.join(ROOT,'.arcticbase-export','realism-20261126')
assert bpy.context.scene.get('AB_lighting_upgrade'), 'Expected the saved lighting-upgraded source'
colors={}
for m in bpy.data.materials:
    if m.name.startswith('_AB_SOURCE') or not m.use_nodes:continue
    p=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if not p:continue
    s=p.inputs['Base Color'];v=list(s.default_value);mode='default'
    if s.is_linked:
        n=s.links[0].from_node
        if n.type=='VALTORGB':
            es=list(n.color_ramp.elements);v=[sum(e.color[i] for e in es)/len(es) for i in range(4)];mode='ramp'
        elif n.type=='MIX_RGB' and n.blend_type=='MULTIPLY':v=list(n.inputs[2].default_value);mode='multiply'
        else:mode='keep'
    colors[m.name]={'color':v,'mode':mode,'rough':p.inputs['Roughness'].default_value,'roughLinked':p.inputs['Roughness'].is_linked,'metal':p.inputs['Metallic'].default_value}
open(os.path.join(ROOT,'.arcticbase-export','material-export-colors.json'),'w').write(json.dumps(colors))
print('Verified saved source:',bpy.data.filepath,bpy.context.scene.get('AB_lighting_upgrade'),flush=True)
path=os.path.join(ROOT,'scripts','arcticbase-export-baked.py');log=io.StringIO()
with contextlib.redirect_stdout(log):
    exec(compile(open(path,encoding='utf-8').read(),path,'exec'),{'AB_EXPORT_OUT':os.path.join(stage,'studio-raw.glb')})
open(os.path.join(stage,'export.log'),'w').write(log.getvalue())
print(log.getvalue()[-1200:],flush=True)
