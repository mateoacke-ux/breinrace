// Whoop-connector voor Claude, als Cloudflare Worker. Alleen lezen.
//
// Nodig in Cloudflare: een KV-binding met de naam WHOOP_KV.
// De rest vul je in op de startpagina van deze Worker.
//
// De toegangscode wijzigen trekt alle bestaande verbindingen met Claude in.

const WHOOP = "https://api.prod.whoop.com";
const SCOPES = "read:recovery read:cycles read:sleep read:workout read:profile read:body_measurement offline";
const UUR = 3600;
const DAG = 86400;
const MAX_DAGEN = 90;
const PROTOCOLLEN = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

import { ski } from "./ski.js";

export default {
  async fetch(request, env) {
    try {
      if (new URL(request.url).pathname.startsWith("/ski/")) return await ski(request, env);
      return await route(request, env);
    } catch (e) {
      console.error(e && e.stack ? e.stack : e);
      return json({ error: "server_error" }, 500);
    }
  },
};

async function route(request, omgeving) {
  if (!omgeving.WHOOP_KV || typeof omgeving.WHOOP_KV.get !== "function") {
    return pagina("Nog één stap in Cloudflare", "<p>Koppel een KV-namespace aan deze Worker, met als variabele <b>WHOOP_KV</b>. Herlaad daarna deze pagina.</p>", 503);
  }
  const ingesteld = await omgeving.WHOOP_KV.get("instellingen", "json");
  const env = { ...ingesteld, WHOOP_KV: omgeving.WHOOP_KV };
  const url = new URL(request.url);
  const pad = url.pathname.replace(/\/+$/, "") || "/";
  const m = request.method;

  if (pad === "/" && m === "GET") return startpagina(url, ingesteld);
  if (pad === "/" && m === "POST") return stelIn(request, url, env, ingesteld);
  if (!ingesteld) return json({ error: "Nog niet ingesteld. Open de startpagina van deze Worker." }, 503);

  if (pad.startsWith("/.well-known/oauth-protected-resource") && m === "GET") {
    return json({ resource: url.origin + "/mcp", authorization_servers: [url.origin], bearer_methods_supported: ["header"] });
  }
  if (pad === "/.well-known/oauth-authorization-server" && m === "GET") {
    return json({
      issuer: url.origin,
      authorization_endpoint: url.origin + "/authorize",
      token_endpoint: url.origin + "/token",
      registration_endpoint: url.origin + "/register",
      response_types_supported: ["code"],
      grant_types_supported: ["authorization_code", "refresh_token"],
      code_challenge_methods_supported: ["S256"],
      token_endpoint_auth_methods_supported: ["none"],
    });
  }
  if (pad === "/register" && m === "POST") return registreer(request, env);
  if (pad === "/authorize" && m === "GET") return toonToestemming(url, env);
  if (pad === "/authorize" && m === "POST") return verwerkToestemming(request, url, env);
  if (pad === "/callback" && m === "GET") return whoopCallback(request, url, env);
  if (pad === "/token" && m === "POST") return token(request, env);
  if (pad === "/mcp") return mcp(request, url, env);
  return json({ error: "not_found" }, 404);
}

/* ---------- Instellingen ---------- */

