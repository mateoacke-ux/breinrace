// Telefoon of tablet van een speler.
const app = $('#app'), netb = $('#net'), LS = 'breinrace-speler';
let me = {}; try { me = JSON.parse(localStorage.getItem(LS)) || {}; } catch {}
let pid; try { pid = sessionStorage.getItem('br-id') || me.pid; } catch {} if (!/^[0-9a-f]{16}$/.test(pid || '')) pid = newId();
me = { sinds: me.sinds || 0, name: me.name || '', av: cleanAv(me.av || randomAv()), code: me.code || '', pid };
const vergeet = () => { me.sinds = 0; store(); };
const store = () => { try { localStorage.setItem(LS, JSON.stringify(me)); sessionStorage.setItem('br-id', pid); } catch {} }; store();
let net = null, cur = '', bar = null, joined = false;
const bg = c => { document.body.style.setProperty('--bg', c || '#3a0f2a'); };
const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch {} };
const send = m => net && net.send(m);
const note = t => { netb.hidden = !t; netb.textContent = t || ''; };
function put(html, key) { cur = key; clearInterval(bar); document.body.className = ''; app.innerHTML = html; app.scrollTop = 0; }

/* ---------- code, naam, avatar ---------- */
function codeScreen(err = '') {
  const u = new URLSearchParams(location.search).get('code') || ''; put(`<form class="vul" id="f"><div class="mini"><span>Spookhotel</span><b>Middernacht</b></div><p>Tik de code in die op de tv staat</p><input class="kode" id="code" maxlength="4" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" aria-label="Code" value="${esc(u.slice(0, 4).toUpperCase())}"><p class="fout">${esc(err)}</p><button class="knop">Verder</button></form>`, 'code');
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
  put(`<div class="vul wacht">${avatar(me.av)}<h1>${terug ? 'Terug naar je kamer…' : 'Verbinden met de tv…'}</h1><p>Code ${esc(me.code)}</p><button class="knop wit" id="terug">Terug</button></div>`, 'verbind'); $('#terug').onclick = () => { net && net.close(); net = null; note(); vergeet(); codeScreen(); };
  net && net.close(); net = NetPlayer(me.code, pid, hello, onMsg, s => { if (s === 'ok') return note(); if (joined) return note('Verbinding kwijt. Even geduld, we proberen opnieuw…'); note(s === 'geen' ? `Geen spel gevonden met code ${me.code}. Klopt de code?` : 'Verbinden lukt nog niet. Heb je internet?'); });
}

