// Spookhotel Middernacht: de tv is de baas. Zij bewaart alles, stelt de vragen en stuurt elke telefoon.
const KL = ['#ffc45c', '#ff7a6b', '#4ecbe8', '#7fe08a', '#ff93cf', '#b99bff'], OPT = ['#ffc45c', '#4ecbe8', '#ff7a6b', '#b99bff'];
const SPEED = window.BR_CONFIG.speed || 1, SAVE = 'spookhotel-spel', main = $('#main');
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


/* ---------- geluid van het hotel ---------- */
Snd.deur = () => { Snd.note(90, 0, .5, 'sawtooth', .16, 60); Snd.noise(.35, .2, .6, 260); };
Snd.ding = () => { Snd.note(1319, 0, 1.1, 'sine', .4); Snd.note(1047, .28, 1.3, 'sine', .4); };
Snd.donder = () => { Snd.noise(.2, 1.8, .55, 110); Snd.noise(.5, 1.2, .3, 70); };
Snd.boe = () => { Snd.note(230, 0, .7, 'sawtooth', .32, 95); Snd.note(345, 0, .7, 'triangle', .4, 140); Snd.noise(0, .5, .7, 500); };
Snd.sleutel = () => { [2100, 2700, 2350].forEach((f, i) => Snd.note(f, i * .05, .18, 'triangle', .2)); Snd.noise(0, .08, .3, 5000); };
const hz = m => 440 * 2 ** ((m - 69) / 12);
Snd.piano = (m, d) => { const f = hz(m); Snd.note(f, 0, Math.max(.5, d * 1.3), 'triangle', .55); Snd.note(f * 2, 0, .45, 'sine', .2); Snd.note(f * 3.01, 0, .16, 'sine', .08); };
Snd.music = kind => { // spookwals met orgel, bas en een zingende zaag
  clearInterval(Snd.timer); Snd.timer = null; if (!kind || !Snd.ctx) return;
  const S = { lobby: [104, 3, [0, 5, 7, 0], .9], denk: [92, 3, [0, 0, 8, 7], .6], race: [150, 4, [0, 0, 5, 7], 1], finale: [138, 4, [0, 1, 0, 8], 1] }[kind], [bpm, n, akk, v] = S, st = 60 / bpm / 2, h = k => 110 * 2 ** (k / 12), mel = [12, 15, 19, 18, 19, 15, 14, 11, 12, 15, 20, 19, 17, 14, 11, 12]; let i = 0, next = Snd.ctx.currentTime + .1;
  Snd.timer = setInterval(() => { while (next < Snd.ctx.currentTime + .25) { const t = next - Snd.ctx.currentTime, b = i % (n * 2), m = Math.floor(i / (n * 2)), a = akk[m % 4];
    if (b === 0) { Snd.note(h(a - 12), t, st * 2.4, 'triangle', 1.1 * v, 0, Snd.mus); Snd.note(70, t, .16, 'sine', v, 40, Snd.mus); } else if (b % 2 === 0) { for (const q of [0, 3, 7]) Snd.note(h(a + 12 + q), t, st * .8, 'square', .09 * v, 0, Snd.mus); Snd.noise(t, .05, .25, 6000, Snd.mus); }
    if (kind === 'race' && b % 2) Snd.note(h(a), t, st * .6, 'triangle', .6, 0, Snd.mus); if (m % 8 < 6 && (b % 2 === 0 || kind === 'finale')) { const q = mel[(m * n + Math.floor(b / 2)) % 16] + (a === 8 ? 0 : a > 6 ? -1 : 0); Snd.note(h(q + 12), t, st * 1.7, 'sine', .34 * v, 0, Snd.mus); Snd.note(h(q + 12) * 1.006, t, st * 1.7, 'triangle', .14 * v, 0, Snd.mus); } i++; next += st; } }, 80);
};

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
const NAMEN = ['Kelderkoks', 'Zolderzombies', 'Team Boe', 'De Pompoenen', 'Vleermuisbende', 'Griezelgasten', 'Lakenlopers', 'Mummiemakkers', 'Spinnenkoppen', 'Kamer Dertien', 'De Nachtportiers', 'De Piepende Trap', 'Weerwolfjes', 'Grafgravers', 'Skelettenclub', 'Heksensoep', 'Dracula\'s Duiven', 'Kaarsenblazers', 'Giechelgeesten', 'De Bange Butlers', 'Slappe Spoken', 'Kille Killerkippen'];
const autoNaam = () => shuffle(NAMEN.filter(n => !G.T.some(t => t.name === n)))[0];
// pas als iedereen binnen is, verdeelt de tv de teams
function verdeel() { const L = shuffle(online()), n = clamp(G.aantal || clamp(Math.round(L.length / 3), 2, 4), 1, Math.min(6, L.length)); G.T = []; for (const p of Object.values(G.P)) p.team = null; for (let i = 0; i < n; i++) G.T.push({ id: 't' + i + rnd(1e6), name: autoNaam(), color: KL[i], sec: 0, hoog: 0 }); L.forEach((p, i) => p.team = G.T[i % n].id); return L; }
const changed = () => { if (G.phase === 'lobby') { drawLobby(); online().forEach(push); save(); } else desks(); };
function onMsg(id, m) {
  let p = G.P[id]; if (!m || typeof m !== 'object') return;
  if (m.t === 'hoi') {
    if (!p) { if (!m.name) return net.send(id, { t: 'ken-je-niet' }); if (G.order.length >= 24) { const weg = G.phase === 'lobby' && G.order.find(i => !G.P[i].on); if (!weg) return net.send(id, { t: 'vol' }); G.order.splice(G.order.indexOf(weg), 1); delete G.P[weg]; } p = G.P[id] = { id, team: null }; G.order.push(id); Snd.sleutel(); }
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
  $('#desks').innerHTML = G.phase !== 'spel' ? '' : G.T.map((t, i) => `<div class="kamer ${t.sec === lead && lead > 0 && G.T.length > 1 ? 'lead' : ''}" id="${t.id}" style="--c:${t.color};--i:${i}"><div class="boog"><div class="crew">${inTeam(t).map(p => avatar(p.av, p.on ? '' : 'off')).join('')}</div></div><div class="plaat"><b class="sec">${Math.round(t.sec)}</b><span class="tn">${esc(t.name)}</span></div></div>`).join('');
}
function add(t, n) { n = Math.round(n); if (!n) return; const a = t.sec; t.sec = Math.max(0, t.sec + n); const d = document.getElementById(t.id); if (!d) return; const s = d.querySelector('.sec'), t0 = performance.now(), b = t.sec, f = now => { const k = Math.min(1, (now - t0) / 700); s.textContent = Math.round(a + (b - a) * k); if (k < 1 && s.isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f); const e = document.createElement('div'); e.className = 'plus' + (n < 0 ? ' min' : ''); e.textContent = (n > 0 ? '+' : '−') + Math.abs(n); d.append(e); setTimeout(() => e.remove(), 1800); const L = Math.max(...G.T.map(x => x.sec)); G.T.forEach(x => { const q = document.getElementById(x.id); q && q.classList.toggle('lead', x.sec === L && G.T.length > 1); }); }
const mark = t => { const d = document.getElementById(t.id); d && d.classList.add('klaar'); };
const unmark = () => document.querySelectorAll('.klaar').forEach(d => d.classList.remove('klaar'));
function throwAv(p) { if (Date.now() - (p.thr || 0) < 500 || document.body.classList.contains('vol')) return; p.thr = Date.now(); const d = document.createElement('div'); d.className = 'gooi'; d.style.left = 10 + rnd(80) + '%'; d.style.setProperty('--x', rnd(40) - 20 + 'vw'); d.style.setProperty('--r', rnd(900) - 450 + 'deg'); d.innerHTML = avatar(p.av); document.body.append(d); Snd.boing(); setTimeout(() => d.remove(), 2700); }
let bits = []; function confetti(n = 160) { const c = $('#conf'), g = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight; for (let i = 0; i < n; i++) bits.push({ x: Math.random() * c.width, y: -Math.random() * c.height * .6, v: 2 + Math.random() * 4, w: 8 + Math.random() * 12, a: Math.random() * 6, c: [...KL, '#fff', '#ff5a4e'][rnd(8)] }); if (bits.length > n) return; const f = () => { g.clearRect(0, 0, c.width, c.height); bits = bits.filter(b => b.y < c.height + 20); for (const b of bits) { b.y += b.v; b.a += .08; b.x += Math.sin(b.a); g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; g.fillRect(-b.w / 2, -b.w / 3 * Math.cos(b.a), b.w, b.w * .66 * Math.cos(b.a)); g.restore(); } if (bits.length) requestAnimationFrame(f); }; f(); }
function draw(kind, n) { const all = VRAGEN[kind], key = 'sh-gezien-' + kind; let seen = []; try { seen = JSON.parse(localStorage.getItem(key)) || []; } catch {} let free = all.map((_, i) => i).filter(i => !seen.includes(i)); if (free.length < n) { const extra = shuffle(all.map((_, i) => i).filter(i => !free.includes(i))); seen = []; free = [...shuffle(free), ...extra].slice(0, n); } else free = shuffle(free).slice(0, n); try { localStorage.setItem(key, JSON.stringify([...seen, ...free])); } catch {} return free.map(i => all[i]); }
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify({ tijd: Date.now(), code: G.code, P: G.P, order: G.order, T: G.T, len: G.len, aantal: G.aantal, round: G.round, sub: G.sub, phase: G.phase, fin: G.fin, muted: G.muted })); } catch {} };

