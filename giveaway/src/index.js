import { DurableObject } from "cloudflare:workers";
import { cleanName, nameKey } from "./names.js";

const MAX_ENTRIES = 5000;
const PAGE = 1000;
// Mobile carriers put many viewers behind one IP, so the join limit is loose.
const JOINS_PER_MINUTE = 60;
const WRONG_PASS_PER_MINUTE = 10;
const MIN_PASS = 8;

const fail = (status, error, extra = {}) => ({ status, body: { error, ...extra } });
const ok = (body = {}) => ({ status: 200, body });

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.hits = new Map();
    ctx.blockConcurrencyWhile(async () => {
      this.sql.exec(`
        CREATE TABLE IF NOT EXISTS entries (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          key TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL,
          device TEXT NOT NULL UNIQUE
        );
        CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL);
      `);
      this.meta = { open: "1", title: "", round: "1", pass: "" };
      for (const { k, v } of this.sql.exec("SELECT k, v FROM meta")) this.meta[k] = v;
      this.count = this.sql.exec("SELECT COUNT(*) AS n FROM entries").one().n;
    });
  }

  set(k, v) {
    this.sql.exec("INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)", k, v);
    this.meta[k] = v;
  }

  overLimit(bucket, max, add = 1) {
    const minute = Math.floor(Date.now() / 60000);
    if (this.minute !== minute) {
      this.minute = minute;
      this.hits.clear();
    }
    const n = (this.hits.get(bucket) ?? 0) + add;
    this.hits.set(bucket, n);
    return n > max;
  }

  room(device) {
    const mine = device
      ? this.sql.exec("SELECT name FROM entries WHERE device = ?", device).toArray()[0]
      : null;
    return ok({
      open: this.meta.open === "1",
      title: this.meta.title,
      count: this.count,
      claimed: this.meta.pass !== "",
      mine: mine?.name ?? null,
    });
  }

  join(rawName, device, ip) {
    if (this.overLimit("join:" + ip, JOINS_PER_MINUTE)) return fail(429, "busy");
    if (typeof device !== "string" || !/^[\w-]{16,64}$/.test(device)) return fail(400, "bad_device");
    const name = cleanName(rawName);
    const key = nameKey(name);
    if (!key) return fail(400, "empty");
    const mine = this.sql.exec("SELECT name FROM entries WHERE device = ?", device).toArray()[0];
    if (mine) return ok({ name: mine.name });
    if (this.meta.open !== "1") return fail(409, "closed");
    if (this.count >= MAX_ENTRIES) return fail(409, "full");
    if (this.sql.exec("SELECT 1 FROM entries WHERE key = ?", key).toArray().length) {
      return fail(409, "taken");
    }
    this.sql.exec("INSERT INTO entries (key, name, device) VALUES (?, ?, ?)", key, name, device);
    this.count++;
    return ok({ name });
  }

  // The first person to open the host page sets the passcode.
  async login(pass, ip) {
    if (this.overLimit("pass:" + ip, WRONG_PASS_PER_MINUTE, 0)) return fail(429, "busy");
    if (typeof pass !== "string" || pass.length < MIN_PASS) return fail(400, "short");
    const hash = await sha256(pass);
    if (!this.meta.pass) this.set("pass", hash);
    if (this.meta.pass === hash) return ok();
    this.overLimit("pass:" + ip, WRONG_PASS_PER_MINUTE);
    return fail(401, "wrong");
  }

  async host(action, pass, ip, input) {
    if (!this.meta.pass) return fail(401, "wrong");
    const auth = await this.login(pass, ip);
    if (auth.status !== 200) return auth.status === 429 ? auth : fail(401, "wrong");
    if (action === "room") {
      if (typeof input.open === "boolean") this.set("open", input.open ? "1" : "0");
      if (typeof input.title === "string") this.set("title", cleanName(input.title));
    } else if (action === "reset") {
      this.sql.exec("DELETE FROM entries");
      this.count = 0;
      this.set("round", String(Number(this.meta.round) + 1));
    } else if (action !== "entries") {
      return fail(404, "not_found");
    }
    const after = Number(input.after) || 0;
    return ok({
      round: Number(this.meta.round),
      open: this.meta.open === "1",
      title: this.meta.title,
      entries: this.sql
        .exec("SELECT id, name FROM entries WHERE id > ? ORDER BY id LIMIT ?", after, PAGE)
        .toArray(),
    });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return new Response("ไม่พบหน้านี้", { status: 404 });

    const room = env.ROOM.getByName("main");
    const ip = request.headers.get("cf-connecting-ip") ?? "local";
    const path = url.pathname.slice(5);
    let input = {};
    if (request.method === "POST") {
      const text = await request.text();
      if (text.length > 2000) return Response.json({ error: "too_big" }, { status: 413 });
      try {
        input = JSON.parse(text) ?? {};
      } catch {
        return Response.json({ error: "bad_json" }, { status: 400 });
      }
    }

    let result = fail(404, "not_found");
    if (request.method === "GET" && path === "room") {
      result = await room.room(url.searchParams.get("device"));
    } else if (request.method === "POST" && path === "join") {
      result = await room.join(input.name, input.device, ip);
    } else if (request.method === "POST" && path === "login") {
      result = await room.login(input.pass, ip);
    } else if (request.method === "POST" && path.startsWith("host/")) {
      const pass = decodeURIComponent((request.headers.get("authorization") ?? "").replace(/^Bearer /, ""));
      result = await room.host(path.slice(5), pass, ip, input);
    }
    return Response.json(result.body, {
      status: result.status,
      headers: { "cache-control": "no-store" },
    });
  },
};
