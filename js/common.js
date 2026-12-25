// Gedeeld door tv en speler: avatars, iconen, geluid, antwoorden vergelijken.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = rnd(i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- avatars ---------- */
const INK = '#14123a';
const AV = {
  c: ['#ff5a4e','#ff9d1f','#ffd31a','#7ed321','#13b88a','#28b7f5','#3f5bff','#9a5bff','#ff6fb5','#f4efe6','#8a5a3c','#5d6785'],
  b: [ // lichaamsvormen in een vak van 100x100
    'M50 16C75 16 86 36 86 58V100H14V58C14 36 25 16 50 16Z',
    'M20 26Q50 14 80 26Q88 30 87 42L84 100H16L13 42Q12 30 20 26Z',
    'M50 14Q62 14 68 32Q90 50 88 78Q88 92 84 100H16Q12 92 12 78Q10 50 32 32Q38 14 50 14Z',
    'M16 100V50Q16 40 22 34L26 18L42 26Q50 24 58 26L74 18L78 34Q84 40 84 50V100Z',
    'M14 100V56Q10 44 20 40Q18 26 32 28Q38 14 50 20Q62 14 68 28Q82 26 80 40Q90 44 86 56V100Z',
    'M50 12L62 28L80 26L80 44L92 56L84 72V100H16V72L8 56L20 44L20 26L38 28Z'
  ],
  e: [
    `<g fill="#fff" stroke="${INK}" stroke-width="3"><circle cx="36" cy="50" r="10"/><circle cx="64" cy="50" r="10"/></g><g fill="${INK}"><circle cx="38" cy="51" r="5"/><circle cx="62" cy="51" r="5"/></g>`,
    `<circle cx="50" cy="48" r="16" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="51" cy="50" r="8" fill="${INK}"/><circle cx="54" cy="46" r="3" fill="#fff"/>`,
    `<g fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"><path d="M27 52Q36 40 44 52M56 52Q64 40 73 52"/></g>`,
    `<g fill="#fff" stroke="${INK}" stroke-width="3"><circle cx="36" cy="50" r="11"/><circle cx="64" cy="50" r="11"/></g><g fill="${INK}"><circle cx="38" cy="53" r="5"/><circle cx="62" cy="53" r="5"/><path d="M22 36L47 44V49L22 41ZM78 36L53 44V49L78 41Z"/></g>`,
    `<g fill="${INK}"><circle cx="36" cy="50" r="8"/><circle cx="64" cy="50" r="8"/></g><g fill="#fff"><circle cx="39" cy="47" r="3"/><circle cx="67" cy="47" r="3"/></g>`,
    `<g fill="#fff" stroke="${INK}" stroke-width="3"><circle cx="28" cy="50" r="8"/><circle cx="50" cy="44" r="9"/><circle cx="72" cy="50" r="8"/></g><g fill="${INK}"><circle cx="29" cy="51" r="4"/><circle cx="50" cy="45" r="4.5"/><circle cx="71" cy="51" r="4"/></g>`,
    `<g fill="#ffd31a" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"><path d="M36 38L39.5 46L48 47L41.500 52.500L43.500 61L36 56.500L28.500 61L30.500 52.500L24 47L32.500 46Z"/><path d="M64 38L67.500 46L76 47L69.500 52.500L71.500 61L64 56.500L56.500 61L58.500 52.500L52 47L60.500 46Z"/></g>`,
    `<circle cx="36" cy="50" r="10" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="38" cy="51" r="5" fill="${INK}"/><path d="M55 51Q64 58 74 49" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`
  ],
  m: [
    `<path d="M38 72Q50 84 62 72" fill="none" stroke="${INK}" stroke-width="4.500" stroke-linecap="round"/>`,
    `<path d="M34 69H66Q64 88 50 88Q36 88 34 69Z" fill="${INK}"/><path d="M42 84Q50 76 58 84Q50 90 42 84Z" fill="#ff5a6e"/>`,
    `<rect x="35" y="69" width="30" height="13" rx="6" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M42.500 69V82M50 69V82M57.500 69V82" stroke="${INK}" stroke-width="2.500"/>`,
    `<ellipse cx="50" cy="77" rx="7" ry="8.500" fill="${INK}"/>`,
    `<path d="M37 72H63" stroke="${INK}" stroke-width="4.500" stroke-linecap="round"/><path d="M50 73H61V80Q55.500 87 50 80Z" fill="#ff5a6e" stroke="${INK}" stroke-width="2.500"/>`,
    `<path d="M35 71Q50 82 65 71" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M40 74L43 83L47 77ZM60 74L57 83L53 77Z" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
    `<path d="M36 77Q42 69 50 77T64 75" fill="none" stroke="${INK}" stroke-width="4.500" stroke-linecap="round"/>`
  ],
  h: [
    '',
    `<path d="M50 22V6" stroke="${INK}" stroke-width="4"/><circle cx="50" cy="2" r="7" fill="#ff5a4e" stroke="${INK}" stroke-width="3"/>`,
    `<path d="M28 26L24 0L40 12L50 -4L60 12L76 0L72 26Z" fill="#ffd31a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="16" r="4" fill="#ff5a4e"/>`,
    `<path d="M20 30Q20 2 50 2Q80 2 80 30Z" fill="#3f5bff" stroke="${INK}" stroke-width="3"/><path d="M48 30Q78 24 98 34Q80 40 48 36Z" fill="#2338c9" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
    `<path d="M50 24L38 -2L32 22M50 24L50 -10L42 20M50 24L64 -2L68 22" fill="#13b88a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
    `<path d="M30 26Q12 14 18 -6Q30 0 40 20ZM70 26Q88 14 82 -6Q70 0 60 20Z" fill="#f4efe6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
    `<path d="M50 -14L72 26H28Z" fill="#ff6fb5" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M38 9L62 9M33 18H67" stroke="#ffd31a" stroke-width="4"/><circle cx="50" cy="-14" r="6" fill="#fff" stroke="${INK}" stroke-width="3"/>`,
    `<path d="M24 28Q24 4 50 4Q76 4 76 28Z" fill="#ffd31a" stroke="${INK}" stroke-width="3"/><path d="M50 4V-6M28 -8Q50 -16 50 -6Q50 4 72 -8" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M42 28Q40 12 50 4Q60 12 58 28Z" fill="#ff5a4e"/>`,
    `<path d="M30 24H70V-8H30Z" fill="${INK}"/><path d="M16 24H84" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M30 14H70" stroke="#ff5a4e" stroke-width="7"/>`,
    `<path d="M16 44Q12 6 50 6Q88 6 84 44" fill="none" stroke="${INK}" stroke-width="7"/><rect x="6" y="38" width="15" height="26" rx="7" fill="#ff5a4e" stroke="${INK}" stroke-width="3"/><rect x="79" y="38" width="15" height="26" rx="7" fill="#ff5a4e" stroke="${INK}" stroke-width="3"/>`,
    `<path d="M50 20L30 4V34ZM50 20L70 4V34Z" fill="#ff6fb5" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="19" r="7" fill="#ffd31a" stroke="${INK}" stroke-width="3"/>`
  ],
  x: [
    '',
    `<g fill="none" stroke="${INK}" stroke-width="4"><circle cx="35" cy="50" r="15"/><circle cx="65" cy="50" r="15"/></g>`,
    `<path d="M18 42H82V50Q80 62 66 62Q54 62 50 52Q46 62 34 62Q20 62 18 50Z" fill="${INK}"/><path d="M26 47L36 47L30 55Z" fill="#fff" opacity=".5"/>`,
    `<g fill="#ff5a6e" opacity=".55"><ellipse cx="25" cy="66" rx="8" ry="5"/><ellipse cx="75" cy="66" rx="8" ry="5"/></g>`,
    `<path d="M50 65Q40 58 28 68Q38 74 50 69Q62 74 72 68Q60 58 50 65Z" fill="${INK}"/>`,
    `<path d="M74 34L88 48M76 46L86 36" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
    `<g fill="${INK}" opacity=".4"><circle cx="24" cy="65" r="2.500"/><circle cx="31" cy="69" r="2.500"/><circle cx="70" cy="69" r="2.500"/><circle cx="77" cy="65" r="2.500"/></g>`
  ]
};
const AV_KEYS = ['b','c','e','m','h','x'];
const randomAv = () => Object.fromEntries(AV_KEYS.map(k => [k, rnd(AV[k].length)]));
const cleanAv = a => Object.fromEntries(AV_KEYS.map(k => [k, clamp(Math.floor(+(a && a[k]) || 0), 0, AV[k].length - 1)]));
let avId = 0;
function avatar(a, cls = '') {
  a = cleanAv(a); const id = 'av' + (++avId), d = AV.b[a.b];
  return `<svg class="av ${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="-4 -24 108 126" aria-hidden="true"><defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs>` +
    `<path d="${d}" fill="${AV.c[a.c]}"/><g clip-path="url(#${id})"><path d="M72 0H110V110H60Q88 70 72 0Z" fill="${INK}" opacity=".14"/><ellipse cx="32" cy="32" rx="12" ry="7" fill="#fff" opacity=".35" transform="rotate(-30 32 32)"/></g>` +
    `<path d="${d}" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>${AV.h[a.h]}${AV.e[a.e]}${AV.m[a.m]}${AV.x[a.x]}</svg>`;
}

/* ---------- voorwerpen in de kartrace ---------- */
const ITEMS = {
  turbo:  { n: 'Turbo', u: 'Even superhard vooruit', s: `<path d="M30 78Q18 66 34 42Q46 20 70 14Q68 40 48 58Q32 74 30 78Z" fill="#ff5a4e" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><circle cx="54" cy="34" r="8" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M26 62L10 88L36 76Z" fill="#ffd31a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` },
  banaan: { n: 'Banaan', u: 'Leg achter je, wie erover rijdt tolt rond', s: `<path d="M22 24Q26 66 80 62Q84 70 76 76Q20 92 12 30Z" fill="#ffd31a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M12 30L10 18L22 16L22 26Z" fill="#8a5a3c" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` },
  sneeuw: { n: 'Sneeuwbal', u: 'Rolt naar wie voor je rijdt', s: `<circle cx="50" cy="50" r="32" fill="#eaf8ff" stroke="${INK}" stroke-width="4"/><path d="M50 28V72M31 39L69 61M69 39L31 61" stroke="#28b7f5" stroke-width="6" stroke-linecap="round"/>` },
  schild: { n: 'Schild', u: 'Houdt één aanval tegen', s: `<path d="M50 12L82 24Q84 66 50 88Q16 66 18 24Z" fill="#28b7f5" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M50 24V76Q74 60 72 31Z" fill="#fff" opacity=".5"/>` },
  mega:   { n: 'Mega', s: `<path d="M50 10L62 36L90 39L69 58L75 86L50 71L25 86L31 58L10 39L38 36Z" fill="#ff6fb5" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M38 60L50 40L62 60Z" fill="#fff"/>`, u: 'Word reusachtig en duw iedereen weg' },
  turbo3: { n: '3x turbo', u: 'Drie keer na elkaar vlammen', s: `<g transform="translate(0 2) scale(.6)"><path d="M30 78Q18 66 34 42Q46 20 70 14Q68 40 48 58Q32 74 30 78Z" fill="#ff5a4e" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M26 62L10 88L36 76Z" fill="#ffd31a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g><g transform="translate(38 2) scale(.6)"><path d="M30 78Q18 66 34 42Q46 20 70 14Q68 40 48 58Q32 74 30 78Z" fill="#ff5a4e" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M26 62L10 88L36 76Z" fill="#ffd31a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g><g transform="translate(19 38) scale(.6)"><path d="M30 78Q18 66 34 42Q46 20 70 14Q68 40 48 58Q32 74 30 78Z" fill="#ff5a4e" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M26 62L10 88L36 76Z" fill="#ffd31a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g>` },
  bliksem: { n: 'Bliksem', u: 'Alle anderen worden klein en traag', s: `<path d="M58 6L20 56H44L34 94L80 40H54L70 6Z" fill="#ffd31a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` },
  raket:  { n: 'Raket', u: 'Vlieg vanzelf vooruit, niets houdt je tegen', s: `<path d="M36 74Q50 100 64 74Z" fill="#ffd31a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M32 52L14 76L34 74ZM68 52L86 76L66 74Z" fill="#3f5bff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M32 76V40Q34 18 50 6Q66 18 68 40V76Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M35 30Q40 14 50 6Q60 14 65 30Z" fill="#ff5a4e" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="48" r="9" fill="#28b7f5" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` },
  bom:    { n: 'Bom', u: 'Gooi vooruit, boem voor wie dichtbij is', s: `<path d="M64 30Q70 10 86 18" fill="none" stroke="#8a5a3c" stroke-width="7" stroke-linecap="round"/><path d="M86 6L90 15L99 18L90 22L86 31L82 22L74 18L82 15Z" fill="#ffd31a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="46" cy="58" r="33" fill="#3b3f7a" stroke="${INK}" stroke-width="4"/><circle cx="35" cy="45" r="8" fill="#fff" opacity=".8"/><circle cx="38" cy="62" r="5" fill="#fff"/><circle cx="56" cy="62" r="5" fill="#fff"/>` },
  inkt:   { n: 'Inkt', u: 'Spuit inkt op het scherm van wie voor je rijdt', s: `<path d="M20 50Q18 12 50 12Q82 12 80 50Q80 62 88 76Q90 86 80 84Q70 80 68 70Q68 90 58 90Q50 90 50 74Q50 90 42 90Q32 90 32 70Q30 80 20 84Q10 86 12 76Q20 62 20 50Z" fill="#8b5cf6" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><circle cx="38" cy="46" r="8" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><circle cx="62" cy="46" r="8" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` },
  turbo2: { n: '2x turbo', s: `<g transform="translate(0 20) scale(.6)"><path d="M30 78Q18 66 34 42Q46 20 70 14Q68 40 48 58Q32 74 30 78Z" fill="#ff5a4e" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M26 62L10 88L36 76Z" fill="#ffd31a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g><g transform="translate(38 20) scale(.6)"><path d="M30 78Q18 66 34 42Q46 20 70 14Q68 40 48 58Q32 74 30 78Z" fill="#ff5a4e" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M26 62L10 88L36 76Z" fill="#ffd31a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g>` }
};
const POWER = Object.keys(ITEMS).filter(k => ITEMS[k].u);
const itemIcon = k => ITEMS[k] ? `<svg viewBox="0 0 100 100" class="item" aria-label="${ITEMS[k].n}">${ITEMS[k].s}</svg>` : '';

/* ---------- getypte antwoorden ---------- */
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, 'en').replace(/[^a-z0-9 ]+/g, ' ').replace(/\b(de|het|een|the|la|le)\b/g, ' ').replace(/\s+/g, ' ').trim();
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; }
  return p[b.length];
}
// true als wat je typte dicht genoeg bij een van de goede antwoorden zit (typfouten mogen)
function match(guess, oks) {
  const g = norm(guess).slice(0, 40), G = g.replace(/ /g, ''); if (!g) return false;
  return oks.some(o => {
    const n = norm(o), O = n.replace(/ /g, ''); if (!O) return false;
    if (G === O) return true;
    if (/^\d+$/.test(O)) return g.split(' ').includes(O);
    if ((' ' + g + ' ').includes(' ' + n + ' ')) return true;
    const tol = O.length >= 9 ? 2 : O.length >= 5 ? 1 : 0;
    return tol > 0 && (lev(G, O) <= tol || g.split(' ').some(w => lev(w, O) <= tol));
  });
}

