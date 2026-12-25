// De tv is de baas: zij bewaart de stand, stelt de vragen en stuurt elke telefoon wat die moet tonen.
const KL = ['#ffd23f', '#ff7a6b', '#4fcbff', '#7bec8a', '#ff9ad5', '#b98cff'];
const OPT = ['#ffd23f', '#3fc8ff', '#ff7a6b', '#b98cff'];
const SPEED = window.BR_CONFIG.speed || 1, SAVE = 'paniek-spel', main = $('#main');
const G = { code: '', P: {}, order: [], T: [], len: 'normaal', phase: 'start', round: 0, muted: false, view: null, on: {} };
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
  if (voice && !G.muted && SPEED === 1) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt.replace(/×/g, 'maal')); u.voice = voice; u.lang = voice.lang; u.rate = 1.05; u.pitch = 1.5; u.onend = u.onerror = () => done = true; Snd.duck && Snd.ctx && Snd.duck(true); speechSynthesis.speak(u); await wait(min * 2 + 3000, { can, until: () => done }); if (!done) speechSynthesis.cancel(); Snd.ctx && Snd.duck(false); }
  else await wait(min, { can });
  b.classList.remove('praat'); if (hold) await wait(hold, { can });
}
const hush = () => { $('#zeg').textContent = ''; $('#bot').classList.add('weg'); };

/* ---------- spelers en teams ---------- */
const online = () => G.order.map(i => G.P[i]).filter(p => p.on);
const inTeam = t => G.order.map(i => G.P[i]).filter(p => p.team === t.id);
const teamOf = p => G.T.find(t => t.id === p.team);
const captain = () => online()[0];
const send = (p, m) => net.send(p.id, m);
function show(fn) { G.view = fn; for (const p of online()) push(p); }
function push(p) { if (G.phase === 'lobby') return send(p, lobbyMsg(p)); if (G.view) { const v = G.view(p); if (v) send(p, { t: 'view', cap: captain() === p, team: (teamOf(p) || {}).name, color: (teamOf(p) || {}).color, ...v }); } }
const waitView = (title, sub = 'Kijk naar de tv') => show(() => ({ v: 'wacht', title, sub, skip: true }));
const lobbyMsg = p => ({ t: 'lobby', cap: captain() === p, len: G.len, me: p.id, teams: G.T.map(t => ({ id: t.id, name: t.name, color: t.color, m: inTeam(t).map(q => ({ id: q.id, name: q.name, av: q.av })) })), klaar: ready(), los: online().filter(q => !q.team).length, max: G.T.length >= 6 });
const ready = () => online().length > 0 && online().every(p => p.team);
const tidy = () => { G.T = G.T.filter(t => inTeam(t).length); };
function newTeam(name) { const c = KL.find(c => !G.T.some(t => t.color === c)); if (!c) return null; const t = { id: 't' + Date.now() + rnd(999), name: clean(name, 18) || autoNaam(), color: c, sec: 0 }; G.T.push(t); return t; }
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, n);
const smallest = () => [...G.T].sort((a, b) => inTeam(a).length - inTeam(b).length)[0];
const changed = () => { if (G.phase === 'lobby') { drawLobby(); online().forEach(push); } else desks(); };

const NAMEN = ['Maanmonsters', 'Kosmokippen', 'Ruimterakkers', 'Team Ufo', 'Sterrenstof', 'Kometenclub', 'Zwevende Kazen', 'Mars Mannetjes', 'Turbo Aliens', 'Gekke Gekko\'s', 'Raketrakkers', 'Zwarte Gaatjes', 'De Meteorieten', 'Plutopiraten', 'Astro Apen', 'Laserlama\'s', 'Saturnus Sokken', 'Planeet Pindakaas', 'Space Pinguïns', 'Orbit Otters'];
const autoNaam = () => shuffle(NAMEN.filter(n => !G.T.some(t => t.name === n)))[0] || 'Team ' + (G.T.length + 1);
// maakt vanzelf eerlijke teams; n = aantal teams, 0 = kies zelf een goed aantal
function autoTeams(n) { const L = shuffle(online()); if (!L.length) return; n = clamp(n || clamp(Math.round(L.length / 3), 2, 4), 1, Math.min(6, L.length)); G.T = []; for (const p of Object.values(G.P)) p.team = null; for (let i = 0; i < n; i++) newTeam(autoNaam()); L.forEach((q, i) => q.team = G.T[i % n].id); Snd.whoosh(); }
// de tv houdt de teams zelf eerlijk terwijl iedereen binnenkomt
function verdeel() {
  const L = online(); for (const p of Object.values(G.P)) if (!p.on) p.team = null; if (!L.length) { G.T = []; return; }
  const n = clamp(G.aantal || clamp(Math.round(L.length / 3), 2, 4), 1, Math.min(6, L.length)), tel = t => L.filter(p => p.team === t.id).length, op = () => [...G.T].sort((a, b) => tel(a) - tel(b));
  while (G.T.length > n) { const t = op()[0]; L.forEach(p => { if (p.team === t.id) p.team = null; }); G.T = G.T.filter(x => x !== t); } while (G.T.length < n) newTeam(autoNaam());
  L.forEach(p => { if (!teamOf(p)) p.team = op()[0].id; }); for (let i = 0; i < 30; i++) { const o = op(), a = o[0], b = o[o.length - 1]; if (tel(b) - tel(a) < 2) break; L.filter(p => p.team === b.id).pop().team = a.id; }
}
function onMsg(id, m) {
  let p = G.P[id]; if (!m || typeof m !== 'object') return;
  if (m.t === 'hoi') {
    if (!p) { if (!m.name) return net.send(id, { t: 'ken-je-niet' }); if (G.order.length >= 24) return net.send(id, { t: 'vol' }); p = G.P[id] = { id, team: null }; G.order.push(id); Snd.pop(); }
    if (m.name) { p.name = clean(m.name, 12) || 'Speler'; p.av = cleanAv(m.av); } const nw = !p.on; p.on = true; p.last = Date.now();
    if (G.phase === 'lobby') verdeel(); else if (!teamOf(p)) { const t = smallest(); p.team = t && t.id; }
    send(p, { t: 'welkom' }); if (nw || G.phase === 'lobby') changed(); push(p); return;
  }
  if (!p) return net.send(id, { t: 'ken-je-niet' });
  p.last = Date.now(); if (!p.on) { p.on = true; changed(); push(p); }
  if (m.t === 'gooi') return throwAv(p);
  if (m.t === 'skip' && captain() === p && skip) return skip();
  if (G.phase === 'lobby') {
    if (m.t === 'len' && captain() === p) G.len = m.len === 'kort' ? 'kort' : 'normaal';
    if (m.t === 'start' && captain() === p && ready()) return G.on.start && G.on.start();
    tidy(); Snd.pop(); return changed();
  }
  if (G.on[m.t]) G.on[m.t](p, m);
}
setInterval(() => { for (const p of Object.values(G.P)) { if (!p.on) continue; send(p, { t: 'p' }); if (Date.now() - p.last > 9000) { p.on = false; if (G.phase === 'lobby') verdeel(); changed(); } } }, 2000);

