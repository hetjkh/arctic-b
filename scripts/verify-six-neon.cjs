const fs = require('fs');
const assert = require('assert/strict');
const { Matrix4, Vector3, Quaternion, Vector4 } = require('three');
const folder = '.arcticbase-export/six-neon/';
function read(file) {
  const bytes = fs.readFileSync(file), jl = bytes.readUInt32LE(12);
  assert.equal(bytes.toString('ascii',0,4),'glTF'); assert.equal(bytes.readUInt32LE(8),bytes.length);
  return { bytes, doc: JSON.parse(bytes.subarray(20,20+jl)), bin: bytes.subarray(28+jl) };
}
const raw = read(folder+'studio-raw.glb');
const optimized = read(process.argv[2] || folder+'studio-optimized.glb');
const native = JSON.parse(fs.readFileSync(folder+'blender-validation.json'));
function summarize(asset) {
  const { doc, bin } = asset;
  assert.equal(doc.skins.length,6);
  assert(!doc.nodes.some(n=>(n.name||'').startsWith('PERSON /')));
  for (const v of doc.bufferViews) assert((v.byteOffset||0)+v.byteLength<=bin.length);
  for (const image of doc.images) assert(image.bufferView!==undefined && !image.uri);
  const actors={};
  for (const n of doc.nodes) {
    const id=n.extras?.AB_neon_id;
    if (!id || n.mesh===undefined) continue;
    actors[id]??={meshNodes:0,skins:new Set(),triangles:0};
    actors[id].meshNodes++; assert(n.skin!==undefined);actors[id].skins.add(n.skin);
    for (const p of doc.meshes[n.mesh].primitives) {
      actors[id].triangles+=(p.indices===undefined?doc.accessors[p.attributes.POSITION].count:doc.accessors[p.indices].count)/3;
      assert(p.attributes.JOINTS_0!==undefined && p.attributes.WEIGHTS_0!==undefined);
    }
  }
  assert.equal(Object.keys(actors).length,6);
  for (const a of Object.values(actors)) assert.equal(a.skins.size,1);
  assert.equal(new Set(Object.values(actors).flatMap(a=>[...a.skins])).size,6);
  for (const name of ['NeonHair','NeonBrows','NeonFace','NeonSkin','NeonDress','NeonBandage','NeonShoes']) {
    const m=doc.materials.find(m=>m.name===name);
    assert(m?.pbrMetallicRoughness?.baseColorTexture,'Missing original material texture: '+name);
    if (['NeonHair','NeonBrows'].includes(name)) assert.equal(m.alphaMode,'BLEND');
  }
  return Object.fromEntries(Object.entries(actors).map(([id,a])=>[id,{...a,skins:[...a.skins]}]));
}
// Raw shader groups are adapted only in the compatible/optimized file.
const actors=summarize(optimized);
const rawCounts={};
for (const n of raw.doc.nodes) if(n.mesh!==undefined && n.extras?.AB_neon_id) {
  const id=n.extras.AB_neon_id;rawCounts[id]??=0;
  for(const p of raw.doc.meshes[n.mesh].primitives)rawCounts[id]+=(p.indices===undefined?raw.doc.accessors[p.attributes.POSITION].count:raw.doc.accessors[p.indices].count)/3;
}
const zeroArea={};
for(const n of raw.doc.nodes)if(n.mesh!==undefined&&n.extras?.AB_neon_id){
  const id=n.extras.AB_neon_id;zeroArea[id]??=0;
  for(const p of raw.doc.meshes[n.mesh].primitives){
    const pos=accessor(p.attributes.POSITION),index=p.indices===undefined?i=>[i]:accessor(p.indices),count=p.indices===undefined?raw.doc.accessors[p.attributes.POSITION].count:raw.doc.accessors[p.indices].count;
    for(let i=0;i<count;i+=3){
      const a=pos(index(i)[0]),b=pos(index(i+1)[0]),c=pos(index(i+2)[0]);
      const u=b.map((v,k)=>v-a[k]),v=c.map((x,k)=>x-a[k]);
      const x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0];
      if(x*x+y*y+z*z<1e-24)zeroArea[id]++;
    }
  }
}
for(const [id,a]of Object.entries(actors)){
  const removed=rawCounts[id]-a.triangles;
  assert(removed>=0&&removed<=zeroArea[id],'Non-degenerate character topology changed: '+id);
  a.originalTriangles=rawCounts[id];a.originalZeroAreaTriangles=zeroArea[id];a.removedZeroAreaTriangles=removed;
}
const world=[];
function walk(index,parent) {
  const n=raw.doc.nodes[index],local=new Matrix4();
  if(n.matrix)local.fromArray(n.matrix);
  else local.compose(new Vector3(...(n.translation||[0,0,0])),new Quaternion(...(n.rotation||[0,0,0,1])),new Vector3(...(n.scale||[1,1,1])));
  world[index]=parent.clone().multiply(local);for(const child of n.children||[])walk(child,world[index]);
}
for(const root of raw.doc.scenes[raw.doc.scene||0].nodes)walk(root,new Matrix4());
function accessor(index) {
  const a=raw.doc.accessors[index],v=raw.doc.bufferViews[a.bufferView],count={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type];
  const sizes={5121:1,5123:2,5125:4,5126:4},size=sizes[a.componentType],start=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||count*size;
  return i=>Array.from({length:count},(_,c)=>{
    const at=start+i*stride+c*size;let value=a.componentType===5126?raw.bin.readFloatLE(at):a.componentType===5123?raw.bin.readUInt16LE(at):a.componentType===5125?raw.bin.readUInt32LE(at):raw.bin.readUInt8(at);
    if(a.normalized)value/=a.componentType===5121?255:65535;return value;
  });
}
const feet=[];
for(const node of raw.doc.nodes.filter(n=>n.mesh!==undefined && n.extras?.AB_neon_id && n.name.includes('NeonShoes'))) {
  const skin=raw.doc.skins[node.skin],ibm=accessor(skin.inverseBindMatrices);
  const matrices=skin.joints.map((j,i)=>world[j].clone().multiply(new Matrix4().fromArray(ibm(i))));
  const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
  for(const p of raw.doc.meshes[node.mesh].primitives) {
    const pos=accessor(p.attributes.POSITION),joints=accessor(p.attributes.JOINTS_0),weights=accessor(p.attributes.WEIGHTS_0),count=raw.doc.accessors[p.attributes.POSITION].count;
    for(let i=0;i<count;i++) {
      const xyz=pos(i),js=joints(i),ws=weights(i),result=new Vector4(0,0,0,0);
      for(let k=0;k<4;k++)if(ws[k])result.add(new Vector4(...xyz,1).applyMatrix4(matrices[js[k]]).multiplyScalar(ws[k]));
      for(let c=0;c<3;c++){low[c]=Math.min(low[c],result.getComponent(c));high[c]=Math.max(high[c],result.getComponent(c));}
    }
  }
  const id=node.extras.AB_neon_id,nativeRow=native.characters.find(x=>x.id===id);
  assert(Math.abs(low[1]-nativeRow.soleZ)<0.002,'Exported foot height differs from Blender: '+id+' '+low[1]+' vs '+nativeRow.soleZ);
  const expectedLow=[nativeRow.shoeBounds[0][0],nativeRow.shoeBounds[0][2],-nativeRow.shoeBounds[1][1]],expectedHigh=[nativeRow.shoeBounds[1][0],nativeRow.shoeBounds[1][2],-nativeRow.shoeBounds[0][1]];
  for(let c=0;c<3;c++)assert(low[c]>=expectedLow[c]-0.002&&high[c]<=expectedHigh[c]+0.002,'Exported character position differs from Blender: '+id);
  feet.push({id,webBounds:[low,high],blenderSoleZ:nativeRow.soleZ});
}
assert.equal(feet.length,6);
const old=read(folder+'before.glb').doc;
const expected=old.animations.map(a=>a.name).filter(n=>!n.startsWith('PERSON /'));
for(const name of expected)assert(optimized.doc.animations.some(a=>a.name===name),'Missing environment animation '+name);
const report={path:process.argv[2]||folder+'studio-optimized.glb',bytes:optimized.bytes.length,skins:6,actors,feet,environmentAnimations:expected,embeddedImages:optimized.doc.images.length,characterSimplification:false,onlyZeroAreaTrianglesRemoved:true};
fs.writeFileSync(folder+'glb-verification.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
