(function () {
  const W = window.WEDDING;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const guest = GuestLink.fromLocation();
  let side = guest ? guest.side : "trai";
  const guestName = guest ? guest.display : "Quý khách";

  const first = W.nameOrder === "bride-first" ? W.bride : W.groom;
  const second = W.nameOrder === "bride-first" ? W.groom : W.bride;

  const WEEKDAYS = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
  function dt(s) {
    const [d, t = "00:00"] = s.split("T");
    const [y, m, day] = d.split("-").map(Number);
    const date = new Date(y, m - 1, day);
    return {
      weekday: WEEKDAYS[date.getDay()],
      dd: String(day).padStart(2, "0"),
      mm: String(m).padStart(2, "0"),
      yyyy: y,
      time: t.slice(0, 5),
      date: new Date(`${d}T${t}:00+07:00`),
    };
  }

  /* ---------- Bìa ---------- */
  $("#coverNames").innerHTML = `<span>${esc(first.name)}</span><span>${esc(second.name)}</span>`;
  $("#coverStage").innerHTML = Art.stage();
  $("#coverGuest").textContent = guestName;
  document.title = `${first.name} & ${second.name} — Thiệp cưới`;
  $("#gateNames").innerHTML = `${esc(first.name)} <em>&amp;</em> ${esc(second.name)}`;
  $("#gateTo").textContent = guest ? `Kính gửi: ${guestName}` : "";
  $("#gateRoof").innerHTML = Art.roof({ mono: "#d9b46c" });

  /* ---------- Tiện ích ---------- */
  function tabs(content) {
    return `<div class="tabs" role="tablist">
        <button data-side="trai" role="tab">Nhà trai</button>
        <button data-side="gai" role="tab">Nhà gái</button>
      </div>
      <div class="tab-panel" data-panel="trai">${content("trai")}</div>
      <div class="tab-panel" data-panel="gai">${content("gai")}</div>`;
  }

  function photo(src, cls = "", i = 0) {
    return `<div class="ph ${cls}">
      <img src="${esc(src)}" data-pi="${i}" alt="Ảnh cưới" loading="lazy" onerror="this.parentNode.classList.add('ph-empty')" />
      <div class="ph-fallback">${Art.couple()}<span>Ảnh cưới</span></div>
    </div>`;
  }

  let photos = W.photos && W.photos.length ? W.photos : ["assets/photos/1.jpg"];

  // Ảnh đổi từ trang admin (lưu trong Google Sheet). Bản lưu tạm giúp lần mở sau hiện ảnh mới ngay.
  const PKEY = "wedding_photos_v1";
  const DEF_QR = { trai: W.gifts.trai.qr, gai: W.gifts.gai.qr };
  function applyRemotePhotos(list) {
    W.gifts.trai.qr = DEF_QR.trai;
    W.gifts.gai.qr = DEF_QR.gai;
    const album = list.filter((p) => p.slot.indexOf("album:") === 0).map((p) => p.url);
    if (album.length) photos = album;
    list.forEach((p) => {
      if (p.slot === "qr-trai") W.gifts.trai.qr = p.url;
      if (p.slot === "qr-gai") W.gifts.gai.qr = p.url;
    });
  }
  try { applyRemotePhotos(JSON.parse(localStorage.getItem(PKEY) || "[]")); } catch (e) {}
  const thumbsHtml = () => photos.slice(0, 4).map((p, i) => `<button class="thumb${i === 0 ? " on" : ""}" data-i="${i}">${photo(p, "", i)}</button>`).join("");

  /* ---------- Các trang ---------- */
  const PAGES = [
    {
      title: "Save the date",
      html: () => {
        const e = dt(W.events[side].party.datetime);
        return `<div class="pg pg-std">
          <p class="eyebrow left rv">Save the date</p>
          <div class="framed rv">${photo(photos[0], "tall")}${Art.corner("c-br")}</div>
          <h2 class="std-names rv"><span>${esc(first.name)}</span><span>${esc(second.name)}</span></h2>
          <p class="std-date rv" data-std-date>${e.dd} · ${e.mm} · ${e.yyyy}</p>
          <div class="countdown rv" id="countdown"></div>
          <div class="std-roof">${Art.roof()}</div>
        </div>`;
      },
    },
    {
      title: "Lời mời",
      html: () => `<div class="pg pg-invite center">
          <p class="eyebrow rv">Trân trọng kính mời</p>
          <h2 class="guest-name rv">${esc(guestName)}</h2>
          ${Art.divider()}
          <p class="lead rv">Đến chung vui cùng gia đình<br/>trong ngày trọng đại của chúng mình</p>
          <p class="invite-couple rv">${esc(W.groom.fullName)} <em>&amp;</em> ${esc(W.bride.fullName)}</p>
          <div class="invite-scene rv">
            <div class="invite-roof">${Art.roof({ flip: true })}</div>
            ${Art.lantern("lantern-swing")}
            <div class="invite-couple-art">${Art.couple()}</div>
            <div class="steps"></div>
          </div>
        </div>`,
    },
    {
      title: "Hai bên gia đình",
      html: () => {
        const t = W.families.trai, g = W.families.gai;
        return `<div class="pg pg-family">
          <h2 class="title rv">Hai bên gia đình</h2>
          <div class="fam rv">
            <p class="eyebrow left">Nhà trai</p>
            <p class="fam-names">${esc(t.father)}<br/>${esc(t.mother)}</p>
            <p class="fam-place">${esc(t.place)}</p>
          </div>
          <div class="rv">${Art.village()}</div>
          <div class="fam right rv">
            <p class="eyebrow right">Nhà gái</p>
            <p class="fam-names">${esc(g.father)}<br/>${esc(g.mother)}</p>
            <p class="fam-place">${esc(g.place)}</p>
          </div>
        </div>`;
      },
    },
    {
      title: "Thời gian & địa điểm",
      html: () => `<div class="pg">
          <h2 class="title rv">Thời gian &amp; địa điểm</h2>
          <div class="rv">${tabs((s) => {
            const c = W.events[s].ceremony, e = dt(c.datetime);
            return `<div class="ceremony">
              <p class="cer-title">${esc(c.title)}</p>
              <div class="cer-row">
                <span class="cer-day">${e.dd}</span>
                <div class="cer-meta">
                  <span class="caps">${e.weekday}</span>
                  <span class="caps">Tháng ${e.mm} · ${e.yyyy}</span>
                  <span class="cer-time">${e.time}</span>
                </div>
              </div>
              <p class="lunar">${esc(c.lunar)}</p>
              <div class="cer-art">${Art.couple()}</div>
              <p class="venue">${esc(c.place)}</p>
              <p class="addr">${esc(c.address)}</p>
              <a class="link" href="${esc(c.map)}" target="_blank" rel="noopener">Xem đường đi →</a>
            </div>`;
          })}</div>
        </div>`,
    },
    {
      title: "Thông tin tiệc cưới",
      html: () => `<div class="pg center">
          <h2 class="title rv">Thông tin tiệc cưới</h2>
          <p class="subtitle rv">Trân trọng kính mời</p>
          <div class="rv">${tabs((s) => {
            const p = W.events[s].party, e = dt(p.datetime);
            return `<div class="party">
              <div class="party-row">
                <div class="party-date">
                  <span class="caps">${e.weekday}</span>
                  <span class="party-dmy">${e.dd}.${e.mm}.${e.yyyy}</span>
                  <em>${esc(p.lunar)}</em>
                </div>
                <span class="party-time">${e.time}</span>
              </div>
              <div class="party-art">${Art.lattice("pl")}${Art.lattice("pr")}${Art.table()}</div>
              <p class="venue">${esc(p.venue)}</p>
              <p class="addr">${esc(p.address)}</p>
              <a class="link" href="${esc(p.map)}" target="_blank" rel="noopener">Xem đường đi →</a>
            </div>`;
          })}</div>
        </div>`,
    },
    {
      title: "Lịch trình",
      html: () => `<div class="pg">
          <h2 class="title left rv">Lịch trình ngày vui</h2>
          <div class="rv">${tabs((s) => `<ul class="schedule">${W.events[s].schedule
            .map((i) => `<li><span>${esc(i.time)}</span><span>${esc(i.text)}</span></li>`).join("")}</ul>`)}</div>
          <div class="hands-wrap">${Art.hands()}</div>
        </div>`,
    },
    {
      title: "Album ảnh",
      html: () => `<div class="pg center">
          <h2 class="title rv">Album ảnh</h2>
          <div class="framed rv" id="albumMain" role="button" tabindex="0">${photo(photos[0], "wide")}${Art.corner("c-tl")}${Art.corner("c-br")}</div>
          <div class="thumbs rv" id="albumThumbs">${thumbsHtml()}</div>
          <button class="btn-red rv" id="btnGallery">Xem thêm ảnh →</button>
        </div>`,
    },
    {
      title: "Trang phục",
      html: () => `<div class="pg center">
          <h2 class="title rv">Trang phục dự tiệc</h2>
          <p class="subtitle rv">Một vài sắc màu gợi ý để chúng ta<br/>có những bộ ảnh thật đẹp cùng nhau.</p>
          <p class="hy rv">囍</p>
          <p class="eyebrow rv underline">Gợi ý sắc màu</p>
          <div class="swatches rv">${W.dressColors.map((c) => `<span style="background:${esc(c)}"></span>`).join("")}</div>
          <p class="subtitle rv">Bạn cứ chọn trang phục khiến mình<br/>thoải mái và tự tin nhất nhé!</p>
          <div class="dress-art rv">${Art.couple()}</div>
        </div>`,
    },
    {
      title: "Lời chúc",
      html: () => `<div class="pg center">
          <h2 class="title rv">Lời chúc dành cho<br/>hai đứa mình</h2>
          <div class="wish-wall rv" id="wishWall"><p class="muted">Hãy là người đầu tiên gửi lời chúc nhé!</p></div>
          <form class="card rv" id="wishForm">
            <input name="name" placeholder="Tên của bạn" required maxlength="60" value="${guest ? esc(guestName) : ""}" />
            <textarea name="message" placeholder="Viết lời chúc..." required maxlength="500" rows="3"></textarea>
            <button class="btn-red" type="submit">Gửi lời chúc</button>
          </form>
        </div>`,
    },
    {
      title: "Xác nhận tham dự",
      html: () => `<div class="pg center">
          <h2 class="title rv">Xác nhận tham dự</h2>
          <p class="subtitle rv">Bạn sẽ đến chung vui cùng chúng mình chứ?</p>
          <form class="card rv" id="rsvpForm">
            <input name="name" placeholder="Tên của bạn" required maxlength="60" value="${guest ? esc(guestName) : ""}" />
            <div class="radios">
              <label><input type="radio" name="attend" value="yes" checked /> <span>Sẽ tham dự</span></label>
              <label><input type="radio" name="attend" value="no" /> <span>Xin phép vắng</span></label>
            </div>
            <label class="field" data-count>Số người đi cùng (kể cả bạn)
              <select name="count">${[1, 2, 3, 4, 5].map((n) => `<option>${n}</option>`).join("")}</select>
            </label>
            <label class="field">Lời nhắn <em>(không bắt buộc)</em>
              <textarea name="message" rows="2" maxlength="300"></textarea>
            </label>
            <button class="btn-red" type="submit">Gửi hồi đáp</button>
          </form>
          <div class="rsvp-art rv">${Art.couple()}</div>
        </div>`,
    },
    {
      title: "Quà mừng",
      html: () => `<div class="pg center">
          <h2 class="title rv">Quà mừng cưới</h2>
          <p class="subtitle rv">Thông tin nhận quà mừng của hai gia đình.</p>
          <div class="gifts rv">
            <button class="gift" data-gift="trai"><span class="eyebrow underline">Nhà trai</span>${Art.envelope(true)}</button>
            <button class="gift" data-gift="gai"><span class="eyebrow underline">Nhà gái</span>${Art.envelope(false)}</button>
          </div>
          <p class="muted rv">Chạm vào phong bao để xem thông tin</p>
        </div>`,
    },
    {
      title: "Cảm ơn",
      html: () => `<div class="pg center pg-thanks">
          <p class="hy big rv">囍</p>
          <h2 class="title rv">Cảm ơn</h2>
          <p class="lead rv">Sự hiện diện của ${esc(guestName)}<br/>là niềm vinh hạnh cho gia đình chúng mình.</p>
          ${Art.divider()}
          <p class="std-names small rv"><span>${esc(first.name)}</span><em>&amp;</em><span>${esc(second.name)}</span></p>
          <div class="rv">${Art.hands()}</div>
        </div>`,
    },
  ];

  /* ---------- Dựng trang ---------- */
  const pagesEl = $("#pages");
  pagesEl.innerHTML = PAGES.map((p, i) => `<section class="page" data-i="${i}" aria-label="${esc(p.title)}">${p.html()}</section>`).join("");
  $("#menuList").innerHTML = PAGES.map((p, i) => `<li><button data-go="${i}">${esc(p.title)}</button></li>`).join("");
  $("#dots").innerHTML = PAGES.map((_, i) => `<i data-go="${i}"></i>`).join("");
  [...$$(".page", pagesEl), $("#cover")].forEach((p) =>
    $$(".rv", p).forEach((el, k) => el.style.setProperty("--d", 120 + k * 110 + "ms"))
  );

  function applySide(s) {
    side = s;
    $$(".tabs button").forEach((b) => b.classList.toggle("on", b.dataset.side === s));
    $$(".tab-panel").forEach((p) => (p.hidden = p.dataset.panel !== s));
    const e = dt(W.events[s].party.datetime);
    $$("[data-std-date]").forEach((el) => (el.textContent = `${e.dd} · ${e.mm} · ${e.yyyy}`));
  }
  applySide(side);
  pagesEl.addEventListener("click", (ev) => {
    const b = ev.target.closest(".tabs button");
    if (b) applySide(b.dataset.side);
  });

  /* ---------- Lướt trang (cuộn dọc, bắt dính từng trang) ---------- */
  let cur = 0;
  const pageEls = $$(".page", pagesEl);
  function setCurrent(i) {
    cur = i;
    pageEls[i].classList.add("seen");
    $$("#dots i").forEach((dEl, k) => dEl.classList.toggle("on", k === i));
    $$("#menuList button").forEach((b) => b.classList.toggle("on", +b.dataset.go === i));
    $("#swipeHint").classList.toggle("last", i === PAGES.length - 1);
  }
  function go(i, smooth = true) {
    if (i < 0 || i >= PAGES.length) return;
    pagesEl.scrollTo({ top: pageEls[i].offsetTop, behavior: smooth ? "smooth" : "auto" });
    setCurrent(i);
  }
  // Trang nào chiếm phần lớn màn hình thì là trang hiện tại
  const io = new IntersectionObserver(
    (entries) => entries.forEach((en) => { if (en.isIntersecting) setCurrent(+en.target.dataset.i); }),
    { root: pagesEl, threshold: 0.55 }
  );
  pageEls.forEach((p) => io.observe(p));

  document.addEventListener("click", (ev) => {
    const g = ev.target.closest("[data-go]");
    if (g) { go(+g.dataset.go); closeMenu(); }
  });
  $("#swipeHint").onclick = () => go(cur + 1);
  document.addEventListener("keydown", (ev) => {
    if ($("#book").hidden || ev.target.matches("input,textarea,select")) return;
    if (ev.key === "ArrowRight") go(cur + 1);
    if (ev.key === "ArrowLeft") go(cur - 1);
  });
  // Vuốt ngang cũng chuyển trang
  let tx = 0, ty = 0;
  pagesEl.addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  pagesEl.addEventListener("touchend", (e) => {
    if (e.target.closest("input,textarea,select")) return;
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 70 && Math.abs(dy) < 40) go(cur + (dx < 0 ? 1 : -1));
  });

  /* ---------- Menu ---------- */
  function closeMenu() { $("#menu").hidden = true; }
  $("#btnMenu").onclick = () => ($("#menu").hidden = false);
  $("#menuClose").onclick = closeMenu;
  $("#menu").addEventListener("click", (e) => { if (e.target.id === "menu") closeMenu(); });

  /* ---------- Mở thiệp ---------- */
  const audio = W.music ? new Audio(W.music) : null;
  if (audio) {
    audio.loop = true;
    audio.addEventListener("error", () => ($("#btnMusic").hidden = true));
  }
  function setMusic(on) {
    if (!audio) return;
    if (on) audio.play().then(() => $("#btnMusic").classList.add("playing")).catch(() => {});
    else { audio.pause(); $("#btnMusic").classList.remove("playing"); }
  }
  $("#btnMusic").onclick = () => setMusic(audio && audio.paused);

  // Chạm bìa đỏ: hai cánh cửa mở ra, lộ bìa thiệp bên trong
  const gate = $("#gate");
  function openGate() {
    if (gate.classList.contains("open")) return;
    gate.classList.add("open");
    setMusic(true);
    if (audio) $("#btnMusic").hidden = false;
    setTimeout(() => $("#cover").classList.add("in"), 450);
    setTimeout(() => (gate.hidden = true), 1800);
  }
  gate.addEventListener("click", openGate);
  gate.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openGate(); } });

  $("#btnOpen").onclick = () => {
    $("#cover").classList.add("leaving");
    setTimeout(() => {
      $("#cover").hidden = true;
      $("#book").hidden = false;
      go(0, false);
    }, 600);
  };
  // Vuốt lên (hoặc lăn chuột) ở bìa thiệp cũng mở thiệp
  let cy = 0;
  const cover = $("#cover");
  const canOpen = () => cover.classList.contains("in") && !cover.classList.contains("leaving");
  cover.addEventListener("touchstart", (e) => (cy = e.touches[0].clientY), { passive: true });
  cover.addEventListener("touchend", (e) => { if (canOpen() && cy - e.changedTouches[0].clientY > 50) $("#btnOpen").click(); });
  cover.addEventListener("wheel", (e) => { if (canOpen() && e.deltaY > 20) $("#btnOpen").click(); }, { passive: true });
  $("#btnBack").onclick = () => {
    $("#book").hidden = true;
    const c = $("#cover");
    c.hidden = false;
    c.classList.remove("leaving", "in");
    requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add("in")));
  };

  // Mở thẳng một trang: index.html#p3
  const jump = location.hash.match(/^#p(\d+)$/);
  if (jump) {
    gate.hidden = true;
    $("#cover").hidden = true;
    $("#book").hidden = false;
    go(Math.min(+jump[1], PAGES.length - 1), false);
  }

  /* ---------- Đếm ngược ---------- */
  function tick() {
    const el = $("#countdown");
    if (!el) return;
    const diff = dt(W.events[side].party.datetime).date - new Date();
    if (diff <= 0) { el.innerHTML = `<p class="subtitle">Hôm nay là ngày vui!</p>`; return; }
    const d = Math.floor(diff / 864e5), h = Math.floor((diff / 36e5) % 24), m = Math.floor((diff / 6e4) % 60), s = Math.floor((diff / 1e3) % 60);
    el.innerHTML = [[d, "Ngày"], [h, "Giờ"], [m, "Phút"], [s, "Giây"]]
      .map(([v, l]) => `<div><b>${String(v).padStart(2, "0")}</b><span>${l}</span></div>`).join("");
  }
  tick();
  setInterval(tick, 1000);

  /* ---------- Album ---------- */
  $("#albumThumbs").addEventListener("click", (e) => {
    const t = e.target.closest(".thumb");
    if (!t) return;
    $$(".thumb").forEach((x) => x.classList.remove("on"));
    t.classList.add("on");
    const img = $("#albumMain img");
    $("#albumMain .ph").classList.remove("ph-empty");
    img.src = photos[+t.dataset.i];
    $("#albumMain").dataset.i = t.dataset.i;
  });
  if (W.endpoint) {
    fetch(W.endpoint + (W.endpoint.includes("?") ? "&" : "?") + "action=photos")
      .then((r) => r.json())
      .then((d) => {
        const list = (d && d.photos) || [];
        if (JSON.stringify(list) === localStorage.getItem(PKEY)) return;
        localStorage.setItem(PKEY, JSON.stringify(list));
        photos = W.photos && W.photos.length ? W.photos : ["assets/photos/1.jpg"];
        applyRemotePhotos(list);
        $$('img[data-pi]').forEach((img) => {
          if (img.closest("#albumThumbs")) return;
          img.parentNode.classList.remove("ph-empty");
          img.src = photos[+img.dataset.pi] || photos[0];
        });
        $("#albumThumbs").innerHTML = thumbsHtml();
        $("#albumMain").dataset.i = 0;
      })
      .catch(() => {});
  }
  function lightbox(start) {
    let i = start || 0;
    const lb = document.createElement("div");
    lb.className = "lightbox";
    lb.innerHTML = `<button class="lb-close" aria-label="Đóng">×</button>
      <button class="lb-nav prev" aria-label="Ảnh trước">‹</button>
      <img alt="Ảnh cưới" /><button class="lb-nav next" aria-label="Ảnh sau">›</button>
      <p class="lb-count"></p>`;
    const show = () => {
      $("img", lb).src = photos[i];
      $(".lb-count", lb).textContent = `${i + 1} / ${photos.length}`;
    };
    $(".prev", lb).onclick = () => { i = (i - 1 + photos.length) % photos.length; show(); };
    $(".next", lb).onclick = () => { i = (i + 1) % photos.length; show(); };
    $(".lb-close", lb).onclick = () => lb.remove();
    lb.addEventListener("click", (e) => { if (e.target === lb) lb.remove(); });
    let sx = 0;
    lb.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
    lb.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) (dx < 0 ? $(".next", lb) : $(".prev", lb)).click();
    });
    $("#shell").appendChild(lb);
    show();
  }
  $("#btnGallery").onclick = () => lightbox(0);
  $("#albumMain").onclick = () => lightbox(+($("#albumMain").dataset.i || 0));

  /* ---------- Gửi dữ liệu ---------- */
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove("show"), 3200);
  }
  async function send(data) {
    const payload = { ...data, guestId: guest ? guest.id : "", guestName: guest ? guest.display : "", side, ts: new Date().toISOString() };
    if (!W.endpoint) {
      console.info("Chưa cấu hình endpoint, dữ liệu:", payload);
      return true;
    }
    await fetch(W.endpoint, { method: "POST", mode: "no-cors", body: new URLSearchParams(payload) });
    return true;
  }
  function busy(form, on) {
    const b = $("button[type=submit]", form);
    b.disabled = on;
    b.dataset.label = b.dataset.label || b.textContent;
    b.textContent = on ? "Đang gửi..." : b.dataset.label;
  }

  const rsvpForm = $("#rsvpForm");
  rsvpForm.addEventListener("change", () => {
    $("[data-count]", rsvpForm).hidden = rsvpForm.attend.value !== "yes";
  });
  rsvpForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(rsvpForm);
    busy(rsvpForm, true);
    try {
      await send({ type: "rsvp", name: f.get("name"), attend: f.get("attend"), count: f.get("attend") === "yes" ? f.get("count") : 0, message: f.get("message") || "" });
      toast(f.get("attend") === "yes" ? "Cảm ơn bạn! Hẹn gặp bạn trong ngày vui nhé." : "Cảm ơn bạn đã báo cho chúng mình!");
      localStorage.setItem("rsvp_done", f.get("attend"));
    } catch (err) {
      toast("Gửi chưa được, bạn thử lại giúp mình nhé.");
    }
    busy(rsvpForm, false);
  });

  function renderWishes(list) {
    const wall = $("#wishWall");
    if (!list.length) return;
    wall.innerHTML = `<div class="wish-track">${list
      .concat(list.length > 3 ? list : [])
      .map((w) => `<div class="wish"><p>${esc(w.message)}</p><span>— ${esc(w.name)}</span></div>`).join("")}</div>`;
    wall.classList.toggle("scrolling", list.length > 3);
  }
  const myWishes = JSON.parse(localStorage.getItem("my_wishes") || "[]");
  let wishes = myWishes.slice();
  renderWishes(wishes);
  if (W.endpoint) {
    fetch(W.endpoint + (W.endpoint.includes("?") ? "&" : "?") + "action=wishes")
      .then((r) => r.json())
      .then((d) => {
        const remote = (d && d.wishes) || [];
        const seen = new Set(remote.map((w) => w.name + "|" + w.message));
        wishes = remote.concat(myWishes.filter((w) => !seen.has(w.name + "|" + w.message)));
        renderWishes(wishes);
      })
      .catch(() => {});
  }
  const wishForm = $("#wishForm");
  wishForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(wishForm);
    const w = { name: f.get("name").trim(), message: f.get("message").trim() };
    if (!w.name || !w.message) return;
    busy(wishForm, true);
    try {
      await send({ type: "wish", ...w });
      myWishes.push(w);
      localStorage.setItem("my_wishes", JSON.stringify(myWishes));
      wishes.unshift(w);
      renderWishes(wishes);
      wishForm.message.value = "";
      toast("Cảm ơn lời chúc của bạn ♥");
    } catch (err) {
      toast("Gửi chưa được, bạn thử lại giúp mình nhé.");
    }
    busy(wishForm, false);
  });

  /* ---------- Quà mừng ---------- */
  $$(".gift").forEach((g) =>
    g.addEventListener("click", () => {
      const s = g.dataset.gift, info = W.gifts[s];
      const m = document.createElement("div");
      m.className = "modal";
      m.innerHTML = `<div class="modal-card paper">
        <button class="lb-close dark" aria-label="Đóng">×</button>
        <p class="eyebrow">${s === "trai" ? "Nhà trai" : "Nhà gái"}</p>
        ${info.qr ? `<img class="qr" src="${esc(info.qr)}" alt="Mã QR chuyển khoản" />` : `<p class="hy big">囍</p>`}
        <p class="bank">${esc(info.bank)}</p>
        <p class="acc">${esc(info.account)}</p>
        <p class="owner">${esc(info.owner)}</p>
        <button class="btn-red" data-copy="${esc(info.account)}">Sao chép số tài khoản</button>
      </div>`;
      m.addEventListener("click", (e) => {
        if (e.target === m || e.target.closest(".lb-close")) m.remove();
        const c = e.target.closest("[data-copy]");
        if (c) navigator.clipboard.writeText(c.dataset.copy).then(() => toast("Đã sao chép số tài khoản"));
      });
      $("#shell").appendChild(m);
    })
  );
})();
