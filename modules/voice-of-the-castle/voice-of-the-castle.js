// voice-of-the-castle.js — when the console's Strahd speaks, Foundry shows
// his words on a gothic banner and answers with a low organ swell.
function vcState() {
  try {
    const j = game.journal.contents.find(x => x.name === 'Back to the Text Console');
    if (!j || !j.flags || !j.flags['table-link']) return null;
    return j.flags['table-link'].state || null;
  } catch (e) { return null; }
}
function vcOrgan() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = vcOrgan.ctx || (vcOrgan.ctx = new Ctx());
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12, t + 1.4);
    gain.gain.setValueAtTime(0.12, t + 2.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 5.2);
    gain.connect(ctx.destination);
    for (const fq of [55, 110, 164.8, 220]) {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = fq;
      o.detune.value = Math.floor(Math.random() * 7) - 3;
      o.connect(gain);
      o.start(t);
      o.stop(t + 5.4);
    }
  } catch (e) {}
}
function vcShow(text) {
  const old = document.getElementById('vc-banner');
  if (old) old.remove();
  const el = document.createElement('div');
  el.id = 'vc-banner';
  const p = document.createElement('p');
  p.textContent = '“' + text + '”';
  el.appendChild(p);
  el.addEventListener('click', () => el.remove());
  document.body.appendChild(el);
  window.__voiceCastle.shown += 1;
  vcOrgan();
  setTimeout(() => { el.classList.add('vc-out'); setTimeout(() => el.remove(), 900); }, 9000);
}
Hooks.once('ready', () => {
  window.__voiceCastle = { shown: 0 };
  let lastTs = 0, primed = false;
  setInterval(() => {
    const st = vcState();
    if (!st) return;
    if (!primed) { primed = true; lastTs = st.speakTs || 0; return; }
    if (st.speakTs && st.speakTs > lastTs) { lastTs = st.speakTs; if (Date.now() - st.speakTs < 90000 && st.speak) vcShow(st.speak); }
  }, 2000);
});
