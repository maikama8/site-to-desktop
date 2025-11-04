const path = require('path');
const fs = require('fs');
const { app } = require('electron');
const Store = require('electron-store');

function parseProfileFromArgv(argv = process.argv) {
  const pFlag = argv.find(a => a === '--profile' || a.startsWith('--profile='));
  if (!pFlag) return null;
  if (pFlag === '--profile') {
    const idx = argv.indexOf(pFlag);
    return argv[idx + 1] || null;
  }
  return pFlag.split('=')[1] || null;
}

function getActiveProfileName() {
  return process.env.STD_PROFILE || parseProfileFromArgv(process.argv) || 'main';
}

const DEFAULTS = {
  url: 'https://example.com',
  width: 1200,
  height: 800,
  title: 'Site to Desktop',
  productName: 'Site to Desktop',
  kiosk: false,
  profileName: 'main',
  offline: {
    inlineAssets: true,
    scheduleMinutes: 0,
    preferSnapshot: true
  },
  security: {
    offlineCSP: "default-src 'self' data: blob:; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'"
  },
  privacy: {
    blockThirdPartyCookies: true,
    blockCrossSiteTracking: true,
    geolocation: 'deny',
    httpsOnly: true,
    rememberForms: true
  },
  rules: {
    // simple allow/deny patterns, glob-like with '*' wildcard
    allow: [],
    deny: [
      "*://*.malware/*",
      "*://*.tracker/*",
      "*://*.doubleclick.net/*",
      "*://*.googlesyndication.com/*",
      "*://*.google-analytics.com/*",
      "*://*.facebook.net/*",
      "*://*.mixpanel.com/*",
      "*://*.segment.com/*"
    ],
    // Optional per-origin injections
    inject: {
      // "https://example.com": { css: "body{outline:1px solid red}", js: "console.log('hello')" }
    }
  },
  analytics: {
    enabled: false,
    webhookUrl: ''
  },
  apis: {
    // name: { baseUrl, headers?: Record<string,string> }
  },
  layout: {
    mode: 'single', // 'single' | 'split-vertical' | 'split-horizontal'
    secondUrl: ''
  },
  pages: {
    // label: path relative to assets/pages, e.g., "Welcome": "welcome.html"
  },
  startup: {
    openAtLogin: false,
    startMinimized: false
  },
  theme: {
    css: ''
  }
};

const store = new Store({ name: `preferences-${getActiveProfileName()}` });

function readJson(filePath) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function mergeDeep(base, extra) {
  if (Array.isArray(base)) return extra ?? base;
  if (typeof base !== 'object' || base === null) return extra ?? base;
  const out = { ...base };
  for (const [k, v] of Object.entries(extra || {})) {
    if (Array.isArray(v) || typeof v !== 'object' || v === null) out[k] = v;
    else out[k] = mergeDeep(base[k], v);
  }
  return out;
}

function loadRepoConfigRaw() {
  return readJson(path.join(app.getAppPath(), 'config.json'));
}

function loadAppConfig() {
  const repoConfig = loadRepoConfigRaw();
  const persisted = store.get('config') || {};
  const active = getActiveProfileName();
  // apply repo base
  let merged = mergeDeep(DEFAULTS, mergeDeep(repoConfig, persisted));
  // apply per-profile override if present
  const profileOverrides = (repoConfig.profiles && repoConfig.profiles[active]) || null;
  if (profileOverrides) {
    merged = mergeDeep(merged, profileOverrides);
  }
  // ensure profileName reflects the active one
  merged.profileName = active;
  return merged;
}

function saveAppConfig(partial) {
  const current = store.get('config') || {};
  store.set('config', mergeDeep(current, partial));
}

function watchConfig(onChange) {
  const configPath = path.join(app.getAppPath(), 'config.json');
  if (fs.existsSync(configPath)) {
    fs.watch(configPath, { persistent: false }, () => {
      onChange?.();
    });
  }
}

module.exports = {
  DEFAULTS,
  loadAppConfig,
  saveAppConfig,
  watchConfig,
  // Expose for tests
  mergeDeep,
  getActiveProfileName,
  parseProfileFromArgv,
  loadRepoConfigRaw
};