function startpagina(url, ingesteld, fout, clientId = "") {
  const redirect = `<p>Redirect URL, in te vullen bij je Whoop-app:</p><code>${esc(url.origin)}/callback</code>`;
  const veld = (naam, label, soort, extra = "") =>
    `<label>${label}<input name="${naam}" type="${soort}" required autocomplete="off" spellcheck="false" ${extra}></label>`;
  const velden = `
    ${ingesteld ? veld("huidig", "Huidige toegangscode", "password") : ""}
    ${veld("id", "Client ID", "text", `value="${esc(clientId)}"`)}
    ${veld("secret", "Client Secret", "password")}
    ${veld("code", `${ingesteld ? "Nieuwe t" : "T"}oegangscode, zelf te kiezen (minstens 16 tekens)`, "password", 'minlength="16"')}`;
  const form = `${fout ? `<p class="fout">${esc(fout)}</p>` : ""}<form method="post" action="/">${velden}<button>Opslaan</button></form>`;
  const code = fout ? 400 : 200;
  if (!ingesteld) {
    return pagina(
      "Whoop instellen",
      `${redirect}<p>Vul hieronder de gegevens van je Whoop-app in. Je toegangscode heb je straks nodig om Claude te verbinden, dus bewaar hem goed.</p>${form}`,
      code
    );
  }
  return pagina(
    "Whoop is ingesteld",
    `<p>Voeg deze URL toe in Claude, bij Instellingen → Connectors:</p><code>${esc(url.origin)}/mcp</code>
     ${redirect}<details${fout ? " open" : ""}><summary>Gegevens wijzigen</summary><p>Daarna moet je Claude opnieuw verbinden.</p>${form}</details>`,
    code
  );
}

// De eerste keer mag iedereen met de link invullen; daarna alleen met de huidige toegangscode.
async function stelIn(request, url, env, ingesteld) {
  if (request.headers.get("Origin") !== url.origin) return json({ error: "forbidden" }, 403);
  const f = await request.formData();
  const v = (n) => String(f.get(n) || "").trim();
  const nee = (fout) => startpagina(url, ingesteld, fout, v("id"));
  if (ingesteld && !(await gelijk(v("huidig"), ingesteld.TOEGANGSCODE))) return nee("De huidige toegangscode klopt niet.");
  if (!v("id") || !v("secret")) return nee("Vul de Client ID en het Client Secret in.");
  if (v("code").length < 16) return nee("Kies een toegangscode van minstens 16 tekens.");
  await env.WHOOP_KV.delete("whoop");
  await env.WHOOP_KV.put(
    "instellingen",
    JSON.stringify({ WHOOP_CLIENT_ID: v("id"), WHOOP_CLIENT_SECRET: v("secret"), TOEGANGSCODE: v("code") })
  );
  return pagina(
    "Opgeslagen",
    `<p>Voeg deze URL nu toe in Claude, bij Instellingen → Connectors:</p><code>${esc(url.origin)}/mcp</code>
     <p>Lukt verbinden niet meteen? Wacht dan een minuut en probeer het opnieuw.</p>`
  );
}

/* ---------- Ondertekende tokens ---------- */

const enc = new TextEncoder();

