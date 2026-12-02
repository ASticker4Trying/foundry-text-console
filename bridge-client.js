const puppeteer = require('puppeteer-core');
const fs = require('fs');
const http = require('http');
const cfg = require('./console-config');
const LOG = cfg.bridgeLogFile;
const log = (m) => { fs.appendFileSync(LOG, new Date().toISOString() + ' BRIDGE ' + m + '\n'); };

(async () => {
  log('BRIDGE-STARTING');
  const password = fs.readFileSync(cfg.gmPasswordFile, 'utf8').trim();
  const apiKey = fs.readFileSync(cfg.apiKeyFile, 'utf8').trim();
  const userId = 'select-by-name';
  const browser = await puppeteer.launch({
    executablePath: cfg.chromePath,
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--window-size=1280,900', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-features=CalculateNativeWinOcclusion']
  });
  const page = await browser.newPage();
  page.on('pageerror', err => log('PAGEERROR ' + String(err).slice(0, 200)));
  page.on('console', msg => { const t = msg.text(); if (!/favicon|Download the|electron/i.test(t)) log('CONSOLE ' + msg.type() + ' ' + t.slice(0, 240)); });
  // Login with retries: the join page occasionally stalls before rendering its user
  // dropdown (seen 2026-11-17 on warm-server restarts). Retry the whole login up to
  // 3 times before giving up, so a game night never depends on a lucky first start.
  let loggedIn = false;
  for (let attempt = 1; attempt <= 3 && !loggedIn; attempt++) {
    try {
      if (attempt > 1) log('BRIDGE-RETRY attempt ' + attempt);
      await page.goto(cfg.foundryUrl + '/join', { waitUntil: 'networkidle2', timeout: 60000 });
      await page.waitForSelector('select', { timeout: 45000 });
      await page.evaluate((uid, gmName) => {
        const sel = document.querySelector('select');
        const opt = Array.from(sel.options).find(o => o.value === uid) || Array.from(sel.options).find(o => o.textContent.trim() === gmName) || Array.from(sel.options).find(o => o.textContent.includes(gmName));
        sel.value = opt.value;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }, userId, cfg.gmUserName);
      await page.type('input[type="password"]', password);
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {}),
        page.click('button[type="submit"], button')
      ]);
      // Wait until the game object and user are live (interval polling: raf is throttled in headless pages)
      log('WAITING-FOR-GAME');
      await page.waitForFunction((n) => window.game && game.user && game.user.name === n, { timeout: 120000, polling: 500 }, cfg.gmUserName);
      loggedIn = true;
    } catch (e) {
      log('BRIDGE-LOGIN-FAIL attempt ' + attempt + ' ' + String(e).slice(0, 160));
      if (attempt === 3) throw e;
      await new Promise(r => setTimeout(r, 5000));
    }
  }
  await new Promise(r => setTimeout(r, 8000));
  // Dialog watcher: adventure imports block on an "Overwrite Existing Content?" confirm,
  // and Swipe asks about auto-creating mobile images. Answer both automatically.
  await page.evaluate(() => {
    const clickDialog = (titlePart, action) => {
      const dlg = Array.from(document.querySelectorAll('.app.window-app, .application')).find(el => {
        const t = (el.querySelector('.window-title') || {}).textContent || '';
        return t.includes(titlePart) && el.offsetParent !== null;
      });
      if (!dlg) return;
      const btn = dlg.querySelector('button[data-action="' + action + '"]');
      if (btn) btn.click();
    };
    window.__dialogWatcher = setInterval(() => {
      clickDialog('Overwrite Existing Content', 'yes');
      clickDialog('Create mobile images automatically', 'no');
    }, 2000);
  });
  // Narration feed: watch the board and turn changes into plain-language events for the DM.
  await page.evaluate(() => {
    window.__events = [];
    window.__hp = new Map();
    window.__pos = new Map();
    const push = (text) => { window.__events.push({ t: Date.now(), text }); if (window.__events.length > 300) window.__events.splice(0, window.__events.length - 300); };
    const gridFeet = (scene, px) => Math.round(px / scene.grid.size * scene.grid.distance);
    const compass = (dx, dy) => { const dirs = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east']; const idx = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)); return dirs[((idx % 8) + 8) % 8]; };
    const center = (tok) => ({ x: tok.x + (tok.width * tok.scene.grid.size) / 2, y: tok.y + (tok.height * tok.scene.grid.size) / 2 });
    const nearest = (tok) => {
      let best = null;
      for (const o of tok.scene.tokens.contents) {
        if (o.id === tok.id) continue;
        const a = center(tok), b = center(o);
        const d = gridFeet(tok.scene, Math.hypot(a.x - b.x, a.y - b.y));
        if (!best || d < best.d) best = { name: o.name, d };
      }
      return best;
    };
    for (const a of game.actors.contents) if (a.system && a.system.attributes && a.system.attributes.hp) window.__hp.set(a.id, a.system.attributes.hp.value);
    for (const s of game.scenes.contents) for (const t of s.tokens.contents) window.__pos.set(t.id, { x: t.x, y: t.y });

    Hooks.on('createChatMessage', (m) => {
      if (m.isRoll) { const total = m.rolls && m.rolls[0] ? m.rolls[0].total : '?'; push((m.author ? m.author.name : 'Someone') + ' rolled ' + (m.flavor || 'dice') + ': total ' + total + '.'); }
    });
    Hooks.on('updateToken', (token, changes) => {
      const prev = window.__pos.get(token.id);
      const now = { x: token.x, y: token.y };
      window.__pos.set(token.id, now);
      if (changes.elevation !== undefined) push(token.name + ' changes elevation to ' + token.elevation + ' feet.');
      if ((changes.x !== undefined || changes.y !== undefined) && prev && (prev.x !== now.x || prev.y !== now.y)) {
        const dist = gridFeet(token.scene, Math.hypot(now.x - prev.x, now.y - prev.y));
        const dir = compass(now.x - prev.x, now.y - prev.y);
        const near = nearest(token);
        push(token.name + ' moves ' + dist + ' feet ' + dir + (near ? ' — now ' + near.d + ' feet from ' + near.name : '') + '.');
      }
    });
    Hooks.on('createToken', (token) => { window.__pos.set(token.id, { x: token.x, y: token.y }); if (token.actor && token.actor.system && token.actor.system.attributes && token.actor.system.attributes.hp) window.__hp.set(token.actor.isToken ? token.actor.id + ':delta' : token.actor.id, token.actor.system.attributes.hp.value); push(token.name + ' enters the scene (' + token.scene.name + ').'); });
    Hooks.on('deleteToken', (token) => { window.__pos.delete(token.id); push(token.name + ' leaves the scene.'); });
    let lastLine = { text: '', t: 0 };
    const pushOnce = (text) => { const now = Date.now(); if (lastLine.text === text && now - lastLine.t < 1500) return; lastLine = { text, t: now }; push(text); };
    window.__narrateHp = (actor, displayName) => {
      if (!actor || !actor.system || !actor.system.attributes || !actor.system.attributes.hp) return;
      const hp = actor.system.attributes.hp.value;
      const max = actor.system.attributes.hp.max;
      const cacheKey = actor.isToken ? actor.id + ':delta' : actor.id;
      const prev = window.__hp.get(cacheKey);
      window.__hp.set(cacheKey, hp);
      if (prev === undefined || prev === hp) return;
      const name = displayName || actor.name;
      if (hp < prev) pushOnce(name + ' takes ' + (prev - hp) + ' damage — HP ' + hp + ' of ' + max + '.' + (hp === 0 ? ' ' + name + ' is DOWN.' : ''));
      else pushOnce(name + ' heals ' + (hp - prev) + ' — HP ' + hp + ' of ' + max + '.');
    };
    Hooks.on('updateActor', (actor) => { window.__narrateHp(actor); });
    Hooks.on('createActor', (actor) => { if (actor.system && actor.system.attributes && actor.system.attributes.hp) window.__hp.set(actor.id, actor.system.attributes.hp.value); });
    setInterval(() => {
      for (const a of game.actors.contents) window.__narrateHp(a);
      // Silent cache sync for unlinked token copies: when a token copy merely mirrors its
      // base actor (base-actor changes do not fire hooks for the copy), refresh its cache
      // without narrating, so a later direct edit to the copy reports the right amount.
      for (const s of game.scenes.contents) for (const t of s.tokens.contents) {
        if (t.actor && t.actor.isToken) {
          const dk = t.actor.id + ':delta';
          if (window.__hp.get(t.actor.id) === t.actor.system.attributes.hp.value) window.__hp.set(dk, t.actor.system.attributes.hp.value);
        }
      }
    }, 3000);
    Hooks.on('createActiveEffect', (effect) => { const p = effect.parent; if (p && p.documentName === 'Actor') push(p.name + ' gains condition/effect: ' + effect.name + '.'); });
    Hooks.on('deleteActiveEffect', (effect) => { const p = effect.parent; if (p && p.documentName === 'Actor') push(p.name + ' loses condition/effect: ' + effect.name + '.'); });
    Hooks.on('combatRound', (combat) => { push('Round ' + combat.round + ' begins. Order: ' + combat.turns.map(t => t.name).join(', ') + '.'); });
    Hooks.on('combatTurn', (combat) => { const c = combat.combatant; if (c) push('Turn: ' + c.name + ' (round ' + combat.round + ').'); });
    Hooks.on('createCombat', () => push('Combat begins!'));
    Hooks.on('deleteCombat', () => push('Combat ends.'));
    Hooks.on('updateScene', (scene, changes) => { if (changes.active) push('The scene changes to: ' + scene.name + '.'); });
    push('Narration feed started in ' + game.world.title + '.');
  });
  log('GAME-LIVE user=' + cfg.gmUserName);

  const server = http.createServer(async (req, res) => {
    const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
    if (req.headers['x-api-key'] !== apiKey) return send(401, { error: 'unauthorized' });
    let body = '';
    req.on('data', c => body += c);
    req.on('end', async () => {
      let cmd = {};
      try { cmd = JSON.parse(body || '{}'); } catch (e) { return send(400, { error: 'bad json' }); }
      try {
        if (cmd.expectedWorld && (req.url === '/eval' || req.url === '/roll' || req.url === '/chat')) {
          let wid = null;
          try { wid = await page.evaluate(() => (typeof game !== 'undefined' && game && game.world) ? game.world.id : null); } catch (e) { wid = null; }
          if (wid !== cmd.expectedWorld) return send(409, { ok: false, error: 'WORLD-GUARD: expected world ' + cmd.expectedWorld + ' but the bridge is in ' + (wid || 'no world') + ' — request refused, nothing ran' });
        }
        if (req.url === '/status') {
          const s = await page.evaluate(() => ({
            user: game.user.name, world: game.world.id, worldTitle: game.world.title,
            scene: game.scenes.active ? game.scenes.active.name : null,
            actors: game.actors.size, scenes: game.scenes.size
          }));
          return send(200, { ok: true, ...s });
        }
        if (req.url === '/roll') {
          const out = await page.evaluate(async (formula) => {
            const r = await new Roll(formula).evaluate();
            await r.toMessage({ speaker: ChatMessage.getSpeaker(), flavor: 'Muse bridge test roll' });
            return { total: r.total, formula: r.formula, dice: r.dice.map(d => ({ faces: d.faces, results: d.results.map(x => x.result) })) };
          }, String(cmd.formula || '1d20'));
          log('ROLL ' + JSON.stringify(out));
          return send(200, { ok: true, ...out });
        }
        if (req.url === '/chat') {
          const out = await page.evaluate(async (content) => {
            const m = await ChatMessage.create({ content, speaker: ChatMessage.getSpeaker() });
            return { id: m.id };
          }, String(cmd.content || ''));
          log('CHAT ' + JSON.stringify(out));
          return send(200, { ok: true, ...out });
        }
        if (req.url === '/events') {
          const out = await page.evaluate(() => window.__events || []);
          return send(200, { ok: true, events: out });
        }
        if (req.url === '/eval') {
          const out = await page.evaluate(async (code) => {
            const fn = new Function('return (async () => { ' + code + ' })()');
            return await fn();
          }, String(cmd.code || ''));
          return send(200, { ok: true, result: out === undefined ? null : out });
        }
        return send(404, { error: 'unknown route' });
      } catch (e) { return send(500, { error: String(e).slice(0, 300) }); }
    });
  });
  server.listen(cfg.bridgePort, '127.0.0.1', () => log('BRIDGE-LISTENING 127.0.0.1:' + cfg.bridgePort));
  setInterval(() => {}, 30000);
})().catch(e => { log('BRIDGE-FATAL ' + String(e).slice(0, 300)); process.exit(1); });
