const { app, BrowserWindow, ipcMain, Notification: ElectronNotification } = require('electron');
const log = require('electron-log');
const path = require('path');

const { loadAppConfig, watchConfig } = require('./src/config');
const { createMainWindow } = require('./src/window');
const { setupTray } = require('./src/tray');
const { captureSnapshot, getSnapshotDir, ensureOfflinePage, getLatestSnapshotPath } = require('./src/offline/snapshot');
const { saveAppConfig, loadRepoConfigRaw } = require('./src/config');
const { toggleKiosk } = require('./src/kiosk');
const { relaunchWithProfile } = require('./src/profile');
const { getConfigSummary, updateConfig } = require('./src/config_api');
const { buildMenu } = require('./src/menu');
const { getStatus: getLicenseStatus, validateLicense } = require('./src/license');
// CRITICAL: License enforcement module - DO NOT REMOVE
const { enforceLicense, startPeriodicValidation } = require('./src/license-guard');
const { performIntegrityCheck, watchLicenseFiles, startPeriodicIntegrityCheck } = require('./src/license-integrity');

log.initialize({ preload: true });

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

let mainWindow;
let currentConfig;
let lastHttpUrl = null;

const { hardenSession } = require('./src/security');
const { applyPrivacy } = require('./src/privacy');
const { initAnalytics } = require('./src/analytics');
const { createWindowWithUrl } = require('./src/windowManager');
const { startClipboardWatcher, getClipboardHistory } = require('./src/clipboard');

