// Alles in 3D op de tv: de ruimte, de planeten, de quiz-arena en het zwarte gat.
const Ruimte = (() => {
  const T = window.THREE, cv = document.getElementById('ruimte'); let r = null, ratio = Math.min(devicePixelRatio || 1, 1.25), scene, cam, mode = 'planeet', time = 0, last = 0, slow = 0, speel = null, warp = 0, planet = null, oud = null, extra = null, stars, raket = null;
  const C = c => new T.Color(c), basic = (c, o = {}) => new T.MeshBasicMaterial({ color: c, ...o }), lam = (c, o = {}) => new T.MeshLambertMaterial({ color: c, flatShading: true, ...o });
  // lucht [boven, onder], grond [laag, midden, hoog], voorwerpen
  const PL = [
    { sky: ['#0a1240', '#2b57c9'], g: ['#2f8df5', '#48d17a', '#e9ffd9'], p: 'boom', c: ['#1f9d63', '#ff8fb3', '#ffd23f'] },
    { sky: ['#07251d', '#1f8f4e'], g: ['#2fae3f', '#8ef02e', '#e6ff7a'], p: 'slijm', c: ['#b6ff3d', '#5ee01f', '#f2ff8a'] },
    { sky: ['#03040f', '#13204d'], g: ['#141a3d', '#26306b', '#3f4c99'], p: 'paddo', c: ['#3fe0ff', '#ff5fd2', '#fff27a'] },
    { sky: ['#3a0a3f', '#e0489a'], g: ['#ff6fae', '#ffa1c9', '#fff0f6'], p: 'snoep', c: ['#ffffff', '#ff3d6e', '#6ff0ff'] },
    { sky: ['#3b1206', '#f07a1c'], g: ['#c9481a', '#ff9a2e', '#ffe08a'], p: 'kristal', c: ['#ffe14d', '#ff4f6d', '#fff6d6'] },
    { sky: ['#0b2a4a', '#4fb6e8'], g: ['#e9e4d4', '#fffdf5', '#ffffff'], p: 'potlood', c: ['#ff4f6d', '#ffd23f', '#3f7bff'] },
    { sky: ['#0a1240', '#3f7bff'], g: ['#7fd8ff', '#c9f3ff', '#ffffff'], p: 'kristal', c: ['#9fe8ff', '#ffffff', '#5fb8ff'] },
    { sky: ['#0a0216', '#4a1058'], g: ['#2a1140', '#54206f', '#8a3fae'], p: 'kristal', c: ['#ff5fd2', '#ffb03f', '#b06bff'] }
  ];
  const hash = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };
  const ruis = v => Math.sin(v.x * 3.1 + 1) * Math.sin(v.y * 3.7) * .5 + Math.sin(v.z * 5.3 + v.x * 2) * .3 + Math.sin(v.y * 9 + v.z * 7) * .2;
  const ding = (p, c) => { // geeft [geometrie, materiaal, y]
    if (p === 'boom') return [new T.IcosahedronGeometry(2.6, 1), lam(c), 3.6]; if (p === 'slijm') return [new T.SphereGeometry(2.2, 14, 10, 0, 7, 0, 1.7), new T.MeshPhongMaterial({ color: c, shininess: 120, transparent: true, opacity: .88 }), .2];
    if (p === 'paddo') return [new T.SphereGeometry(2, 12, 8, 0, 7, 0, 1.6), basic(c), 3]; if (p === 'snoep') return [new T.TorusGeometry(1.6, .62, 8, 18), new T.MeshPhongMaterial({ color: c, shininess: 90 }), 3.6];
    if (p === 'potlood') return [new T.CylinderGeometry(.75, .75, 7, 6), lam(c), 3.5]; return [new T.ConeGeometry(1.1, 6, 5), new T.MeshPhongMaterial({ color: c, flatShading: true, shininess: 100 }), 2.6];
  };
  function maakPlaneet(i) {
    const d = PL[i], R = 62, g = new T.Group(), geo = new T.IcosahedronGeometry(R, 26), P = geo.attributes.position, col = new Float32Array(P.count * 3), v = new T.Vector3(), cs = d.g.map(C), k = new T.Color();
    const hoog = q => 1 + ruis(q) * .022;
    for (let a = 0; a < P.count; a++) { v.fromBufferAttribute(P, a).normalize(); const h = ruis(v); v.multiplyScalar(R * hoog(v)); P.setXYZ(a, v.x, v.y, v.z); }
    for (let a = 0; a < P.count; a += 3) { v.set(0, 0, 0); for (let b = 0; b < 3; b++) v.add(new T.Vector3().fromBufferAttribute(P, a + b)); v.normalize(); const h = clamp(ruis(v) * .8 + .5, 0, 1); h < .5 ? k.copy(cs[0]).lerp(cs[1], h * 2) : k.copy(cs[1]).lerp(cs[2], h * 2 - 1); k.offsetHSL(0, 0, (hash(v.x, v.y, v.z) - .5) * .06); for (let b = 0; b < 3; b++) col.set([k.r, k.g, k.b], (a + b) * 3); }
    geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.computeVertexNormals(); g.add(new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
    const o = new T.Object3D(), up = new T.Vector3(0, 1, 0), stam = d.p === 'boom' || d.p === 'paddo' || d.p === 'snoep', n = 70;
    const plek = Array.from({ length: n * 3 }, (_, j) => { const u = Math.random() * 6.283, w = (Math.random() - .5) * 1.5; return { v: new T.Vector3(Math.cos(u) * Math.cos(w), Math.sin(u) * Math.cos(w), Math.sin(w)), s: .5 + Math.random() * .75, r: Math.random() * 6 }; });
    const zet = (I, a, b, y) => { for (let j = a; j < b; j++) { const q = plek[j]; o.quaternion.setFromUnitVectors(up, q.v); o.rotateY(q.r); o.position.copy(q.v).multiplyScalar(R * hoog(q.v) - .3); o.translateY(y * q.s); o.scale.setScalar(q.s); o.updateMatrix(); I.setMatrixAt(j - a, o.matrix); } g.add(I); };
    d.c.forEach((c, j) => { const [G, M, y] = ding(d.p, c); zet(new T.InstancedMesh(G, M, n), j * n, j * n + n, y); if (d.p === 'potlood') zet(new T.InstancedMesh(new T.ConeGeometry(.75, 1.7, 6), lam('#ffe2b8'), n), j * n, j * n + n, 7.8); });
    if (stam) zet(new T.InstancedMesh(new T.CylinderGeometry(.35, .5, 4, 6), lam(d.p === 'snoep' ? '#ffffff' : d.p === 'paddo' ? '#8fa0e0' : '#8a5a3c'), n * 3), 0, n * 3, 1.4);
    const gl = new T.Mesh(new T.SphereGeometry(R * 1.075, 48, 32), new T.ShaderMaterial({ transparent: true, side: T.BackSide, depthWrite: false, uniforms: { c: { value: C(d.sky[1]).lerp(C('#ffffff'), .35) } }, vertexShader: 'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying vec3 n;void main(){float a=pow(clamp(-n.z*2.4,0.,1.),2.);gl_FragColor=vec4(c,a*.6);}' })); g.add(gl); return g;
  }
  const lucht = new T.Scene(), lcam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), lm = new T.ShaderMaterial({ depthTest: false, uniforms: { a: { value: C('#0a1240') }, b: { value: C('#2b57c9') } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform vec3 a,b;varying vec2 u;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(.05,.9,u.y)),1.);\n#include <colorspace_fragment>\n}' }); lucht.add(new T.Mesh(new T.PlaneGeometry(2, 2), lm)); const doel = { a: C('#0a1240'), b: C('#2b57c9') };
  function licht(s) { s.add(new T.HemisphereLight('#ffffff', '#5a4a9a', 1.7)); const l = new T.DirectionalLight('#fff4dd', 2.6); l.position.set(-40, 70, 60); s.add(l); }
  function init() {
    try { r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch { return; } r.autoClear = false;
    scene = new T.Scene(); cam = new T.PerspectiveCamera(50, 16 / 9, .5, 900); cam.position.set(0, 6, 62); cam.lookAt(0, 9, 0); licht(scene);
    const n = 900, a = new Float32Array(n * 6), c = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = (Math.random() - .5) * 420, y = (Math.random() - .5) * 260 + 30, z = -Math.random() * 470 + 10; a.set([x, y, z, x, y, z], i * 6); const w = .55 + Math.random() * .45, q = C(['#ffffff', '#bfe3ff', '#ffe6b8'][i % 3]).multiplyScalar(w); c.set([q.r, q.g, q.b, q.r, q.g, q.b], i * 6); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(a, 3)); pg.setAttribute('color', g.attributes.color);
    stars = { a, n, lijn: new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .9 })), punt: new T.Points(pg, new T.PointsMaterial({ size: 2, vertexColors: true, sizeAttenuation: true, transparent: true, depthWrite: false, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const q = c.getContext('2d'), z = q.createRadialGradient(16, 16, 2, 16, 16, 16); z.addColorStop(0, '#fff'); z.addColorStop(.35, '#fff'); z.addColorStop(1, '#fff0'); q.fillStyle = z; q.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); })() })) }; stars.lijn.frustumCulled = stars.punt.frustumCulled = false; scene.add(stars.lijn, stars.punt);
    size(); addEventListener('resize', size); new window.GLTFLoader().load('../../models/dingen.glb', m => { const o = m.scene.getObjectByName('raket'); if (o) { raket = o.clone(); raket.position.set(0, 0, 0); } }, undefined, () => {}); requestAnimationFrame(frame);
  }
  function size() { if (!r) return; r.setPixelRatio(ratio); r.setSize(innerWidth, innerHeight, false); }
  function planeet(i, snel) { if (!r) return; mode = 'planeet'; speel = null; doel.a.set(PL[i].sky[0]); doel.b.set(PL[i].sky[1]); if (planet && planet.i === i) return; if (oud) scene.remove(oud.g); oud = planet; const g = maakPlaneet(i); g.position.set(0, -150, -30); scene.add(g); planet = { g, i, y: snel ? -75 : -190 }; if (!snel) warp = 1; }
  const kern = () => { warp = 1; };

  /* figuurtje in een glazen ufo */
  const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const plaatje = (av, spr) => { const im = new Image(); im.onload = () => { spr.material.map = tex(256, 299, g => g.drawImage(im, 0, 0, 256, 299)); spr.material.needsUpdate = true; spr.visible = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(avatar(av).replace('<svg ', '<svg width="256" height="299" ')); };
  const naam = (t, c, s = 3.4) => { const m = new T.Sprite(new T.SpriteMaterial({ depthTest: false, map: tex(256, 64, q => { q.fillStyle = c; q.beginPath(); q.roundRect(0, 0, 256, 64, 32); q.fill(); q.fillStyle = '#0c0b24'; q.font = '36px "Titan One"'; q.textAlign = 'center'; q.fillText(t, 128, 45, 230); }) })); m.scale.set(s, s / 4, 1); m.renderOrder = 9; return m; };
  function ufo(p) {
    const g = new T.Group(), b = new T.Group(), rand = new T.Mesh(new T.TorusGeometry(1.15, .42, 12, 28).rotateX(Math.PI / 2), new T.MeshPhongMaterial({ color: p.color, shininess: 80 })), bod = new T.Mesh(new T.CylinderGeometry(1.1, .6, .5, 24), lam('#2b2f66')); rand.position.y = .75; bod.position.y = .5; b.add(rand, bod);
    for (let i = 0; i < 8; i++) { const l = new T.Mesh(new T.SphereGeometry(.13, 8, 6), basic(i % 2 ? '#ffffff' : '#fff27a')); l.position.set(Math.cos(i * .785) * 1.52, .8, Math.sin(i * .785) * 1.52); b.add(l); }
    const s = new T.Sprite(new T.SpriteMaterial({ transparent: true, alphaTest: .3 })); s.scale.set(1.95, 2.28, 1); s.position.y = 2; s.visible = false; plaatje(p.av, s); b.add(s);
    const glas = new T.Mesh(new T.SphereGeometry(1.3, 20, 14, 0, 7, 0, 1.75), new T.MeshPhongMaterial({ color: '#cfeeff', transparent: true, opacity: .22, shininess: 200, depthWrite: false })); glas.position.y = 1.35; glas.scale.y = 1.25; b.add(glas);
    const n = naam(p.name, p.color, 4.8); n.position.y = 4; g.add(n); g.add(b); const sch = new T.Mesh(new T.CircleGeometry(1.4, 20).rotateX(-Math.PI / 2), basic('#000000', { transparent: true, opacity: .3, depthWrite: false })); g.add(sch); return { g, b, n, sch, sc: 1 };
  }

  /* quiz-arena */
  const ZK = ['#ffd23f', '#3fc8ff', '#ff7a6b', '#b98cff'];
  function arena(S) {
    if (!r) return; const s = new T.Scene(); licht(s); const c = new T.PerspectiveCamera(42, 16 / 9, .5, 900), HX = Arena.HX; doel.a.set('#0a0730'); doel.b.set('#5b2bd6');
    const geo = new T.CylinderGeometry(HX * .97, HX * .8, 1.7, 6), I = new T.InstancedMesh(geo, new T.MeshLambertMaterial(), S.tiles.length), o = new T.Object3D(); I.frustumCulled = false; s.add(I); const k0 = new T.Color();
    const L = ['A', 'B', 'C', 'D'].map((l, i) => { const m = new T.Mesh(new T.PlaneGeometry(6.4, 6.4).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex(256, 256, g => { g.font = '220px "Titan One"'; g.textAlign = 'center'; g.fillStyle = '#0c0b24'; g.globalAlpha = .55; g.fillText(l, 128, 206); }) })); m.position.set((i % 2 ? 1 : -1) * S.R * .47, .3, (i > 1 ? 1 : -1) * S.R * .47); s.add(m); return m; });
    const K = S.karts.map(p => { const u = ufo(p); s.add(u.g); return u; }), PK = { groot: '#ff5fd2', golf: '#ffb03f', turbo: '#c6ff3d' }, pu = Array.from({ length: 3 }, () => { const m = new T.Mesh(new T.OctahedronGeometry(1), new T.MeshPhongMaterial({ color: '#fff', shininess: 120, flatShading: true })); s.add(m); return m; }), golven = [], ster = stars.punt.clone(); s.add(ster);
    
    speel = { scene: s, cam: c, golf(x, z) { const m = new T.Mesh(new T.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), basic('#ffb03f', { transparent: true, side: T.DoubleSide })); m.position.set(x, .4, z); s.add(m); golven.push({ m, t: 0 }); }, tick(dt) {
      const f = 1.95 * S.R; c.position.set(Math.sin(time * .15) * 2, f * 1.12, f * 1.1); c.lookAt(0, -1, -S.R * .2); 
      S.tiles.forEach((t, i) => { let y = -.85 + Math.sin(time * 1.4 + t.x * .3 + t.z * .2) * .06, sc = 1, x = t.x; if (t.weg > 0) { if (t.weg < .75) x += Math.sin(t.weg * 70) * .13; else { const q = t.weg - .75; y -= 26 * q * q; sc = Math.max(.01, 1 - q * .6); } } o.position.set(x, y, t.z); o.rotation.set(0, 0, 0); if (t.weg > .75) o.rotation.x = (t.weg - .75) * 2; o.scale.setScalar(sc); o.updateMatrix(); I.setMatrixAt(i, o.matrix); k0.set(t.zone < 0 ? '#efeaff' : ZK[t.zone]); k0.offsetHSL(0, 0, (hash(t.x, t.z, 1) - .5) * .07); if (t.weg > 0 && t.weg < .75) k0.lerp(C('#ff2d3f'), .7); I.setColorAt(i, k0); }); I.instanceMatrix.needsUpdate = true; I.instanceColor.needsUpdate = true;
      L.forEach((m, i) => m.visible = !(S.fase !== 'vraag' && S.fase !== 'wacht' && i !== S.good));
      S.karts.forEach((k, i) => { const u = K[i]; u.g.visible = !k.uit; u.g.position.set(k.x, k.y + .12, k.z); u.sc += ((k.groot > 0 ? 1.75 : 1) - u.sc) * Math.min(1, dt * 8); u.b.scale.setScalar(u.sc); u.n.position.y = 4 * u.sc; u.b.rotation.z = -k.vx * .022; u.b.rotation.x = k.vz * .022; u.b.position.y = Math.sin(time * 5 + i) * .1; u.b.children[0].material.emissive.set(k.dash > 0 ? '#ffffff' : k.turbo > 0 ? '#4a7a00' : '#000000'); u.n.visible = k.y > -1.5; u.sch.visible = k.y > -.2; u.sch.position.y = -k.y + .02; });
      pu.forEach((m, i) => { const p = S.pu[i]; m.visible = !!p; if (p) { m.position.set(p.x, 1.6 + Math.sin(time * 3 + i) * .3, p.z); m.rotation.y = time * 2; m.material.color.set(PK[p.k]); } });
      for (let i = golven.length; i--;) { const g = golven[i]; g.t += dt; g.m.scale.setScalar(1 + g.t * 26); g.m.material.opacity = 1 - g.t / .45; if (g.t > .45) { s.remove(g.m); golven.splice(i, 1); } }
    } }; mode = 'spel';
  }

  /* zwart gat: teams = [{name,color,pos,dood}], pos 0..100 */
  function gat(F) {
    if (!r) return; const s = new T.Scene(); licht(s); const c = new T.PerspectiveCamera(45, 16 / 9, .5, 900); c.position.set(0, 11, 58); c.lookAt(0, 3, 0); doel.a.set('#05010f'); doel.b.set('#3a0d4f'); const ster = stars.punt.clone(); s.add(ster);
    const X = p => -27 + p * .56, zw = new T.Group(), bol = new T.Mesh(new T.SphereGeometry(5.2, 40, 28), basic('#000000')); zw.add(bol);
    const schijf = new T.Mesh(new T.PlaneGeometry(34, 34), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t;varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x);float s=.5+.5*sin(a*5.+13.*log(r+.02)+t*5.);float s2=.5+.5*sin(a*9.+21.*log(r+.02)+t*8.);float m=smoothstep(.3,.36,r)*smoothstep(1.,.45,r);vec3 k=mix(vec3(1.,.25,.55),vec3(1.,.75,.25),s);k=mix(k,vec3(1.,.97,.85),smoothstep(.5,.33,r));gl_FragColor=vec4(k,m*(.35+.65*s*s2+smoothstep(.45,.33,r)));}' })); schijf.rotation.x = -.95; zw.add(schijf);
    const ringk = new T.Mesh(new T.TorusGeometry(5.5, .22, 10, 60), basic('#fff0c9')); zw.add(ringk); s.add(zw); zw.position.set(-40, -2, -3);
    const ziel = new T.Group(); const sg = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? 1.7 : 3.8; i ? sg.lineTo(Math.cos(a) * q, Math.sin(a) * q) : sg.moveTo(Math.cos(a) * q, Math.sin(a) * q); } const stm = new T.Mesh(new T.ExtrudeGeometry(sg, { depth: 1, bevelSize: .3, bevelThickness: .3 }), new T.MeshPhongMaterial({ color: '#ffd23f', emissive: '#a86a00', shininess: 100 })); ziel.add(stm); ziel.position.set(X(100) + 3, 0, -4); s.add(ziel);
    const n = F.teams.length, st = Math.min(6, 17 / Math.max(1, n - 1)), top = n > 4 ? 5 : 3.5, maat = n > 4 ? .85 : 1.25, RK = F.teams.map((t, i) => { const g = new T.Group(), q = new T.Group(); if (raket) { const m = raket.clone(true); m.traverse(o => { if (o.isMesh && o.material.name === 'Lak') { o.material = o.material.clone(); o.material.color.set(t.color); } }); m.rotation.y = Math.PI / 2; q.add(m); } else q.add(new T.Mesh(new T.CylinderGeometry(.9, .9, 5, 12).rotateZ(Math.PI / 2), lam(t.color))); const v = new T.Mesh(new T.ConeGeometry(.75, 4, 10).rotateZ(Math.PI / 2), basic('#ffb03f')); v.position.x = -4.8; q.add(v); g.add(q); const l = naam(t.name, t.color, 7); l.position.y = 2.5; g.add(l); const y = n > 1 ? top - i * st : -1; q.scale.setScalar(maat); l.position.y = 2.5 * maat; g.position.set(X(t.pos), y, 2); s.add(g); return { g, q, v, x: X(t.pos), y, zuig: 0 }; });
    let gx = X(F.gat) - 7; speel = { scene: s, cam: c, tick(dt) {
      schijf.material.uniforms.t.value = time; gx += (X(F.gat) - 7 - gx) * Math.min(1, dt * 1.6); zw.position.x = gx; const gr = 1 + Math.sin(time * 2) * .03; zw.scale.setScalar(gr); ziel.rotation.y = Math.sin(time) * .5; ziel.position.y = 0 + Math.sin(time * 1.5) * .6; c.position.x = Math.sin(time * .2) * 1.5; c.lookAt(0, 3, 0);
      F.teams.forEach((t, i) => { const k = RK[i]; if (t.dood) { k.zuig += dt; const f = Math.min(1, k.zuig / 1.6); k.g.position.lerp(zw.position, f * .12 + .01); k.q.rotation.z += dt * 9; k.g.scale.setScalar(Math.max(.001, 1 - f)); if (f >= 1) k.g.visible = false; return; } k.x += (X(t.pos) - k.x) * Math.min(1, dt * 2.2); k.g.position.set(k.x + Math.sin(time * 3 + i) * .15, k.y + Math.sin(time * 2 + i * 2) * .3, 2); k.v.scale.setScalar(.75 + Math.random() * .4 + (X(t.pos) - k.x > .5 ? .9 : 0)); });
    } }; mode = 'spel';
  }

  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden) return; const real = (now - last) / 1000; if (real < .015) return; last = now; const dt = Math.min(real, .1); time += dt; if (real > .055 && ratio > .5 && ++slow > 60) { ratio *= .8; slow = 0; size(); }
    lm.uniforms.a.value.lerp(doel.a, Math.min(1, dt * 1.8)); lm.uniforms.b.value.lerp(doel.b, Math.min(1, dt * 1.8)); r.clear(); r.render(lucht, lcam); const as = innerWidth / innerHeight;
    warp = Math.max(0, warp - dt * .5); const w = Math.sin(Math.min(1, warp) * Math.PI), v = (3 + w * 420) * dt, len = .1 + w * 34, a = stars.a; for (let i = 0; i < stars.n; i++) { let z = a[i * 6 + 2] + v; if (z > 12) z -= 480; a[i * 6 + 2] = z; a[i * 6 + 5] = z - len; } stars.lijn.geometry.attributes.position.needsUpdate = true; stars.punt.geometry.attributes.position.needsUpdate = true; stars.lijn.visible = w > .02;
    if (mode === 'planeet') { if (planet) { planet.y += (-75 - planet.y) * Math.min(1, dt * (warp > .45 ? .15 : 2.4)); planet.g.position.y = planet.y; planet.g.rotation.z -= dt * .022; } if (oud) { oud.y -= dt * 160; oud.g.position.y = oud.y; if (oud.y < -260) { scene.remove(oud.g); oud.g.traverse(o => { o.geometry && o.geometry.dispose(); }); oud = null; } } cam.aspect = as; cam.updateProjectionMatrix(); r.render(scene, cam); }
    else if (speel) { speel.tick(dt); speel.cam.aspect = as; speel.cam.updateProjectionMatrix(); r.render(speel.scene, speel.cam); }
  }
  init();
  return { planeet, arena, gat, kern, ZK, golf(x, z) { speel && speel.golf && speel.golf(x, z); }, get ok() { return !!r; } };
})();
