// Preserve the requested subtle normal PNGs when optimize/prune removes near-flat maps.
const fs=require('fs');
const file=process.argv[2]||'public/models/arcticbase-studio.glb';const src=fs.readFileSync(file);
const mapDirectory=process.argv[3]||'C:/Users/Admin/Downloads/the-unboxings/Arcticbase_Blender/baked';
const jsonLength=src.readUInt32LE(12),doc=JSON.parse(src.subarray(20,20+jsonLength));
const binHeader=20+jsonLength;const binLength=src.readUInt32LE(binHeader);
const parts=[src.subarray(binHeader+8,binHeader+8+binLength)];let offset=binLength;
const names=[['01 / graphite powdercoat','powdercoat'],['02 / anodized black','anodized'],['03 / smoked European oak','oak'],['04 / honed basalt concrete','basalt'],['07 / saddle leather','leather'],['08 / warm ivory','ivory'],['09 / brushed aluminum','aluminum'],['16 / charcoal woven carpet','carpet']];
const restored=[];
doc.images??=[];doc.textures??=[];doc.bufferViews??=[];
for(const [name,slug] of names){
 const mat=doc.materials.find(m=>m.name===name);if(!mat)throw Error('Missing material '+name);
 if(mat.normalTexture)continue;
 const data=fs.readFileSync(mapDirectory+'/'+slug+'_normal.png');
 const padding=(4-offset%4)%4;if(padding){parts.push(Buffer.alloc(padding));offset+=padding;}
 const view=doc.bufferViews.length;doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:data.length});parts.push(data);offset+=data.length;
 const image=doc.images.length;doc.images.push({name:slug+'_normal',mimeType:'image/png',bufferView:view});
 const texture=doc.textures.length;doc.textures.push({name:slug+'_normal',source:image});mat.normalTexture={index:texture,texCoord:0,scale:1};restored.push(name);
}
const tail=(4-offset%4)%4;if(tail){parts.push(Buffer.alloc(tail));offset+=tail;}
doc.buffers[0].byteLength=offset;
let json=Buffer.from(JSON.stringify(doc));const pad=(4-json.length%4)%4;if(pad)json=Buffer.concat([json,Buffer.alloc(pad,32)]);
const head=Buffer.alloc(20);head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(20+json.length+8+offset,8);head.writeUInt32LE(json.length,12);head.writeUInt32LE(0x4e4f534a,16);
const bh=Buffer.alloc(8);bh.writeUInt32LE(offset,0);bh.writeUInt32LE(0x004e4942,4);
fs.writeFileSync(file,Buffer.concat([head,json,bh,...parts]));
fs.writeFileSync('.arcticbase-export/restored-normal-maps.json',JSON.stringify(restored,null,2));console.log('Restored baked normal PNGs:',restored);