/* ---------- inchecken ---------- */
const joinUrl = () => new URL('../speel/', location.href).href.split(/[?#]/)[0];
function qr(txt) { const q = window.qrcode(0, 'M'); q.addData(txt); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
function drawLobby() {
  const L = online(), n = L.length;
  if (!$('.lob')) { screen(`<div class="lob"><div class="card join">${qr(joinUrl() + '?code=' + G.code)}<p>Scan, of surf naar</p><p class="url">${esc(joinUrl().replace(/^https?:\/\//, ''))}</p><div class="code">${G.code}</div></div><div class="balie"><p class="hint" role="status"></p><div class="inst"><span>Teams</span><div data-k="aantal">${[0, 2, 3, 4, 5, 6].map(i => `<button data-v="${i}">${i || 'Auto'}</button>`).join('')}</div><span>Duur</span><div data-k="len"><button data-v="kort">Kort</button><button data-v="normaal">Lang</button></div></div><button class="big" id="stv">Verdeel de sleutels!</button></div></div>`);
    $('.inst').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const k = b.parentNode.dataset.k; G[k] = k === 'len' ? b.dataset.v : +b.dataset.v; Snd.pop(); changed(); }; $('#stv').onclick = () => ready() && G.on.start && G.on.start(); }
  document.querySelectorAll('.inst [data-v]').forEach(b => b.classList.toggle('aan', b.dataset.v === String(G[b.parentNode.dataset.k]))); $('#stv').disabled = !n; $('.hint').innerHTML = !n ? 'Pak je iPhone of iPad en check in!' : `<b>${n}</b> ${n === 1 ? 'gast is' : 'gasten zijn'} ingecheckt. ${Hotel.ok ? 'Is iedereen er?' : esc(L.map(p => p.name).join(', '))}`; Hotel.gasten(L);
}
async function lobby() {
  G.phase = 'lobby'; G.T = []; G.sub = null; G.fin = null; G.round = 0; for (const p of Object.values(G.P)) p.team = null; document.body.className = 'r0 buiten'; Hotel.toon(0); hush(); desks(); drawLobby(); online().forEach(push); Snd.music('lobby'); $('#kode').hidden = $('#bpauze').hidden = true; save();
  await new Promise(r => G.on.start = r); G.on = {};
}
// de tv trekt de teams: namen draaien, en gast na gast vliegt naar zijn kamer
async function sleutels() {
  G.phase = 'trek'; const L = verdeel(), klaar = new Set(); G.round = 0; save(); G.phase = 'trek'; Snd.music(null); Snd.donder(); Hotel.toon(1, null, online()); document.body.className = 'r1';
  show(p => p.toe || klaar.has(p.id) ? { v: 'sleutel', name: (teamOf(p) || {}).name, met: inTeam(teamOf(p) || {}).map(q => ({ name: q.name, av: q.av })) } : { v: 'wacht', title: 'Even spannend…', sub: 'De tv verdeelt de kamersleutels' });
  screen(`<h1 class="kop">De sleutels worden verdeeld</h1><div class="pool">${L.map((p, i) => `<div class="gast" id="g-${p.id}" style="--i:${i}">${avatar(p.av)}<span>${esc(p.name)}</span></div>`).join('')}</div><div class="kamers" style="--n:${G.T.length}">${G.T.map((t, i) => `<div class="deur" id="d-${t.id}" style="--c:${t.color};--i:${i}"><small>Kamer ${(i + 1) * 100 + 13}</small><h2>?</h2><div class="in"></div></div>`).join('')}</div>`); await wait(900);
  for (const t of G.T) { const h = $(`#d-${t.id} h2`); for (let i = 0; i < 9; i++) { h.textContent = NAMEN[rnd(NAMEN.length)]; Snd.tick(); await wait(55 + i * 12); } h.textContent = t.name; h.parentNode.classList.add('vast'); Snd.ding(); await wait(350); }
  const pauze = clamp(6500 / L.length, 260, 900);
  for (const p of L) {
    const g = document.getElementById('g-' + p.id), d = $(`#d-${p.team} .in`); if (!g || !d) continue; g.classList.add('kies'); Snd.tock(); await wait(pauze * .45); const a = g.getBoundingClientRect(); g.classList.remove('kies'); d.append(g); const b = g.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top, s = a.width / b.width;
    g.animate([{ transform: `translate(${dx}px,${dy}px) scale(${s})` }, { transform: `translate(${dx * .5}px,${dy * .5 - innerHeight * .16}px) scale(${s * 1.35}) rotate(${dx > 0 ? -200 : 200}deg)`, offset: .5 }, { transform: 'scale(1.25,.7)', offset: .92 }, { transform: 'none' }], { duration: 620 / SPEED, easing: 'cubic-bezier(.4,0,.5,1)' }); Snd.whoosh(); await wait(pauze * .55 + 60); setTimeout(() => { Snd.sleutel(); d.parentNode.classList.remove('bons'); void d.offsetWidth; d.parentNode.classList.add('bons'); }, 480 / SPEED); klaar.add(p.id); push(p); }
  L.forEach(p => klaar.add(p.id)); await wait(700); online().forEach(push); $('.kop').textContent = 'Zoek je team en ga samen zitten!'; Snd.fanfare(); confetti(180); await say('Zoek je teamgenoten en ga samen zitten. Ik wacht even!', { stil: true }); await wait(4500, { can: true }); hush(); for (const p of Object.values(G.P)) p.toe = false; G.phase = 'spel';
}

/* ---------- lift, uitleg, tussenstand ---------- */
const VERD = ['Lobby', 'Eetzaal', 'Galerij', 'Muziekzaal', 'Badhuis', 'Zolder', 'Deurenkamer', 'Dak'];
async function lift(nr, titel, data) {
  const L = $('#lift'), W = $('#wijzer'); Snd.music(null); hush(); waitView(titel, 'Lees de uitleg op de tv'); W.style.setProperty('--h', -78 + (nr - 1) * 22.3 + 'deg'); $('#verd').textContent = VERD[nr - 1]; L.classList.add('dicht'); Snd.deur(); await wait(650); main.innerHTML = ''; document.body.className = 'r' + nr + (nr === 7 ? ' buiten' : ''); Hotel.toon(nr, data, online()); L.classList.add('rijdt'); W.style.setProperty('--h', -78 + nr * 22.3 + 'deg'); Snd.note(70, 0, 1.1, 'sawtooth', .14, 120); await wait(1000); $('#verd').textContent = VERD[nr]; Snd.ding(); L.classList.remove('rijdt'); await wait(350); L.classList.remove('dicht'); Snd.deur(); desks();
}
async function intro(nr, titel, uitleg, data) {
  await lift(nr, titel, data); screen(`<div class="ri"><span class="nr">${nr === 7 ? 'De finale' : 'Verdieping ' + nr + ' van 7'}</span><h1>${titel}</h1><p>${uitleg}</p><b class="tel5">5</b></div>`); await wait(350); $('#bot').classList.add('stil', 'praat'); $('#bot').classList.remove('weg'); lees(uitleg); const n = $('.tel5'); let al = 5;
  await wait(5000, { can: true, tick: f => { const k = Math.max(1, Math.ceil(5 * f)); if (k !== al) { al = k; n.textContent = k; n.classList.remove('klop'); void n.offsetWidth; n.classList.add('klop'); Snd.tick(); } } }); if (window.speechSynthesis) speechSynthesis.cancel(); $('#bot').classList.remove('praat'); hush();
}
// een ronde onthoudt bij welke vraag we zijn, zodat herladen niets kwijtspeelt
async function ronde(maak, start) { if (!G.sub || G.sub.r !== G.round) { G.sub = { r: G.round, nr: 0, Q: maak() }; save(); } if (!G.sub.nr) await start(); else if (Hotel.nr !== G.round + 1) { document.body.className = 'r' + (G.round + 1) + (G.round === 6 ? ' buiten' : ''); Hotel.toon(G.round + 1, G.round === 6 ? torenData() : null, online()); desks(); } return G.sub; }
const gedaan = S => { S.nr++; save(); };
async function between() { hush(); const L = [...G.T].sort((a, b) => b.sec - a.sec); if (L.length < 2) return; waitView('Tussenstand', `Op kop: ${L[0].name}`); const mx = Math.max(1, L[0].sec); screen(`<div class="stand"><h1 class="kop">Tussenstand</h1>${L.map((t, i) => `<div class="rij" style="--c:${t.color};--w:${34 + 66 * Math.max(0, t.sec) / mx}%;--i:${i}"><b>${i + 1}</b><i>${esc(t.name)}</i><em>${Math.round(t.sec)}</em></div>`).join('')}</div>`); await say(L[0].sec === L[1].sec ? `Griezelig spannend! ${L[0].name} en ${L[1].name} staan gelijk!` : `Op kop: ${L[0].name}, met ${Math.round(L[0].sec)} sleutels!`, { hold: 1500, stil: true }); hush(); }
const lees = txt => { if (voice && !G.muted && SPEED === 1) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt.replace(/___/g, 'piep')); u.voice = voice; u.lang = voice.lang; u.rate = 1.08; u.pitch = 1.25; speechSynthesis.speak(u); } };
const KLOK = '<div class="klok"><i></i></div>', later = (ms, o) => wait(ms, { can: true, ...o });
async function vraagAllen({ type, time, view, check, wie = () => true, tel = wie, tick }) {
  const key = 'k' + Date.now() + rnd(99), A = {}, at = {}; let left = time; const zie = p => ({ ...(wie(p) ? view(p) : { v: 'wacht', title: 'Even kijken', sub: 'Kijk naar de tv' }), key, left, time, klaar: A[p.id] !== undefined }); show(zie);
  G.on[type] = (p, m) => { if (m.key !== key || A[p.id] !== undefined || !wie(p)) return; const a = check(p, m); if (a === undefined) return; A[p.id] = a; at[p.id] = time - left; Snd.pop(); const t = teamOf(p); if (t && inTeam(t).filter(x => x.on && wie(x)).every(x => A[x.id] !== undefined)) mark(t); };
  const b = bar(); await wait(time * 1000, { tick: (f, l) => { left = l; b(f, l); tick && tick(f, l); }, until: () => { const L = online().filter(tel); return L.length && L.every(p => A[p.id] !== undefined); } }); delete G.on[type]; unmark(); return { A, at };
}
// punten per speler -> gemiddelde per team
function geef(pts) { const g = {}; for (const t of G.T) { const L = inTeam(t).filter(p => p.on || pts[p.id]); g[t.id] = L.length ? Math.round(L.reduce((s, p) => s + (pts[p.id] || 0), 0) / L.length) : 0; add(t, g[t.id]); } return g; }
const uitslag = (goed, g, sub) => show(p => ({ v: 'uitslag', ok: !!goed(p), title: goed(p) ? 'Juist!' : 'Helaas!', sub: goed(p) ? `Je team krijgt ${g[p.team] || 0} sleutels` : sub }));
const kort = () => G.len === 'kort', vlug = (at, tijd, hi, lo) => Math.round(hi - (hi - lo) * clamp(at / tijd, 0, 1));
const kaarten = (o, extra = '') => `<div class="opts ${extra}">${o.map((x, i) => `<div class="opt" style="--k:${OPT[i]};--i:${i}"><b>${'ABCD'[i]}</b>${esc(x)}<span class="wie"></span></div>`).join('')}</div>`;
function onthul(goed, keuze, badge) { const o = $('.opts'); o.classList.add('open'); [...o.children].forEach((d, i) => { d.classList.toggle('ja', i === goed); $$(d, '.wie').innerHTML = online().filter(p => keuze(p) === i).map(p => avatar(p.av, badge && badge(p) ? 'durfde' : '')).join(''); }); const k = $('.klok'); if (k) k.style.visibility = 'hidden'; }
const $$ = (d, s) => d.querySelector(s), nrs = (S, w) => `<span class="dub">${w} ${S.nr + 1} van ${S.Q.length}</span>`;

