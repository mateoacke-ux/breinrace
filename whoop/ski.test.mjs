// Draaien: node --test ski.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { ski } from "./ski.js";
import worker from "./worker.js";

export function nepKV() {
  const m = new Map();
  return {
    m,
    get: async (k, t) => { const v = m.get(k)?.v; return v === undefined ? null : t === "json" ? JSON.parse(Buffer.from(v).toString()) : new Uint8Array(Buffer.from(v)).buffer; },
    put: async (k, v, o = {}) => void m.set(k, { v: typeof v === "string" ? v : new Uint8Array(v), metadata: o.metadata, ttl: o.expirationTtl }),
    delete: async (k) => void m.delete(k),
    list: async ({ prefix, cursor }) => { // twee per bladzijde, om het doorbladeren te testen
      const a = [...m.keys()].filter((k) => k.startsWith(prefix)).sort(), n = Number(cursor || 0);
      return { keys: a.slice(n, n + 2).map((name) => ({ name, metadata: m.get(name).metadata })), list_complete: n + 2 >= a.length, cursor: String(n + 2) };
    },
  };
}
const CODE = "geheim", HASH = createHash("sha256").update(CODE).digest("hex");
const vraag = (env, pad, o = {}, code = CODE) => ski(new Request("https://w.test/ski/" + pad, { ...o, headers: { "X-Ski-Code": code } }), env, HASH);

test("zonder juiste code komt niemand erin", async () => {
  const env = { SKI_KV: nepKV() };
  for (const c of ["", "fout", HASH]) for (const [p, method] of [["lijst", "GET"], ["momenten", "PUT"], ["video/vabc1", "PUT"], ["video/vabc1", "DELETE"]])
    assert.equal((await vraag(env, p, { method, body: method === "PUT" ? "{}" : undefined }, c)).status, 401);
  assert.equal(env.SKI_KV.m.size, 0);
});
test("video's heen, lijst, momenten terug, wissen", async () => {
  const env = { SKI_KV: nepKV() };
  for (let i = 0; i < 5; i++) assert.equal((await vraag(env, `video/vabc${i}?naam=a%20b.mov&duur=7.5`, { method: "PUT", body: `{"n":${i}}` })).status, 200);
  const { videos } = await (await vraag(env, "lijst")).json();
  assert.equal(videos.length, 5); assert.deepEqual(videos[0], { id: "vabc0", naam: "a b.mov", duur: 7.5 });
  assert.deepEqual(await (await vraag(env, "video/vabc3")).json(), { n: 3 });
  assert.ok(env.SKI_KV.m.get("video:vabc3").ttl > 0);
  assert.deepEqual(await (await vraag(env, "momenten")).json(), { momenten: [], gezien: [] });
  const d = { momenten: [["vabc0", "x", 1, 2, "Één"]], gezien: ["vabc0"] };
  assert.equal((await vraag(env, "momenten", { method: "PUT", body: JSON.stringify(d) })).status, 200);
  assert.deepEqual(await (await vraag(env, "momenten")).json(), d);
  assert.equal((await vraag(env, "momenten", { method: "PUT", body: "[]" })).status, 400);
  await vraag(env, "video/vabc3", { method: "DELETE" });
  assert.equal((await vraag(env, "video/vabc3")).status, 404);
});
test("rare paden, te groot, volle opslag", async () => {
  const env = { SKI_KV: nepKV() };
  assert.equal((await vraag(env, "video/momenten%2F..", { method: "PUT", body: "x" })).status, 404);
  assert.equal((await vraag(env, "video/vabc1", { method: "PUT", body: new Uint8Array(20e6 + 1) })).status, 413);
  env.SKI_KV.put = async () => { throw Error("limiet"); };
  assert.equal((await vraag(env, "video/vabc1", { method: "PUT", body: "x" })).status, 503);
});
test("de Worker stuurt /ski/ door en laat Whoop met rust", async () => {
  const env = { SKI_KV: nepKV(), WHOOP_KV: nepKV() };
  const o = await worker.fetch(new Request("https://w.test/ski/lijst", { method: "OPTIONS" }), env);
  assert.equal(o.status, 204); assert.equal(o.headers.get("access-control-allow-origin"), "https://mateoacke-ux.github.io");
  assert.equal((await worker.fetch(new Request("https://w.test/ski/lijst"), env)).status, 401);
  assert.equal((await worker.fetch(new Request("https://w.test/"), env)).status, 200);
});
