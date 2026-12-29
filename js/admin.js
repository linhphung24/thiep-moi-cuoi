(function () {
  const W = window.WEDDING;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const KEY = "wedding_guests_v1", SKEY = "wedding_settings_v1", RKEY = "wedding_responses_v1", BKEY = "wedding_guests_base_v1";
  const API = "/api/admin"; // cơ sở dữ liệu trên Vercel, dùng cookie đăng nhập
  const OLD_MSG = `Thân gửi {ten},\nChúng tôi là ${W.groom.name} & ${W.bride.name}. Chúng tôi sắp về chung một nhà và rất mong {ten} đến chung vui cùng gia đình.\nThiệp mời của {ten} ở đây nhé: {link}`;
  const DEFAULT_MSG =
    "Chào {ten},\n" +
    "Sắp tới ngày {ngay}, {xung} tổ chức lễ thành hôn. {Xung} trân trọng kính mời {goi} đến dự bữa tiệc chung vui cùng gia đình {xung} tại {diadiem} vào lúc {gio}.\n" +
    "Sự có mặt của {goi} là niềm vinh hạnh lớn đối với vợ chồng {xung}. {Xung} gửi trước thiệp online: {link}. Rất mong được gặp {goi} hôm đó ạ!";
  let guests = JSON.parse(localStorage.getItem(KEY) || "[]");
  let settings = Object.assign(
    {
      base: "",
      key: "",
      msg: DEFAULT_MSG,
    },
    JSON.parse(localStorage.getItem(SKEY) || "{}")
  );
  if (settings.msg === OLD_MSG) settings.msg = DEFAULT_MSG;
  let resp = JSON.parse(localStorage.getItem(RKEY) || '{"rsvps":[],"wishes":[]}');

  $("#hdrNames").innerHTML = `${esc(W.groom.name)} <span>&amp;</span> ${esc(W.bride.name)}`;

  // Các ô của một khách được đồng bộ giữa các máy
  const TEXT_FIELDS = ["prefix", "name", "plus", "display", "group", "note"];
  const FIELDS = [...TEXT_FIELDS, "side", "sent", "sat", "sun", "createdAt"]; // sat / sun = sẽ đến thứ 7 / chủ nhật
  function pick(g) {
    const o = { id: String(g.id) };
    TEXT_FIELDS.forEach((k) => (o[k] = String(g[k] ?? "")));
    o.side = g.side === "gai" ? "gai" : "trai";
    o.sent = !!g.sent;
    o.sat = !!g.sat;
    o.sun = !!g.sun;
    o.createdAt = Number(g.createdAt) || 0;
    return o;
  }

  // base = danh sách ở lần đồng bộ gần nhất; so với guests để biết máy này đã đổi gì. null = chưa đồng bộ lần nào.
  let base = (() => {
    const b = JSON.parse(localStorage.getItem(BKEY) || "null");
    // pick: bản lưu từ trước khi có thêm ô mới phải được điền đủ ô, nếu không sẽ bị hiểu nhầm là máy này vừa sửa ô đó
    return b && b.endpoint === API && b.guests ? b.guests.map(pick) : null;
  })();
  // Luôn ghi cả hai cùng lúc: nếu lệch nhau, khách của tab khác sẽ bị hiểu nhầm là đã xoá
  const persist = () => {
    localStorage.setItem(KEY, JSON.stringify(guests));
    localStorage.setItem(BKEY, JSON.stringify(base && { endpoint: API, guests: base }));
  };
  const save = () => { persist(); scheduleSync(); };
  const newId = () => Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 5);

  function baseUrl() {
    if (settings.base.trim()) return settings.base.trim();
    const u = new URL(location.href);
    u.search = ""; u.hash = "";
    u.pathname = u.pathname.replace(/admin\.html$/, "index.html").replace(/\/$/, "/index.html");
    return u.toString();
  }
  const linkOf = (g) => GuestLink.build(baseUrl(), g);
  // Cách xưng hô theo danh xưng của khách
  const SELF_EM = ["Anh", "Chị", "Anh chị", "Thầy"];
  const SELF_CHAU = ["Cô", "Chú", "Bác", "Dì", "Ông", "Bà", "Cô chú"];
  function messageOf(g) {
    const pre = g.prefix || "";
    const ten = pre && g.display.startsWith(pre) ? pre.toLowerCase() + g.display.slice(pre.length) : g.display;
    const goi = pre && pre !== "Em" ? pre.toLowerCase() : "bạn";
    const xung = SELF_EM.includes(pre) ? "em" : SELF_CHAU.includes(pre) ? "cháu" : pre === "Gia đình" ? "chúng mình" : "mình";
    const party = (W.events[g.side] || W.events.trai).party || {};
    const [d, t] = String(party.datetime || "").split("T");
    const ngay = d ? d.split("-").reverse().join("/") : "";
    const gio = t ? t.replace(":", "h") : "";
    const diadiem = [party.venue, party.address].filter(Boolean).join(", ");
    const map = { ten, goi, xung, Xung: xung.charAt(0).toUpperCase() + xung.slice(1), ngay, gio, diadiem, link: linkOf(g) };
    return settings.msg.replace(/\{(ten|goi|xung|Xung|ngay|gio|diadiem|link)\}/g, (_, k) => map[k]);
  }

  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove("show"), 2600);
  }
  async function copy(text, msg = "Đã sao chép") {
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
    }
    toast(msg);
  }

  /* ---------- Phản hồi ---------- */
  function responseOf(g) {
    const list = resp.rsvps.filter((r) => (r.guestId && r.guestId === g.id) || (!r.guestId && r.name && r.name.trim().toLowerCase() === g.display.trim().toLowerCase()));
    return list.length ? list[list.length - 1] : null;
  }

  /* ---------- Form ---------- */
  const form = $("#guestForm");
  let displayTouched = false;
  function composeDisplay() {
    const parts = [form.prefix.value, form.gname.value.trim(), form.plus.value].filter(Boolean);
    return parts.join(" ").replace(/\s+/g, " ");
  }
  ["prefix", "gname", "plus"].forEach((n) =>
    form[n].addEventListener("input", () => { if (!displayTouched) form.display.value = composeDisplay(); })
  );
  form.display.addEventListener("input", () => (displayTouched = form.display.value.trim() !== ""));

  function resetForm() {
    const side = form.side.value, group = form.group.value;
    form.reset();
    form.gid.value = "";
    form.side.value = side;
    form.group.value = group;
    displayTouched = false;
    $("#formTitle").textContent = "Thêm khách mời";
    $("#btnSave").textContent = "Thêm & tạo link";
    $("#btnCancel").hidden = true;
  }
  $("#btnCancel").onclick = resetForm;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = {
      prefix: form.prefix.value,
      name: form.gname.value.trim(),
      plus: form.plus.value,
      display: (form.display.value.trim() || composeDisplay()).trim(),
      side: form.side.value,
      group: form.group.value.trim(),
      note: form.note.value.trim(),
    };
    if (!data.display) return;
    // Khách đang sửa có thể vừa bị xoá ở máy khác, khi đó thêm lại như khách mới
    const editing = form.gid.value && guests.find((x) => x.id === form.gid.value);
    if (editing) {
      Object.assign(editing, data);
      toast("Đã cập nhật. Link của khách đã đổi theo tên mới.");
      save(); render(); resetForm();
    } else {
      const g = { id: newId(), ...data, sent: false, createdAt: Date.now() };
      guests.unshift(g);
      save(); render(); resetForm();
      openShare(g);
    }
  });

  function editGuest(g) {
    form.gid.value = g.id;
    form.prefix.value = g.prefix || "";
    form.gname.value = g.name || g.display;
    form.plus.value = g.plus || "";
    form.display.value = g.display;
    form.side.value = g.side;
    form.group.value = g.group || "";
    form.note.value = g.note || "";
    displayTouched = true;
    $("#formTitle").textContent = "Sửa khách mời";
    $("#btnSave").textContent = "Lưu thay đổi";
    $("#btnCancel").hidden = false;
    form.scrollIntoView({ behavior: "smooth", block: "start" });
    form.gname.focus();
  }

  $("#btnBulk").onclick = () => {
    const lines = $("#bulkText").value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    if (!lines.length) return;
    const now = Date.now();
    lines.reverse().forEach((line, i) =>
      guests.unshift({ id: newId() + i, prefix: "", name: line, plus: "", display: line, side: form.side.value, group: form.group.value.trim(), note: "", sent: false, createdAt: now + i })
    );
    save(); render();
    $("#bulkText").value = "";
    toast(`Đã thêm ${lines.length} khách mời`);
  };

  /* ---------- Danh sách ---------- */
  function filtered() {
    const q = $("#q").value.trim().toLowerCase();
    const fs = $("#fSide").value, fg = $("#fGroup").value, st = $("#fStatus").value;
    return guests.filter((g) => {
      if (fs && g.side !== fs) return false;
      if (fg && (g.group || "") !== fg) return false;
      if (q && ![g.display, g.group, g.note].join(" ").toLowerCase().includes(q)) return false;
      const r = responseOf(g);
      if (st === "sent" && !g.sent) return false;
      if (st === "unsent" && g.sent) return false;
      if (st === "yes" && !(r && r.attend === "yes")) return false;
      if (st === "no" && !(r && r.attend === "no")) return false;
      if (st === "none" && r) return false;
      if ((st === "sat" || st === "sun") && !g[st]) return false;
      return true;
    });
  }

  function render() {
    const groups = [...new Set(guests.map((g) => g.group).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi"));
    const fg = $("#fGroup").value;
    $("#fGroup").innerHTML = `<option value="">Mọi nhóm</option>` + groups.map((g) => `<option ${g === fg ? "selected" : ""}>${esc(g)}</option>`).join("");
    $("#groupList").innerHTML = groups.map((g) => `<option value="${esc(g)}">`).join("");

    const list = filtered();
    $("#tbody").innerHTML = list
      .map((g, i) => {
        const r = responseOf(g);
        const badge = r
          ? r.attend === "yes"
            ? `<span class="badge yes" title="${esc(r.message || "")}">Tham dự · ${esc(r.count || 1)} người</span>`
            : `<span class="badge no" title="${esc(r.message || "")}">Vắng</span>`
          : `<span class="badge">—</span>`;
        return `<tr data-id="${esc(g.id)}">
          <td class="num">${i + 1}</td>
          <td><b>${esc(g.display)}</b>${g.note ? `<small>${esc(g.note)}</small>` : ""}${r && r.message ? `<small class="msg">“${esc(r.message)}”</small>` : ""}</td>
          <td><span class="side ${g.side}">${g.side === "gai" ? "Nhà gái" : "Nhà trai"}</span></td>
          <td>${esc(g.group || "")}</td>
          <td><input type="checkbox" data-act="sent" ${g.sent ? "checked" : ""} aria-label="Đã gửi" /></td>
          <td class="days">
            <label title="Sẽ đến thứ 7"><input type="checkbox" data-act="sat" ${g.sat ? "checked" : ""} /> T7</label>
            <label title="Sẽ đến chủ nhật"><input type="checkbox" data-act="sun" ${g.sun ? "checked" : ""} /> CN</label>
          </td>
          <td>${badge}</td>
          <td class="acts">
            <button class="btn sm" data-act="share">Gửi</button>
            <button class="icon" data-act="copy" title="Sao chép link">🔗</button>
            <button class="icon" data-act="edit" title="Sửa">✎</button>
            <button class="icon" data-act="del" title="Xoá">✕</button>
          </td>
        </tr>`;
      })
      .join("");
    $("#empty").hidden = guests.length > 0;
    renderStats();
    renderWishes();
  }

  function renderStats() {
    const count = (fn) => guests.filter(fn).length;
    const rs = guests.map(responseOf);
    const yes = rs.filter((r) => r && r.attend === "yes");
    const people = yes.reduce((s, r) => s + (+r.count || 1), 0);
    const cards = [
      ["Khách mời", guests.length, `Trai ${count((g) => g.side === "trai")} · Gái ${count((g) => g.side === "gai")}`],
      ["Đã gửi thiệp", count((g) => g.sent), `${guests.length - count((g) => g.sent)} chưa gửi`],
      ["Sẽ tham dự", yes.length, `Khoảng ${people} người`],
      ["Xin vắng", rs.filter((r) => r && r.attend === "no").length, `${rs.filter((r) => !r).length} chưa phản hồi`],
    ];
    $("#stats").innerHTML = cards.map(([l, v, s]) => `<div class="stat"><span>${l}</span><b>${v}</b><small>${s}</small></div>`).join("");
  }

  function renderWishes() {
    const unmatched = resp.rsvps.filter((r) => !guests.some((g) => responseOf(g) === r));
    const has = resp.wishes.length || unmatched.length;
    $("#wishesPanel").hidden = !has;
    if (!has) return;
    $("#wishList").innerHTML =
      resp.wishes.slice().reverse().map((w) => `<div class="wish${w.hidden ? " off" : ""}"><p>${esc(w.message)}</p><span>— ${esc(w.name)}</span>${w.id ? `<button class="btn ghost sm" data-hide="${esc(w.id)}">${w.hidden ? "Hiện lại" : "Ẩn"}</button>` : ""}</div>`).join("") +
      (unmatched.length
        ? `<h3>Phản hồi từ người không có trong danh sách</h3>` +
          unmatched.map((r) => `<div class="wish"><p>${r.attend === "yes" ? `Tham dự · ${esc(r.count)} người` : "Xin vắng"}${r.message ? ` — “${esc(r.message)}”` : ""}</p><span>— ${esc(r.name)}</span></div>`).join("")
        : "");
  }

  ["q", "fSide", "fGroup", "fStatus"].forEach((id) => $("#" + id).addEventListener("input", render));

  $("#tbody").addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const g = guests.find((x) => x.id === b.closest("tr").dataset.id);
    const act = b.dataset.act;
    if (act === "sent") { g.sent = b.checked; save(); renderStats(); }
    if (act === "sat" || act === "sun") { g[act] = b.checked; save(); }
    if (act === "share") openShare(g);
    if (act === "copy") copy(linkOf(g), "Đã sao chép link thiệp");
    if (act === "edit") editGuest(g);
    if (act === "del" && confirm(`Xoá "${g.display}" khỏi danh sách?`)) {
      guests = guests.filter((x) => x !== g);
      save(); render();
    }
  });

  /* ---------- Gửi thiệp ---------- */
  let sharing = null;
  function openShare(g) {
    sharing = g;
    $("#shareTitle").textContent = `Gửi thiệp cho ${g.display}`;
    $("#shareLink").value = linkOf(g);
    $("#shareMsg").value = messageOf(g);
    $("#shareOpen").href = linkOf(g);
    $("#shareSent").checked = !!g.sent;
    $("#btnNativeShare").hidden = !navigator.share;
    $("#dlgShare").showModal();
  }
  $("#dlgShare").addEventListener("click", (e) => {
    const c = e.target.closest("[data-copy]");
    if (!c) return;
    copy($("#" + c.dataset.copy).value);
    if (sharing && !sharing.sent) { sharing.sent = true; $("#shareSent").checked = true; save(); render(); }
  });
  $("#shareSent").onchange = (e) => { if (sharing) { sharing.sent = e.target.checked; save(); render(); } };
  $("#btnNativeShare").onclick = () => {
    navigator.share({ title: `Thiệp cưới ${W.groom.name} & ${W.bride.name}`, text: $("#shareMsg").value }).then(() => {
      if (sharing) { sharing.sent = true; $("#shareSent").checked = true; save(); render(); }
    }).catch(() => {});
  };

  /* ---------- Cài đặt ---------- */
  $("#btnSettings").onclick = () => {
    $("#setBase").value = settings.base;
    $("#setMsg").value = settings.msg;
    $("#setKey").value = settings.key;
    $("#dlgSettings").showModal();
  };
  $("#dlgSettings").addEventListener("close", () => {
    if ($("#dlgSettings").returnValue !== "save") return;
    settings.base = $("#setBase").value.trim();
    settings.msg = $("#setMsg").value || settings.msg;
    settings.key = $("#setKey").value.trim();
    localStorage.setItem(SKEY, JSON.stringify(settings));
    toast("Đã lưu cài đặt");
    renderContent();
    renderPhotos();
  });

  /* ---------- Đồng bộ danh sách khách giữa các máy ---------- */
  // Những gì đã đổi từ danh sách `from` sang `to`. Chỉ gửi ô đã đổi, để hai máy sửa hai ô khác nhau không đè nhau.
  function diffGuests(from, to) {
    const old = new Map(from.map((g) => [g.id, g]));
    const add = [], patch = [];
    to.forEach((g) => {
      const o = old.get(g.id);
      if (!o) return add.push(g);
      old.delete(g.id);
      const changed = FIELDS.filter((k) => g[k] !== o[k]);
      if (changed.length) patch.push(Object.fromEntries([["id", g.id], ...changed.map((k) => [k, g[k]])]));
    });
    return { add, patch, del: [...old.keys()] };
  }
  function applyDiff(list, d) {
    const m = new Map(list.map((g) => [g.id, g]));
    d.add.forEach((g) => m.set(g.id, g));
    d.patch.forEach((x) => m.has(x.id) && m.set(x.id, { ...m.get(x.id), ...x }));
    d.del.forEach((id) => m.delete(id));
    return [...m.values()].sort((a, b) => b.createdAt - a.createdAt);
  }
  const hasDiff = (d) => d.add.length + d.patch.length + d.del.length > 0;
  const syncState = (msg, err) => { const el = $("#syncState"); el.textContent = msg; el.classList.toggle("err", !!err); };

  async function api(data) {
    const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    const d = await r.json().catch(() => ({ error: "no-api" })); // chạy thử ở máy bằng web server tĩnh thì không có API
    if (!r.ok || d.error) throw new Error(d.error || "Lỗi máy chủ");
    return d;
  }
  let dbState = ""; // "on" = đã kết nối, "off" = chưa có database, "" = chưa biết / đang lỗi mạng
  let syncing = false, syncAgain = false, syncTimer = 0;
  function scheduleSync() {
    if (dbState === "off") return;
    syncState("Có thay đổi, đang chờ đồng bộ...");
    clearTimeout(syncTimer);
    syncTimer = setTimeout(syncGuests, 1200);
  }
  async function syncGuests() {
    if (syncing) { syncAgain = true; return; }
    clearTimeout(syncTimer);
    syncing = true; syncAgain = false;
    syncState("Đang đồng bộ danh sách...");
    try {
      // Lần đầu trên máy này: chỉ tải về, khách nào chưa có trong cơ sở dữ liệu sẽ được đưa lên ở lượt sau
      const before = base ? guests.map(pick) : [];
      const changes = diffGuests(base || [], before);
      const d = await api({ action: "sync", ...changes });
      dbState = "on";
      const server = d.guests.map(pick);
      let later; // phần máy này đổi trong lúc chờ máy chủ trả lời
      if (base) later = diffGuests(before, guests.map(pick));
      else {
        const known = new Set(server.map((g) => g.id));
        later = { add: guests.map(pick).filter((g) => !known.has(g.id)), patch: [], del: [] };
      }
      // Cơ sở dữ liệu bỗng trống (xoá nhầm bảng, nối sang database khác...): hỏi trước khi xoá theo
      const left = base ? applyDiff(base, changes).length : 0;
      if (!server.length && left && confirm(`Danh sách khách trong cơ sở dữ liệu đang trống, còn máy này có ${guests.length} khách.\n\nOK: đưa danh sách của máy này lên lại.\nHuỷ: xoá luôn danh sách trên máy này.`))
        later = { add: guests.map(pick), patch: [], del: [] };

      const shown = JSON.stringify([guests.map(pick), resp]);
      resp = { rsvps: d.rsvps, wishes: d.wishes };
      localStorage.setItem(RKEY, JSON.stringify(resp));
      const mine = new Map(guests.map((g) => [g.id, g]));
      base = server;
      // Giữ nguyên object cũ vì hộp thoại Gửi thiệp đang trỏ tới nó
      guests = applyDiff(server, later).map((g) => Object.assign(mine.get(g.id) || {}, g));
      persist();
      if (JSON.stringify([guests.map(pick), resp]) !== shown) render();
      if (hasDiff(later)) syncAgain = true;
      const t = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
      syncState(`Đã đồng bộ ${guests.length} khách lúc ${t}. Máy nào đăng nhập cũng thấy danh sách này.`);
    } catch (e) {
      syncAgain = false;
      dbState = e.message === "no-db" || e.message === "no-api" ? "off" : "";
      if (dbState === "off") syncState("Danh sách đang chỉ lưu trên máy này. Thêm cơ sở dữ liệu trên Vercel để dùng chung trên mọi máy (xem README, mục 5).");
      else syncState(`Chưa đồng bộ được: ${e.message === "login" ? "phiên đăng nhập đã hết hạn, hãy tải lại trang để đăng nhập" : e.message || "lỗi mạng"}. Thay đổi vẫn được lưu trên máy này.`, true);
    }
    syncing = false;
    if (syncAgain) syncGuests();
  }
  // Rời trang thì gửi ngay phần còn chờ; quay lại trang thì lấy bản mới nhất
  document.addEventListener("visibilitychange", () => {
    if (dbState === "off") return;
    if (!document.hidden || !base || hasDiff(diffGuests(base, guests.map(pick)))) syncGuests();
  });
  setInterval(() => { if (!document.hidden && dbState !== "off") syncGuests(); }, 60000);

  /* ---------- Đồng bộ phản hồi ---------- */
  // Lấy phản hồi trong Google Sheet (cách lưu cũ, và là nơi dự phòng khi database lỗi) rồi chép vào cơ sở dữ liệu
  async function pullSheet() {
    const url = W.endpoint + (W.endpoint.includes("?") ? "&" : "?") + "action=all&key=" + encodeURIComponent(settings.key);
    const d = await (await fetch(url)).json();
    if (d.error) throw new Error(d.error);
    if (dbState === "on") {
      await api({ action: "import", rsvps: d.rsvps, wishes: d.wishes });
      return syncGuests();
    }
    resp = { rsvps: d.rsvps || [], wishes: d.wishes || [] };
    localStorage.setItem(RKEY, JSON.stringify(resp));
    render();
  }
  $("#wishList").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-hide]");
    if (!b) return;
    b.disabled = true;
    try {
      const w = resp.wishes.find((x) => x.id === b.dataset.hide);
      await api({ action: "hide", id: w.id, hidden: !w.hidden });
      w.hidden = !w.hidden;
      toast(w.hidden ? "Đã ẩn lời chúc khỏi thiệp" : "Lời chúc đã hiện lại trên thiệp");
    } catch (err) {
      toast("Chưa đổi được: " + (err.message || "lỗi mạng"));
    }
    renderWishes();
  });
  $("#btnSync").onclick = async () => {
    const b = $("#btnSync");
    b.disabled = true; b.textContent = "Đang tải...";
    try {
      await syncGuests();
      if (W.endpoint && settings.key) await pullSheet();
      else if (dbState !== "on") throw new Error("chưa kết nối được cơ sở dữ liệu");
      toast(`Đã tải ${resp.rsvps.length} phản hồi, ${resp.wishes.length} lời chúc`);
    } catch (e) {
      toast("Không tải được: " + (e.message || "lỗi mạng"));
    }
    b.disabled = false; b.textContent = "↻ Tải phản hồi";
  };

  /* ---------- Nội dung thiệp ---------- */
  const getPath = (o, path) => path.split(".").reduce((v, k) => (v == null ? v : v[k]), o);
  const setPath = (o, path, val) => {
    const ks = path.split("."), last = ks.pop();
    ks.reduce((v, k) => v[k], o)[last] = val;
  };
  const SIDE_NAME = { trai: "Nhà trai", gai: "Nhà gái" };
  const sideFields = (s) => [
    { h: "Bố mẹ" },
    { path: `families.${s}.father`, label: "Bố" },
    { path: `families.${s}.mother`, label: "Mẹ" },
    { path: `families.${s}.place`, label: "Quê quán / nơi ở" },
    { h: "Lễ" },
    { path: `events.${s}.ceremony.title`, label: "Tên lễ (VD: Lễ thành hôn, Lễ vu quy)" },
    { path: `events.${s}.ceremony.datetime`, label: "Ngày giờ", type: "datetime-local" },
    { path: `events.${s}.ceremony.lunar`, label: "Ngày âm lịch" },
    { path: `events.${s}.ceremony.place`, label: "Nơi tổ chức" },
    { path: `events.${s}.ceremony.address`, label: "Địa chỉ" },
    { path: `events.${s}.ceremony.map`, label: "Link Google Maps", type: "url" },
    { h: "Tiệc cưới" },
    { path: `events.${s}.party.datetime`, label: "Ngày giờ", type: "datetime-local" },
    { path: `events.${s}.party.lunar`, label: "Ngày âm lịch" },
    { path: `events.${s}.party.venue`, label: "Nhà hàng / nơi tổ chức tiệc" },
    { path: `events.${s}.party.address`, label: "Địa chỉ" },
    { path: `events.${s}.party.map`, label: "Link Google Maps", type: "url" },
  ];
  const CONTENT = [
    { title: "Cô dâu & chú rể", fields: [
      { path: "groom.name", label: "Tên chú rể (hiện trên bìa)" },
      { path: "groom.fullName", label: "Họ tên đầy đủ chú rể" },
      { path: "bride.name", label: "Tên cô dâu (hiện trên bìa)" },
      { path: "bride.fullName", label: "Họ tên đầy đủ cô dâu" },
      { path: "nameOrder", label: "Thứ tự tên trên thiệp", type: "select", options: [["groom-first", "Chú rể trước"], ["bride-first", "Cô dâu trước"]] },
    ] },
    { title: SIDE_NAME.trai, fields: sideFields("trai") },
    { title: SIDE_NAME.gai, fields: sideFields("gai") },
  ];
  const ALL_FIELDS = CONTENT.flatMap((g) => g.fields).filter((f) => f.path);
  const swatches = (list) => list.map((c) => `<i style="background:${esc(c)}"></i>`).join("");

  function fieldHtml(f) {
    if (f.h) return `<h4>${esc(f.h)}</h4>`;
    const v = getPath(W, f.path), name = `name="${esc(f.path)}"`;
    let input;
    if (f.type === "select") input = `<select ${name}>${f.options.map(([k, l]) => `<option value="${k}" ${k === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
    else if (f.type === "schedule") input = `<textarea ${name} rows="5">${esc(v.map((i) => `${i.time} ${i.text}`).join("\n"))}</textarea>`;
    else if (f.type === "colors") input = `<input ${name} value="${esc(v.join(", "))}" /><span class="swatch-row">${swatches(v)}</span>`;
    else input = `<input ${name} type="${f.type || "text"}" value="${esc(v)}" ${f.type === "datetime-local" ? "required" : ""} />`;
    return `<label>${esc(f.label)}${input}</label>`;
  }

  function renderContent() {
    const ready = W.endpoint && settings.key;
    $("#contentForm").innerHTML =
      (!W.endpoint ? `<p class="empty">Cần cài Google Apps Script và điền endpoint trong js/config.js (xem README) để sửa nội dung.</p>`
        : !settings.key ? `<p class="empty">Nhập Mã quản trị trong Cài đặt để sửa nội dung.</p>` : "") +
      CONTENT.map((g) => `<fieldset ${ready ? "" : "disabled"}><legend>${esc(g.title)}</legend>${g.fields.map(fieldHtml).join("")}</fieldset>`).join("");
    $("#btnSaveContent").disabled = $("#btnResetContent").disabled = !ready;
  }

  const parseColors = (s) => s.split(/[\s,;]+/).filter((c) => /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(c));
  $("#contentForm").addEventListener("input", (e) => {
    if (e.target.name === "dressColors") $(".swatch-row", e.target.parentNode).innerHTML = swatches(parseColors(e.target.value));
  });

  function collectContent() {
    const form = $("#contentForm"), cfg = {};
    WeddingRemote.EDITABLE.forEach((k) => (cfg[k] = JSON.parse(JSON.stringify(W[k]))));
    for (const f of ALL_FIELDS) {
      const raw = form.elements[f.path].value;
      let v = raw.trim();
      if (f.type === "schedule") {
        v = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
          const m = /^(\S+)\s+(.*)$/.exec(l);
          return m ? { time: m[1], text: m[2] } : { time: "", text: l };
        });
      }
      if (f.type === "colors") {
        v = parseColors(raw);
        if (!v.length) throw new Error("Màu trang phục: nhập mã màu dạng #d9b07a");
      }
      if (f.type === "datetime-local" && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) throw new Error("Chưa chọn đủ ngày giờ");
      if (f.type === "datetime-local") v = v.slice(0, 16);
      setPath(cfg, f.path, v);
    }
    return cfg;
  }

  $("#contentForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!siteLoaded) return toast("Chưa tải được nội dung hiện tại từ Apps Script, bấm ↻ Tải lại ở mục Ảnh rồi thử lại");
    const b = $("#btnSaveContent");
    b.disabled = true; b.textContent = "Đang lưu...";
    try {
      await postAdmin({ type: "saveConfig", config: collectContent() });
      toast("Đã lưu nội dung ✓ Khách mở thiệp sẽ thấy nội dung mới");
      await loadSite();
    } catch (err) {
      toast(err.message);
    }
    b.disabled = false; b.textContent = "Lưu nội dung";
  });
  $("#btnResetContent").onclick = async () => {
    if (!confirm("Quay về nội dung mặc định trong js/config.js? Mọi chỉnh sửa nội dung trên admin sẽ mất.")) return;
    try {
      await postAdmin({ type: "resetConfig" });
      toast("Đã khôi phục nội dung mặc định");
      await loadSite();
    } catch (err) {
      toast(err.message);
    }
  };

  /* ---------- Ảnh trên thiệp ---------- */
  let photos = []; // [{ slot, url }] lấy từ sheet "Anh"
  const urlOf = (slot) => (photos.find((p) => p.slot === slot) || {}).url;
  const albumOf = () => photos.filter((p) => p.slot.startsWith("album:"));
  const newSlot = () => "album:" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const imgTag = (u) => (u ? `<img src="${esc(u)}" alt="" loading="lazy" onerror="this.remove()" />` : "");

  async function postAdmin(data) {
    // text/plain để trình duyệt không gửi preflight CORS (Apps Script không hỗ trợ)
    const r = await fetch(W.endpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...data, key: settings.key }) });
    const d = await r.json();
    if (!d.ok) throw new Error(d.error || "Lỗi máy chủ");
    return d;
  }

  // Tải nội dung + ảnh đang dùng trên thiệp (từ Apps Script)
  let siteLoaded = false;
  async function loadSite() {
    if (W.endpoint) {
      try {
        const site = await WeddingRemote.fetchSite();
        photos = site.photos;
        WeddingRemote.apply(site);
        siteLoaded = true;
      } catch (e) {
        toast("Không kết nối được Apps Script: kiểm tra triển khai đã chọn quyền truy cập \"Bất kỳ ai\" và là Phiên bản mới");
      }
    }
    $("#hdrNames").innerHTML = `${esc(W.groom.name)} <span>&amp;</span> ${esc(W.bride.name)}`;
    renderContent();
    renderPhotos();
  }

  function renderPhotos() {
    const ready = W.endpoint && settings.key;
    $("#btnAddPhotos").disabled = !ready;
    const need = !W.endpoint
      ? "Cần cài Google Apps Script và điền endpoint trong js/config.js (xem README) để đổi ảnh."
      : !settings.key ? "Nhập Mã quản trị trong Cài đặt để đổi ảnh." : "";
    const album = albumOf();
    const slot = (key, name, url, tag, on, acts, sq) => `
      <div class="slot" data-slot="${esc(key)}">
        <div class="pv${sq ? " sq" : ""}">${imgTag(url)}<span class="tag${on ? " on" : ""}">${tag}</span></div>
        <div class="nm">${esc(name)}</div>
        ${ready && acts ? `<div class="acts">${acts}</div>` : ""}
      </div>`;
    const btn = (a, label, title, ghost = true) => `<button class="btn ${ghost ? "ghost " : ""}sm" data-a="${a}" title="${title}">${label}</button>`;

    $("#albumSlots").innerHTML =
      (need ? `<p class="empty">${need}</p>` : "") +
      (album.length
        ? album.map((p, i) => slot(p.slot, i === 0 ? "Save the date" : `Ảnh ${i + 1}`, p.url, i + 1, true,
            btn("up", "Đổi", "Thay ảnh này", false) +
            (i > 0 ? btn("left", "‹", "Lên trước") : "") +
            (i < album.length - 1 ? btn("right", "›", "Xuống sau") : "") +
            btn("del", "✕", "Xoá ảnh này"))).join("")
        : WeddingRemote.DEFAULTS.photos.map((u, i) => slot("", i === 0 ? "Save the date" : `Ảnh ${i + 1}`, u, "Mặc định", false, "")).join("") +
          (need ? "" : `<p class="empty">Đang dùng ảnh mặc định trong js/config.js. Bấm <b>＋ Thêm ảnh album</b>: khi đã có ảnh tải lên, thiệp sẽ chỉ dùng các ảnh đó.</p>`));

  }

  // Thu nhỏ ảnh trước khi tải lên cho nhanh và nhẹ → { mime, data(base64) }
  function shrink(file, max, mime) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
        const c = document.createElement("canvas");
        c.width = Math.round(im.naturalWidth * k);
        c.height = Math.round(im.naturalHeight * k);
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(im.src);
        res({ mime, data: c.toDataURL(mime, 0.86).split(",")[1] });
      };
      im.onerror = () => rej(new Error("Không đọc được file ảnh này (thử ảnh JPG/PNG)"));
      im.src = URL.createObjectURL(file);
    });
  }
  async function upload(slot, file) {
    const qr = slot.startsWith("qr-");
    const img = await shrink(file, qr ? 1000 : 1800, qr ? "image/png" : "image/jpeg");
    return postAdmin({ type: "uploadPhoto", slot, ...img });
  }

  let pickSlot = null;
  async function onSlot(e) {
    const b = e.target.closest("[data-a]");
    if (!b) return;
    const card = b.closest(".slot"), key = card.dataset.slot, a = b.dataset.a;
    if (a === "up") { pickSlot = key; return $("#photoFile").click(); }
    let data = null;
    if (a === "del" && confirm(key.startsWith("qr-") ? "Quay về mã QR mặc định?" : "Xoá ảnh này khỏi album?")) data = { type: "deletePhoto", slot: key };
    if (a === "left" || a === "right") {
      const slots = albumOf().map((p) => p.slot), i = slots.indexOf(key), j = i + (a === "left" ? -1 : 1);
      [slots[i], slots[j]] = [slots[j], slots[i]];
      data = { type: "orderPhotos", slots };
    }
    if (!data) return;
    card.classList.add("busy");
    try { await postAdmin(data); await loadSite(); }
    catch (err) { toast(err.message); card.classList.remove("busy"); }
  }
  $("#albumSlots").onclick = onSlot;

  $("#photoFile").onchange = async (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f || !pickSlot) return;
    const card = $(`.slot[data-slot="${pickSlot}"]`);
    card && card.classList.add("busy");
    toast("Đang tải ảnh lên...");
    try { await upload(pickSlot, f); toast("Đã đổi ảnh ✓"); await loadSite(); }
    catch (err) { toast(err.message); card && card.classList.remove("busy"); }
  };

  $("#btnAddPhotos").onclick = () => $("#photoFiles").click();
  $("#photoFiles").onchange = async (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    if (!files.length) return;
    const b = $("#btnAddPhotos");
    b.disabled = true;
    let n = 0;
    for (const f of files) {
      b.textContent = `Đang tải ${n + 1}/${files.length}...`;
      try { await upload(newSlot(), f); n++; }
      catch (err) { toast(`${f.name}: ${err.message}`); }
    }
    b.textContent = "＋ Thêm ảnh album";
    b.disabled = false;
    if (n) toast(`Đã thêm ${n} ảnh vào album ✓`);
    await loadSite();
  };
  $("#btnLoadPhotos").onclick = () => loadSite().then(() => toast("Đã tải lại ảnh"));

  /* ---------- Xuất / nhập ---------- */
  function download(name, content, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const stamp = () => new Date().toISOString().slice(0, 10);
  $("#btnExport").onclick = () => download(`khach-moi-${stamp()}.json`, JSON.stringify({ guests, settings: { ...settings, key: "" } }, null, 2), "application/json");
  $("#btnExportCsv").onclick = () => {
    const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [["STT", "Tên hiển thị", "Bên", "Nhóm", "Ghi chú", "Đã gửi", "Đến thứ 7", "Đến chủ nhật", "Phản hồi", "Số người", "Lời nhắn", "Link thiệp"]];
    guests.forEach((g, i) => {
      const r = responseOf(g);
      rows.push([i + 1, g.display, g.side === "gai" ? "Nhà gái" : "Nhà trai", g.group, g.note, g.sent ? "x" : "", g.sat ? "x" : "", g.sun ? "x" : "",
        r ? (r.attend === "yes" ? "Tham dự" : "Vắng") : "", r && r.attend === "yes" ? r.count : "", r ? r.message : "", linkOf(g)]);
    });
    download(`khach-moi-${stamp()}.csv`, "﻿" + rows.map((r) => r.map(q).join(",")).join("\r\n"), "text/csv;charset=utf-8");
  };
  $("#fileImport").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const d = JSON.parse(await file.text());
      const list = Array.isArray(d) ? d : d.guests;
      if (!Array.isArray(list)) throw new Error();
      const warn = base ? " Danh sách trên các máy khác cũng sẽ được thay." : "";
      if (guests.length && !confirm(`Thay danh sách hiện tại (${guests.length} khách) bằng ${list.length} khách trong file?${warn}`)) return;
      guests = list;
      if (d.settings) { settings = { ...settings, ...d.settings, key: settings.key }; localStorage.setItem(SKEY, JSON.stringify(settings)); }
      save(); render();
      toast(`Đã khôi phục ${list.length} khách mời`);
    } catch (err) {
      toast("File không hợp lệ");
    }
    e.target.value = "";
  };

  render();
  loadSite();
  syncGuests().then(() => {
    if (dbState === "on" && W.endpoint && settings.key) return pullSheet();
  }).catch(() => {}); // Sheet lỗi thì thôi, nút Tải phản hồi sẽ báo rõ
})();
