// Telefoon of tablet van een speler.
const app = $('#app'), netb = $('#net'), LS = 'breinrace-speler';
let me = {}; try { me = JSON.parse(localStorage.getItem(LS)) || {}; } catch {}
let pid; try { pid = sessionStorage.getItem('br-id') || me.pid; } catch {} if (!/^[0-9a-f]{16}$/.test(pid || '')) pid = newId();
me = { name: me.name || '', av: cleanAv(me.av || randomAv()), code: me.code || '', pid };
const store = () => { try { localStorage.setItem(LS, JSON.stringify(me)); sessionStorage.setItem('br-id', pid); } catch {} }; store();
let net = null, cur = '', bar = null, joined = false;
const bg = c => { document.body.style.setProperty('--bg', c || '#2f49f5'); };
const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch {} };
const send = m => net && net.send(m);
const note = t => { netb.hidden = !t; netb.textContent = t || ''; };
function put(html, key) { cur = key; clearInterval(bar); pad.stop(); app.innerHTML = html; app.scrollTop = 0; }

/* ---------- code, naam, avatar ---------- */
function codeScreen(err = '') {
  const u = new URLSearchParams(location.search).get('code') || ''; put(`<form class="vul" id="f"><h1 style="font-size:52px;color:var(--sun)">Breinrace</h1><p>Tik de code in die op de tv staat</p><input class="kode" id="code" maxlength="4" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" aria-label="Code" value="${esc(u.slice(0, 4).toUpperCase())}"><p class="fout">${esc(err)}</p><button class="knop">Verder</button></form>`, 'code');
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
  $('#ok').onclick = () => { store(); if (joined) { send(hello()); return; } connect(); };
}
const hello = () => ({ t: 'hoi', name: me.name, av: me.av });
function connect() {
  put(`<div class="vul wacht">${avatar(me.av)}<h1>Verbinden met de tv…</h1><p>Code ${esc(me.code)}</p><button class="knop wit" id="terug">Terug</button></div>`, 'verbind'); $('#terug').onclick = () => { net && net.close(); net = null; note(); codeScreen(); };
  net && net.close(); net = NetPlayer(me.code, pid, hello, onMsg, s => { if (s === 'ok') return note(); if (joined) return note('Verbinding kwijt. Even geduld, we proberen opnieuw…'); note(s === 'geen' ? `Geen spel gevonden met code ${me.code}. Klopt de code?` : 'Verbinden lukt nog niet. Heb je internet?'); });
}