/* ---------- beeld ---------- */
function screen(html) { main.innerHTML = `<div class="panel">${html}</div>`; }
function desks() {
  const lead = Math.max(...G.T.map(t => t.sec)); $('#desks').style.setProperty('--n', G.T.length);
  $('#desks').innerHTML = ['lobby', 'start', 'eind'].includes(G.phase) ? '' : G.T.map((t, i) => `<div class="ufo ${t.sec === lead && lead > 0 && G.T.length > 1 ? 'lead' : ''}" id="${t.id}" style="--c:${t.color};--i:${i}"><div class="koepel"><div class="crew">${inTeam(t).map(p => avatar(p.av, p.on ? '' : 'off')).join('')}</div></div><div class="romp"><b class="sec">${Math.round(t.sec)}</b><span class="tn">${esc(t.name)}</span></div><div class="lampjes"></div></div>`).join('');
}
function add(t, n) { n = Math.round(n); if (!n) return; const a = t.sec; t.sec = Math.max(0, t.sec + n); const d = document.getElementById(t.id); if (!d) return; const s = d.querySelector('.sec'), t0 = performance.now(), b = t.sec, f = now => { const k = Math.min(1, (now - t0) / 700); s.textContent = Math.round(a + (b - a) * k); if (k < 1 && s.isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f); const e = document.createElement('div'); e.className = 'plus' + (n < 0 ? ' min' : ''); e.textContent = (n > 0 ? '+' : '−') + Math.abs(n); d.append(e); setTimeout(() => e.remove(), 1800); const L = Math.max(...G.T.map(x => x.sec)); G.T.forEach(x => { const q = document.getElementById(x.id); q && q.classList.toggle('lead', x.sec === L && G.T.length > 1); }); }
const mark = t => { const d = document.getElementById(t.id); d && d.classList.add('klaar'); };
const unmark = () => document.querySelectorAll('.klaar').forEach(d => d.classList.remove('klaar'));
function throwAv(p) { if (Date.now() - (p.thr || 0) < 500 || document.body.classList.contains('vol')) return; p.thr = Date.now(); const d = document.createElement('div'); d.className = 'gooi'; d.style.left = 10 + rnd(80) + '%'; d.style.setProperty('--x', rnd(40) - 20 + 'vw'); d.style.setProperty('--r', rnd(900) - 450 + 'deg'); d.innerHTML = avatar(p.av); document.body.append(d); Snd.boing(); setTimeout(() => d.remove(), 2700); }
let bits = []; function confetti(n = 160) { const c = $('#conf'), g = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight; for (let i = 0; i < n; i++) bits.push({ x: Math.random() * c.width, y: -Math.random() * c.height * .6, v: 2 + Math.random() * 4, w: 8 + Math.random() * 12, a: Math.random() * 6, c: [...KL, '#fff', '#ff5a4e'][rnd(8)] }); if (bits.length > n) return; const f = () => { g.clearRect(0, 0, c.width, c.height); bits = bits.filter(b => b.y < c.height + 20); for (const b of bits) { b.y += b.v; b.a += .08; b.x += Math.sin(b.a); g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; g.fillRect(-b.w / 2, -b.w / 3 * Math.cos(b.a), b.w, b.w * .66 * Math.cos(b.a)); g.restore(); } if (bits.length) requestAnimationFrame(f); }; f(); }
// vragen die al geweest zijn, komen pas terug als alles op is
function draw(kind, n) { const all = VRAGEN[kind], key = 'pp-gezien-' + kind; let seen = []; try { seen = JSON.parse(localStorage.getItem(key)) || []; } catch {} let free = all.map((_, i) => i).filter(i => !seen.includes(i)); if (free.length < n) { const extra = shuffle(all.map((_, i) => i).filter(i => !free.includes(i))); seen = []; free = [...shuffle(free), ...extra].slice(0, n); } else free = shuffle(free).slice(0, n); try { localStorage.setItem(key, JSON.stringify([...seen, ...free])); } catch {} return free.map(i => all[i]); }
const save = () => { try { sessionStorage.setItem(SAVE, JSON.stringify({ code: G.code, P: G.P, order: G.order, T: G.T, len: G.len, round: G.round })); } catch {} };

/* ---------- lobby ---------- */
const joinUrl = () => new URL('../speel/', location.href).href.split(/[?#]/)[0];
function qr(txt) { const q = window.qrcode(0, 'M'); q.addData(txt); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
function knoppen() { const t = () => document.querySelectorAll('.auto [data-n]').forEach(b => b.classList.toggle('aan', +b.dataset.n === (G.aantal || 0))), doe = () => { autoTeams(G.aantal || 0); changed(); }; t(); $('#auto').onclick = doe; $('#stv').onclick = () => ready() && G.on.start && G.on.start(); $('.auto div').onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; G.aantal = +b.dataset.n; t(); doe(); }; }
function drawLobby() {
  const los = online().filter(p => !p.team), lid = p => `<div class="lid ${p.on ? '' : 'off'}">${avatar(p.av)}<span>${esc(p.name)}</span></div>`;
  if (!$('.lob')) screen(`<div class="lob"><div class="card join">${qr(joinUrl() + '?code=' + G.code)}<p>Scan, of surf naar</p><p class="url">${esc(joinUrl().replace(/^https?:\/\//, ''))}</p><div class="code">${G.code}</div></div><div><p class="hint d"></p><div class="teams"></div><div class="los"></div><div class="auto" hidden><button id="auto">Nieuwe teams</button><span>Aantal teams</span><div>${[0, 2, 3, 4, 5, 6].map(n => `<button data-n="${n}">${n || "Auto"}</button>`).join("")}</div></div><button class="big" id="stv">Start de reis!</button></div></div>`), knoppen();
  $('.auto').hidden = !online().length; $('#stv').disabled = !ready();
  const cap = captain(); $('.hint').textContent = !cap ? 'Pak je iPhone of iPad en doe mee!' : ready() ? 'Dit zijn de teams!' : 'Nog even wachten op spelers';
  $('.teams').innerHTML = G.T.map(t => `<div class="team" style="--c:${t.color}"><h2>${esc(t.name)}</h2>${inTeam(t).map(lid).join('')}</div>`).join(''); $('.los').innerHTML = los.map(lid).join('');
}
async function lobby() {
  G.phase = 'lobby'; document.body.className = 'r0'; Ruimte.planeet(0); hush(); desks(); drawLobby(); online().forEach(push); Snd.music('lobby'); $('#kode').hidden = true; $('#bpauze').hidden = true;
  await new Promise(r => G.on.start = r); G.on = {}; Snd.fanfare(); G.phase = 'spel'; G.round = 0; G.T.forEach(t => { t.sec = 0; t.dood = false; });
}
async function intro(nr, titel, uitleg) {
  Snd.music(null); Snd.whoosh(); document.body.className = 'r' + nr + ' vlucht'; hush(); main.innerHTML = ''; Ruimte.planeet(nr); waitView(titel, 'Lees de uitleg op de tv'); await wait(1500, { can: true }); document.body.className = 'r' + nr; desks(); Snd.pop();
  screen(`<div class="ri"><span class="nr">${nr === 7 ? 'De finale' : 'Planeet ' + nr + ' van 7'}</span><h1>${titel}</h1><p>${uitleg}</p><b class="tel5">5</b></div>`); $('#bot').classList.add('stil', 'praat'); $('#bot').classList.remove('weg'); lees(uitleg); const n = $('.tel5'); let al = 5; await wait(5000, { can: true, tick: f => { const k = Math.max(1, Math.ceil(5 * f)); if (k !== al) { al = k; n.textContent = k; Snd.tick(); } } }); if (window.speechSynthesis) speechSynthesis.cancel(); $('#bot').classList.remove('praat'); hush();
}
async function between() { hush(); const L = [...G.T].sort((a, b) => b.sec - a.sec); if (L.length < 2) return; waitView('Tussenstand', `${L[0].name} staat voor`); const mx = Math.max(1, L[0].sec); screen(`<div class="stand"><h1>Tussenstand</h1>${L.map((t, i) => `<div class="rij" style="--c:${t.color};--w:${28 + 72 * t.sec / mx}%;--i:${i}"><b>${i + 1}</b><i>${esc(t.name)}</i><em>${Math.round(t.sec)}</em></div>`).join('')}</div>`); await say(L[0].sec === L[1].sec ? `Spannend! ${L[0].name} en ${L[1].name} staan gelijk!` : `${L[0].name} vliegt voorop met ${Math.round(L[0].sec)} sterren!`, { hold: 1300, stil: true }); hush(); }
const lees = txt => { if (voice && !G.muted && SPEED === 1) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt.replace(/___/g, 'piep')); u.voice = voice; u.lang = voice.lang; u.rate = 1.08; u.pitch = 1.5; speechSynthesis.speak(u); } };
const KLOK = '<div class="klok"><i></i></div>', later = (ms, o) => wait(ms, { can: true, ...o });
// een vraag aan alle telefoons; geeft {id: antwoord}. view(p) = scherm, check(p,m) = geldig antwoord of undefined
async function vraagAllen({ type, time, view, check, wie = () => true, tel = wie, tick }) {
  const key = 'k' + Date.now() + rnd(99), A = {}, at = {}; let left = time; const zie = p => ({ ...(wie(p) ? view(p) : { v: 'wacht', title: 'Even kijken', sub: 'Kijk naar de tv' }), key, left, time, klaar: A[p.id] !== undefined }); show(zie);
  G.on[type] = (p, m) => { if (m.key !== key || A[p.id] !== undefined || !wie(p)) return; const a = check(p, m); if (a === undefined) return; A[p.id] = a; at[p.id] = time - left; Snd.pop(); const t = teamOf(p); if (t && inTeam(t).filter(x => x.on && wie(x)).every(x => A[x.id] !== undefined)) mark(t); };
  const b = bar(); await wait(time * 1000, { tick: (f, l) => { left = l; b(f, l); tick && tick(f, l); }, until: () => { const L = online().filter(tel); return L.length && L.every(p => A[p.id] !== undefined); } }); delete G.on[type]; unmark(); return { A, at };
}
// punten per speler -> gemiddelde per team
function geef(pts) { const g = {}; for (const t of G.T) { const L = inTeam(t).filter(p => p.on || pts[p.id]); g[t.id] = L.length ? Math.round(L.reduce((s, p) => s + (pts[p.id] || 0), 0) / L.length) : 0; add(t, g[t.id]); } return g; }
const uitslag = (goed, g, sub) => show(p => ({ v: 'uitslag', ok: !!goed(p), title: goed(p) ? 'Juist!' : 'Helaas!', sub: goed(p) ? `Je team krijgt ${g[p.team] || 0} sterren` : sub }));

/* ---------- 1. slijmquiz ---------- */
const SAB = { slijm: ['Slijm', 'Veeg eerst het slijm van je scherm!'], om: ['Ondersteboven', 'Je scherm staat op zijn kop!'], beef: ['Aardbeving', 'Je knoppen lopen weg!'] };
async function rSlijm() {
  await intro(1, 'Slijmquiz', 'Tik het juiste antwoord aan. De snelste mag een ander team saboteren met slijm!');
  Snd.music('denk'); const Q = draw('quiz', kort() ? 6 : 9); let sab = null, nr = 0;
  for (const q of Q) { nr++; const [vraag, juist, ...rest] = q, weet = rest[3], opts = shuffle([juist, ...rest.slice(0, 3)]), good = opts.indexOf(juist);
    screen(`<span class="dub">Vraag ${nr} van ${Q.length}${nr % 3 === 0 ? ' · dubbel' : ''}</span><h2 class="q">${esc(vraag)}</h2><div class="opts">${opts.map((o, i) => `<div class="opt" style="--k:${OPT[i]};--i:${i}"><b>${'ABCD'[i]}</b>${esc(o)}<span class="wie"></span></div>`).join('')}</div>${KLOK}<p class="weet"></p>`); if (sab) { const d = document.getElementById(sab.t); d && d.classList.add('sab', sab.k); }
    lees(vraag); const S = sab, { A, at } = await vraagAllen({ type: 'ans', time: 18, view: p => ({ v: 'mc', q: vraag, opts, sab: S && p.team === S.t ? S.k : null }), check: (p, m) => m.i >= 0 && m.i < 4 ? m.i | 0 : undefined }); sab = null; document.querySelectorAll('.sab').forEach(d => d.classList.remove('sab', 'slijm', 'om', 'beef')); await wait(450);
    main.firstChild.classList.add('reveal'); const O = [...document.querySelectorAll('.opt')]; O[good].classList.add('ja'); O.forEach((o, i) => o.querySelector('.wie').innerHTML = G.order.filter(id => A[id] === i).map(id => avatar(G.P[id].av)).join('')); $('.klok').style.visibility = 'hidden'; if (weet) $('.weet').textContent = weet;
    const pts = {}, J = G.order.filter(id => A[id] === good).sort((a, b) => at[a] - at[b]); J.forEach(id => pts[id] = nr % 3 === 0 ? 20 : 10); const g = geef(pts); J.length ? Snd.good() : Snd.bad(); uitslag(p => A[p.id] === good, g, 'Het was: ' + juist); await later(weet ? 4300 : 3000);
    const held = J.length && G.P[J[0]].on && G.P[J[0]], doelen = held ? G.T.filter(t => t.id !== held.team) : []; if (!held || !doelen.length || nr === Q.length) continue;
    screen(`<div class="held">${avatar(held.av)}<h2 class="q">${esc(held.name)} was de snelste!</h2><p class="lead2">Welk team krijgt een verrassing?</p></div>${KLOK}`); Snd.zap(); const kz = await vraagAllen({ type: 'sab', time: 9, wie: p => p === held, view: () => ({ v: 'sab', teams: doelen.map(t => ({ id: t.id, name: t.name, color: t.color })) }), check: (p, m) => SAB[m.k] && doelen.some(t => t.id === m.id) ? { t: m.id, k: m.k } : undefined });
    sab = kz.A[held.id] || { t: doelen[rnd(doelen.length)].id, k: Object.keys(SAB)[rnd(3)] }; const dt = G.T.find(t => t.id === sab.t); waitView(SAB[sab.k][0] + '!', `Voor ${dt.name}`); screen(`<div class="held klap" style="--c:${dt.color}"><h1>${SAB[sab.k][0]}!</h1><h2 class="q">voor ${esc(dt.name)}</h2><p class="lead2">${SAB[sab.k][1]}</p></div>`); Snd.spetter(); await later(2300); }
}

/* ---------- 2. zaklamp ---------- */
const FG = i => i < 10 ? 0 : i < 20 || i === 29 ? 1 : i < 24 || i === 30 ? 2 : 3;
async function rLamp() {
  await intro(2, 'Zaklamp', 'Schijn met je vinger op de donkere foto. Wat zie je? Je mag maar één keer kiezen!');
  Snd.music('denk'); VRAGEN.foto = window.FOTOS; const Q = draw('foto', kort() ? 5 : 7), T = 30; let nr = 0;
  for (const f of Q) { nr++; const ix = window.FOTOS.indexOf(f), im = new Image(); im.src = '../../media/' + f[0]; await Promise.race([im.decode().catch(() => {}), new Promise(r => setTimeout(r, 6000))]);
    const opts = shuffle([f[1], ...shuffle(window.FOTOS.filter((x, i) => i !== ix && FG(i) === FG(ix))).slice(0, 3).map(x => x[1])]), good = opts.indexOf(f[1]);
    screen(`<span class="dub">Foto ${nr} van ${Q.length}</span><canvas class="foto" width="1280" height="720"></canvas>${KLOK}<div class="ant"></div>`); const g = $('.foto').getContext('2d'), m = document.createElement('canvas'); m.width = 1280; m.height = 720; const q = m.getContext('2d'), L = {}; let open = 0, live = true, f1 = 1;
    G.on.lamp = (p, d) => { const l = L[p.id] ||= { x: .5, y: .5, X: .5, Y: .5 }; l.X = clamp(+d.x || 0, 0, 1); l.Y = clamp(+d.y || 0, 0, 1); };
    const teken = () => { if (!live) return; requestAnimationFrame(teken); const n = online().length, rr = (n > 10 ? 74 : n > 5 ? 90 : n > 2 ? 112 : 135) * (1 + (1 - f1) * .7); q.globalCompositeOperation = 'source-over'; q.fillStyle = '#05060f'; q.clearRect(0, 0, 1280, 720); q.fillRect(0, 0, 1280, 720); q.globalCompositeOperation = 'destination-out'; const P = online(); for (const p of P) { const l = L[p.id]; if (!l) continue; l.x += (l.X - l.x) * .22; l.y += (l.Y - l.y) * .22; const x = l.x * 1280, y = l.y * 720, z = q.createRadialGradient(x, y, rr * .55, x, y, rr); z.addColorStop(0, '#000'); z.addColorStop(1, '#0000'); q.fillStyle = z; q.beginPath(); q.arc(x, y, rr, 0, 7); q.fill(); } if (open) { q.fillStyle = `rgba(0,0,0,${open})`; q.fillRect(0, 0, 1280, 720); open = Math.min(1, open + .04); } g.drawImage(im, 0, 0, 1280, 720); g.drawImage(m, 0, 0); if (!open) for (const p of P) { const l = L[p.id]; if (!l) continue; g.strokeStyle = (teamOf(p) || {}).color; g.lineWidth = 5; g.beginPath(); g.arc(l.x * 1280, l.y * 720, rr, 0, 7); g.stroke(); g.fillStyle = g.strokeStyle; g.font = '26px "Titan One"'; g.textAlign = 'center'; g.fillText(p.name, l.x * 1280, l.y * 720 - rr - 8 < 24 ? l.y * 720 + rr + 28 : l.y * 720 - rr - 8); } }; teken(); lees(nr === 1 ? 'Wat staat hier op de foto?' : '');
    const { A, at } = await vraagAllen({ type: 'ans', time: T, tick: f => f1 = f, view: () => ({ v: 'lamp', opts }), check: (p, m) => m.i >= 0 && m.i < 4 ? m.i | 0 : undefined }); delete G.on.lamp; open = .05; $('.ant').textContent = f[1]; $('.klok').hidden = true;
    const pts = {}; for (const id in A) if (A[id] === good) pts[id] = 6 + 10 * (1 - at[id] / T); const gg = geef(pts); Object.keys(pts).length ? Snd.good() : Snd.bad(); uitslag(p => A[p.id] === good, gg, 'Het was: ' + f[1]); await later(3300); live = false; }
}

/* ---------- 3. liegbeest ---------- */
const VIES = /(kut|lul|hoer|neuk|penis|piemel|vagina|kanker|tering|tyfus|fuck|shit|bitch|porn|sex|seks|nazi|hitler|nigg|neger|homo|flikker|mongool|debiel|klootz|godver|cunt|dick|anus|tiet|borst)/i;
async function rLieg() {
  await intro(3, 'Liegbeest', 'Verzin een leugen die echt lijkt. Zoek daarna zelf de waarheid tussen alle leugens!');
  Snd.music('denk'); const Q = draw('lieg', kort() ? 3 : 4); let nr = 0;
  for (const [zin, waar, ook, reserve, weet] of Q) { nr++; const H = w => esc(zin).replace('___', `<u>${w}</u>`);
    screen(`<span class="dub">Weetje ${nr} van ${Q.length}</span><h2 class="q zin">${H('')}</h2><p class="lead2">Verzin een leugen op je telefoon</p>${KLOK}`); lees(zin); const bezet = [];
    const { A } = await vraagAllen({ type: 'lieg', time: 45, view: () => ({ v: 'lieg', zin }), check: (p, m) => { const s = clean(m.txt, 28).toLowerCase(), nee = x => { send(p, { t: 'nee', x }); }; if (!norm(s)) return void nee('Typ een woord.'); if (match(s, [waar, ...ook])) return void nee('Oei, dat lijkt te hard op de waarheid! Verzin iets anders.'); if (VIES.test(s.replace(/\s/g, ''))) return void nee('Verzin iets netters.'); if (bezet.some(b => norm(b) === norm(s))) return void nee('Iemand was je voor. Verzin iets anders.'); bezet.push(s); return s; } });
    let K = shuffle(Object.keys(A)).slice(0, 7).map(id => ({ txt: A[id], id })); for (const r of shuffle(reserve)) if (K.length < 3) K.push({ txt: r }); K = shuffle([...K, { txt: waar, echt: true }]);
    screen(`<h2 class="q zin">${H('')}</h2><div class="opts leug">${K.map((k, i) => `<div class="opt" style="--k:#fff;--i:${i}">${esc(k.txt)}<span class="wie"></span></div>`).join('')}</div>${KLOK}<p class="weet"></p>`); Snd.whoosh();
    const { A: B } = await vraagAllen({ type: 'kies', time: 25, view: p => ({ v: 'kies', zin, opts: K.map((k, i) => ({ i, txt: k.txt, eigen: k.id === p.id })) }), check: (p, m) => K[m.i] && K[m.i].id !== p.id ? m.i | 0 : undefined });
    waitView('Wie trapte erin?', 'Kijk naar de tv'); $('.klok').style.visibility = 'hidden'; main.firstChild.classList.add('reveal'); const O = [...document.querySelectorAll('.opt')], pts = {}, bonus = {};
    for (const i of K.map((_, i) => i).filter(i => !K[i].echt).sort((a, b) => Object.values(B).filter(x => x === a).length - Object.values(B).filter(x => x === b).length)) { const W = G.order.filter(id => B[id] === i); if (!W.length) continue; const k = K[i], p = k.id && G.P[k.id]; O[i].classList.add('nep'); O[i].querySelector('.wie').innerHTML = W.map(id => avatar(G.P[id].av)).join(''); await wait(700); const l = document.createElement('small'); l.textContent = p ? `Leugen van ${p.name}!` : 'Leugen van Zorp!'; O[i].append(l); Snd.bad(); if (p) { const n = W.filter(id => G.P[id].team !== p.team).length; if (n) bonus[p.team] = (bonus[p.team] || 0) + Math.min(12, n * 4); } await wait(1700); }
    const wi = K.findIndex(k => k.echt), W = G.order.filter(id => B[id] === wi); O[wi].classList.add('ja'); O[wi].querySelector('.wie').innerHTML = W.map(id => avatar(G.P[id].av)).join(''); $('.zin').innerHTML = H(esc(waar)); $('.weet').textContent = weet || ''; W.forEach(id => pts[id] = 12); const g = geef(pts); for (const t of G.T) if (bonus[t.id]) { g[t.id] += bonus[t.id]; setTimeout(() => add(t, bonus[t.id]), 900 / SPEED); } W.length ? Snd.good() : Snd.boing();
    show(p => ({ v: 'uitslag', ok: B[p.id] === wi, title: B[p.id] === wi ? 'Juist gekozen!' : 'Erin getrapt!', sub: `De waarheid: ${waar}. Je team krijgt ${g[p.team] || 0} sterren` })); await later(5200); }
}

/* ---------- 4. schat en schik ---------- */
const getal = n => n >= 10000 ? n.toLocaleString('nl-BE') : String(n);
async function rSchat() {
  await intro(4, 'Schat en schik', 'Schuif naar het juiste getal, of tik vier dingen in de juiste volgorde aan.');
  Snd.music('denk'); const a = draw('schat', kort() ? 3 : 4), b = draw('orde', kort() ? 2 : 3), Q = []; a.forEach((x, i) => { Q.push(['s', x]); if (b[i]) Q.push(['o', b[i]]); }); let nr = 0;
  for (const [k, q] of Q) { nr++; const kop = `<span class="dub">Opdracht ${nr} van ${Q.length}</span>`;
    if (k === 's') { const [v, j, lo, hi, een, weet] = q, pc = x => clamp((x - lo) / (hi - lo), 0, 1) * 100; screen(`${kop}<h2 class="q">${esc(v)}</h2><div class="lat"><div class="baan"></div><span class="lo">${getal(lo)}</span><span class="hi">${getal(hi)}</span></div>${KLOK}<div class="ant"></div><p class="weet"></p>`); lees(v);
      const { A } = await vraagAllen({ type: 'getal', time: 22, view: () => ({ v: 'schat', q: v, lo, hi, een }), check: (p, m) => Number.isFinite(+m.n) ? clamp(Math.round(+m.n), lo, hi) : undefined }); const pts = {}; for (const id in A) pts[id] = Math.max(0, 12 * (1 - Math.abs(A[id] - j) / ((hi - lo) * .3)));
      const L = Object.keys(A).sort((x, y) => Math.abs(A[x] - j) - Math.abs(A[y] - j)); $('.klok').hidden = true; L.slice().reverse().forEach((id, i) => { const d = document.createElement('div'); d.className = 'pin'; d.style.cssText = `left:${pc(A[id])}%;--i:${i};--h:${i % 3}`; d.innerHTML = avatar(G.P[id].av) + `<small>${getal(A[id])}</small>`; $('.lat').append(d); }); Snd.whoosh(); await wait(1800);
      const d = document.createElement('div'); d.className = 'juist'; d.style.left = pc(j) + '%'; $('.lat').append(d); $('.ant').textContent = getal(j) + (een ? ' ' + een : ''); if (weet) $('.weet').textContent = weet; if (L[0]) pts[L[0]] += 4; const g = geef(pts); Snd.good(); show(p => ({ v: 'uitslag', ok: (pts[p.id] || 0) >= 6, title: A[p.id] === undefined ? 'Te laat!' : A[p.id] === j ? 'Precies juist!' : p.id === L[0] ? 'Het dichtst!' : (pts[p.id] || 0) >= 6 ? 'Goed geschat!' : 'Ver ernaast!', sub: `Het was ${getal(j)}${een ? ' ' + een : ''}. Je team krijgt ${g[p.team] || 0} sterren` })); await later(4600); }
    else { const [v, goed, weet] = q; let m = shuffle([0, 1, 2, 3]); if (m.every((x, i) => x === i)) m = [2, 0, 3, 1]; screen(`${kop}<h2 class="q">${esc(v)}</h2><div class="schik">${m.map((x, i) => `<div style="--k:${OPT[i]};--i:${i}">${esc(goed[x])}</div>`).join('')}</div>${KLOK}<p class="weet"></p>`); lees(v);
      const { A } = await vraagAllen({ type: 'orde', time: 25, view: () => ({ v: 'orde', q: v, opts: m.map(x => goed[x]) }), check: (p, d) => Array.isArray(d.o) && d.o.length === 4 && new Set(d.o).size === 4 && d.o.every(x => x >= 0 && x < 4 && Number.isInteger(x)) ? d.o.map(x => m[x]) : undefined }); const n = id => A[id] ? A[id].filter((x, i) => x === i).length : 0, pts = {}; for (const id in A) pts[id] = [0, 3, 6, 9, 14][n(id)];
      $('.schik').innerHTML = goed.map((x, i) => `<div class="goed" style="--k:${OPT[m.indexOf(i)]};--i:${i * 3}"><b>${i + 1}</b>${esc(x)}</div>`).join(''); $('.klok').style.visibility = 'hidden'; if (weet) $('.weet').textContent = weet; const g = geef(pts); Snd.good(); show(p => ({ v: 'uitslag', ok: n(p.id) === 4, title: n(p.id) === 4 ? 'Helemaal juist!' : `${n(p.id)} van de 4 juist`, sub: `Je team krijgt ${g[p.team] || 0} sterren` })); await later(4600); } }
}

/* ---------- 5. krabbelbaas ---------- */
const PEN = ['#0c0b24', '#ff4f6d', '#2f7bff', '#19b862', '#ffb01f', '#8a5a3c', '#a05bff', '#ffffff'];
async function rTeken() {
  if (online().length < 2) return; await intro(5, 'Krabbelbaas', 'Eén speler tekent, de rest typt zo snel mogelijk wat het is. Geen letters tekenen!');
  Snd.music('denk'); const beurt = [], per = G.T.length <= 2 ? (kort() ? 1 : 2) : 1; for (let r = 0; r < per + (kort() && G.T.length === 1 ? 1 : 0); r++) for (const t of G.T) { const L = inTeam(t).filter(p => p.on && !beurt.includes(p)), alle = inTeam(t).filter(p => p.on); const p = L[rnd(L.length)] || alle[rnd(alle.length)]; p && beurt.push(p); }
  for (const p of beurt.slice(0, 6)) { if (!p.on || online().length < 2) continue; const W = draw('teken', 3);
    screen(`<div class="held">${avatar(p.av)}<h2 class="q">${esc(p.name)} gaat tekenen!</h2><p class="lead2">Even een woord kiezen…</p></div>${KLOK}`); Snd.pop(); const kw = await vraagAllen({ type: 'woord', time: 10, wie: q => q === p, view: () => ({ v: 'woord', w: W }), check: (q, m) => W[m.i] ? m.i | 0 : undefined }); const w = W[kw.A[p.id] ?? 0];
    screen(`<div class="atelier"><canvas class="papier" width="1200" height="900"></canvas><div><span class="dub">${esc(p.name)} tekent</span><div class="streep"></div>${KLOK}<div class="gok"></div></div></div>`); const g = $('.papier').getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1200, 900); g.lineCap = g.lineJoin = 'round'; let lx, ly;
    G.on.lijn = (q, m) => { if (q !== p || !Array.isArray(m.d) || m.d.length > 400) return; if (m.wis) { g.fillRect(0, 0, 1200, 900); return; } g.strokeStyle = PEN[m.k] || PEN[0]; g.lineWidth = [10, 24, 60][m.w] || 10; g.beginPath(); let i = 0; if (m.n || lx === undefined) { lx = +m.d[0] * 1200; ly = +m.d[1] * 900; } g.moveTo(lx, ly); if (m.d.length === 2) g.lineTo(lx + .1, ly); for (; i < m.d.length; i += 2) { lx = clamp(+m.d[i] || 0, 0, 1) * 1200; ly = clamp(+m.d[i + 1] || 0, 0, 1) * 900; g.lineTo(lx, ly); } g.stroke(); g.fillStyle = '#fff'; };
    const T = 70, tips = shuffle([...w].map((c, i) => i)), streep = n => { const s = tips.slice(0, n); $('.streep').innerHTML = [...w].map((c, i) => `<i>${s.includes(i) ? c.toUpperCase() : ''}</i>`).join(''); }; let tn = 0; streep(0);
    const { A, at } = await vraagAllen({ type: 'raad', time: T, tel: q => q !== p, tick: f => { const n = Math.min(Math.floor(w.length / 2), Math.floor((1 - f) * 5) - 1); if (n > tn) { tn = n; streep(n); Snd.tock(); } }, view: q => q === p ? { v: 'teken', w } : { v: 'raad', n: w.length }, check: (q, m) => { if (q === p) return; const s = clean(m.txt, 30); if (!s) return; const ok = match(s, [w]); send(q, { t: 'tik', ok, txt: s }); const d = document.createElement('div'); d.className = ok ? 'ok' : ''; d.innerHTML = avatar(q.av) + `<span>${ok ? esc(q.name) + ' weet het!' : esc(VIES.test(s) ? '…' : s)}</span>`; $('.gok').prepend(d); if (ok) Snd.good(); return ok ? s : undefined; } }); delete G.on.lijn;
    const R = Object.keys(A).filter(id => id !== p.id), pts = {}; R.forEach(id => pts[id] = 6 + 9 * (1 - at[id] / T)); const gok = online().filter(q => q !== p).length || 1, g2 = {}; for (const t of G.T) { const L = inTeam(t).filter(q => q !== p && (q.on || pts[q.id])); g2[t.id] = L.length ? Math.round(L.reduce((s, q) => s + (pts[q.id] || 0), 0) / L.length) : 0; } const tk = Math.round(12 * Math.min(1, R.length / gok)); g2[p.team] = (g2[p.team] || 0) + (inTeam(teamOf(p)).length > 1 ? Math.round(tk / 2) : tk); G.T.forEach(t => add(t, g2[t.id])); streep(99); $('.klok').style.visibility = 'hidden'; R.length ? Snd.good() : Snd.bad();
    show(q => ({ v: 'uitslag', ok: q === p ? R.length > 0 : !!pts[q.id], title: q === p ? (R.length ? 'Mooi getekend!' : 'Kunst is moeilijk!') : pts[q.id] ? 'Geraden!' : 'Helaas!', sub: `Het was: ${w}. Je team krijgt ${g2[q.team] || 0} sterren` })); await later(3800); }
}