/* ---------- 1. durf je? ---------- */
async function rDurf() {
  const S = await ronde(() => draw('quiz', kort() ? 6 : 8).map(q => ({ q: q[0], o: shuffle(q.slice(1, 5)), a: q[1], w: q[5] })), () => intro(1, 'Durf je?', 'Kies het juiste antwoord. Heel zeker? Zet DURF aan voor dubbele sleutels. Maar fout is min vijf!')); Snd.music('denk');
  while (S.nr < S.Q.length) {
    const { q, o, a, w } = S.Q[S.nr], goed = o.indexOf(a), tijd = 18; screen(`${nrs(S, 'Vraag')}<h2 class="q">${esc(q)}</h2>${kaarten(o)}${KLOK}<p class="weet"></p>`); lees(q);
    const { A, at } = await vraagAllen({ type: 'ans', time: tijd, view: () => ({ v: 'mc', q, opts: o, durf: true }), check: (p, m) => m.i >= 0 && m.i < 4 ? { i: +m.i, d: !!m.d } : undefined }); const pts = {}; for (const p of online()) { const x = A[p.id]; if (!x) continue; if (x.i === goed) pts[p.id] = vlug(at[p.id], tijd, 15, 8) * (x.d ? 2 : 1); else if (x.d) pts[p.id] = -5; }
    onthul(goed, p => A[p.id] && A[p.id].i, p => A[p.id].d); $('.weet').textContent = w; const g = geef(pts), ok = p => pts[p.id] > 0; gedaan(S); online().some(ok) ? Snd.good() : Snd.bad(); uitslag(ok, g, `Het was: ${a}`); await later(4600);
  }
}

