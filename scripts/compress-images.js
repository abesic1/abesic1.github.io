#!/usr/bin/env node
// Compress raw images into lightweight .webp for assets/images/.
// Setup: npm install sharp
// Usage: node scripts/compress-images.js [input=raw] [output=assets/images] [--width=1400] [--quality=78] [--force]
// raw/poster-04.png becomes assets/images/poster-04.webp
'use strict';

const fs = require('fs');
const path = require('path');

let sharp;
try {
  sharp = require('sharp');
} catch (e) {
  console.error('sharp is missing. Run: npm install sharp');
  process.exit(1);
}

const args = process.argv.slice(2);
const flags = {};
const positional = [];
for (const a of args) {
  if (a.startsWith('--')) {
    const [k, v] = a.slice(2).split('=');
    flags[k] = v === undefined ? true : v;
  } else {
    positional.push(a);
  }
}

const ROOT = path.resolve(__dirname, '..');
const IN_DIR = path.resolve(positional[0] || path.join(ROOT, 'raw'));
const OUT_DIR = path.resolve(positional[1] || path.join(ROOT, 'assets', 'images'));
const MAX_W = parseInt(flags.width || '1400', 10);
const QUALITY = parseInt(flags.quality || '78', 10);
const FORCE = Boolean(flags.force);
const EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.tif', '.tiff', '.avif', '.heic']);

const kb = (n) => (n / 1024).toFixed(1) + ' KB';

async function main() {
  if (!fs.existsSync(IN_DIR)) {
    console.error(`Input folder not found: ${IN_DIR}`);
    process.exit(1);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const files = fs.readdirSync(IN_DIR).filter((f) => EXTS.has(path.extname(f).toLowerCase()));
  if (!files.length) {
    console.log('No images in ' + IN_DIR);
    return;
  }

  console.log(`Compressing ${files.length} images to ${OUT_DIR} (max ${MAX_W}px, quality ${QUALITY})\n`);
  let before = 0, after = 0, done = 0, skipped = 0;

  for (const file of files) {
    const src = path.join(IN_DIR, file);
    const base = path.basename(file, path.extname(file))
      .toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const dest = path.join(OUT_DIR, base + '.webp');

    if (path.resolve(src) === path.resolve(dest)) { skipped++; continue; }

    const srcStat = fs.statSync(src);
    if (!FORCE && fs.existsSync(dest) && fs.statSync(dest).mtimeMs >= srcStat.mtimeMs) {
      console.log(`  skip ${file} (up to date, use --force)`);
      skipped++;
      continue;
    }

    try {
      const info = await sharp(src, { animated: false })
        .rotate()
        .resize({ width: MAX_W, withoutEnlargement: true })
        .webp({ quality: QUALITY, effort: 6, smartSubsample: true })
        .toFile(dest);
      before += srcStat.size;
      after += info.size;
      done++;
      const pct = Math.round((1 - info.size / srcStat.size) * 100);
      console.log(`  ${file} -> ${path.basename(dest)}  ${kb(srcStat.size)} -> ${kb(info.size)} (-${pct}%)`);
    } catch (err) {
      console.error(`  failed ${file}: ${err.message}`);
    }
  }

  console.log(`\nDone. ${done} compressed, ${skipped} skipped.`);
  if (done) console.log(`Total ${kb(before)} -> ${kb(after)}.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
