const fs = require('fs');
const assert = require('assert/strict');
const file = process.argv[2];
const b = fs.readFileSync(file), length = b.readUInt32LE(12);
const doc = JSON.parse(b.subarray(20, 20 + length));
assert.equal(b.readUInt32LE(8), b.length);
assert.equal(doc.buffers.length, 1);
const binLength = b.readUInt32LE(20 + length);
for (const v of doc.bufferViews) assert((v.byteOffset || 0) + v.byteLength <= binLength);
for (const image of doc.images) { assert(image.bufferView !== undefined); assert(!image.uri); }
const imageFor = texture => doc.images[doc.textures[texture.index].source];
let texturedPrimitives = 0, primitives = 0;
for (const mesh of doc.meshes) for (const p of mesh.primitives) {
  primitives++;
  assert(p.attributes.POSITION !== undefined);
  assert(p.attributes.NORMAL !== undefined, 'Missing surface normals');
  const m = doc.materials[p.material];
  for (const texture of [m?.pbrMetallicRoughness?.baseColorTexture, m?.normalTexture, m?.emissiveTexture, m?.pbrMetallicRoughness?.metallicRoughnessTexture].filter(Boolean)) {
    assert(imageFor(texture), 'Missing texture image');
    const uv = texture.extensions?.KHR_texture_transform?.texCoord ?? texture.texCoord ?? 0;
    assert(p.attributes['TEXCOORD_' + uv] !== undefined, 'Missing mapped UV channel');
  }
  if (m?.pbrMetallicRoughness?.baseColorTexture) texturedPrimitives++;
}
assert.equal(doc.animations.length, 17);
for (const m of doc.materials.filter(m => /Neon|working display|anatomical skin/.test(m.name))) {
  assert(m.pbrMetallicRoughness?.baseColorTexture, 'Lost original texture: ' + m.name);
}
const report = { file, bytes: b.length, primitives, texturedPrimitives, embeddedImages: doc.images.length, animations: doc.animations.length, skins: doc.skins.length, draco: doc.extensionsUsed.includes('KHR_draco_mesh_compression'), valid: true };
fs.writeFileSync('.arcticbase-export/realism-20261126/final-glb-validation.json', JSON.stringify(report, null, 2));
console.log(report);
