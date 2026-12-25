// Pistekoorts: de tv is de baas. Zij bewaart alles, stelt de vragen en stuurt elke telefoon.
const KL = ['#ffcf5c', '#ff7a8a', '#4cc3ff', '#5fe0a0', '#ff9ad5', '#b79bff'], OPT = ['#ffcf5c', '#4cc3ff', '#ff7a8a', '#5fe0a0'];
const SPEED = window.BR_CONFIG.speed || 1, SAVE = 'pistekoorts-spel', main = $('#main');
const G = { code: '', P: {}, order: [], T: [], len: 'normaal', aantal: 0, phase: 'start', round: 0, sub: null, muted: false, view: null, on: {}, fin: null };
let paused = false, skip = null, net = null;

/* ---------- tijd ---------- */
function wait(ms, { can = false, until, tick } = {}) {
  return new Promise(res => { let el = 0, last = performance.now(); const end = () => { clearInterval(h); if (skip === end) skip = null; res(); };
    const h = setInterval(() => { const n = performance.now(); if (!paused) el += (n - last) * SPEED; last = n; tick && tick(clamp(1 - el / ms, 0, 1), (ms - el) / 1000); if (el >= ms || (until && until())) end(); }, 50);
    if (can) skip = end; });
}
const bar = () => { let last = 99; return (f, left) => { const k = $('.klok'); if (!k) return; k.firstChild.style.width = f * 100 + '%'; k.classList.toggle('nood', left < 5); const s = Math.ceil(left); if (s < last && s <= 5 && s > 0) Snd.tick(); last = s; }; };

/* ---------- presentator ---------- */
let voice = null; const pickVoice = () => { if (!window.speechSynthesis) return; const v = speechSynthesis.getVoices(); voice = v.find(x => /nl[-_]BE/i.test(x.lang)) || v.find(x => /^nl/i.test(x.lang)) || null; };
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
async function say(txt, { hold = 0, can = true, stil = false } = {}) {
  const b = $('#bot'), z = $('#zeg'); z.remove(); const n = document.createElement('div'); n.id = 'zeg'; n.textContent = stil ? '' : txt; b.classList.toggle('stil', stil); b.append(n); b.classList.remove('weg'); b.classList.add('praat');
  let done = false; const min = 700 + txt.length * 58;
  if (voice && !G.muted && SPEED === 1) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt.replace(/×/g, 'maal')); u.voice = voice; u.lang = voice.lang; u.rate = 1.05; u.pitch = 1.25; u.onend = u.onerror = () => done = true; Snd.duck && Snd.ctx && Snd.duck(true); speechSynthesis.speak(u); await wait(min * 2 + 3000, { can, until: () => done }); if (!done) speechSynthesis.cancel(); Snd.ctx && Snd.duck(false); }
  else await wait(min, { can });
  b.classList.remove('praat'); if (hold) await wait(hold, { can });
}
const hush = () => { $('#zeg').textContent = ''; $('#bot').classList.add('weg'); };


/* ---------- geluidjes, geen muziek ---------- */
Snd.bel = () => { [1568, 2093, 1760, 2349].forEach((f, i) => Snd.note(f, i * .07, .35, 'triangle', .22)); };
Snd.wind = () => { Snd.noise(0, 1.1, .55, 500); Snd.noise(.2, 1.2, .35, 1300); };
Snd.plof = () => { Snd.noise(0, .16, .55, 420); Snd.note(170, 0, .12, 'sine', .4, 60); };
Snd.kraak = () => { Snd.noise(0, .09, .8, 2600); Snd.noise(.08, .3, .6, 700); };
Snd.plons = () => { Snd.noise(0, .5, .6, 700); Snd.note(420, .05, .35, 'sine', .35, 90); };
Snd.rommel = () => { Snd.noise(0, 2, .9, 90); Snd.noise(.3, 1.6, .6, 180); };

/* ---------- gasten en teams ---------- */
const online = () => G.order.map(i => G.P[i]).filter(p => p.on);
const inTeam = t => G.order.map(i => G.P[i]).filter(p => p.team === t.id);
const teamOf = p => G.T.find(t => t.id === p.team);
const captain = () => online()[0];
const send = (p, m) => net.send(p.id, m);
function show(fn) { G.view = fn; for (const p of online()) push(p); }
function push(p) { if (G.phase === 'lobby') return send(p, lobbyMsg(p)); if (G.view) { const v = G.view(p); if (v) send(p, { t: 'view', cap: captain() === p, team: (teamOf(p) || {}).name, color: (teamOf(p) || {}).color, ...v }); } }
const waitView = (title, sub = 'Kijk naar de tv') => show(() => ({ v: 'wacht', title, sub, skip: true }));
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, n);
const smallest = () => [...G.T].sort((a, b) => inTeam(a).length - inTeam(b).length)[0];
const ready = () => online().length > 0;
const lobbyMsg = p => ({ t: 'lobby', cap: captain() === p, len: G.len, n: online().length });
const NAMEN = ['De Pistepiraten', 'Sneeuwballen', 'De Kerstkanjers', 'Rappe Rendieren', 'IJskoude Helden', 'De Lawines', 'Team Fondue', 'Pinguïnpower', 'De Skibrillen', 'Wilde Wanten', 'De Sleebende', 'Kerstkoekjes', 'De Yeti\'s', 'Team Botsmuts', 'Dolle Dennen', 'Poolvossen', 'De IJspegels', 'Pistekonijnen', 'Superslalom', 'De Sneeuwmannen', 'Chocomelkclub', 'Buckelbazen'];
const autoNaam = () => shuffle(NAMEN.filter(n => !G.T.some(t => t.name === n)))[0];
// pas als iedereen binnen is, verdeelt de tv de teams
function verdeel() { const L = shuffle(online()), n = clamp(G.aantal || clamp(Math.round(L.length / 3), 2, 4), 1, Math.min(6, L.length)); G.T = []; for (const p of Object.values(G.P)) p.team = null; for (let i = 0; i < n; i++) G.T.push({ id: 't' + i + rnd(1e6), name: autoNaam(), color: KL[i], sec: 0, hoog: 0 }); L.forEach((p, i) => p.team = G.T[i % n].id); return L; }
const changed = () => { if (G.phase === 'lobby') { drawLobby(); online().forEach(push); save(); } else desks(); };
function onMsg(id, m) {
  let p = G.P[id]; if (!m || typeof m !== 'object') return;
  if (m.t === 'hoi') {
    if (!p) { if (!m.name) return net.send(id, { t: 'ken-je-niet' }); if (G.order.length >= 24) { const weg = G.phase === 'lobby' && G.order.find(i => !G.P[i].on); if (!weg) return net.send(id, { t: 'vol' }); G.order.splice(G.order.indexOf(weg), 1); delete G.P[weg]; } p = G.P[id] = { id, team: null }; G.order.push(id); Snd.bel(); }
    if (m.name) { p.name = clean(m.name, 12) || 'Gast'; p.av = cleanAv(m.av); } const nw = !p.on; p.on = true; p.last = Date.now();
    if (G.phase !== 'lobby' && !teamOf(p) && G.T.length) { p.team = smallest().id; p.toe = true; save(); }
    send(p, { t: 'welkom' }); if (nw || G.phase === 'lobby') changed(); push(p); return;
  }
  if (!p) return net.send(id, { t: 'ken-je-niet' });
  p.last = Date.now(); if (!p.on) { p.on = true; changed(); push(p); }
  if (m.t === 'gooi') return throwAv(p); if (m.t === 'skip' && captain() === p && skip) return skip();
  if (G.phase === 'lobby') { if (captain() !== p) return; if (m.t === 'len') { G.len = m.len === 'kort' ? 'kort' : 'normaal'; Snd.pop(); return changed(); } if (m.t === 'start' && G.on.start) return G.on.start(); return; }
  if (G.on[m.t]) G.on[m.t](p, m);
}
setInterval(() => { for (const p of Object.values(G.P)) { if (!p.on) continue; send(p, { t: 'p' }); if (Date.now() - p.last > 9000) { p.on = false; changed(); } } }, 2000);

