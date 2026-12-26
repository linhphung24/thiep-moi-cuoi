/**
 * Nhận "Xác nhận tham dự" và "Lời chúc" từ thiệp cưới, lưu vào Google Sheet.
 * Lưu ảnh cưới do admin tải lên vào Google Drive (thư mục "Thiệp cưới – Ảnh").
 * Lưu nội dung thiệp sửa từ admin (tên, gia đình, ngày giờ, địa điểm...) trong Script Properties.
 * Lưu danh sách khách mời (trang tính "KhachMoi") để mọi máy vào admin đều thấy cùng một danh sách.
 * Cách cài: xem README.md (mục "Nhận phản hồi bằng Google Sheet").
 *
 * Lần đầu dán bản có phần Ảnh: chọn hàm "setup" ở thanh trên cùng → bấm ▶ Chạy
 * → cấp quyền Google Drive, rồi triển khai Phiên bản mới.
 */

// Đổi mã này thành chuỗi bí mật của bạn, rồi nhập đúng mã đó vào Cài đặt ở trang admin.html
const ADMIN_KEY = "doi-ma-bi-mat-nay";

const RSVP_SHEET = "XacNhan";
const WISH_SHEET = "LoiChuc";
const RSVP_HEADERS = ["Thời gian", "Tên", "Tham dự", "Số người", "Lời nhắn", "Tên trên thiệp", "Mã khách", "Bên"];
const WISH_HEADERS = ["Thời gian", "Tên", "Lời chúc", "Tên trên thiệp", "Mã khách", "Ẩn (đánh x để ẩn)"];
const PHOTO_SHEET = "Anh";
const PHOTO_HEADERS = ["Vị trí", "URL", "File ID", "Cập nhật"];
const PHOTO_FOLDER = "Thiệp cưới – Ảnh";
// Danh sách khách: cột cuối (JSON) là dữ liệu thật, các cột trước chỉ để xem. Sửa khách ở trang admin; xoá cả dòng = xoá khách.
const GUEST_SHEET = "KhachMoi";
const GUEST_HEADERS = ["Tên hiển thị", "Bên", "Nhóm", "Ghi chú", "Đã gửi", "Dữ liệu (đừng sửa)"];
const GUEST_TEXT = ["prefix", "name", "plus", "display", "group", "note"];
const GUEST_MAX = 5000;
// album:xxxx = ảnh album (theo thứ tự dòng, ảnh đầu là ảnh Save the date); qr-trai / qr-gai = mã QR mừng cưới
const SLOT_RE = /^(album:[a-z0-9]{4,20}|qr-trai|qr-gai)$/;
const MIME_OK = ["image/jpeg", "image/png", "image/webp"];

// Chạy tay 1 lần để cấp quyền Google Drive và tạo sẵn các trang tính
function setup() {
  getSheet_(RSVP_SHEET, RSVP_HEADERS);
  getSheet_(WISH_SHEET, WISH_HEADERS);
  getSheet_(PHOTO_SHEET, PHOTO_HEADERS);
  getSheet_(GUEST_SHEET, GUEST_HEADERS);
  folder_();
}

function getSheet_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, headers.length).setFontWeight("bold");
  }
  return sh;
}

// Chặn chèn công thức vào bảng tính
function clean_(v, max) {
  let s = String(v == null ? "" : v).slice(0, max || 500);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function folder_() {
  const it = DriveApp.getFoldersByName(PHOTO_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(PHOTO_FOLDER);
}
function trash_(fileId) {
  if (fileId) try { DriveApp.getFileById(fileId).setTrashed(true); } catch (err) {}
}
// Ghi (hoặc ghi đè) ảnh cho một vị trí; ảnh cũ trên Drive được chuyển vào thùng rác
function putPhoto_(slot, url, fileId) {
  const sh = getSheet_(PHOTO_SHEET, PHOTO_HEADERS), data = sh.getDataRange().getValues();
  const row = [slot, url, fileId || "", new Date()];
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === slot) {
      trash_(data[i][2]);
      sh.getRange(i + 1, 1, 1, row.length).setValues([row]);
      return;
    }
  }
  sh.appendRow(row);
}

function readConfig_() {
  const raw = PropertiesService.getScriptProperties().getProperty("config");
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (err) { return null; }
}
function readPhotos_() {
  return rows_(PHOTO_SHEET, PHOTO_HEADERS)
    .filter((r) => r[0] && r[1])
    .map((r) => ({ slot: String(r[0]), url: String(r[1]) }));
}

