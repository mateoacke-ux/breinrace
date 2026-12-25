// De tv is de baas: zij bewaart de stand, stelt de vragen en stuurt elke telefoon wat die moet tonen.
const KL = ['#ffd31a', '#ff8a80', '#62d0ff', '#7be3a4', '#ffa3cf', '#c5a5ff'];
const OPT = ['#ffd31a', '#62d0ff', '#ff9d8a', '#c5a5ff'];
const SPEED = window.BR_CONFIG.speed || 1, SAVE = 'breinrace-tv', main = $('#main');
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
  if (voice && !G.muted && SPEED === 1) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt.replace(/×/g, 'maal')); u.voice = voice; u.lang = voice.lang; u.rate = 1.05; u.pitch = 1.15; u.onend = u.onerror = () => done = true; Snd.duck && Snd.ctx && Snd.duck(true); speechSynthesis.speak(u); await wait(min * 2 + 3000, { can, until: () => done }); if (!done) speechSynthesis.cancel(); Snd.ctx && Snd.duck(false); }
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
function newTeam(name) { const c = KL.find(c => !G.T.some(t => t.color === c)); if (!c) return null; const t = { id: 't' + Date.now() + rnd(999), name: clean(name, 18) || 'Team ' + (G.T.length + 1), color: c, sec: 60 }; G.T.push(t); return t; }
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, n);
const smallest = () => [...G.T].sort((a, b) => inTeam(a).length - inTeam(b).length)[0];
const changed = () => { if (G.phase === 'lobby') { drawLobby(); online().forEach(push); } else desks(); };

function onMsg(id, m) {
  let p = G.P[id]; if (!m || typeof m !== 'object') return;
  if (m.t === 'hoi') {
    if (!p) { if (!m.name) return net.send(id, { t: 'ken-je-niet' }); if (G.order.length >= 24) return net.send(id, { t: 'vol' }); p = G.P[id] = { id, team: null }; G.order.push(id); Snd.pop(); }
    if (m.name) { p.name = clean(m.name, 12) || 'Speler'; p.av = cleanAv(m.av); } const nw = !p.on; p.on = true; p.last = Date.now();
    if (G.phase !== 'lobby' && !teamOf(p)) { const t = smallest(); p.team = t && t.id; }
    send(p, { t: 'welkom' }); if (nw || G.phase === 'lobby') changed(); push(p); return;
  }
  if (!p) return net.send(id, { t: 'ken-je-niet' });
  p.last = Date.now(); if (!p.on) { p.on = true; changed(); push(p); }
  if (m.t === 'gooi') return throwAv(p);
  if (m.t === 'skip' && captain() === p && skip) return skip();
  if (G.phase === 'lobby') {
    if (m.t === 'nieuw') { if (p.team && inTeam(teamOf(p)).length === 1) { teamOf(p).name = clean(m.name, 18) || teamOf(p).name; } else { const t = newTeam(m.name); if (t) p.team = t.id; } }
    if (m.t === 'team' && G.T.some(t => t.id === m.id)) p.team = m.id;
    if (m.t === 'len' && captain() === p) G.len = m.len === 'kort' ? 'kort' : 'normaal';
    if (m.t === 'mix' && captain() === p) { const L = shuffle(online()), n = clamp(Math.round(L.length / 3), Math.min(2, L.length), 4); G.T = []; const NM = shuffle(['De Turbo\'s', 'Breinbrekers', 'Slimme Slakken', 'Team Taco', 'De Draken', 'Bananenbende', 'Kwakende Eenden', 'De Raketten']); for (let i = 0; i < n; i++) newTeam(NM[i]); L.forEach((q, i) => q.team = G.T[i % n].id); }
    if (m.t === 'start' && captain() === p && ready()) return G.on.start && G.on.start();
    tidy(); Snd.pop(); return changed();
  }
  if (G.on[m.t]) G.on[m.t](p, m);
}
setInterval(() => { for (const p of Object.values(G.P)) { if (!p.on) continue; send(p, { t: 'p' }); if (Date.now() - p.last > 9000) { p.on = false; changed(); } } }, 2000);

