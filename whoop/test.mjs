// Test de hele keten met een nagebootste Whoop. Draaien: node --test test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import worker from "./worker.js";

const O = "https://whoop.test.workers.dev";
const CB = "https://claude.ai/api/mcp/auth_callback";
const verifier = "v".repeat(50);
const challenge = createHash("sha256").update(verifier).digest("base64url");

const CODE = "een-lange-toegangscode";
const invullen = (env, d, Origin = O) => vraag(env, "/", form({ id: "cid", secret: "geheim", code: CODE, ...d }, { Origin }));
async function omgeving() {
  const env = leeg();
  assert.equal((await invullen(env)).status, 200);
  return env;
}
function leeg() {
  const m = new Map();
  return {
    WHOOP_KV: {
      m,
      get: async (k, t) => (m.has(k) ? (t === "json" ? JSON.parse(m.get(k)) : m.get(k)) : null),
      put: async (k, v) => void m.set(k, v),
      delete: async (k) => void m.delete(k),
    },
  };
}
const vraag = (env, pad, o) => worker.fetch(new Request(O + pad, o), env);
const form = (d, h = {}) => ({ method: "POST", body: new URLSearchParams(d), headers: h });

let w; // nagebootste Whoop
function nepWhoop() {
  w = { refresh: "r1", access: "a1", n: 1, vernieuwd: 0 };
  globalThis.fetch = async (u, o = {}) => {
    u = new URL(u);
    const J = (d, status = 200) => new Response(JSON.stringify(d), { status });
    if (u.pathname === "/oauth/oauth2/token") {
      const f = new URLSearchParams(o.body);
      assert.equal(f.get("client_secret"), "geheim");
      if (f.get("grant_type") === "refresh_token") {
        if (f.get("refresh_token") !== w.refresh) return J({}, 400);
        w.vernieuwd++; w.n++; w.access = "a" + w.n; w.refresh = "r" + w.n;
      } else assert.equal(f.get("redirect_uri"), O + "/callback");
      return J({ access_token: w.access, refresh_token: w.refresh, expires_in: 3600 });
    }
    if (o.headers.Authorization !== "Bearer " + w.access) return J({}, 401);
    const pad = u.pathname.replace("/developer/v2/", "");
    if (pad === "cycle") {
      if (!u.searchParams.get("nextToken")) return J({ records: [{ id: 2, start: "2026-12-25T22:30:00Z", timezone_offset: "+01:00", score_state: "PENDING_SCORE" }], next_token: "p2" });
      return J({ records: [{ id: 1, start: "2026-12-24T22:30:00Z", end: "2026-12-25T22:30:00Z", timezone_offset: "+01:00", score_state: "SCORED", score: { strain: 12.345, kilojoule: 8368, average_heart_rate: 70, max_heart_rate: 180 } }] });
    }
    if (pad === "recovery") return J({ records: [{ cycle_id: 1, sleep_id: "s1", score_state: "SCORED", score: { recovery_score: 66, hrv_rmssd_milli: 71.23, resting_heart_rate: 50 } }] });
    if (pad === "activity/sleep") return J({ records: [{ id: "s1", start: "2026-12-24T22:30:00Z", end: "2026-12-25T06:30:00Z", timezone_offset: "+01:00", score_state: "SCORED", score: { stage_summary: { total_light_sleep_time_milli: 1.44e7, total_slow_wave_sleep_time_milli: 7.2e6, total_rem_sleep_time_milli: 3.6e6 } } }] });
    if (pad === "activity/workout") return J({ records: [] });
    return J({}, 404);
  };
}

