const { app } = require('electron');

function relaunchWithProfile(name) {
  // Set env for next instance
  process.env.STD_PROFILE = name;
  const args = (process.argv || []).filter(a => !String(a).startsWith('--profile'));
  args.push(`--profile=${name}`);
  app.relaunch({ args });
  app.exit(0);
}

module.exports = { relaunchWithProfile };