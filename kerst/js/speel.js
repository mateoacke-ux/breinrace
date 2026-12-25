// Telefoon of tablet van een speler.
const app = $('#app'), netb = $('#net'), LS = 'pistekoorts-speler';
let me = {}; try { me = JSON.parse(localStorage.getItem(LS)); if (!me) { const oud = JSON.parse(localStorage.getItem('breinrace-speler')) || {}; me = { name: oud.name, av: oud.av }; } } catch {} me = me || {};
let pid; try { pid = sessionStorage.getItem('pk-id') || me.pid; } catch {} if (!/^[0-9a-f]{16}$/.test(pid || '')) pid = newId();
me = { sinds: me.sinds || 0, name: me.name || '', av: cleanAv(me.av || randomAv()), code: me.code || '', pid };
const vergeet = () => { me.sinds = 0; store(); };
const store = () => { try { localStorage.setItem(LS, JSON.stringify(me)); sessionStorage.setItem('pk-id', pid); } catch {} }; store();
let net = null, cur = '', bar = null, joined = false;
const bg = c => { document.body.style.setProperty('--bg', c || '#1d4fa8'); };
const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch {} };
const send = m => net && net.send(m);
const note = t => { netb.hidden = !t; netb.textContent = t || ''; };
function put(html, key) { cur = key; clearInterval(bar); document.body.className = ''; app.innerHTML = html; app.scrollTop = 0; }

/* ---------- code, naam, avatar ---------- */
function codeScreen(err = '') {
  const u = new URLSearchParams(location.search).get('code') || ''; put(`<form class="vul" id="f"><div class="mini"><b>Pistekoorts</b><span>De ski- en kerstquiz</span></div><p>Tik de code in die op de tv staat</p><input class="kode" id="code" maxlength="4" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" aria-label="Code" value="${esc(u.slice(0, 4).toUpperCase())}"><p class="fout">${esc(err)}</p><button class="knop">Verder</button></form>`, 'code');
  $('#f').onsubmit = e => { e.preventDefault(); const c = $('#code').value.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(c)) { $('.fout').textContent = 'De code heeft 4 letters.'; return; } Snd.init(); me.code = c; store(); nameScreen(); };
}
function nameScreen() {
  put(`<form class="vul" id="f"><h1>Hoe heet je?</h1><p>Een bijnaam mag ook</p><input id="naam" maxlength="12" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Naam" value="${esc(me.name)}"><button class="knop">Maak je avatar</button><button type="button" class="knop wit" id="terug">Andere code</button></form>`, 'naam');
  $('#terug').onclick = () => codeScreen(); $('#f').onsubmit = e => { e.preventDefault(); const n = $('#naam').value.trim(); if (!n) return $('#naam').focus(); me.name = n; store(); $('#naam').blur(); avatarScreen(); };
}
function avatarScreen() {
  const tabs = [['b', 'Vorm'], ['c', 'Kleur'], ['e', 'Ogen'], ['m', 'Mond'], ['h', 'Hoofd'], ['x', 'Extra']]; let tab = 'b';
  put(`<div class="maak"><h1>${esc(me.name)}</h1><div class="kijk"><div id="kijk" style="height:100%;display:grid"></div><button class="knop wit dob" id="rnd">Verras me</button></div><div class="tabs">${tabs.map(([k, n]) => `<button data-t="${k}">${n}</button>`).join('')}</div><div class="keus"></div><button class="knop" id="ok">Dit ben ik!</button></div>`, 'avatar');
  const draw = () => { $('#kijk').innerHTML = avatar(me.av); document.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('aan', b.dataset.t === tab)); const k = $('.keus'), s = k.scrollLeft; k.innerHTML = AV[tab].map((o, i) => `<button data-i="${i}" class="${me.av[tab] === i ? 'aan' : ''}" aria-label="${tab} ${i + 1}">${tab === 'c' ? `<i style="background:${o}"></i>` : avatar({ ...me.av, [tab]: i })}</button>`).join(''); k.scrollLeft = s; };
  draw(); $('.tabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; draw(); $('.keus').scrollLeft = 0; } }; $('.keus').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { me.av[tab] = +b.dataset.i; Snd.pop(); draw(); } }; $('#rnd').onclick = () => { me.av = randomAv(); Snd.boing(); draw(); };
  $('#ok').onclick = () => { store(); if (joined) { put('<div class="vul wacht"><h1>Even geduld…</h1></div>', 'even'); send(hello()); return; } connect(); };
}
const hello = () => ({ t: 'hoi', name: me.name, av: me.av });
function connect(terug) {
  put(`<div class="vul wacht">${avatar(me.av)}<h1>${terug ? 'Terug naar de piste…' : 'Verbinden met de tv…'}</h1><p>Code ${esc(me.code)}</p><button class="knop wit" id="terug">Terug</button></div>`, 'verbind'); $('#terug').onclick = () => { net && net.close(); net = null; note(); vergeet(); codeScreen(); };
  net && net.close(); net = NetPlayer(me.code, pid, hello, onMsg, s => { if (s === 'ok') return note(); if (joined) return note('Verbinding kwijt. Even geduld, we proberen opnieuw…'); note(s === 'geen' ? `Geen spel gevonden met code ${me.code}. Klopt de code?` : 'Verbinden lukt nog niet. Heb je internet?'); });
}

