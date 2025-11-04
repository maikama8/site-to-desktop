const fs = require('fs');

function exportConfigToPath(config, outPath) {
  const data = JSON.stringify(config, null, 2);
  fs.writeFileSync(outPath, data, 'utf8');
  return true;
}

function importConfigFromPath(inPath) {
  const raw = fs.readFileSync(inPath, 'utf8');
  const obj = JSON.parse(raw);
  return obj;
}

module.exports = { exportConfigToPath, importConfigFromPath };