function readGuests_() {
  const guests = [];
  rows_(GUEST_SHEET, GUEST_HEADERS).forEach((r, i) => {
    if (r.every((v) => v === "")) return;
    try { guests.push(guest_(JSON.parse(r[5]))); } catch (err) {
      // Báo lỗi thay vì bỏ qua, để khách ở dòng hỏng không bị xoá khỏi mọi máy
      throw new Error("Dòng " + (i + 2) + " trong trang " + GUEST_SHEET + " bị hỏng cột Dữ liệu");
    }
  });
  return guests;
}
function guest_(g) {
  const id = String((g && g.id) || "");
  if (!/^[\w-]{1,40}$/.test(id)) throw new Error("Mã khách không hợp lệ");
  const out = { id: id };
  GUEST_TEXT.forEach((k) => (out[k] = String(g[k] == null ? "" : g[k]).slice(0, 1000)));
  out.side = g.side === "gai" ? "gai" : "trai";
  out.sent = g.sent === true;
  out.createdAt = Number(g.createdAt) || 0;
  return out;
}
function writeGuests_(guests) {
  const sh = getSheet_(GUEST_SHEET, GUEST_HEADERS), old = sh.getLastRow() - 1;
  if (guests.length) {
    const rows = guests.map((g) => [
      clean_(g.display), g.side === "gai" ? "Nhà gái" : "Nhà trai", clean_(g.group), clean_(g.note), g.sent ? "x" : "", JSON.stringify(g),
    ]);
    // "@" = văn bản thuần, để số điện thoại trong ghi chú không mất số 0 đầu
    sh.getRange(2, 1, rows.length, GUEST_HEADERS.length).setNumberFormat("@").setValues(rows);
  }
  if (old > guests.length) sh.getRange(guests.length + 2, 1, old - guests.length, GUEST_HEADERS.length).clearContent();
}
// Nhận phần thay đổi từ một máy (thêm / sửa từng ô / xoá), gộp vào danh sách chung rồi trả về danh sách mới nhất
function syncGuests_(p) {
  const list = (v) => (Array.isArray(v) ? v : []);
  const add = list(p.add), patch = list(p.patch), del = list(p.del).map(String);
  let guests = readGuests_();
  if (add.length || patch.length || del.length) {
    const at = {};
    guests.forEach((g, i) => (at[g.id] = i));
    add.map(guest_).forEach((g) => {
      if (at[g.id] === undefined) at[g.id] = guests.length;
      guests[at[g.id]] = g;
    });
    // Khách đã bị máy khác xoá thì bỏ qua phần sửa
    patch.forEach((d) => {
      const i = at[d && d.id];
      if (i !== undefined) guests[i] = guest_(Object.assign({}, guests[i], d));
    });
    guests = guests.filter((g) => del.indexOf(g.id) < 0);
    if (guests.length > GUEST_MAX) throw new Error("Danh sách quá " + GUEST_MAX + " khách");
    writeGuests_(guests);
  }
  return json_({ ok: true, guests: guests });
}

