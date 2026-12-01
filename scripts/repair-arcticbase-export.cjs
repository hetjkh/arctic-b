// Repair unsupported Blender shader inputs in the export, keeping the source scene intact.
const fs = require('fs');
const input = process.argv[2] || '.arcticbase-export/arcticbase-baked-raw.glb';
const output = process.argv[3] || 'public/models/arcticbase-studio.glb';
const src = fs.readFileSync(input);
const jl = src.readUInt32LE(12);
const doc = JSON.parse(src.subarray(20, 20 + jl));
const bin = Buffer.from(src.subarray(28 + jl));
const colors = JSON.parse(fs.readFileSync('.arcticbase-export/material-export-colors.json'));
const report = { colors: [], tints: [], screens: [], glass: [] };
for (const mat of doc.materials) {
  const source = colors[mat.name];
  if (!source) continue;
  const p = mat.pbrMetallicRoughness ??= {};
  if (source.mode === 'ramp' && !p.baseColorTexture) {
    p.baseColorFactor = source.color;
    report.colors.push(mat.name);
  }
  if (source.mode === 'multiply' && p.baseColorTexture) {
    p.baseColorFactor = source.color;
    report.tints.push(mat.name);
  }
  if (source.roughLinked && !p.metallicRoughnessTexture) p.roughnessFactor = source.rough;
  if (mat.name === '15 / architectural clear glass') {
    // Refraction of the bright IBL obscures the interior in the web viewer.
    delete mat.extensions?.KHR_materials_transmission;
    p.baseColorFactor = [...source.color.slice(0, 3), 0.12];
    mat.alphaMode = 'BLEND';
    mat.doubleSided = true;
    report.glass.push(mat.name);
  }
}
const moved = new Set();
for (const node of doc.nodes) {
  if (process.argv.includes('--fronts-correct')) break;
  if (!node.name?.startsWith('Display / luminous canvas') || node.mesh === undefined) continue;
  for (const primitive of doc.meshes[node.mesh].primitives) {
    if (!doc.materials[primitive.material]?.name.startsWith('UP / working display /')) continue;
    const index = primitive.attributes.POSITION;
    if (moved.has(index)) continue;
    moved.add(index);
    const a = doc.accessors[index], v = doc.bufferViews[a.bufferView];
    if (a.componentType !== 5126 || a.type !== 'VEC3') throw Error('Unexpected display position format');
    const start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || 12;
    for (let i = 0; i < a.count; i++) {
      const at = start + i * stride + 8;
      // Leave enough clearance to survive Draco position quantization across the building.
      bin.writeFloatLE(-bin.readFloatLE(at) + 0.006, at);
    }
    const low = a.min[2], high = a.max[2];
    a.min[2] = -high + 0.006; a.max[2] = -low + 0.006;
    report.screens.push(node.name);
  }
}
let json = Buffer.from(JSON.stringify(doc));
json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)]);
const head = Buffer.alloc(20); head.write('glTF'); head.writeUInt32LE(2, 4);
head.writeUInt32LE(28 + json.length + bin.length, 8); head.writeUInt32LE(json.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
const bh = Buffer.alloc(8); bh.writeUInt32LE(bin.length); bh.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(output, Buffer.concat([head, json, bh, bin]));
fs.writeFileSync('.arcticbase-export/material-repair-report.json', JSON.stringify(report, null, 2));
console.log(Object.fromEntries(Object.entries(report).map(([k, v]) => [k, v.length])));