/* ---------- 2. behekst schilderij ---------- */
const laad = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
function heks(cv, img, soort) { // k = 1 volledig behekst, 0 = gewone foto
  const W = cv.width, H = cv.height, g = cv.getContext('2d'), mk = () => Object.assign(document.createElement('canvas'), { width: W, height: H }), B = mk(), b = B.getContext('2d'), M = mk(), m = M.getContext('2d'), s = Math.max(W / img.width, H / img.height), f = Math.min(W / img.width, H / img.height);
  b.filter = 'blur(26px) brightness(.55)'; b.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s); b.filter = 'none'; b.drawImage(img, (W - img.width * f) / 2, (H - img.height * f) / 2, img.width * f, img.height * f);
  const X = 8, Y = 5, n = X * Y, pos = shuffle([...Array(n).keys()]), orde = shuffle([...Array(n).keys()]); let vast = 0;
  return (k, t) => { if (k <= 0) return g.drawImage(B, 0, 0);
    if (soort === 0) { const q = Math.max(1, 70 * k ** 1.7), w = Math.max(4, Math.round(W / q)), h = Math.max(3, Math.round(H / q)); m.imageSmoothingEnabled = true; m.drawImage(B, 0, 0, w, h); g.imageSmoothingEnabled = false; g.drawImage(M, 0, 0, w, h, 0, 0, W, H); g.imageSmoothingEnabled = true; }
    else if (soort === 1) { const a = 190 * k ** 1.3; m.fillStyle = '#0b0614'; m.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 3) { const d = Math.sin(y * .021 + t * 1.7) * a + Math.sin(y * .067 - t * 2.3) * a * .45; m.drawImage(B, 0, y, W, 3, d, y, W, 3); m.drawImage(B, 0, y, W, 3, d + (d > 0 ? -W : W), y, W, 3); } for (let x = 0; x < W; x += 4) g.drawImage(M, x, 0, 4, H, x, Math.sin(x * .017 + t * 1.3) * a * .5, 4, H + 1); }
    else { const w = W / X, h = H / Y, moet = Math.floor((1 - k) * n * .95); while (vast < moet) { const v = orde[vast++], j = pos.indexOf(v); pos[j] = pos[v]; pos[v] = v; Snd.tick(); } g.fillStyle = '#0b0614'; g.fillRect(0, 0, W, H); for (let i = 0; i < n; i++) { const q = pos[i], u = q === i ? 0 : 2; g.drawImage(B, (q % X) * w, Math.floor(q / X) * h, w, h, (i % X) * w + u, Math.floor(i / X) * h + u, w - u * 2, h - u * 2); } } };
}
async function rFoto() {
  const S = await ronde(() => { VRAGEN.foto = window.FOTOS; return draw('foto', kort() ? 5 : 7).map((f, i) => ({ f: f[0], a: f[1], o: shuffle([f[1], ...shuffle(window.FOTOS.filter(x => x[1] !== f[1])).slice(0, 3).map(x => x[1])]), s: i % 3 })); }, () => intro(2, 'Behekst schilderij', 'Een spook heeft de foto’s behekst! Langzaam worden ze weer normaal. Hoe sneller je het ziet, hoe meer sleutels.')); Snd.music('denk');
  while (S.nr < S.Q.length) {
    const { f, a, o, s } = S.Q[S.nr], goed = o.indexOf(a), tijd = 20, img = await laad('../../media/' + f); if (!img) { gedaan(S); continue; } screen(`${nrs(S, 'Schilderij')}<div class="lijst"><canvas width="960" height="540"></canvas></div><p class="ant"></p>${KLOK}`); const teken = heks($('.lijst canvas'), img, s); teken(1, 0); let t = 0;
    const { A, at } = await vraagAllen({ type: 'ans', time: tijd, view: () => ({ v: 'mc', q: 'Wat staat er op het schilderij?', opts: o }), check: (p, m) => m.i >= 0 && m.i < 4 ? +m.i : undefined, tick: k => { t += .05; teken(Math.max(.02, k * 1.12 - .12), t); } }); teken(0, 0); $('.klok').style.visibility = 'hidden'; $('.lijst').classList.add('vrij'); $('.ant').textContent = a; Snd.sleutel(); const pts = {}; for (const p of online()) if (A[p.id] === goed) pts[p.id] = vlug(at[p.id], tijd, 20, 5); const g = geef(pts); gedaan(S); Object.keys(pts).length ? Snd.good() : Snd.bad(); uitslag(p => pts[p.id], g, `Het was: ${a}`); await later(3900);
  }
}