/* ---------- berichten van de tv ---------- */
function onMsg(m) {
  if (m.t === 'p') return pad.on || send({ t: 'p' }); if (m.t === 'ken-je-niet') return send(hello());
  if (m.t === 'vol') { net.close(); net = null; return codeScreen('Dit spel zit vol (24 spelers).'); }
  if (m.t === 'welkom') { joined = true; note(); try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch {} return; }
  if (m.t === 'lobby') return lobbyScreen(m); if (m.t === 'item') return pad.item(m.it); if (m.t === 'raak') return pad.hit();
  if (m.t === 'tik') return typedBack(m); if (m.t === 'view') { bg({ '#ffd31a': '#e09400', '#ff8a80': '#e8483c', '#62d0ff': '#0f8fd0', '#7be3a4': '#0f9d65', '#ffa3cf': '#e0458f', '#c5a5ff': '#7a45e6' }[m.color]); (V[m.v] || (() => {}))(m); }
}
function lobbyScreen(m) {
  bg(); const mine = m.teams.find(t => t.m.some(p => p.id === m.me)), solo = mine && mine.m.length === 1, val = $('#tn') ? $('#tn').value : '', foc = document.activeElement && document.activeElement.id === 'tn';
  put(`<div class="tl"><h1>${mine ? 'Je zit in ' + esc(mine.name) : 'Kies je team'}</h1>${m.teams.map(t => `<button class="tk ${t === mine ? 'mij' : ''}" data-id="${esc(t.id)}" style="--c:${esc(t.color)}"><b>${esc(t.name)}</b><span>${t.m.map(p => avatar(p.av)).join('')}</span></button>`).join('')}${solo || !m.max ? `<form class="nieuw" id="nt"><input id="tn" maxlength="18" autocomplete="off" placeholder="${solo ? 'Andere teamnaam' : 'Naam van je nieuwe team'}" aria-label="Teamnaam" value="${esc(val)}"><button class="knop">${solo ? 'Wijzig' : 'Maak'}</button></form>` : ''}
  ${m.cap ? `<p>Jij bent de kapitein: jij start het spel.</p><div class="seg"><button data-l="kort" class="${m.len === 'kort' ? 'aan' : ''}">Kort, ±20 min</button><button data-l="normaal" class="${m.len !== 'kort' ? 'aan' : ''}">Lang, ±30 min</button></div><button class="knop wit" id="mix">Maak de teams voor ons</button><button class="knop" id="st" ${m.klaar ? '' : 'disabled'}>${m.klaar ? 'Start de quiz!' : m.los === 1 ? 'Nog 1 speler zonder team' : `Nog ${m.los} spelers zonder team`}</button>` : `<p>${mine ? 'Wacht op de kapitein. Tik hieronder om jezelf op tv te gooien!' : 'Tik op een team, of maak er zelf een.'}</p>${mine ? '<button class="knop wit" id="gooi">Gooi mij op tv!</button>' : ''}`}<button class="knop wit" id="av">Avatar aanpassen</button></div>`, 'lobby');
  document.querySelectorAll('.tk').forEach(b => b.onclick = () => send({ t: 'team', id: b.dataset.id })); if ($('#nt')) $('#nt').onsubmit = e => { e.preventDefault(); const n = $('#tn').value.trim(); if (!n) return $('#tn').focus(); $('#tn').value = ''; $('#tn').blur(); send({ t: 'nieuw', name: n }); }; if (foc && $('#tn')) $('#tn').focus();
  document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => send({ t: 'len', len: b.dataset.l })); if ($('#mix')) $('#mix').onclick = () => send({ t: 'mix' }); if ($('#st')) $('#st').onclick = () => send({ t: 'start' }); if ($('#gooi')) $('#gooi').onclick = () => { Snd.boing(); send({ t: 'gooi' }); }; $('#av').onclick = avatarScreen;
}
function timer(m) { const i = $('.tb i'), end = Date.now() + m.left * 1000; clearInterval(bar); const f = () => { if (!i.isConnected) return clearInterval(bar); i.style.width = clamp((end - Date.now()) / 10 / m.time, 0, 100) + '%'; }; f(); bar = setInterval(f, 100); }
const V = {
  wacht(m) { put(`<div class="vul wacht"><h1>${esc(m.title)}</h1><button class="gooiav" aria-label="Gooi jezelf op tv">${avatar(me.av)}</button><p>${esc(m.sub)}</p><p>Tik op jezelf om op tv te springen</p>${m.cap && m.skip ? '<button class="knop wit" id="skip">Sla uitleg over</button>' : ''}</div>`, 'wacht'); $('.gooiav').onclick = () => { Snd.boing(); send({ t: 'gooi' }); }; if ($('#skip')) $('#skip').onclick = () => send({ t: 'skip' }); },
  uitslag(m) { put(`<div class="vul wacht res"><h1>${esc(m.title)}</h1>${avatar(me.av)}<p style="font-size:21px">${esc(m.sub)}</p></div>`, 'uitslag'); m.ok ? Snd.good() : Snd.bad(); buzz(m.ok ? [40, 40, 40] : 200); },
  einde(m) { put(`<div class="vul wacht res"><h1>${esc(m.title)}</h1>${avatar(me.av)}<p style="font-size:21px">${esc(m.sub)}</p>${m.cap ? '<button class="knop" id="nog">Nog een keer</button>' : ''}</div>`, 'einde'); if (m.win) Snd.fanfare(); if ($('#nog')) $('#nog').onclick = () => send({ t: 'opnieuw' }); },
  mc(m) { const K = ['#ffd31a', '#62d0ff', '#ff9d8a', '#c5a5ff']; put(`<div class="tb"><i></i></div><p class="vraag">${esc(m.q)}</p><div class="mcs">${m.opts.map((o, i) => `<button data-i="${i}" style="--k:${K[i]}"><small>${'ABCD'[i]}</small>${esc(o)}</button>`).join('')}</div>`, m.key); timer(m); const box = $('.mcs'), pick = i => { box.classList.add('gekozen'); box.children[i].classList.add('aan'); }; if (m.pick !== undefined) pick(m.pick); box.onclick = e => { const b = e.target.closest('button'); if (!b || box.classList.contains('gekozen')) return; Snd.pop(); buzz(30); pick(+b.dataset.i); send({ t: 'ans', key: m.key, i: +b.dataset.i }); }; },
  typ(m) {
    if (cur !== m.key) { put(`<div class="tb"><i></i></div><div class="typ"><p class="vraag">${esc(m.prompt)}</p><form><input id="ty" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" maxlength="40" placeholder="Typ je antwoord" aria-label="Je antwoord"><button class="knop">Gok</button></form><div class="log" role="status">${esc(m.sub)}</div><div class="gev"></div>${m.grid ? `<div class="pg">${m.grid.map(w => `<div>${esc(w)}</div>`).join('')}</div>` : ''}</div>`, m.key); const f = $('.typ form'), i = $('#ty'); f.onsubmit = e => { e.preventDefault(); const v = i.value.trim(); if (v) send({ t: 'typ', key: m.key, txt: v }); i.value = ''; i.focus(); }; f.querySelector('button').onpointerdown = e => e.preventDefault(); i.focus(); }
    timer(m); $('.gev').innerHTML = m.found.map(w => w ? `<span>${esc(w)}</span>` : '<span class="leeg">?</span>').join(''); if (m.dood || m.found.every(Boolean)) { $('.typ form').hidden = true; $('#ty').blur(); $('.log').textContent = m.dood ? 'Jullie tijd is op. Moedig de anderen aan!' : 'Alles gevonden!'; }
  },
  pad(m) { if (cur !== 'pad') pad.start(m); }
};
function typedBack(m) { const l = $('.log'); if (!l) return; l.textContent = m.ok ? `"${m.txt}" is juist!` : m.dub ? `"${m.txt}" is al gevonden` : `"${m.txt}" is het niet`; if (m.ok) { Snd.good(); buzz(60); } else { Snd.tick(); const f = $('.typ form'); f.classList.remove('schud'); void f.offsetWidth; f.classList.add('schud'); } }

