// Ski-momenten kiezer. Knippen gebeurt op het toestel zelf; video's worden nooit geüpload.
// Met een code in de link (#k=...) gaan alleen overzichtsplaatjes naar het doorgeefluik (whoop/ski.js).
// De momenten staan in de link achter het #-teken en komen dus nooit op de server:
// base64url van JSON [[id, naamcode, begin, eind, titel], ...]
const $ = i => document.getElementById(i);
const el = (t, x, c) => { const e = document.createElement(t); e.textContent = x; if (c) e.className = c; return e; };
const say = (t, fout) => { $('status').textContent = t; $('status').className = fout ? 'err' : ''; };
const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const hash = t => { let h = 5381; for (const c of t) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
const idOf = f => 'v' + hash(f.name + '|' + f.size) + f.size.toString(36);

const files = new Map();
const API = 'https://breinrace.mateoacke.workers.dev/ski/';
const sent = new Set();
let moments = [], busy = false, result = null, sheets = [], MB, box = '', online = false;
const lib = async () => MB ??= await import('./mediabunny.mjs');

async function api(path, opt = {}) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 90000);
  try {
    const r = await fetch(API + path, { ...opt, signal: stop.signal, headers: { 'X-Ski-Code': box } });
    if (!r.ok) throw Object.assign(Error(r.status === 401 ? 'de code in je link klopt niet' : `versturen lukte niet (${r.status})`), { status: r.status });
    return r;
  } finally { clearTimeout(t); }
}
const asMoments = list => list.filter(m => Array.isArray(m) && m[2] >= 0 && m[3] > m[2] && m[3] - m[2] <= 60)
  .map(([id, naam, start, end, titel]) => ({ id: String(id), naam: String(naam), start, end, titel: String(titel) }));

// Haalt op wat Claude heeft gekozen en welke video's al bekeken zijn.
async function sync(all) {
  if (!box || busy || document.hidden) return;
  const d = await (await api('momenten')).json();
  for (const id of d.gezien) sent.add(id);
  if (all) for (const v of (await (await api('lijst')).json()).videos) sent.add(v.id);
  online = true;
  const next = asMoments(d.momenten);
  if (JSON.stringify(next) !== JSON.stringify(moments)) {
    const had = moments.length; moments = next;
    if (had && !busy) say('Claude heeft nieuwe momenten gekozen.');
  }
  draw();
}

function readMoments() {
  let code = location.hash.slice(1);
  try {
    if (code.startsWith('k=')) { box = code.slice(2); localStorage.setItem('ski-code', box); return; }
    if (!code && (box = localStorage.getItem('ski-code') || '')) return;
  } catch { if (code.startsWith('k=')) { box = code.slice(2); return; } }
  try { if (code) localStorage.setItem('ski-momenten', code); else code = localStorage.getItem('ski-momenten') || ''; } catch { /* privémodus */ }
  if (!code) return;
  try {
    const raw = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const list = JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, c => c.charCodeAt(0))));
    moments = asMoments(list);
  } catch { say('Deze link is niet compleet. Kopieer hem opnieuw uit de chat.', true); }
}
// Een video uit een zip wordt pas uitgepakt als hij nodig is, zodat er steeds maar één in het geheugen zit.
const real = f => f.load ? f.load() : f;
// Eerst exact, anders op naam: de iPhone kan een video opnieuw omzetten, waardoor de grootte verandert.
function fileFor(m) {
  if (files.has(m.id)) return files.get(m.id);
  const same = [...files.values()].filter(f => hash(f.name) === m.naam);
  return same.length === 1 ? same[0] : undefined;
}

async function open(f) {
  const m = await lib(), input = new m.Input({ formats: m.ALL_FORMATS, source: new m.BlobSource(f) });
  const v = await input.getPrimaryVideoTrack(), a = await input.getPrimaryAudioTrack().catch(() => null);
  if (!v) throw Error('geen beeld gevonden');
  return { m, input, v, a: a && await a.canDecode() ? a : null, dur: await input.computeDuration() };
}

