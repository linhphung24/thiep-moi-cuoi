/* Mã hoá / giải mã thông tin khách mời trong link thiệp (dùng chung cho thiệp và trang quản lý). */
window.GuestLink = (function () {
  function toB64Url(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function fromB64Url(s) {
    s = s.replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    const bin = atob(s);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  // guest: { id, display, side: "trai" | "gai" }
  function encode(guest) {
    const payload = { i: guest.id, n: guest.display, s: guest.side === "gai" ? "g" : "t" };
    return toB64Url(JSON.stringify(payload));
  }

  function decode(code) {
    try {
      const p = JSON.parse(fromB64Url(code));
      return { id: p.i || "", display: p.n || "", side: p.s === "g" ? "gai" : "trai" };
    } catch (e) {
      return null;
    }
  }

  function build(baseUrl, guest) {
    const sep = baseUrl.includes("?") ? "&" : "?";
    return baseUrl + sep + "k=" + encode(guest);
  }

  // Đọc khách mời từ URL hiện tại. Hỗ trợ ?k=<mã> hoặc ?to=<tên>&side=gai
  function fromLocation(loc) {
    const q = new URLSearchParams((loc || window.location).search);
    if (q.get("k")) {
      const g = decode(q.get("k"));
      if (g && g.display) return g;
    }
    if (q.get("to")) {
      return { id: "", display: q.get("to"), side: q.get("side") === "gai" ? "gai" : "trai" };
    }
    return null;
  }

  return { encode, decode, build, fromLocation };
})();