/* ---------- geluid (alles gemaakt met code, geen bestanden) ---------- */
const Snd = {
  ctx: null, master: null, mus: null, muted: false,
  init() { if (this.ctx) { this.ctx.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.ctx = new C(); this.master = this.ctx.createGain(); this.master.gain.value = .5; this.master.connect(this.ctx.destination); this.mus = this.ctx.createGain(); this.mus.gain.value = .22; this.mus.connect(this.master); },
  note(f, t = 0, d = .15, type = 'square', v = .3, to, out) {
    if (!this.ctx || this.muted) return; const c = this.ctx, T = c.currentTime + t, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, T); if (to) o.frequency.exponentialRampToValueAtTime(to, T + d);
    g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(v, T + .01); g.gain.exponentialRampToValueAtTime(.0001, T + d);
    o.connect(g); g.connect(out || this.master); o.start(T); o.stop(T + d + .05);
  },
  noise(t = 0, d = .2, v = .2, f = 1200, out) {
    if (!this.ctx || this.muted) return; const c = this.ctx, T = c.currentTime + t, n = c.sampleRate * d, b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; g.gain.value = v; s.connect(q); q.connect(g); g.connect(out || this.master); s.start(T);
  },
  tick() { this.note(880, 0, .05, 'square', .12); },
  tock() { this.note(1320, 0, .08, 'square', .2); },
  good() { [523, 659, 784, 1047].forEach((f, i) => this.note(f, i * .08, .2, 'triangle', .4)); },
  bad() { this.note(220, 0, .35, 'sawtooth', .25, 90); },
  pop() { this.note(380, 0, .1, 'sine', .4, 900); },
  whoosh() { this.noise(0, .45, .5, 900); },
  boing() { this.note(160, 0, .3, 'sine', .5, 520); },
  boost() { this.note(200, 0, .4, 'sawtooth', .14, 900); this.noise(0, .4, .25, 1800); },
  zap() { this.noise(0, .5, .7, 3000); this.note(1400, 0, .5, 'sawtooth', .25, 70); },
  boem() { this.noise(0, .6, .9, 220); this.note(120, 0, .6, 'sine', .8, 35); },
  spetter() { this.noise(0, .25, .5, 500); this.note(500, .05, .25, 'sine', .4, 130); },
  beep(hi) { this.note(hi ? 1046 : 523, 0, hi ? .6 : .25, 'square', .3); },
  fanfare() { [[523, 0], [523, .14], [523, .28], [698, .42], [880, .7], [784, .9], [1047, 1.1]].forEach(([f, t]) => { this.note(f, t, .32, 'sawtooth', .18); this.note(f / 2, t, .32, 'triangle', .3); }); this.noise(1.1, .8, .3, 5000); },
  timer: null,
  music(kind) { // klein sequencertje: elke ronde een andere groove
    clearInterval(this.timer); this.timer = null; if (!kind || !this.ctx) return;
    const S = { lobby: [118, [0, 0, 7, 0, 5, 5, 3, 7], [0, 3, 7, 10, 12, 10, 7, 3]], denk: [96, [0, 0, 0, 7, 0, 0, 5, 3], [12, 0, 7, 0, 10, 0, 7, 0]], race: [158, [0, 0, 12, 0, 5, 5, 7, 7], [12, 16, 19, 24, 19, 16, 12, 7]], finale: [132, [0, 0, 1, 0, 0, 0, 3, 1], [12, 13, 12, 8, 12, 13, 15, 13]] }[kind];
    const [bpm, bas, mel] = S, st = 30 / bpm, hz = n => 110 * 2 ** (n / 12); let i = 0, next = this.ctx.currentTime + .1;
    this.timer = setInterval(() => { while (next < this.ctx.currentTime + .25) { const t = next - this.ctx.currentTime, k = i % 8, bar = Math.floor(i / 16) % 4, tr = [0, 0, 5, 3][bar];
      this.note(hz(bas[k] + tr), t, st * .9, 'triangle', .8, 0, this.mus); if (k % 2 || kind === 'race') this.note(hz(mel[(k + bar * 2) % 8] + 12 + tr), t, st * .6, 'square', .16, 0, this.mus);
      if (k % 4 === 0) this.note(130, t, .12, 'sine', 1, 45, this.mus); if (k % 4 === 2) this.noise(t, .1, .5, 2500, this.mus); this.noise(t, .03, .2, 8000, this.mus); i++; next += st; } }, 80);
  },
  duck(on) { if (this.mus) this.mus.gain.linearRampToValueAtTime(on ? .07 : .22, this.ctx.currentTime + .2); }
};
// iPhone en iPad: geluid ook als de stille knop aanstaat, en weer aan na een telefoontje of een ander tabblad
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
for (const e of ['pointerdown', 'touchend', 'keydown']) addEventListener(e, () => { if (Snd.ctx && Snd.ctx.state !== 'running' && !(typeof paused !== 'undefined' && paused)) Snd.ctx.resume(); }, { passive: true });
