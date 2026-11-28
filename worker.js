// SLAXER DGT STORE — Cloudflare Worker + D1 (single file; paste into the Workers editor)
const HTML = "<!DOCTYPE html><meta charset=utf-8><title>SLAXER DGT STORE API</title><p>API is running. Open the store from the Telegram bot.</p>";
const DEFAULTS = {"brand": "SLAXER DGT STORE", "ann": "SLAXER DGT STORE မှ ကြိုဆိုပါတယ်။ Game top-up နှင့် digital products များကို မြန်မြန်ဆန်ဆန် ဝယ်ယူနိုင်ပါပြီ။", "tg": "slaxerdgt", "pay": "KBZPay / Wave: 09-000-000-000 (SLAXER)", "help": "1. Shop မှာ product ရွေးပါ။\n2. Package နှင့် Player ID ထည့်ပါ။\n3. Telegram မှ order ပို့ပြီး ငွေလွှဲပါ။\n4. Receipt ပို့ပါ၊ မကြာမီ ရရှိပါမယ်။", "orders": 574, "col": {"a1": "#7C3AED", "a2": "#22D3EE", "a3": "#FF3D81"}, "prods": [{"n": "Telegram Stars", "e": "⭐", "c1": "#2b59ff", "c2": "#7c3aed", "b": "Hot", "type": "recipient", "d": "Top up Stars Balance for yourself or your friends and colleagues.", "f": "Enter Telegram username...", "pk": "50 | 4200\n75 | 6300\n100 | 8400\n125 | 10500\n150 | 12600\n175 | 14700\n200 | 16800\n300 | 25200\n400 | 33600\n500 | 42000"}, {"n": "Telegram Premium", "e": "💎", "c1": "#7c3aed", "c2": "#ff3d81", "b": "", "type": "recipient", "d": "Buy Telegram Premium for yourself or your friends and colleagues.", "f": "Enter Telegram username...", "pk": "3 Months | 64000\n6 Months | 86000\n12 Months | 155000"}, {"n": "Gram", "e": "💠", "c1": "#0ea5e9", "c2": "#1d4ed8", "b": "", "type": "gram", "d": "", "f": "Address or name", "rate": 5100, "sell": 4500, "pk": ""}, {"n": "Premium Boost", "e": "🚀", "c1": "#a855f7", "c2": "#4f46e5", "b": "", "type": "link", "d": "Boost a Telegram channel. The order waits until it is confirmed.", "f": "t.me/channel?boost", "lbl": "Channel", "u": 1200, "q": 1, "cta": "Order", "pk": ""}, {"n": "Gift sticker", "e": "🎟️", "c1": "#1e293b", "c2": "#334155", "b": "", "type": "link", "d": "Paste a Telegram gift link. It waits in its own queue, then the bot sends the sticker in this chat.", "f": "t.me/nft/Name-1", "lbl": "Gift link", "u": 500, "q": 0, "cta": "Send sticker", "pk": ""}, {"n": "MLBB Diamonds", "e": "🛡️", "c1": "#f59e0b", "c2": "#b91c1c", "b": "", "type": "game", "d": "Top up Diamonds for your Mobile Legends account.", "f": "Game ID", "pk": "# MLBB Pass\nWeekly pass | 7600\nTwilight Pass | 42000\nWeekly Elite | 4200\nMonthly Epic | 19700\n# Double Diamond\n50+5 | 3950\n150+15 | 11800\n250+25 | 18800\n500+65 | 38700\n# Diamond\nDia 86 | 6200\nDia 172 | 12200\nDia 257 | 17900\nDia 343 | 24000\nDia 429 | 30100\nDia 514 | 35500\nDia 600 | 41700\nDia 706 | 48100\nDia 878 | 60500\nDia 963 | 65900\nDia 1,049 | 75500\nDia 1,135 | 79000"}, {"n": "PUBG UC", "e": "🎯", "c1": "#0ea5e9", "c2": "#1e293b", "b": "", "type": "game", "d": "Top up UC for your PUBG Mobile account.", "f": "Character ID", "pk": "# UC\n60 UC | 3000\n325 UC | 15000\n660 UC | 30000"}, {"n": "Free Fire", "e": "🔥", "c1": "#f97316", "c2": "#7f1d1d", "b": "", "type": "game", "d": "Top up Diamonds for your Free Fire account.", "f": "Player ID", "pk": "# Diamonds\n100 Diamonds | 4000\n310 Diamonds | 12000\n520 Diamonds | 20000"}]};

