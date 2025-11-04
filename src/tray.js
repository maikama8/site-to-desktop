const { Menu, Tray, nativeImage, app } = require('electron');
const path = require('path');

let tray;

function setupTray(handlers) {
  const iconPath = path.join(app.getAppPath(), 'iconTemplate.png');
  let icon = nativeImage.createFromPath(iconPath);
  if (icon.isEmpty()) {
    const transparent1x1 = nativeImage.createFromDataURL(
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMB/aflC3kAAAAASUVORK5CYII='
    );
    icon = transparent1x1;
  }
  tray = new Tray(icon);
  const buildMenu = () => {
    const profiles = handlers.getProfiles?.() || [];
    const current = handlers.getCurrentProfile?.();
    const pages = handlers.getPages?.() || [];
    const profileItems = profiles.length > 0 ? [{
      label: 'Switch Profile',
      submenu: profiles.map(p => ({
        label: p + (p === current ? ' ✓' : ''),
        click: () => handlers.onSwitchProfile?.(p)
      }))
    }, { type: 'separator' }] : [];

    return Menu.buildFromTemplate([
      { label: 'Show', click: () => handlers.onShow?.() },
      { label: 'Hide', click: () => handlers.onHide?.() },
      { type: 'separator' },
      { label: 'Preferences…', click: () => handlers.onOpenPreferences?.() },
      ...profileItems,
      { label: 'New Window', click: () => handlers.onNewWindow?.() },
      ...(pages.length ? [{ label: 'Pages', submenu: pages.map(p => ({ label: p.label, click: () => handlers.onOpenPage?.(p) })) }] : []),
      { label: 'Toggle DevTools', click: () => handlers.onToggleDevTools?.() },
      { label: 'Clear Cache', click: () => handlers.onClearCache?.() },
      { label: 'Take Snapshot', click: () => handlers.onSnapshot?.() },
      { label: (handlers.getKiosk?.() ? 'Exit' : 'Enter') + ' Kiosk Mode', click: () => handlers.onToggleKiosk?.() },
      { type: 'separator' },
      { label: 'Clipboard', submenu: (handlers.getClipboard?.() || []).map(text => ({ label: text.slice(0, 40), click: () => handlers.onClipboardSelect?.(text) })) },
      { type: 'separator' },
      { label: 'Quit', click: () => handlers.onQuit?.() }
    ]);
  };
  const setMenu = () => tray.setContextMenu(buildMenu());
  tray.setToolTip(handlers.getAppName?.() || 'Site to Desktop');
  setMenu();

  return { refresh: () => { tray.setToolTip(handlers.getAppName?.() || 'Site to Desktop'); setMenu(); } };
}

module.exports = { setupTray };
