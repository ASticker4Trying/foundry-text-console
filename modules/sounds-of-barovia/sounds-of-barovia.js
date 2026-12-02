// Sounds of Barovia — procedural ambience for the table.
// The text console resolves the current ambience (from its weather, clock,
// dread, scene presets, or the DM's override) and mirrors it into the
// table-link state flag; this module plays it in Foundry: rain, storm,
// wind, tavern fire and murmur, the night drone — all synthesized live with
// WebAudio. No audio files, nothing to license.
// Browsers only allow audio after a first click or keypress in the page.
function tlStateSob() {
  try {
    const j = game.journal.contents.find(x => x.name === 'Back to the Text Console');
    return (j && j.flags && j.flags['table-link'] && j.flags['table-link'].state) || null;
  } catch (e) { return null; }
}
function makeAmbience() {
  var ctx = null, master = null, NB = null, layers = {}, cur = 'none', crackleT = null, thunderT = null;
  var TARGETS = { none: {}, road: { wind: 0.5 }, rain: { rain: 0.55, wind: 0.3 }, storm: { rain: 0.95, wind: 0.75 }, tavern: { fire: 0.55, murmur: 0.4 }, night: { drone: 0.55, wind: 0.22 } };
  function apply() { if (!ctx) return; var t = TARGETS[cur] || {}; for (var k in layers) { layers[k].gain.setTargetAtTime(t[k] || 0, ctx.currentTime, 1.4); } }
  function crackleLoop() { clearTimeout(crackleT); crackleT = setTimeout(function () { try { if (ctx && NB && cur === 'tavern') { var t0 = ctx.currentTime; var s = ctx.createBufferSource(); s.buffer = NB; var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700 + Math.random() * 2200; bp.Q.value = 6; var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.2 + Math.random() * 0.3, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.07 + Math.random() * 0.08); s.connect(bp); bp.connect(g); g.connect(layers.fire); s.start(t0, Math.random() * 1.5, 0.25); } } catch (e) {} crackleLoop(); }, 120 + Math.random() * 500); }
  function thunderLoop() { clearTimeout(thunderT); thunderT = setTimeout(function () { try { if (ctx && NB && cur === 'storm') { var t0 = ctx.currentTime; var s = ctx.createBufferSource(); s.buffer = NB; s.loop = true; var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(420, t0); lp.frequency.exponentialRampToValueAtTime(55, t0 + 2.2); var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.9, t0 + 0.12); g.gain.exponentialRampToValueAtTime(0.001, t0 + 2.6); s.connect(lp); lp.connect(g); g.connect(master); s.start(t0); s.stop(t0 + 2.8); } } catch (e) {} thunderLoop(); }, 6000 + Math.random() * 11000); }
  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.16; master.connect(ctx.destination);
    NB = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); var dd = NB.getChannelData(0); for (var i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1;
    function mk(build) { var g = ctx.createGain(); g.gain.value = 0; g.connect(master); build(g); return g; }
    function src() { var s = ctx.createBufferSource(); s.buffer = NB; s.loop = true; s.start(); return s; }
    layers.rain = mk(function (out) { var s = src(); var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.35; var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; s.connect(bp); bp.connect(lp); lp.connect(out); });
    layers.wind = mk(function (out) { var s = src(); var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; s.connect(lp); lp.connect(out); var lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; var lg = ctx.createGain(); lg.gain.value = 130; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(); });
    layers.fire = mk(function (out) { var s = src(); var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; var g2 = ctx.createGain(); g2.gain.value = 0.6; s.connect(lp); lp.connect(g2); g2.connect(out); });
    layers.murmur = mk(function (out) { var s = src(); var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 480; bp.Q.value = 0.7; s.connect(bp); bp.connect(out); var lfo = ctx.createOscillator(); lfo.frequency.value = 0.11; var lg = ctx.createGain(); lg.gain.value = 160; lfo.connect(lg); lg.connect(bp.frequency); lfo.start(); });
    layers.drone = mk(function (out) { var o1 = ctx.createOscillator(); o1.frequency.value = 55; var o2 = ctx.createOscillator(); o2.frequency.value = 82.41; var g2 = ctx.createGain(); g2.gain.value = 0.3; o1.connect(g2); o2.connect(g2); g2.connect(out); o1.start(); o2.start(); });
    crackleLoop(); thunderLoop(); apply();
    return true;
  }
  return { start: start, set: function (k) { cur = TARGETS.hasOwnProperty(k) ? k : 'none'; apply(); }, get: function () { return cur; } };
}
Hooks.once('ready', () => {
  window.__soundsOfBarovia = true;
  const eng = makeAmbience();
  window.__sobEngine = eng;
  try { game.settings.register('sounds-of-barovia', 'muted', { name: 'Mute Barovia ambience', hint: 'Silence the procedural ambience from the text console.', scope: 'client', config: true, type: Boolean, default: false }); } catch (e) {}
  const arm = () => { eng.start(); };
  window.addEventListener('pointerdown', arm);
  window.addEventListener('keydown', arm);
  let primed = false, lastAmb = '';
  setInterval(() => {
    try {
      if (game.settings.get('sounds-of-barovia', 'muted')) { if (lastAmb !== 'none') { lastAmb = 'none'; eng.set('none'); } return; }
      const st = tlStateSob(); if (!st) return;
      const a = st.amb || 'none';
      if (!primed) { primed = true; lastAmb = a; eng.set(a); return; }
      if (a !== lastAmb) { lastAmb = a; eng.set(a); }
    } catch (e) {}
  }, 4000);
});