function b64(bytes) {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function unb64(s) {
  return Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
}
const nu = () => Math.floor(Date.now() / 1000);
const willekeurig = () => b64(crypto.getRandomValues(new Uint8Array(24)));

function sleutel(env) {
  const ruw = enc.encode(JSON.stringify([env.TOEGANGSCODE, env.WHOOP_CLIENT_SECRET]));
  return crypto.subtle.importKey("raw", ruw, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

// Elk token draagt zijn soort, zodat bv. een code nooit als toegangstoken werkt.
async function teken(env, soort, data, seconden) {
  const inhoud = { ...data, soort };
  if (seconden) inhoud.exp = nu() + seconden;
  const lijf = b64(enc.encode(JSON.stringify(inhoud)));
  return lijf + "." + b64(await crypto.subtle.sign("HMAC", await sleutel(env), enc.encode(lijf)));
}

async function controleer(env, soort, tekst) {
  try {
    const [lijf, hand, rest] = String(tekst).split(".");
    if (!lijf || !hand || rest !== undefined) return null;
    if (!(await crypto.subtle.verify("HMAC", await sleutel(env), unb64(hand), enc.encode(lijf)))) return null;
    const inhoud = JSON.parse(new TextDecoder().decode(unb64(lijf)));
    if (inhoud.soort !== soort) return null;
    if (inhoud.exp && inhoud.exp < nu()) return null;
    return inhoud;
  } catch {
    return null;
  }
}

const sha = (t) => crypto.subtle.digest("SHA-256", enc.encode(t));

async function gelijk(a, b) {
  const [x, y] = (await Promise.all([sha(a), sha(b)])).map((h) => new Uint8Array(h));
  let v = 0;
  for (let i = 0; i < x.length; i++) v |= x[i] ^ y[i];
  return v === 0;
}

/* ---------- Aanmelden vanuit Claude (OAuth) ---------- */

// Alleen Claude zelf, of Claude Code op je eigen computer.
function redirectOk(uri) {
  try {
    const u = new URL(uri);
    if (u.username || u.password || u.hash) return false;
    if (u.protocol === "https:") return !u.port && (u.hostname === "claude.ai" || u.hostname === "claude.com");
    return u.protocol === "http:" && (u.hostname === "localhost" || u.hostname === "127.0.0.1");
  } catch {
    return false;
  }
}

async function registreer(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_client_metadata" }, 400);
  }
  const uris = body && body.redirect_uris;
  if (!Array.isArray(uris) || !uris.length || uris.length > 5 || !uris.every((u) => typeof u === "string" && u.length < 300 && redirectOk(u))) {
    return json({ error: "invalid_redirect_uri" }, 400);
  }
  return json(
    {
      client_id: await teken(env, "client", { uris }),
      client_id_issued_at: nu(),
      redirect_uris: uris,
      token_endpoint_auth_method: "none",
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
    },
    201
  );
}

async function toonToestemming(url, env) {
  const p = url.searchParams;
  const client = await controleer(env, "client", p.get("client_id"));
  const redirect = p.get("redirect_uri");
  if (!client || !client.uris.includes(redirect)) {
    return pagina("Ongeldige aanvraag", "<p>Verwijder de connector in Claude en voeg hem opnieuw toe.</p>", 400);
  }
  if (p.get("response_type") !== "code" || p.get("code_challenge_method") !== "S256" || !p.get("code_challenge")) {
    return pagina("Ongeldige aanvraag", "<p>Deze app vraagt op een onbekende manier toegang.</p>", 400);
  }
  const aanvraag = await teken(
    env,
    "aanvraag",
    { client: p.get("client_id"), redirect, challenge: p.get("code_challenge"), state: p.get("state") },
    600
  );
  return formulier(aanvraag, redirect);
}

function formulier(aanvraag, redirect, fout) {
  return pagina(
    "Whoop verbinden met Claude",
    `<p><b>${esc(new URL(redirect).host)}</b> vraagt toegang om je Whoop-gegevens te lezen.</p>
     ${fout ? `<p class="fout">${esc(fout)}</p>` : ""}
     <form method="post" action="/authorize">
       <input type="hidden" name="aanvraag" value="${esc(aanvraag)}">
       <label>Toegangscode<input type="password" name="code" required autofocus autocomplete="current-password"></label>
       <button>Verder naar Whoop</button>
     </form>
     <p>Heb je dit niet zelf gestart in Claude? Sluit dan deze pagina.</p>`,
    fout ? 403 : 200
  );
}

async function verwerkToestemming(request, url, env) {
  const f = await request.formData();
  const aanvraag = await controleer(env, "aanvraag", f.get("aanvraag"));
  if (!aanvraag) return pagina("Verlopen", "<p>Start de verbinding opnieuw vanuit Claude.</p>", 400);
  if (!(await gelijk(String(f.get("code") || "").trim(), env.TOEGANGSCODE))) {
    return formulier(f.get("aanvraag"), aanvraag.redirect, "Die toegangscode klopt niet.");
  }
  const { client, redirect, challenge, state } = aanvraag;
  const nonce = willekeurig();
  const whoopState = await teken(env, "state", { client, redirect, challenge, state, nonce }, 600);
  const naar = new URL(WHOOP + "/oauth/oauth2/auth");
  naar.search = new URLSearchParams({
    response_type: "code",
    client_id: env.WHOOP_CLIENT_ID,
    redirect_uri: url.origin + "/callback",
    scope: SCOPES,
    state: whoopState,
  }).toString();
  return stuurDoor(naar, `__Host-whoop=${nonce}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax`);
}

async function whoopCallback(request, url, env) {
  const p = url.searchParams;
  const s = await controleer(env, "state", p.get("state"));
  const cookie = /(?:^|;\s*)__Host-whoop=([^;]+)/.exec(request.headers.get("Cookie") || "");
  if (!s || !cookie || !(await gelijk(cookie[1], s.nonce))) {
    return pagina("Verlopen", "<p>Start de verbinding opnieuw vanuit Claude, in dezelfde browser.</p>", 400);
  }
  if (!p.get("code")) {
    return pagina("Niet verbonden", `<p>Whoop gaf geen toegang: ${esc(p.get("error_description") || p.get("error") || "onbekende reden")}</p>`, 400);
  }
  const r = await vraagWhoopToken(env, {
    grant_type: "authorization_code",
    code: p.get("code"),
    redirect_uri: url.origin + "/callback",
  });
  if (!r.ok) {
    return pagina("Niet verbonden", `<p>Whoop weigerde de aanmelding (${r.status}). Controleer de Client ID en het Client Secret op de startpagina, en de Redirect URL bij Whoop.</p>`, 502);
  }
  await bewaar(env, r.data);

  const code = await teken(env, "code", { client: s.client, redirect: s.redirect, challenge: s.challenge, id: willekeurig() }, 120);
  const terug = new URL(s.redirect);
  terug.searchParams.set("code", code);
  if (s.state) terug.searchParams.set("state", s.state);
  return stuurDoor(terug, "__Host-whoop=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax");
}

async function token(request, env) {
  const f = new URLSearchParams(await request.text());
  const clientId = f.get("client_id");
  if (!(await controleer(env, "client", clientId))) return json({ error: "invalid_client" }, 401);

  if (f.get("grant_type") === "authorization_code") {
    const code = await controleer(env, "code", f.get("code"));
    const klopt =
      code &&
      code.client === clientId &&
      code.redirect === f.get("redirect_uri") &&
      code.challenge === b64(await sha(f.get("code_verifier") || ""));
    if (!klopt || (await env.WHOOP_KV.get("gebruikt:" + code.id))) return json({ error: "invalid_grant" }, 400);
    await env.WHOOP_KV.put("gebruikt:" + code.id, "1", { expirationTtl: 600 });
  } else if (f.get("grant_type") === "refresh_token") {
    const oud = await controleer(env, "refresh", f.get("refresh_token"));
    if (!oud || oud.client !== clientId) return json({ error: "invalid_grant" }, 400);
  } else {
    return json({ error: "unsupported_grant_type" }, 400);
  }
  return json({
    access_token: await teken(env, "toegang", { id: willekeurig() }, UUR),
    token_type: "Bearer",
    expires_in: UUR,
    refresh_token: await teken(env, "refresh", { client: clientId, id: willekeurig() }, 90 * DAG),
  });
}

/* ---------- Whoop-API ---------- */

class WhoopFout extends Error {}
const OPNIEUW = "Whoop is niet (meer) gekoppeld. Verbreek de connector in Claude en verbind hem opnieuw.";

async function vraagWhoopToken(env, velden) {
  const r = await fetch(WHOOP + "/oauth/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({
      ...velden,
      client_id: env.WHOOP_CLIENT_ID,
      client_secret: env.WHOOP_CLIENT_SECRET,
    }).toString(),
  });
  if (!r.ok) return { ok: false, status: r.status };
  const data = await r.json();
  return data.access_token ? { ok: true, data } : { ok: false, status: r.status };
}

