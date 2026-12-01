// Batch the existing full studio without flattening service interaction hierarchies.
const {createRequire}=require('module');
const fs=require('fs');
const sdk=createRequire(process.env.GLTF_TRANSFORM_PACKAGE||'C:/Users/Admin/AppData/Local/npm-cache/_npx/a6797f7ff67bb1f2/node_modules/@gltf-transform/cli/package.json');
const {NodeIO,PropertyType}=sdk('@gltf-transform/core');
const {ALL_EXTENSIONS}=sdk('@gltf-transform/extensions');
const {flatten,join,prune,draco,mergeDocuments,dedup}=sdk('@gltf-transform/functions');
const draco3d=sdk('draco3dgltf');
(async()=>{
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco3d.createDecoderModule(),'draco3d.encoder':await draco3d.createEncoderModule()});
  const doc=await io.read('.arcticbase-export/services/studio-optimized.glb'),root=doc.getRoot();
  const nodes=root.listNodes().filter(n=>/^AB_Service_[A-Za-z]+$/.test(n.getName()));
  if(nodes.length!==5)throw Error('Expected five service groups');
  if(process.argv.includes('--include-support-patch')&&fs.existsSync('.arcticbase-export/services/services-supports.glb')) {
    const source=await io.read('.arcticbase-export/services/services-supports.glb');
    if(source.getRoot().listNodes().filter(n=>n.getMesh()).length!==20)throw Error('Unexpected support-only export');
    const map=mergeDocuments(doc,source);
    const zones=JSON.parse(fs.readFileSync('.arcticbase-export/services/zones.json'));
    for(const src of source.getRoot().listNodes().filter(n=>n.getMesh())) {
      const copy=map.get(src),id=src.getName().split(' / ')[2];
      const target=nodes.find(n=>n.getName()===zones.find(z=>z.id===id)?.object);
      if(!target)throw Error('Unassigned display support '+src.getName());
      for(const scene of source.getRoot().listScenes())map.get(scene).removeChild(copy);
      target.addChild(copy);
    }
    for(const scene of source.getRoot().listScenes())map.get(scene).dispose();
    await doc.transform(dedup({propertyTypes:[PropertyType.MATERIAL]}));
  }
  const protectedNodes=new Set();for(const n of nodes)n.traverse(c=>protectedNodes.add(c));
  // flatten respects animated parent hierarchies. These transient channels protect
  // the five service roots during that transform and never enter the exported file.
  const guard=doc.createAnimation('temporary hierarchy guard');
  const channels=nodes.map(n=>doc.createAnimationChannel().setTargetNode(n).setTargetPath('translation'));
  channels.forEach(c=>guard.addChannel(c));
  const before=root.listNodes().filter(n=>n.getMesh()).length;
  await doc.transform(flatten({cleanup:false}));
  guard.dispose();channels.forEach(c=>c.dispose());
  await doc.transform(join({cleanup:false}),prune({keepLeaves:true,keepAttributes:true,keepIndices:true}),draco({method:'edgebreaker'}));
  for(const n of nodes){if(!n.listChildren().some(c=>c.getMesh()))throw Error('Service hierarchy was lost');}
  const after=root.listNodes().filter(n=>n.getMesh()).length;
  await io.write('.arcticbase-export/services/studio-batched.glb',doc);
  const report={meshNodesBefore:before,meshNodesAfter:after,displaySupportParts:20,serviceGroups:nodes.map(n=>n.getName()),bytes:fs.statSync('.arcticbase-export/services/studio-batched.glb').size};
  fs.writeFileSync('.arcticbase-export/services/batching-validation.json',JSON.stringify(report,null,2));console.log(report);
})().catch(e=>{console.error(e);process.exit(1)});
