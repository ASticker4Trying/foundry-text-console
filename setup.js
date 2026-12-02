// setup.js — first-run setup for the Foundry Text Console.
//
// Creates the local secret files (bridge API key, GM password file, console
// tokens) and a console-config.json from your answers. Nothing is sent
// anywhere; everything stays in this folder. Safe to re-run: existing files
// are never overwritten.
//
// Run:  node setup.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline');

const here = __dirname;
const hex = (n) => crypto.randomBytes(n).toString('hex');

function ask(rl, question, fallback) {
  return new Promise((resolve) => {
    if (!process.stdin.isTTY) return resolve(fallback);
    rl.question(question + ' [' + fallback + ']: ', (a) => resolve((a || '').trim() || fallback));
  });
}

(async () => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  console.log('Foundry Text Console — first-run setup');
  console.log('Press Enter to accept each default. Nothing here leaves this machine.\n');

  const foundryUrl = await ask(rl, 'Foundry address (where the game itself runs)', 'http://localhost:30000');
  const consoleUrl = await ask(rl, 'Console address players will use (public address if remote players connect)', 'http://localhost:30002/');
  const gmUserName = await ask(rl, 'Foundry username the bridge signs in as (create this user in Foundry with the Gamemaster role)', 'Assistant GM');
  const timezone = await ask(rl, 'Timezone for the session journal (blank = this computer\'s timezone; example: America/New_York)', '');
  rl.close();

  const cfgPath = path.join(here, 'console-config.json');
  if (!fs.existsSync(cfgPath)) {
    fs.writeFileSync(cfgPath, JSON.stringify({ foundryUrl, consoleUrl, gmUserName, timezone }, null, 2) + '\n');
    console.log('Wrote console-config.json');
  } else console.log('console-config.json already exists — left as it is.');

  const apiKeyPath = path.join(here, 'foundry-api-key.txt');
  if (!fs.existsSync(apiKeyPath)) { fs.writeFileSync(apiKeyPath, hex(24) + '\n'); console.log('Wrote foundry-api-key.txt (the bridge\'s private key — never share it)'); }
  else console.log('foundry-api-key.txt already exists — left as it is.');

  const pwPath = path.join(here, 'foundry-gm-password.txt');
  if (!fs.existsSync(pwPath)) { fs.writeFileSync(pwPath, ''); console.log('Created EMPTY foundry-gm-password.txt — put the bridge GM user\'s Foundry password in it, as the only content of the file.'); }
  else console.log('foundry-gm-password.txt already exists — left as it is.');

  const tokensPath = path.join(here, 'console-tokens.json');
  let tokens = null;
  if (!fs.existsSync(tokensPath)) {
    tokens = {};
    tokens[hex(18)] = { role: 'gm' };
    tokens[hex(18)] = { role: 'guest' };
    fs.writeFileSync(tokensPath, JSON.stringify(tokens, null, 1));
    console.log('Wrote console-tokens.json with a DM link and a guest link');
  } else { tokens = JSON.parse(fs.readFileSync(tokensPath, 'utf8')); console.log('console-tokens.json already exists — left as it is.'); }

  const gmKey = Object.keys(tokens).find(k => tokens[k] && tokens[k].role === 'gm');
  const guestKey = Object.keys(tokens).find(k => tokens[k] && tokens[k].role === 'guest');
  const base = consoleUrl.endsWith('/') ? consoleUrl : consoleUrl + '/';
  console.log('\nYour links (treat them like passwords):');
  if (gmKey) console.log('  DM console:    ' + base + '?key=' + gmKey);
  if (guestKey) console.log('  Guest join:    ' + base + '?key=' + guestKey + '  (hand this to new players; it opens the character maker)');
  console.log('\nNext steps:');
  console.log('  1. In Foundry, create the user "' + gmUserName + '" with the Gamemaster role and set its password;');
  console.log('     put that password in foundry-gm-password.txt (the file\'s only content).');
  console.log('  2. Copy the five folders under modules/ into your Foundry Data/modules folder,');
  console.log('     then enable all five in your world (Manage Modules).');
  console.log('  3. npm install');
  console.log('  4. Start your Foundry world, then run:  node bridge-client.js');
  console.log('  5. Run:  node console-server.js   and open your DM console link.');
  console.log('  6. In the DM console, use Player links to give each player their own link.');
  console.log('\nRead the README\'s Security section before letting remote players connect.');
})().catch((e) => { console.error('Setup failed: ' + e.message); process.exit(1); });