async function bewaar(env, d, oud) {
  const t = {
    access: d.access_token,
    refresh: d.refresh_token || (oud && oud.refresh),
    exp: nu() + (Number(d.expires_in) || UUR),
  };
  await env.WHOOP_KV.put("whoop", JSON.stringify(t));
  return t;
}

const lees = (env) => env.WHOOP_KV.get("whoop", "json");
const pauze = (ms) => new Promise((ok) => setTimeout(ok, ms));

// Whoop geeft bij elke vernieuwing een nieuw refresh-token; het oude vervalt.
// Is een andere aanvraag ons voor, dan gebruiken we wat die heeft opgeslagen.
async function vernieuw(env, oud) {
  if (!oud.refresh) throw new WhoopFout(OPNIEUW);
  const r = await vraagWhoopToken(env, { grant_type: "refresh_token", refresh_token: oud.refresh, scope: "offline" });
  if (r.ok) return bewaar(env, r.data, oud);
  for (let i = 0; i < 3; i++) {
    const ander = await lees(env);
    if (ander && ander.access !== oud.access) return ander;
    await pauze(700);
  }
  if (r.status === 429 || r.status >= 500) throw new WhoopFout("Whoop is even niet bereikbaar. Probeer het over een paar minuten opnieuw.");
  throw new WhoopFout(OPNIEUW);
}