app.whenReady().then(async () => {
  currentConfig = loadAppConfig();
  // Apply runtime app name (affects macOS menu/dock)
  try { app.setName(currentConfig.productName || currentConfig.title || app.getName()); } catch {}

  // CRITICAL: Check file integrity BEFORE license validation
  log.info('Checking license system integrity...');
  const integrityCheck = performIntegrityCheck(app.getAppPath());
  
  if (!integrityCheck.valid) {
    log.error('LICENSE SYSTEM INTEGRITY FAILED:', integrityCheck.error);
    // Create integrity failure window
    const failWindow = new BrowserWindow({
      width: 800,
      height: 700,
      title: 'System Error',
      resizable: false,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      }
    });
    
    await failWindow.loadFile(path.join(app.getAppPath(), 'assets', 'license-failure.html'));
    
    // Block all normal app functionality
    failWindow.on('closed', () => {
      app.quit();
    });
    
    return; // Stop all app initialization
  }
  
  log.info('License system integrity verified');

  // CRITICAL: Strict license validation - CANNOT BE BYPASSED
  log.info('Performing license validation...');
  const licenseResult = await enforceLicense(currentConfig);
  
  if (!licenseResult.valid) {
    log.error('LICENSE VALIDATION FAILED:', licenseResult.error);
    // Create license failure window
    const failWindow = new BrowserWindow({
      width: 800,
      height: 700,
      title: 'License Required',
      resizable: false,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      }
    });
    
    await failWindow.loadFile(path.join(app.getAppPath(), 'assets', 'license-failure.html'));
    
    // Block all normal app functionality
    failWindow.on('closed', () => {
      app.quit();
    });
    
    return; // Stop all app initialization
  }

  log.info('License validation successful');
  
  // Start periodic license re-validation in background (every hour)
  startPeriodicValidation(currentConfig, () => {
    log.error('License validation failed during runtime check');
    if (mainWindow) {
      mainWindow.loadFile(path.join(app.getAppPath(), 'assets', 'license-failure.html'));
    }
  });
  
  // Start periodic file integrity checks in background (every hour)
  // This runs alongside license validation for double protection
  startPeriodicIntegrityCheck(app.getAppPath(), (integrityInfo) => {
    log.error('FILE INTEGRITY CHECK FAILED:', integrityInfo);
    if (mainWindow) {
      mainWindow.loadFile(path.join(app.getAppPath(), 'assets', 'license-failure.html'));
      setTimeout(() => {
        app.quit();
      }, 3000);
    }
  });
  
  // Watch for file tampering during runtime (immediate detection)
  watchLicenseFiles(app.getAppPath(), (tamperInfo) => {
    log.error('LICENSE FILE TAMPERING DETECTED:', tamperInfo);
    if (mainWindow) {
      mainWindow.loadFile(path.join(app.getAppPath(), 'assets', 'license-failure.html'));
      setTimeout(() => {
        app.quit();
      }, 3000);
    }
  });

  mainWindow = await createMainWindow(currentConfig);

  // Security hardening + privacy on the window's session
  hardenSession(mainWindow.webContents.session, {
    appPath: app.getAppPath(),
    snapshotDir: getSnapshotDir(),
    offlineCSP: currentConfig.security?.offlineCSP,
    httpsOnlyOrigins: currentConfig.privacy?.httpsOnly ? [new URL(currentConfig.url).origin] : []
  });
  applyPrivacy(mainWindow.webContents.session, currentConfig.privacy || {});

  // Load target URL
  const targetUrl = currentConfig.url || 'https://example.com';
  try {
    if (targetUrl === '__DEMO__') {
      await mainWindow.loadFile(require('path').join(app.getAppPath(), 'assets', 'pages', 'demo.html'));
    } else {
      await mainWindow.loadURL(targetUrl);
    }
  } catch (e) {
    log.error('Initial load failed, attempting offline fallback', e);
    if (currentConfig.offline?.preferSnapshot) {
      try {
        const p = getLatestSnapshotPath();
        if (p) {
          await mainWindow.loadFile(require('path').join(p, 'index.html'));
        } else {
          await ensureOfflinePage(mainWindow);
        }
      } catch { await ensureOfflinePage(mainWindow); }
    } else {
      await ensureOfflinePage(mainWindow);
    }
  }

  // Track last successful http(s) navigation
  const updateLast = (url) => {
    try { const u = new URL(url); if (u.protocol === 'http:' || u.protocol === 'https:') lastHttpUrl = url; } catch {}
  };
  mainWindow.webContents.on('did-navigate', (_e, url) => updateLast(url));
  mainWindow.webContents.on('did-navigate-in-page', (_e, url) => updateLast(url));

  // Offline fallback on load failures
  mainWindow.webContents.on('did-fail-load', async (event, errorCode, errorDesc, validatedURL) => {
    log.warn('did-fail-load', { errorCode, errorDesc, validatedURL });
    if (currentConfig.offline?.preferSnapshot) {
      try {
        const p = getLatestSnapshotPath();
        if (p) {
          await mainWindow.loadFile(require('path').join(p, 'index.html'));
          return;
        }
      } catch {}
    }
    await ensureOfflinePage(mainWindow);
  });

  // App menu
  buildMenu({
    onNewWindow: async () => {
      await createWindowWithUrl(currentConfig.url, currentConfig.profileName);
    },
    onBack: () => { if (mainWindow?.webContents?.canGoBack()) mainWindow.webContents.goBack(); },
    onForward: () => { if (mainWindow?.webContents?.canGoForward()) mainWindow.webContents.goForward(); },
    onToggleDevTools: () => {
      if (!mainWindow) return;
      if (mainWindow.webContents.isDevToolsOpened()) mainWindow.webContents.closeDevTools();
      else mainWindow.webContents.openDevTools({ mode: 'detach' });
    },
    onPrint: () => { mainWindow?.webContents?.print({ printBackground: true }); },
    onPrintOptions: () => { const { openPrintWindow } = require('./src/print'); openPrintWindow(); },
    onExport: () => ipcMain.emit('menu:export'),
    onImport: () => ipcMain.emit('menu:import'),
    onCheckUpdates: () => ipcMain.emit('menu:checkUpdates')
  });

  // Tray
  startClipboardWatcher();
  const trayHandle = setupTray({
    onShow: () => mainWindow?.show(),
    onHide: () => mainWindow?.hide(),
    getProfiles: () => Object.keys((loadRepoConfigRaw().profiles || {})),
    getCurrentProfile: () => currentConfig.profileName,
    onSwitchProfile: (name) => relaunchWithProfile(name),
    onOpenPreferences: () => {
      const { openPreferences } = require('./src/preferences');
      openPreferences();
    },
    getPages: () => {
      const { getPagesList } = require('./src/pages');
      return getPagesList(currentConfig);
    },
    onOpenPage: async (p) => {
      try { await mainWindow.loadFile(p.file); } catch (e) {}
    },
    onNewWindow: async () => {
      const url = currentConfig.url;
      await createWindowWithUrl(url, currentConfig.profileName);
    },
    onToggleDevTools: () => {
      if (!mainWindow) return;
      if (mainWindow.webContents.isDevToolsOpened()) mainWindow.webContents.closeDevTools();
      else mainWindow.webContents.openDevTools({ mode: 'detach' });
    },
    onClearCache: async () => {
      await mainWindow.webContents.session.clearCache();
    },
    onSnapshot: async () => {
      try {
        await captureSnapshot(currentConfig.url, currentConfig.offline || {});
      } catch (e) {
        log.error('Snapshot failed', e);
      }
    },
    getKiosk: () => mainWindow?.isKiosk?.() || false,
    getAppName: () => currentConfig.productName || currentConfig.title || 'Site to Desktop',
    onToggleKiosk: () => {
      const next = toggleKiosk(mainWindow, saveAppConfig);
      currentConfig.kiosk = next;
      trayHandle.refresh();
    },
    onQuit: () => app.quit(),
    getClipboard: () => getClipboardHistory(),
    onClipboardSelect: (text) => {
      const { clipboard } = require('electron');
      clipboard.writeText(text || '');
    }
  });

  // Menu-export/import handlers
  const { dialog } = require('electron');
  const { exportConfigToPath, importConfigFromPath } = require('./src/config_io');
  ipcMain.on('menu:export', async () => {
    const res = await dialog.showSaveDialog({ title: 'Export Settings', defaultPath: 'settings.json', filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (res.canceled || !res.filePath) return;
    exportConfigToPath(currentConfig, res.filePath);
  });
  ipcMain.on('menu:import', async () => {
    const res = await dialog.showOpenDialog({ title: 'Import Settings', properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (res.canceled || !res.filePaths?.length) return;
    const imported = importConfigFromPath(res.filePaths[0]);
    currentConfig = updateConfig(imported || {});
    await mainWindow.loadURL(currentConfig.url);
  });
  ipcMain.on('menu:checkUpdates', async () => {
    try { const { autoUpdater } = require('electron-updater'); await autoUpdater.checkForUpdatesAndNotify(); } catch {}
  });

  // Analytics
  const analytics = initAnalytics(currentConfig);
  analytics.track('app_started', { profile: currentConfig.profileName }).catch(() => {});

  // IPC
  ipcMain.handle('snapshot:capture', async () => {
    await captureSnapshot(currentConfig.url, currentConfig.offline || {});
    return true;
  });

  ipcMain.handle('app:getVersion', () => app.getVersion());
  ipcMain.handle('api:request', async (_e, { name, path: apiPath, options }) => {
    try {
      const api = currentConfig.apis?.[name];
      if (!api) return { ok: false, error: 'Unknown API' };
      const u = new URL(api.baseUrl.replace(/\/$/, '') + '/' + String(apiPath || '').replace(/^\//, ''));
      const res = await fetch(u.toString(), {
        method: (options?.method || 'GET').toUpperCase(),
        headers: { ...(api.headers || {}), ...(options?.headers || {}) },
        body: options?.body ? JSON.stringify(options.body) : undefined
      });
      const text = await res.text();
      return { ok: res.ok, status: res.status, body: text };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  ipcMain.handle('live:inject', async (_e, { kind, content }) => {
    if (!mainWindow) return false;
    if (kind === 'css') await mainWindow.webContents.insertCSS(String(content));
    if (kind === 'js') await mainWindow.webContents.executeJavaScript(String(content));
    return true;
  });
  ipcMain.handle('print:getPrinters', async () => {
    try { return await mainWindow.webContents.getPrintersAsync(); } catch { return []; }
  });
  ipcMain.handle('print:withOptions', async (_e, opts) => {
    return await new Promise(resolve => {
      try {
        mainWindow.webContents.print({
          silent: !!opts.deviceName, // if device specified, print directly
          deviceName: opts.deviceName,
          printBackground: !!opts.printBackground,
          landscape: !!opts.landscape,
          copies: Number(opts.copies || 1)
        }, (success) => resolve(success));
      } catch (e) { resolve(false); }
    });
  });
  ipcMain.handle('print:dialog', async () => {
    return await new Promise(resolve => {
      try { mainWindow.webContents.print({ silent: false, printBackground: true }, (success) => resolve(success)); } catch (e) { resolve(false); }
    });
  });
  ipcMain.handle('config:get', () => getConfigSummary());
  ipcMain.handle('config:update', (_e, partial) => {
    currentConfig = updateConfig(partial);
    return currentConfig;
  });
  ipcMain.handle('profile:switch', (_e, name) => { relaunchWithProfile(name); return true; });
  ipcMain.handle('nav:back', () => { if (mainWindow?.webContents?.canGoBack()) mainWindow.webContents.goBack(); return true; });
  ipcMain.handle('nav:forward', () => { if (mainWindow?.webContents?.canGoForward()) mainWindow.webContents.goForward(); return true; });
  ipcMain.handle('nav:reload', () => { mainWindow?.webContents?.reload(); return true; });
  ipcMain.handle('nav:print', () => { mainWindow?.webContents?.print({ printBackground: true }); return true; });
  ipcMain.handle('nav:home', () => { if (currentConfig?.url) mainWindow?.loadURL(currentConfig.url); return true; });
  ipcMain.handle('notify:show', (_e, { title, body }) => { new ElectronNotification({ title: String(title||'Notification'), body: String(body||'') }).show(); return true; });
  ipcMain.handle('license:get', () => getLicenseStatus());
  ipcMain.handle('license:validate', async (_e, key) => { const res = await validateLicense(key, currentConfig?.analytics?.webhookUrl || ''); return res; });
  ipcMain.handle('nav:lastUrl', () => lastHttpUrl || currentConfig.url);
  ipcMain.handle('nav:go', async (_e, url) => { try { await mainWindow.loadURL(url || currentConfig.url); return true; } catch { return false; } });
  ipcMain.handle('snapshot:openLatest', async () => {
    const { getLatestSnapshotPath } = require('./src/offline/snapshot');
    const p = getLatestSnapshotPath();
    if (p) { await mainWindow.loadFile(require('path').join(p, 'index.html')); return true; }
    return false;
  });
  ipcMain.handle('window:control', (_e, action) => {
    try {
      switch (action) {
        case 'close': mainWindow?.close(); break;
        case 'minimize': mainWindow?.minimize(); break;
        case 'maximize': if (mainWindow?.isMaximized()) mainWindow.unmaximize(); else mainWindow?.maximize(); break;
        default: break;
      }
      return true;
    } catch { return false; }
  });

  // React to config changes
  watchConfig(() => {
    currentConfig = loadAppConfig();
    log.info('Config reloaded');
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow(currentConfig).then(win => {
        mainWindow = win;
        mainWindow.loadURL(currentConfig.url);
      });
    }
  });

  // Snapshot schedule
  const minutes = Number(currentConfig.offline?.scheduleMinutes || 0);
  if (minutes > 0) {
    setInterval(() => {
      captureSnapshot(currentConfig.url, currentConfig.offline || {}).catch(() => {});
    }, minutes * 60 * 1000);
  }

  // Optional auto-updates (requires publish/signing config)
  try {
    const { autoUpdater } = require('electron-updater');
    autoUpdater.logger = log;
    autoUpdater.checkForUpdatesAndNotify().catch(err => log.warn('autoUpdater check failed', err.message));
  } catch (e) {
    log.warn('autoUpdater not active');
  }
});

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
