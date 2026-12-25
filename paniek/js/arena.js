// Quiz-arena: regels zonder beeld. Vlieg naar het juiste vak, foute vakken vallen weg.
const Arena = (() => {
  const HX = 2.1;
  function sim(players) {
    const n = players.length, R = 14 + Math.min(n, 24) * .45, S = { R, t: 0, fase: 'wacht', karts: [], tiles: [], pu: [], ev: [], good: 0, left: 0, puT: 4 };
    for (let r = -14; r <= 14; r++) for (let q = -20; q <= 20; q++) { const x = HX * Math.sqrt(3) * (q + (r & 1) / 2), z = HX * 1.5 * r, d = Math.hypot(x, z); if (d < R) S.tiles.push({ x, z, d, zone: d < 4.6 ? -1 : (x < 0 ? 0 : 1) + (z < 0 ? 0 : 2), weg: 0 }); }
    players.forEach((p, i) => { S.karts.push({ ...p, i, x: 0, z: 0, vx: 0, vz: 0, y: 0, vy: 0, ax: 0, az: 0, b: 0, cd: 0, dash: 0, groot: 0, turbo: 0, uit: 0, doel: 0, th: 0, spring: 0 }); });
    const plek = (k, j) => { const a = j / n * 6.283 + .4, r = n > 1 ? Math.min(7, 2 + n * .5) : 0; Object.assign(k, { x: Math.cos(a) * r, z: Math.sin(a) * r, vx: 0, vz: 0, y: 6, vy: 0, uit: 0, dash: 0 }); };
    const tileAt = (x, z) => { let b = null, m = 1e9; for (const t of S.tiles) { const d = (t.x - x) ** 2 + (t.z - z) ** 2; if (d < m) { m = d; b = t; } } return m < 5.2 ? b : null; };
    S.karts.forEach(plek); const emit = (type, k, d) => S.ev.push({ type, id: k && k.id, d });
    S.vraag = (good, tijd) => { S.good = good; S.fase = 'vraag'; S.left = tijd; S.tiles.forEach(t => t.weg = 0); S.karts.forEach(k => { if (k.uit || k.y < -1) plek(k, k.i); k.doel = Math.random() < .62 ? good : Math.floor(Math.random() * 4); }); };
    S.zoneVan = k => { const t = tileAt(k.x, k.z); return t ? t.zone : -2; };
    S.over = () => S.karts.filter(k => !k.uit && k.y > -.5);
    S.step = dt => {
      S.t += dt; const speelt = S.fase === 'vraag' || S.fase === 'val';
      if (speelt) { S.left -= dt; if (S.fase === 'vraag' && S.left <= 0) { S.fase = 'val'; S.left = 2.6; S.tiles.forEach(t => { if (t.zone !== S.good) t.weg = .001; }); emit('val'); } else if (S.fase === 'val' && S.left <= 0) { S.fase = 'klaar'; emit('klaar'); } }
      for (const t of S.tiles) if (t.weg) t.weg += dt;
      if (S.fase === 'vraag') { S.puT -= dt; if (S.puT < 0 && S.pu.length < 3) { S.puT = 3.5; const t = S.tiles[Math.floor(Math.random() * S.tiles.length)]; S.pu.push({ x: t.x, z: t.z, k: ['groot', 'golf', 'turbo'][Math.floor(Math.random() * 3)] }); } } else S.pu = [];
      for (const k of S.karts) {
        if (k.uit) { if (S.fase === 'vraag' && (k.uit -= dt) <= .01) plek(k, k.i); continue; }
        if (k.bot) { k.th -= dt; const m = S.R * .55, gx = (k.doel % 2 ? 1 : -1) * m * .72, gz = (k.doel > 1 ? 1 : -1) * m * .72; let dx = gx - k.x, dz = gz - k.z, d = Math.hypot(dx, dz) || 1; const f = Math.min(1, d / 4); k.ax = dx / d * f; k.az = dz / d * f; if (k.th < 0) { k.th = .8 + Math.random(); if (Math.random() < .25) { const e = S.karts.find(q => q !== k && !q.uit && Math.hypot(q.x - k.x, q.z - k.z) < 6); if (e) { const l = Math.hypot(e.x - k.x, e.z - k.z) || 1; k.ax = (e.x - k.x) / l; k.az = (e.z - k.z) / l; k.b = 1; } } } }
        for (const q of ['cd', 'dash', 'groot', 'turbo']) k[q] = Math.max(0, k[q] - dt);
        const l = Math.hypot(k.ax, k.az), sc = l > 1 ? 1 / l : 1, on = tileAt(k.x, k.z), vast = on && on.weg < .75, F = k.turbo > 0 ? 46 : 32;
        if (k.b && k.cd <= 0 && vast && k.y < .6) { const m = l > .15 ? l : Math.hypot(k.vx, k.vz) || 1, ux = (l > .15 ? k.ax : k.vx) / m, uz = (l > .15 ? k.az : k.vz) / m; k.vx += ux * 17; k.vz += uz * 17; k.dash = .35; k.cd = k.turbo > 0 ? .8 : 1.9; emit('stoot', k); } k.b = 0;
        if (vast || k.y > .6) { k.vx += k.ax * sc * F * dt; k.vz += k.az * sc * F * dt; } const w = Math.exp(-(k.dash > 0 ? 1 : 2.3) * dt); k.vx *= w; k.vz *= w; k.x += k.vx * dt; k.z += k.vz * dt;
        if (vast && k.y >= -.6) { if (k.y > 0) { k.vy -= 40 * dt; k.y = Math.max(0, k.y + k.vy * dt); } else { k.y = 0; k.vy = 0; } } else { k.vy -= 40 * dt; k.y += k.vy * dt; if (k.y < -22) { k.uit = S.fase === 'vraag' ? 1.2 : 99; emit('uit', k); } }
        S.pu = S.pu.filter(p => { if ((p.x - k.x) ** 2 + (p.z - k.z) ** 2 > 5 || k.y > 1.5) return true; emit('pak', k, p.k); if (p.k === 'groot') k.groot = 7; if (p.k === 'turbo') k.turbo = 6; if (p.k === 'golf') { S.ev.push({ type: 'golf', x: k.x, z: k.z, id: k.id }); for (const q of S.karts) if (q !== k && !q.uit) { const dx = q.x - k.x, dz = q.z - k.z, d = Math.hypot(dx, dz) || 1; if (d < 10) { const f = 26 * (1 - d / 13) / (q.groot > 0 ? 3 : 1); q.vx += dx / d * f; q.vz += dz / d * f; } } } return false; });
      }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = S.karts[i], b = S.karts[j]; if (a.uit || b.uit || Math.abs(a.y - b.y) > 2) continue; const ra = a.groot > 0 ? 2.3 : 1.35, rb = b.groot > 0 ? 2.3 : 1.35; let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= ra + rb) continue; if (d < .01) { dx = 1; dz = 0; d = 1; } const nx = dx / d, nz = dz / d, ma = a.groot > 0 ? 4 : 1, mb = b.groot > 0 ? 4 : 1, p = ra + rb - d; a.x -= nx * p * mb / (ma + mb); a.z -= nz * p * mb / (ma + mb); b.x += nx * p * ma / (ma + mb); b.z += nz * p * ma / (ma + mb); const v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (v > 0) { const e = (a.dash > 0 || b.dash > 0 ? 2.3 : 1.7) * v / (ma + mb); a.vx -= nx * e * mb; a.vz -= nz * e * mb; b.vx += nx * e * ma; b.vz += nz * e * ma; if (v > 5) emit('bots', a, v); } }
    };
    return S;
  }
  return { sim, HX };
})();
if (typeof module !== 'undefined') module.exports = Arena;
