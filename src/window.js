const { BrowserWindow, shell, app } = require('electron');
const path = require('path');
const WindowState = require('electron-window-state');
const log = require('electron-log');
const { applyRules } = require('./rules');
const { ensureOfflinePage } = require('./offline/snapshot');

async function createMainWindow(config) {
  const mainWindowState = WindowState({
    defaultWidth: config.width || 1200,
    defaultHeight: config.height || 800
  });

  const win = new BrowserWindow({
    x: mainWindowState.x,
    y: mainWindowState.y,
    width: mainWindowState.width,
    height: mainWindowState.height,
    show: true,
    title: config.title || 'Site to Desktop',
    kiosk: !!config.kiosk,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      javascript: true,
      preload: path.join(app.getAppPath(), 'src', 'preload.js'),
      devTools: true,
      partition: `persist:${config.profileName || 'main'}`
    }
  });

  mainWindowState.manage(win);

  // Open new windows externally by default
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Downloads on the window's session
  win.webContents.session.on('will-download', (event, item) => {
    const filename = item.getFilename();
    const savePath = path.join(app.getPath('downloads'), filename);
    item.setSavePath(savePath);
  });

  // Apply rules (navigation filtering, injections)
  applyRules(win.webContents, config);

  // Loading overlay (fast, with minimal delay to avoid flicker)
  let overlayTimer;
  const overlayDelayMs = 80;
  const showOverlay = () => {
    win.webContents.executeJavaScript(`(function(){
      if (document.getElementById('__std_loading')) return;
      const d=document.createElement('div');
      d.id='__std_loading';
      d.style='position:fixed;inset:0;background:#ffffffc7;backdrop-filter:blur(2px);display:flex;align-items:center;justify-content:center;z-index:2147483647;transition:opacity .12s';
      d.innerHTML='<div style="font:13px system-ui;display:flex;align-items:center;gap:10px"><span class="spinner" style="width:12px;height:12px;border:2px solid #888;border-top-color:transparent;border-radius:50%;display:inline-block;animation:spin .5s linear infinite"></span> Loading…</div><style>@keyframes spin{to{transform:rotate(360deg)}}</style>';
      document.documentElement.appendChild(d);
    })()`).catch(()=>{});
  };
  const hideOverlay = () => {
    win.webContents.executeJavaScript(`(function(){var d=document.getElementById('__std_loading');if(d){d.style.opacity='0';setTimeout(()=>d&&d.remove&&d.remove(),100)}})()`).catch(()=>{});
  };
  const armOverlay = () => {
    clearTimeout(overlayTimer);
    overlayTimer = setTimeout(showOverlay, overlayDelayMs);
  };
  win.webContents.on('did-start-navigation', armOverlay);
  win.webContents.on('did-start-loading', armOverlay);
  win.webContents.on('dom-ready', () => {
    clearTimeout(overlayTimer);
    hideOverlay();
    // Inject visible window controls overlay (mac-style dots)
    const js = `(()=>{try{
      if(document.getElementById('__std_winctrl_overlay')) return;
      const wrap=document.createElement('div');
      wrap.id='__std_winctrl_overlay';
      wrap.style='position:fixed;top:8px;left:8px;display:flex;gap:8px;z-index:2147483647;';
      const mk=(c, b)=>{const s=document.createElement('span');s.setAttribute('data-w',b);s.style='width:12px;height:12px;border-radius:50%;display:inline-block;border:1px solid #0003;background:'+c+';box-shadow:inset 0 0 0 1px #ffffff55;cursor:pointer';return s};
      wrap.appendChild(mk('#ff5f57','close'));
      wrap.appendChild(mk('#febc2e','minimize'));
      wrap.appendChild(mk('#28c940','maximize'));
      wrap.addEventListener('click', (e)=>{ const w=e.target?.getAttribute('data-w'); if(!w) return; const api=window.siteToDesktop; if(api&&api.windowControl) api.windowControl(w); });
      document.documentElement.appendChild(wrap);
    }catch(e){}})()`;
    win.webContents.executeJavaScript(js).catch(()=>{});
  });
  win.webContents.on('did-finish-load', () => { clearTimeout(overlayTimer); hideOverlay(); });
  win.webContents.on('did-stop-loading', () => { clearTimeout(overlayTimer); hideOverlay(); });
  

  win.webContents.on('render-process-gone', async (_e, details) => {
    log.error('Renderer crashed', details);
    await ensureOfflinePage(win);
  });

  return win;
}

module.exports = { createMainWindow };
