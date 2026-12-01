// Add restrained, material-specific microstructure to the existing unlit PBR maps.
// Originals stay untouched; lighting and AO are never multiplied into base colour.
const sharp = require('sharp');
const fs = require('fs');
const input = 'C:/Users/Admin/Downloads/the-unboxings/Arcticbase_Blender/baked/';
const output = '.arcticbase-export/realism-20261126/maps/';
fs.mkdirSync(output, { recursive: true });
const definitions = [
  ['powdercoat', 1024, 0.055, 0.025, 0.025], ['anodized', 1024, 0.035, 0.018, 0.018],
  ['oak', 2048, 0.16, 0.055, 0.06], ['basalt', 2048, 0.07, 0.045, 0.035],
  ['leather', 1024, 0.075, 0.045, 0.055], ['ivory', 1024, 0.025, 0.022, 0.016],
  ['aluminum', 1024, 0.045, 0.06, 0.045], ['carpet', 2048, 0.12, 0.04, 0.11],
];
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const tau = 2 * Math.PI;
async function main() {
  for (const [slug, size, colorAmplitude, roughAmplitude, slope] of definitions) {
    const height = new Float32Array(size * size);
    const color = await sharp(input + slug + '_color.png').resize(size, size).removeAlpha().raw().toBuffer();
    const roughSource = await sharp(input + slug + '_rough.png').resize(size, size).removeAlpha().raw().toBuffer();
    let seed = 43;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      const noise = (seed >>> 0) / 4294967296 - 0.5;
      let h = noise;
      if (slug === 'oak') {
        const warp = 0.6 * Math.sin(tau * v * 3) + 0.28 * Math.sin(tau * v * 11 + tau * u * 2);
        h = 0.55 * Math.sin(tau * u * 38 + warp) + 0.23 * Math.sin(tau * u * 133 + warp * 2) + noise * 0.25;
      } else if (slug === 'carpet') {
        h = Math.sin(tau * u * 180) * Math.sin(tau * v * 180) * 0.65 + noise * 0.35;
      } else if (slug === 'aluminum') {
        h = Math.sin(tau * v * 270) * 0.35 + Math.sin(tau * v * 103) * 0.25 + noise * 0.2;
      } else if (slug === 'leather') {
        h = Math.sin(tau * u * 95 + Math.sin(tau * v * 47)) * Math.sin(tau * v * 89 + Math.cos(tau * u * 53)) * 0.5 + noise * 0.25;
      } else if (slug === 'basalt') {
        h = 0.25 * Math.sin(tau * u * 13 + Math.sin(tau * v * 9)) + 0.25 * Math.cos(tau * v * 19 + Math.sin(tau * u * 7)) + noise * 0.45;
      }
      height[y * size + x] = h;
    }
    const normal = Buffer.alloc(size * size * 3), rough = Buffer.alloc(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = y * size + x, h = height[i];
      for (let c = 0; c < 3; c++) color[i * 3 + c] = clamp(Math.round(color[i * 3 + c] * (1 + h * colorAmplitude)), 0, 255);
      rough[i] = clamp(Math.round(roughSource[i * 3] + h * roughAmplitude * 255), 0, 255);
      const dx = (height[y * size + (x + 1) % size] - height[y * size + (x + size - 1) % size]) * slope;
      const dy = (height[((y + 1) % size) * size + x] - height[((y + size - 1) % size) * size + x]) * slope;
      const len = Math.hypot(dx, dy, 1);
      normal[i * 3] = Math.round((-dx / len * 0.5 + 0.5) * 255);
      // Image rows run downwards; tangent green points upwards (OpenGL/glTF convention).
      normal[i * 3 + 1] = Math.round((dy / len * 0.5 + 0.5) * 255);
      normal[i * 3 + 2] = Math.round((1 / len * 0.5 + 0.5) * 255);
    }
    for (const [suffix, data, channels] of [['color', color, 3], ['rough', rough, 1], ['normal', normal, 3]]) {
      await sharp(data, { raw: { width: size, height: size, channels } }).png().toFile(output + slug + '_' + suffix + '.png');
    }
    console.log('Refined', slug, size);
  }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