/* ---------- berichten van de tv ---------- */
const DK = { '#ffc45c': '#8a4b06', '#ff7a6b': '#96222a', '#4ecbe8': '#0c5673', '#7fe08a': '#14602f', '#ff93cf': '#8f2465', '#b99bff': '#4b2c96' };
const wakker = () => { try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch {} };
let bewaard = 0; const SPOOK = '<svg class="spk" viewBox="0 0 100 120" aria-hidden="true"><path d="M50 6C78 6 88 30 88 58V108L74 96L62 110L50 97L38 110L26 96L12 108V58C12 30 22 6 50 6Z" fill="#e2fff4" stroke="#160b20" stroke-width="5" stroke-linejoin="round"/><ellipse cx="36" cy="46" rx="8" ry="12" fill="#160b20"/><ellipse cx="64" cy="46" rx="8" ry="12" fill="#160b20"/><ellipse class="muil" cx="50" cy="74" rx="11" ry="14" fill="#160b20"/></svg>';
function onMsg(m) {
  if (Date.now() - bewaard > 2e4 && joined) { bewaard = me.sinds = Date.now(); store(); }
  if (m.t === 'p') return send({ t: 'p' }); if (m.t === 'ken-je-niet') return send(hello());
  if (m.t === 'vol') { net.close(); net = null; vergeet(); return codeScreen('Dit hotel zit vol (24 gasten).'); }
  if (m.t === 'welkom') { joined = true; bewaard = me.sinds = Date.now(); store(); note(); return wakker(); }
  if (m.t === 'lobby') return lobbyScreen(m); if (m.t === 'boe') return boe(); if (m.t === 'tik') return tik(m);
  if (m.t === 'view') { bg(DK[m.color]); (V[m.v] || (() => {}))(m); }
}
function boe() { const d = document.createElement('div'); d.className = 'boe'; d.innerHTML = SPOOK + '<b>BOE!</b>'; document.body.append(d); buzz([200, 60, 300]); Snd.bad(); setTimeout(() => d.remove(), 1500); }
function lobbyScreen(m) {
  if (cur === 'avatar') return; bg(); put(`<div class="vul wacht in"><h1>Je bent ingecheckt!</h1><button class="gooiav" aria-label="Laat jezelf over het tv-scherm vliegen">${avatar(me.av)}</button><p>${m.n === 1 ? 'Jij bent de eerste gast.' : `Er zijn al ${m.n} gasten.`} Straks verdeelt de tv de teams.</p>${m.cap ? `<div class="seg"><button data-l="kort" class="${m.len === 'kort' ? 'aan' : ''}">Kort, ±20 min</button><button data-l="normaal" class="${m.len !== 'kort' ? 'aan' : ''}">Lang, ±30 min</button></div><button class="knop" id="st">Iedereen is er!</button>` : ''}<button class="knop wit" id="av">Avatar aanpassen</button></div>`, 'lobby');
  document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => send({ t: 'len', len: b.dataset.l })); if ($('#st')) $('#st').onclick = () => send({ t: 'start' }); $('.gooiav').onclick = gooi; $('#av').onclick = avatarScreen;
}
const gooi = () => { Snd.boing(); send({ t: 'gooi' }); };
function timer(m) { const i = $('.tb i'), end = Date.now() + m.left * 1000; clearInterval(bar); const f = () => { if (!i.isConnected) return clearInterval(bar); i.style.width = clamp((end - Date.now()) / 10 / m.time, 0, 100) + '%'; }; f(); bar = setInterval(f, 100); }
const TB = '<div class="tb"><i></i></div>', vraagt = t => `<p class="vraag">${t}</p>`;
const schud = () => { const f = $('.typ form'); if (!f) return; Snd.tick(); f.classList.remove('schud'); void f.offsetWidth; f.classList.add('schud'); };
const klaarTxt = (t = 'Verstuurd!') => { const d = document.createElement('p'); d.className = 'sent'; d.textContent = t + ' Kijk naar de tv.'; app.append(d); };
function tik(m) { const l = $('.log'); if (!l) return; l.textContent = m.x || (m.ok ? `Ja! Het is ${m.txt}!` : `"${m.txt}" is het niet`); l.classList.toggle('goed', !!m.ok); if (m.ok) { Snd.good(); buzz([40, 40, 40]); if (!m.verder) { $('.typ form').hidden = true; $('#ty').blur(); } } else { schud(); buzz(60); } }
const typveld = knop => `<form><input id="ty" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" maxlength="34" placeholder="Typ hier" aria-label="Je antwoord"><button class="knop">${knop}</button></form><div class="log" role="status"></div>`;
function typ(key) { const i = $('#ty'), f = $('.typ form'); f.onsubmit = e => { e.preventDefault(); const v = i.value.trim(); i.focus(); if (!v) return; send({ t: 'raad', key, txt: v }); i.value = ''; }; f.querySelector('button').onpointerdown = e => e.preventDefault(); i.focus(); }
function kiesUit(box, stuur) { box.onclick = e => { const b = e.target.closest('[data-i]'); if (!b || box.classList.contains('gekozen')) return; Snd.pop(); buzz(30); box.classList.add('gekozen'); b.classList.add('aan'); stuur(+b.dataset.i); }; }
const K4 = ['#ffc45c', '#4ecbe8', '#ff7a6b', '#b99bff'];
const V = {
  wacht(m) { put(`<div class="vul wacht"><h1>${esc(m.title)}</h1><button class="gooiav" aria-label="Laat jezelf over het tv-scherm vliegen">${avatar(me.av)}</button><p>${esc(m.sub)}</p><p>Tik op jezelf om op tv te springen</p>${m.cap && m.skip ? '<button class="knop wit" id="skip">Sla over</button>' : ''}</div>`, 'wacht'); $('.gooiav').onclick = gooi; if ($('#skip')) $('#skip').onclick = () => send({ t: 'skip' }); },
  sleutel(m) { const k = 'sleutel' + m.name; const nieuw = cur !== k; put(`<div class="vul"><h1>Jouw team</h1><div class="pas ${nieuw ? 'nieuw' : ''}" style="--c:${esc(m.color)}"><small>Kamersleutel</small><b>${esc(m.name)}</b><div>${m.met.map(p => `<figure>${avatar(p.av)}<figcaption>${esc(p.name)}</figcaption></figure>`).join('')}</div></div><p>Zoek je teamgenoten en ga samen zitten!</p></div>`, k); if (nieuw) { Snd.fanfare(); buzz([60, 40, 60, 40, 160]); } },
  uitslag(m) { put(`<div class="vul wacht res ${m.ok ? 'ok' : ''}"><h1>${esc(m.title)}</h1>${avatar(me.av)}<p class="groot">${esc(m.sub)}</p></div>`, 'uitslag'); m.ok ? Snd.good() : Snd.bad(); buzz(m.ok ? [40, 40, 40] : 200); },
  einde(m) { put(`<div class="vul wacht res ${m.win ? 'ok' : ''}"><h1>${esc(m.title)}</h1>${avatar(me.av)}<p class="groot">${esc(m.sub)}</p>${m.cap ? '<button class="knop" id="nog">Nog een nacht</button>' : ''}<button class="knop wit" id="uit">Uitchecken</button></div>`, 'einde'); if (m.win) Snd.fanfare(); if ($('#nog')) $('#nog').onclick = () => send({ t: 'opnieuw' }); $('#uit').onclick = () => { net && net.close(); net = null; joined = false; vergeet(); codeScreen(); }; },
  mc(m) { if (cur === m.key) return; put(`${TB}${vraagt(esc(m.q))}<div class="mcs">${m.opts.map((x, i) => `<button data-i="${i}" style="--k:${K4[i]}"><small>${'ABCD'[i]}</small>${esc(x)}</button>`).join('')}</div>${m.durf ? '<button class="durf" id="durf" aria-pressed="false"><i></i><span><b>Durf</b> dubbel of min vijf</span></button>' : ''}`, m.key); timer(m); if (m.klaar) return $('.mcs').classList.add('gekozen'); let d = false; if (m.durf) $('#durf').onclick = e => { d = !d; e.currentTarget.setAttribute('aria-pressed', d); $('.mcs').classList.toggle('vuur', d); Snd[d ? 'boost' : 'pop'](); buzz(d ? [30, 30, 60] : 20); }; kiesUit($('.mcs'), i => { send({ t: 'ans', key: m.key, i, d }); if ($('#durf')) $('#durf').disabled = true; }); },
  typ(m) { if (cur === m.key) return; if (m.klaar) { put(TB + '<div class="vul"><h1>Je hebt het al!</h1></div>', m.key); return timer(m); } put(`${TB}<div class="typ"><div class="emo">${esc(m.emo)}</div>${vraagt(esc(m.q))}${typveld('Gok')}</div>`, m.key); timer(m); typ(m.key); },
  vloek(m) { if (cur !== m.key) { put(`<div class="typ vlk"><h1 class="beurt"></h1>${vraagt(esc(m.q) + '!')}${typveld('Zeg')}<div class="dreig">${SPOOK}</div></div>`, m.key); typ(m.key); } const nu = document.body.classList.contains('jij'); document.body.classList.toggle('jij', m.jij); $('.beurt').textContent = m.jij ? 'JULLIE BEURT!' : `${m.wie} heeft de vloek`; if (m.jij && !nu) { buzz([120, 60, 120]); Snd.tock(); } },
  deur(m) { if (cur === m.key) return; put(`${TB}${vraagt(esc(m.q))}<div class="deuren">${m.opts.map((x, i) => `<button data-i="${i}" style="--k:${K4[i]}"><span>${esc(x)}</span><i></i></button>`).join('')}</div>`, m.key); timer(m); if (m.klaar) $('.deuren').classList.add('gekozen'); else kiesUit($('.deuren'), i => send({ t: 'ans', key: m.key, i })); },
  heb(m) { if (cur === m.key) return; put(`${TB}${vraagt(esc(m.q))}${m.opts.length ? `<div class="heb">${m.opts.map((x, i) => `<button data-i="${i}">${esc(x)}</button>`).join('')}</div><p>Maar één iemand van je team heeft het juiste. Fout is omlaag!</p>` : '<div class="vul"><h1>Help je team!</h1><p>Roep wie moet drukken</p></div>'}`, m.key); timer(m); if (m.opts.length) kiesUit($('.heb'), i => send({ t: 'heb', key: m.key, i })); }
};
document.addEventListener('visibilitychange', () => { if (!document.hidden && joined) wakker(); });
addEventListener('pointerdown', () => Snd.init(), { once: true });
// herladen? meteen terug naar je kamer, zonder code of naam
const urlCode = (new URLSearchParams(location.search).get('code') || '').toUpperCase();
if (me.name && me.code && Date.now() - me.sinds < 3 * 36e5 && (!urlCode || urlCode === me.code)) connect(true); else codeScreen();
