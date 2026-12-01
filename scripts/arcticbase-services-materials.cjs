// Reuse the original, already validated Neon alpha textures after Blender export.
const fs=require('fs');
const input=process.argv[2]||'.arcticbase-export/services/studio-compatible.glb';
const src=fs.readFileSync(input),jl=src.readUInt32LE(12),doc=JSON.parse(src.subarray(20,20+jl));
const length=src.readUInt32LE(20+jl),parts=[src.subarray(28+jl,28+jl+length)];let offset=length;
const zones=JSON.parse(fs.readFileSync('.arcticbase-export/services/zones.json'));
for(const zone of zones){
  const key=zone.object.replace('AB_Service_','');
  for(const [prefix,position] of [['AB_Camera_',zone.eye],['AB_Target_',zone.look]]){
    const node=doc.nodes.find(n=>n.name===prefix+key);if(!node)throw Error('Missing interaction anchor '+prefix+key);
    node.translation=[position[0],position[2],-position[1]];
  }
}
for(const [name,file] of [['NeonHair','neon-hair-web.png'],['NeonBrows','neon-brows-web.png']]){
  const bytes=fs.readFileSync('.arcticbase-export/six-neon/'+file);
  const pad=(4-offset%4)%4;if(pad){parts.push(Buffer.alloc(pad));offset+=pad;}
  const view=doc.bufferViews.length;doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length});parts.push(bytes);offset+=bytes.length;
  const image=doc.images.length;doc.images.push({name,mimeType:'image/png',bufferView:view});
  const texture=doc.textures.length;doc.textures.push({source:image});
  const mat=doc.materials.find(m=>m.name===name);if(!mat)throw Error('Missing original Neon material '+name);
  mat.pbrMetallicRoughness={baseColorTexture:{index:texture},metallicFactor:0,roughnessFactor:.7};mat.alphaMode='BLEND';mat.doubleSided=true;delete mat.alphaCutoff;
}
// Transparent architectural accents use the same restrained alpha as Blender.
for(const m of doc.materials){if(m.name==='AB Services / ribbed glass'){m.alphaMode='BLEND';m.doubleSided=true;m.pbrMetallicRoughness.baseColorFactor[3]=.18;}}
const pad=(4-offset%4)%4;if(pad){parts.push(Buffer.alloc(pad));offset+=pad;}doc.buffers[0].byteLength=offset;
let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
const head=Buffer.alloc(20);head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+json.length+offset,8);head.writeUInt32LE(json.length,12);head.writeUInt32LE(0x4e4f534a,16);
const bin=Buffer.alloc(8);bin.writeUInt32LE(offset);bin.writeUInt32LE(0x004e4942,4);fs.writeFileSync(input,Buffer.concat([head,json,bin,...parts]));
console.log('Reused original Neon colour/alpha and preserved Services glass.');
