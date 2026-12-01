const fs=require('fs');
const input=process.argv[2]||'public/models/arcticbase-studio.glb';
const fd=fs.openSync(input,'r'),header=Buffer.alloc(20);fs.readSync(fd,header,0,20,0);
if(header.toString('ascii',0,4)!=='glTF')throw Error('Invalid GLB magic');
const buffer=Buffer.alloc(header.readUInt32LE(12));fs.readSync(fd,buffer,0,buffer.length,20);fs.closeSync(fd);
const doc=JSON.parse(buffer);const names=['01 / graphite powdercoat','02 / anodized black','03 / smoked European oak','04 / honed basalt concrete','07 / saddle leather','08 / warm ivory','09 / brushed aluminum','16 / charcoal woven carpet'];
const materialChecks=names.map(name=>{
 const m=doc.materials.find(m=>m.name===name);const result={name,found:!!m,color:!!m?.pbrMetallicRoughness?.baseColorTexture,roughness:!!m?.pbrMetallicRoughness?.metallicRoughnessTexture,normal:!!m?.normalTexture};
 if(!result.found||!result.color||!result.roughness||!result.normal)throw Error('Missing baked texture slots: '+JSON.stringify(result));
 return result;
});
const report={path:require('path').resolve(input),bytes:fs.statSync(input).size,glbVersion:header.readUInt32LE(4),lengthValid:header.readUInt32LE(8)===fs.statSync(input).size,materials:materialChecks,animations:doc.animations?.length||0,meshes:doc.meshes?.length||0,images:doc.images?.length||0,embeddedImages:doc.images?.every(i=>i.bufferView!==undefined),draco:doc.extensionsUsed?.includes('KHR_draco_mesh_compression')||false};
fs.writeFileSync('.arcticbase-export/'+(report.draco?'optimized':'raw')+'-verification.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
