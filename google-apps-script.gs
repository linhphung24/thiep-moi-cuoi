/**
 * Backend cho thiệp cưới — dán toàn bộ file này vào Google Apps Script
 * (Google Sheet → Tiện ích mở rộng → Apps Script). Xem HUONG-DAN.md.
 *
 * Sheet sẽ tự tạo các trang tính: "Khách mời", "Xác nhận", "Lời chúc", "Ảnh".
 * Ảnh admin tải lên được lưu trong thư mục Google Drive "Thiệp cưới – Ảnh".
 *
 * Lần đầu dán code (hoặc khi cập nhật bản có phần Ảnh): chọn hàm "setup"
 * ở thanh trên cùng → bấm ▶ Chạy → cấp quyền Google Drive.
 */

// ⚠️ ĐỔI tài khoản + mật khẩu đăng nhập trang admin.html — chỉ sửa trong Apps Script,
// KHÔNG ghi mật khẩu thật vào file này trong code đưa lên GitHub/Vercel.
const ADMIN_USER = 'doi-ten-dang-nhap';
const ADMIN_KEY = 'doi-mat-khau-nay';
const auth_ = o => String(o.user || '') === ADMIN_USER && String(o.key || '') === ADMIN_KEY;
const DENY = 'Sai tài khoản hoặc mật khẩu';

const TZ = 'Asia/Ho_Chi_Minh';
const TABS = {
  guests: { name: 'Khách mời', head: ['ID', 'Tên khách', 'Bên', 'Link', 'Ngày tạo'] },
  rsvp:   { name: 'Xác nhận',  head: ['Thời gian', 'ID', 'Tên khách', 'Tham dự', 'Số người', 'Bên'] },
  wishes: { name: 'Lời chúc',  head: ['Thời gian', 'ID', 'Tên', 'Lời chúc'] },
  photos: { name: 'Ảnh',       head: ['Vị trí', 'URL', 'File ID', 'Cập nhật'] },
};
const FOLDER = 'Thiệp cưới – Ảnh';
// các vị trí ảnh được phép đổi (khớp với index.html)
const SLOT_RE = /^(heroPhoto|postcardPhoto|endingPhoto|groom\.photo|bride\.photo|story\.\d{1,2}\.photo|gift\.(groom|bride)\.qr|album:[a-z0-9]{4,16})$/;
const MIME_OK = ['image/jpeg', 'image/png', 'image/webp'];

// chạy tay 1 lần để cấp quyền Drive + tạo sẵn các trang tính
function setup() { Object.keys(TABS).forEach(sheet_); folder_(); }

function folder_() {
  const it = DriveApp.getFoldersByName(FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER);
}
function trash_(fileId) { if (fileId) try { DriveApp.getFileById(fileId).setTrashed(true); } catch (e) {} }
// ghi/ghi đè ảnh cho 1 vị trí; ảnh cũ trên Drive được chuyển vào thùng rác
function putPhoto_(slot, url, fileId) {
  const s = sheet_('photos'), data = s.getDataRange().getValues(), row = [slot, url, fileId || '', new Date()];
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === slot) { trash_(data[i][2]); s.getRange(i + 1, 1, 1, row.length).setValues([row]); return; }
  }
  s.appendRow(row);
}

