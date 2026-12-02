// The Tarokka Reading — the console's card performance, visible in Foundry.
// Reads the reading state from the console's flag on the
// "Back to the Text Console" journal (raw document data, like its siblings).
(() => {
  let stage = null;
  let lastSig = '';
  let prevShown = [];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function readState() {
    try {
      const j = game.journal.contents.find(x => x.name === 'Back to the Text Console');
      if (!j || !j.flags) return null;
      return (j.flags['table-link'] && j.flags['table-link'].state) || null;
    } catch (e) { return null; }
  }
  function ensureUi() {
    if (stage) return;
    stage = document.createElement('div');
    stage.id = 'tr-stage';
    stage.style.display = 'none';
    document.body.appendChild(stage);
  }
  function tick() {
    ensureUi();
    const st = readState();
    const rd = st && st.reading ? st.reading : null;
    if (!rd || !rd.active || !Array.isArray(rd.slots) || !rd.slots.length) {
      stage.style.display = 'none';
      lastSig = '';
      prevShown = [];
      return;
    }
    const sig = JSON.stringify(rd.slots);
    if (sig === lastSig) { stage.style.display = 'flex'; return; }
    const newly = rd.slots.map((s, i) => !!s.card && !prevShown[i]);
    lastSig = sig;
    prevShown = rd.slots.map(s => !!s.card);
    stage.innerHTML = '<div class="tr-title">The Tarokka Reading</div>' + rd.slots.map((s, i) =>
      '<div class="tr-slot"><div class="tr-label">' + esc(s.label) + '</div>' +
      (s.card
        ? '<div class="tr-card tr-up' + (newly[i] ? ' tr-flip' : '') + '"><div class="tr-cardname">' + esc(s.card) + '</div>' + (s.meaning ? '<div class="tr-meaning">' + esc(s.meaning) + '</div>' : '') + '</div>'
        : '<div class="tr-card tr-down"><div class="tr-backmark">TAROKKA</div></div>') +
      '</div>').join('');
    stage.style.display = 'flex';
  }
  Hooks.once('ready', () => {
    window.__tarokkaReading = true;
    try { tick(); } catch (e) {}
    setInterval(() => { if (document.hidden) return; try { tick(); } catch (e) {} }, 3000);
  });
})();
