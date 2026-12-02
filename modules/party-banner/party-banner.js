// The Party Banner — a welcome panel inside Foundry.
// Mirrors the text console's public table state (next session, the posted
// recap, and the party's health in words) into a panel a player can open in
// Foundry. Nothing private crosses: health travels as the same words the
// console shows the whole table, never as numbers.
function tlStatePb() {
  try {
    const j = game.journal.contents.find(x => x.name === 'Back to the Text Console');
    return (j && j.flags && j.flags['table-link'] && j.flags['table-link'].state) || null;
  } catch (e) { return null; }
}
function pbEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function pbRender() {
  const st = tlStatePb(); if (!st) return;
  let el = document.getElementById('pb-panel');
  if (!el) {
    el = document.createElement('div'); el.id = 'pb-panel';
    document.body.appendChild(el);
    const chip = document.createElement('button');
    chip.type = 'button'; chip.id = 'pb-chip'; chip.textContent = 'The Table';
    chip.addEventListener('click', () => { const p = document.getElementById('pb-panel'); if (p) { p.hidden = !p.hidden; if (!p.hidden) pbRender(); } });
    document.body.appendChild(chip);
  }
  const me = game.user && game.user.character ? game.user.character.name : null;
  let h = '<div class="pb-head"><span>The table</span><button type="button" class="pb-close" aria-label="Close">×</button></div>';
  const b = st.banner || {};
  if (b.next) h += '<p class="pb-next">Next session: ' + pbEsc(b.next) + '</p>';
  if (b.recap) h += '<div class="pb-recap"><h3>Last we left off</h3><p>' + pbEsc(b.recap) + '</p></div>';
  if (b.feast) h += '<p class="pb-next">Today in the valley: ' + pbEsc(b.feast.name) + '</p>';
  const party = st.party || [];
  if (party.length) {
    h += '<h3>The party</h3><ul class="pb-party">';
    for (const p of party) h += '<li' + (p.name === me ? ' class="pb-me"' : '') + '><span class="pb-name">' + pbEsc(p.name) + '</span> — <span class="pb-health">' + pbEsc(p.down ? 'down' : p.health) + '</span></li>';
    h += '</ul>';
  }
  if (st.clock || st.moon) h += '<p class="pb-clock">' + pbEsc(st.clock || '') + (st.moon ? ' · ' + pbEsc(st.moon) : '') + '</p>';
  if (!b.next && !b.recap && !party.length) h += '<p>The table is quiet.</p>';
  el.innerHTML = h;
  el.querySelector('.pb-close').addEventListener('click', () => { el.hidden = true; });
}
Hooks.once('ready', () => {
  window.__partyBanner = true;
  setTimeout(() => { try { pbRender(); const p = document.getElementById('pb-panel'); if (p) p.hidden = false; } catch (e) {} }, 2500);
  setInterval(() => { try { const p = document.getElementById('pb-panel'); if (p && !p.hidden) pbRender(); } catch (e) {} }, 20000);
});