/* ---------- berichten van de tv ---------- */
const DK = { '#ffcf5c': '#a35c00', '#ff7a8a': '#a91f3a', '#4cc3ff': '#0b5a9e', '#5fe0a0': '#0f6b48', '#ff9ad5': '#9a2670', '#b79bff': '#5434a8' };
const wakker = () => { try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch {} };
let bewaard = 0;
function onMsg(m) {
  if (Date.now() - bewaard > 2e4 && joined) { bewaard = me.sinds = Date.now(); store(); }
  if (m.t === 'p') return send({ t: 'p' }); if (m.t === 'ken-je-niet') return send(hello());
  if (m.t === 'vol') { net.close(); net = null; vergeet(); return codeScreen('Dit spel zit vol (24 spelers).'); }
  if (m.t === 'welkom') { joined = true; bewaard = me.sinds = Date.now(); store(); note(); return wakker(); }
  if (m.t === 'lobby') return lobbyScreen(m); if (m.t === 'plons') return plons(); if (m.t === 'tegel') return tegel(m); 
  if (m.t === 'view') { bg(DK[m.color]); (V[m.v] || (() => {}))(m); }
}
function plons() { const d = document.createElement('div'); d.className = 'plons'; d.innerHTML = '<b>PLONS!</b>'; document.body.append(d); buzz([200, 60, 300]); Snd.bad(); setTimeout(() => d.remove(), 1500); }
function tegel(m) { const b = $(`.tegels [data-i="${m.i}"]`); if (!b) return; b.classList.add(m.ok ? 'ja' : 'nee'); b.disabled = true; m.ok ? Snd.pop() : Snd.bad(); buzz(m.ok ? 30 : [60, 40, 60]); }
function lobbyScreen(m) {
  if (cur === 'avatar') return; bg(); put(`<div class="vul wacht in"><h1>Je zit in de lift!</h1><button class="gooiav" aria-label="Laat jezelf over het tv-scherm vliegen">${avatar(me.av)}</button><p>${m.n === 1 ? 'Jij bent de eerste.' : `Jullie zijn al met ${m.n}.`} Straks verdeelt de tv de teams.</p>${m.cap ? `<div class="seg"><button data-l="kort" class="${m.len === 'kort' ? 'aan' : ''}">Kort, ±15 min</button><button data-l="normaal" class="${m.len !== 'kort' ? 'aan' : ''}">Lang, ±20 min</button></div><button class="knop" id="st">Iedereen is er!</button>` : ''}<button class="knop wit" id="av">Avatar aanpassen</button></div>`, 'lobby');
  document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => send({ t: 'len', len: b.dataset.l })); if ($('#st')) $('#st').onclick = () => send({ t: 'start' }); $('.gooiav').onclick = gooi; $('#av').onclick = avatarScreen;
}
const gooi = () => { Snd.boing(); send({ t: 'gooi' }); };
function timer(m) { const i = $('.tb i'), end = Date.now() + m.left * 1000; clearInterval(bar); const f = () => { if (!i.isConnected) return clearInterval(bar); i.style.width = clamp((end - Date.now()) / 10 / m.time, 0, 100) + '%'; }; f(); bar = setInterval(f, 100); }
const TB = '<div class="tb"><i></i></div>', vraagt = t => `<p class="vraag">${t}</p>`;
const schud = () => { const f = $('.typ form'); if (!f) return; Snd.tick(); f.classList.remove('schud'); void f.offsetWidth; f.classList.add('schud'); };
const klaarTxt = (t = 'Verstuurd!') => { const d = document.createElement('p'); d.className = 'sent'; d.textContent = t + ' Kijk naar de tv.'; app.append(d); };
function kiesUit(box, stuur) { box.onclick = e => { const b = e.target.closest('[data-i]'); if (!b || box.classList.contains('gekozen')) return; Snd.pop(); buzz(30); box.classList.add('gekozen'); b.classList.add('aan'); stuur(+b.dataset.i); }; }
const K4 = ['#ffcf5c', '#4cc3ff', '#ff7a8a', '#5fe0a0', '#ff9ad5', '#b79bff'], PIJL = r => `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${r ? 'M8 20H30M20 8L32 20L20 32' : 'M32 20H10M20 8L8 20L20 32'}" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const V = {
  wacht(m) { put(`<div class="vul wacht"><h1>${esc(m.title)}</h1><button class="gooiav" aria-label="Laat jezelf over het tv-scherm vliegen">${avatar(me.av)}</button><p>${esc(m.sub)}</p><p>Tik op jezelf om op tv te springen</p>${m.cap && m.skip ? '<button class="knop wit" id="skip">Sla over</button>' : ''}</div>`, 'wacht'); $('.gooiav').onclick = gooi; if ($('#skip')) $('#skip').onclick = () => send({ t: 'skip' }); },
  sleutel(m) { const k = 'sleutel' + m.name; const nieuw = cur !== k; put(`<div class="vul"><h1>Jouw team</h1><div class="pas ${nieuw ? 'nieuw' : ''}" style="--c:${esc(m.color)}"><small>Jij hoort bij</small><b>${esc(m.name)}</b><div>${m.met.map(p => `<figure>${avatar(p.av)}<figcaption>${esc(p.name)}</figcaption></figure>`).join('')}</div></div><p>Zoek je teamgenoten en ga samen zitten!</p></div>`, k); if (nieuw) { Snd.fanfare(); buzz([60, 40, 60, 40, 160]); } },
  uitslag(m) { put(`<div class="vul wacht res ${m.ok ? 'ok' : ''}"><h1>${esc(m.title)}</h1>${avatar(me.av)}<p class="groot">${esc(m.sub)}</p></div>`, 'uitslag'); m.ok ? Snd.good() : Snd.bad(); buzz(m.ok ? [40, 40, 40] : 200); },
  einde(m) { put(`<div class="vul wacht res ${m.win ? 'ok' : ''}"><h1>${esc(m.title)}</h1>${avatar(me.av)}<p class="groot">${esc(m.sub)}</p>${m.cap ? '<button class="knop" id="nog">Nog een keer</button>' : ''}<button class="knop wit" id="uit">Stoppen</button></div>`, 'einde'); if (m.win) Snd.fanfare(); if ($('#nog')) $('#nog').onclick = () => send({ t: 'opnieuw' }); $('#uit').onclick = () => { net && net.close(); net = null; joined = false; vergeet(); codeScreen(); }; },
  mc(m) {
    if (cur === m.key) return; put(`${TB}${vraagt(esc(m.q))}<div class="mcs n${m.opts.length}">${m.opts.map((x, i) => `<button data-i="${i}" style="--k:${K4[i]}">${m.opts.length > 4 ? '' : `<small>${'ABCD'[i]}</small>`}${esc(x)}</button>`).join('')}</div>`, m.key); timer(m); if (m.klaar) return $('.mcs').classList.add('gekozen'); kiesUit($('.mcs'), i => send({ t: 'ans', key: m.key, i }));
    if (m.ijs) { let n = 10; const d = document.createElement('button'); d.className = 'ijsblok'; d.innerHTML = `<b>Bevroren!</b><span>Tik het ijs stuk</span><i>${n}</i>`; d.onclick = e => { e.stopPropagation(); n--; buzz(25); Snd.noise(0, .08, .5, 2600); d.querySelector('i').textContent = n; d.style.setProperty('--b', 1 - n / 10); d.classList.remove('tk'); void d.offsetWidth; d.classList.add('tk'); if (n <= 0) { Snd.zap(); d.remove(); } }; app.append(d); }
  },
  twee(m) { if (cur === m.key) return; put(`${TB}${vraagt(esc(m.q))}<div class="twee">${m.opts.map((x, i) => `<button data-i="${i}" style="--k:${['#4cc3ff', '#ff7a8a'][i]}">${PIJL(i)}<span>${esc(x)}</span></button>`).join('')}</div>`, m.key); timer(m); if (m.klaar) $('.twee').classList.add('gekozen'); else kiesUit($('.twee'), i => send({ t: 'ans', key: m.key, i })); },
  raam(m) {
    if (cur === m.key) return; put(`${TB}${vraagt(esc(m.q))}<div class="krab"><canvas width="640" height="360"></canvas><span>Krab hier</span></div><div class="mcs klein">${m.opts.map((x, i) => `<button data-i="${i}" style="--k:${K4[i]}">${esc(x)}</button>`).join('')}</div>`, m.key); timer(m); if (m.klaar) $('.mcs').classList.add('gekozen'); else kiesUit($('.mcs'), i => send({ t: 'ans', key: m.key, i }));
    const k = $('.krab'), c = $('.krab canvas'), g = c.getContext('2d'), vries = a => { g.globalCompositeOperation = 'source-over'; g.globalAlpha = a; const q = g.createLinearGradient(0, 0, 640, 360); q.addColorStop(0, '#f2faff'); q.addColorStop(.5, '#bfe2f6'); q.addColorStop(1, '#eef9ff'); g.fillStyle = q; g.fillRect(0, 0, 640, 360); g.globalAlpha = 1; }; vries(1); let rij = [], vorig = null, h = setInterval(() => { if (!c.isConnected) return clearInterval(h); vries(.05); if (rij.length) { send({ t: 'veeg', p: rij.slice(-24) }); rij = vorig ? [...vorig] : []; if (!neer) rij = []; } }, 90), neer = false;
    const pt = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round'; g.lineWidth = 70; g.beginPath(); g.moveTo((vorig ? vorig[0] : x) * 640, (vorig ? vorig[1] : y) * 360); g.lineTo(x * 640 + .1, y * 360); g.stroke(); vorig = [+x.toFixed(3), +y.toFixed(3)]; rij.push(...vorig); };
    k.onpointerdown = e => { neer = true; vorig = null; k.classList.add('bezig'); try { k.setPointerCapture(e.pointerId); } catch {} pt(e); }; k.onpointermove = e => neer && pt(e); k.onpointerup = k.onpointercancel = () => { neer = false; vorig = null; };
  },
  schat(m) {
    if (cur === m.key) return; if (m.klaar) { put(TB + '<div class="vul"><h1>Je gok staat vast!</h1></div>', m.key); return timer(m); } let v = Math.round((m.lo + (m.hi - m.lo) * (.3 + Math.random() * .4)) / m.st) * m.st; const tx = () => `${m.een ? v.toLocaleString('nl-BE') : v} <small>${esc(m.een)}</small>`; put(`${TB}${vraagt(esc(m.q))}<div class="schat"><output>${tx()}</output><input type="range" min="${m.lo}" max="${m.hi}" step="1" value="${v}" aria-label="Je schatting"><div class="fijn"><button data-d="-1" aria-label="Eentje minder">−</button><button data-d="1" aria-label="Eentje meer">+</button></div><button class="knop" id="vast">Dit is mijn gok!</button></div>`, m.key); timer(m); const r = $('.schat input'), zet = n => { v = clamp(n, m.lo, m.hi); $('output').innerHTML = tx(); };
    r.oninput = () => zet(Math.round(+r.value / m.st) * m.st); document.querySelectorAll('.fijn button').forEach(b => { let h, w; const stap = () => { zet(v + b.dataset.d * m.st); r.value = v; }, los = () => { clearTimeout(w); clearInterval(h); }; b.onpointerdown = () => { stap(); w = setTimeout(() => h = setInterval(stap, 60), 350); }; b.onpointerup = b.onpointerleave = b.onpointercancel = los; }); $('#vast').onclick = () => { send({ t: 'ans', key: m.key, i: v }); Snd.pop(); buzz(30); $('.schat').classList.add('af'); $('#vast').textContent = 'Staat vast!'; };
  },
  mik(m) { if (cur === m.key) return; put(`<div class="vul"><h1>Jij mag gooien!</h1><p>Welk team krijgt de sneeuwballen?</p><div class="mik">${m.doelen.map((t, i) => `<button data-i="${i}" style="--k:${esc(t.color)}">${esc(t.name)}</button>`).join('')}</div></div>`, m.key); buzz([60, 40, 60]); kiesUit($('.mik'), i => { send({ t: 'mik', i: m.doelen[i].id }); Snd.whoosh(); }); },
  tegels(m) { if (cur === m.key) return; put(`${TB}${vraagt(esc(m.q))}<div class="tegels n${m.opts.length}">${m.opts.map((x, i) => `<button data-i="${i}" ${m.st[i] ? 'disabled' : ''} class="${['nee', '', 'ja'][m.st[i] + 1]}">${esc(x)}</button>`).join('')}</div>`, m.key); timer(m); $('.tegels').onclick = e => { const b = e.target.closest('[data-i]'); if (b && !b.disabled) send({ t: 'tegel', key: m.key, i: +b.dataset.i }); }; }
};
document.addEventListener('visibilitychange', () => { if (!document.hidden && joined) wakker(); });
addEventListener('pointerdown', () => Snd.init(), { once: true });
// herladen? meteen terug naar je kamer, zonder code of naam
const urlCode = (new URLSearchParams(location.search).get('code') || '').toUpperCase();
if (me.name && me.code && Date.now() - me.sinds < 3 * 36e5 && (!urlCode || urlCode === me.code)) connect(true); else codeScreen();
