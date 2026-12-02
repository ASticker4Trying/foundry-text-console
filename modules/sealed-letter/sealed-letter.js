// The Sealed Letter — handout and letter theater in Foundry.
// When the text console delivers a letter or a handout, it records a mail
// event in the table-link state flag. This module shows a sealed parchment
// ONLY on the recipient's own screen (or on every player's screen for a
// party-wide handout). The Gamemaster never sees it. Breaking the seal
// points the reader to their text console, where the words actually live —
// no text is ever copied into the shared flag.
function tlStateSl() {
  try {
    const j = game.journal.contents.find(x => x.name === 'Back to the Text Console');
    return (j && j.flags && j.flags['table-link'] && j.flags['table-link'].state) || null;
  } catch (e) { return null; }
}
function slShow(st) {
  try {
    const old = document.getElementById('sl-stage'); if (old) old.remove();
    const m = st.mail;
    const el = document.createElement('div');
    el.id = 'sl-stage';
    el.innerHTML = '<div class="sl-card"><div class="sl-kind">' + (m.kind === 'handout' ? 'A handout arrives' : 'A letter arrives') + '</div>'
      + '<div class="sl-title">' + (m.title || 'Untitled') + '</div>'
      + '<button type="button" class="sl-seal">Break the seal</button>'
      + '<div class="sl-open" hidden><p>It waits for you in your text console.</p>'
      + (st.curl ? '<p><a class="sl-link" href="' + st.curl + '" target="_blank" rel="noopener">Open the text console</a></p>' : '')
      + '<p><button type="button" class="sl-dismiss">Put it away</button></p></div></div>';
    document.body.appendChild(el);
    el.querySelector('.sl-seal').addEventListener('click', () => {
      el.querySelector('.sl-seal').hidden = true;
      el.querySelector('.sl-open').hidden = false;
    });
    el.querySelector('.sl-dismiss').addEventListener('click', () => el.remove());
  } catch (e) {}
}
Hooks.once('ready', () => {
  window.__sealedLetter = true;
  let primed = false, lastTs = 0;
  setInterval(() => {
    try {
      const st = tlStateSl(); if (!st) return;
      const m = st.mail || null;
      if (!primed) { primed = true; lastTs = m ? m.ts : 0; return; }
      if (!m || !m.ts || m.ts === lastTs) return;
      lastTs = m.ts;
      const me = game.user && game.user.character ? game.user.character.name : null;
      const mine = m.to === '' ? !!me : (me !== null && me === m.to);
      if (mine) slShow(st);
    } catch (e) {}
  }, 2500);
});
