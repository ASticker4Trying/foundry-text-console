// graveyard-shift.js — a character at 0 hp looks it: their token goes grey
// until they are back above 0. Purely visual, client-side, no world writes.
function gsApply(tok) {
  try {
    if (!tok || !tok.mesh || tok.__gsGrey) return;
    const f = new PIXI.filters.ColorMatrixFilter();
    f.desaturate();
    f.brightness(0.62, false);
    tok.mesh.filters = [...(tok.mesh.filters || []), f];
    tok.__gsGrey = f;
    window.__graveyardShift.greyed += 1;
  } catch (e) {}
}
function gsLift(tok) {
  try {
    if (!tok || !tok.mesh || !tok.__gsGrey) return;
    tok.mesh.filters = (tok.mesh.filters || []).filter(x => x !== tok.__gsGrey);
    tok.__gsGrey = null;
  } catch (e) {}
}
Hooks.once('ready', () => {
  window.__graveyardShift = { greyed: 0 };
  setInterval(() => {
    try {
      if (!canvas || !canvas.tokens) return;
      for (const tok of canvas.tokens.placeables) {
        const a = tok.actor;
        if (!a || a.type !== 'character') continue;
        const hp = a.system && a.system.attributes ? a.system.attributes.hp : null;
        if (!hp) continue;
        if ((hp.value || 0) <= 0 && (hp.max || 0) > 0) gsApply(tok); else gsLift(tok);
      }
    } catch (e) {}
  }, 3000);
});
