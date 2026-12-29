/* =========================================================
   API cho trang quản trị (cần đăng nhập):
   sync   – nhận phần thay đổi danh sách khách từ một máy, trả về toàn bộ dữ liệu mới nhất
   import – chép phản hồi, lời chúc cũ từ Google Sheet sang (chạy lại nhiều lần cũng không bị trùng)
   hide   – ẩn / hiện một lời chúc trên thiệp
   ========================================================= */
import { createHmac, timingSafeEqual } from "node:crypto";
import { json, text, withDb } from "../lib/db.js";

// Kiểm tra cookie do middleware.js cấp (cùng cách ký). Kiểm tra ngay ở đây chứ không dựa vào matcher của middleware.
function loggedIn(req) {
  const secret = process.env.ADMIN_PASSWORD;
  const m = (req.headers.get("cookie") || "").match(/(?:^|;\s*)admin_session=(\d+)\.([0-9a-f]{64})(?:;|$)/);
  if (!secret || !m || !(Number(m[1]) > Date.now() / 1000)) return false;
  const want = createHmac("sha256", secret).update("session:" + m[1]).digest();
  return timingSafeEqual(want, Buffer.from(m[2], "hex"));
}

const MAX = 5000;
const list = (v) => (Array.isArray(v) ? v.slice(0, MAX) : []);
const ID = /^[\w-]{1,40}$/;
const TEXT = ["prefix", "name", "plus", "display", "group", "note"];

// Chỉ giữ các ô hợp lệ. Ô không gửi lên thì để trống (null) để câu lệnh update bỏ qua.
function fields(g) {
  if (!g || !ID.test(String(g.id))) throw new TypeError("Mã khách không hợp lệ");
  const o = { id: String(g.id) };
  TEXT.forEach((k) => { if (g[k] != null) o[k] = text(g[k], 1000); });
  if (g.side != null) o.side = g.side === "gai" ? "gai" : "trai";
  ["sent", "sat", "sun"].forEach((k) => { if (g[k] != null) o[k] = g[k] === true; });
  if (g.createdAt != null) o.createdAt = Math.trunc(Number(g.createdAt)) || 0;
  return o;
}

const ROWS = `jsonb_to_recordset($1::jsonb) as x(id text, prefix text, name text, plus text, display text,
  "group" text, note text, side text, sent boolean, sat boolean, sun boolean, "createdAt" bigint)`;

const snapshot = (sql) => [
  sql.query(`select id, prefix, name, plus, display, side, guest_group as "group", note, sent, sat, sun, created_ms::float8 as "createdAt"
    from guests order by created_ms desc, id`),
  sql.query(`select id::text, created_at as ts, name, case when attend then 'yes' else 'no' end as attend, people as count,
    message, guest_name as "guestName", guest_id as "guestId" from rsvps order by created_at, id`),
  sql.query(`select id::text, name, message, hidden from wishes order by created_at, id`),
];

async function sync(p, sql) {
  let add, patch;
  try { add = list(p.add).map(fields); patch = list(p.patch).map(fields); }
  catch (e) { return json({ error: e.message }, 400); }
  const del = list(p.del).map(String);
  const steps = [];
  if (add.length) steps.push(sql.query(
    `insert into guests (id, prefix, name, plus, display, guest_group, note, side, sent, sat, sun, created_ms)
     select distinct on (id) id, coalesce(prefix, ''), coalesce(name, ''), coalesce(plus, ''), coalesce(display, ''), coalesce("group", ''),
       coalesce(note, ''), coalesce(side, 'trai'), coalesce(sent, false), coalesce(sat, false), coalesce(sun, false), coalesce("createdAt", 0) from ${ROWS}
     on conflict (id) do update set prefix = excluded.prefix, name = excluded.name, plus = excluded.plus, display = excluded.display,
       guest_group = excluded.guest_group, note = excluded.note, side = excluded.side, sent = excluded.sent,
       sat = excluded.sat, sun = excluded.sun, created_ms = excluded.created_ms`,
    [JSON.stringify(add)]));
  // Khách đã bị máy khác xoá thì phần sửa tự bị bỏ qua
  if (patch.length) steps.push(sql.query(
    `update guests g set prefix = coalesce(x.prefix, g.prefix), name = coalesce(x.name, g.name), plus = coalesce(x.plus, g.plus),
       display = coalesce(x.display, g.display), guest_group = coalesce(x."group", g.guest_group), note = coalesce(x.note, g.note),
       side = coalesce(x.side, g.side), sent = coalesce(x.sent, g.sent),
       sat = coalesce(x.sat, g.sat), sun = coalesce(x.sun, g.sun), created_ms = coalesce(x."createdAt", g.created_ms)
     from ${ROWS} where g.id = x.id`,
    [JSON.stringify(patch)]));
  if (del.length) steps.push(sql.query(
    `delete from guests where id in (select jsonb_array_elements_text($1::jsonb))`, [JSON.stringify(del)]));
  const [guests, rsvps, wishes] = (await sql.transaction([...steps, ...snapshot(sql)])).slice(-3);
  return json({ guests, rsvps, wishes });
}

async function importSheet(p, sql) {
  const when = (v) => { const d = new Date(v); return isNaN(d) ? new Date(0).toISOString() : d.toISOString(); };
  const rsvps = list(p.rsvps).map((r) => ({
    ts: when(r.ts), name: text(r.name, 60), attend: r.attend === "yes", people: Math.trunc(Number(r.count)) || 0,
    message: text(r.message, 300), guest_name: text(r.guestName, 80), guest_id: text(r.guestId, 40),
  }));
  const wishes = list(p.wishes).map((w, i) => ({ i, name: text(w.name, 60), message: text(w.message, 500) }));
  await sql.transaction([
    sql.query(`insert into rsvps (created_at, name, attend, people, message, guest_name, guest_id)
      select x.ts, x.name, x.attend, x.people, x.message, x.guest_name, x.guest_id
      from jsonb_to_recordset($1::jsonb) as x(ts timestamptz, name text, attend boolean, people int, message text, guest_name text, guest_id text)
      where not exists (select 1 from rsvps r where r.created_at = x.ts and r.name = x.name)`, [JSON.stringify(rsvps)]),
    // Sheet không gửi kèm thời gian của lời chúc: xếp trước các lời chúc mới, giữ nguyên thứ tự cũ
    sql.query(`insert into wishes (created_at, name, message)
      select to_timestamp(x.i), x.name, x.message from jsonb_to_recordset($1::jsonb) as x(i int, name text, message text)
      where not exists (select 1 from wishes w where w.name = x.name and w.message = x.message)`, [JSON.stringify(wishes)]),
  ]);
  return json({ ok: true });
}

const handle = withDb(async (req, sql) => {
  let p;
  try { p = await req.json(); } catch (e) {}
  if (!p || typeof p !== "object") return json({ error: "Dữ liệu không hợp lệ" }, 400);
  if (p.action === "sync") return sync(p, sql);
  if (p.action === "import") return importSheet(p, sql);
  if (p.action === "hide" && /^\d{1,18}$/.test(p.id)) {
    await sql`update wishes set hidden = ${p.hidden === true} where id = ${p.id}`;
    return json({ ok: true });
  }
  return json({ error: "action không hợp lệ" }, 400);
});

export const POST = async (req) => (loggedIn(req) ? handle(req) : json({ error: "login" }, 401));
