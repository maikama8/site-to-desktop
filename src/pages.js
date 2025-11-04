const path = require('path');
const { app } = require('electron');

function getPagesList(config) {
  const map = config.pages || {};
  return Object.entries(map).map(([label, rel]) => ({ label, file: path.join(app.getAppPath(), 'assets', 'pages', rel) }));
}

module.exports = { getPagesList };