const fs=require('fs'),assert=require('assert/strict');
const read=p=>{const b=fs.readFileSync(p);assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(8),b.length);return {bytes:b.length,json:JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))};};
const {bytes,json:d}=read('public/models/arcticbase-studio.glb');
const original=read('.arcticbase-export/services/backup/arcticbase-studio.glb');
const zones=JSON.parse(fs.readFileSync('.arcticbase-export/services/zones.json'));
for(const z of zones){
  const root=d.nodes.find(n=>n.name===z.object);assert(root&&root.children?.length,'Missing service group '+z.id);
  assert(d.nodes.find(n=>n.name===z.anchor),'Missing interaction anchor '+z.id);
  const key=z.object.replace('AB_Service_','');
  for(const [prefix,p]of [['AB_Camera_',z.eye],['AB_Target_',z.look]]){
    const node=d.nodes.find(n=>n.name===prefix+key);assert(node);
    const expected=[p[0],p[2],-p[1]];assert(node.translation.every((v,i)=>Math.abs(v-expected[i])<1e-5),'Incorrect service camera '+z.id);
  }
}
assert(d.skins.length===11,'Expected five original actors outside and six inside Services');
assert.deepEqual(d.animations.map(a=>a.name).sort(),original.json.animations.map(a=>a.name).sort(),'Original animation clips changed');
for(const camera of original.json.cameras)assert(d.cameras.some(c=>c.name===camera.name),'Original room or tour camera missing: '+camera.name);
assert(d.images.every(i=>i.bufferView!==undefined&&!i.uri),'All textures must be embedded');
assert(bytes<original.bytes,'Model size regressed');
assert(!d.nodes.some(n=>n.name==='NEON_02 / placement'),'Old in-room character must stay archived');
const report={bytes,megabytes:bytes/1e6,previousBytes:original.bytes,reductionPercent:100*(1-bytes/original.bytes),zones:zones.map(z=>z.id),meshes:d.meshes.length,skins:d.skins.length,animations:d.animations.length,embeddedImages:d.images.length,externalImages:0};
fs.writeFileSync('.arcticbase-export/services/glb-validation.json',JSON.stringify(report,null,2));console.log(report);
