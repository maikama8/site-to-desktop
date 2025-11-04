#!/usr/bin/env node
const { spawn } = require('child_process');

function parseArgv(argv) {
  const idx = argv.indexOf('--profile');
  if (idx !== -1 && argv[idx + 1]) return argv[idx + 1];
  const kv = argv.find(a => a.startsWith('--profile='));
  return kv ? kv.split('=')[1] : null;
}

const profile = parseArgv(process.argv) || process.env.PROFILE || 'main';
const env = { ...process.env, STD_PROFILE: profile };

const child = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['electron', '.'], {
  stdio: 'inherit',
  env
});

child.on('exit', (code) => process.exit(code));