/* ---------- 6. quiz-arena ---------- */
async function rArena() {
  await intro(6, 'Quiz-arena', 'Vlieg met je joystick naar het juiste antwoord. Alle foute vakken vallen weg!');
  const pl = online().filter(p => p.team).map(p => ({ id: p.id, name: p.name, av: p.av, color: teamOf(p).color })); for (let i = 0; pl.length < 4; i++) pl.push({ id: 'bot' + i, bot: true, name: ['Blub', 'Zoef', 'Knor'][i], av: randomAv(), color: '#d8dcec' });
  const S = Arena.sim(pl), K = id => S.karts.find(k => k.id === id); document.body.classList.add('vol'); Ruimte.arena(S); Snd.music('race'); let aan = true, last = performance.now(), acc = 0; const toon = () => show(p => ({ v: 'stick', name: p.name, opts: nu })); let nu = null;
  const h = setInterval(() => { const n = performance.now(); if (!paused) acc += Math.min(.25, (n - last) / 1000) * Math.min(SPEED, 3); last = n; while (acc >= 1 / 60) { S.step(1 / 60); acc -= 1 / 60; } for (const e of S.ev.splice(0)) { const p = G.P[e.id]; if (e.type === 'bots') Snd.note(180, 0, .12, 'square', .2, 70); if (e.type === 'uit') { Snd.note(700, 0, .6, 'sine', .25, 90); p && send(p, { t: 'raak' }); } if (e.type === 'pak') { Snd.pop(); p && send(p, { t: 'pak', k: e.d }); } if (e.type === 'golf') { Ruimte.golf(e.x, e.z); Snd.boem(); } if (e.type === 'val') Snd.boem(); } S.karts.forEach(k => { if (!k.bot && G.P[k.id] && !G.P[k.id].on) k.ax = k.az = 0; }); }, 16);
  const stuur = () => { G.on.ctl = (p, m) => { const k = K(p.id); if (k) { k.ax = clamp(+m.x || 0, -1, 1); k.az = clamp(+m.y || 0, -1, 1); if (m.b) k.b = 1; } }; }; stuur(); const Q = draw('quiz', kort() ? 5 : 7); let nr = 0;
  for (const [vraag, juist, a, b, c, weet] of Q) { nr++; const opts = shuffle([juist, a, b, c]), good = opts.indexOf(juist); nu = opts; toon(); const T = nr === 1 ? 17 : 14; S.vraag(good, T);
    screen(`<div class="arv"><span class="dub">Vraag ${nr} van ${Q.length}</span><h2 class="q">${esc(vraag)}</h2>${KLOK}</div>${opts.map((o, i) => `<div class="hoek h${i}" style="--k:${OPT[i]}"><b>${'ABCD'[i]}</b>${esc(o)}</div>`).join('')}<p class="weet arw"></p>`); lees(vraag); const kb = bar(); await wait(600000, { tick: () => kb(clamp(S.left / T, 0, 1), S.fase === 'vraag' ? S.left : 99), until: () => S.fase === 'val' }); $('.klok').style.visibility = 'hidden'; document.querySelectorAll('.hoek').forEach((d, i) => d.classList.add(i === good ? 'ja' : 'nee')); await wait(600000, { until: () => S.fase === 'klaar' });
    const W = S.over().filter(k => S.zoneVan(k) === good), pts = {}; W.forEach(k => { if (!k.bot) pts[k.id] = nr === Q.length ? 20 : 10; }); if (weet) $('.weet').textContent = weet; const g = geef(pts); Object.keys(pts).length ? Snd.good() : Snd.bad(); for (const p of online()) send(p, { t: 'vak', ok: !!pts[p.id], n: g[p.team] || 0, juist }); const e = document.createElement('div'); e.className = 'arr'; e.innerHTML = G.T.map(t => `<span style="--c:${t.color}">${esc(t.name)} +${g[t.id]}</span>`).join(''); main.firstChild.append(e); await later(weet ? 3800 : 2800); }
  clearInterval(h); G.on = {}; document.body.classList.remove('vol'); Ruimte.planeet(6, true); Snd.music(null); desks();
}

