// The Herald — turn banners, chimes, and public-event toasts inside Foundry.
// Table events arrive through the console's state flag on the
// "Back to the Text Console" journal (read as raw document data).
// Turn state is read locally from game.combat — no flag needed.
(() => {
  let banner = null, toasts = null, postChip = null;
  let lastEventTs = 0, lastRumorTs = 0, lastSpeakTs = 0;
  let wasMyTurn = false, wasOnDeck = false;
  let wasPost = false, lastTurnKey = null, primed = false;
  let lastPart = null, bellEvents = 0;
  let audioCtx = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function readState() {
    try {
      const j = game.journal.contents.find(x => x.name === 'Back to the Text Console');
      if (!j || !j.flags) return null;
      return (j.flags['table-link'] && j.flags['table-link'].state) || null;
    } catch (e) { return null; }
  }
  function ensureUi() {
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'herald-banner';
      banner.style.display = 'none';
      document.body.appendChild(banner);
    }
    if (!toasts) {
      toasts = document.createElement('div');
      toasts.id = 'herald-toasts';
      document.body.appendChild(toasts);
    }
    if (!postChip) {
      postChip = document.createElement('div');
      postChip.id = 'herald-post';
      postChip.textContent = 'You have post waiting in the text console.';
      postChip.style.display = 'none';
      document.body.appendChild(postChip);
    }
  }
  function toast(text) {
    ensureUi();
    const t = document.createElement('div');
    t.className = 'herald-toast';
    t.innerHTML = text;
    toasts.appendChild(t);
    setTimeout(() => { t.classList.add('herald-toast-out'); setTimeout(() => t.remove(), 600); }, 9000);
    while (toasts.children.length > 4) toasts.firstChild.remove();
  }
  function armAudio() {
    if (audioCtx) return;
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; }
  }
  function chime() {
    if (!audioCtx) return;
    try {
      const t0 = audioCtx.currentTime;
      [[659.25, 0], [880, 0.18]].forEach(([f, dt]) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + dt);
        g.gain.exponentialRampToValueAtTime(0.08, t0 + dt + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.7);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(t0 + dt); o.stop(t0 + dt + 0.8);
      });
    } catch (e) { /* sound is a garnish */ }
  }
  function horn() {
    if (!audioCtx) return;
    try {
      const t0 = audioCtx.currentTime;
      [[196, 0], [146.83, 0.22]].forEach(([f, dt]) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain(), fl = audioCtx.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.value = f;
        fl.type = 'lowpass'; fl.frequency.value = 700;
        g.gain.setValueAtTime(0.0001, t0 + dt);
        g.gain.exponentialRampToValueAtTime(0.035, t0 + dt + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.5);
        o.connect(fl); fl.connect(g); g.connect(audioCtx.destination);
        o.start(t0 + dt); o.stop(t0 + dt + 0.6);
      });
    } catch (e) { /* sound is a garnish */ }
  }
  function bellStrike(when, freq, peak, dur) {
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(peak, when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(when); o.stop(when + dur + 0.1);
  }
  function toll(n) {
    if (!audioCtx) return;
    try {
      const t0 = audioCtx.currentTime;
      for (let i = 0; i < n; i++) { bellStrike(t0 + i * 1.15, 164.81, 0.12, 1.7); bellStrike(t0 + i * 1.15, 329.63, 0.035, 1.1); }
    } catch (e) { /* sound is a garnish */ }
  }
  function dawnBell() {
    if (!audioCtx) return;
    try {
      const t0 = audioCtx.currentTime;
      bellStrike(t0, 523.25, 0.05, 1.2);
      bellStrike(t0 + 0.35, 659.25, 0.04, 1.4);
    } catch (e) { /* sound is a garnish */ }
  }
  function followCamera(cur) {
    try {
      if (!game.settings.get('herald', 'followTurn')) return;
      const t = cur.token;
      if (!t || !canvas || !canvas.scene) return;
      if (t.parent && t.parent.id !== canvas.scene.id) return;
      const o = t.object;
      const ctr = o && o.center ? o.center : { x: t.x + 50, y: t.y + 50 };
      canvas.animatePan({ x: ctr.x, y: ctr.y, duration: 1100 });
    } catch (e) { /* the camera is a courtesy */ }
  }
  function mine(actor) {
    if (!actor || !game.user) return false;
    try { if (game.user.character && game.user.character.id === actor.id) return true; } catch (e) {}
    try { return actor.testUserPermission(game.user, 'OWNER'); } catch (e) { return false; }
  }
  function tick() {
    ensureUi();
    // --- turn banner (local combat state) ---
    let html = '', cls = '';
    try {
      const c = game.combat;
      if (c && c.started && c.combatant) {
        const cur = c.combatant;
        const turns = c.turns || [];
        const idx = turns.indexOf(cur);
        const next = idx >= 0 && turns.length > 1 ? turns[(idx + 1) % turns.length] : null;
        const myTurn = mine(cur.actor);
        const onDeck = !!(next && mine(next.actor));
        const turnKey = c.id + ':' + cur.id;
        if (turnKey !== lastTurnKey) {
          if (lastTurnKey !== null) followCamera(cur);
          lastTurnKey = turnKey;
        }
        if (myTurn && !wasMyTurn) chime();
        wasMyTurn = myTurn; wasOnDeck = onDeck;
        const face = cur.actor && cur.actor.img ? '<img class="herald-face" src="' + esc(cur.actor.img) + '" alt="">' : '';
        if (myTurn) { html = face + '<strong>Your turn — ' + esc(cur.name) + '</strong>'; cls = 'herald-mine'; }
        else if (onDeck) { html = face + 'On deck: <strong>you</strong> — after ' + esc(cur.name); cls = 'herald-deck'; }
        else html = face + 'Now: <strong>' + esc(cur.name) + '</strong>' + (next ? ' · next: ' + esc(next.name) : '');
      } else { wasMyTurn = false; wasOnDeck = false; lastTurnKey = null; }
    } catch (e) { /* combat is optional */ }
    if (html) { banner.innerHTML = html; banner.className = cls; banner.style.display = 'block'; }
    else banner.style.display = 'none';
    // --- public table events (console flag) ---
    const st = readState();
    if (st) {
      if (st.event && st.event.ts && st.event.ts > lastEventTs) {
        if (primed) toast(esc(st.event.text));
        lastEventTs = st.event.ts;
      }
      if (st.rumorTs && st.rumorTs > lastRumorTs) {
        if (primed && st.rumor) toast('<strong>A rumor spreads:</strong> &ldquo;' + esc(st.rumor) + '&rdquo;');
        lastRumorTs = st.rumorTs;
      }
      if (st.speakTs && st.speakTs > lastSpeakTs) {
        if (primed && st.speak) toast('<strong>Strahd speaks:</strong> &ldquo;' + esc(st.speak) + '&rdquo;');
        lastSpeakTs = st.speakTs;
      }
      if (st.part) {
        if (primed && lastPart !== null && st.part !== lastPart) {
          if (st.part === 'Dusk') { toll(2); bellEvents++; toast('<strong>The Ravenloft bell tolls for dusk.</strong>'); }
          else if (st.part === 'Night') { toll(3); bellEvents++; toast('<strong>The Ravenloft bell tolls for night.</strong>'); }
          else if (st.part === 'Dawn') { dawnBell(); bellEvents++; toast('<strong>A soft bell greets the dawn.</strong>'); }
        }
        lastPart = st.part;
      }
      const myName = game.user && game.user.character ? game.user.character.name : null;
      const hasPost = !!(myName && st.post && Array.isArray(st.post.names) && st.post.names.includes(myName));
      if (hasPost && !wasPost) horn();
      wasPost = hasPost;
      if (postChip) postChip.style.display = hasPost ? 'block' : 'none';
      primed = true;
    }
  }
  Hooks.once('init', () => {
    try { game.settings.register('herald', 'followTurn', { name: 'Camera follows the turn', hint: 'Glide the view to the active combatant when the turn changes.', scope: 'client', config: true, type: Boolean, default: true }); } catch (e) {}
  });
  Hooks.once('ready', () => {
    window.__herald = true;
    window.__heraldBell = () => bellEvents;
    document.addEventListener('pointerdown', armAudio, { once: true });
    document.addEventListener('keydown', armAudio, { once: true });
    try { tick(); } catch (e) {}
    setInterval(() => { if (document.hidden) return; try { tick(); } catch (e) {} }, 3000);
  });
})();
