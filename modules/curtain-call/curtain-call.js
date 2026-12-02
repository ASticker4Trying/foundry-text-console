// curtain-call.js — when the console's DM ends the session, bats fall across
// Foundry and a closing card shows the night's honours. Client-side only.
function ccState() {
  try {
    const j = game.journal.contents.find(x => x.name === 'Back to the Text Console');
    if (!j || !j.flags || !j.flags['table-link']) return null;
    return j.flags['table-link'].state || null;
  } catch (e) { return null; }
}
function ccShow(lines) {
  const old = document.getElementById('cc-overlay');
  if (old) old.remove();
  const ov = document.createElement('div');
  ov.id = 'cc-overlay';
  let bats = '';
  for (let i = 0; i < 26; i++) {
    const left = Math.floor(Math.random() * 98);
    const delay = (Math.random() * 2.4).toFixed(2);
    const dur = (3.2 + Math.random() * 3.4).toFixed(2);
    const size = 14 + Math.floor(Math.random() * 22);
    bats += '<span class="cc-bat" style="left:' + left + '%;animation-delay:' + delay + 's;animation-duration:' + dur + 's;font-size:' + size + 'px">🦇</span>';
  }
  const card = document.createElement('div');
  card.className = 'cc-card';
  const h = document.createElement('h2');
  h.textContent = 'Curtain Call';
  card.appendChild(h);
  for (const ln of (lines || [])) { const p = document.createElement('p'); p.textContent = ln; card.appendChild(p); }
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = 'Close';
  btn.addEventListener('click', () => ov.remove());
  card.appendChild(btn);
  ov.innerHTML = bats;
  ov.appendChild(card);
  ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
  document.body.appendChild(ov);
  window.__curtainCall.shown += 1;
  setTimeout(() => { if (ov.parentNode) ov.remove(); }, 45000);
}
Hooks.once('ready', () => {
  window.__curtainCall = { shown: 0 };
  let lastTs = 0, primed = false;
  setInterval(() => {
    const st = ccState();
    const cur = st && st.curtain ? st.curtain : null;
    if (!primed) { primed = true; if (cur && cur.ts) { lastTs = cur.ts; if (Date.now() - cur.ts < 120000) ccShow(cur.lines); } return; }
    if (cur && cur.ts && cur.ts > lastTs) { lastTs = cur.ts; ccShow(cur.lines); }
  }, 2000);
});
