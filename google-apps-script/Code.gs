/**
 * Nhận "Xác nhận tham dự" và "Lời chúc" từ thiệp cưới, lưu vào Google Sheet.
 * Cách cài: xem README.md (mục "Nhận phản hồi bằng Google Sheet").
 */

// Đổi mã này thành chuỗi bí mật của bạn, rồi nhập đúng mã đó vào Cài đặt ở trang admin.html
const ADMIN_KEY = "doi-ma-bi-mat-nay";

const RSVP_SHEET = "XacNhan";
const WISH_SHEET = "LoiChuc";
const RSVP_HEADERS = ["Thời gian", "Tên", "Tham dự", "Số người", "Lời nhắn", "Tên trên thiệp", "Mã khách", "Bên"];
const WISH_HEADERS = ["Thời gian", "Tên", "Lời chúc", "Tên trên thiệp", "Mã khách", "Ẩn (đánh x để ẩn)"];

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

function doPost(e) {
  const p = (e && e.parameter) || {};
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
    } else {
      return json_({ ok: false, error: "type không hợp lệ" });
    }
    return json_({ ok: true });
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