// Eén sessie per tool-aanroep, zodat parallelle verzoeken samen één keer vernieuwen.
function whoopSessie(env) {
  let huidig = null;
  const start = () =>
    (huidig ||= (async () => {
      const t = await lees(env);
      if (!t) throw new WhoopFout(OPNIEUW);
      return t.exp - nu() < 300 ? vernieuw(env, t) : t;
    })());

  async function haal(pad, params = {}) {
    const u = new URL(WHOOP + "/developer/v2/" + pad);
    for (const [k, v] of Object.entries(params)) if (v) u.searchParams.set(k, v);
    const poging = (t) => fetch(u, { headers: { Authorization: "Bearer " + t.access, Accept: "application/json" } });
    const belofte = start();
    let t = await belofte;
    let r = await poging(t);
    if (r.status === 401) {
      if (huidig === belofte) huidig = vernieuw(env, t);
      t = await huidig;
      r = await poging(t);
    }
    if (r.status === 429) throw new WhoopFout("Te veel vragen aan Whoop. Probeer het over een minuut opnieuw.");
    if (r.status === 401) throw new WhoopFout(OPNIEUW);
    if (r.status === 403) throw new WhoopFout("Whoop geeft geen toegang tot dit onderdeel. Vink in je Whoop-app alle leesrechten aan en verbind opnieuw.");
    if (!r.ok) throw new WhoopFout(`Whoop gaf een fout (${r.status}) bij ${pad}.`);
    return r.json();
  }

  async function lijst(pad, periode) {
    const alles = [];
    let nextToken;
    for (let i = 0; i < 15; i++) {
      const d = await haal(pad, { limit: "25", start: periode.start, end: periode.end, nextToken });
      alles.push(...(d.records || []));
      nextToken = d.next_token;
      if (!nextToken) return alles;
    }
    throw new WhoopFout("Te veel gegevens in één keer. Kies een kortere periode.");
  }
  return { haal, lijst };
}

/* ---------- Gegevens leesbaar maken ---------- */

const rond = (x, n = 1) => (typeof x === "number" ? Math.round(x * 10 ** n) / 10 ** n : undefined);
const uren = (ms) => (typeof ms === "number" ? rond(ms / 3.6e6, 2) : undefined);
const minuten = (ms) => (typeof ms === "number" ? Math.round(ms / 60000) : undefined);
const kcal = (kj) => (typeof kj === "number" ? Math.round(kj / 4.184) : undefined);

// UTC-tijd van Whoop omzetten naar de lokale tijd die erbij hoort.
function lokaal(iso, offset) {
  if (!iso) return undefined;
  const m = /^([+-])(\d\d):?(\d\d)$/.exec(offset || "");
  const min = m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0;
  return new Date(Date.parse(iso) + min * 60000).toISOString().slice(0, 16).replace("T", " ") + (m ? "" : " UTC");
}

// Zonder score: zeg waarom, in plaats van lege velden.
const status = (r) => (r.score_state && r.score_state !== "SCORED" ? r.score_state : undefined);

