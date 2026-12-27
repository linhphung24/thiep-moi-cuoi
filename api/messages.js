/* Phần công khai cho khách: gửi xác nhận tham dự / lời chúc, và đọc lời chúc hiện trên thiệp. */
import { json, text, withDb } from "../lib/db.js";

export const GET = withDb(async (req, sql) => {
  const [wishes, [{ total }]] = await sql.transaction([
    sql`select name, message from (
          select id, created_at, name, message from wishes where not hidden order by created_at desc, id desc limit 100
        ) w order by created_at, id`,
    sql`select count(*)::int as total from wishes`,
  ]);
  return json({ wishes, total });
});

export const POST = withDb(async (req, sql) => {
  let p;
  try { p = await req.json(); } catch (e) {}
  if (!p || typeof p !== "object") return json({ error: "Dữ liệu không hợp lệ" }, 400);
  const name = text(p.name, 60).trim(), guestName = text(p.guestName, 80), guestId = text(p.guestId, 40);
  if (!name) return json({ error: "Thiếu tên" }, 400);

  if (p.type === "rsvp") {
    const yes = p.attend === "yes";
    const people = yes ? Math.min(50, Math.max(1, Math.trunc(Number(p.count)) || 1)) : 0;
    await sql`insert into rsvps (name, attend, people, message, guest_name, guest_id, side)
      values (${name}, ${yes}, ${people}, ${text(p.message, 300)}, ${guestName}, ${guestId}, ${p.side === "gai" ? "gai" : "trai"})`;
    return json({ ok: true });
  }
  if (p.type === "wish") {
    const message = text(p.message, 500).trim();
    if (!message) return json({ error: "Thiếu lời chúc" }, 400);
    await sql`insert into wishes (name, message, guest_name, guest_id) values (${name}, ${message}, ${guestName}, ${guestId})`;
    return json({ ok: true });
  }
  return json({ error: "type không hợp lệ" }, 400);
});
