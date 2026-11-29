// Usage: node scripts/assets.cjs <silk.png> <crystal.png> <orb.png> <star.png>
const sharp = require('sharp');
const fs = require('node:fs');
fs.mkdirSync('public/assets', { recursive: true });
const sizes = { silk: 1440, crystal: 680, orb: 320, star: 160 };
Promise.all(Object.entries(sizes).map(async ([name, size], index) => {
  let asset = sharp(process.argv[index + 2]);
  if (name !== 'silk' && (await asset.metadata()).hasAlpha) {
    const { data, info } = await asset.raw().toBuffer({ resolveWithObject: true });
    let left = info.width, right = 0, top = info.height, bottom = 0;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * info.channels + info.channels - 1] < 30) continue;
      left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
    if (right > left && bottom > top) asset = asset.extract({ left, top, width: right - left + 1, height: bottom - top + 1 });
  }
  await asset.resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true }).webp({ quality: 88 }).toFile('public/assets/' + name + '.webp');
})).catch(error => { console.error(error); process.exitCode = 1; });