function vormRecovery(r) {
  const s = r.score || {};
  return {
    status: status(r),
    recovery_procent: s.recovery_score,
    hrv_ms: rond(s.hrv_rmssd_milli),
    rusthartslag: s.resting_heart_rate,
    spo2_procent: rond(s.spo2_percentage),
    huidtemperatuur_c: rond(s.skin_temp_celsius),
    kalibreert_nog: s.user_calibrating || undefined,
  };
}

function vormSlaap(r) {
  const s = r.score || {};
  const f = s.stage_summary || {};
  const n = s.sleep_needed || {};
  const som = (...d) => (d.every((x) => typeof x === "number") ? d.reduce((a, b) => a + b, 0) : undefined);
  return {
    start: lokaal(r.start, r.timezone_offset),
    einde: lokaal(r.end, r.timezone_offset),
    dutje: r.nap || undefined,
    status: status(r),
    geslapen_uur: uren(som(f.total_light_sleep_time_milli, f.total_slow_wave_sleep_time_milli, f.total_rem_sleep_time_milli)),
    in_bed_uur: uren(f.total_in_bed_time_milli),
    wakker_uur: uren(f.total_awake_time_milli),
    licht_uur: uren(f.total_light_sleep_time_milli),
    diep_uur: uren(f.total_slow_wave_sleep_time_milli),
    rem_uur: uren(f.total_rem_sleep_time_milli),
    verstoringen: f.disturbance_count,
    slaapbehoefte_uur: uren(som(n.baseline_milli, n.need_from_sleep_debt_milli, n.need_from_recent_strain_milli, n.need_from_recent_nap_milli)),
    slaapprestatie_procent: rond(s.sleep_performance_percentage),
    efficientie_procent: rond(s.sleep_efficiency_percentage),
    regelmaat_procent: rond(s.sleep_consistency_percentage),
    ademhaling_per_minuut: rond(s.respiratory_rate),
  };
}

function vormCyclus(r) {
  const s = r.score || {};
  return {
    start: lokaal(r.start, r.timezone_offset),
    einde: r.end ? lokaal(r.end, r.timezone_offset) : "loopt nog",
    status: status(r),
    strain: rond(s.strain),
    kcal: kcal(s.kilojoule),
    gemiddelde_hartslag: s.average_heart_rate,
    maximale_hartslag: s.max_heart_rate,
  };
}

function vormWorkout(r) {
  const s = r.score || {};
  const z = s.zone_durations || s.zone_duration;
  return {
    sport: r.sport_name,
    start: lokaal(r.start, r.timezone_offset),
    duur_minuten: r.start && r.end ? minuten(Date.parse(r.end) - Date.parse(r.start)) : undefined,
    status: status(r),
    strain: rond(s.strain),
    gemiddelde_hartslag: s.average_heart_rate,
    maximale_hartslag: s.max_heart_rate,
    kcal: kcal(s.kilojoule),
    afstand_km: typeof s.distance_meter === "number" ? rond(s.distance_meter / 1000, 2) : undefined,
    hoogtemeters: rond(s.altitude_gain_meter, 0),
    zones_minuten: z && ["zero", "one", "two", "three", "four", "five"].map((n) => minuten(z[`zone_${n}_milli`]) ?? 0),
  };
}

/* ---------- Tools voor Claude ---------- */

const PERIODE = {
  type: "object",
  properties: {
    dagen: { type: "integer", minimum: 1, maximum: MAX_DAGEN, description: "Aantal dagen terug vanaf nu. Standaard 7. Niet gebruiken samen met van/tot." },
    van: { type: "string", description: "Eerste dag, JJJJ-MM-DD (UTC)" },
    tot: { type: "string", description: "Laatste dag, JJJJ-MM-DD (UTC). Standaard vandaag." },
  },
  additionalProperties: false,
};