/* ---------- beeld ---------- */
function screen(html) { main.innerHTML = `<div class="panel">${html}</div>`; }
function desks() {
  const lead = Math.max(...G.T.map(t => t.sec)); $('#desks').style.setProperty('--n', G.T.length);
  $('#desks').innerHTML = G.phase !== 'spel' ? '' : G.T.map((t, i) => `<div class="ploeg ${t.sec === lead && lead > 0 && G.T.length > 1 ? 'lead' : ''}" id="${t.id}" style="--c:${t.color};--i:${i}"><div class="top"><div class="crew">${inTeam(t).map(p => avatar(p.av, p.on ? '' : 'off')).join('')}</div></div><div class="plaat"><b class="sec">${Math.round(t.sec)}</b><span class="tn">${esc(t.name)}</span></div></div>`).join('');
}
function add(t, n) { n = Math.round(n); if (!n) return; const a = t.sec; t.sec = Math.max(0, t.sec + n); const d = document.getElementById(t.id); if (!d) return; const s = d.querySelector('.sec'), t0 = performance.now(), b = t.sec, f = now => { const k = clamp((now - t0) / 700, 0, 1); s.textContent = Math.round(a + (b - a) * k); if (k < 1 && s.isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f); const e = document.createElement('div'); e.className = 'plus' + (n < 0 ? ' min' : ''); e.textContent = (n > 0 ? '+' : '−') + Math.abs(n); d.append(e); setTimeout(() => e.remove(), 1800); const L = Math.max(...G.T.map(x => x.sec)); G.T.forEach(x => { const q = document.getElementById(x.id); q && q.classList.toggle('lead', x.sec === L && G.T.length > 1); }); }
const mark = t => { const d = document.getElementById(t.id); d && d.classList.add('klaar'); };
const unmark = () => document.querySelectorAll('.klaar').forEach(d => d.classList.remove('klaar'));
function throwAv(p) { if (Date.now() - (p.thr || 0) < 500 || document.body.classList.contains('vol')) return; p.thr = Date.now(); const d = document.createElement('div'); d.className = 'gooi'; d.style.left = 10 + rnd(80) + '%'; d.style.setProperty('--x', rnd(40) - 20 + 'vw'); d.style.setProperty('--r', rnd(900) - 450 + 'deg'); d.innerHTML = avatar(p.av); document.body.append(d); Snd.boing(); setTimeout(() => d.remove(), 2700); }
let bits = []; function confetti(n = 160) { const c = $('#conf'), g = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight; for (let i = 0; i < n; i++) bits.push({ x: Math.random() * c.width, y: -Math.random() * c.height * .6, v: 2 + Math.random() * 4, w: 8 + Math.random() * 12, a: Math.random() * 6, c: [...KL, '#fff', '#ff5a4e'][rnd(8)] }); if (bits.length > n) return; const f = () => { g.clearRect(0, 0, c.width, c.height); bits = bits.filter(b => b.y < c.height + 20); for (const b of bits) { b.y += b.v; b.a += .08; b.x += Math.sin(b.a); g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; g.fillRect(-b.w / 2, -b.w / 3 * Math.cos(b.a), b.w, b.w * .66 * Math.cos(b.a)); g.restore(); } if (bits.length) requestAnimationFrame(f); }; f(); }
function draw(kind, n) { const all = VRAGEN[kind], key = 'pk-gezien-' + kind; let seen = []; try { seen = JSON.parse(localStorage.getItem(key)) || []; } catch {} let free = all.map((_, i) => i).filter(i => !seen.includes(i)); if (free.length < n) { const extra = shuffle(all.map((_, i) => i).filter(i => !free.includes(i))); seen = []; free = [...shuffle(free), ...extra].slice(0, n); } else free = shuffle(free).slice(0, n); try { localStorage.setItem(key, JSON.stringify([...seen, ...free])); } catch {} return free.map(i => all[i]); }
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify({ tijd: Date.now(), code: G.code, P: G.P, order: G.order, T: G.T, len: G.len, aantal: G.aantal, round: G.round, sub: G.sub, phase: G.phase, fin: G.fin, muted: G.muted })); } catch {} };