async function aanmelden(env) {
  const reg = await vraag(env, "/register", { method: "POST", body: JSON.stringify({ redirect_uris: [CB] }) });
  assert.equal(reg.status, 201);
  const { client_id } = await reg.json();
  const q = new URLSearchParams({ client_id, redirect_uri: CB, response_type: "code", code_challenge: challenge, code_challenge_method: "S256", state: "xyz" });
  const html = await (await vraag(env, "/authorize?" + q)).text();
  const aanvraag = /name="aanvraag" value="([^"]+)"/.exec(html)[1];
  assert.equal((await vraag(env, "/authorize", form({ aanvraag, code: "fout" }))).status, 403);
  const door = await vraag(env, "/authorize", form({ aanvraag, code: CODE }));
  assert.equal(door.status, 302);
  const state = new URL(door.headers.get("location")).searchParams.get("state");
  const cookie = door.headers.get("set-cookie").split(";")[0];
  const cb = "/callback?" + new URLSearchParams({ code: "whoopcode", state });
  assert.equal((await vraag(env, cb)).status, 400, "zonder cookie geweigerd");
  const terug = await vraag(env, cb, { headers: { Cookie: cookie } });
  const naar = new URL(terug.headers.get("location"));
  assert.equal(naar.origin + naar.pathname, CB);
  assert.equal(naar.searchParams.get("state"), "xyz");
  return { client_id, code: naar.searchParams.get("code") };
}
const wissel = (env, a, extra = {}) => vraag(env, "/token", form({ grant_type: "authorization_code", client_id: a.client_id, code: a.code, redirect_uri: CB, code_verifier: verifier, ...extra }));
const rpc = (env, tok, method, params) =>
  vraag(env, "/mcp", { method: "POST", headers: { Authorization: "Bearer " + tok }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
const roep = async (env, tok, name, args = {}) => (await (await rpc(env, tok, "tools/call", { name, arguments: args })).json()).result;

test("volledige keten", async () => {
  nepWhoop();
  const env = await omgeving();
  const a = await aanmelden(env);
  assert.equal((await wissel(env, a, { code_verifier: "fout" })).status, 400);
  const t = await (await wissel(env, a)).json();
  assert.equal((await wissel(env, a)).status, 400, "code werkt maar één keer");

  const init = await (await rpc(env, t.access_token, "initialize", { protocolVersion: "2025-06-18" })).json();
  assert.equal(init.result.protocolVersion, "2025-06-18");
  assert.equal((await (await rpc(env, t.access_token, "tools/list")).json()).result.tools.length, 4);

  const d = JSON.parse((await roep(env, t.access_token, "whoop_overzicht")).content[0].text);
  assert.equal(d.length, 2, "twee pagina's");
  assert.equal(d[0].dag.status, "PENDING_SCORE");
  assert.deepEqual([d[1].dag.strain, d[1].dag.kcal, d[1].recovery.hrv_ms, d[1].slaap.geslapen_uur, d[1].slaap.einde], [12.3, 2000, 71.2, 7, "2026-12-25 07:30"]);
  assert.match((await roep(env, t.access_token, "whoop_workouts")).content[0].text, /Geen Whoop-gegevens/);
  assert.equal((await roep(env, t.access_token, "whoop_slaap", { dagen: 500 })).isError, true);

  const r = await vraag(env, "/token", form({ grant_type: "refresh_token", client_id: a.client_id, refresh_token: t.refresh_token }));
  assert.equal(r.status, 200);
  for (const fout of [t.refresh_token, a.code, a.client_id, t.access_token + "x"]) assert.equal((await rpc(env, fout, "ping")).status, 401);
  assert.equal((await invullen(env, { huidig: CODE, code: "een-andere-toegangscode" })).status, 200);
  assert.equal((await rpc(env, t.access_token, "ping")).status, 401, "nieuwe code trekt toegang in");
});

test("whoop-token vernieuwen", async () => {
  nepWhoop();
  const env = await omgeving();
  const t = await (await wissel(env, await aanmelden(env))).json();
  const zet = (o) => env.WHOOP_KV.put("whoop", JSON.stringify({ ...JSON.parse(env.WHOOP_KV.m.get("whoop")), ...o }));
  await zet({ exp: 0 });
  assert.ok(!(await roep(env, t.access_token, "whoop_overzicht")).isError);
  assert.equal(w.vernieuwd, 1, "verlopen: drie parallelle verzoeken, één vernieuwing");
  await zet({ access: "ingetrokken" });
  assert.ok(!(await roep(env, t.access_token, "whoop_overzicht")).isError);
  assert.equal(w.vernieuwd, 2, "401: ook één vernieuwing");
  await zet({ exp: 0 });
  const twee = await Promise.all([roep(env, t.access_token, "whoop_slaap"), roep(env, t.access_token, "whoop_slaap")]);
  assert.ok(twee.every((x) => !x.isError), "twee gelijktijdige tools");
  w.refresh = "elders"; await zet({ exp: 0 });
  assert.match((await roep(env, t.access_token, "whoop_slaap")).content[0].text, /opnieuw/);
});

test("afscherming", async () => {
  nepWhoop();
  const env = await omgeving();
  const r = await vraag(env, "/mcp", { method: "POST", body: "{}" });
  assert.equal(r.status, 401);
  assert.match(r.headers.get("www-authenticate"), /resource_metadata=/);
  for (const u of ["https://evil.com/cb", "https://claude.ai.evil.com/", "http://claude.ai/", "https://x@claude.ai/", "javascript:1"])
    assert.equal((await vraag(env, "/register", { method: "POST", body: JSON.stringify({ redirect_uris: [u] }) })).status, 400, u);
  assert.match(await (await vraag({}, "/")).text(), /WHOOP_KV/);

  const nieuw = leeg();
  assert.match(await (await vraag(nieuw, "/")).text(), /Client Secret/);
  assert.equal((await vraag(nieuw, "/mcp")).status, 503);
  assert.equal((await invullen(nieuw, { code: "kort" })).status, 400);
  assert.equal((await invullen(nieuw, {}, "https://evil.com")).status, 403);
  assert.equal(nieuw.WHOOP_KV.m.size, 0, "niets opgeslagen");
  assert.equal((await invullen(env, { huidig: "verkeerd", id: "kaper" })).status, 400);
  assert.equal(JSON.parse(env.WHOOP_KV.m.get("instellingen")).WHOOP_CLIENT_ID, "cid");
  assert.ok(!(await (await vraag(env, "/")).text()).includes("geheim"), "secret nooit tonen");
});