/* ---------- 7. zwart gat ---------- */
async function rGat() {
  G.phase = 'finale'; await intro(7, 'Het zwarte gat', 'Waar of niet waar? Juist is vooruit, fout is achteruit. Vlucht naar de gouden ster!');
  document.body.classList.add('vol', 'fin'); const mx = Math.max(1, ...G.T.map(t => t.sec)); G.T.forEach(t => { t.pos = 24 + 26 * t.sec / mx; t.dood = false; }); const F = { teams: G.T, gat: 0 }; Ruimte.gat(F); Snd.music('finale'); let win = null; const solo = G.T.length === 1, Q = draw('waar', 16); let nr = 0; G.T.forEach(t => t.laatst = 0);
  for (const [v, ok, uit] of Q) { nr++; const leeft = G.T.filter(t => !t.dood); screen(`<div class="arv"><h2 class="q">${esc(v)}</h2>${KLOK}<div class="wn"><span class="w">Waar</span><span class="n">Niet waar</span></div><p class="weet"></p></div>`); lees(v); const { A, at } = await vraagAllen({ type: 'ans', time: 11, wie: p => teamOf(p) && !teamOf(p).dood, view: () => ({ v: 'waar', q: v }), check: (p, m) => m.i === 1 ? true : m.i === 0 ? false : undefined });
    document.querySelector(ok ? '.w' : '.n').classList.add('ja'); document.querySelector(ok ? '.n' : '.w').classList.add('nee'); $('.weet').textContent = uit; $('.klok').style.visibility = 'hidden'; let snel = null, sb = 1e9; const D = {}; for (const t of leeft) { const L = inTeam(t).filter(p => p.on || A[p.id] !== undefined), r = L.filter(p => A[p.id] === ok), f = L.length ? r.length / L.length : 0; D[t.id] = 15 * f - 6 * (1 - f); const s = r.reduce((x, p) => x + at[p.id], 0) / (r.length || 1); if (f === 1 && s < sb) { sb = s; snel = t; } } if (snel && !solo) D[snel.id] += 4; const oud = Math.max(...leeft.map(t => t.pos)); leeft.forEach(t => t.pos = Math.min(104, t.pos + D[t.id])); F.gat += 5 + nr * 1.1; Object.values(D).some(x => x > 0) ? Snd.boost() : Snd.bad();
    show(p => { const t = teamOf(p) || {}; return t.dood ? { v: 'wacht', title: 'Opgeslokt!', sub: 'Juich voor wie nog vliegt' } : { v: 'uitslag', ok: A[p.id] === ok, title: A[p.id] === ok ? 'Juist!' : 'Fout!', sub: uit }; }); await wait(1800); const weg = leeft.filter(t => t.pos <= F.gat), top = Math.max(...leeft.map(t => t.pos)); if (weg.length && weg.length === leeft.length && !solo) weg.splice(weg.findIndex(t => t.pos === top), 1); weg.forEach(t => { t.dood = true; t.laatst = nr; }); if (weg.length) { Snd.boem(); $('.weet').textContent = weg.map(t => t.name).join(' en ') + (weg.length > 1 ? ' worden' : ' wordt') + ' opgeslokt!'; online().filter(p => teamOf(p) && teamOf(p).dood && weg.includes(teamOf(p))).forEach(p => send(p, { t: 'raak' })); } await wait(1900);
    const over = G.T.filter(t => !t.dood); if (over.some(t => t.pos >= 100)) { win = over.sort((a, b) => b.pos - a.pos)[0]; break; } if (over.length <= (solo ? 0 : 1)) { win = over[0] || null; break; } }
  const L = [...G.T].sort((a, b) => (b === win) - (a === win) || (a.dood ? 1 : 0) - (b.dood ? 1 : 0) || b.laatst - a.laatst || b.pos - a.pos); G.fin = { L, gered: solo ? !!win && !win.dood : true }; await wait(700); document.body.classList.remove('vol', 'fin'); G.on = {};
}
async function einde() {
  G.phase = 'eind'; const { L, gered } = G.fin || { L: [...G.T].sort((a, b) => b.sec - a.sec), gered: true }, w = L[0]; let again = null; document.body.className = 'r0'; Ruimte.planeet(0); desks(); hush(); Snd.music(null); Snd.fanfare(); G.on.opnieuw = p => { if (captain() === p) again = 1; };
  show(p => ({ v: 'einde', win: p.team === w.id && gered, title: p.team === w.id ? (gered ? 'Gewonnen!' : 'Opgeslokt!') : `${L.findIndex(t => t.id === p.team) + 1}e plaats`, sub: gered ? `${w.name} haalde de gouden ster` : 'Zo dichtbij! Nog eens proberen?' }));
  screen(`<div class="ri"><h1>${gered ? esc(w.name) + ' wint!' : 'Het gat was sneller!'}</h1><div class="podium">${[1, 0, 2].filter(i => L[i]).map(i => `<div class="tree" style="--c:${L[i].color}"><div class="crew">${inTeam(L[i]).map(p => avatar(p.av)).join('')}</div><div class="blok" style="height:${[17, 13, 10][i]}rem"><b>${i + 1}</b>${esc(L[i].name)}</div></div>`).join('')}</div><button class="big wit" id="nog">Nog een keer</button></div>`);
  $('#nog').onclick = () => again = 1; try { sessionStorage.removeItem(SAVE); } catch {} confetti(260); const c = setInterval(() => confetti(90), 2500); await say(gered ? `${w.name} ontsnapt uit het zwarte gat! Applaus voor iedereen!` : 'Oei, opgeslokt! Maar wat een avontuur!', { stil: true }); hush(); Snd.music('lobby'); await new Promise(r => { const h = setInterval(() => { if (again) { clearInterval(h); r(); } }, 200); }); clearInterval(c); G.on = {}; G.fin = null;
}
const kort = () => G.len === 'kort';
const RONDES = [rSlijm, rLamp, rLieg, rSchat, rTeken, rArena, rGat];