// Beelden via de gewone videospeler, voor video's die de snelle manier niet kan lezen.
async function* slowFrames(f, times) {
  const v = document.createElement('video'), url = URL.createObjectURL(f);
  const on = (n, ms) => new Promise((ok, no) => {
    const t = setTimeout(() => no(Error('video reageert niet')), ms);
    v.addEventListener(n, () => { clearTimeout(t); ok(); }, { once: true });
    v.addEventListener('error', () => { clearTimeout(t); no(Error('dit toestel kan deze video niet lezen')); }, { once: true });
  });
  try {
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    const ready = on('loadeddata', 30000); v.src = url; v.load(); await ready;
    for (const t of times) {
      const target = Math.min(Math.max(t, 0.001), Math.max(0.001, v.duration - 0.05));
      if (Math.abs(v.currentTime - target) > 0.001) { const s = on('seeked', 15000); v.currentTime = target; await s; }
      yield { img: v, w: v.videoWidth, h: v.videoHeight };
    }
  } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
}
// Snelle manier, met een waakhond. Gaat het mis, dan gaat de langzame manier verder waar het stopte.
async function* frames(f, v, m, times, width) {
  let n = 0;
  try {
    if (!await v.canDecode()) throw Error('niet leesbaar');
    const it = new m.CanvasSink(v, { width, poolSize: 2 }).canvasesAtTimestamps(times);
    try {
      while (n < times.length) {
        let t;
        const r = await Promise.race([it.next(), new Promise((_, no) => { t = setTimeout(() => no(Error('vastgelopen')), 20000); })]).finally(() => clearTimeout(t));
        if (r.done) break;
        n++;
        yield r.value && { img: r.value.canvas, w: r.value.canvas.width, h: r.value.canvas.height };
      }
    } finally { it.return?.().catch?.(() => {}); }
  } catch (e) {
    console.warn('langzame manier vanaf beeld', n, e);
    yield* slowFrames(f, times.slice(n));
  }
}
function place(g, p, x, y, W, H, cover) {
  const k = (cover ? Math.max : Math.min)(W / p.w, H / p.h), w = p.w * k, h = p.h * k;
  g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.fillStyle = '#000'; g.fillRect(x, y, W, H);
  g.drawImage(p.img, x + (W - w) / 2, y + (H - h) / 2, w, h); g.restore();
}

