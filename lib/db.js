/* =========================================================
   Kết nối Postgres (Neon, thêm từ mục Storage trên Vercel).
   Vercel tự đặt biến DATABASE_URL khi nối database vào dự án.
   Bảng được tạo tự động ở lần dùng đầu tiên.
   ========================================================= */
import { neon } from "@neondatabase/serverless";

const SCHEMA = [
  `create table if not exists guests (
    id text primary key default substr(md5(random()::text), 1, 10),
    display text not null default '',
    prefix text not null default '',
    name text not null default '',
    plus text not null default '',
    side text not null default 'trai' check (side in ('trai', 'gai')),
    guest_group text not null default '',
    note text not null default '',
    sent boolean not null default false,
    created_ms bigint not null default (extract(epoch from now()) * 1000)::bigint
  )`,
  // Sẽ đến thứ 7 / chủ nhật (thêm sau nên dùng alter để bảng đã có cũng được cập nhật)
  `alter table guests add column if not exists sat boolean not null default false,
    add column if not exists sun boolean not null default false`,
  `create table if not exists rsvps (
    id bigint generated always as identity primary key,
    created_at timestamptz not null default now(),
    name text not null default '',
    attend boolean not null,
    people integer not null default 0,
    message text not null default '',
    guest_name text not null default '',
    guest_id text not null default '',
    side text not null default 'trai'
  )`,
  `create table if not exists wishes (
    id bigint generated always as identity primary key,
    created_at timestamptz not null default now(),
    name text not null default '',
    message text not null default '',
    guest_name text not null default '',
    guest_id text not null default '',
    hidden boolean not null default false
  )`,
];

// Lúc nối database, Vercel cho đặt tiền tố nên tên biến có thể là STORAGE_DATABASE_URL, STORAGE_URL...
export function dbUrl(env = process.env) {
  const isPg = (k) => /^postgres(ql)?:\/\//.test(env[k] || "");
  return env[["DATABASE_URL", "POSTGRES_URL"].find(isPg) || Object.keys(env).sort().find((k) => /_URL$/.test(k) && isPg(k))];
}

let sql, ready;
// Trả về null nếu chưa nối database
export async function db() {
  const url = dbUrl();
  if (!url) return null;
  sql = sql || neon(url);
  ready = ready || sql.transaction(SCHEMA.map((q) => sql.query(q)));
  try { await ready; } catch (e) { ready = null; throw e; }
  return sql;
}

export const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

// Postgres không lưu được ký tự NUL
export const text = (v, max) => String(v ?? "").replace(/\0/g, "").slice(0, max);

// Bọc handler: báo rõ khi chưa có database, không lộ chi tiết lỗi ra ngoài
export const withDb = (fn) => async (req) => {
  try {
    const q = await db();
    return q ? await fn(req, q) : json({ error: "no-db" }, 503);
  } catch (e) {
    console.error(e);
    return json({ error: "Lỗi cơ sở dữ liệu" }, 500);
  }
};