/* ---------- beeld ---------- */
function screen(html) { main.innerHTML = `<div class="panel">${html}</div>`; }
function desks() {
  const lead = Math.max(...G.T.map(t => t.sec)); $('#desks').style.setProperty('--n', G.T.length);
  $('#desks').innerHTML = G.phase === 'lobby' || G.phase === 'start' || G.phase === 'eind' ? '' : G.T.map(t => `<div class="desk ${t.sec === lead && G.T.length > 1 ? 'lead' : ''} ${t.dood ? 'dood' : ''}" id="${t.id}" style="--c:${t.color}"><div class="crew">${inTeam(t).map(p => avatar(p.av, p.on ? '' : 'off')).join('')}</div><div class="front"><b class="sec">${Math.round(t.sec)}</b><span class="tn">${esc(t.name)}</span></div></div>`).join('');
}
function add(t, n) { n = Math.round(n); if (!n) return; const a = t.sec; t.sec = Math.max(0, t.sec + n); const d = document.getElementById(t.id); if (!d) return; const s = d.querySelector('.sec'), t0 = performance.now(), b = t.sec, f = now => { const k = Math.min(1, (now - t0) / 700); s.textContent = Math.round(a + (b - a) * k); if (k < 1 && s.isConnected) requestAnimationFrame(f); }; if (G.phase !== 'finale') requestAnimationFrame(f); const e = document.createElement('div'); e.className = 'plus' + (n < 0 ? ' min' : ''); e.textContent = (n > 0 ? '+' : '−') + Math.abs(n); d.append(e); setTimeout(() => e.remove(), 1800); const L = Math.max(...G.T.map(x => x.sec)); G.T.forEach(x => { const q = document.getElementById(x.id); q && q.classList.toggle('lead', x.sec === L && G.T.length > 1); }); }
const mark = t => { const d = document.getElementById(t.id); d && d.classList.add('klaar'); };
const unmark = () => document.querySelectorAll('.klaar').forEach(d => d.classList.remove('klaar'));
function throwAv(p) { if (Date.now() - (p.thr || 0) < 500 || document.body.classList.contains('race')) return; p.thr = Date.now(); const d = document.createElement('div'); d.className = 'gooi'; d.style.left = 10 + rnd(80) + '%'; d.style.setProperty('--x', rnd(40) - 20 + 'vw'); d.style.setProperty('--r', rnd(900) - 450 + 'deg'); d.innerHTML = avatar(p.av); document.body.append(d); Snd.boing(); setTimeout(() => d.remove(), 2700); }
let bits = []; function confetti(n = 160) { const c = $('#conf'), g = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight; for (let i = 0; i < n; i++) bits.push({ x: Math.random() * c.width, y: -Math.random() * c.height * .6, v: 2 + Math.random() * 4, w: 8 + Math.random() * 12, a: Math.random() * 6, c: [...KL, '#fff', '#ff5a4e'][rnd(8)] }); if (bits.length > n) return; const f = () => { g.clearRect(0, 0, c.width, c.height); bits = bits.filter(b => b.y < c.height + 20); for (const b of bits) { b.y += b.v; b.a += .08; b.x += Math.sin(b.a); g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; g.fillRect(-b.w / 2, -b.w / 3 * Math.cos(b.a), b.w, b.w * .66 * Math.cos(b.a)); g.restore(); } if (bits.length) requestAnimationFrame(f); }; f(); }
// vragen die al geweest zijn, komen pas terug als alles op is
function draw(kind, n) { const all = VRAGEN[kind], key = 'br-gezien-' + kind; let seen = []; try { seen = JSON.parse(localStorage.getItem(key)) || []; } catch {} let free = all.map((_, i) => i).filter(i => !seen.includes(i)); if (free.length < n) { const extra = shuffle(all.map((_, i) => i).filter(i => !free.includes(i))); seen = []; free = [...shuffle(free), ...extra].slice(0, n); } else free = shuffle(free).slice(0, n); try { localStorage.setItem(key, JSON.stringify([...seen, ...free])); } catch {} return free.map(i => all[i]); }
const save = () => { try { sessionStorage.setItem(SAVE, JSON.stringify({ code: G.code, P: G.P, order: G.order, T: G.T, len: G.len, round: G.round })); } catch {} };

