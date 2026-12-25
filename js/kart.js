// Kartrace. Kart.sim = regels (zonder beeld), Kart.run = 3D op de tv.
const Kart = (() => {
  const PTS = [[-160,40],[-160,-60],[-110,-120],[-40,-100],[-10,-40],[40,-20],[90,-60],[150,-110],[205,-60],[190,20],[135,50],[115,105],[40,130],[-20,90],[-60,50],[-100,110],[-150,110]];
  const N = 600, W = 9; // N stukjes baan, W = halve breedte
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const track = (() => {
    const raw = [], n = PTS.length;
    for (let i = 0; i < n; i++) for (let k = 0; k < 60; k++) { const p = j => PTS[(i + j + n) % n], t = k / 60; raw.push([cr(p(-1)[0], p(0)[0], p(1)[0], p(2)[0], t), cr(p(-1)[1], p(0)[1], p(1)[1], p(2)[1], t)]); }
    const cum = [0]; for (let i = 1; i <= raw.length; i++) { const a = raw[i - 1], b = raw[i % raw.length]; cum.push(cum[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); }
    const L = cum.at(-1), out = []; let j = 0;
    for (let i = 0; i < N; i++) { const d = i / N * L; while (cum[j + 1] < d) j++; const t = (d - cum[j]) / (cum[j + 1] - cum[j]), a = raw[j], b = raw[(j + 1) % raw.length]; out.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t }); }
    out.forEach((p, i) => { const a = out[(i + N - 1) % N], b = out[(i + 1) % N], l = Math.hypot(b.x - a.x, b.z - a.z); p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; p.h = Math.atan2(p.tx, p.tz); });
    out.L = L; return out;
  })();
  const at = (i, off = 0) => { const p = track[((Math.round(i) % N) + N) % N]; return { x: p.x - p.tz * off, z: p.z + p.tx * off, h: p.h }; };
  const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
  const BOX = [.13, .36, .6, .84].flatMap(f => [-5.5, 0, 5.500].map(o => ({ i: f * N, o })));
  const PAD = [.06, .27, .5, .73, .93].map((f, k) => ({ i: f * N, o: k % 2 ? 4 : -4 }));

  function sim(players, laps = 3) {
    const S = { t: 0, go: false, laps, karts: [], bananas: [], balls: [], boms: [], knal: [], flits: -99, boxes: BOX.map(b => ({ ...at(b.i, b.o), off: 0 })), pads: PAD.map(b => at(b.i, b.o)), ev: [], done: false, first: 0 };
    players.forEach((p, k) => { const s = at(-10 - Math.floor(k / 3) * 7 , [-5, 0, 5][k % 3]); S.karts.push({ ...p, x: s.x, z: s.z, h: s.h, v: 0, idx: ((N - 10 - Math.floor(k / 3) * 7)), lap: -1, s: 0, g: 0, b: 0, item: null, roll: 0, boost: 0, spin: 0, shield: 0, mega: 0, raket: 0, klein: 0, inkt: 0, inv: 0, place: k + 1, fin: 0, stuck: 0, best: 0, skill: .84 + Math.random() * .1, lane: (Math.random() * 2 - 1) * 5, think: 0 }); });
    const emit = (type, k, d) => S.ev.push({ type, id: k.id, d });
    const sterk = k => k.mega > 0 || k.raket > 0;
    const hit = k => { if (k.fin) return; if (k.shield > 0) { k.shield = 0; k.inv = 1; emit('schild', k); return; } if (k.inv > 0 || sterk(k)) return; k.spin = 1.1; k.inv = 2.6; k.boost = 0; emit('raak', k); };
    const kies = (w, u) => { let n = u * Object.values(w).reduce((a, b) => a + b, 0); for (const q in w) if ((n -= w[q]) < 0) return q; return 'turbo'; };
    const total = k => k.lap * N + k.idx;
    S.total = total;
    S.use = id => { const k = S.karts.find(k => k.id === id); if (!k || !k.item || k.roll > 0 || k.spin > 0 || !S.go) return; const it = k.item; k.item = null;
      if (it === 'turbo') k.boost = 1.7; if (it === 'turbo3' || it === 'turbo2') k.boost = 1.3; if (it === 'raket') { k.raket = 3.4; k.klein = k.inkt = 0; }
      const weer = q => { if (q.shield > 0) { q.shield = 0; emit('schild', q); return true; } return q.fin || sterk(q); };
      if (it === 'bliksem') { S.flits = S.t; for (const q of S.karts) if (q !== k && !weer(q)) { q.klein = 4; q.spin = Math.max(q.spin, .5); q.boost = 0; emit('klein', q); } }
      if (it === 'inkt') { const L = S.karts.filter(q => q !== k && !q.fin && (k.place === 1 || q.place < k.place)); for (const q of L) if (!weer(q)) { q.inkt = 5; emit('inkt', q); } }
      if (it === 'bom') S.boms.push({ i: k.idx + 4, o: k.off || 0, by: k.id, t: 0, ...at(k.idx + 4, k.off || 0) }); if (it === 'schild') k.shield = 9; if (it === 'mega') k.mega = 6;
      if (it === 'banaan') S.bananas.push({ x: k.x - Math.sin(k.h) * 4, z: k.z - Math.cos(k.h) * 4 });
      if (it === 'sneeuw') S.balls.push({ i: k.idx + 4, o: k.off || 0, by: k.id, t: 0, ...at(k.idx + 4, k.off || 0) });
      emit('gebruik', k, it); const rest = { turbo3: 'turbo2', turbo2: 'turbo' }[it]; if (rest) { k.item = rest; emit('item', k, rest); } };
    S.step = dt => {
      if (S.done) return; if (S.go) S.t += dt;
      const order = [...S.karts].sort((a, b) => (a.fin || 1e9) - (b.fin || 1e9) || total(b) - total(a)); order.forEach((k, i) => k.place = i + 1);
      for (const k of S.karts) {
        const c = track[k.idx];
        if (k.bot || k.fin || k.raket > 0) { // computer stuurt
          k.think -= dt; if (k.think < 0) { k.think = 1 + Math.random() * 2; if (k.bot && k.item && Math.random() < .6) S.use(k.id); k.lane = clamp(k.lane + (Math.random() * 6 - 3), -5, 5); }
          const t = at(k.idx + 11, k.raket > 0 ? 0 : k.lane); k.s = clamp(-angle(Math.atan2(t.x - k.x, t.z - k.z) - k.h) * 2.4, -1, 1); k.g = 1; k.b = 0;
        }
        for (const q of ['boost', 'shield', 'mega', 'inv', 'raket', 'klein', 'inkt']) k[q] = Math.max(0, k[q] - dt);
        if (k.roll > 0) { k.roll -= dt; if (k.roll <= 0) emit('item', k, k.item); }
        if (k.spin > 0) { k.spin -= dt; k.v *= 1 - 3 * dt; }
        const offroad = Math.abs(k.off || 0) > W + .5 && k.boost <= 0 && !sterk(k);
        let max = 37 * (k.bot ? k.skill : 1) * (k.fin ? .6 : 1); if (!k.bot) max *= 1 + Math.min(.07, (k.place - 1) * .012); if (k.mega > 0) max *= 1.12; if (k.klein > 0) max *= .68; if (k.inkt > 0 && (k.bot || S.over)) max *= .85; if (offroad) max = 15; if (k.boost > 0) max = 54; if (k.raket > 0 && !k.fin) max = 58;
        if (!S.go || k.spin > 0) k.g2 = 0; else k.g2 = k.g;
        if ((k.boost > 0 || k.raket > 0) && S.go && !(k.fin && k.v > max)) k.v += 70 * dt; else if (k.g2 && !k.b) k.v += (k.v < max ? 22 : 0) * dt; else k.v -= 12 * dt;
        if (k.b && S.go) k.v -= 34 * dt; k.v = clamp(k.v, k.b && S.go ? -9 : 0, 60); if (k.v > max) k.v = Math.max(max, k.v - 38 * dt);
        k.h -= k.s * 1.95 * clamp(Math.abs(k.v) / 14, 0, 1) * Math.sign(k.v || 1) * dt * (k.v > 40 ? .8 : 1);
        const da = angle(c.h - k.h); if (Math.abs(k.s) < .25 && Math.abs(da) < .9 && k.v > 5) k.h += da * .9 * dt; // lichte stuurhulp
        k.x += Math.sin(k.h) * k.v * dt; k.z += Math.cos(k.h) * k.v * dt;
        // waar zit ik op de baan
        let bi = k.idx, bd = 1e9; for (let j = -10; j <= 14; j++) { const i = (k.idx + j + N) % N, p = track[i], d = (p.x - k.x) ** 2 + (p.z - k.z) ** 2; if (d < bd) { bd = d; bi = i; } }
        if (k.idx > N * .8 && bi < N * .2) { k.lap++; if (k.lap > k.best && k.lap <= laps) { k.best = k.lap; if (k.lap === laps) { if (!k.fin) { k.fin = S.t; if (!S.first && !k.bot) S.first = S.t; emit('finish', k); } } else emit('ronde', k, k.lap + 1); } }
        if (k.idx < N * .2 && bi > N * .8) k.lap--;
        k.idx = bi; const p = track[bi]; k.off = (k.x - p.x) * -p.tz + (k.z - p.z) * p.tx;
        const lim = W + 7; if (Math.abs(k.off) > lim) { const o = clamp(k.off, -lim, lim), q = at(bi, o); k.x = q.x; k.z = q.z; k.off = o; k.v *= 1 - 2.5 * dt; }
        // vast of verkeerde richting: zachtjes terugzetten
        if (S.go && !k.fin && k.spin <= 0 && ((k.g && k.v < 4) || (Math.abs(angle(p.h - k.h)) > 2 && k.v > 3))) { k.stuck += dt; if (k.stuck > 2.4) { const q = at(bi); Object.assign(k, { x: q.x, z: q.z, h: q.h, v: 5, stuck: 0, inv: 1.5 }); emit('terug', k); } } else k.stuck = 0;
        for (const b of S.boxes) if (!b.off && !k.item && !k.fin && (b.x - k.x) ** 2 + (b.z - k.z) ** 2 < 9) { b.off = 4; const r = (k.place - 1) / Math.max(1, S.karts.length - 1), u = Math.random(); k.item = kies(r < .25 ? { banaan: 35, schild: 30, turbo: 15, sneeuw: 10, inkt: 10 } : r < .7 ? { sneeuw: 20, bom: 20, turbo: 15, turbo3: 15, inkt: 14, banaan: 8, schild: 8 } : { raket: 24, bliksem: S.t - S.flits > 18 ? 20 : 0, mega: 20, turbo3: 20, bom: 16 }, u); k.roll = 1; emit('pak', k); }
        for (const b of S.pads) if ((b.x - k.x) ** 2 + (b.z - k.z) ** 2 < 11 && k.boost < .5) { k.boost = .9; emit('boost', k); }
        S.bananas = S.bananas.filter(b => { if ((b.x - k.x) ** 2 + (b.z - k.z) ** 2 < 5) { hit(k); return false; } return true; });
      }
      for (const b of S.boxes) b.off = Math.max(0, b.off - dt);
      for (const b of S.balls) { b.t += dt; b.i += 62 * dt / track.L * N; const near = S.karts.filter(k => k.id !== b.by).map(k => [((k.idx - b.i) % N + N) % N, k]).filter(a => a[0] < 25).sort((a, c) => a[0] - c[0])[0]; if (near) b.o += clamp((near[1].off || 0) - b.o, -14 * dt, 14 * dt); Object.assign(b, at(b.i, b.o)); for (const k of S.karts) if (k.id !== b.by && (b.x - k.x) ** 2 + (b.z - k.z) ** 2 < 12) { hit(k); b.t = 99; break; } }
      S.balls = S.balls.filter(b => b.t < 3.500);
      for (const b of S.boms) { b.t += dt; b.i += 58 * dt / track.L * N; Object.assign(b, at(b.i, b.o)); if (b.t > 1.25 || S.karts.some(k => k.id !== b.by && !k.fin && (b.x - k.x) ** 2 + (b.z - k.z) ** 2 < 14)) { b.t = 99; S.knal.push({ x: b.x, z: b.z, t: 0 }); S.ev.push({ type: 'knal', id: b.by }); for (const k of S.karts) if (k.id !== b.by && (b.x - k.x) ** 2 + (b.z - k.z) ** 2 < 130) hit(k); } }
      S.boms = S.boms.filter(b => b.t < 99); S.knal = S.knal.filter(b => (b.t += dt) < .7);
      for (let i = 0; i < S.karts.length; i++) for (let j = i + 1; j < S.karts.length; j++) { const a = S.karts[i], b = S.karts[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01, R = 2.8 + (a.mega > 0 || b.mega > 0 ? 1.6 : 0); if (d < R) { const p = (R - d) / 2 / d; a.x -= dx * p; a.z -= dz * p; b.x += dx * p; b.z += dz * p; const kr = k => sterk(k) ? 2 : k.klein > 0 ? 0 : 1; if (kr(a) === 2 && kr(b) < 2) hit(b); if (kr(b) === 2 && kr(a) < 2) hit(a); } }
      const hum = S.karts.filter(k => !k.bot);
      if (hum.length && hum.every(k => k.fin || k.gone) || (S.first && S.t - S.first > 25) || S.t > 200) S.done = true;
    };
    S.ranking = () => [...S.karts].sort((a, b) => (a.fin || 1e9) - (b.fin || 1e9) || total(b) - total(a));
    return S;
  }

  /* ---------- modellen uit Blender (map blender/) ---------- */
  const MOD = {}; let laden = null;
  const load = () => laden || (laden = Promise.all(['eiland', 'kart', 'dingen'].map(n => new Promise(r => { try { new window.GLTFLoader().load('../../models/' + n + '.glb', g => { MOD[n] = g.scene; r(); }, undefined, () => r()); } catch { r(); } }))));

  /* ---------- beeld ---------- */
  function build(S, avatarSVG) {
    const T = window.THREE, scene = new T.Scene(); scene.background = new T.Color('#7fd4ff'); scene.fog = new T.Fog('#a9e4ff', 120, 420);
    scene.add(new T.HemisphereLight('#ffffff', '#7ac27a', 1.9)); const sun = new T.DirectionalLight('#fff3d6', 2.2); sun.position.set(80, 140, 60); scene.add(sun);
    const isl = MOD.eiland, KM = MOD.kart, DM = MOD.dingen, part = n => { const o = DM && DM.getObjectByName(n); if (!o) return null; const c = o.clone(); c.position.set(0, 0, 0); return c; }; let wieken = null; const drijf = [];
    const mat = (c, o = {}) => new T.MeshLambertMaterial({ color: c, ...o });
    const tex = (w, h, f, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } t.anisotropy = 4; return t; };
    if (isl) {
      scene.background = tex(16, 256, g => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#2f9df0'); q.addColorStop(.5, '#7fd0ff'); q.addColorStop(1, '#e4f7ff'); g.fillStyle = q; g.fillRect(0, 0, 16, 256); }); scene.fog = new T.Fog('#bfe8ff', 160, 620);
      isl.traverse(o => { if (o.isMesh) o.material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }); if (o.name === 'wieken') wieken = o; if (/^ballon/.test(o.name)) drijf.push(o); }); scene.add(isl);
      const zee = new T.Mesh(new T.CircleGeometry(900, 48), new T.MeshBasicMaterial({ map: tex(256, 256, g => { g.fillStyle = '#22b8e8'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#5fd3f5'; g.lineWidth = 5; g.lineCap = 'round'; for (let i = 0; i < 14; i++) { const x = (i * 83) % 230, y = (i * 47) % 250; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 9, x + 28, y); g.stroke(); } }, [34, 34]) })); zee.rotation.x = -Math.PI / 2; zee.position.y = -3; scene.add(zee); S.zee = zee;
      for (let i = 0; i < 14; i++) { const w = new T.Group(); for (let k = 0; k < 4; k++) { const b = new T.Mesh(new T.IcosahedronGeometry(14 - k * 2, 2), new T.MeshBasicMaterial({ color: k % 2 ? '#ffffff' : '#f2faff', fog: false })); b.position.set(k * 15 - 20, k % 2 * 6, 0); b.scale.y = .6; w.add(b); } const a = i / 14 * 6.28; w.position.set(20 + Math.cos(a) * 480, 95 + (i % 4) * 26, Math.sin(a) * 480); w.rotation.y = -a + 1.57; scene.add(w); }
    } else {
    const grass = tex(128, 128, g => { g.fillStyle = '#5fcf5b'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#54c251'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); }, [40, 40]);
    const ground = new T.Mesh(new T.PlaneGeometry(1400, 1400), new T.MeshLambertMaterial({ map: grass })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.1; scene.add(ground);
    const strip = (o1, o2, y, material, vr) => { const v = [], uv = [], ix = []; for (let i = 0; i <= N; i++) { const a = at(i, o1), b = at(i, o2); v.push(a.x, y, a.z, b.x, y, b.z); uv.push(0, i / N * vr, 1, i / N * vr); if (i < N) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); material.side = T.DoubleSide; const m = new T.Mesh(g, material); scene.add(m); return m; };
    strip(-W - 7.5, W + 7.5, -.04, mat('#f2d79a'), 1);
    strip(-W, W, 0, new T.MeshLambertMaterial({ map: tex(128, 128, g => { g.fillStyle = '#4a4f78'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#53598a'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#ffffff'; g.fillRect(61, 16, 6, 60); }, [1, 1]) }), 110);
    const curb = () => new T.MeshLambertMaterial({ map: tex(8, 64, g => { g.fillStyle = '#ff5a4e'; g.fillRect(0, 0, 8, 32); g.fillStyle = '#fff'; g.fillRect(0, 32, 8, 32); }, [1, 1]) });
    strip(-W - 1.4, -W, .05, curb(), 170); strip(W, W + 1.4, .05, curb(), 170);
    // finish
    const fin = new T.Group(), f0 = at(0), chk = tex(256, 64, g => { for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? '#fff' : '#14123a'; g.fillRect(x * 16, y * 16, 16, 16); } });
    const line = new T.Mesh(new T.PlaneGeometry(W * 2, 4), new T.MeshBasicMaterial({ map: chk })); line.rotation.x = -Math.PI / 2; line.position.y = .06; fin.add(line);
    const ban = new T.Mesh(new T.BoxGeometry(W * 2 + 4, 3.6, .6), new T.MeshBasicMaterial({ map: tex(1024, 180, g => { g.fillStyle = '#ffd31a'; g.fillRect(0, 0, 1024, 180); g.fillStyle = '#14123a'; g.font = '110px "Lilita One"'; g.textAlign = 'center'; g.fillText('BREINRACE', 512, 128); for (let x = 0; x < 4; x++) for (let y = 0; y < 6; y++) if ((x + y) % 2) { g.fillRect(x * 30, y * 30, 30, 30); g.fillRect(904 + x * 30, y * 30, 30, 30); } }) })); ban.position.y = 9; ban.rotation.y = Math.PI; fin.add(ban);
    for (const s of [-1, 1]) { const p = new T.Mesh(new T.CylinderGeometry(.6, .6, 11), mat('#ff5a4e')); p.position.set(s * (W + 1.6), 5.5, 0); fin.add(p); }
    fin.position.set(f0.x, 0, f0.z); fin.rotation.y = f0.h; scene.add(fin);
    // bomen, wolken, ballonnen
    const spots = []; let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 1500 && spots.length < 190; i++) { const x = R() * 560 - 270, z = R() * 460 - 230; if (track.every(p => (p.x - x) ** 2 + (p.z - z) ** 2 > 400)) spots.push([x, z, .8 + R() * .9]); }
    const inst = (g, m, f) => { const I = new T.InstancedMesh(g, m, spots.length), d = new T.Object3D(); spots.forEach(([x, z, s], i) => { f(d, x, z, s, i); d.updateMatrix(); I.setMatrixAt(i, d.matrix); }); scene.add(I); return I; };
    inst(new T.CylinderGeometry(.6, .8, 4, 6), mat('#9a6240'), (d, x, z, s) => { d.position.set(x, 2 * s, z); d.scale.setScalar(s); });
    const crowns = inst(new T.IcosahedronGeometry(3.6, 1), mat('#ffffff'), (d, x, z, s, i) => { d.position.set(x, 6.4 * s, z); d.scale.set(s, s * (i % 3 ? 1.1 : 1.6), s); }); spots.forEach((_, i) => crowns.setColorAt(i, new T.Color(['#2fae66', '#46c46a', '#ff9fc6', '#ffc53d', '#2fae66'][i % 5])));
    for (let i = 0; i < 16; i++) { const c = new T.Group(); for (let k = 0; k < 3; k++) { const b = new T.Mesh(new T.SphereGeometry(9 - k * 2, 10, 8), new T.MeshBasicMaterial({ color: '#fff', fog: false })); b.position.set(k * 10 - 8, k % 2 * 3, 0); c.add(b); } const a = i / 16 * 6.28; c.position.set(Math.cos(a) * 340, 70 + (i % 4) * 16, Math.sin(a) * 340); c.rotation.y = -a + 1.57; scene.add(c); }
    for (let i = 0; i < 6; i++) { const g = new T.Group(), a = i * 1.05 + .4, b = new T.Mesh(new T.SphereGeometry(9, 16, 12), mat(['#ff5a4e', '#ffd31a', '#3f5bff', '#ff6fb5', '#13b88a', '#ff9d1f'][i])); g.add(b); const m = new T.Mesh(new T.BoxGeometry(4, 3, 4), mat('#8a5a3c')); m.position.y = -14; g.add(m); g.position.set(Math.cos(a) * 130, 48 + i * 5, Math.sin(a) * 110); scene.add(g); }
    }
    // dozen, versnellers
    const boxT = tex(128, 128, g => { g.fillStyle = '#ffd31a'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#fff'; g.lineWidth = 12; g.strokeRect(6, 6, 116, 116); g.fillStyle = '#14123a'; g.font = '100px "Lilita One"'; g.textAlign = 'center'; g.fillText('?', 64, 100); });
    const boxes = S.boxes.map(b => { const d = part('doos'); if (d) { d.scale.setScalar(1.05); d.position.set(b.x, 2.2, b.z); scene.add(d); return d; } const m = new T.Mesh(new T.BoxGeometry(2.6, 2.6, 2.6), new T.MeshLambertMaterial({ map: boxT, transparent: true, opacity: .92 })); m.position.set(b.x, 2.2, b.z); scene.add(m); return m; });
    const padT = tex(64, 64, g => { g.fillStyle = '#28b7f5'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#fff'; g.lineWidth = 9; for (const y of [8, 32]) { g.beginPath(); g.moveTo(10, y + 20); g.lineTo(32, y); g.lineTo(54, y + 20); g.stroke(); } });
    S.pads.forEach(b => { const g = new T.Group(), m = new T.Mesh(new T.PlaneGeometry(6, 7), new T.MeshBasicMaterial({ map: padT })); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI; m.position.y = .08; g.add(m); g.position.set(b.x, 0, b.z); g.rotation.y = b.h; scene.add(g); });
    // karts
    const wheelG = new T.CylinderGeometry(.62, .62, .6, 14).rotateZ(Math.PI / 2), dark = mat('#14123a'), white = mat('#ffffff'), shadow = new T.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .25 });
    const loadAv = (av, spr) => { const im = new Image(); im.onload = () => { const t = tex(256, 299, g => g.drawImage(im, 0, 0, 256, 299)); spr.material.map = t; spr.material.needsUpdate = true; spr.visible = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(avatarSVG(av).replace('<svg ', '<svg width="256" height="299" ')); };
    const karts = S.karts.map(k => {
      const g = new T.Group(), body = new T.Group(), col = mat(k.color); let wheels;
      const add = (geo, m, x, y, z, ry = 0) => { const q = new T.Mesh(geo, m); q.position.set(x, y, z); q.rotation.y = ry; body.add(q); return q; };
      if (KM) { const c = KM.clone(true), W = {}; c.traverse(o => { if (o.isMesh && o.material.name === 'Lak') { o.material = o.material.clone(); o.material.color.set(k.color); } if (/^wiel_/.test(o.name)) W[o.name] = o; }); body.add(c); wheels = ['wiel_vl', 'wiel_vr', 'wiel_al', 'wiel_ar'].map(n => W[n]); wheels.forEach(w => { w.rotation.order = 'YXZ'; }); }
      else {
      add(new T.BoxGeometry(2, .7, 3.6), col, 0, .75, 0); add(new T.CylinderGeometry(.5, 1, 1.5, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4), col, 0, .8, 2.3); add(new T.BoxGeometry(2.7, .3, .6), white, 0, .55, 2.9);
      add(new T.BoxGeometry(1.7, 1.5, .45), dark, 0, 1.6, -.9); add(new T.BoxGeometry(2.6, .25, .8), col, 0, 2.1, -1.75); add(new T.BoxGeometry(.2, 1, .4), dark, -.8, 1.6, -1.7); add(new T.BoxGeometry(.2, 1, .4), dark, .8, 1.6, -1.7); add(new T.BoxGeometry(.5, .06, 3.4), white, 0, 1.12, .4);
      wheels = [[-1.3, 1.5], [1.3, 1.5], [-1.35, -1.3], [1.35, -1.3]].map(([x, z]) => add(wheelG, dark, x, .62, z)); }
      const fire = [-.55, .55].map(x => { const f = new T.Mesh(new T.ConeGeometry(.4, 2, 8).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff9d1f' })); f.position.set(x, .8, -2.8); body.add(f); return f; });
      const spr = new T.Sprite(new T.SpriteMaterial({ transparent: true, alphaTest: .4 })); spr.scale.set(2.9, 3.4, 1); spr.position.y = 2.75; spr.visible = false; body.add(spr); loadAv(k.av, spr);
      const sh = new T.Mesh(new T.CircleGeometry(2.3, 16), shadow); sh.rotation.x = -Math.PI / 2; sh.position.y = .09; g.add(sh);
      const bub = new T.Mesh(new T.SphereGeometry(3.4, 18, 12), new T.MeshBasicMaterial({ color: '#28b7f5', transparent: true, opacity: .3, depthWrite: false })); bub.position.y = 1.7; g.add(bub);
      const tag = new T.Sprite(new T.SpriteMaterial({ depthTest: false, map: tex(256, 64, q => { q.fillStyle = k.color; q.beginPath(); q.roundRect(0, 0, 256, 64, 24); q.fill(); q.fillStyle = '#14123a'; q.font = '38px "Lilita One"'; q.textAlign = 'center'; q.fillText(k.name, 128, 45, 236); }) })); tag.scale.set(3.8, .95, 1); tag.position.y = 5.2; g.add(tag);
      const rk = part('raket') || new T.Mesh(new T.CylinderGeometry(.9, .9, 5, 12).rotateX(Math.PI / 2), white); rk.position.y = 1.9; rk.visible = false; const vlam = new T.Mesh(new T.ConeGeometry(.8, 4.5, 10).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff9d1f' })); vlam.position.set(0, 0, -5); rk.add(vlam); rk.traverse(o => { if (o.isMesh && o.material.name === 'Lak') { o.material = o.material.clone(); o.material.color.set(k.color); } }); g.add(rk);
      g.add(body); scene.add(g); return { rk, vlam, g, body, wheels, fire, bub, tag, roll: 0, sc: 1 };
    });
    const pool = (mk, n = 14) => Array.from({ length: n }, () => { const m = mk(); m.visible = false; scene.add(m); return m; });
    const bans = pool(() => { const d = part('banaan'); if (d) return d; const m = new T.Mesh(new T.TorusGeometry(.9, .38, 8, 12, 3.6), mat('#ffd31a')); m.position.y = .7; return m; }, 30), boms = pool(() => part('bom') || new T.Mesh(new T.SphereGeometry(1.3, 14, 10), mat('#3b3f7a')), 8), knal = pool(() => { const g = new T.Group(); [['#ff5a4e', 1], ['#ffd31a', .72], ['#ffffff', .4]].forEach(([c, r]) => { const m = new T.Mesh(new T.IcosahedronGeometry(r * 10, 1), new T.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false })); g.add(m); }); return g; }, 6), balls = pool(() => part('sneeuwbal') || new T.Mesh(new T.SphereGeometry(1.2, 14, 10), mat('#eaf8ff')));
    const sync = (time, dt) => {
      S.karts.forEach((k, i) => { const m = karts[i]; m.g.position.set(k.x, 0, k.z); const want = k.mega > 0 ? 1.9 : k.klein > 0 ? .5 : 1; m.rk.visible = k.raket > 0; m.body.visible = !m.rk.visible; m.rk.rotation.set(0, k.h, 0); m.rk.position.y = 2 + Math.sin(time * 14) * .15; m.vlam.scale.setScalar(.8 + Math.random() * .5); m.sc += (want - m.sc) * Math.min(1, dt * 7); m.g.scale.setScalar(m.sc); m.body.rotation.y = k.h + (k.spin > 0 ? (1.1 - k.spin) * 11.4 : 0) - k.s * .12 * clamp(k.v / 20, 0, 1); m.roll += (k.s * .1 * clamp(k.v / 30, 0, 1) - m.roll) * Math.min(1, dt * 8); m.body.rotation.z = m.roll; m.body.position.y = Math.sin(time * 28 + i) * .04 * clamp(k.v / 20, 0, 1) + (k.spin > 0 ? Math.sin(k.spin / 1.1 * Math.PI) * 1.4 : 0); m.wheels.forEach((w, j) => { w.rotation.x += k.v * dt / .66; if (j < 2) w.rotation.y = -k.s * .4; }); m.fire.forEach(f => { f.visible = k.boost > 0; f.scale.setScalar(.8 + Math.random() * .6); }); m.bub.visible = k.shield > 0; m.g.visible = !(k.inv > 0 && k.spin <= 0 && Math.floor(time * 12) % 2); });
      S.boxes.forEach((b, i) => { boxes[i].visible = !b.off; boxes[i].rotation.set(time, time * 1.3, 0); boxes[i].position.y = 2.3 + Math.sin(time * 2 + i) * .3; });
      if (wieken) wieken.rotateZ(dt * .8); drijf.forEach((o, i) => { o.userData.y ??= o.position.y; o.position.y = o.userData.y + Math.sin(time * .5 + i * 2) * 4; }); if (S.zee) S.zee.material.map.offset.set(time * .004, Math.sin(time * .3) * .02);
      const put = (P, A) => P.forEach((m, i) => { m.visible = !!A[i]; if (A[i]) { m.position.x = A[i].x; m.position.z = A[i].z; m.rotation.y += dt * 3; } }); put(bans, S.bananas); put(balls, S.balls); put(boms, S.boms); boms.forEach((b, i) => { if (S.boms[i]) b.position.y = 1.4 + Math.abs(Math.sin(S.boms[i].t * 5)) * 2.4; }); knal.forEach((m, i) => { const b = S.knal[i]; m.visible = !!b; if (b) { const f = b.t / .7; m.position.set(b.x, 1.5, b.z); m.scale.setScalar(.25 + 1.1 * Math.sqrt(f)); m.rotation.y = i + f; m.children.forEach(c => c.material.opacity = (1 - f) * .85); } }); balls.forEach(b => b.position.y = 1.2);
    };
    return { scene, sync, karts };
  }
  const grid = (n, wide) => n <= 1 ? [1, 1] : n === 2 ? [2, 1] : n <= 4 ? [2, 2] : n <= 6 ? [3, 2] : n <= 8 ? [4, 2] : [1, 1];

  // host = leeg element; hooks: {onEvent(ev), paused()}; geeft {S, promise, go()}
  function run(host, players, { laps = 3, onEvent = () => {}, paused = () => false, speed = 1 } = {}) {
    const T = window.THREE, S = sim(players, laps); host.innerHTML = '<canvas></canvas><div class="kh"></div><canvas class="mini" width="300" height="240"></canvas>';
    const cv = host.querySelector('canvas'), hud = host.querySelector('.kh'), mini = host.querySelector('.mini');
    const r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }), hum = S.karts.filter(k => !k.bot), split = hum.length <= 8, views = split ? hum : [null], [cols, rows] = grid(views.length);
    let ratio = Math.min(devicePixelRatio || 1, views.length > 2 ? 1 : 1.500);
    const V = build(S, avatar), size = () => { r.setPixelRatio(ratio); r.setSize(host.clientWidth, host.clientHeight, false); }; size(); addEventListener('resize', size); r.setScissorTest(true);
    const cams = views.map(() => { const c = new T.PerspectiveCamera(66, 1, .5, 900); c.hh = null; return c; });
    hud.style.cssText = `display:grid;grid-template:repeat(${rows},1fr)/repeat(${cols},1fr)`;
    hud.innerHTML = split ? hum.map(k => `<div class="kv" style="--c:${k.color}"><b class="pl"></b><span class="nm">${esc(k.name)}</span><span class="lp"></span><i class="it"></i><u class="ink"></u><em class="ms"></em></div>`).join('') : '<div class="kv all"><ol class="rank"></ol></div>';
    const cells = [...hud.children].map(c => ({ pl: c.querySelector('.pl'), lp: c.querySelector('.lp'), it: c.querySelector('.it'), ms: c.querySelector('.ms'), ink: c.querySelector('.ink'), rank: c.querySelector('.rank'), last: {} }));
    const setT = (o, k, el, v, html) => { if (o.last[k] !== v) { o.last[k] = v; html ? el.innerHTML = v : el.textContent = v; } };
    S.over = !split; host.classList.toggle('odd', split && views.length > 1 && views.length < cols * rows);
    host.classList.toggle('mid', split && rows === 2 && cols % 2 === 0 && views.length === cols * rows); host.classList.toggle('een', split && rows === 1); host.classList.toggle('alles', !split);
    const say = (id, t) => { const i = hum.findIndex(k => k.id === id); if (split && i >= 0) { const m = cells[i].ms; m.textContent = t; m.classList.remove('on'); void m.offsetWidth; m.classList.add('on'); } };
    const mg = mini.getContext('2d'), mx = x => (x + 180) * .72 + 6, mz = z => (z + 145) * .8 + 6;
    let alive = true, last = performance.now(), acc = 0, time = 0, slow = 0, res; const promise = new Promise(f => res = f);
    const frame = now => {
      if (!alive) return; requestAnimationFrame(frame); const real = (now - last) / 1000; last = now; let dt = Math.min(real, .1) * speed; if (paused()) dt = 0; time += dt; acc += dt;
      if (real > .045 && ratio > .55 && ++slow > 50) { ratio *= .8; slow = 0; size(); } // zwakkere tv: minder pixels
      while (acc >= 1 / 60) { S.step(1 / 60); acc -= 1 / 60; }
      for (const e of S.ev.splice(0)) { if (e.type === 'raak') say(e.id, 'Oei!'); if (e.type === 'schild') say(e.id, 'Geblokt!'); if (e.type === 'klein') say(e.id, 'Bliksem!'); if (e.type === 'inkt') say(e.id, 'Inkt!'); if (e.type === 'gebruik' && ITEMS[e.d]) { say(e.id, ITEMS[e.d].n + '!'); if (e.d === 'bliksem') { const f = document.createElement('div'); f.className = 'flits'; host.append(f); setTimeout(() => f.remove(), 900); } } if (e.type === 'ronde') say(e.id, e.d === laps ? 'Laatste ronde!' : 'Ronde ' + e.d); if (e.type === 'finish') say(e.id, 'Finish!'); onEvent(e, S); }
      V.sync(time, dt); const w = host.clientWidth, h = host.clientHeight, cw = w / cols, ch = h / rows;
      views.forEach((k, i) => { const c = cams[i], x = i % cols, y = Math.floor(i / cols); c.aspect = cw / ch;
        if (k) { if (c.hh === null) c.hh = k.h; c.hh += angle(k.h - c.hh) * Math.min(1, dt * 5); const D = 10.5 + (k.boost > 0 ? 2.500 : 0) + (k.mega > 0 ? 4 : 0) + (k.raket > 0 ? 3.5 : 0) - (k.klein > 0 ? 3 : 0); c.D = c.D ? c.D + (D - c.D) * Math.min(1, dt * 4) : D; c.position.set(k.x - Math.sin(c.hh) * c.D, 5.6 + (c.D - 10.5) * .4, k.z - Math.cos(c.hh) * c.D); c.lookAt(k.x + Math.sin(c.hh) * 7, 1.8, k.z + Math.cos(c.hh) * 7); c.fov = k.boost > 0 || k.raket > 0 ? 78 : 66; V.karts.forEach((q, j) => q.tag.visible = S.karts[j] !== k); }
        else { c.position.set(20, 265, 150); c.lookAt(20, 0, 12); c.fov = 58; V.scene.fog = null; V.karts.forEach(q => { q.g.scale.multiplyScalar(2.300); }); }
        c.updateProjectionMatrix(); r.setViewport(x * cw, h - (y + 1) * ch, cw, ch); r.setScissor(x * cw, h - (y + 1) * ch, cw, ch); r.render(V.scene, c); });
      if (cols * rows > views.length) { r.setViewport(cw * (cols - 1), 0, cw, ch); r.setScissor(cw * (cols - 1), 0, cw, ch); r.setClearColor('#14123a'); r.clear(); }
      if (split) hum.forEach((k, i) => { const c = cells[i]; setT(c, 'pl', c.pl, k.place + 'e'); setT(c, 'lp', c.lp, k.fin ? 'Finish' : `Ronde ${clamp(k.lap + 1, 1, laps)}/${laps}`); setT(c, 'it', c.it, k.item ? itemIcon(k.roll > 0 ? POWER[Math.floor(time * 12) % POWER.length] : k.item) : '', true); if (c.last.ink !== k.inkt > 0) { c.last.ink = k.inkt > 0; c.ink.classList.toggle('on', c.last.ink); } });
      else setT(cells[0], 'r', cells[0].rank, S.ranking().slice(0, 16).map(k => `<li style="--c:${k.color}">${esc(k.name)}</li>`).join(''), true);
      mg.clearRect(0, 0, 300, 240); mg.lineJoin = 'round'; for (const [lw, st] of [[17, '#14123a'], [11, '#fff']]) { mg.lineWidth = lw; mg.strokeStyle = st; mg.beginPath(); for (let i = 0; i < N; i += 6) mg.lineTo(mx(track[i].x), mz(track[i].z)); mg.closePath(); mg.stroke(); }
      [...S.karts].reverse().forEach(k => { mg.beginPath(); mg.arc(mx(k.x), mz(k.z), k.bot ? 6 : 9, 0, 7); mg.fillStyle = k.color; mg.fill(); mg.lineWidth = 3; mg.strokeStyle = '#14123a'; mg.stroke(); });
      if (S.done && alive) { alive = false; setTimeout(() => res(S.ranking()), 1200); }
    };
    requestAnimationFrame(frame);
    return { S, promise, stop() { alive = false; removeEventListener('resize', size); r.dispose(); r.forceContextLoss && r.forceContextLoss(); host.innerHTML = ''; }, say };
  }
  return { sim, run, load, track, N, W };
})();
if (typeof module !== 'undefined') module.exports = Kart;
