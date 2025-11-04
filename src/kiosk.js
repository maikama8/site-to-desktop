function toggleKiosk(win, saveAppConfig) {
  const next = !win.isKiosk();
  win.setKiosk(next);
  if (typeof saveAppConfig === 'function') {
    saveAppConfig({ kiosk: next });
  }
  return next;
}

module.exports = { toggleKiosk };