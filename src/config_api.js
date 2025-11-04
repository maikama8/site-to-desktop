const { loadAppConfig, saveAppConfig, loadRepoConfigRaw } = require('./config');

function getConfigSummary() {
  const cfg = loadAppConfig();
  const profiles = Object.keys((loadRepoConfigRaw().profiles || {}));
  return { config: cfg, profiles, currentProfile: cfg.profileName };
}

function updateConfig(partial) {
  saveAppConfig(partial);
  return loadAppConfig();
}

module.exports = { getConfigSummary, updateConfig };