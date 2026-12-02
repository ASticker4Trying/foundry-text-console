// The Killing Blow — crit, fumble and kill cinematics in Foundry.
// The text console records cinematic events (a player's critical flourish, a
// fumble, a killing blow) into the table-link state flag; this module gives
// those moments a face on the visual table: a portrait flash for a crit, a
// cracked grey moment for a fumble, and a bell over the fallen for a kill.
function tlStateKb() {
  try {
    const j = game.journal.contents.find(x => x.name === 'Back to the Text Console');
    return (j && j.flags && j.flags['table-link'] && j.flags['table-link'].state) || null;
  } catch (e) { return null; }
}
function kbBell() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ctx = kbBell.ctx || (kbBell.ctx = new AC());
    if (ctx.state === 'suspended') { ctx.resume(); return; }
    const t = ctx.currentTime;
    [523.25, 392.0].forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain(); const t0 = t + i * 0.45;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.22, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6);
      o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0 + 1.8);
    });
  } catch (e) {}
}
function kbShow(cine) {
  try {
    const old = document.getElementById('kb-stage'); if (old) old.remove();
    const attacker = cine.name ? game.actors.getName(cine.name) : null;
    const victim = cine.target ? game.actors.getName(cine.target) : null;
    const el = document.createElement('div');
    el.id = 'kb-stage'; el.className = 'kb-' + cine.kind;
    let inner = '';
    if (cine.kind === 'kill') {
      if (victim && victim.img) inner += '<img class="kb-portrait kb-fallen" src="' + victim.img + '" alt="">';
      inner += '<div class="kb-line">' + (cine.target || 'A foe') + ' has fallen</div>';
      if (cine.name) inner += '<div class="kb-sub">struck down by ' + cine.name + '</div>';
    } else if (cine.kind === 'crit') {
      if (attacker && attacker.img) inner += '<img class="kb-portrait" src="' + attacker.img + '" alt="">';
      inner += '<div class="kb-line">CRITICAL!</div><div class="kb-sub">' + (cine.name || '') + (cine.target ? ' tears into ' + cine.target : '') + '</div>';
    } else {
      if (attacker && attacker.img) inner += '<img class="kb-portrait kb-dim" src="' + attacker.img + '" alt="">';
      inner += '<div class="kb-line">A FUMBLE</div><div class="kb-sub">' + (cine.name || '') + ' — the valley laughs</div>';
    }
    el.innerHTML = inner;
    document.body.appendChild(el);
    if (cine.kind === 'kill') kbBell();
    setTimeout(() => { el.classList.add('kb-out'); setTimeout(() => el.remove(), 700); }, 3400);
  } catch (e) {}
}
Hooks.once('ready', () => {
  window.__killingBlow = true;
  let primed = false, lastTs = 0;
  setInterval(() => {
    try {
      const st = tlStateKb(); if (!st) return;
      const c = st.cine || null;
      if (!primed) { primed = true; lastTs = c ? c.ts : 0; return; }
      if (c && c.ts && c.ts !== lastTs) { lastTs = c.ts; kbShow(c); }
    } catch (e) {}
  }, 2500);
});