async function render(list, tall) {
  const m = await lib(); let W = 1080, H = 1920;
  if (!tall) {
    const o = await open(await real(fileFor(list[0]))), k = Math.min(1, 1920 / Math.max(o.v.displayWidth, o.v.displayHeight));
    W = Math.round(o.v.displayWidth * k / 2) * 2; H = Math.round(o.v.displayHeight * k / 2) * 2; o.input.dispose?.();
  }
  const vc = await m.getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], { width: W, height: H, bitrate: 9e6 });
  if (!vc) throw Error('deze browser kan geen video maken');
  const ac = await m.getFirstEncodableAudioCodec(['aac', 'opus'], { numberOfChannels: 2, sampleRate: 48000, bitrate: 128000 });
  const cv = make(W, H), g = cv.getContext('2d');
  const out = new m.Output({ format: new m.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new m.BufferTarget() });
  const vs = new m.CanvasSource(cv, { codec: vc, bitrate: 9e6 }), as = ac && new m.AudioBufferSource({ codec: ac, bitrate: 128000 });
  out.addVideoTrack(vs, { frameRate: 30 }); if (as) out.addAudioTrack(as);
  await out.start();
  let frame = 0;
  for (const [n, q] of list.entries()) {
    const f = await real(fileFor(q)), { input, v, a, dur } = await open(f);
    try {
      const s = Math.min(q.start, Math.max(0, dur - 0.1)), e = Math.min(dur, q.end), N = Math.max(1, Math.round((e - s) * 30));
      if (as) {
        const ctx = new OfflineAudioContext(2, N * 1600, 48000);
        if (a) try {
          for await (const { buffer, timestamp } of new m.AudioBufferSink(a).buffers(s, e)) {
            const b = ctx.createBufferSource(), t = timestamp - s; b.buffer = buffer; b.connect(ctx.destination); b.start(Math.max(0, t), Math.max(0, -t));
          }
        } catch (x) { console.warn('geluid overgeslagen', x); }
        await as.add(await ctx.startRendering());
      }
      const wide = v.displayWidth > v.displayHeight, k = wide ? W / v.displayWidth : Math.max(W / v.displayWidth, H / v.displayHeight);
      const width = Math.max(2, Math.round(v.displayWidth * Math.min(1, tall ? k : W / v.displayWidth)));
      let i = 0;
      for await (const p of frames(f, v, m, Array.from({ length: N }, (_, j) => s + j / 30), width)) {
        if (p) place(g, p, 0, 0, W, H, !(tall && wide));
        await vs.add(frame / 30, 1 / 30); frame++;
        if (!(++i % 15)) { $('bar').value = (n + i / N) / list.length; say(`Moment ${n + 1} van ${list.length} wordt geknipt. Laat je scherm aan.`); }
      }
    } finally { input.dispose?.(); }
  }
  await out.finalize();
  return { blob: new Blob([out.target.buffer], { type: 'video/mp4' }), sound: !!as };
}

async function work(fn) {
  if (busy) return; busy = true; draw(); $('bar').hidden = false; $('bar').value = 0; let lock = null;
  try { lock = await navigator.wakeLock?.request('screen'); } catch { /* niet nodig */ }
  try { await fn(); } catch (e) { console.error(e); say('Dat lukte niet: ' + (e?.message || e), true); }
  lock?.release?.(); $('bar').hidden = true; busy = false; draw();
}
const cut = (list, tall, name) => work(async () => {
  say('Bezig met knippen. Laat je scherm aan.');
  const r = await render(list, tall); result = new File([r.blob], name, { type: 'video/mp4' });
  URL.revokeObjectURL($('play').src); $('play').src = URL.createObjectURL(r.blob); $('out').hidden = false; $('out').scrollIntoView({ block: 'center' });
  say(r.sound ? 'Je filmpje is klaar.' : 'Je filmpje is klaar, maar zonder geluid: deze browser kan geen geluid opslaan.');
});