function adminAction_(p) {
  if (ADMIN_KEY === "doi-ma-bi-mat-nay") return json_({ ok: false, error: "Hãy đổi ADMIN_KEY trong Apps Script trước" });
  if (p.key !== ADMIN_KEY) return json_({ ok: false, error: "Sai mã quản trị" });
  if (p.type === "syncGuests") return syncGuests_(p);
  if (p.type === "saveConfig") {
    if (!p.config || typeof p.config !== "object" || Array.isArray(p.config)) return json_({ ok: false, error: "Nội dung không hợp lệ" });
    const raw = JSON.stringify(p.config);
    if (raw.length > 9000) return json_({ ok: false, error: "Nội dung quá dài" });
    PropertiesService.getScriptProperties().setProperty("config", raw);
    return json_({ ok: true });
  }
  if (p.type === "resetConfig") {
    PropertiesService.getScriptProperties().deleteProperty("config");
    return json_({ ok: true });
  }
  const sh = getSheet_(PHOTO_SHEET, PHOTO_HEADERS);
  if (p.type === "orderPhotos") {
    const data = sh.getDataRange().getValues(), head = data.shift();
    const keys = (p.slots || []).map(String);
    const pos = (r) => { const i = keys.indexOf(String(r[0])); return i < 0 ? 1e9 : i; };
    const isAlbum = (r) => String(r[0]).indexOf("album:") === 0;
    const all = data.filter((r) => !isAlbum(r)).concat(data.filter(isAlbum).sort((a, b) => pos(a) - pos(b)));
    if (all.length) sh.getRange(2, 1, all.length, head.length).setValues(all);
    return json_({ ok: true });
  }
  const slot = String(p.slot || "");
  if (!SLOT_RE.test(slot)) return json_({ ok: false, error: "Vị trí ảnh không hợp lệ" });
  if (p.type === "uploadPhoto") {
    if (MIME_OK.indexOf(p.mime) < 0) return json_({ ok: false, error: "Chỉ nhận ảnh JPG/PNG/WEBP" });
    const bytes = Utilities.base64Decode(String(p.data || ""));
    if (!bytes.length || bytes.length > 10 * 1024 * 1024) return json_({ ok: false, error: "Ảnh rỗng hoặc lớn hơn 10MB" });
    const ext = p.mime.split("/")[1].replace("jpeg", "jpg");
    const file = folder_().createFile(Utilities.newBlob(bytes, p.mime, slot.replace(":", "-") + "-" + Date.now() + "." + ext));
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    const url = "https://lh3.googleusercontent.com/d/" + file.getId() + "=w2000";
    putPhoto_(slot, url, file.getId());
    return json_({ ok: true, url: url });
  }
  if (p.type === "deletePhoto") {
    const data = sh.getDataRange().getValues();
    for (let i = data.length - 1; i >= 1; i--) if (data[i][0] === slot) { trash_(data[i][2]); sh.deleteRow(i + 1); }
    return json_({ ok: true });
  }
  return json_({ ok: false, error: "type không hợp lệ" });
}

function doPost(e) {
  let p = (e && e.parameter) || {};
  // Trang admin gửi ảnh dạng JSON (text/plain) vì dữ liệu ảnh khá lớn
  if (!p.type && e && e.postData && e.postData.contents) {
    try { p = JSON.parse(e.postData.contents); } catch (err) { p = {}; }
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (p.type === "wish") {
      getSheet_(WISH_SHEET, WISH_HEADERS).appendRow([
        new Date(), clean_(p.name, 60), clean_(p.message, 500), clean_(p.guestName, 80), clean_(p.guestId, 20), "",
      ]);
    } else if (p.type === "rsvp") {
      getSheet_(RSVP_SHEET, RSVP_HEADERS).appendRow([
        new Date(), clean_(p.name, 60), p.attend === "yes" ? "Tham dự" : "Vắng", Number(p.count) || 0,
        clean_(p.message, 300), clean_(p.guestName, 80), clean_(p.guestId, 20), p.side === "gai" ? "Nhà gái" : "Nhà trai",
      ]);
    } else if (/^(uploadPhoto|deletePhoto|orderPhotos|saveConfig|resetConfig|syncGuests)$/.test(p.type)) {
      return adminAction_(p);
    } else {
      return json_({ ok: false, error: "type không hợp lệ" });
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function rows_(name, headers) {
  const sh = getSheet_(name, headers);
  const n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, headers.length).getValues() : [];
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === "photos") return json_({ photos: readPhotos_() });
  if (p.action === "site") return json_({ config: readConfig_(), photos: readPhotos_() });

  const wishes = rows_(WISH_SHEET, WISH_HEADERS)
    .filter((r) => !String(r[5]).trim())
    .map((r) => ({ name: String(r[1]), message: String(r[2]) }));

  if (p.action === "wishes") return json_({ wishes: wishes.slice(-100) });

  if (p.action === "all") {
    if (p.key !== ADMIN_KEY) return json_({ error: "Sai mã quản trị" });
    const rsvps = rows_(RSVP_SHEET, RSVP_HEADERS).map((r) => ({
      ts: r[0] instanceof Date ? r[0].toISOString() : String(r[0]),
      name: String(r[1]),
      attend: r[2] === "Tham dự" ? "yes" : "no",
      count: Number(r[3]) || 0,
      message: String(r[4]),
      guestName: String(r[5]),
      guestId: String(r[6]),
    }));
    return json_({ rsvps, wishes });
  }
  return json_({ ok: true });
}
