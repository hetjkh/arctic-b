const fs = require('fs');
const sharp = require('sharp');
const root = '.arcticbase-export/six-neon/';
(async () => {
  const { TGALoader } = await import('three/examples/jsm/loaders/TGALoader.js');
  const file = root + 'studio-compatible.glb';
  const src = fs.readFileSync(file), jl = src.readUInt32LE(12);
  const doc = JSON.parse(src.subarray(20, 20 + jl));
  const binHeader = 20 + jl, binLength = src.readUInt32LE(binHeader);
  const parts = [src.subarray(binHeader + 8, binHeader + 8 + binLength)];
  let offset = binLength;
  for (const [name, slug] of [['NeonHair', 'neon-hair'], ['NeonBrows', 'neon-brows']]) {
    // The packed originals are TGA files. Decode their exact RGB and alpha, with no resampling.
    const original = fs.readFileSync(root + slug + '.png');
    const decoded = new TGALoader().parse(original.buffer.slice(original.byteOffset, original.byteOffset + original.byteLength));
    const info = { width: decoded.width, height: decoded.height };
    const alpha = await sharp(root + slug + '-alpha.png').extractChannel(0).raw().toBuffer();
    const pixels = info.width * info.height;
    if (alpha.length !== pixels) throw Error('Unexpected channel count');
    let normalError = 0, flippedError = 0;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      const i = y * info.width + x, flipped = (info.height - 1 - y) * info.width + x;
      normalError += Math.abs(decoded.data[i*4+3] - alpha[i]);
      flippedError += Math.abs(decoded.data[flipped*4+3] - alpha[i]);
    }
    const flip = flippedError < normalError;
    const encodeSRGB = byte => { const linear = byte / 255; return Math.round(255 * (linear <= 0.0031308 ? linear * 12.92 : 1.055 * linear ** (1 / 2.4) - 0.055)); };
    const packed = Buffer.alloc(pixels * 4);
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      const i = y * info.width + x, source = ((flip ? info.height - 1 - y : y) * info.width + x) * 4;
      for (let c = 0; c < 3; c++) packed[i*4+c] = name === 'NeonBrows' ? encodeSRGB(decoded.data[source+c]) : decoded.data[source+c];
      // Original HairShaderMain uses alpha ** (2 - 2 * Alpha Strength), with strength 0.8.
      packed[i*4+3] = Math.round(255 * (alpha[i] / 255) ** 0.4);
    }
    const rgba = await sharp(packed, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
    fs.writeFileSync(root + slug + '-web.png', rgba);
    const pad = (4 - offset % 4) % 4;
    if (pad) { parts.push(Buffer.alloc(pad)); offset += pad; }
    const view = doc.bufferViews.length;
    doc.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: rgba.length });
    parts.push(rgba); offset += rgba.length;
    const image = doc.images.length; doc.images.push({ name: slug, mimeType: 'image/png', bufferView: view });
    const texture = doc.textures.length; doc.textures.push({ source: image, sampler: 0 });
    const mat = doc.materials.find(m => m.name === name);
    mat.pbrMetallicRoughness = { baseColorTexture: { index: texture, texCoord: 0 }, metallicFactor: 0, roughnessFactor: name === 'NeonHair' ? 0.65 : 0.75 };
    mat.alphaMode = 'BLEND'; delete mat.alphaCutoff; mat.doubleSided = true;
    console.log('Embedded original colour and alpha:', name, rgba.length, 'bytes; alpha orientation error', Math.min(normalError, flippedError) / pixels);
  }
  const pad = (4 - offset % 4) % 4; if (pad) { parts.push(Buffer.alloc(pad)); offset += pad; }
  doc.buffers[0].byteLength = offset;
  let json = Buffer.from(JSON.stringify(doc)); json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)]);
  const head = Buffer.alloc(20); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + json.length + offset, 8); head.writeUInt32LE(json.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
  const bin = Buffer.alloc(8); bin.writeUInt32LE(offset); bin.writeUInt32LE(0x004e4942, 4);
  fs.writeFileSync(file, Buffer.concat([head, json, bin, ...parts]));
})().catch(e => { console.error(e); process.exitCode = 1; });