function sheet_(k) {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName(TABS[k].name);
  if (!s) {
    s = ss.insertSheet(TABS[k].name);
    s.appendRow(TABS[k].head);
    s.setFrozenRows(1);
    s.getRange(1, 1, 1, TABS[k].head.length).setFontWeight('bold').setBackground('#1f2d4d').setFontColor('#f4e6c6');
  }
  return s;
}
function rows_(k) { const v = sheet_(k).getDataRange().getValues(); v.shift(); return v; }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function fmt_(d) { return d instanceof Date ? Utilities.formatDate(d, TZ, 'dd.MM.yyyy HH:mm') : String(d || ''); }
// chặn chèn công thức vào Sheet + giới hạn độ dài
function clean_(v, max) {
  let s = String(v == null ? '' : v).trim().slice(0, max || 200);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function doGet(e) {
  const p = e.parameter || {};
  if (p.action === 'wishes') {
    const wishes = rows_('wishes').reverse().slice(0, 300)
      .map(r => ({ date: fmt_(r[0]).slice(0, 10), name: r[2], text: r[3] }));
    return out_({ ok: true, wishes });
  }
  if (p.action === 'photos') {
    const photos = rows_('photos').filter(r => r[0] && r[1]).map(r => ({ key: String(r[0]), url: String(r[1]) }));
    return out_({ ok: true, photos });
  }
  if (p.action === 'list') {
    if (!auth_(p)) { Utilities.sleep(800); return out_({ ok: false, error: DENY }); }
    return out_({
      ok: true,
      guests: rows_('guests').map(r => ({ id: r[0], name: r[1], side: r[2], link: r[3], created: fmt_(r[4]) })),
      rsvp:   rows_('rsvp').map(r => ({ time: fmt_(r[0]), id: r[1], name: r[2], attend: r[3], count: r[4], side: r[5] })),
      wishes: rows_('wishes').map(r => ({ time: fmt_(r[0]), id: r[1], name: r[2], text: r[3] })),
    });
  }
  return out_({ ok: true, msg: 'Wedding API đang chạy' });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents || '{}');
    const now = new Date();

    if (d.action === 'rsvp') {
      const s = sheet_('rsvp');
      const id = clean_(d.id, 20), name = clean_(d.name, 80);
      if (!name) return out_({ ok: false, error: 'Thiếu tên' });
      const row = [now, id, name, d.attend === 'yes' ? 'Có' : 'Không', d.attend === 'yes' ? Math.min(20, Math.max(1, +d.count || 1)) : 0, clean_(d.side, 20)];
      // mỗi khách 1 dòng: nếu đã trả lời trước đó thì cập nhật
      const data = s.getDataRange().getValues();
      for (let i = data.length - 1; i >= 1; i--) {
        if ((id && data[i][1] === id) || (!id && !data[i][1] && data[i][2] === name)) {
          s.getRange(i + 1, 1, 1, row.length).setValues([row]);
          return out_({ ok: true, updated: true });
        }
      }
      s.appendRow(row);
      return out_({ ok: true });
    }

    if (d.action === 'wish') {
      const name = clean_(d.name, 60), text = clean_(d.text, 500);
      if (!name || !text) return out_({ ok: false, error: 'Thiếu nội dung' });
      sheet_('wishes').appendRow([now, clean_(d.id, 20), name, text]);
      return out_({ ok: true });
    }

    // ---- các thao tác cần mật khẩu ----
    if (!auth_(d)) return out_({ ok: false, error: DENY });

    if (d.action === 'addGuests') {
      const s = sheet_('guests');
      (d.guests || []).forEach(g => s.appendRow([clean_(g.id, 20), clean_(g.name, 80), clean_(g.side, 20), clean_(g.link, 500), now]));
      return out_({ ok: true });
    }
    if (d.action === 'deleteGuest') {
      const s = sheet_('guests'), data = s.getDataRange().getValues();
      for (let i = data.length - 1; i >= 1; i--) if (data[i][0] === d.id) s.deleteRow(i + 1);
      return out_({ ok: true });
    }

    // ---- ảnh ----
    if (/^(uploadPhoto|setPhoto|deletePhoto)$/.test(d.action) && !SLOT_RE.test(String(d.slot))) {
      return out_({ ok: false, error: 'Vị trí ảnh không hợp lệ' });
    }
    if (d.action === 'uploadPhoto') {
      if (MIME_OK.indexOf(d.mime) < 0) return out_({ ok: false, error: 'Chỉ nhận ảnh JPG/PNG/WEBP' });
      const bytes = Utilities.base64Decode(String(d.data || ''));
      if (!bytes.length || bytes.length > 10 * 1024 * 1024) return out_({ ok: false, error: 'Ảnh rỗng hoặc lớn hơn 10MB' });
      const ext = d.mime.split('/')[1].replace('jpeg', 'jpg');
      const file = folder_().createFile(Utilities.newBlob(bytes, d.mime, d.slot.replace(/[:.]/g, '-') + '-' + now.getTime() + '.' + ext));
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      const url = 'https://lh3.googleusercontent.com/d/' + file.getId() + '=w2000';
      putPhoto_(d.slot, url, file.getId());
      return out_({ ok: true, url });
    }
    if (d.action === 'setPhoto') {
      const url = String(d.url || '').trim();
      if (!/^https:\/\/[^\s"'<>]+$/.test(url) || url.length > 1000) return out_({ ok: false, error: 'Link ảnh phải bắt đầu bằng https://' });
      putPhoto_(d.slot, url, '');
      return out_({ ok: true, url });
    }
    if (d.action === 'deletePhoto') {
      const s = sheet_('photos'), data = s.getDataRange().getValues();
      for (let i = data.length - 1; i >= 1; i--) if (data[i][0] === d.slot) { trash_(data[i][2]); s.deleteRow(i + 1); }
      return out_({ ok: true });
    }
    if (d.action === 'orderAlbum') {
      const s = sheet_('photos'), data = s.getDataRange().getValues(), head = data.shift();
      const keys = (d.keys || []).map(String), pos = r => { const i = keys.indexOf(String(r[0])); return i < 0 ? 1e9 : i; };
      const isAlb = r => String(r[0]).indexOf('album:') === 0;
      const all = data.filter(r => !isAlb(r)).concat(data.filter(isAlb).sort((a, b) => pos(a) - pos(b)));
      if (all.length) s.getRange(2, 1, all.length, head.length).setValues(all);
      return out_({ ok: true });
    }
    return out_({ ok: false, error: 'Hành động không hợp lệ' });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
