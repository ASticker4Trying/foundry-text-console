// What the Lore Revealed — bestiary reveal cards in Foundry.
// When the DM adds a creature to the console bestiary (or reveals one again
// from the bestiary page), the console records a reveal event in the
// table-link state flag; this module shows the creature's art and the facts
// the party earned, as a card the table can take in together.
function tlStateLr() {
  try {
    const j = game.journal.contents.find(x => x.name === 'Back to the Text Console');
    return (j && j.flags && j.flags['table-link'] && j.flags['table-link'].state) || null;
  } catch (e) { return null; }
}
function lrEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function lrShow(r) {
  try {
    const old = document.getElementById('lr-stage'); if (old) old.remove();
    const a = game.actors.getName(r.name);
    const el = document.createElement('div');
    el.id = 'lr-stage';
    el.innerHTML = '<div class="lr-card">'
      + (a && a.img ? '<img class="lr-art" src="' + a.img + '" alt="">' : '')
      + '<div class="lr-kind">The bestiary opens</div>'
      + '<div class="lr-name">' + lrEsc(r.name) + '</div>'
      + (r.facts ? '<p class="lr-facts">' + lrEsc(r.facts) + '</p>' : '')
      + '<p><button type="button" class="lr-dismiss">Close the book</button></p></div>';
    document.body.appendChild(el);
    el.querySelector('.lr-dismiss').addEventListener('click', () => el.remove());
    setTimeout(() => { const n = document.getElementById('lr-stage'); if (n) n.remove(); }, 20000);
  } catch (e) {}
}
Hooks.once('ready', () => {
  window.__loreReveal = true;
  let primed = false, lastTs = 0;
  setInterval(() => {
    try {
      const st = tlStateLr(); if (!st) return;
      const r = st.reveal || null;
      if (!primed) { primed = true; lastTs = r ? r.ts : 0; return; }
      if (r && r.ts && r.ts !== lastTs) { lastTs = r.ts; lrShow(r); }
    } catch (e) {}
  }, 2500);
});