function periode(a) {
  const dag = (tekst, naam) => {
    const ms = typeof tekst === "string" && /^\d{4}-\d\d-\d\d$/.test(tekst) ? Date.parse(tekst + "T00:00:00Z") : NaN;
    if (Number.isNaN(ms)) throw new WhoopFout(`'${naam}' moet een datum zijn als JJJJ-MM-DD.`);
    return ms;
  };
  if (!a.van && !a.tot) {
    const n = a.dagen === undefined ? 7 : a.dagen;
    if (!Number.isInteger(n) || n < 1 || n > MAX_DAGEN) throw new WhoopFout(`'dagen' moet tussen 1 en ${MAX_DAGEN} liggen.`);
    return { start: new Date(Date.now() - n * DAG * 1000).toISOString(), end: new Date().toISOString() };
  }
  if (!a.van) throw new WhoopFout("Geef ook 'van' op.");
  const start = dag(a.van, "van");
  const eind = a.tot ? dag(a.tot, "tot") + DAG * 1000 : Date.now();
  if (eind <= start) throw new WhoopFout("'van' moet voor 'tot' liggen.");
  if (eind - start > (MAX_DAGEN + 1) * DAG * 1000) throw new WhoopFout(`Kies een periode van hoogstens ${MAX_DAGEN} dagen.`);
  return { start: new Date(start).toISOString(), end: new Date(eind).toISOString() };
}

const TOOLS = {
  whoop_overzicht: {
    uitleg:
      "Overzicht per Whoop-dag: recovery, HRV, rusthartslag, slaap en strain samen, nieuwste eerst. Beste keuze voor algemene vragen en trends. Een Whoop-dag loopt van slaap tot slaap; tijden zijn lokaal.",
    schema: PERIODE,
    async doe(w, a) {
      const p = periode(a);
      // Een slaap begint soms net voor het venster; neem daarom een dag extra.
      const ruim = { start: new Date(Date.parse(p.start) - DAG * 1000).toISOString(), end: p.end };
      const [cycli, recovery, slaap] = await Promise.all([w.lijst("cycle", p), w.lijst("recovery", ruim), w.lijst("activity/sleep", ruim)]);
      const perCyclus = new Map(recovery.map((r) => [r.cycle_id, r]));
      const perSlaap = new Map(slaap.map((s) => [s.id, s]));
      return cycli.map((c) => {
        const r = perCyclus.get(c.id);
        const s = r && perSlaap.get(r.sleep_id);
        return { dag: vormCyclus(c), recovery: r ? vormRecovery(r) : null, slaap: s ? vormSlaap(s) : null };
      });
    },
  },
  whoop_slaap: {
    uitleg: "Alle slaap en dutjes: duur, fasen, slaapbehoefte, prestatie en ademhaling. Nieuwste eerst, lokale tijden.",
    schema: PERIODE,
    doe: async (w, a) => (await w.lijst("activity/sleep", periode(a))).map(vormSlaap),
  },
  whoop_workouts: {
    uitleg: "Trainingen: sport, duur, strain, hartslag, kcal, afstand en minuten in hartslagzone 0 tot en met 5. Nieuwste eerst, lokale tijden.",
    schema: PERIODE,
    doe: async (w, a) => (await w.lijst("activity/workout", periode(a))).map(vormWorkout),
  },
  whoop_profiel: {
    uitleg: "Voornaam, lengte, gewicht en maximale hartslag zoals ingesteld in Whoop.",
    schema: { type: "object", properties: {}, additionalProperties: false },
    async doe(w) {
      const [p, l] = await Promise.all([w.haal("user/profile/basic"), w.haal("user/measurement/body")]);
      return { voornaam: p.first_name, lengte_m: rond(l.height_meter, 2), gewicht_kg: rond(l.weight_kilogram), maximale_hartslag: l.max_heart_rate };
    },
  },
};

/* ---------- MCP ---------- */

