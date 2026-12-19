/* =========================================================
   Đăng nhập trang quản trị (Vercel Routing Middleware, chạy trên máy chủ).
   - Chưa đăng nhập: /admin.html chuyển sang /login.html, /js/admin.js trả 401.
   - POST /api/login: đúng mật khẩu thì cấp cookie HttpOnly có chữ ký HMAC.
   - /api/logout: xoá cookie.
   Cần đặt biến môi trường ADMIN_PASSWORD trên Vercel (Settings → Environment Variables).
   Đổi mật khẩu thì mọi phiên đăng nhập cũ đều hết hiệu lực.
   ========================================================= */
export const config = {
  matcher: ["/admin", "/admin.html", "/js/admin.js", "/api/login", "/api/logout"],
};

const COOKIE = "admin_session";
const MAX_AGE = 7 * 24 * 3600; // 7 ngày
const enc = new TextEncoder();

async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(msg)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}

// So sánh không lộ thời gian (để không đoán dần được chuỗi đúng)
function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

function readCookie(req, name) {
  const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"));
  return m ? m[1] : "";
}

async function validSession(req, secret) {
  const [exp, sig] = readCookie(req, COOKIE).split(".");
  if (!exp || !sig || !(Number(exp) > Date.now() / 1000)) return false;
  return same(sig, await hmac(secret, "session:" + exp));
}

function redirect(url, req, cookie) {
  const headers = { Location: new URL(url, req.url).toString(), "Cache-Control": "no-store" };
  if (cookie) headers["Set-Cookie"] = cookie;
  return new Response(null, { status: 303, headers });
}

export default async function middleware(req) {
  const secret = process.env.ADMIN_PASSWORD || "";
  const path = new URL(req.url).pathname;

  if (path === "/api/logout") {
    return redirect("/login.html", req, `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
  }

  if (path === "/api/login") {
    if (req.method !== "POST") return redirect("/login.html", req);
    if (!secret) return redirect("/login.html?e=config", req);
    let password = "";
    try { password = String((await req.formData()).get("password") || ""); } catch (e) {}
    // So sánh qua HMAC để hai chuỗi luôn cùng độ dài
    const ok = same(await hmac(secret, "pw:" + password), await hmac(secret, "pw:" + secret));
    if (!ok) {
      await new Promise((r) => setTimeout(r, 1000)); // làm chậm việc dò mật khẩu
      return redirect("/login.html?e=1", req);
    }
    const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
    const value = exp + "." + (await hmac(secret, "session:" + exp));
    return redirect("/admin.html", req, `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${MAX_AGE}`);
  }

  // /admin, /admin.html, /js/admin.js
  if (secret && (await validSession(req, secret))) return; // cho đi tiếp, Vercel trả file tĩnh
  if (path.endsWith(".js")) {
    return new Response("Unauthorized", { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  return redirect(secret ? "/login.html" : "/login.html?e=config", req);
}
