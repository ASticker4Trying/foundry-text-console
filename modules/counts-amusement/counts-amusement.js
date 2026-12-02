// counts-amusement.js — when the console records a fumble, the Count laughs:
// three low descending notes and a banner in Foundry.
function caState() {
  try {
    const j = game.journal.contents.find(x => x.name === 'Back to the Text Console');
    if (!j || !j.flags || !j.flags['table-link']) return null;
    return j.flags['table-link'].state || null;
  } catch (e) { return null; }
}
function caLaugh() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = caLaugh.ctx || (caLaugh.ctx = new Ctx());
    if (ctx.state === 'suspended') ctx.resume();
    const notes = [164.8, 130.8, 110];
    notes.forEach((fq, i) => {
      const t = ctx.currentTime + i * 0.34;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(fq * 1.04, t);
      o.frequency.exponentialRampToValueAtTime(fq * 0.96, t + 0.3);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.36);
    });
  } catch (e) {}
}
function caShow(actor) {
  const old = document.getElementById('ca-banner');
  if (old) old.remove();
  const el = document.createElement('div');
  el.id = 'ca-banner';
  const p = document.createElement('p');
  p.textContent = 'The Count is amused' + (actor ? ' — ' + actor + ' fumbles' : '') + '.';
  el.appendChild(p);
  el.addEventListener('click', () => el.remove());
  document.body.appendChild(el);
  window.__countsAmusement.shown += 1;
  caLaugh();
  setTimeout(() => { el.classList.add('ca-out'); setTimeout(() => el.remove(), 900); }, 7000);
}
Hooks.once('ready', () => {
  window.__countsAmusement = { shown: 0 };
  let lastTs = 0, primed = false;
  setInterval(() => {
    const st = caState();
    if (!st) return;
    if (!primed) { primed = true; lastTs = st.amuse ? st.amuse.ts || 0 : 0; return; }
    if (st.amuse && st.amuse.ts && st.amuse.ts > lastTs) { lastTs = st.amuse.ts; if (Date.now() - st.amuse.ts < 60000) caShow(st.amuse.actor || ''); }
  }, 2000);
});
