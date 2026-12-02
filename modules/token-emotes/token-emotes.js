// token-emotes.js — when the console applauds a player, their Foundry token
// celebrates: a gold chip names them and their token hops. Client-side only.
function tlStateEm() {
  try {
    const j = game.journal.contents.find(x => x.name === 'Back to the Text Console');
    if (!j || !j.flags || !j.flags['table-link']) return null;
    return j.flags['table-link'].state || null;
  } catch (e) { return null; }
}
function emChip(text) {
  const old = document.getElementById('te-chip');
  if (old) old.remove();
  const el = document.createElement('div');
  el.id = 'te-chip';
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => { el.classList.add('te-show'); }, 30);
  setTimeout(() => { el.classList.remove('te-show'); setTimeout(() => el.remove(), 500); }, 2800);
}
function emBounce(name) {
  try {
    if (!canvas || !canvas.tokens) return;
    const tok = canvas.tokens.placeables.find(t => t.actor && t.actor.name === name);
    if (!tok || !tok.mesh) return;
    const bx = tok.mesh.scale.x, by = tok.mesh.scale.y;
    const t0 = performance.now();
    const step = (now) => {
      const p = (now - t0) / 650;
      if (p >= 1) { tok.mesh.scale.set(bx, by); return; }
      const s = 1 + 0.22 * Math.sin(Math.PI * p);
      tok.mesh.scale.set(bx * s, by * s);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  } catch (e) {}
}
Hooks.once('ready', () => {
  window.__tokenEmotes = true;
  let lastTs = 0, primed = false;
  setInterval(() => {
    const st = tlStateEm();
    if (!st || !st.emote) { primed = true; return; }
    const ts = st.emote.ts || 0;
    if (!primed) { lastTs = ts; primed = true; return; }
    if (ts !== lastTs) {
      lastTs = ts;
      if (st.emote.name) { emChip(st.emote.name + ' — well played!'); emBounce(st.emote.name); }
    }
  }, 4000);
});