const enc = new TextEncoder();
class HttpErr extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const bad = (m) => new HttpErr(400, m);
const toB64u = (bytes) => { let s = ""; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const fromB64u = (s) => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
async function hmac(key, msg) {
  const k = await crypto.subtle.importKey("raw", typeof key === "string" ? enc.encode(key) : key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
const hex = (u) => [...u].map((b) => b.toString(16).padStart(2, "0")).join("");
function safeEq(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

/* ---- D1 helpers ---- */
const first = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results;
const run = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).run();
const stmt = (env, sql, ...a) => env.DB.prepare(sql).bind(...a);
let ready = false;
async function ensureSchema(env) {
  if (ready) return;
  await env.DB.batch([
    `CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, first_name TEXT, last_name TEXT, username TEXT, photo TEXT, balance INTEGER NOT NULL DEFAULT 0 CHECK(balance>=0), anonymous INTEGER NOT NULL DEFAULT 0, banned INTEGER NOT NULL DEFAULT 0, joined INTEGER NOT NULL, seen INTEGER)`,
    `CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, prod TEXT, pack TEXT, kind TEXT NOT NULL DEFAULT 'buy', price INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'pending', details TEXT, created INTEGER NOT NULL, done INTEGER)`,
    `CREATE INDEX IF NOT EXISTS ix_orders_created ON orders(created)`,
    `CREATE INDEX IF NOT EXISTS ix_orders_user ON orders(user_id)`,
    `CREATE TABLE IF NOT EXISTS deposits(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, amount INTEGER NOT NULL, receipt TEXT, status TEXT NOT NULL DEFAULT 'pending', created INTEGER NOT NULL, done INTEGER)`,
    `CREATE TABLE IF NOT EXISTS tx(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, amount INTEGER NOT NULL, kind TEXT, ref INTEGER, note TEXT, created INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS config(k TEXT PRIMARY KEY, v TEXT NOT NULL)`,
  ].map((s) => env.DB.prepare(s)));
  try { await env.DB.prepare("ALTER TABLE users ADD COLUMN banned INTEGER NOT NULL DEFAULT 0").run(); } catch (e) { /* column already exists */ }
  ready = true;
}
async function getCfg(env) { const r = await first(env, "SELECT v FROM config WHERE k='cfg'"); return r ? JSON.parse(r.v) : DEFAULTS; }

/* ---- auth ---- */
async function verifyInit(init, env) {
  const p = new URLSearchParams(init);
  const h = p.get("hash");
  if (!h || !env.BOT_TOKEN) return null;
  p.delete("hash");
  const dcs = [...p.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join("\n");
  const secret = await hmac("WebAppData", env.BOT_TOKEN);
  if (!safeEq(hex(await hmac(secret, dcs)), h)) return null;
  if (Date.now() / 1000 - Number(p.get("auth_date")) > 86400) return null;
  try { return JSON.parse(p.get("user")); } catch { return null; }
}
async function sign(env, o) { const p = toB64u(enc.encode(JSON.stringify(o))); return p + "." + toB64u(await hmac(env.SESSION_SECRET, p)); }
async function verifyTok(env, t) {
  if (!t || !t.includes(".")) return null;
  const [p, s] = t.split(".");
  if (!safeEq(toB64u(await hmac(env.SESSION_SECRET, p)), s)) return null;
  try { const d = JSON.parse(new TextDecoder().decode(fromB64u(p))); return d.exp > Date.now() ? d : null; } catch { return null; }
}
async function authUser(req, env) {
  const d = await verifyTok(env, (req.headers.get("authorization") || "").replace(/^Bearer /, ""));
  const u = d && await first(env, "SELECT * FROM users WHERE id=?", d.id);
  if (!u) throw new HttpErr(401, "Please open the store from Telegram again");
  if (u.banned && u.id !== String(env.ADMIN_ID)) throw new HttpErr(403, "Your account has been banned.");
  return u;
}
async function adminUser(req, env) { const u = await authUser(req, env); if (u.id !== String(env.ADMIN_ID)) throw new HttpErr(403, "Admin only"); return u; }
const fullName = (u) => [u.first_name, u.last_name].filter(Boolean).join(" ").trim() || u.username || u.id;
async function userOut(env, u) {
  const done = (await first(env, "SELECT COUNT(*) c FROM orders WHERE user_id=? AND kind='buy' AND status='completed'", u.id)).c;
  const week = (await first(env, "SELECT COALESCE(SUM(price),0) s FROM orders WHERE user_id=? AND kind='buy' AND status!='cancelled' AND created>?", u.id, Date.now() - 7 * 864e5)).s;
  return { id: u.id, name: fullName(u), username: u.username || "", photo: u.photo || "", balance: u.balance, anonymous: !!u.anonymous, banned: !!u.banned, joined: u.joined, orders_done: done, week_spent: week };
}

/* ---- telegram ---- */
async function tg(env, method, body) {
  if (!env.BOT_TOKEN) return null;
  try { return await (await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })).json(); }
  catch (e) { return null; }
}
const notify = (env, ctx, id, text) => ctx.waitUntil(tg(env, "sendMessage", { chat_id: id, text }));
const whSecret = async (env) => hex(await hmac("wh", env.SESSION_SECRET)).slice(0, 32);

/* ---- pricing (server side) ---- */
function sections(pk) {
  const out = []; let cur = { h: "", items: [] };
  String(pk || "").split("\n").forEach((l) => {
    l = l.trim(); if (!l) return;
    if (l[0] === "#") { if (cur.items.length || cur.h) out.push(cur); cur = { h: l.replace(/^#+\s*/, ""), items: [] }; }
    else { const p = l.split("|"); cur.items.push({ n: p[0].trim(), p: parseInt(String(p[1] || "0").replace(/\D/g, ""), 10) || 0 }); }
  });
  if (cur.items.length || cur.h) out.push(cur);
  return out;
}
async function priceFor(env, b) {
  const cfg = await getCfg(env);
  const p = (cfg.prods || []).find((x) => x.n === b.prod);
  if (!p) throw bad("Unknown product");
  const type = p.type || "game"; let r;
  if (type === "gram") {
    const amt = Number(b.amount); if (!(amt > 0) || amt > 1e6) throw bad("Invalid amount");
    const mode = b.mode === "sell" ? "sell" : "buy";
    r = { kind: mode, price: Math.round(amt * (mode === "buy" ? p.rate : p.sell)), pack: `${mode} ${amt} Gram` };
  } else if (type === "link") {
    const q = p.q ? Math.max(1, Math.min(1000, parseInt(b.qty, 10) || 1)) : 1;
    r = { kind: "buy", price: (p.u || 0) * q, pack: p.q ? `x${q}` : p.n };
  } else {
    const it = sections(p.pk).flatMap((s) => s.items).find((i) => i.n === b.pack);
    if (!it) throw bad("Unknown package");
    r = { kind: "buy", price: it.p, pack: it.n };
  }
  if (!(r.price > 0)) throw bad("Invalid price");
  return r;
}

const isAdminId = (env, id) => String(id) === String(env.ADMIN_ID);
function publicCfg(c) { // never leak supplier costs / margins to customers
  const o = JSON.parse(JSON.stringify(c));
  (o.prods || []).forEach((p) => {
    ["rc", "sc", "uc", "mg", "rnd"].forEach((k) => delete p[k]);
    if (p.pk) p.pk = String(p.pk).split("\n").map((l) => (l.trim()[0] === "#" ? l : l.split("|").slice(0, 2).join("|"))).join("\n");
  });
  return o;
}
async function open(env, u) {
  const c = await getCfg(env);
  if (c.maint && !isAdminId(env, u.id)) throw new HttpErr(503, c.maintMsg || "Store is closed for maintenance. Please try again later.");
}
async function setBan(env, id, banned) {
  id = String(id || "").replace(/\D/g, "");
  if (!id) throw bad("Telegram ID required");
  if (isAdminId(env, id)) throw bad("Cannot ban the admin");
  if (!(await first(env, "SELECT 1 x FROM users WHERE id=?", id))) throw bad("User not found (they must open the store once)");
  await run(env, "UPDATE users SET banned=? WHERE id=?", banned ? 1 : 0, id);
}
async function adjustBal(env, id, amt, note) {
  id = String(id || "").replace(/\D/g, ""); amt = parseInt(amt, 10);
  if (!id || !amt) throw bad("Telegram ID and a non-zero amount are required");
  if (!(await first(env, "SELECT 1 x FROM users WHERE id=?", id))) throw bad("User not found");
  const res = await run(env, "UPDATE users SET balance=balance+? WHERE id=? AND balance+?>=0", amt, id, amt);
  if (!res.meta.changes) throw bad("Balance cannot go below 0");
  await run(env, "INSERT INTO tx(user_id,amount,kind,note,created) VALUES(?,?,'adjust',?,?)", id, amt, String(note || "").slice(0, 100), Date.now());
}
const STATS = `SELECT u.*, (SELECT COALESCE(SUM(price),0) FROM orders o WHERE o.user_id=u.id AND o.kind='buy' AND o.status!='cancelled') spent,
  (SELECT COUNT(*) FROM orders o WHERE o.user_id=u.id AND o.status!='cancelled') n,
  (SELECT COALESCE(SUM(amount),0) FROM deposits d WHERE d.user_id=u.id AND d.status='approved') dep FROM users u`;
const statOut = (u) => ({ id: u.id, name: fullName(u), username: u.username || "", balance: u.balance, banned: !!u.banned, joined: u.joined, seen: u.seen, spent: u.spent, n: u.n, dep: u.dep });
async function botCmd(env, origin, msg) {
  const chat = msg.chat.id, [cmd, a1, a2] = msg.text.trim().split(/\s+/);
  const say = (t) => tg(env, "sendMessage", { chat_id: chat, text: t });
  if (cmd.startsWith("/start")) return tg(env, "sendMessage", { chat_id: chat, text: "Welcome! Tap below to open the store.", reply_markup: { inline_keyboard: [[{ text: "🛍️ Open store", web_app: { url: env.WEBAPP_URL || origin } }]] } });
  if (!isAdminId(env, msg.from && msg.from.id)) return;
  try {
    if (cmd === "/help") return say("Admin commands:\n/user <id>\n/users\n/ban <id>\n/unban <id>\n/add <id> <amount>\n/sub <id> <amount>");
    if (cmd === "/ban" || cmd === "/unban") { await setBan(env, a1, cmd === "/ban"); return say(cmd === "/ban" ? "🚫 Banned " + a1 : "✅ Unbanned " + a1); }
    if (cmd === "/add" || cmd === "/sub") {
      const n = parseInt(a2, 10); if (!(n > 0)) throw bad("Amount must be a positive number");
      await adjustBal(env, a1, cmd === "/add" ? n : -n, "bot command");
      const u = await first(env, "SELECT * FROM users WHERE id=?", String(a1).replace(/\D/g, ""));
      return say(`✅ ${fullName(u)} balance: ${u.balance} MMK`);
    }
    if (cmd === "/user") {
      const u = await first(env, STATS + " WHERE u.id=?", String(a1 || "").replace(/\D/g, ""));
      if (!u) return say("User not found");
      return say(`${fullName(u)}${u.banned ? " 🚫 BANNED" : ""}\nID: ${u.id}${u.username ? "\n@" + u.username : ""}\nBalance: ${u.balance} MMK\nSpent: ${u.spent} MMK\nDeposited: ${u.dep} MMK\nOrders: ${u.n}`);
    }
    if (cmd === "/users") { const t = await first(env, "SELECT COUNT(*) c, COALESCE(SUM(balance),0) b FROM users"); return say(`Users: ${t.c}\nTotal balances: ${t.b} MMK`); }
  } catch (e) { return say("❌ " + (e.message || "error")); }
}

/* ---- http ---- */
const json = (o, code = 200) => new Response(JSON.stringify(o), { status: code, headers: { "content-type": "application/json", "cache-control": "no-store" } });
async function body(req, limit = 1e6) {
  const t = await req.text();
  if (t.length > limit) throw new HttpErr(413, "Too large");
  try { return t ? JSON.parse(t) : {}; } catch { throw bad("Bad JSON"); }
}

async function api(req, env, ctx, url, p) {
  const m = req.method; let r;
  if (m === "GET" && p === "/api/config") return json({ cfg: publicCfg(await getCfg(env)), bot: String(env.BOT_USERNAME || "").replace("@", "") });
  if (m === "PUT" && p === "/api/config") {
    await adminUser(req, env);
    const c = await body(req, 1.8e6);
    if (!c || !Array.isArray(c.prods) || !c.col) throw bad("Invalid config");
    await run(env, "INSERT INTO config(k,v) VALUES('cfg',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", JSON.stringify(c));
    return json({ ok: true });
  }
  if (m === "POST" && p === "/api/auth") {
    const b = await body(req);
    const t = b.initData ? await verifyInit(b.initData, env) : null;
    if (!t || !t.id) throw new HttpErr(401, "Telegram verification failed");
    const id = String(t.id), now = Date.now();
    await run(env, `INSERT INTO users(id,first_name,last_name,username,photo,joined,seen) VALUES(?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET first_name=excluded.first_name,last_name=excluded.last_name,username=excluded.username,photo=excluded.photo,seen=excluded.seen`,
      id, t.first_name || "", t.last_name || "", t.username || "", t.photo_url || "", now, now);
    const u = await first(env, "SELECT * FROM users WHERE id=?", id);
    if (u.banned && id !== String(env.ADMIN_ID)) throw new HttpErr(403, "Your account has been banned.");
    return json({ token: await sign(env, { id, exp: now + 864e5 }), user: await userOut(env, u), admin: id === String(env.ADMIN_ID) });
  }
  if (m === "GET" && p === "/api/recent") {
    const rows = await all(env, `SELECT o.prod,o.pack,o.created,u.first_name,u.last_name,u.username,u.id,u.photo,u.anonymous FROM orders o JOIN users u ON u.id=o.user_id
      WHERE o.kind='buy' AND o.status!='cancelled' AND o.created>? ORDER BY o.created DESC LIMIT 30`, Date.now() - 864e5);
    const completed = (await first(env, "SELECT COUNT(*) c FROM orders WHERE kind='buy' AND status='completed'")).c;
    return json({ completed, recent: rows.map((o) => ({ name: o.anonymous ? "" : fullName(o), photo: o.anonymous ? "" : o.photo, text: o.pack === o.prod ? o.prod : `${o.pack} · ${o.prod}`, t: o.created })) });
  }
  if (m === "GET" && p === "/api/board") {
    await authUser(req, env);
    const rows = await all(env, `SELECT u.id,u.first_name,u.last_name,u.username,u.photo,u.anonymous,SUM(o.price) total FROM orders o JOIN users u ON u.id=o.user_id
      WHERE o.kind='buy' AND o.status!='cancelled' GROUP BY u.id ORDER BY total DESC LIMIT 20`);
    return json({ board: rows.map((u) => ({ name: u.anonymous ? "" : fullName(u), photo: u.anonymous ? "" : u.photo, total: u.total })) });
  }
  if (m === "GET" && p === "/api/me") return json({ user: await userOut(env, await authUser(req, env)) });
  if (m === "POST" && p === "/api/me/anon") {
    const u = await authUser(req, env), b = await body(req);
    await run(env, "UPDATE users SET anonymous=? WHERE id=?", b.anonymous ? 1 : 0, u.id);
    return json({ user: await userOut(env, await first(env, "SELECT * FROM users WHERE id=?", u.id)) });
  }
  if (m === "GET" && p === "/api/history") {
    const u = await authUser(req, env);
    const o = (await all(env, "SELECT id,prod,pack,kind,price,status,created FROM orders WHERE user_id=? ORDER BY created DESC LIMIT 50", u.id))
      .map((x) => ({ type: "order", title: x.pack === x.prod ? x.prod : `${x.pack} · ${x.prod}`, amount: x.kind === "buy" ? -x.price : x.price, status: x.status, t: x.created }));
    const d = (await all(env, "SELECT amount,status,created FROM deposits WHERE user_id=? ORDER BY created DESC LIMIT 50", u.id))
      .map((x) => ({ type: "deposit", title: "Top up", amount: x.amount, status: x.status, t: x.created }));
    return json({ items: o.concat(d).sort((a, b) => b.t - a.t).slice(0, 60) });
  }
  if (m === "POST" && p === "/api/orders") {
    const u = await authUser(req, env), b = await body(req);
    await open(env, u);
    const pr = await priceFor(env, b);
    const details = JSON.stringify(b.details && typeof b.details === "object" ? b.details : {}).slice(0, 1000);
    const now = Date.now(); let id;
    if (pr.kind === "buy") {
      const ok = "EXISTS(SELECT 1 FROM users WHERE id=? AND balance>=?)";
      const res = await env.DB.batch([
        stmt(env, `INSERT INTO orders(user_id,prod,pack,kind,price,status,details,created) SELECT ?,?,?,'buy',?,'pending',?,? WHERE ${ok}`, u.id, b.prod, pr.pack, pr.price, details, now, u.id, pr.price),
        stmt(env, `INSERT INTO tx(user_id,amount,kind,note,created) SELECT ?,?,'purchase',?,? WHERE ${ok}`, u.id, -pr.price, `${b.prod} ${pr.pack}`, now, u.id, pr.price),
        stmt(env, "UPDATE users SET balance=balance-? WHERE id=? AND balance>=?", pr.price, u.id, pr.price),
      ]);
      if (!res[0].meta.changes) throw new HttpErr(402, "Insufficient balance. Please deposit first.");
      id = res[0].meta.last_row_id;
    } else {
      id = (await run(env, "INSERT INTO orders(user_id,prod,pack,kind,price,status,details,created) VALUES(?,?,?,?,?,'pending',?,?)", u.id, b.prod, pr.pack, pr.kind, pr.price, details, now)).meta.last_row_id;
    }
    notify(env, ctx, env.ADMIN_ID, `🛒 New ${pr.kind} order #${id}\n${fullName(u)} (${u.id})\n${b.prod} · ${pr.pack}\n${pr.price} MMK\n${details}`);
    return json({ ok: true, id, user: await userOut(env, await first(env, "SELECT * FROM users WHERE id=?", u.id)) });
  }
  if (m === "POST" && p === "/api/deposits") {
    const u = await authUser(req, env), b = await body(req, 1.6e6);
    await open(env, u);
    const amount = parseInt(b.amount, 10);
    if (!(amount >= 100) || amount > 1e8) throw bad("Enter a valid amount");
    const rc = typeof b.receipt === "string" && b.receipt.startsWith("data:image/") && b.receipt.length < 1.2e6 ? b.receipt : "";
    const id = (await run(env, "INSERT INTO deposits(user_id,amount,receipt,created) VALUES(?,?,?,?)", u.id, amount, rc, Date.now())).meta.last_row_id;
    notify(env, ctx, env.ADMIN_ID, `💰 Deposit request #${id}\n${fullName(u)} (${u.id})\n${amount} MMK`);
    return json({ ok: true });
  }
  if (p.startsWith("/api/admin/")) {
    await adminUser(req, env);
    if (m === "GET" && p === "/api/admin/orders") {
      const rows = await all(env, "SELECT o.*,u.first_name,u.last_name,u.username FROM orders o JOIN users u ON u.id=o.user_id ORDER BY (o.status='pending') DESC, o.created DESC LIMIT 80");
      return json({ orders: rows.map((o) => ({ id: o.id, user_id: o.user_id, name: fullName(o), username: o.username || "", prod: o.prod, pack: o.pack, kind: o.kind, price: o.price, status: o.status, details: o.details, t: o.created })) });
    }
    if (m === "GET" && p === "/api/admin/deposits") {
      const rows = await all(env, "SELECT d.*,u.first_name,u.last_name,u.username,u.balance, (SELECT COALESCE(SUM(price),0) FROM orders o WHERE o.user_id=u.id AND o.kind='buy' AND o.status!='cancelled') spent FROM deposits d JOIN users u ON u.id=d.user_id ORDER BY (d.status='pending') DESC, d.created DESC LIMIT 30");
      return json({ deposits: rows.map((d) => ({ id: d.id, user_id: d.user_id, name: fullName(d), username: d.username || "", balance: d.balance, spent: d.spent, amount: d.amount, receipt: d.receipt, status: d.status, t: d.created })) });
    }
    if (m === "GET" && p === "/api/admin/config") return json({ cfg: await getCfg(env) });
    if (m === "GET" && p === "/api/admin/users") {
      const q = (url.searchParams.get("q") || "").trim().toLowerCase(), like = `%${q}%`;
      const rows = await all(env, STATS + ` WHERE ?='' OR u.id LIKE ? OR LOWER(COALESCE(u.username,'')) LIKE ? OR LOWER(COALESCE(u.first_name,'')||' '||COALESCE(u.last_name,'')) LIKE ? ORDER BY u.seen DESC LIMIT 200`, q, like, like, like);
      const tot = await first(env, "SELECT COUNT(*) c, COALESCE(SUM(balance),0) b FROM users");
      return json({ total: tot.c, balances: tot.b, users: rows.map(statOut) });
    }
    if (m === "GET" && (r = p.match(/^\/api\/admin\/users\/(\d+)$/))) {
      const u = await first(env, STATS + " WHERE u.id=?", r[1]);
      if (!u) throw bad("User not found");
      const orders = (await all(env, "SELECT pack,prod,kind,price,status,created t FROM orders WHERE user_id=? ORDER BY created DESC LIMIT 20", r[1]));
      const deposits = (await all(env, "SELECT amount,status,created t FROM deposits WHERE user_id=? ORDER BY created DESC LIMIT 20", r[1]));
      return json({ user: statOut(u), orders, deposits });
    }
    if (m === "POST" && p === "/api/admin/ban") { const b = await body(req); await setBan(env, b.user_id, !!b.banned); return json({ ok: true }); }
    if (m === "POST" && (r = p.match(/^\/api\/admin\/orders\/(\d+)\/status$/))) {
      const b = await body(req);
      if (!["completed", "cancelled"].includes(b.status)) throw bad("Invalid status");
      const o = await first(env, "SELECT * FROM orders WHERE id=?", r[1]);
      if (!o || o.status !== "pending") throw bad("Order is not pending");
      const pend = "EXISTS(SELECT 1 FROM orders WHERE id=? AND status='pending')";
      const st = []; const now = Date.now();
      const pay = (kind) => {
        st.push(stmt(env, `UPDATE users SET balance=balance+? WHERE id=? AND ${pend}`, o.price, o.user_id, o.id));
        st.push(stmt(env, `INSERT INTO tx(user_id,amount,kind,ref,note,created) SELECT ?,?,?,?,?,? WHERE ${pend}`, o.user_id, o.price, kind, o.id, o.prod, now, o.id));
      };
      if (b.status === "completed" && o.kind === "sell") pay("sell");
      if (b.status === "cancelled" && o.kind === "buy") pay("refund");
      st.push(stmt(env, "UPDATE orders SET status=?,done=? WHERE id=? AND status='pending'", b.status, now, o.id));
      const res = await env.DB.batch(st);
      if (res[res.length - 1].meta.changes !== 1) throw bad("Order is not pending");
      notify(env, ctx, o.user_id, b.status === "completed" ? `✅ Order #${o.id} completed: ${o.pack} ${o.prod}` : `❌ Order #${o.id} cancelled${o.kind === "buy" ? ", MMK refunded" : ""}.`);
      return json({ ok: true });
    }
    if (m === "POST" && (r = p.match(/^\/api\/admin\/deposits\/(\d+)\/status$/))) {
      const b = await body(req);
      if (!["approved", "rejected"].includes(b.status)) throw bad("Invalid status");
      const d = await first(env, "SELECT * FROM deposits WHERE id=?", r[1]);
      if (!d || d.status !== "pending") throw bad("Deposit is not pending");
      const pend = "EXISTS(SELECT 1 FROM deposits WHERE id=? AND status='pending')";
      const st = []; const now = Date.now();
      if (b.status === "approved") {
        st.push(stmt(env, `UPDATE users SET balance=balance+? WHERE id=? AND ${pend}`, d.amount, d.user_id, d.id));
        st.push(stmt(env, `INSERT INTO tx(user_id,amount,kind,ref,note,created) SELECT ?,?,'deposit',?,'',? WHERE ${pend}`, d.user_id, d.amount, d.id, now, d.id));
      }
      st.push(stmt(env, "UPDATE deposits SET status=?,done=? WHERE id=? AND status='pending'", b.status, now, d.id));
      const res = await env.DB.batch(st);
      if (res[res.length - 1].meta.changes !== 1) throw bad("Deposit is not pending");
      notify(env, ctx, d.user_id, b.status === "approved" ? `✅ Deposit approved: +${d.amount} MMK` : `❌ Deposit #${d.id} was rejected.`);
      return json({ ok: true });
    }
    if (m === "POST" && p === "/api/admin/adjust") { const b = await body(req); await adjustBal(env, b.user_id, b.amount, b.note); return json({ ok: true }); }
  }
  throw new HttpErr(404, "Not found");
}

const handler = {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const p = url.pathname.replace(/\/{2,}/g, "/");
    try {
      if (!env.DB) throw new HttpErr(500, "D1 binding 'DB' is missing (Settings → Bindings)");
      if (!env.SESSION_SECRET || String(env.SESSION_SECRET).length < 16) throw new HttpErr(500, "Set SESSION_SECRET (16+ chars)");
      await ensureSchema(env);
      if (p.startsWith("/api/")) return await api(req, env, ctx, url, p);
      if (p === "/setup") { // run once in a browser: /setup?key=<SESSION_SECRET>
        if (!safeEq(url.searchParams.get("key") || "", env.SESSION_SECRET)) throw new HttpErr(403, "Wrong key");
        const hook = `${url.origin}/bot/${await whSecret(env)}`;
        const a = await tg(env, "setWebhook", { url: hook, allowed_updates: ["message"] });
        const b = await tg(env, "setChatMenuButton", { menu_button: { type: "web_app", text: "Shop", web_app: { url: env.WEBAPP_URL || url.origin } } });
        return new Response(JSON.stringify({ webhook: a, menu: b }, null, 1), { headers: { "content-type": "application/json" } });
      }
      if (req.method === "POST" && p === `/bot/${await whSecret(env)}`) {
        const upd = await req.json().catch(() => ({})), msg = upd.message;
        if (msg && msg.text) ctx.waitUntil(botCmd(env, url.origin, msg));
        return json({ ok: true });
      }
      return new Response(HTML, { headers: { "content-type": "text/html; charset=utf-8", "x-content-type-options": "nosniff" } });
    } catch (e) {
      if (e instanceof HttpErr) return json({ error: e.message }, e.code);
      return json({ error: "Server error: " + (e && e.message) }, 500);
    }
  },
};

const CORS = (env) => ({ "access-control-allow-origin": env.ALLOWED_ORIGIN || "*", "access-control-allow-headers": "authorization,content-type", "access-control-allow-methods": "GET,POST,PUT,OPTIONS", "access-control-max-age": "86400", vary: "origin" });
export default {
  async fetch(req, env, ctx) {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS(env) });
    const res = await handler.fetch(req, env, ctx);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(CORS(env))) out.headers.set(k, v);
    return out;
  },
};