const LOOK = 20;
const b64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(r.error); r.readAsDataURL(f); });
async function send(id, f, dur, list) {
  const body = JSON.stringify({ naam: f.name, code: hash(f.name), duur: dur, plaatjes: await Promise.all(list.map(b64)) });
  for (let i = 0; ; i++) {
    try { await api(`video/${id}?naam=${encodeURIComponent(f.name)}&duur=${dur.toFixed(1)}`, { method: 'PUT', body }); return; }
    catch (e) { if (i === 2 || e.status === 401 || e.status === 413) throw e; await new Promise(r => setTimeout(r, 2000 * (i + 1))); }
  }
}
const scan = () => work(async () => {
  const m = await lib(), bad = [], todo = [...files].filter(([id]) => !box || !sent.has(id)); let done = 0; sheets = [];
  for (const [n, [id, chosen]] of todo.entries()) {
    say(`Video ${n + 1} van ${todo.length} wordt bekeken${box ? ' en naar Claude gestuurd' : ''}. Blijf op deze pagina.`);
    let o; const mine = [];
    try {
      const f = await real(chosen); o = await open(f); const { v, dur } = o, max = dur > 180 ? 300 : 40, step = Math.max(dur > 180 ? 2 : 1.5, dur / max), times = [];
      for (let t = step / 2; t < dur && times.length < max; t += step) times.push(t);
      if (!times.length) times.push(0);
      const wide = v.displayWidth > v.displayHeight, W = wide ? 320 : 240, H = Math.round(W * v.displayHeight / v.displayWidth), cols = wide ? 4 : 5;
      let i = 0, sheet, g;
      for await (const p of frames(f, v, m, times, W)) {
        const k = i % LOOK, x = k % cols * W, y = 36 + Math.floor(k / cols) * H;
        if (!k) {
          sheet = make(cols * W, 36 + Math.ceil(Math.min(LOOK, times.length - i) / cols) * H); g = sheet.getContext('2d');
          g.fillStyle = '#fff'; g.fillRect(0, 0, sheet.width, 36); g.fillStyle = '#000'; g.font = 'bold 22px sans-serif';
          g.fillText(`${id}  ${hash(f.name)}  ${dur.toFixed(1)} s`, 8, 26);
        }
        if (p) place(g, p, x, y, W, H);
        g.fillStyle = '#000'; g.fillRect(x, y, 74, 28); g.fillStyle = '#fff'; g.font = 'bold 20px sans-serif'; g.fillText(times[i].toFixed(1), x + 6, y + 21);
        i++; $('bar').value = (n + i / times.length) / todo.length;
        if (k === LOOK - 1 || i === times.length) {
          const b = await new Promise(r => sheet.toBlob(r, 'image/jpeg', 0.75)); if (!b) throw Error('plaatje maken mislukte');
          mine.push(new File([b], `ski-${String(n + 1).padStart(2, '0')}-${mine.length + 1}.jpg`, { type: 'image/jpeg' })); sheet.width = 0;
        }
      }
      if (box) { await send(id, f, dur, mine); sent.add(id); done++; } else sheets.push(...mine);
    } catch (e) {
      console.error(e); bad.push(`video ${n + 1} (${e?.message || e})`);
      if (e?.status === 401) throw e;
    } finally { o?.input.dispose?.(); }
  }
  if (box) say(`${done} van de ${todo.length} video's zijn bij Claude. ` + (bad.length ? 'Niet gelukt: ' + bad.join(', ') + '. Tik op "Stuur naar Claude" om die opnieuw te proberen.' : 'Kies er nog meer, of typ "klaar" in de chat.'), bad.length);
  else say(`${sheets.length} plaatjes klaar. Tik op "Deel de plaatjes".` + (bad.length ? ' Niet gelukt: ' + bad.join(', ') : ''), bad.length);
});

