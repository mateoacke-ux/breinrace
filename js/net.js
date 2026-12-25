// Verbinding tussen tv en spelers. Eerst rechtstreeks (WebRTC via PeerJS), met MQTT als reserve.
const NetCfg = window.BR_CONFIG;
const PRE = 'breinrace-v1-';
const TOP = 'breinrace/v1/';
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
const mq = u => window.mqtt.connect(u, { clientId: 'br_' + newId(), keepalive: 20, reconnectPeriod: 2500, connectTimeout: 8000, clean: true });

/* TV */
function NetHost(code, onMsg, onStatus = () => {}) {
  const links = {}; let ready = false, dead = false, peer, tries = 0;
  const up = how => { if (!ready) { ready = true; onStatus('ok', how); } };
  const got = (raw, send) => { if (dead || !raw || typeof raw !== 'object' || typeof raw.p !== 'string' || !/^[0-9a-f]{16}$/.test(raw.p) || !raw.m) return; links[raw.p] = send; onMsg(raw.p, raw.m); };
  const open = () => {
    if (dead) return; peer = new window.Peer(PRE + code, NetCfg.peer);
    peer.on('open', () => { tries = 0; up('peer'); });
    peer.on('connection', c => { const send = m => { if (c.open) c.send(m); }; c.on('data', d => got(d, send)); });
    peer.on('disconnected', () => setTimeout(() => { if (!dead && !peer.destroyed) peer.reconnect(); }, 2000));
    peer.on('error', e => { if (['unavailable-id', 'network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type) && !dead && tries++ < 40) { if (!peer.destroyed && e.type === 'unavailable-id') peer.destroy(); setTimeout(() => { if (peer.destroyed) open(); }, 3000); } });
  };
  open();
  const ms = NetCfg.mqtt.map(u => { const m = mq(u);
    m.on('connect', () => { m.subscribe(TOP + code + '/up'); up('mqtt'); });
    m.on('message', (t, b) => { let d; try { d = JSON.parse(b.toString()); } catch { return; } got(d, x => m.publish(TOP + code + '/' + d.p, JSON.stringify(x))); });
    m.on('error', () => {}); return m; });
  setTimeout(() => { if (!ready) onStatus('fout'); }, 14000);
  return { send(p, m) { try { links[p] && links[p](m); } catch {} }, close() { dead = true; peer && peer.destroy(); ms.forEach(m => m.end(true)); } };
}

/* Speler */
function NetPlayer(code, id, hello, onMsg, onState) {
  let peer, conn, ms = [], out = null, last = 0, dead = false, hi, startT = Date.now(), told = false, wait = 1500, direct = false;
  const wrap = m => ({ p: id, m });
  const recv = (m, send, prio) => { if (dead) return; last = Date.now(); if (!out || prio > out.prio) out = { send, prio }; if (prio === 2) direct = true; if (!told) { told = true; onState('ok'); } wait = 1500; onMsg(m); };
  const stop = () => { clearInterval(hi); try { peer && peer.destroy(); } catch {} ms.forEach(m => m.end(true)); ms = []; conn = null; out = null; };
  function start() {
    stop(); if (dead) return; startT = Date.now(); last = 0; told = false; let gone = false;
    peer = new window.Peer(NetCfg.peer); const P = peer;
    P.on('open', () => { if (P !== peer) return; const c = conn = P.connect(PRE + code, { reliable: true, serialization: 'json' }); const send = m => { if (c.open) c.send(wrap(m)); };
      c.on('open', () => send(hello())); c.on('data', m => recv(m, send, 2)); c.on('close', () => { if (P === peer && !dead && out && out.prio === 2) { onState('weg'); wait = 700; again(); } }); });
    P.on('error', e => { if (e.type === 'peer-unavailable') { gone = true; if (direct && P === peer) setTimeout(() => { if (P === peer && !dead && !out) again(); }, 900); } });
    const viaMqtt = () => { if (dead || out || ms.length) return; ms = NetCfg.mqtt.map(u => { const m = mq(u), send = x => m.publish(TOP + code + '/up', JSON.stringify(wrap(x)));
      m.on('connect', () => m.subscribe(TOP + code + '/' + id, () => send(hello()))); m.on('message', (t, b) => { let d; try { d = JSON.parse(b.toString()); } catch { return; } recv(d, send, 1); }); m.on('error', () => {}); return m; }); };
    hi = setInterval(() => { const n = Date.now();
      if (!out && n - startT > 3500) viaMqtt();
      if (!out && n - startT > 12000) { onState(gone ? 'geen' : 'weg'); again(); }
      else if (out && n - last > 8000) { onState('weg'); again(); }
    }, 500);
  }
  const again = () => { stop(); setTimeout(start, wait); wait = Math.min(wait * 1.6, 8000); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !dead && out && Date.now() - last > 4000) { onState('weg'); wait = 200; again(); } });
  start();
  return { send(m) { try { out && out.send(m); } catch {} }, get slow() { return out && out.prio === 1; }, close() { dead = true; stop(); } };
}
