// The Counting House — the two-way door. This panel reads the party loot
// and the merchant's stock from the console's state flag, and writes
// claim/buy requests as flags on the player's own character. The console
// settles them through the bridge and answers with a result flag.
(() => {
  let btn = null, panel = null, openState = false;
  let lastResultTs = 0, lastHtml = '';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function readState() {
    try {
      const j = game.journal.contents.find(x => x.name === 'Back to the Text Console');
      if (!j || !j.flags) return null;
      return (j.flags['table-link'] && j.flags['table-link'].state) || null;
    } catch (e) { return null; }
  }
  function myActor() {
    try { return game.user && game.user.character ? game.user.character : null; } catch (e) { return null; }
  }
  function purseText(a) {
    if (!a) return '';
    const c = (a.system && a.system.currency) || {};
    const parts = [];
    if (c.pp) parts.push(c.pp + ' platinum');
    if (c.gp) parts.push(c.gp + ' gold');
    if (c.ep) parts.push(c.ep + ' electrum');
    if (c.sp) parts.push(c.sp + ' silver');
    if (c.cp) parts.push(c.cp + ' copper');
    return parts.length ? parts.join(', ') : 'an empty purse';
  }
  function ensureUi() {
    if (btn) return;
    btn = document.createElement('button');
    btn.id = 'counting-house-btn';
    btn.textContent = 'Counting House';
    btn.addEventListener('click', () => { openState = !openState; render(true); });
    document.body.appendChild(btn);
    panel = document.createElement('div');
    panel.id = 'counting-house-panel';
    panel.style.display = 'none';
    document.body.appendChild(panel);
  }
  async function send(kind, item) {
    const a = myActor();
    if (!a) return;
    try {
      await a.setFlag('counting-house', 'request', { kind, item, ts: Date.now() });
      const note = panel.querySelector('#ch-note');
      if (note) note.innerHTML = 'Sent: ' + esc(kind === 'claim' ? 'claiming ' : kind === 'sell' ? 'selling ' : 'buying ') + esc(item) + '. The Counting House settles accounts about once a minute.';
    } catch (e) { /* the console will simply never see it */ }
  }
  function render(force) {
    ensureUi();
    panel.style.display = openState ? 'block' : 'none';
    if (!openState) return;
    const st = readState();
    const a = myActor();
    let h = '<h2>The Counting House</h2>';
    if (!a) h += '<p>You have no character at this table yet, so there is no purse to settle with.</p>';
    else {
      h += '<p>Your purse (' + esc(a.name) + '): ' + esc(purseText(a)) + '.</p>';
      h += '<p id="ch-note"><em>Claims, purchases and sales settle through the text console, about once a minute, and are written into the session journal.</em></p>';
      h += '<h3>Party loot</h3>';
      const loot = (st && st.loot) || [];
      if (!loot.length) h += '<p>The pool is empty.</p>';
      else h += loot.map(i => '<p>' + esc(i.name) + (i.qty > 1 ? ' ×' + i.qty : '') + ' <button data-kind="claim" data-item="' + esc(i.name) + '">Claim</button></p>').join('');
      h += '<h3>The merchant</h3>';
      if (!st || !st.shop || !st.shop.open) h += '<p>The shop is closed.</p>';
      else {
        h += '<p><strong>' + esc(st.shop.name || 'The shop') + '</strong></p>';
        if (!st.shop.stock.length) h += '<p>The shelves are bare.</p>';
        else h += st.shop.stock.map(s => '<p>' + esc(s.name) + ' — ' + s.priceGp + ' gold' + (s.qty > 1 ? ' (' + s.qty + ' in stock)' : '') + ' <button data-kind="buy" data-item="' + esc(s.name) + '">Buy</button></p>').join('');
      }
      h += '<h3>Your things</h3>';
      const mine = a.items.contents.filter(i => i.system && i.system.price && i.system.price.value > 0);
      if (!mine.length) h += '<p>Nothing the keeper would buy.</p>';
      else h += mine.map(i => '<p>' + esc(i.name) + ' — the keeper pays half its worth <button data-kind="sell" data-item="' + esc(i.name) + '">Sell</button></p>').join('');
    }
    if (force || h !== lastHtml) {
      panel.innerHTML = h;
      lastHtml = h;
      panel.querySelectorAll('button[data-kind]').forEach(b => b.addEventListener('click', () => send(b.getAttribute('data-kind'), b.getAttribute('data-item'))));
    }
    // results from the console
    try {
      const res = a && a.flags && a.flags['counting-house'] ? a.flags['counting-house'].result : null;
      if (res && res.ts && res.ts > lastResultTs) {
        lastResultTs = res.ts;
        const note = panel.querySelector('#ch-note');
        if (note) note.innerHTML = '<strong>' + esc(res.text) + '</strong>';
        a.unsetFlag('counting-house', 'result');
      }
    } catch (e) { /* results are a courtesy */ }
  }
  Hooks.once('ready', () => {
    window.__countingHouse = true;
    ensureUi();
    setInterval(() => { if (document.hidden) return; try { render(false); } catch (e) {} }, 5000);
  });
})();
