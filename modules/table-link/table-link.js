// Table Link — mirrors the text console's live table state into Foundry.
// The console writes the state every minute as a flag on the "Back to the
// Text Console" journal; this module reads it and shows a small banner.
(() => {
  const MODULE_ID = 'table-link';
  let banner = null;
  let lastHtml = '';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function consoleUrl() {
    try { return game.settings.get(MODULE_ID, 'consoleUrl') || 'http://localhost:30002/'; }
    catch (e) { return 'http://localhost:30002/'; }
  }
  function ensureBanner() {
    if (banner && document.body.contains(banner)) return banner;
    banner = document.createElement('div');
    banner.id = 'table-link-banner';
    banner.style.display = 'none';
    document.body.appendChild(banner);
    return banner;
  }
  function readState() {
    try {
      const j = game.journal.contents.find(x => x.name === 'Back to the Text Console');
      if (!j) return null;
      return j.getFlag(MODULE_ID, 'state') || null;
    } catch (e) { return null; }
  }
  function render() {
    const st = readState();
    const el = ensureBanner();
    if (!st) { el.style.display = 'none'; return; }
    const lines = [];
    if (st.paused) lines.push('<strong>The game is paused' + (st.pausedBy ? ' by ' + esc(st.pausedBy) : '') + '.</strong>');
    if (st.speak && st.speakTs && (Date.now() - st.speakTs) < 15 * 60 * 1000) lines.push('<strong>Strahd speaks:</strong> &ldquo;' + esc(st.speak) + '&rdquo;');
    if (st.dreadLine) lines.push('<em>' + esc(st.dreadLine) + '</em>');
    if (st.clock) lines.push(esc(st.clock) + ' in Barovia.');
    if (st.rumor) lines.push('<strong>Word in the valley:</strong> ' + esc(st.rumor));
    lines.push('<a href="' + consoleUrl() + '" target="_blank" rel="noopener">Open the text console</a>');
    const html = lines.join('<br>');
    if (html !== lastHtml) { el.innerHTML = html; lastHtml = html; }
    el.style.display = 'block';
  }
  Hooks.once('init', () => {
    try {
      game.settings.register(MODULE_ID, 'consoleUrl', { name: 'Text console address', hint: 'Where the "Open the text console" buttons point.', scope: 'world', config: true, type: String, default: 'http://localhost:30002/' });
    } catch (e) { /* settings are a convenience only */ }
  });
  Hooks.once('ready', () => {
    window.__tableLink = true;
    try { render(); } catch (e) {}
    setInterval(() => { if (document.hidden) return; try { render(); } catch (e) {} }, 5000);
  });
  Hooks.on('renderTokenHUD', (hud, html) => {
    try {
      const el = (html && html.jquery) ? html[0] : html;
      if (!el || el.querySelector('.table-link-hud-btn')) return;
      const btn = document.createElement('div');
      btn.className = 'control-icon table-link-hud-btn';
      btn.title = 'Open the text console';
      btn.innerHTML = '<i class="fas fa-scroll"></i>';
      btn.addEventListener('click', () => window.open(consoleUrl(), '_blank'));
      const col = el.querySelector('.col.right') || el.querySelector('.col.left') || el;
      col.appendChild(btn);
    } catch (e) { /* the HUD button is a garnish, never a failure */ }
  });
})();
