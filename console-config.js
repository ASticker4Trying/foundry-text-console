// Shared configuration for the Foundry text console: the bridge, the console server,
// and the token tool all read their settings from here.
// Settings come from console-config.json next to this file when it exists
// (or the file named by the MUSE_CONSOLE_CONFIG environment variable).
// The defaults keep every data file next to the scripts, which suits a fresh install.
const fs = require('fs');
const path = require('path');
const here = __dirname;
const defaults = {
  foundryUrl: 'http://localhost:30000',
  consoleUrl: 'http://localhost:30002/',
  timezone: '',
  bridgePort: 30001,
  consolePort: 30002,
  gmUserName: 'Assistant GM',
  chromePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  apiKeyFile: path.join(here, 'foundry-api-key.txt'),
  gmPasswordFile: path.join(here, 'foundry-gm-password.txt'),
  tokensFile: path.join(here, 'console-tokens.json'),
  sessionLogsDir: path.join(here, 'session-logs'),
  tarokkaDataFile: path.join(here, 'tarokka-data.json'),
  bridgeLogFile: path.join(here, 'foundry-client.log'),
  consoleTitle: 'Foundry Text Console'
};
let cfg = { ...defaults };
try {
  const p = process.env.MUSE_CONSOLE_CONFIG || path.join(here, 'console-config.json');
  if (fs.existsSync(p)) cfg = { ...defaults, ...JSON.parse(fs.readFileSync(p, 'utf8')) };
} catch (e) { /* fall back to defaults */ }
module.exports = cfg;
