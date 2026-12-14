/* =========================================================
   Nội dung & ảnh sửa từ trang admin (lưu qua Google Apps Script).
   js/config.js là giá trị mặc định; phần sửa trên admin được ghi đè lên.
   ========================================================= */
window.WeddingRemote = (function () {
  const W = window.WEDDING;
  const CACHE = "wedding_site_v1";
  // Chỉ những mục này được sửa từ admin (endpoint, nhạc, danh sách ảnh mặc định giữ trong config.js)
  const EDITABLE = ["groom", "bride", "nameOrder", "families", "events", "gifts", "dressColors"];
  const DEFAULTS = JSON.parse(JSON.stringify(W));

  const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
  // Ghi đè theo cấu trúc của config.js: chỉ nhận khoá có sẵn và cùng kiểu dữ liệu
  function merge(base, over) {
    if (Array.isArray(base)) return Array.isArray(over) ? over : base;
    if (isObj(base)) {
      if (!isObj(over)) return base;
      const out = {};
      Object.keys(base).forEach((k) => (out[k] = k in over ? merge(base[k], over[k]) : base[k]));
      return out;
    }
    return typeof over === typeof base ? over : base;
  }

  // Áp dụng nội dung + ảnh từ máy chủ vào window.WEDDING
  function apply(site) {
    const cfg = (site && site.config) || {};
    EDITABLE.forEach((k) => {
      W[k] = cfg[k] !== undefined ? merge(DEFAULTS[k], cfg[k]) : JSON.parse(JSON.stringify(DEFAULTS[k]));
    });
    const photos = (site && site.photos) || [];
    const album = photos.filter((p) => String(p.slot).indexOf("album:") === 0).map((p) => p.url);
    W.photos = album.length ? album : DEFAULTS.photos;
    photos.forEach((p) => {
      if (p.slot === "qr-trai") W.gifts.trai.qr = p.url;
      if (p.slot === "qr-gai") W.gifts.gai.qr = p.url;
    });
  }

  function api(q) {
    return W.endpoint + (W.endpoint.includes("?") ? "&" : "?") + q;
  }

  // Lấy nội dung mới nhất từ máy chủ (và lưu lại cho lần mở sau)
  function fetchSite() {
    return fetch(api("action=site"))
      .then((r) => r.json())
      .then((d) => {
        const site = { config: d.config || null, photos: d.photos || [] };
        try { localStorage.setItem(CACHE, JSON.stringify(site)); } catch (e) {}
        return site;
      });
  }
  function cached() {
    try { return JSON.parse(localStorage.getItem(CACHE) || "null"); } catch (e) { return null; }
  }

  // Chờ máy chủ tối đa `timeout` ms; quá thời gian thì dùng bản đã lưu lần trước
  // (bản mới vẫn được lưu khi tải xong, lần mở sau sẽ thấy).
  async function load(timeout) {
    if (!W.endpoint) return null;
    const old = cached();
    const late = new Promise((r) => setTimeout(() => r(old), timeout || (old ? 1500 : 5000)));
    const site = await Promise.race([fetchSite().catch(() => old), late]);
    apply(site);
    return site;
  }

  return { EDITABLE, DEFAULTS, merge, apply, load, api, fetchSite };
})();