/* ---------- 3. spookpiano ---------- */
const TOON = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, midi = s => 12 * (+s.slice(-1) + 1) + TOON[s[0]] + (s[1] === '#' ? 1 : 0);
function lied(txt, bpm) { let t = 0; const L = []; for (const q of txt.split(' ')) { const [n, d = '1'] = q.split(':'), s = +d * 60 / bpm; if (n !== 'R') L.push([t, midi(n), s]); t += s; } return { L, duur: t + 1.1 }; }
function klavier() { let h = '', w = 0; for (let m = 48; m <= 84; m++) { const z = [1, 3, 6, 8, 10].includes(m % 12); if (z) h += `<i class="z" data-m="${m}" style="left:${w / 22 * 100}%"></i>`; else { h += `<i class="w" data-m="${m}" style="left:${w / 22 * 100}%"></i>`; w++; } } return `<div class="piano"><div class="noten"></div><div class="kast"><span></span><span></span></div><div class="toetsen">${h}</div></div>`; }
function toets(m, d) { while (m < 48) m += 12; while (m > 84) m -= 12; const k = $(`[data-m="${m}"]`); if (!k) return; k.classList.add('aan'); setTimeout(() => k.classList.remove('aan'), Math.max(110, d * 800) / SPEED); const n = document.createElement('b'); n.textContent = '♪♫♩'[rnd(3)]; n.style.left = k.style.left; n.style.color = OPT[m % 4]; $('.noten').append(n); setTimeout(() => n.remove(), 1700); }
async function rPiano() {
  const S = await ronde(() => draw('lied', kort() ? 5 : 7).map(l => ({ a: l[0], b: l[1], n: l[2], o: shuffle([l[0], ...shuffle(VRAGEN.lied.filter(x => x !== l)).slice(0, 3).map(x => x[0])]) })), () => intro(3, 'Spookpiano', 'De piano speelt vanzelf! Welk liedje hoor je? Herken jij het als eerste, dan krijg je de meeste sleutels.')); Snd.music(null);
  while (S.nr < S.Q.length) {
    const { a, b, n, o } = S.Q[S.nr], goed = o.indexOf(a), M = lied(n, b), tijd = 22; screen(`${nrs(S, 'Liedje')}${klavier()}${kaarten(o, 'smal')}${KLOK}`); await wait(600); let i = 0, basis = 0; const speel = f => { const t = tijd * (1 - f) - basis; while (i < M.L.length && M.L[i][0] <= t) { const [, m, d] = M.L[i++]; Snd.piano(m, d); toets(m, d); } if (t >= M.duur) { basis += M.duur; i = 0; } };
    const { A, at } = await vraagAllen({ type: 'ans', time: tijd, view: () => ({ v: 'mc', q: G.muted ? 'Zet het geluid van de tv aan!' : 'Welk liedje speelt de piano?', opts: o }), check: (p, m) => m.i >= 0 && m.i < 4 ? +m.i : undefined, tick: speel }); const pts = {}; for (const p of online()) if (A[p.id] === goed) pts[p.id] = vlug(at[p.id], tijd, 20, 5); onthul(goed, p => A[p.id]); const g = geef(pts); gedaan(S); Object.keys(pts).length ? Snd.good() : Snd.bad(); uitslag(p => pts[p.id], g, `Het was: ${a}`); await later(3600);
  }
}

/* ---------- 4. emoji-geesten ---------- */
async function rEmoji() {
  const S = await ronde(() => draw('emoji', kort() ? 6 : 8), () => intro(4, 'Emoji-geesten', 'De geesten praten alleen in emoji’s. Welke film of welk woord bedoelen ze? Typ zo snel als je kan!')); Snd.music('denk');
  while (S.nr < S.Q.length) {
    const [e, soort, a, ...ook] = S.Q[S.nr], tijd = 26, L = [...a].map((c, i) => ({ c, i, l: /\p{L}/u.test(c) })), hint = shuffle(L.filter(x => x.l).map(x => x.i)), toon = new Set(), max = Math.floor(hint.length * .55), teken = alles => { $('.letters').innerHTML = a.split(' ').reduce((h, w) => { const s = h.i; h.i += [...w].length + 1; h.t += `<span>${[...w].map((c, j) => /\p{L}/u.test(c) ? `<i class="${alles || toon.has(s + j) ? 'om' : ''}">${alles || toon.has(s + j) ? esc(c.toUpperCase()) : ''}</i>` : `<em>${esc(c)}</em>`).join('')}</span>`; return h; }, { i: 0, t: '' }).t; };
    screen(`<span class="dub">${esc(soort)} ${S.nr + 1} van ${S.Q.length}</span><div class="emo">${[...new Intl.Segmenter('nl', { granularity: 'grapheme' }).segment(e)].map((x, i) => `<span style="--i:${i}">${x.segment}</span>`).join('')}</div><div class="letters"></div>${KLOK}<div class="vinders"></div>`); teken(); let plaats = 0;
    const { A } = await vraagAllen({ type: 'raad', time: tijd, view: () => ({ v: 'typ', q: soort === 'Woord' ? 'Welk woord is dit?' : soort === 'Held' ? 'Welke held is dit?' : soort === 'Sprookje' ? 'Welk sprookje is dit?' : 'Welke film is dit?', emo: e }), check: (p, m) => { const ok = match(m.txt, [a, ...ook]); send(p, { t: 'tik', ok, txt: ok ? a : clean(m.txt, 30) }); if (!ok) return; plaats++; const v = document.createElement('div'); v.innerHTML = avatar(p.av) + `<span>${esc(p.name)}</span>`; $('.vinders').append(v); return plaats; }, tick: k => { const wil = Math.floor(clamp((1 - k - .3) / .7, 0, 1) * max); if (wil > toon.size) { while (toon.size < wil) toon.add(hint[toon.size]); teken(); } } }); teken(true); $('.klok').style.visibility = 'hidden'; const pts = {}; for (const p of online()) if (A[p.id]) pts[p.id] = Math.max(8, 22 - A[p.id] * 2); const g = geef(pts); gedaan(S); Object.keys(pts).length ? Snd.good() : Snd.bad(); uitslag(p => pts[p.id], g, `Het was: ${a}`); await later(3400);
  }
}