/* ---------- controller ---------- */
const pad = {
  on: false, s: 0, g: 0, b: 0, tilt: false, h: null, it: null, last: '', lastT: 0,
  stop() { if (!this.on) return; this.on = false; clearInterval(this.h); removeEventListener('deviceorientation', this.ori); removeEventListener('keydown', this.key); removeEventListener('keyup', this.key); },
  start(m) {
    put(`<div id="pad" style="--c:${esc(m.color)}"><div class="kop"><b>${esc(m.name)}</b><button id="tilt">Kantelen: uit</button></div><div id="stuur" aria-label="Stuur"><i></i></div><div id="rechts"><button id="ding" class="leeg">Geen<br>voorwerp</button><button id="gas">GAS</button><button id="rem">Rem</button></div></div>`, 'pad');
    Object.assign(this, { on: true, s: 0, g: 0, b: 0, it: null, last: '' }); const st = $('#stuur'), kn = st.firstChild; let id = null;
    const mv = e => { const r = st.getBoundingClientRect(), R = Math.max(50, r.width / 2 - 48); this.s = clamp((e.clientX - r.left - r.width / 2) / R, -1, 1); kn.style.transform = `translateX(${this.s * R}px)`; };
    st.onpointerdown = e => { if (this.tilt) return; id = e.pointerId; try { st.setPointerCapture(id); } catch {} mv(e); }; st.onpointermove = e => { if (e.pointerId === id) mv(e); }; st.onpointerup = st.onpointercancel = e => { if (e.pointerId !== id) return; id = null; this.s = 0; kn.style.transform = ''; };
    const hold = (el, k) => { el.onpointerdown = e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {} this[k] = 1; el.classList.add('in'); buzz(12); }; el.onpointerup = el.onpointercancel = () => { this[k] = 0; el.classList.remove('in'); }; }; hold($('#gas'), 'g'); hold($('#rem'), 'b'); $('#ding').onpointerdown = e => { e.preventDefault(); if (this.it) { send({ t: 'ding' }); buzz(40); } };
    app.oncontextmenu = e => e.preventDefault(); $('#pad').addEventListener('touchmove', e => e.preventDefault(), { passive: false });
    this.ori = e => { if (e.beta === null) return; const r = Math.PI / 180, B = e.beta * r, C = e.gamma * r, ux = -Math.cos(B) * Math.sin(C), uy = Math.sin(B), uz = Math.cos(B) * Math.cos(C), a = ((screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0) * r, sx = ux * Math.cos(a) - uy * Math.sin(a), sy = ux * Math.sin(a) + uy * Math.cos(a), t = Math.atan2(-sx, Math.hypot(sy, uz)) / r; this.s = Math.abs(t) < 3 ? 0 : clamp((t - Math.sign(t) * 3) / 27, -1, 1); const R = Math.max(50, st.clientWidth / 2 - 48); kn.style.transform = `translateX(${this.s * R}px)`; };
    const setTilt = async () => { if (this.tilt) { this.tilt = false; removeEventListener('deviceorientation', this.ori); this.s = 0; kn.style.transform = ''; } else { try { const D = window.DeviceOrientationEvent; if (!D) throw 0; if (D.requestPermission && await D.requestPermission() !== 'granted') throw 0; addEventListener('deviceorientation', this.ori); this.tilt = true; } catch { $('#tilt').textContent = 'Kantelen kan niet'; return; } } $('#tilt').textContent = 'Kantelen: ' + (this.tilt ? 'aan' : 'uit'); }; $('#tilt').onclick = setTilt; this.tilt = false;
    this.key = e => { const d = e.type === 'keydown' ? 1 : 0; if (e.key === 'ArrowLeft') this.s = -d; if (e.key === 'ArrowRight') this.s = d; if (e.key === 'ArrowUp') this.g = d; if (e.key === 'ArrowDown') this.b = d; if (e.key === ' ' && d) send({ t: 'ding' }); }; addEventListener('keydown', this.key); addEventListener('keyup', this.key);
    this.h = setInterval(() => { const m = { t: 'ctl', s: Math.round(this.s * 50) / 50, g: this.g, b: this.b }, j = JSON.stringify(m), n = Date.now(); if (n - this.lastT < (net && net.slow ? 90 : 0)) return; if (j !== this.last || n - this.lastT > 400) { this.last = j; this.lastT = n; send(m); } }, 40);
  },
  item(it) { this.it = it; const d = $('#ding'); if (!d) return; d.classList.toggle('leeg', !it); d.innerHTML = it ? itemIcon(it) + '<br>' + ITEMS[it].n : 'Geen<br>voorwerp'; if (it) { Snd.good(); buzz([30, 30, 30]); } },
  hit() { buzz(300); Snd.bad(); }
};
document.addEventListener('visibilitychange', () => { if (!document.hidden && joined) { try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch {} } });
addEventListener('pointerdown', () => Snd.init(), { once: true });
codeScreen();