/* ---------- inchecken ---------- */
const joinUrl = () => new URL('../speel/', location.href).href.split(/[?#]/)[0];
function qr(txt) { const q = window.qrcode(0, 'M'); q.addData(txt); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
function drawLobby() {
  const L = online(), n = L.length;
  if (!$('.lob')) { screen(`<div class="lob"><div class="card join">${qr(joinUrl() + '?code=' + G.code)}<p>Scan, of surf naar</p><p class="url">${esc(joinUrl().replace(/^https?:\/\//, ''))}</p><div class="code">${G.code}</div></div><div class="balie"><p class="hint" role="status"></p><div class="inst"><span>Teams</span><div data-k="aantal">${[0, 2, 3, 4, 5, 6].map(i => `<button data-v="${i}">${i || 'Auto'}</button>`).join('')}</div><span>Duur</span><div data-k="len"><button data-v="kort">Kort</button><button data-v="normaal">Lang</button></div></div><button class="big" id="stv">Verdeel de teams!</button></div></div>`);
    $('.inst').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const k = b.parentNode.dataset.k; G[k] = k === 'len' ? b.dataset.v : +b.dataset.v; Snd.pop(); changed(); }; $('#stv').onclick = () => ready() && G.on.start && G.on.start(); }
  document.querySelectorAll('.inst [data-v]').forEach(b => b.classList.toggle('aan', b.dataset.v === String(G[b.parentNode.dataset.k]))); $('#stv').disabled = !n; $('.hint').innerHTML = !n ? 'Pak je iPhone of iPad en stap in de lift!' : `<b>${n}</b> ${n === 1 ? 'speler zit' : 'spelers zitten'} in de lift. ${Berg.ok ? 'Is iedereen er?' : esc(L.map(p => p.name).join(', '))}`; Berg.gasten(L);
}
async function lobby() {
  G.phase = 'lobby'; G.T = []; G.sub = null; G.fin = null; G.round = 0; for (const p of Object.values(G.P)) p.team = null; document.body.className = 'r0 buiten'; Berg.toon(0); hush(); desks(); drawLobby(); online().forEach(push); $('#kode').hidden = $('#bpauze').hidden = true; save();
  await new Promise(r => G.on.start = r); G.on = {};
}
// de tv trekt de teams: namen draaien, en gast na gast vliegt naar zijn kamer
async function sleutels() {
  G.phase = 'trek'; const L = verdeel(), klaar = new Set(); G.round = 0; save(); G.phase = 'trek'; Snd.bel(); Berg.toon(2); document.body.className = 'r2';
  show(p => p.toe || klaar.has(p.id) ? { v: 'sleutel', name: (teamOf(p) || {}).name, met: inTeam(teamOf(p) || {}).map(q => ({ name: q.name, av: q.av })) } : { v: 'wacht', title: 'Even spannend…', sub: 'De tv verdeelt de teams' });
  screen(`<h1 class="kop">Wie zit in welk team?</h1><div class="pool">${L.map((p, i) => `<div class="gast" id="g-${p.id}" style="--i:${i}">${avatar(p.av)}<span>${esc(p.name)}</span></div>`).join('')}</div><div class="kamers" style="--n:${G.T.length}">${G.T.map((t, i) => `<div class="doosje" id="d-${t.id}" style="--c:${t.color};--i:${i}"><b class="dek"></b><h2>?</h2><div class="in"></div></div>`).join('')}</div>`); await wait(900);
  for (const t of G.T) { const h = $(`#d-${t.id} h2`); for (let i = 0; i < 9; i++) { h.textContent = NAMEN[rnd(NAMEN.length)]; Snd.tick(); await wait(55 + i * 12); } h.textContent = t.name; h.parentNode.classList.add('vast'); Snd.bel(); await wait(350); }
  const pauze = clamp(6500 / L.length, 260, 900);
  for (const p of L) {
    const g = document.getElementById('g-' + p.id), d = $(`#d-${p.team} .in`); if (!g || !d) continue; g.classList.add('kies'); Snd.tock(); await wait(pauze * .45); const a = g.getBoundingClientRect(); g.classList.remove('kies'); d.append(g); const b = g.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top, s = a.width / b.width;
    g.animate([{ transform: `translate(${dx}px,${dy}px) scale(${s})` }, { transform: `translate(${dx * .5}px,${dy * .5 - innerHeight * .16}px) scale(${s * 1.35}) rotate(${dx > 0 ? -200 : 200}deg)`, offset: .5 }, { transform: 'scale(1.25,.7)', offset: .92 }, { transform: 'none' }], { duration: 620 / SPEED, easing: 'cubic-bezier(.4,0,.5,1)' }); Snd.whoosh(); await wait(pauze * .55 + 60); setTimeout(() => { Snd.bel(); d.parentNode.classList.remove('bons'); void d.offsetWidth; d.parentNode.classList.add('bons'); }, 480 / SPEED); klaar.add(p.id); push(p); }
  L.forEach(p => klaar.add(p.id)); await wait(700); online().forEach(push); $('.kop').textContent = 'Zoek je team en ga samen zitten!'; Snd.fanfare(); confetti(180); await say('Zoek je teamgenoten en ga samen zitten. Ik wacht even!', { stil: true }); await wait(4500, { can: true }); hush(); for (const p of Object.values(G.P)) p.toe = false; G.phase = 'spel';
}

/* ---------- sneeuwstorm, uitleg, tussenstand ---------- */
const PLEK = ['Het dorp', 'De rode piste', 'De berghut', 'Bij het haardvuur', 'Het sneeuwfort', 'Het bergmeer', 'De zwarte piste', 'De top'], HOOG = [1200, 1450, 1700, 1950, 2200, 2450, 2750, 3000];
const fortData = () => G.T.map(t => ({ id: t.id, name: t.name, color: t.color, leden: inTeam(t).map(p => ({ av: p.av, name: p.name })) }));
const spelers = () => online().filter(teamOf).map(p => ({ id: p.id, av: p.av, name: p.name, color: teamOf(p).color }));
const decor = nr => { document.body.className = 'r' + nr + ([1, 4, 5, 6].includes(nr) ? ' slank' : '') + (nr === 7 ? ' vol' : ''); Berg.toon(nr, nr === 7 ? boomData() : nr === 4 ? fortData() : null, nr === 7 || nr === 4 ? null : spelers()); desks(); };
async function lift(nr, titel) {
  const L = $('#storm'), W = $('#cabine'), m = $('#meters'), van = HOOG[nr - 1], tot = HOOG[nr]; hush(); waitView(titel, 'Lees de uitleg op de tv'); const zet = f => { W.style.left = (nr - 1 + f) / 7 * 100 + '%'; W.style.top = 100 - (nr - 1 + f) / 7 * 100 + '%'; m.textContent = Math.round(van + (tot - van) * f) + ' m'; }; zet(0); $('#plek').textContent = PLEK[nr - 1]; L.className = 'dicht'; Snd.wind(); await wait(800); main.innerHTML = ''; decor(nr); await wait(1100, { tick: f => zet(1 - f) }); zet(1); $('#plek').textContent = PLEK[nr]; Snd.bel(); await wait(550); L.className = 'weg'; Snd.wind(); await wait(350);
}
async function intro(nr, titel, uitleg) {
  await lift(nr, titel); screen(`<div class="ri"><span class="nr">${nr === 7 ? 'De finale' : 'Ronde ' + nr + ' van 7'}</span><h1>${titel}</h1><p>${uitleg}</p><b class="tel5">5</b></div>`); await wait(350); $('#bot').classList.add('stil', 'praat'); $('#bot').classList.remove('weg'); lees(uitleg); const n = $('.tel5'); let al = 5;
  await wait(5000, { can: true, tick: f => { const k = Math.max(1, Math.ceil(5 * f)); if (k !== al) { al = k; n.textContent = k; n.classList.remove('klop'); void n.offsetWidth; n.classList.add('klop'); Snd.tick(); } } }); if (window.speechSynthesis) speechSynthesis.cancel(); $('#bot').classList.remove('praat'); hush();
}
// een ronde onthoudt bij welke vraag we zijn, zodat herladen niets kwijtspeelt
async function ronde(maak, start) { if (!G.sub || G.sub.r !== G.round) { G.sub = { r: G.round, nr: 0, Q: maak() }; save(); } if (!G.sub.nr) await start(); else if (Berg.nr !== G.round + 1 || document.body.className.indexOf('r' + (G.round + 1))) decor(G.round + 1); return G.sub; }
const gedaan = S => { S.nr++; save(); };
async function between() { hush(); const L = [...G.T].sort((a, b) => b.sec - a.sec); if (L.length < 2) return; waitView('Tussenstand', `Op kop: ${L[0].name}`); const mx = Math.max(1, L[0].sec); screen(`<div class="stand"><h1 class="kop">Tussenstand</h1>${L.map((t, i) => `<div class="rij" style="--c:${t.color};--w:${34 + 66 * Math.max(0, t.sec) / mx}%;--i:${i}"><b>${i + 1}</b><i>${esc(t.name)}</i><em>${Math.round(t.sec)}</em></div>`).join('')}</div>`); await say(L[0].sec === L[1].sec ? `Superspannend! ${L[0].name} en ${L[1].name} staan gelijk!` : `Op kop: ${L[0].name}, met ${Math.round(L[0].sec)} kerstballen!`, { hold: 1500, stil: true }); hush(); }
const lees = txt => { if (voice && !G.muted && SPEED === 1) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt.replace(/___/g, 'piep')); u.voice = voice; u.lang = voice.lang; u.rate = 1.08; u.pitch = 1.25; speechSynthesis.speak(u); } };
const KLOK = '<div class="klok"><i></i></div>', later = (ms, o) => wait(ms, { can: true, ...o });
async function vraagAllen({ type, time, view, check, wie = () => true, tel = wie, tick }) {
  const key = 'k' + Date.now() + rnd(99), A = {}, at = {}; let left = time; const zie = p => ({ ...(wie(p) ? view(p) : { v: 'wacht', title: 'Even kijken', sub: 'Kijk naar de tv' }), key, left, time, klaar: A[p.id] !== undefined }); show(zie);
  G.on[type] = (p, m) => { if (m.key !== key || A[p.id] !== undefined || !wie(p)) return; const a = check(p, m); if (a === undefined) return; A[p.id] = a; at[p.id] = time - left; Snd.pop(); const t = teamOf(p); if (t && inTeam(t).filter(x => x.on && wie(x)).every(x => A[x.id] !== undefined)) mark(t); };
  const b = bar(); await wait(time * 1000, { tick: (f, l) => { left = l; b(f, l); tick && tick(f, l); }, until: () => { const L = online().filter(tel); return L.length && L.every(p => A[p.id] !== undefined); } }); delete G.on[type]; unmark(); return { A, at };
}
// punten per speler -> gemiddelde per team
function geef(pts) { const g = {}; for (const t of G.T) { const L = inTeam(t).filter(p => p.on || pts[p.id]); g[t.id] = L.length ? Math.round(L.reduce((s, p) => s + (pts[p.id] || 0), 0) / L.length) : 0; add(t, g[t.id]); } return g; }
const uitslag = (goed, g, sub) => show(p => ({ v: 'uitslag', ok: !!goed(p), title: goed(p) ? 'Juist!' : 'Helaas!', sub: goed(p) ? `Je team krijgt ${g[p.team] || 0} kerstballen` : sub }));
const kort = () => G.len === 'kort', vlug = (at, tijd, hi, lo) => Math.round(hi - (hi - lo) * clamp(at / tijd, 0, 1));
const kaarten = (o, extra = '') => `<div class="opts ${extra}">${o.map((x, i) => `<div class="opt" style="--k:${OPT[i]};--i:${i}"><b>${'ABCD'[i]}</b>${esc(x)}<span class="wie"></span></div>`).join('')}</div>`;
function onthul(goed, keuze, badge) { const o = $('.opts'); o.classList.add('open'); [...o.children].forEach((d, i) => { d.classList.toggle('ja', i === goed); $$(d, '.wie').innerHTML = online().filter(p => keuze(p) === i).map(p => avatar(p.av, badge && badge(p) ? 'durfde' : '')).join(''); }); const k = $('.klok'); if (k) k.style.visibility = 'hidden'; }
const $$ = (d, s) => d.querySelector(s), nrs = (S, w) => `<span class="dub">${w} ${S.nr + 1} van ${S.Q.length}</span>`;