// Delen op de telefoon; op een computer gewoon downloaden.
async function give(list) {
  if (navigator.canShare?.({ files: list })) { try { await navigator.share({ files: list }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  for (const f of list) { const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); await new Promise(r => setTimeout(r, 200)); }
}

function draw() {
  const ok = moments.filter(fileFor);
  $('uitleg').textContent = moments.length
    ? 'Kies dezelfde skivideo\'s als eerst. Je mag er veel tegelijk kiezen, ook als je niet meer weet welke het waren.'
    : 'Kies je skivideo\'s uit Foto\'s. Je mag er veel tegelijk kiezen. Je iPhone maakt ze eerst klaar, en dat kan een paar minuten duren.';
  const nieuw = [...files.keys()].filter(id => !sent.has(id)).length;
  if (box) {
    $('privacy').textContent = "Je video's blijven op je telefoon. Alleen kleine overzichtsplaatjes gaan naar Claude. Die worden na 30 dagen vanzelf gewist.";
    $('hoe').textContent = online ? `Claude heeft nu overzichten van ${sent.size} video's. Nieuwe video's worden vanzelf opgestuurd zodra je ze kiest.` : 'Verbinding maken…';
    $('scan').textContent = 'Stuur naar Claude'; $('wis').hidden = !online || !sent.size; $('wis').disabled = busy;
  }
  $('files').disabled = $('zips').disabled = busy; $('scan').disabled = busy || !files.size || !!box && !nieuw; $('deel').hidden = !sheets.length; $('deel').disabled = busy;
  $('film').hidden = !moments.length; $('all').disabled = busy || !ok.length;
  $('need').textContent = ok.length === moments.length ? `Alle ${moments.length} momenten zijn klaar om te knippen.` : `${ok.length} van de ${moments.length} momenten gevonden in de gekozen video's.`;
  $('lijst').replaceChildren(...moments.map((q, n) => {
    const l = el('li', ''), d = el('div', ''), b = el('button', 'Maak clip', 'alt');
    d.append(el('b', q.titel), el('small', `van ${clock(q.start)} tot ${clock(q.end)}`)); l.append(d, b);
    b.disabled = busy || !fileFor(q); b.onclick = () => cut([q], false, `ski-clip-${n + 1}.mp4`); return l;
  }));
}

let wait;
$('files').addEventListener('click', () => { clearTimeout(wait); say('Kies je video\'s en tik op "Voeg toe". Daarna maakt je iPhone ze klaar. Dat kan minuten duren; je ziet dan nog niets gebeuren.'); });
$('files').addEventListener('cancel', () => say('Er is niets gekozen.'));
function add(l) {
  if (!l.length) return say('Daar zat geen video bij.', true);
  for (const f of l) files.set(idOf(f), f);
  const n = moments.filter(fileFor).length;
  say(`${files.size} video's gekozen.` + (moments.length ? (n ? ` ${n} momenten gevonden. Tik op "Maak één highlightfilmpje".` : ' Geen van de momenten zit hierin. Kies er nog meer.') : box ? '' : ' Tik op "Maak overzichten".'));
  draw();
  if (box && [...files.keys()].some(id => !sent.has(id))) return scan();
  if (n) $('film').scrollIntoView({ behavior: 'smooth' });
}
$('files').addEventListener('change', e => {
  const l = [...e.target.files].filter(f => f.size && (/^video\//.test(f.type) || /\.(mov|mp4|m4v|webm)$/i.test(f.name)));
  e.target.value = '';
  add(l);
});
$('zips').addEventListener('click', () => say('Kies je zip-bestand in Bestanden. Een grote zip kan even duren.'));
$('zips').addEventListener('cancel', () => say('Er is niets gekozen.'));
$('zips').addEventListener('change', async e => {
  const zips = [...e.target.files], found = [], bad = []; e.target.value = '';
  await work(async () => {
    const { videosFromZip } = await import('./zip.js');
    for (const z of zips) {
      say(`${z.name} wordt gelezen…`);
      try { found.push(...await videosFromZip(z)); } catch (x) { console.error(x); bad.push(`${z.name}: ${x?.message || x}`); }
    }
  });
  if (bad.length && !found.length) return say('Dat lukte niet. ' + bad.join('. ') + '.', true);
  if (bad.length) alert('Niet alles is gelukt. ' + bad.join('. ') + '.');
  add(found);
});
$('all').onclick = () => cut(moments.filter(fileFor), true, 'ski-highlights.mp4');
$('save').onclick = () => give([result]);
$('scan').onclick = scan;
$('deel').onclick = () => give(sheets);
$('wis').onclick = () => confirm('Alle opgestuurde plaatjes wissen?') && work(async () => {
  const { videos } = await (await api('lijst')).json();
  for (const [i, v] of videos.entries()) { await api('video/' + v.id, { method: 'DELETE' }); sent.delete(v.id); $('bar').value = i / videos.length; }
  say(`${videos.length} opgestuurde overzichten gewist.`);
});
addEventListener('hashchange', () => location.reload());
readMoments(); draw();
if (box) {
  const poll = all => sync(all).catch(e => { console.error(e); if (!online) $('hoe').textContent = 'Geen verbinding met Claude: ' + (e?.message || e); });
  poll(true); setInterval(poll, 20000); document.addEventListener('visibilitychange', () => poll());
}