/* ---------- opstart ---------- */
const nieuweCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPRSTUVWXYZ'[rnd(23)]).join('');
function connect() { net = NetHost(G.code, onMsg, s => { if (s === 'fout' && G.phase === 'lobby') $('.hint').textContent = 'Geen verbinding. Controleer het internet van dit scherm.'; }); }
async function game(resume) {
  connect(); for (;;) {
    if (!resume) await lobby(); else { G.phase = 'spel'; desks(); screen('<h2 class="q">We vliegen verder waar we waren…</h2>'); await wait(6000, { until: () => online().length >= G.order.length }); }
    resume = false; $('#kode').hidden = false; $('#kode').innerHTML = `Later meedoen? Code <b>${G.code}</b>`; $('#bpauze').hidden = false; desks();
    if (G.round === 0) { waitView('Daar gaan we!'); screen(`<div class="logo">${logo()}</div>`); await say('Welkom aan boord! Ik ben Zorp, jullie kapitein. We reizen langs zeven planeten. Verzamel op elke planeet zoveel mogelijk sterren, want op het einde wacht het zwarte gat!', { hold: 400 }); }
    for (; G.round < RONDES.length; G.round++) { G.phase = 'spel'; save(); await RONDES[G.round](); G.on = {}; if ([1, 3, 5].includes(G.round)) await between(); }
    await einde();
  }
}
const logo = () => 'Planeet Paniek'.split(' ').map((w, j) => `<div>${[...w].map((c, i) => `<span style="--i:${i + j * 4}">${c}</span>`).join('')}</div>`).join('');
let old = null; try { old = JSON.parse(sessionStorage.getItem(SAVE)); } catch {} Ruimte.planeet(0, true);
screen(`<div class="logo">${logo()}</div><p class="lead2">De ruimtequiz voor teams. Geen quizmaster nodig!</p><button class="big" id="go">Start de reis</button>${old ? '<button class="big wit" id="door">Verder met het vorige spel</button>' : ''}`);
const kick = r => { Snd.init(); try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); } catch {} try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch {} if (r) { Object.assign(G, old); Object.values(G.P).forEach(p => { p.on = false; }); } else G.code = nieuweCode(); game(r); };
$('#go').onclick = () => kick(false); if (old) $('#door').onclick = () => kick(true);
document.addEventListener('visibilitychange', () => { if (!document.hidden && G.phase !== 'start') { try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch {} } });
const setPause = v => { paused = v; $('#pauze').hidden = !v; if (window.speechSynthesis) v ? speechSynthesis.pause() : speechSynthesis.resume(); if (Snd.ctx) v ? Snd.ctx.suspend() : Snd.ctx.resume(); };
$('#bpauze').onclick = () => setPause(true); $('#verder').onclick = () => setPause(false);
$('#bgeluid').onclick = e => { G.muted = Snd.muted = !G.muted; e.target.textContent = G.muted ? 'Geluid uit' : 'Geluid aan'; if (G.muted && window.speechSynthesis) speechSynthesis.cancel(); };
$('#bvol').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
addEventListener('keydown', e => { if (e.key === 'p' && G.phase !== 'start') setPause(!paused); if (e.key === 'ArrowRight' && skip) skip(); });