/* ---------- 1. slalom ---------- */
async function rSlalom() {
  const S = await ronde(() => draw('slalom', kort() ? 7 : 10).map(q => { const l = rnd(2); return { q: q[0], o: l ? [q[2], q[1]] : [q[1], q[2]], a: l }; }), () => intro(1, 'Slalom', 'Links of rechts? Kies de poort met het juiste antwoord. Kies je fout, dan rol je als sneeuwbal van de berg!'));
  while (S.nr < S.Q.length) {
    const { q, o, a } = S.Q[S.nr], tijd = 11; Berg.gasten(spelers()); Snd.wind(); screen(`${nrs(S, 'Poort')}<h2 class="q">${esc(q)}</h2>${KLOK}<div class="wissel">${o.map((x, i) => `<div class="opt" style="--k:${['#4cc3ff', '#ff7a8a'][i]};--i:${i}">${i ? '' : PIJL(0)}<span>${esc(x)}</span>${i ? PIJL(1) : ''}</div>`).join('')}</div>`); lees(q);
    const { A, at } = await vraagAllen({ type: 'ans', time: tijd, view: () => ({ v: 'twee', q, opts: o }), check: (p, m) => m.i === 0 || m.i === 1 ? m.i : undefined }); $('.klok').style.visibility = 'hidden'; show(() => ({ v: 'wacht', title: 'Daar komt de poort…', sub: 'Kijk naar de tv!' })); Berg.kies(A); Snd.wind(); await wait(1750); Berg.open(a); const D = document.querySelectorAll('.wissel .opt'); D[a].classList.add('ja'); D[1 - a].classList.add('nee'); const pts = {}; for (const p of online()) if (A[p.id] === a) pts[p.id] = vlug(at[p.id], tijd, 12, 6); if (online().some(p => A[p.id] !== a)) Snd.plof(); Object.keys(pts).length ? Snd.good() : Snd.bad(); const g = geef(pts); gedaan(S); uitslag(p => pts[p.id], g, `Het was: ${o[a]}`); await later(2700);
  }
}
const PIJL = r => `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${r ? 'M8 20H30M20 8L32 20L20 32' : 'M32 20H10M20 8L8 20L20 32'}" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/* ---------- 2. ingevroren: iedereen krabt mee ---------- */
const laad = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
const vorst = (W, H) => { const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'), q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, '#eaf7ff'); q.addColorStop(.5, '#bfe3f7'); q.addColorStop(1, '#f4fbff'); g.fillStyle = q; g.fillRect(0, 0, W, H); const tak = (x, y, l, a, n) => { if (!n) return; const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; g.lineWidth = n * .9; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); for (const s of [-1, 1]) for (const f of [.4, .72]) tak(x + (X - x) * f, y + (Y - y) * f, l * .42, a + s * 1.05, n - 1); }; for (let i = 0; i < 46; i++) { const x = Math.random() * W, y = Math.random() * H, l = 34 + Math.random() * 60, a = Math.random(); g.strokeStyle = i % 3 ? '#ffffffcc' : '#8cc6e8aa'; for (let k = 0; k < 6; k++) tak(x, y, l, a + k * Math.PI / 3, 3); } return c; };
async function rRaam() {
  const S = await ronde(() => { VRAGEN.foto = window.WINTER; return draw('foto', kort() ? 4 : 6).map(f => ({ f: f[0], a: f[1], o: shuffle([f[1], ...f.slice(2, 5)]) })); }, () => intro(2, 'Ingevroren', 'Achter het bevroren raam zit een foto. Krab met je vinger over je scherm en zoek samen uit wat het is!'));
  while (S.nr < S.Q.length) {
    const { f, a, o } = S.Q[S.nr], goed = o.indexOf(a), tijd = 24, img = await laad('../media/' + f); if (!img) { gedaan(S); continue; } screen(`${nrs(S, 'Raam')}<div class="raam"><canvas width="960" height="540"></canvas><i></i></div><p class="ant"></p>${KLOK}`); const g = $('.raam canvas').getContext('2d'), W = 960, H = 540, V = vorst(W, H), M = Object.assign(document.createElement('canvas'), { width: W, height: H }), m = M.getContext('2d'); m.drawImage(V, 0, 0); const sch = Math.max(W / img.width, H / img.height), foto = () => g.drawImage(img, (W - img.width * sch) / 2, (H - img.height * sch) / 2, img.width * sch, img.height * sch); const straal = clamp(62 / Math.sqrt(Math.max(1, online().length / 2)), 24, 62), punt = {};
    const teken = (over = 1) => { foto(); g.globalAlpha = over; g.drawImage(M, 0, 0); g.globalAlpha = 1; for (const [id, q] of Object.entries(punt)) { if (Date.now() - q.t > 350) continue; const p = G.P[id]; g.beginPath(); g.arc(q.x, q.y, 13, 0, 7); g.fillStyle = (p && teamOf(p) || {}).color || '#fff'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#10204a'; g.stroke(); } }; teken(); let krab = 0;
    G.on.veeg = (p, q) => { if (!Array.isArray(q.p) || q.p.length > 40) return; m.globalCompositeOperation = 'destination-out'; m.lineCap = 'round'; m.lineWidth = straal * 2; m.beginPath(); for (let i = 0; i + 1 < q.p.length; i += 2) { const x = clamp(+q.p[i] || 0, 0, 1) * W, y = clamp(+q.p[i + 1] || 0, 0, 1) * H; if (!i) m.moveTo(x, y); m.lineTo(x + .1, y); punt[p.id] = { x, y, t: Date.now() }; } m.stroke(); m.globalCompositeOperation = 'source-over'; if (Date.now() - krab > 140) { krab = Date.now(); Snd.noise(0, .1, .18, 3800); } };
    const { A, at } = await vraagAllen({ type: 'ans', time: tijd, view: () => ({ v: 'raam', q: 'Krab het ijs weg! Wat zie je?', opts: o }), check: (p, q) => q.i >= 0 && q.i < 4 ? +q.i : undefined, tick: k => { m.globalAlpha = .035 * SPEED * k; m.drawImage(V, 0, 0); m.globalAlpha = 1; teken(clamp(k / .45, .1, 1)); } }); delete G.on.veeg; foto(); $('.klok').style.visibility = 'hidden'; $('.raam').classList.add('vrij'); $('.ant').textContent = a; Snd.kraak(); const pts = {}; for (const p of online()) if (A[p.id] === goed) pts[p.id] = vlug(at[p.id], tijd, 20, 6); const w = geef(pts); gedaan(S); Object.keys(pts).length ? Snd.good() : Snd.bad(); uitslag(p => pts[p.id], w, `Het was: ${a}`); await later(3700);
  }
}

/* ---------- 3. wat zit erin? ---------- */
async function rCadeau() {
  const S = await ronde(() => draw('cadeau', kort() ? 4 : 6).map((c, i) => ({ a: c[0], h: c.slice(1, 5), o: shuffle([c[0], ...c.slice(5)]), k: i % 4 })), () => intro(3, 'Wat zit erin?', 'Er komen vier hints, van moeilijk naar makkelijk. Je mag maar één keer kiezen. Durf jij het al na de eerste hint?'));
  while (S.nr < S.Q.length) {
    const { a, h, o, k } = S.Q[S.nr], goed = o.indexOf(a), tijd = 28; screen(`${nrs(S, 'Cadeau')}<div class="uitpak"><div class="gift g${k}"><div class="deksel"><i></i><i></i></div><div class="doos"></div><b class="inh"></b></div><ol class="hints">${h.map(() => '<li>?</li>').join('')}</ol></div>${KLOK}`); const li = document.querySelectorAll('.hints li'); let n = 0; const hint = () => { li[n].textContent = h[n]; li[n].classList.add('open'); lees(h[n]); n++; Snd.bel(); const g = $('.gift'); g.classList.remove('schudt'); void g.offsetWidth; g.classList.add('schudt'); }; hint();
    const { A, at } = await vraagAllen({ type: 'ans', time: tijd, view: () => ({ v: 'mc', q: 'Wat zit er in het cadeau?', opts: o }), check: (p, m) => m.i >= 0 && m.i < 6 ? +m.i : undefined, tick: f => { if (n < 4 && (1 - f) * tijd >= n * 6.5) hint(); } }); $('.klok').style.visibility = 'hidden'; $('.inh').textContent = a; $('.gift').className += ' los'; Snd.fanfare(); confetti(70); li.forEach((l, i) => { l.textContent = h[i]; l.classList.add('open'); }); const pts = {}; for (const p of online()) if (A[p.id] === goed) pts[p.id] = [20, 15, 10, 6][clamp(Math.floor(at[p.id] / 6.5), 0, 3)]; const g = geef(pts); gedaan(S); uitslag(p => pts[p.id], g, `Het was: ${a}`); await later(4000);
  }
}

/* ---------- 4. sneeuwballengevecht ---------- */
async function rFort() {
  const S = await ronde(() => draw('schat', kort() ? 4 : 6), () => intro(4, 'Sneeuwballengevecht', 'Schat het juiste getal. Wie er het dichtst bij zit, mag sneeuwballen gooien naar een ander team!'));
  while (S.nr < S.Q.length) {
    const [q, a, lo, hi, st, een, w] = S.Q[S.nr], tijd = 22, pc = v => (v - lo) / (hi - lo) * 100, tx = v => `${een ? v.toLocaleString('nl-BE') : v}${een ? ' ' + een : ''}`; screen(`<div class="arv">${nrs(S, 'Schatting')}<h2 class="q">${esc(q)}</h2>${KLOK}<div class="lat" hidden><i></i></div><p class="weet"></p></div>`); lees(q);
    const { A } = await vraagAllen({ type: 'ans', time: tijd, view: () => ({ v: 'schat', q, lo, hi, st, een }), check: (p, m) => Number.isFinite(+m.i) ? clamp(Math.round(+m.i), lo, hi) : undefined }); $('.klok').hidden = true; const lat = $('.lat'); lat.hidden = false; const L = online().filter(p => A[p.id] !== undefined).sort((x, y) => Math.abs(A[x.id] - a) - Math.abs(A[y.id] - a)); [...L].sort((x, y) => A[x.id] - A[y.id]).forEach((p, i) => { const d = document.createElement('div'); d.className = 'gok'; d.style.cssText = `left:${pc(A[p.id])}%;--i:${i};--r:${i % 2};--c:${(teamOf(p) || {}).color}`; d.innerHTML = avatar(p.av) + `<span>${A[p.id]}</span>`; lat.append(d); }); show(() => ({ v: 'wacht', title: 'Wie zit het dichtst?', sub: 'Kijk naar de tv!' })); await wait(1900);
    const ju = document.createElement('div'); ju.className = 'juist'; ju.style.left = pc(a) + '%'; ju.innerHTML = `<b>${esc(tx(a))}</b>`; lat.append(ju); Snd.bel(); $('.weet').textContent = w; const pts = {}, PT = [20, 15, 12, 9, 7, 5, 4, 3]; let r = 0; L.forEach((p, i) => { if (i && Math.abs(A[p.id] - a) !== Math.abs(A[L[i - 1].id] - a)) r = i; pts[p.id] = PT[Math.min(r, 7)]; }); const g = geef(pts), top = L.filter(p => pts[p.id] === 20), held = top[rnd(top.length)]; gedaan(S);
    show(p => ({ v: 'uitslag', ok: top.includes(p), title: top.includes(p) ? 'Het dichtst!' : A[p.id] === undefined ? 'Te laat!' : `Je zei ${tx(A[p.id])}`, sub: `Het was ${tx(a)}. Je team krijgt ${g[p.team] || 0} kerstballen` })); L.length ? Snd.good() : Snd.bad(); await later(3200); const van = held && teamOf(held), doel = van ? G.T.filter(t => t !== van && inTeam(t).some(p => p.on)) : [];
    if (doel.length) { let kies = null; lat.hidden = true; $('.weet').textContent = ''; $('.arv .q').innerHTML = `${esc(held.name)} mag gooien!`; const key = 'g' + Date.now(); show(p => p === held ? { v: 'mik', key, doelen: doel.map(t => ({ id: t.id, name: t.name, color: t.color })) } : { v: 'wacht', title: `${held.name} mikt…`, sub: p.team === van.id ? 'Roep naar wie!' : 'Duiken!' }); if (doel.length > 1) { G.on.mik = (p, m) => { if (p === held) kies = doel.find(t => t.id === m.i) || kies; }; await wait(9000, { until: () => kies || !held.on }); delete G.on.mik; } const t = kies || doel[rnd(doel.length)]; waitView('Sneeuwballen!', `${van.name} gooit naar ${t.name}`); $('.arv .q').textContent = `${van.name} gooit naar ${t.name}!`; Snd.whoosh(); Berg.gooi(van.id, t.id, 16); await wait(1700); add(t, -6); save(); await later(1700); }
  }
}

/* ---------- 5. dun ijs ---------- */
async function rIjs() {
  const S = await ronde(() => draw('ijs', kort() ? 5 : 7).map(x => ({ o: shuffle(x.slice(0, 4)), a: x[0], w: x[4] })), () => intro(5, 'Dun ijs', 'Welke hoort er niet bij? Spring op die ijsschots. Alle andere schotsen zakken in het water!'));
  while (S.nr < S.Q.length) {
    const { o, a, w } = S.Q[S.nr], goed = o.indexOf(a), tijd = 18; Berg.gasten(spelers()); screen(`<div class="arv">${nrs(S, 'Schots')}<h2 class="q">Welke hoort er niet bij?</h2>${KLOK}<p class="weet"></p></div><div class="vier">${o.map((x, i) => `<div class="opt" style="--k:${OPT[i]};--i:${i}">${esc(x)}</div>`).join('')}</div>`); lees('Welke hoort er niet bij? ' + o.join(', '));
    const { A, at } = await vraagAllen({ type: 'ans', time: tijd, view: () => ({ v: 'mc', q: 'Welke hoort er niet bij?', opts: o }), check: (p, m) => m.i >= 0 && m.i < 4 ? +m.i : undefined }); $('.klok').style.visibility = 'hidden'; show(() => ({ v: 'wacht', title: 'Houdt het ijs?', sub: 'Kijk naar de tv!' })); Berg.kies(A); Snd.boing(); await wait(1700); const D = document.querySelectorAll('.vier .opt'); for (const i of shuffle([0, 1, 2, 3].filter(i => i !== goed))) { Berg.zink(i); D[i].classList.add('nee'); Snd.kraak(); setTimeout(Snd.plons, 300); online().filter(p => A[p.id] === i).forEach(p => send(p, { t: 'plons' })); await wait(750); } Berg.goed(goed); D[goed].classList.add('ja'); $('.weet').textContent = w; const pts = {}; for (const p of online()) if (A[p.id] === goed) pts[p.id] = vlug(at[p.id], tijd, 15, 8); Object.keys(pts).length ? Snd.good() : Snd.bad(); const g = geef(pts); gedaan(S); uitslag(p => pts[p.id], g, `Het was: ${a}`); await later(3800);
  }
}

/* ---------- 6. lawine ---------- */
async function rLawine() {
  const S = await ronde(() => draw('lawine', kort() ? 6 : 8).map(q => ({ q: q[0], o: shuffle(q.slice(1, 5)), a: q[1], w: q[5] })), () => intro(6, 'Lawine', 'Antwoord juist, of de lawine pakt je! Dan is je scherm bevroren en moet je eerst het ijs stuk tikken.')); S.ijs = S.ijs || {};
  while (S.nr < S.Q.length) {
    const { q, o, a, w } = S.Q[S.nr], goed = o.indexOf(a), tijd = 18; Berg.gasten(spelers()); Berg.dreig(0); let rom = 0; screen(`<div class="arv">${nrs(S, 'Bocht')}<h2 class="q">${esc(q)}</h2>${KLOK}${kaarten(o, 'smal')}<p class="weet"></p></div>`); lees(q);
    const { A, at } = await vraagAllen({ type: 'ans', time: tijd, view: p => ({ v: 'mc', q, opts: o, ijs: !!S.ijs[p.id] }), check: (p, m) => m.i >= 0 && m.i < 4 ? +m.i : undefined, tick: f => { Berg.dreig(1 - f); if (1 - f > rom) { rom += .3; Snd.rommel(); } } }); onthul(goed, p => A[p.id]); $('.weet').textContent = w; const mis = online().filter(p => teamOf(p) && A[p.id] !== goed); Berg.bedolven(mis.map(p => p.id)); Snd.rommel(); const pts = {}; for (const p of online()) if (A[p.id] === goed) pts[p.id] = vlug(at[p.id], tijd, 15, 8); S.ijs = {}; mis.forEach(p => S.ijs[p.id] = 1); Object.keys(pts).length ? Snd.good() : Snd.bad(); const g = geef(pts); gedaan(S); show(p => ({ v: 'uitslag', ok: !!pts[p.id], title: pts[p.id] ? 'Ontsnapt!' : 'Bedolven!', sub: pts[p.id] ? `Je team krijgt ${g[p.team] || 0} kerstballen` : `Het was: ${a}` })); await later(4000);
  }
}

/* ---------- 7. de kerstboom ---------- */
const DOEL = 30, boomData = () => G.T.map(t => Object.assign(t, { avs: inTeam(t).map(p => p.av) }));
async function rBoom() {
  const S = await ronde(() => { const mx = Math.max(1, ...G.T.map(t => t.sec)); G.T.forEach(t => t.hoog = Math.max(0, Math.round(6 * t.sec / mx))); return shuffle(VRAGEN.boom).slice(0, 10); }, () => intro(7, 'De kerstboom', 'Tik alles aan wat juist is. Elk goed antwoord hangt een bal in jullie boom, een fout haalt er één weg. Eerst dertig ballen wint!'));
  const tel = () => { const e = $('.tellers'); if (e) e.innerHTML = G.T.map(t => `<div style="--c:${t.color}"><span>${esc(t.name)}</span><b>${t.hoog}</b> van ${DOEL}</div>`).join(''); };
  while (S.nr < S.Q.length && !G.T.some(t => t.hoog >= DOEL)) {
    const [q, g, b] = S.Q[S.nr], key = 'k' + Date.now(), tijd = 15, GO = shuffle(g.split(',')), FO = shuffle(b.split(',')), n = clamp(Math.max(...G.T.map(t => inTeam(t).filter(p => p.on).length)) * 2, 4, 7), set = [...GO.slice(0, n).map(x => [x, 1]), ...FO.slice(0, n).map(x => [x, 0])], deel = {}, rest = {}, af = {}; let left = tijd, eerste = true; for (const t of G.T) { const L = shuffle(inTeam(t).filter(p => p.on)); if (!L.length) continue; rest[t.id] = Math.min(n, GO.length); L.forEach(p => deel[p.id] = []); shuffle(set).forEach((x, i) => deel[L[i % L.length].id].push({ x: x[0], ok: x[1], s: 0 })); }
    screen(`<div class="arv">${nrs(S, 'Vraag')}<h2 class="q">${esc(q)}!</h2>${KLOK}<p class="weet"></p></div><div class="tellers" style="--n:${G.T.length}"></div>`); tel(); lees(q); show(p => deel[p.id] ? { v: 'tegels', key, q: q + '!', opts: deel[p.id].map(d => d.x), st: deel[p.id].map(d => d.s), left, time: tijd } : { v: 'wacht', title: 'Help je team!', sub: 'Jij doet mee met de volgende vraag' });
    G.on.tegel = (p, m) => { const t = teamOf(p), d = deel[p.id] && deel[p.id][m.i]; if (m.key !== key || !t || !d || d.s || t.hoog >= DOEL) return; d.s = d.ok ? 1 : -1; send(p, { t: 'tegel', i: +m.i, ok: !!d.ok }); if (d.ok) { t.hoog = Math.min(DOEL, t.hoog + 1); Berg.bij(t.id); Snd.pop(); if (!--rest[t.id]) { af[t.id] = 1; if (eerste) { eerste = false; t.hoog = Math.min(DOEL, t.hoog + 1); $('.weet').textContent = `${t.name} is als eerste klaar: één bal extra!`; Snd.good(); } } } else { t.hoog = Math.max(0, t.hoog - 1); Berg.tril(t.id); Snd.kraak(); } tel(); };
    const bb = bar(); await wait(tijd * 1000, { tick: (f, l) => { left = l; bb(f, l); }, until: () => G.T.some(t => t.hoog >= DOEL) || Object.keys(rest).length && Object.keys(rest).every(i => af[i]) }); delete G.on.tegel; $('.klok').style.visibility = 'hidden'; gedaan(S); show(p => { const D = deel[p.id] || [], j = D.filter(d => d.s > 0).length; return { v: 'uitslag', ok: j > 0, title: `${j} ${j === 1 ? 'bal' : 'ballen'} erbij!`, sub: `Jullie boom heeft er ${(teamOf(p) || {}).hoog || 0}` }; }); await wait(2300);
  }
  const L = [...G.T].sort((x, y) => y.hoog - x.hoog || y.sec - x.sec); L[0].hoog = DOEL; tel(); G.fin = L.map(t => t.id); G.round = RONDES.length; save(); Snd.fanfare(); Berg.vuurwerk(4); if ($('.arv .q')) $('.arv .q').textContent = `De ster is voor ${L[0].name}!`; await wait(3600); G.on = {};
}
const RONDES = [rSlalom, rRaam, rCadeau, rFort, rIjs, rLawine, rBoom];

/* ---------- einde ---------- */
async function einde() {
  G.phase = 'eind'; save(); $('#kode').hidden = true; const L = G.fin.map(i => G.T.find(t => t.id === i)).filter(Boolean), w = L[0]; let again = null; document.body.className = 'r0 vol'; Berg.toon(7, boomData()); Berg.vuurwerk(60); desks(); hush(); Snd.fanfare(); G.on.opnieuw = p => { if (captain() === p) again = 1; }; $('#bpauze').hidden = true;
  show(p => ({ v: 'einde', win: p.team === w.id, title: p.team === w.id ? 'Gewonnen!' : `${L.findIndex(t => t.id === p.team) + 1}e plaats`, sub: `Winnaars: ${w.name}` }));
  screen(`<div class="ri"><h1>Winnaars: ${esc(w.name)}!</h1><div class="podium">${[1, 0, 2].filter(i => L[i]).map(i => `<div class="tree" style="--c:${L[i].color}"><div class="crew">${inTeam(L[i]).map(p => avatar(p.av)).join('')}</div><div class="blok" style="height:${[17, 13, 10][i]}rem"><b>${i + 1}</b>${esc(L[i].name)}</div></div>`).join('')}</div><button class="big" id="nog">Nog een keer</button></div>`);
  $('#nog').onclick = () => again = 1; confetti(260); const c = setInterval(() => confetti(90), 2500); await say(`${w.name}, proficiat! Jullie boom is de mooiste van de hele berg!`, { stil: true }); hush(); await new Promise(r => { const h = setInterval(() => { if (again) { clearInterval(h); r(); } }, 200); }); clearInterval(c); G.on = {};
}
const nieuweCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPRSTUVWXYZ'[rnd(23)]).join('');
const wakker = () => { try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch {} };
function connect() { net = NetHost(G.code, onMsg, s => { const h = $('.hint'); if (s === 'fout' && h) h.textContent = 'Geen verbinding. Controleer het internet van dit scherm.'; }); }
async function game(resume) {
  connect(); wakker(); for (;;) {
    if (resume && G.phase !== 'lobby') { G.phase = 'spel'; document.body.className = 'r0'; Berg.toon(0, null, Object.values(G.P)); desks(); screen(`<h1 class="kop">We spelen verder!</h1><p class="lead2">Even wachten op de spelers…</p>`); await wait(12000, { can: true, until: () => G.order.length && online().length >= G.aan }); }
    else { await lobby(); await sleutels(); } const door = resume; resume = false; $('#kode').hidden = false; $('#kode').innerHTML = `Later meedoen? Code <b>${G.code}</b>`; $('#bpauze').hidden = false; desks(); save();
    if (!G.round && !door) { waitView('Welkom!'); Berg.toon(0, null, online()); document.body.className = 'r0'; screen('<h1 class="kop reus">Welkom op de berg!</h1>'); await say('Ik ben Vlokkie. Zeven rondes, helemaal tot op de top. Verzamel onderweg kerstballen voor jullie kerstboom!', { hold: 300, stil: true }); }
    for (; G.round < RONDES.length; G.round++) { G.phase = 'spel'; save(); await RONDES[G.round](); G.on = {}; if ([1, 3, 5].includes(G.round)) { const r = G.round; G.sub = null; G.round++; save(); G.round = r; await between(); } }
    if (!G.fin) G.fin = [...G.T].sort((a, b) => b.sec - a.sec).map(t => t.id); await einde();
  }
}
let old = null; try { old = JSON.parse(localStorage.getItem(SAVE)); if (!old || Date.now() - old.tijd > 3 * 36e5 || !old.order.length) old = null; } catch {}
const beginscherm = () => { document.body.className = 'r0 buiten'; Berg.toon(0); screen(`<div class="titel"><div class="logo"><b>Pistekoorts</b><span>De ski- en kerstquiz</span></div><p class="lead2">Voor teams, zonder quizmaster.</p><button class="big" id="go">Open de piste</button></div>`); $('#go').onclick = () => { Snd.init(); try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); } catch {} G.code = nieuweCode(); game(false); }; };
const klaarmaken = document.fonts ? Promise.race([Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('900 40px Nunito')]), new Promise(r => setTimeout(r, 1500))]).catch(() => {}) : Promise.resolve();
klaarmaken.then(() => {
  if (!old) return beginscherm(); const { tijd, ...o } = old; G.aan = Object.values(o.P).filter(p => p.on).length; Object.assign(G, o); Snd.muted = G.muted; Object.values(G.P).forEach(p => { p.on = false; }); if (G.muted) $('#bgeluid').textContent = 'Geluid uit';
  // herladen: meteen verder. De browser wil één tik voor er weer geluid mag
  const h = $('#tikje'); h.hidden = false; const aan = () => { Snd.init(); h.hidden = true; if (G.phase === 'lobby') removeEventListener('pointerdown', aan); removeEventListener('keydown', aan); }; addEventListener('pointerdown', aan); addEventListener('keydown', aan); game(true);
});
addEventListener('pagehide', () => { if (G.phase !== 'start') save(); net && net.close(); }); addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && G.phase !== 'start') wakker(); });
const setPause = v => { paused = v; $('#pauze').hidden = !v; if (window.speechSynthesis) v ? speechSynthesis.pause() : speechSynthesis.resume(); if (Snd.ctx) v ? Snd.ctx.suspend() : Snd.ctx.resume(); };
$('#bpauze').onclick = () => setPause(true); $('#verder').onclick = () => setPause(false); $('#stop').onclick = () => { G.phase = 'start'; try { localStorage.removeItem(SAVE); } catch {} location.reload(); };
$('#bgeluid').onclick = e => { G.muted = Snd.muted = !G.muted; e.target.textContent = G.muted ? 'Geluid uit' : 'Geluid aan'; if (G.muted && window.speechSynthesis) speechSynthesis.cancel(); };
$('#bvol').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
addEventListener('keydown', e => { if (e.key === 'p' && G.phase === 'spel') setPause(!paused); if (e.key === 'ArrowRight' && skip) skip(); });
