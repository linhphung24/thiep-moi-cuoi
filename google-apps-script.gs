/**
 * Backend cho thiệp cưới — dán toàn bộ file này vào Google Apps Script
 * (Google Sheet → Tiện ích mở rộng → Apps Script). Xem HUONG-DAN.md.
 *
 * Sheet sẽ tự tạo 3 trang tính: "Khách mời", "Xác nhận", "Lời chúc".
 */

// ⚠️ ĐỔI mật khẩu này — dùng để đăng nhập trang admin.html
const ADMIN_KEY = 'doi-mat-khau-nay';

const TZ = 'Asia/Ho_Chi_Minh';
const TABS = {
  guests: { name: 'Khách mời', head: ['ID', 'Tên khách', 'Bên', 'Link', 'Ngày tạo'] },
  rsvp:   { name: 'Xác nhận',  head: ['Thời gian', 'ID', 'Tên khách', 'Tham dự', 'Số người', 'Bên'] },
  wishes: { name: 'Lời chúc',  head: ['Thời gian', 'ID', 'Tên', 'Lời chúc'] },
};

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
  if (p.action === 'list') {
    if (p.key !== ADMIN_KEY) return out_({ ok: false, error: 'Sai mật khẩu' });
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
    if (d.key !== ADMIN_KEY) return out_({ ok: false, error: 'Sai mật khẩu' });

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
    return out_({ ok: false, error: 'Hành động không hợp lệ' });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
