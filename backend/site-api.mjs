// The site's own API routes, served by worker.mjs before the static assets.
// POST /api/_site/contact stores a message from the contact page in D1 (table
// shipsite_contact_messages, the shape the owner's Studio inbox reads).
// POST /api/_site/events stores the measurement kit's event posts in D1 (table
// shipsite_events, the shape the owner's Studio inbox reads).

const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra } });

const MAX_PER_HOUR = 5;

async function hashKey(text) {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

function visitorKey(request) {
  const visit = request.headers.get("x-shipsite-qa-visit");
  return visit ? `visit:${visit}` : `ip:${request.headers.get("cf-connecting-ip") ?? "unknown"}`;
}

let eventsSchemaReady = false;
export const siteApiRoutes = {
  events: async function (request, env, ctx) {
    const url = new URL(request.url);
    if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405, { Allow: "POST" });
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "bad_json" }, 400);
    }
    if (!body || typeof body.name !== "string" || !/^[a-z0-9_]{1,64}$/i.test(body.name)) return json({ error: "bad_event" }, 400);
    // Stored when the events database is bound as DB (table shipsite_events, the shape
    // Studio reads). With no database there is no authorized event target for this
    // site, and a missing one is never masked as delivered: the post fails loudly
    // (503) so delivery gaps stay measurable (repair 2026-12-25).
    const path = typeof body?.path === "string" ? body.path.slice(0, 200) : "/";
    const props = body.props && typeof body.props === "object" ? JSON.stringify(body.props).slice(0, 4000) : "{}";
    if (!env.DB) return json({ error: "not_connected" }, 503);
    if (request.headers.get("x-shipsite-qa-visit") !== null) return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    try {
      // The table is the events schema of migrations/0002_events.sql. On a D1
      // bound without the migration applied (a fresh disposable binding), the
      // schema is created here; CREATE TABLE IF NOT EXISTS is idempotent.
      if (!eventsSchemaReady) {
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS shipsite_events (
          id TEXT PRIMARY KEY, name TEXT NOT NULL, path TEXT NOT NULL, props TEXT NOT NULL, created_at TEXT NOT NULL
        )`).run();
        await env.DB.prepare("CREATE INDEX IF NOT EXISTS shipsite_events_created ON shipsite_events (created_at)").run();
        eventsSchemaReady = true;
      }
      const id = "evt_" + [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");
      await env.DB.prepare("INSERT INTO shipsite_events (id, name, path, props, created_at) VALUES (?, ?, ?, ?, ?)")
        .bind(id, body.name, path, props, new Date().toISOString()).run();
    } catch (error) {
      console.error("event-store-failed:", error?.message ?? error);
      return json({ error: "store_failed" }, 503);
    }
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  },

  contact: async function (request, env, ctx) {
    const url = new URL(request.url);
    if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405, { Allow: "POST" });
    if (!env.DB) return json({ error: "not_connected" }, 503);
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "bad_json" }, 400);
    }
    const name = typeof body?.name === "string" ? body.name.trim().slice(0, 200) : "";
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const path = typeof body?.path === "string" ? body.path.trim().slice(0, 200) : "/";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) return json({ error: "invalid_email" }, 400);
    if (message.length < 10 || message.length > 5000) return json({ error: "invalid_message" }, 400);

    const key = await hashKey(visitorKey(request));
    const now = Date.now();
    const hour = 3600_000;
    try {
      const row = await env.DB.prepare("SELECT hits, reset_at FROM shipsite_contact_rate WHERE key = ?").bind(key).first();
      const hits = row && Number(row.reset_at) > now ? Number(row.hits) : 0;
      if (hits >= MAX_PER_HOUR) return json({ error: "rate_limited" }, 429, { "Retry-After": String(Math.ceil((Number(row.reset_at) - now) / 1000)) });
      const resetAt = row && Number(row.reset_at) > now ? Number(row.reset_at) : now + hour;
      await env.DB.prepare(
        "INSERT INTO shipsite_contact_rate (key, hits, reset_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET hits = ?, reset_at = ?",
      ).bind(key, resetAt, hits + 1, resetAt).run();
      const id = "msg_" + [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");
      await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)")
        .bind(id, path, JSON.stringify({ name, email, message }), new Date(now).toISOString()).run();
      // Housekeeping now and then; never on the visitor's path.
      if (ctx?.waitUntil) ctx.waitUntil(env.DB.prepare("DELETE FROM shipsite_contact_rate WHERE reset_at < ?").bind(now - hour).run().catch(() => {}));
      return json({ ok: true, id });
    } catch (error) {
      console.error("contact-store-failed:", error?.message ?? error);
      return json({ error: "store_failed" }, 503);
    }
  },
};