/* ---------- 5. de vloek ---------- */
async function rVloek() {
  const S = await ronde(() => draw('vloek', kort() ? 2 : 3).map(x => ({ t: x[0], L: x[1].split(',').map(y => y.split('/')) })), () => intro(5, 'De vloek', 'De vloek springt van team naar team. Typ een goed antwoord om hem door te geven, vóór de kaars dooft!'));
  while (S.nr < S.Q.length) {
    const { t: titel, L } = S.Q[S.nr], key = 'v' + Date.now(), op = new Set(), doen = G.T.filter(t => inTeam(t).some(p => p.on)); if (!doen.length) { await wait(2000); continue; } let wie = rnd(doen.length), goed = 0; const solo = doen.length === 1, tijd = 38 + rnd(24); Snd.music('race');
    screen(`${nrs(S, 'Vloek')}<h2 class="q">${esc(titel)}!</h2><div class="vloek"><div class="kaars"><i></i><b></b></div><div class="wieis"><p></p><h1></h1></div></div><div class="gezegd"></div>`);
    const nu = () => doen[wie], stuur = () => { const t = nu(); $('.wieis').style.setProperty('--c', t.color); $('.wieis p').textContent = 'De vloek is bij'; $('.wieis h1').textContent = t.name; document.querySelectorAll('.kamer').forEach(d => d.classList.toggle('vervloekt', d.id === t.id)); show(p => ({ v: 'vloek', key, q: titel, jij: p.team === t.id, wie: t.name, kl: t.color })); }; stuur();
    const zoek = txt => { const n = norm(txt); if (!n) return -1; let i = L.findIndex(w => w.some(x => norm(x) === n)); if (i < 0 && n.length > 4) i = L.findIndex(w => w.some(x => { const y = norm(x); return y.length > 4 && (lev(y, n) <= 1 || y + 'en' === n || y + 's' === n); })); return i; };
    G.on.raad = (p, m) => { if (m.key !== key) return; if (p.team !== nu().id) return send(p, { t: 'tik', ok: false, x: 'Nog niet jullie beurt!' }); const i = zoek(m.txt), w = clean(m.txt, 24); if (i < 0) { Snd.tick(); return send(p, { t: 'tik', ok: false, x: `"${w}" staat niet op de lijst` }); } if (op.has(i)) return send(p, { t: 'tik', ok: false, x: `${L[i][0]} is al gezegd!` }); op.add(i); goed++; send(p, { t: 'tik', ok: true, verder: true, x: `${L[i][0]} is goed!` }); add(nu(), 2); Snd.sleutel(); Snd.boing(); const d = document.createElement('span'); d.style.setProperty('--c', nu().color); d.textContent = L[i][0]; $('.gezegd').prepend(d); let k = 0; do wie = (wie + 1) % doen.length; while (!inTeam(nu()).some(q => q.on) && ++k < doen.length); stuur(); };
    let hart = 1; await wait(tijd * 1000, { tick: (f, l) => { $('.kaars').style.setProperty('--f', clamp(f * .85 + .15 * Math.random() * .3 + .08, 0, 1)); hart -= .05 * SPEED; if (hart <= 0) { hart = l < 8 ? .3 : l < 18 ? .6 : 1; Snd.note(70, 0, .12, 'sine', .7, 45); } $('.vloek').classList.toggle('bijna', l < 8); } }); delete G.on.raad; Snd.music(null); Snd.boe(); Snd.boem(); Hotel.schok(.6); $('.vloek').classList.add('uit'); const v = nu(); $('.wieis p').textContent = 'De kaars is uit!'; $('.wieis h1').textContent = solo ? `${goed} antwoorden!` : `Vervloekt: ${v.name}!`; if (!solo) { add(v, -8); doen.filter(t => t !== v).forEach(t => add(t, 10)); } gedaan(S); document.querySelectorAll('.vervloekt').forEach(d => d.classList.remove('vervloekt'));
    show(p => { const ok = solo || p.team !== v.id; return { v: 'uitslag', ok, title: ok ? 'Oef, gered!' : 'Vervloekt!', sub: solo ? `Jullie vonden er ${goed}` : ok ? 'Je team krijgt 10 sleutels' : 'Je team verliest 8 sleutels' }; }); await later(4800);
  }
}

