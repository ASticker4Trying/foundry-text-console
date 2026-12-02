// Dread & Mist — atmosphere inside Foundry, driven by the console's state
// flag: fog scales with the dread meter, nights tint by the moon, Strahd's
// voice pulses the screen with an organ sting, and wolves howl on cue.
(() => {
  let fog = null, tint = null, pulse = null, count = null, countImg = null, death = null, rain = null, snow = null, dying = null;
  let lastSpeakTs = 0, lastCueTs = 0, lastDeathTs = 0, primed = false;
  let audioCtx = null;
  let droneGain = null, ambientTarget = 0, droneStarted = false;

  function readState() {
    try {
      const j = game.journal.contents.find(x => x.name === 'Back to the Text Console');
      if (!j || !j.flags) return null;
      return (j.flags['table-link'] && j.flags['table-link'].state) || null;
    } catch (e) { return null; }
  }
  function ensureUi() {
    if (fog) return;
    fog = document.createElement('div'); fog.id = 'dm-fog';
    tint = document.createElement('div'); tint.id = 'dm-tint';
    pulse = document.createElement('div'); pulse.id = 'dm-pulse';
    count = document.createElement('div'); count.id = 'dm-count';
    countImg = document.createElement('img'); countImg.alt = 'Strahd von Zarovich';
    count.appendChild(countImg);
    death = document.createElement('div'); death.id = 'dm-death';
    rain = document.createElement('div'); rain.id = 'dm-rain';
    snow = document.createElement('div'); snow.id = 'dm-snow';
    dying = document.createElement('div'); dying.id = 'dm-dying';
    document.body.appendChild(tint);
    document.body.appendChild(fog);
    document.body.appendChild(pulse);
    document.body.appendChild(rain);
    document.body.appendChild(snow);
    document.body.appendChild(count);
    document.body.appendChild(dying);
    document.body.appendChild(death);
  }
  function showCount() {
    try {
      const a = game.actors.contents.find(x => x.name === 'Strahd von Zarovich');
      if (!a) return;
      const src = a.img || (a.prototypeToken && a.prototypeToken.texture ? a.prototypeToken.texture.src : null);
      if (!src) return;
      countImg.src = src;
      count.classList.add('dm-count-show');
      setTimeout(() => { try { count.classList.remove('dm-count-show'); } catch (e) {} }, 6000);
    } catch (e) { /* the Count appears only when he can */ }
  }
  function deathmist() {
    try {
      death.classList.remove('dm-death-go');
      void death.offsetWidth;
      death.classList.add('dm-death-go');
    } catch (e) {}
  }
  function armAudio() {
    if (audioCtx) return;
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; }
    try {
      if (audioCtx && !droneStarted) {
        droneStarted = true;
        droneGain = audioCtx.createGain();
        droneGain.gain.value = 0;
        droneGain.connect(audioCtx.destination);
        [55, 82.41].forEach(f => { const o = audioCtx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(droneGain); o.start(); });
      }
    } catch (e) { /* the valley stays silent */ }
  }
  function organSting() {
    if (!audioCtx) return;
    try {
      const t0 = audioCtx.currentTime;
      [55, 82.41, 110].forEach(f => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain(), fl = audioCtx.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.value = f;
        fl.type = 'lowpass'; fl.frequency.value = 420;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.25);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6);
        o.connect(fl); fl.connect(g); g.connect(audioCtx.destination);
        o.start(t0); o.stop(t0 + 1.7);
      });
    } catch (e) { /* sound is a garnish */ }
  }
  function howl(delay) {
    if (!audioCtx) return;
    try {
      const t0 = audioCtx.currentTime + delay;
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(520, t0);
      o.frequency.exponentialRampToValueAtTime(880, t0 + 0.5);
      o.frequency.exponentialRampToValueAtTime(440, t0 + 1.3);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.035, t0 + 0.3);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.4);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t0); o.stop(t0 + 1.5);
    } catch (e) { /* sound is a garnish */ }
  }
  function tick() {
    ensureUi();
    // The Dying Light is local: it closes in only on the screen of the
    // player whose own character is making death saves.
    try {
      const me = game.user && game.user.character;
      const at = me && me.system ? me.system.attributes : null;
      const hp = at ? at.hp : null;
      const dth = at ? at.death : null;
      const saves = ((dth && dth.success) || 0) + ((dth && dth.failure) || 0);
      const isDying = !!(hp && hp.value === 0 && (saves > 0 || (game.combat && game.combat.started)));
      dying.style.opacity = isDying ? String(0.35 + 0.2 * ((dth && dth.failure) || 0)) : '0';
    } catch (e) {}
    const st = readState();
    if (!st) return;
    const dread = Math.max(0, Math.min(6, st.dread || 0));
    const w = (st.weather || '').toLowerCase();
    const fogBoost = /fog|mist/.test(w) ? 0.18 : 0;
    fog.style.opacity = String(Math.min(0.95, 0.05 + dread * 0.075 + fogBoost));
    rain.style.opacity = /drizzle|rain/.test(w) ? '0.55' : '0';
    snow.style.opacity = /snow/.test(w) ? '0.85' : '0';
    const night = ['Dusk', 'Evening', 'Night', 'The small hours'].includes(st.part);
    const full = st.moon === 'Full moon';
    try { let ambOn = true; try { ambOn = game.settings.get('dread-mist', 'ambient'); } catch (e) {} ambientTarget = ambOn ? (0.010 + dread * 0.006 + (night ? 0.004 : 0)) : 0; if (droneGain && audioCtx) droneGain.gain.setTargetAtTime(ambientTarget, audioCtx.currentTime, 1.5); } catch (e) {}
    tint.style.opacity = night ? (full ? '0.13' : '0.06') : '0';
    tint.style.background = full ? '#7d94c8' : '#3c4f7d';
    if (st.speakTs && st.speakTs > lastSpeakTs) {
      if (primed) {
        pulse.classList.remove('dm-pulse-go');
        void pulse.offsetWidth;
        pulse.classList.add('dm-pulse-go');
        organSting();
        showCount();
      }
      lastSpeakTs = st.speakTs;
    }
    if (st.death && st.death.ts && st.death.ts > lastDeathTs) {
      if (primed) deathmist();
      lastDeathTs = st.death.ts;
    }
    if (st.cue && st.cue.ts && st.cue.ts > lastCueTs) {
      if (primed && st.cue.kind === 'wolves') { howl(0); howl(1.8); }
      lastCueTs = st.cue.ts;
    }
    primed = true;
  }
  Hooks.once('ready', () => {
    window.__dreadMist = true;
    try { game.settings.register('dread-mist', 'ambient', { name: 'The Sound of the Valley (ambient drone)', scope: 'client', config: true, type: Boolean, default: true }); } catch (e) {}
    window.__dreadMistAmbient = () => ({ gain: ambientTarget, started: droneStarted });
    document.addEventListener('pointerdown', armAudio, { once: true });
    document.addEventListener('keydown', armAudio, { once: true });
    try { tick(); } catch (e) {}
    setInterval(() => { if (document.hidden) return; try { tick(); } catch (e) {} }, 3000);
  });
})();
