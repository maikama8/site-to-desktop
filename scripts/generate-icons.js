#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const iconGen = require('icon-gen');
const sharp = require('sharp');

function parseArg(key, def) {
  const a = process.argv.find(x => x.startsWith(`--${key}=`));
  if (a) return a.split('=')[1];
  return def;
}

(async () => {
  const input = parseArg('input', 'assets/icon.png');
  const out = parseArg('out', 'assets/icons');
  if (!fs.existsSync(input)) {
    console.error(`Input icon not found: ${input}`);
    process.exit(1);
  }
  fs.mkdirSync(out, { recursive: true });

  // Generate mac icns and win ico via icon-gen
  await iconGen(input, out, { report: true, modes: ['icns', 'ico'] });

  // Generate linux png sizes
  const pngDir = path.join(out, 'png');
  fs.mkdirSync(pngDir, { recursive: true });
  const sizes = [16, 24, 32, 48, 64, 128, 256, 512, 1024];
  for (const s of sizes) {
    const dest = path.join(pngDir, `icon_${s}x${s}.png`);
    await sharp(input).resize(s, s).png().toFile(dest);
  }

  // Move outputs to expected names
  const icnsSrc = path.join(out, path.basename(input, path.extname(input)) + '.icns');
  const icoSrc = path.join(out, path.basename(input, path.extname(input)) + '.ico');
  const icnsDest = path.join(out, 'icon.icns');
  const icoDest = path.join(out, 'icon.ico');
  if (fs.existsSync(icnsSrc)) fs.renameSync(icnsSrc, icnsDest);
  if (fs.existsSync(icoSrc)) fs.renameSync(icoSrc, icoDest);

  console.log(`Icons generated at ${out}`);
})();