/* ---------- lobby ---------- */
const joinUrl = () => new URL('../speel/', location.href).href.split(/[?#]/)[0];
function qr(txt) { const q = window.qrcode(0, 'M'); q.addData(txt); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
function drawLobby() {
  const los = online().filter(p => !p.team), lid = p => `<div class="lid ${p.on ? '' : 'off'}">${avatar(p.av)}<span>${esc(p.name)}</span></div>`;
  if (!$('.lob')) screen(`<div class="lob"><div class="card join">${qr(joinUrl() + '?code=' + G.code)}<p>Scan, of surf naar</p><p class="url">${esc(joinUrl().replace(/^https?:\/\//, ''))}</p><div class="code">${G.code}</div></div><div><p class="hint d"></p><div class="teams"></div><div class="los"></div></div></div>`);
  const cap = captain(); $('.hint').textContent = !cap ? 'Pak je iPhone of iPad en doe mee!' : ready() ? `Iedereen klaar? ${cap.name} drukt op start!` : 'Maak een team of kies er een';
  $('.teams').innerHTML = G.T.map(t => `<div class="team" style="--c:${t.color}"><h2>${esc(t.name)}</h2>${inTeam(t).map(lid).join('')}</div>`).join(''); $('.los').innerHTML = los.map(lid).join('');
}
async function lobby() {
  G.phase = 'lobby'; document.body.className = 'r0'; hush(); desks(); drawLobby(); online().forEach(push); Snd.music('lobby'); $('#kode').hidden = true; $('#bpauze').hidden = true;
  await new Promise(r => G.on.start = r); G.on = {}; Snd.fanfare(); G.phase = 'spel'; G.round = 0; G.T.forEach(t => { t.sec = 60; t.dood = false; });
}
async function intro(nr, titel, uitleg) {
  Snd.music(null); Snd.whoosh(); document.body.className = 'r' + nr; hush(); desks(); waitView(titel, 'Luister naar de uitleg');
  screen(`<div class="ri panel"><span class="nr">${nr === 7 ? 'De finale' : 'Ronde ' + nr}</span><h1>${titel}</h1><p>${uitleg}</p></div>`); await wait(500); await say(uitleg, { hold: 900, stil: true }); hush(); $('#zeg').textContent = '';
}
async function between(txt) { hush(); const L = [...G.T].sort((a, b) => b.sec - a.sec); if (G.T.length < 2) return; waitView('Tussenstand', `${L[0].name} staat voor`); screen(`<div class="ri panel"><h1>Tussenstand</h1><div class="voort">${L.map((t, i) => `<span style="--c:${t.color}">${i + 1}. ${esc(t.name)}: ${Math.round(t.sec)} seconden</span>`).join('')}</div></div>`); await say(txt || (L[0].sec === L[1].sec ? `Wauw, ${L[0].name} en ${L[1].name} staan gelijk!` : `${L[0].name} staat voor met ${Math.round(L[0].sec)} seconden!`), { hold: 1200 }); hush(); }

/* ---------- meerkeuze ---------- */
async function mc(q, { base = 10, time = 16, kop = '', lees = true } = {}) {
  const [vraag, juist, ...rest] = q, weet = rest[3], opts = shuffle([juist, ...rest.slice(0, 3)]), good = opts.indexOf(juist), ans = {}, end = Date.now();
  screen(`${kop ? `<span class="dub">${kop}</span>` : ''}<h2 class="q">${esc(vraag)}</h2><div class="opts">${opts.map((o, i) => `<div class="opt" style="--k:${OPT[i]};--i:${i}"><b>${'ABCD'[i]}</b>${esc(o)}<span class="wie"></span></div>`).join('')}</div><div class="klok"><i></i></div><p class="weet"></p>`);
  const key = 'k' + Date.now(); let left = time; Snd.pop();
  show(p => ans[p.id] !== undefined ? { v: 'mc', key, q: vraag, opts, pick: ans[p.id], left, time } : { v: 'mc', key, q: vraag, opts, left, time });
  G.on.ans = (p, m) => { if (m.key !== key || ans[p.id] !== undefined || !(m.i >= 0 && m.i < 4)) return; ans[p.id] = m.i | 0; Snd.pop(); const t = teamOf(p); if (t && inTeam(t).filter(x => x.on).every(x => ans[x.id] !== undefined)) mark(t); };
  if (lees && voice && !G.muted && SPEED === 1) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(vraag.replace(/×/g, 'maal')); u.voice = voice; u.lang = voice.lang; u.rate = 1.08; u.pitch = 1.15; speechSynthesis.speak(u); }
  const b = bar(); await wait(time * 1000, { tick: (f, l) => { left = l; b(f, l); }, until: () => online().length && online().every(p => ans[p.id] !== undefined) }); G.on = {}; unmark(); await wait(500);
  main.firstChild.classList.add('reveal'); const O = [...document.querySelectorAll('.opt')]; O[good].classList.add('ja'); O.forEach((o, i) => o.querySelector('.wie').innerHTML = G.order.filter(id => ans[id] === i).map(id => avatar(G.P[id].av)).join('')); $('.klok').style.visibility = 'hidden'; if (weet) $('.weet').textContent = weet;
  let any = false; const gain = {}; for (const t of G.T) { const L = inTeam(t).filter(p => p.on || ans[p.id] !== undefined), r = L.filter(p => ans[p.id] === good).length; gain[t.id] = L.length ? Math.round(base * r / L.length) : 0; if (r) any = true; add(t, gain[t.id]); }
  any ? Snd.good() : Snd.bad(); show(p => ({ v: 'uitslag', ok: ans[p.id] === good, title: ans[p.id] === good ? 'Juist!' : ans[p.id] === undefined ? 'Te laat!' : 'Helaas!', sub: ans[p.id] === good ? `Je team krijgt +${gain[p.team] || 0} seconden` : 'Het was: ' + juist })); await wait(weet ? 4600 : 3200, { can: true });
}

/* ---------- typen: teams zoeken een of meer antwoorden ---------- */
// items: [[woord, ook goed...]], samen: een woord kan maar door één team gepakt worden (finale)
function typing({ prompt, sub = '', items, time, grid, samen = false, onFound, alive = () => true }) {
  const found = {}; G.T.forEach(t => found[t.id] = []); const key = 'k' + Date.now(); let left = time;
  const view = p => { const t = teamOf(p) || {}; return { v: 'typ', key, prompt, sub, grid, left, time, dood: !alive(t), found: samen ? items.map((x, i) => G.T.some(q => found[q.id].includes(i)) ? x[0] : null) : items.map((x, i) => (found[t.id] || []).includes(i) ? x[0] : null) }; };
  show(view);
  G.on.typ = (p, m) => { const t = teamOf(p), g = clean(m.txt, 40); if (m.key !== key || !t || !g || !alive(t)) return; const taken = samen ? Object.values(found).flat() : found[t.id]; const i = items.findIndex((x, i) => !taken.includes(i) && match(g, x)), dub = i < 0 && taken.some(i => match(g, items[i]));
    if (i >= 0) { found[t.id].push(i); Snd.good(); onFound && onFound(t, i, found[t.id].length, p); if (!samen && found[t.id].length === items.length) mark(t); online().filter(q => samen || q.team === t.id).forEach(q => { if (view(q)) send(q, { t: 'view', cap: captain() === q, color: (teamOf(q) || {}).color, ...view(q) }); }); }
    send(p, { t: 'tik', ok: i >= 0, dub, txt: g }); };
  return { found, setLeft: l => left = l, stop() { G.on = {}; unmark(); } };
}
const allDone = (F, n) => { const L = G.T.filter(t => inTeam(t).some(p => p.on)); return L.length > 0 && L.every(t => F[t.id].length >= n); };

/* ---------- rondes ---------- */
const kort = () => G.len === 'kort';
async function rStart() {
  await intro(1, 'Drie op een rij', 'Tik snel het juiste antwoord aan. Hoe meer teamgenoten juist zitten, hoe meer seconden. Elke derde vraag telt dubbel!'); Snd.music('denk');
  const Q = draw('start', kort() ? 6 : 9); for (let i = 0; i < Q.length; i++) { const d = i % 3 === 2; await mc(Q[i], { base: d ? 20 : 10, kop: d ? 'Dubbele seconden' : `Vraag ${i + 1} van ${Q.length}` }); }
}
const loadImg = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
async function rFoto() {
  await intro(2, 'Fotoronde', 'Een foto wordt langzaam scherp. Typ wat of wie je ziet. Hoe sneller je team het weet, hoe meer seconden!'); Snd.music('denk');
  const Q = draw('foto', Math.min(VRAGEN.foto.length, kort() ? 5 : 8)); let nr = 0;
  for (const [file, ...ok] of Q) { const im = await loadImg('../../media/' + file); nr++; if (!im) continue; const mode = ['blok', 'zoom', 'tegel'][nr % 3], T = 26;
    screen(`<canvas class="foto" width="1280" height="720"></canvas><div class="klok"><i></i></div><div class="ant" hidden></div>`); const c = $('.foto'), g = c.getContext('2d'), low = document.createElement('canvas'), lg = low.getContext('2d'), order = shuffle([...Array(40).keys()]);
    const s = Math.max(1280 / im.width, 720 / im.height), sw = 1280 / s, sh = 720 / s, sx = (im.width - sw) / 2, sy = (im.height - sh) / 2;
    const paint = k => { // k: 0 verborgen, 1 scherp
      if (k >= 1) { g.imageSmoothingEnabled = true; return g.drawImage(im, sx, sy, sw, sh, 0, 0, 1280, 720); }
      if (mode === 'blok') { const n = Math.round(7 + 110 * k ** 2.6); low.width = n; low.height = Math.round(n * 9 / 16); lg.drawImage(im, sx, sy, sw, sh, 0, 0, low.width, low.height); g.imageSmoothingEnabled = false; g.drawImage(low, 0, 0, 1280, 720); }
      else if (mode === 'zoom') { const z = .07 + .93 * k ** 2; g.imageSmoothingEnabled = true; g.drawImage(im, sx + sw * (1 - z) * .5, sy + sh * (1 - z) * .45, sw * z, sh * z, 0, 0, 1280, 720); }
      else { g.imageSmoothingEnabled = true; g.drawImage(im, sx, sy, sw, sh, 0, 0, 1280, 720); g.fillStyle = '#14123a'; order.slice(Math.floor(2 + 38 * k)).forEach(i => g.fillRect(i % 8 * 160, Math.floor(i / 8) * 144, 161, 145)); } };
    paint(.001); let f = 1; const st = {}; const ty = typing({ prompt: 'Wat of wie zie je op de foto?', sub: `Foto ${nr} van ${Q.length}`, items: [ok], time: T, onFound: t => st[t.id] = Math.round(5 + 15 * f) }), b = bar();
    let lastK = -1; await wait(T * 1000, { tick: (x, l) => { f = x; ty.setLeft(l); b(x, l); const k = clamp((1 - x) * 1.15, .001, 1), q = Math.floor(k * 90); if (q !== lastK) { lastK = q; paint(k); } }, until: () => allDone(ty.found, 1) }); ty.stop(); paint(1);
    $('.klok').hidden = true; const a = $('.ant'); a.hidden = false; a.textContent = ok[0]; for (const t of G.T) add(t, st[t.id] || 0); Object.keys(st).length ? Snd.good() : Snd.bad(); show(p => ({ v: 'uitslag', ok: !!st[p.team], title: ok[0], sub: st[p.team] ? `+${st[p.team]} seconden` : 'Niet gevonden' })); await wait(3400, { can: true }); }
}
const klein = s => s.replace(/^(De|Het|Een) /, m => m.toLowerCase());
const words = (items, cls = '') => `<div class="woorden ${cls}">${items.map(() => '<div class="woord">?</div>').join('')}</div>`;
async function openWords(items) { const W = [...document.querySelectorAll('.woord:not(.op)')]; for (const w of W) { const i = [...w.parentNode.children].indexOf(w); w.textContent = items[i][0]; w.classList.add('op'); Snd.pop(); await wait(420); } }
const progress = (found, n) => { const v = $('.voort'); if (v) v.innerHTML = G.T.map(t => `<span style="--c:${t.color}">${esc(t.name)} ${found[t.id].length}/${n}</span>`).join(''); };
async function rWeten() {
  await intro(3, 'Wat weet je over…?', 'Bij elk onderwerp horen vier geheime woorden. Typ alles wat in je opkomt. Elk gevonden woord geeft je team acht seconden!'); Snd.music('denk');
  for (const [tit, ...items] of draw('weten', kort() ? 2 : 3)) { screen(`<h2 class="q">Wat weet je over</h2><div class="ant">${esc(klein(tit))}?</div>${words(items)}<div class="klok"><i></i></div><div class="voort"></div>`); let ty; ty = typing({ prompt: `Wat weet je over ${klein(tit)}?`, sub: 'Zoek 4 woorden', items, time: 45, onFound: t => { add(t, 8); progress(ty.found, 4); } }); progress(ty.found, 4); const b = bar(); await wait(45000, { tick: (f, l) => { ty.setLeft(l); b(f, l); }, until: () => allDone(ty.found, 4) }); ty.stop(); waitView('Tijd om!', 'Dit waren de woorden'); await openWords(items); await wait(3200, { can: true }); }
}
async function rPuzzel() {
  await intro(4, 'Puzzel', 'Twaalf woorden, drie verbanden. Telkens horen vier woorden samen. Typ wat ze gemeen hebben. Elk verband is vijftien seconden waard!'); Snd.music('denk');
  for (const P of draw('puzzel', kort() ? 1 : 2)) { const cells = shuffle(P.flatMap(([, , w], i) => w.map(x => [x, i]))), items = P.map(([n, ok]) => [n, ...ok]); screen(`<div class="puz">${cells.map(([w], i) => `<div style="--i:${i}">${esc(w)}</div>`).join('')}</div><div class="klok"><i></i></div><div class="voort"></div>`); let ty; ty = typing({ prompt: 'Welke 3 verbanden zie je?', sub: 'Typ er een per keer', grid: cells.map(c => c[0]), items, time: 75, onFound: t => { add(t, 15); progress(ty.found, 3); } }); progress(ty.found, 3); const b = bar(); await wait(75000, { tick: (f, l) => { ty.setLeft(l); b(f, l); }, until: () => allDone(ty.found, 3) }); ty.stop(); $('.klok').hidden = true; waitView('De oplossing', 'Kijk naar de tv'); const D = [...$('.puz').children]; for (let i = 0; i < 3; i++) { cells.forEach((c, j) => { if (c[1] === i) D[j].style.background = OPT[i]; }); Snd.pop(); $('.voort').innerHTML = P.slice(0, i + 1).map((x, k) => `<span style="--c:${OPT[k]}">${esc(x[0])}</span>`).join(''); await wait(1500); } await wait(2200, { can: true }); }
}
async function rKart() {
  await intro(5, 'Kartrace', 'Je telefoon wordt nu een controller! Links sturen, rechts gas geven. Pak de gele dozen voor power-ups. Wie wint?');
  screen(`<h2 class="q">Dit zijn de power-ups</h2><div class="pus">${POWER.map((k, i) => `<div style="--i:${i}">${itemIcon(k)}<b>${ITEMS[k].n}</b><span>${ITEMS[k].u}</span></div>`).join('')}</div><div class="klok"><i></i></div>`); waitView('Power-ups', 'Kijk op de tv wat ze doen'); Snd.pop(); { const b = bar(); await wait(12000, { can: true, tick: b }); }
  const pl = online().filter(p => p.team).map(p => ({ id: p.id, name: p.name, av: p.av, color: teamOf(p).color })); for (let i = 0; pl.length < 4; i++) pl.push({ id: 'bot' + i, bot: true, name: ['Robo', 'Piep', 'Schroefje', 'Blik'][i], av: randomAv(), color: '#d8dcec' });
  await Kart.load(); document.body.classList.add('race'); main.innerHTML = '<div id="race"></div><div id="tel"></div>'; show(p => ({ v: 'pad', name: p.name }));
  let R; try { R = Kart.run($('#race'), pl, { laps: kort() ? 2 : 3, speed: Math.min(SPEED, 3), paused: () => paused, onEvent: (e) => { const p = G.P[e.id]; if (e.type === 'raak') Snd.bad(); if (e.type === 'boost' || (e.type === 'gebruik' && /^(turbo|raket)/.test(e.d))) Snd.boost(); if (e.type === 'gebruik' && e.d === 'bliksem') Snd.zap(); if (e.type === 'gebruik' && e.d === 'inkt') Snd.spetter(); if (e.type === 'gebruik' && e.d === 'mega') Snd.boing(); if (e.type === 'knal') Snd.boem(); if (e.type === 'finish' && p) Snd.good(); if (!p) return; if (e.type === 'item') send(p, { t: 'item', it: e.d }); if (e.type === 'gebruik') send(p, { t: 'item', it: null }); if (e.type === 'raak' || e.type === 'klein' || e.type === 'inkt') send(p, { t: 'raak' }); if (e.type === 'finish') send(p, { t: 'view', v: 'wacht', title: 'Finish!', sub: 'Je bent er! Kijk naar de tv', color: teamOf(p).color }); } }); }
  catch (e) { console.error(e); document.body.classList.remove('race'); screen('<h2 class="q">Deze tv kan geen 3D tonen. We slaan de race over.</h2>'); await wait(4000); return; }
  const K = id => R.S.karts.find(k => k.id === id); G.on = { ctl: (p, m) => { const k = K(p.id); if (k) { k.s = clamp(+m.s || 0, -1, 1); k.g = m.g ? 1 : 0; k.b = m.b ? 1 : 0; } }, ding: p => R.S.use(p.id) };
  const gone = setInterval(() => R.S.karts.forEach(k => { if (!k.bot && G.P[k.id]) { k.gone = !G.P[k.id].on; if (k.gone) k.g = 0; } }), 1000);
  await wait(3500); for (const n of ['3', '2', '1']) { $('#tel').innerHTML = `<b class="tel">${n}</b>`; Snd.beep(); await wait(1000); } $('#tel').innerHTML = '<b class="tel">Rijden!</b>'; Snd.beep(true); Snd.music('race'); R.S.go = true; setTimeout(() => $('#tel') && ($('#tel').innerHTML = ''), 900);
  const rank = await R.promise; clearInterval(gone); G.on = {}; R.stop(); document.body.classList.remove('race'); Snd.music(null); Snd.fanfare(); desks();
  const hum = rank.filter(k => !k.bot), pts = [40, 32, 26, 21, 17, 14, 12, 10], gain = {}; hum.forEach((k, i) => gain[k.id] = pts[i] || 8);
  screen(`<div class="ri panel"><h1>Uitslag race</h1><div class="podium">${[1, 0, 2].filter(i => rank[i]).map(i => `<div class="tree" style="--c:${rank[i].color}"><div class="crew">${avatar(rank[i].av)}</div><div class="blok" style="height:${[13, 10, 8][i]}rem"><b>${i + 1}</b>${esc(rank[i].name)}</div></div>`).join('')}</div></div>`); confetti(120);
  for (const t of G.T) { const L = hum.filter(k => G.P[k.id].team === t.id); if (L.length) add(t, L.reduce((s, k) => s + gain[k.id], 0) / L.length); } show(p => ({ v: 'uitslag', ok: true, title: gain[p.id] ? hum.findIndex(k => k.id === p.id) + 1 + 'e plaats' : 'Einde race', sub: `Jij verdient ${gain[p.id] || 0} seconden voor het teamgemiddelde` })); await say(`${rank[0].name} wint de race!`, { hold: 2500 }); hush();
}
async function rFilm() {
  await intro(6, 'Videoronde', 'Kijk heel goed naar het filmpje. Daarna volgen drie vragen over wat je zag. Onthoud alles!');
  for (const F of draw('film', kort() ? 2 : 3)) { Snd.music(null); waitView(F.titel, 'Kijk goed naar het filmpje!'); hush(); screen(`<video class="foto film" playsinline preload="auto" src="../../media/${F.src}"></video><p class="weet">Uit de film ${F.bron}</p>`); const v = $('video'); v.muted = G.muted; let stop = false; v.onended = v.onerror = () => stop = true; try { await v.play(); } catch { v.muted = true; try { await v.play(); } catch { stop = true; } }
    if (SPEED > 1) v.playbackRate = Math.min(8, SPEED); await wait(70000, { can: true, until: () => { if (paused && !v.paused) v.pause(); if (!paused && v.paused && !v.ended && !stop) v.play().catch(() => {}); return stop; } }); v.pause(); Snd.music('denk'); let i = 0; for (const q of F.v) await mc(q, { base: 10, time: 14, kop: `${F.titel}: vraag ${++i}` }); }
}
async function rFinale() {
  G.phase = 'spel'; await intro(7, 'Finale', G.T.length > 1 ? 'Jullie seconden lopen nu af! Typ de vijf geheime woorden. Vind je er één, dan verliezen de andere teams seconden. Wie als laatste overblijft, wint!' : 'Jullie seconden lopen nu af! Typ de vijf geheime woorden voor je tijd op is.');
  G.phase = 'finale'; Snd.music('finale'); const live = () => G.T.filter(t => !t.dood), hit = G.T.length > 2 ? 10 : 15, D = draw('finale', kort() ? 6 : 9); let nr = 0;
  const paint = () => G.T.forEach(t => { const d = document.getElementById(t.id); if (d) { d.querySelector('.sec').textContent = Math.ceil(t.sec); d.classList.toggle('dood', !!t.dood); } });
  const reap = () => { for (const t of live().filter(t => t.sec <= 0).sort((a, b) => a.sec - b.sec)) { if (G.T.length > 1 && live().length === 1) break; t.dood = true; Snd.bad(); } };
  for (const [tit, ...items] of D) { if (live().length <= (G.T.length > 1 ? 1 : 0) || (G.T.length === 1 && nr >= 4)) break; nr++; const rate = 1 + nr * .2;
    screen(`<h2 class="q">Wat weet je over</h2><div class="ant">${esc(klein(tit))}?</div>${words(items, 'vijf')}<div class="klok"><i></i></div>`); let n = 0;
    const ty = typing({ prompt: `Wat weet je over ${klein(tit)}?`, sub: 'Snel! 5 woorden', items, time: 40, samen: true, alive: t => !t.dood, onFound: (t, i) => { n++; const w = document.querySelectorAll('.woord')[i]; w.innerHTML = `${esc(items[i][0])}<small>${esc(t.name)}</small>`; w.className = 'woord op van'; w.style.setProperty('--c', t.color); for (const o of live()) if (o !== t) add(o, -hit); if (G.T.length === 1) add(t, 5); reap(); paint(); } });
    let prev = 40; const b = bar(); await wait(40000, { tick: (f, l) => { const d = Math.max(0, prev - l); prev = l; live().forEach(t => { t.sec -= d * rate; }); reap(); live().forEach(t => { if (t.sec < 0) t.sec = 0; }); ty.setLeft(l); b(f, l); paint(); }, until: () => n >= 5 || live().length <= (G.T.length > 1 ? 1 : 0) }); ty.stop(); waitView('Even ademhalen', 'De klok staat stil'); await openWords(items); await wait(2600, { can: true }); }
}
async function einde() {
  Snd.music(null); hush(); const L = [...G.T].sort((a, b) => !!a.dood - !!b.dood || b.sec - a.sec), w = L[0]; G.phase = 'eind'; desks(); document.body.className = 'r0'; Snd.fanfare(); let again = null; G.on.opnieuw = (p) => { if (captain() === p) again = 'zelfde'; };
  show(p => ({ v: 'einde', win: p.team === w.id, title: p.team === w.id ? 'Gewonnen!' : 'Goed gespeeld!', sub: `${w.name} wint de Breinrace` }));
  screen(`<div class="ri panel"><h1>${esc(w.name)} wint!</h1><div class="podium">${[1, 0, 2].filter(i => L[i]).map(i => `<div class="tree" style="--c:${L[i].color}"><div class="crew">${inTeam(L[i]).map(p => avatar(p.av)).join('')}</div><div class="blok" style="height:${[17, 13, 10][i]}rem"><b>${i + 1}</b>${esc(L[i].name)}</div></div>`).join('')}</div><button class="big wit" id="nog">Nog een keer</button></div>`);
  $('#nog').onclick = () => again = 'zelfde'; try { sessionStorage.removeItem(SAVE); } catch {} confetti(260); const c = setInterval(() => confetti(90), 2500); await say(`${w.name} wint de Breinrace! Een dik applaus voor iedereen!`); $('#bot').classList.add('weg'); Snd.music('lobby'); await new Promise(r => { const h = setInterval(() => { if (again) { clearInterval(h); r(); } }, 200); }); clearInterval(c); G.on = {};
}
const RONDES = [rStart, rFoto, rWeten, rPuzzel, rKart, rFilm, rFinale];

/* ---------- opstart ---------- */
const nieuweCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPRSTUVWXYZ'[rnd(23)]).join('');
function connect() { net = NetHost(G.code, onMsg, s => { if (s === 'fout' && G.phase === 'lobby') $('.hint').textContent = 'Geen verbinding. Controleer het internet van dit scherm.'; }); }
async function game(resume) {
  connect(); Kart.load(); for (;;) {
    if (!resume) await lobby(); else { G.phase = 'spel'; desks(); screen('<h2 class="q">We gaan verder waar we waren…</h2>'); await wait(6000, { until: () => online().length >= G.order.length }); }
    resume = false; $('#kode').hidden = false; $('#kode').innerHTML = `Later meedoen? Code <b>${G.code}</b>`; $('#bpauze').hidden = false; desks();
    if (G.round === 0) { document.body.className = 'r0'; waitView('Daar gaan we!'); screen(`<div class="logo">${logo()}</div>`); await say(`Welkom bij de Breinrace! Ik ben Bliep, jullie presentator. Elk team start met zestig seconden. Verzamel er zoveel mogelijk, want in de finale heb je ze nodig!`, { hold: 400 }); }
    for (; G.round < RONDES.length; G.round++) { save(); if (RONDES[G.round] === rFoto && !VRAGEN.foto.length) continue; await RONDES[G.round](); if (G.round < 6 && G.round % 2) await between(); if (G.round === 4) await between(); }
    await einde();
  }
}
const logo = () => [...'Breinrace'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('');
let old = null; try { old = JSON.parse(sessionStorage.getItem(SAVE)); } catch {}
screen(`<div class="logo">${logo()}</div><p class="lead2">De teamquiz met foto's, filmpjes en een kartrace. Geen quizmaster nodig!</p><button class="big" id="go">Start de quiz</button>${old ? '<button class="big wit" id="door">Verder met het vorige spel</button>' : ''}`);
const kick = r => { Snd.init(); try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); } catch {} try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch {} if (r) { Object.assign(G, old); Object.values(G.P).forEach(p => { p.on = false; }); } else G.code = nieuweCode(); game(r); };
$('#go').onclick = () => kick(false); if (old) $('#door').onclick = () => kick(true);
document.addEventListener('visibilitychange', () => { if (!document.hidden && G.phase !== 'start') { try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch {} } });
const setPause = v => { paused = v; $('#pauze').hidden = !v; if (window.speechSynthesis) v ? speechSynthesis.pause() : speechSynthesis.resume(); if (Snd.ctx) v ? Snd.ctx.suspend() : Snd.ctx.resume(); };
$('#bpauze').onclick = () => setPause(true); $('#verder').onclick = () => setPause(false);
$('#bgeluid').onclick = e => { G.muted = Snd.muted = !G.muted; e.target.textContent = G.muted ? 'Geluid uit' : 'Geluid aan'; if (G.muted && window.speechSynthesis) speechSynthesis.cancel(); document.querySelectorAll('video').forEach(v => v.muted = G.muted); };
$('#bvol').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
addEventListener('keydown', e => { if (e.key === 'p') setPause(!paused); if (e.key === 'ArrowRight' && skip) skip(); });
