// Match the final editable Blender placement through the character's intact parent transform.
const fs=require('fs');
const root='.arcticbase-export/six-neon/';
const file=root+'studio-raw.glb',src=fs.readFileSync(file),jl=src.readUInt32LE(12);
const doc=JSON.parse(src.subarray(20,20+jl)),bin=src.subarray(28+jl);
const row=JSON.parse(fs.readFileSync(root+'blender-validation.json')).characters.find(x=>x.id===6);
const node=doc.nodes.find(n=>n.name===row.root);
if(!node||node.extras?.AB_neon_id!==6)throw Error('Missing actor parent');
const before=node.translation;node.translation=[row.position[0],row.position[2],-row.position[1]];
let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
const header=Buffer.alloc(20);header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+bin.length,8);header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);
const bh=Buffer.alloc(8);bh.writeUInt32LE(bin.length);bh.writeUInt32LE(0x004e4942,4);
fs.writeFileSync(file,Buffer.concat([header,json,bh,bin]));
fs.writeFileSync(root+'final-placement-adjustment.json',JSON.stringify({node:node.name,before,after:node.translation},null,2));
console.log('Matched Blender placement:',node.name,node.translation);
