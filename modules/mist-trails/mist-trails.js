// mist-trails.js — tokens leave a fading trail of mist as they move.
// Purely local rendering: a transparent overlay canvas, world-space puffs
// converted to screen space every frame so panning and zoom stay correct.
Hooks.once('ready', () => {
  window.__mistTrails = true;
  game.settings.register('mist-trails', 'enabled', { name: 'Mist trails', hint: 'Tokens leave a fading trail of mist when they move.', scope: 'client', config: true, type: Boolean, default: true });
  const cv = document.createElement('canvas');
  cv.id = 'mt-canvas';
  cv.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:55;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  function size() { cv.width = window.innerWidth; cv.height = window.innerHeight; }
  size();
  window.addEventListener('resize', size);
  const puffs = [];
  Hooks.on('updateToken', (doc, changes) => {
    try {
      if (!game.settings.get('mist-trails', 'enabled')) return;
      if (!changes || (changes.x === undefined && changes.y === undefined)) return;
      if (!canvas || !canvas.scene || doc.parent !== canvas.scene) return;
      const gs = canvas.scene.grid.size || 100;
      const cx = (changes.x !== undefined ? changes.x : doc.x) + (doc.width || 1) * gs / 2;
      const cy = (changes.y !== undefined ? changes.y : doc.y) + (doc.height || 1) * gs / 2;
      puffs.push({ x: cx, y: cy, t: performance.now() });
      puffs.push({ x: doc.x + (doc.width || 1) * gs / 2, y: doc.y + (doc.height || 1) * gs / 2, t: performance.now() - 350 });
      while (puffs.length > 140) puffs.shift();
    } catch (e) {}
  });
  function frame(now) {
    requestAnimationFrame(frame);
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!canvas || !canvas.stage || !game.settings.get('mist-trails', 'enabled')) return;
    const t = canvas.stage.worldTransform;
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      const age = now - p.t;
      if (age > 2600) { puffs.splice(i, 1); continue; }
      if (age < 0) continue;
      const sx = p.x * t.a + t.tx, sy = p.y * t.d + t.ty;
      const r = (16 + 26 * (age / 2600)) * Math.abs(t.a || 1);
      const a = 0.30 * (1 - age / 2600);
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      g.addColorStop(0, 'rgba(205,212,228,' + a.toFixed(3) + ')');
      g.addColorStop(1, 'rgba(205,212,228,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  requestAnimationFrame(frame);
});
