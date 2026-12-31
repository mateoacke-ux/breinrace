// Doorgeefluik voor de skisite (/ski/): overzichtsplaatjes heen, gekozen momenten terug.
// Alleen wie de geheime code heeft komt erin. Hier staat enkel de hash van die code.
const CODE_HASH = "dde3967bf56cf66e4d3bc2b18cfcacdfb6c304f0dcfb4401107e8f21417ee07c";
const BEWAAR = 60 * 60 * 24 * 30; // na 30 dagen verdwijnt alles vanzelf
const MAX = 20e6;
const SITE = "https://mateoacke-ux.github.io";

const KOP = {
  "Access-Control-Allow-Origin": SITE,
  "Access-Control-Allow-Methods": "GET, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "X-Ski-Code, Content-Type",
  "Access-Control-Max-Age": "86400",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...KOP, "Content-Type": "application/json" } });

export async function ski(request, omgeving, codeHash = CODE_HASH) {
  const url = new URL(request.url), m = request.method, kv = omgeving.SKI_KV;
  if (m === "OPTIONS") return new Response(null, { status: 204, headers: KOP });
  if (!(await klopt(request.headers.get("X-Ski-Code") || "", codeHash))) return json({ error: "code klopt niet" }, 401);
  if (!kv) return json({ error: "opslag ontbreekt" }, 503);
  try {
    if (url.pathname === "/ski/lijst" && m === "GET") {
      const videos = [];
      let cursor;
      do {
        const r = await kv.list({ prefix: "video:", cursor });
        for (const k of r.keys) videos.push({ id: k.name.slice(6), ...k.metadata });
        cursor = r.list_complete ? undefined : r.cursor;
      } while (cursor);
      return json({ videos });
    }
    if (url.pathname === "/ski/momenten") {
      if (m === "GET") return json((await kv.get("momenten", "json")) || { momenten: [], gezien: [] });
      if (m === "PUT") {
        const d = await request.json().catch(() => null);
        if (!Array.isArray(d?.momenten) || !Array.isArray(d?.gezien)) return json({ error: "ongeldig" }, 400);
        await kv.put("momenten", JSON.stringify({ momenten: d.momenten, gezien: d.gezien }));
        return json({ ok: true });
      }
    }
    const id = url.pathname.match(/^\/ski\/video\/([a-z0-9]{4,40})$/)?.[1];
    if (id && m === "PUT") {
      if (Number(request.headers.get("Content-Length")) > MAX) return json({ error: "te groot" }, 413);
      const b = await request.arrayBuffer();
      if (!b.byteLength || b.byteLength > MAX) return json({ error: "te groot of leeg" }, 413);
      const metadata = { naam: (url.searchParams.get("naam") || "").slice(0, 200), duur: Number(url.searchParams.get("duur")) || 0 };
      await kv.put("video:" + id, b, { expirationTtl: BEWAAR, metadata });
      return json({ ok: true });
    }
    if (id && m === "GET") {
      const b = await kv.get("video:" + id, "arrayBuffer");
      return b ? new Response(b, { headers: { ...KOP, "Content-Type": "application/json" } }) : json({ error: "niet gevonden" }, 404);
    }
    if (id && m === "DELETE") { await kv.delete("video:" + id); return json({ ok: true }); }
    return json({ error: "niet gevonden" }, 404);
  } catch (e) {
    console.error(e?.stack || e);
    return json({ error: "opslag werkt nu niet" }, 503);
  }
}

async function klopt(code, hash) {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code)));
  const x = [...h].map((b) => b.toString(16).padStart(2, "0")).join("");
  let v = x.length ^ hash.length;
  for (let i = 0; i < x.length; i++) v |= x.charCodeAt(i) ^ hash.charCodeAt(i);
  return v === 0;
}