/* ---------- 6. drie deuren ---------- */
async function rDeur() {
  const S = await ronde(() => draw('deur', kort() ? 6 : 8).map(q => ({ q: q[0], a: q[1], w: q[4], o: shuffle(q.slice(1, 4)) })), () => intro(6, 'Drie deuren', 'Achter één deur ligt de schat, achter de andere wacht een monster! Kies juist en bouw een reeks op.')); S.reeks = S.reeks || {};
  while (S.nr < S.Q.length) {
    const { q, a, w, o } = S.Q[S.nr], goed = o.indexOf(a), tijd = 17, L = online().filter(teamOf).map(p => ({ id: p.id, av: p.av, name: p.name, color: teamOf(p).color })); Hotel.gasten(L); Snd.music('denk'); document.body.classList.add('vol'); screen(`<div class="arv">${nrs(S, 'Deur')}<h2 class="q">${esc(q)}</h2>${KLOK}</div><div class="drie">${o.map((x, i) => `<div style="--k:${['#ffc45c', '#4ecbe8', '#ff7a6b'][i]}">${esc(x)}</div>`).join('')}</div><p class="weet arw"></p>`); lees(q);
    const { A } = await vraagAllen({ type: 'ans', time: tijd, view: () => ({ v: 'deur', q, opts: o }), check: (p, m) => m.i >= 0 && m.i < 3 ? +m.i : undefined }); $('.klok').style.visibility = 'hidden'; Snd.music(null); show(() => ({ v: 'wacht', title: 'Je staat voor de deur…', sub: 'Kijk naar de tv!' })); Hotel.kies(A); for (let i = 0; i < 6; i++) { Snd.note(90, i * .22, .1, 'sine', .7, 50); } await wait(1700);
    const D = document.querySelectorAll('.drie div'), fout = shuffle([0, 1, 2].filter(i => i !== goed)).sort((x, y) => Object.values(A).filter(k => k === x).length - Object.values(A).filter(k => k === y).length);
    for (const i of fout) { Hotel.open(i, false); D[i].classList.add('nee'); Snd.boe(); online().filter(p => A[p.id] === i).forEach(p => send(p, { t: 'boe' })); await wait(1300); } Hotel.open(goed, true); D[goed].classList.add('ja'); Snd.deur(); const pts = {}; for (const p of online()) { if (A[p.id] === goed) { S.reeks[p.id] = (S.reeks[p.id] || 0) + 1; pts[p.id] = 8 + 4 * Math.min(4, S.reeks[p.id] - 1); } else S.reeks[p.id] = 0; } Object.keys(pts).length ? Snd.good() : Snd.bad(); $('.weet').textContent = w; document.body.classList.remove('vol'); desks(); document.body.classList.add('laag'); const g = geef(pts); gedaan(S);
    show(p => ({ v: 'uitslag', ok: !!pts[p.id], title: pts[p.id] ? (S.reeks[p.id] > 1 ? `${S.reeks[p.id]} op een rij!` : 'De schat!') : 'BOE!', sub: pts[p.id] ? `Je team krijgt ${g[p.team] || 0} sleutels` : `Het was: ${a}` })); await later(4300); document.body.classList.remove('laag');
  }
}

/* ---------- 7. middernacht ---------- */
const torenData = () => G.T.map(t => Object.assign(t, { avs: inTeam(t).map(p => p.av) }));
const hoogtes = () => { $('.hoogtes').innerHTML = [...G.T].sort((a, b) => b.hoog - a.hoog || b.sec - a.sec).map(t => `<div style="--c:${t.color};--w:${t.hoog * 10}%"><span>${esc(t.name)}</span><b>${t.hoog >= 10 ? 'Dak!' : t.hoog}</b></div>`).join(''); };
async function rTop() {
  const S = await ronde(() => { const mx = Math.max(1, ...G.T.map(t => t.sec)); G.T.forEach(t => t.hoog = Math.max(0, Math.round(3 * t.sec / mx))); let vorig = -1; return Array.from({ length: 14 }, () => { let d; do d = rnd(VRAGEN.duo.length); while (d === vorig); vorig = d; const [z, P] = VRAGEN.duo[d], k = shuffle(Object.keys(P))[0]; return { q: z.replace('___', k), a: P[k], f: shuffle(Object.values(P).filter(x => x !== P[k])) }; }); }, () => intro(7, 'Middernacht', 'Iedereen in je team heeft andere antwoorden. Wie heeft het juiste? Roep, overleg en laat die drukken! Eerst boven wint.', torenData())); document.body.classList.add('vol'); Snd.music('finale');
  while (S.nr < S.Q.length && !G.T.some(t => t.hoog >= 10)) {
    const { q, a, f } = S.Q[S.nr], key = 'm' + Date.now(), tijd = 16, deel = {}, klaar = {}; let left = tijd, rang = 0; Hotel.klok(S.nr / S.Q.length);
    for (const t of G.T) { const L = shuffle(inTeam(t).filter(p => p.on)); if (!L.length) continue; const n = Math.min(f.length + 1, Math.max(4, L.length, Math.min(8, L.length * 2))), o = shuffle([a, ...f.slice(0, n - 1)]); L.forEach(p => deel[p.id] = []); o.forEach((x, i) => deel[L[i % L.length].id].push(x)); }
    screen(`<div class="top7"><span class="dub">Vraag ${S.nr + 1}</span><h2 class="q">${esc(q)}</h2>${KLOK}<p class="roep">Wie van jouw team heeft het antwoord?</p><p class="ant"></p><div class="hoogtes"></div></div>`); hoogtes(); lees(q);
    show(p => { const k = klaar[p.team]; return k ? { v: 'uitslag', ok: k.ok, title: k.ok ? 'Omhoog!' : 'Oei, omlaag!', sub: k.ok ? `${k.wie} had het!` : `${k.wie} drukte fout` } : { v: 'heb', key, q, opts: deel[p.id] || [], left, time: tijd }; });
    G.on.heb = (p, m) => { const t = teamOf(p), o = deel[p.id]; if (m.key !== key || !t || klaar[t.id] || !o || o[m.i] === undefined) return; const ok = o[m.i] === a; klaar[t.id] = { ok, wie: p.name }; if (ok) { t.hoog = Math.min(10, t.hoog + (rang++ ? 1 : 2)); Snd.boost(); } else { t.hoog = Math.max(0, t.hoog - 1); Hotel.tril(t.id); Snd.bad(); } inTeam(t).forEach(push); hoogtes(); };
    const b = bar(); await wait(tijd * 1000, { tick: (fr, l) => { left = l; b(fr, l); }, until: () => { const L = G.T.filter(t => inTeam(t).some(p => p.on)); return L.length && L.every(t => klaar[t.id]); } }); delete G.on.heb; $('.klok').style.visibility = 'hidden'; $('.roep').hidden = true; $('.ant').textContent = a; for (const t of G.T) if (!klaar[t.id]) klaar[t.id] = { ok: false, wie: 'Niemand' }; gedaan(S); show(p => { const k = klaar[p.team] || {}; return { v: 'uitslag', ok: k.ok, title: k.ok ? 'Omhoog!' : k.wie === 'Niemand' ? 'Te laat!' : 'Oei, omlaag!', sub: `Het was: ${a}` }; }); await wait(2500);
  }
  Hotel.klok(1); const L = [...G.T].sort((x, y) => y.hoog - x.hoog || y.sec - x.sec); G.fin = L.map(t => t.id); G.round = RONDES.length; save(); Snd.music(null); for (let i = 0; i < 3; i++) { Snd.note(196, 0, 1.6, 'sine', .7); Snd.note(392, 0, 1.2, 'triangle', .3); await wait(700); } G.on = {}; document.body.classList.remove('vol');
}
const RONDES = [rDurf, rFoto, rPiano, rEmoji, rVloek, rDeur, rTop];