async function mcp(request, url, env) {
  const kop = /^Bearer (.+)$/i.exec(request.headers.get("Authorization") || "");
  if (!kop || !(await controleer(env, "toegang", kop[1]))) {
    return json({ error: "invalid_token" }, 401, {
      "WWW-Authenticate": `Bearer resource_metadata="${url.origin}/.well-known/oauth-protected-resource/mcp"${kop ? ', error="invalid_token"' : ""}`,
    });
  }
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405, { Allow: "POST" });

  let b;
  try {
    b = await request.json();
  } catch {
    return json(rpcFout(null, -32700, "Parse error"), 400);
  }
  if (Array.isArray(b)) {
    const uit = (await Promise.all(b.slice(0, 20).map((x) => behandel(x, env)))).filter(Boolean);
    return uit.length ? json(uit) : new Response(null, { status: 202 });
  }
  const uit = await behandel(b, env);
  return uit ? json(uit) : new Response(null, { status: 202 });
}

const rpcFout = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });

async function behandel(b, env) {
  if (!b || b.jsonrpc !== "2.0" || typeof b.method !== "string") return rpcFout((b && b.id) ?? null, -32600, "Invalid Request");
  if (b.id === undefined) return null; // melding, geen antwoord nodig
  const p = b.params || {};
  const goed = (result) => ({ jsonrpc: "2.0", id: b.id, result });

  if (b.method === "initialize") {
    return goed({
      protocolVersion: PROTOCOLLEN.includes(p.protocolVersion) ? p.protocolVersion : PROTOCOLLEN[0],
      capabilities: { tools: {} },
      serverInfo: { name: "whoop", title: "Whoop", version: "1.0.0" },
      instructions:
        "Whoop-gegevens van de gebruiker, alleen lezen: recovery, HRV, slaap, strain en workouts. Het zijn gezondheidsgegevens: deel ze nergens anders.",
    });
  }
  if (b.method === "ping") return goed({});
  if (b.method === "tools/list") {
    return goed({
      tools: Object.entries(TOOLS).map(([name, t]) => ({
        name,
        description: t.uitleg,
        inputSchema: t.schema,
        annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: true },
      })),
    });
  }
  if (b.method === "tools/call") {
    if (!Object.hasOwn(TOOLS, p.name)) return rpcFout(b.id, -32602, "Onbekende tool");
    try {
      const uit = await TOOLS[p.name].doe(whoopSessie(env), p.arguments || {});
      const leeg = Array.isArray(uit) && !uit.length;
      return goed({ content: [{ type: "text", text: leeg ? "Geen Whoop-gegevens in deze periode." : JSON.stringify(uit) }] });
    } catch (e) {
      if (!(e instanceof WhoopFout)) console.error(e && e.stack ? e.stack : e);
      const tekst = e instanceof WhoopFout ? e.message : "Er ging iets mis bij het ophalen van je Whoop-gegevens.";
      return goed({ content: [{ type: "text", text: tekst }], isError: true });
    }
  }
  return rpcFout(b.id, -32601, "Method not found");
}

/* ---------- Antwoorden ---------- */

function json(data, code = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status: code,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extra },
  });
}

function stuurDoor(naar, cookie) {
  return new Response(null, {
    status: 302,
    headers: { Location: String(naar), "Set-Cookie": cookie, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}

function esc(t) {
  return String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function pagina(titel, inhoud, code = 200) {
  return new Response(
    `<!doctype html><html lang="nl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titel)}</title><style>
:root{color-scheme:light dark}body{font:17px/1.5 system-ui,sans-serif;max-width:30rem;margin:12vh auto;padding:0 1.25rem}
h1{font-size:1.5rem}code{display:block;padding:.6rem;border:1px solid #8886;border-radius:6px;overflow-wrap:anywhere}
label{display:block;font-weight:600}input,button{font:inherit;box-sizing:border-box;width:100%;padding:.7rem;margin:.4rem 0 .8rem;border-radius:6px;border:1px solid #888}
button{background:#0b6b4f;color:#fff;border:0;font-weight:600;cursor:pointer}summary{cursor:pointer;margin:1.2rem 0 .5rem}.fout{color:#d0342c;font-weight:600}
</style><h1>${esc(titel)}</h1>${inhoud}</html>`,
    {
      status: code,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Referrer-Policy": "same-origin",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
      },
    }
  );
}
