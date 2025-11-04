#!/usr/bin/env node
const { app } = require('electron');
const { captureSnapshot } = require('../src/offline/snapshot');
const { loadAppConfig } = require('../src/config');

// Run Electron in headless-ish mode to access app paths
app.whenReady().then(async () => {
  const cfg = loadAppConfig();
  await captureSnapshot(cfg.url);
  console.log('Snapshot complete');
  app.quit();
});