/* ---------- einde ---------- */
async function einde() {
  G.phase = 'eind'; save(); $('#kode').hidden = true; const L = G.fin.map(i => G.T.find(t => t.id === i)).filter(Boolean), w = L[0]; let again = null; document.body.className = 'r0'; Hotel.toon(1, null, online()); desks(); hush(); Snd.fanfare(); G.on.opnieuw = p => { if (captain() === p) again = 1; }; $('#bpauze').hidden = true;
  show(p => ({ v: 'einde', win: p.team === w.id, title: p.team === w.id ? 'Gewonnen!' : `${L.findIndex(t => t.id === p.team) + 1}e plaats`, sub: `Winnaars: ${w.name}` }));
  screen(`<div class="ri"><h1>Winnaars: ${esc(w.name)}!</h1><div class="podium">${[1, 0, 2].filter(i => L[i]).map(i => `<div class="tree" style="--c:${L[i].color}"><div class="crew">${inTeam(L[i]).map(p => avatar(p.av)).join('')}</div><div class="blok" style="height:${[17, 13, 10][i]}rem"><b>${i + 1}</b>${esc(L[i].name)}</div></div>`).join('')}</div><button class="big" id="nog">Nog een nacht</button></div>`);
  $('#nog').onclick = () => again = 1; confetti(260); const c = setInterval(() => confetti(90), 2500); await say(`${w.name}, proficiat! Jullie mogen gratis blijven slapen. Voor altijd!`, { stil: true }); hush(); Snd.music('lobby'); await new Promise(r => { const h = setInterval(() => { if (again) { clearInterval(h); r(); } }, 200); }); clearInterval(c); G.on = {};
}
const nieuweCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPRSTUVWXYZ'[rnd(23)]).join('');
const wakker = () => { try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch {} };
function connect() { net = NetHost(G.code, onMsg, s => { const h = $('.hint'); if (s === 'fout' && h) h.textContent = 'Geen verbinding. Controleer het internet van dit scherm.'; }); }
async function game(resume) {
  connect(); wakker(); for (;;) {
    if (resume && G.phase !== 'lobby') { G.phase = 'spel'; document.body.className = 'r1'; Hotel.toon(1, null, Object.values(G.P)); desks(); screen(`<h1 class="kop">We spelen verder!</h1><p class="lead2">Even wachten op de gasten…</p>`); await wait(12000, { can: true, until: () => G.order.length && online().length >= G.aan }); }
    else { await lobby(); await sleutels(); } const door = resume; resume = false; $('#kode').hidden = false; $('#kode').innerHTML = `Later meedoen? Code <b>${G.code}</b>`; $('#bpauze').hidden = false; desks(); save();
    if (!G.round && !door) { waitView('Welkom!'); screen('<h1 class="kop reus">Welkom in Hotel Middernacht</h1>'); await say('Ik ben Boe, jullie liftjongen. Zeven verdiepingen, zeven rondes. Verzamel sleutels en wees vóór middernacht op het dak!', { hold: 300, stil: true }); }
    for (; G.round < RONDES.length; G.round++) { G.phase = 'spel'; save(); await RONDES[G.round](); G.on = {}; if ([1, 3, 5].includes(G.round)) { const r = G.round; G.sub = null; G.round++; save(); G.round = r; await between(); } }
    if (!G.fin) G.fin = [...G.T].sort((a, b) => b.sec - a.sec).map(t => t.id); await einde();
  }
}
let old = null; try { old = JSON.parse(localStorage.getItem(SAVE)); if (!old || Date.now() - old.tijd > 3 * 36e5 || !old.order.length) old = null; } catch {}
const beginscherm = () => { document.body.className = 'r0 buiten'; Hotel.toon(0); screen(`<div class="titel"><div class="logo"><span>Spookhotel</span><b>Middernacht</b></div><p class="lead2">De griezelquiz voor teams.<br>Geen quizmaster nodig!</p><button class="big" id="go">Open het hotel</button></div>`); $('#go').onclick = () => { Snd.init(); try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); } catch {} G.code = nieuweCode(); game(false); }; };
const klaarmaken = document.fonts ? Promise.race([Promise.all([document.fonts.load('40px Limelight'), document.fonts.load('800 40px Barlow')]), new Promise(r => setTimeout(r, 1500))]).catch(() => {}) : Promise.resolve();
klaarmaken.then(() => {
  if (!old) return beginscherm(); const { tijd, ...o } = old; G.aan = Object.values(o.P).filter(p => p.on).length; Object.assign(G, o); Snd.muted = G.muted; Object.values(G.P).forEach(p => { p.on = false; }); if (G.muted) $('#bgeluid').textContent = 'Geluid uit';
  // herladen: meteen verder. De browser wil één tik voor er weer geluid mag
  const h = $('#tikje'); h.hidden = false; const aan = () => { Snd.init(); h.hidden = true; if (G.phase === 'lobby') Snd.music('lobby'); removeEventListener('pointerdown', aan); removeEventListener('keydown', aan); }; addEventListener('pointerdown', aan); addEventListener('keydown', aan); game(true);
});
addEventListener('pagehide', () => { if (G.phase !== 'start') save(); net && net.close(); }); addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && G.phase !== 'start') wakker(); });
const setPause = v => { paused = v; $('#pauze').hidden = !v; if (window.speechSynthesis) v ? speechSynthesis.pause() : speechSynthesis.resume(); if (Snd.ctx) v ? Snd.ctx.suspend() : Snd.ctx.resume(); };
$('#bpauze').onclick = () => setPause(true); $('#verder').onclick = () => setPause(false); $('#stop').onclick = () => { G.phase = 'start'; try { localStorage.removeItem(SAVE); } catch {} location.reload(); };
$('#bgeluid').onclick = e => { G.muted = Snd.muted = !G.muted; e.target.textContent = G.muted ? 'Geluid uit' : 'Geluid aan'; if (G.muted && window.speechSynthesis) speechSynthesis.cancel(); };
$('#bvol').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
addEventListener('keydown', e => { if (e.key === 'p' && G.phase === 'spel') setPause(!paused); if (e.key === 'ArrowRight' && skip) skip(); });
