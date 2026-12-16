/* Minh hoạ SVG tự vẽ theo phong cách giấy cắt: mái đình, cửa song, cô dâu chú rể, bàn tiệc, phong bao... */
window.Art = (function () {
  const R = "#8e1b22", R2 = "#6c1117", RL = "#b9474d";
  const C = "#f6efe4", C2 = "#e9ddca", SK = "#f2d9c4", HAIR = "#3a2420";
  let uid = 0;
  const id = (p) => p + "_" + ++uid;

  const shadow = (fid) => `
    <filter id="${fid}" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="1.5" dy="2.5" stdDeviation="2" flood-color="#5a2a1a" flood-opacity=".25"/>
    </filter>`;

  function roof(opts = {}) {
    const flip = opts.flip ? 'transform="translate(320,0) scale(-1,1)"' : "";
    const clip = id("roofclip"), f = id("sh");
    // mono: vẽ nét một màu, nền trong suốt (dùng trên bìa đỏ)
    const M = opts.mono, fC = M ? "none" : C, fC2 = M ? "none" : C2, sR = M || R, sRL = M || RL;
    let tiles = "";
    for (let x = 4; x < 320; x += 8) tiles += `<line x1="${x}" y1="0" x2="${x - 4}" y2="100"/>`;
    let ends = "";
    for (let x = 6; x < 290; x += 12) {
      const y = 80 - (x / 290) * 22 + Math.sin(x / 60) * 1.5;
      ends += `<circle cx="${x}" cy="${y.toFixed(1)}" r="3.2"/>`;
    }
    return `<svg viewBox="0 0 320 170" class="art art-roof" aria-hidden="true">
      <defs>${shadow(f)}
        <clipPath id="${clip}"><path d="M0,30 Q150,52 278,36 Q300,32 312,8 Q320,0 316,18 Q308,48 288,58 Q160,76 0,82 Z"/></clipPath>
      </defs>
      <g ${flip} ${M ? "" : `filter="url(#${f})"`}>
        <path d="M0,30 Q150,52 278,36 Q300,32 312,8 Q320,0 316,18 Q308,48 288,58 Q160,76 0,82 Z" fill="${fC2}" stroke="${sRL}" stroke-width="1.5"/>
        <g clip-path="url(#${clip})" stroke="${sRL}" stroke-width="1" opacity=".75">${tiles}</g>
        <path d="M0,82 Q160,76 288,58 Q306,50 316,18" fill="none" stroke="${sR}" stroke-width="3"/>
        <g fill="${fC}" stroke="${sRL}" stroke-width="1">${ends}</g>
        <rect x="0" y="90" width="262" height="9" fill="${fC}" stroke="${sRL}"/>
        <rect x="0" y="104" width="240" height="6" fill="${fC}" stroke="${sRL}"/>
        <path d="M262,94 q20,-2 22,14 q1,12 -12,12 q-10,0 -9,-9 q1,-7 8,-6 q5,1 4,6" fill="none" stroke="${sR}" stroke-width="2"/>
        <path d="M228,110 q14,4 16,18 q-12,-2 -16,-10 z" fill="${fC}" stroke="${sRL}"/>
        <rect x="22" y="110" width="14" height="60" fill="${fC}" stroke="${sRL}"/>
        <rect x="200" y="110" width="12" height="60" fill="${fC}" stroke="${sRL}"/>
      </g>
    </svg>`;
  }

  function lattice(cls = "") {
    return `<svg viewBox="0 0 100 120" class="art art-lattice ${cls}" aria-hidden="true">
      <g fill="none" stroke="${RL}" stroke-width="2">
        <rect x="3" y="3" width="94" height="114" fill="${C}"/>
        <rect x="11" y="11" width="78" height="98"/>
        <rect x="25" y="27" width="50" height="66"/>
        <rect x="38" y="44" width="24" height="32"/>
        <path d="M11,60 H25 M75,60 H89 M50,11 V27 M50,93 V109 M25,44 H38 M62,76 H75 M38,27 V44 M62,76 V93"/>
        <path d="M11,35 H25 M75,85 H89 M70,11 V27 M30,93 V109"/>
      </g>
    </svg>`;
  }

  // Cô dâu và chú rể vẽ riêng, cùng hệ toạ độ 200x220, để ghép lại hoặc cho đi lại gần nhau.
  // walk = true: có cả tay buông (khi đang đi) và tay đưa ra nắm (khi gặp nhau).
  function brideParts(veil, walk) {
    const reach = `<g class="arm-reach"><path d="M84,59 Q97,78 104,90 L100,95 Q88,84 80,70 Z" fill="${C}" stroke="#d8c7ae"/></g>`;
    const down = `<g class="arm-down"><path d="M83,58 Q91,80 89,104 L83,104 Q85,82 78,64 Z" fill="${C}" stroke="#d8c7ae"/><circle cx="86" cy="106" r="3.6" fill="${SK}"/></g>`;
    return `<g class="bride">
        <path class="veil" d="M64,30 C40,64 26,130 14,200 L58,200 C54,140 62,84 74,42 Z" fill="url(#${veil})"/>
        <rect x="64" y="186" width="22" height="14" fill="${C}" stroke="#dccdb6"/>
        <ellipse class="foot-a" cx="68" cy="202" rx="7" ry="3" fill="${R}"/><ellipse class="foot-b" cx="84" cy="202" rx="7" ry="3" fill="${R}"/>
        <path d="M60,56 Q73,51 86,56 L88,92 Q84,100 82,104 L96,190 L52,190 L62,104 Q58,98 58,92 Z" fill="${C}" stroke="#d8c7ae"/>
        <path d="M73,104 L74,190" stroke="#e3d5c0" stroke-width="1.2"/>
        ${walk ? down + reach : reach}
        <rect x="70" y="46" width="7" height="10" fill="${SK}"/>
        <circle cx="67" cy="35" r="12" fill="${HAIR}"/>
        <circle cx="58" cy="40" r="6.5" fill="${HAIR}"/>
        <ellipse cx="74" cy="39" rx="8.5" ry="10" fill="${SK}"/>
        <path d="M60,26 Q70,20 80,30" stroke="#fff" stroke-width="2" fill="none" opacity=".9"/>
      </g>`;
  }
  function groomParts(walk) {
    const reach = `<g class="arm-reach"><path d="M120,59 Q108,78 104,90 L108,95 Q120,84 126,70 Z" fill="${R}"/><circle cx="104" cy="93" r="4.2" fill="${SK}"/></g>`;
    const down = `<g class="arm-down"><path d="M121,58 Q113,80 115,104 L121,104 Q119,82 126,64 Z" fill="${R}"/><circle cx="118" cy="106" r="3.8" fill="${SK}"/></g>`;
    return `<g class="groom">
        <rect x="119" y="184" width="26" height="16" fill="${C}" stroke="#dccdb6"/>
        <ellipse class="foot-a" cx="123" cy="202" rx="7" ry="3" fill="#2b1a16"/><ellipse class="foot-b" cx="140" cy="202" rx="7" ry="3" fill="#2b1a16"/>
        <path d="M118,54 Q132,49 146,54 L150,110 L156,188 L108,188 L114,110 Z" fill="${R}"/>
        <path d="M132,60 L132,188" stroke="${R2}" stroke-width="1.4"/>
        <path d="M146,58 L150,110" stroke="${R2}" stroke-width="1" opacity=".6"/>
        ${walk ? down + reach : reach}
        <rect x="128" y="45" width="8" height="10" fill="${SK}"/>
        <path d="M120,34 Q122,24 134,24 Q142,26 141,36 L139,44 Q128,46 121,40 Z" fill="${HAIR}"/>
        <ellipse cx="128" cy="39" rx="8.5" ry="10" fill="${SK}"/>
        <path d="M117,30 Q118,18 132,17 Q146,18 146,30 Q132,26 117,30 Z" fill="${R}"/>
        <path d="M118,27 Q132,23 146,27" stroke="${R2}" stroke-width="1.2" fill="none"/>
      </g>`;
  }
  function personSvg(cls, inner, shadowCx, shadowRx) {
    const f = id("sh"), veil = id("veil");
    return `<svg viewBox="0 0 200 220" class="art ${cls}" aria-hidden="true" overflow="visible">
      <defs>${shadow(f)}
        <linearGradient id="${veil}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity=".15"/>
        </linearGradient>
      </defs>
      <ellipse cx="${shadowCx}" cy="206" rx="${shadowRx}" ry="6" fill="#5a2a1a" opacity=".12"/>
      <g filter="url(#${f})">${inner(veil)}</g>
    </svg>`;
  }

  function couple() {
    return personSvg("art-couple", (veil) => brideParts(veil, false) + groomParts(false), 102, 78);
  }
  const bride = () => personSvg("art-bride", (veil) => brideParts(veil, true), 64, 44);
  const groom = () => personSvg("art-groom", () => groomParts(true), 134, 34);

  function stool(x) {
    return `<g transform="translate(${x},0)">
      <rect x="6" y="34" width="5" height="26" fill="${R2}"/><rect x="49" y="34" width="5" height="26" fill="${R2}"/>
      <rect x="6" y="48" width="48" height="3" fill="${R2}"/>
      <path d="M0,22 Q30,8 60,22 L62,40 Q48,46 30,42 Q12,46 -2,40 Z" fill="${R}"/>
      <ellipse cx="30" cy="22" rx="30" ry="8" fill="#a42830"/>
    </g>`;
  }

  // Cảnh sân khấu ở bìa thiệp: mái đình + cửa song + 2 ghế + cô dâu chú rể
  function stage() {
    const f = id("sh");
    return `<div class="stage">
      <div class="stage-roof">${roof()}</div>
      <div class="stage-window">${lattice()}</div>
      <svg viewBox="0 0 320 70" class="stage-stools" aria-hidden="true"><defs>${shadow(f)}</defs>
        <g filter="url(#${f})">${stool(18)}${stool(242)}</g></svg>
      ${walkCouple("stage-couple")}
    </div>`;
  }

  // Cô dâu chú rể đi từ hai phía lại gần, nắm tay, có trái tim bay lên (chạy khi trang hiện ra)
  function walkCouple(cls = "") {
    return `<div class="walk-couple walking ${cls}">
      <div class="walker w-bride"><div class="bob">${bride()}</div></div>
      <div class="walker w-groom"><div class="bob">${groom()}</div></div>
      <svg viewBox="0 0 24 22" class="walk-heart" aria-hidden="true"><path d="M12,21 C4,15 0,11 0,6.5 C0,3 2.6,0.5 6,0.5 C8.5,0.5 10.6,2 12,4.2 C13.4,2 15.5,0.5 18,0.5 C21.4,0.5 24,3 24,6.5 C24,11 20,15 12,21 Z" fill="${R}"/></svg>
    </div>`;
  }

  function table() {
    const f = id("sh");
    return `<svg viewBox="0 0 220 120" class="art art-table" aria-hidden="true">
      <defs>${shadow(f)}</defs>
      <ellipse cx="110" cy="112" rx="90" ry="6" fill="#5a2a1a" opacity=".12"/>
      <g filter="url(#${f})">
        <rect x="58" y="86" width="14" height="22" fill="${R2}"/><rect x="148" y="86" width="14" height="22" fill="${R2}"/>
        <path d="M14,36 Q14,74 26,88 Q60,98 110,98 Q160,98 194,88 Q206,74 206,36 Z" fill="${R}"/>
        <path d="M50,44 Q52,74 48,94 M86,48 Q88,78 86,98 M134,48 Q132,78 134,98 M170,44 Q168,74 172,94" stroke="${R2}" stroke-width="1.5" fill="none" opacity=".6"/>
        <ellipse cx="110" cy="36" rx="96" ry="18" fill="#a42830"/>
        <ellipse cx="66" cy="34" rx="18" ry="6" fill="${C}" stroke="#d8c7ae"/>
        <ellipse cx="154" cy="34" rx="18" ry="6" fill="${C}" stroke="#d8c7ae"/>
        <path d="M98,24 h24 l4,10 h-32 z" fill="${C}" stroke="#d8c7ae"/>
      </g>
    </svg>`;
  }

  function envelope(red) {
    const bg = red ? R : C, flap = red ? "#9f252c" : "#fbf6ee", ink = red ? "#5e0e13" : R;
    const f = id("sh");
    return `<svg viewBox="0 0 120 170" class="art art-envelope" aria-hidden="true">
      <defs>${shadow(f)}</defs>
      <g filter="url(#${f})">
        <rect x="3" y="3" width="114" height="164" rx="3" fill="${bg}" stroke="${red ? R2 : "#ddcfba"}"/>
        <path d="M3,6 Q3,3 6,3 H114 Q117,3 117,6 V22 L3,72 Z" fill="${flap}" stroke="${red ? R2 : "#ddcfba"}"/>
        <text x="60" y="108" text-anchor="middle" font-size="34" fill="${ink}" font-family="serif" font-weight="700">囍</text>
      </g>
    </svg>`;
  }

  function lantern(cls = "") {
    return `<svg viewBox="0 0 60 110" class="art art-lantern ${cls}" aria-hidden="true">
      <line x1="30" y1="0" x2="30" y2="14" stroke="${R2}" stroke-width="1.5"/>
      <rect x="20" y="14" width="20" height="6" rx="1" fill="#5e3a1a"/>
      <ellipse cx="30" cy="48" rx="26" ry="30" fill="${R}"/>
      <path d="M30,18 Q12,48 30,78 M30,18 Q48,48 30,78 M30,18 V78" stroke="${R2}" fill="none" opacity=".55"/>
      <text x="30" y="56" text-anchor="middle" font-size="18" fill="#e7c27a" font-family="serif" font-weight="700">囍</text>
      <rect x="20" y="76" width="20" height="6" rx="1" fill="#5e3a1a"/>
      <path d="M26,82 V104 M30,82 V108 M34,82 V104" stroke="${R}" stroke-width="1.5"/>
    </svg>`;
  }

  function house(x, s) {
    return `<g transform="translate(${x},0) scale(${s})">
      <rect x="10" y="48" width="100" height="46" fill="${C}" stroke="#d8c7ae"/>
      <rect x="48" y="60" width="24" height="34" fill="${R}"/>
      <rect x="20" y="60" width="18" height="16" fill="none" stroke="${RL}"/><rect x="82" y="60" width="18" height="16" fill="none" stroke="${RL}"/>
      <path d="M-4,26 Q8,34 20,30 L100,30 Q112,34 124,26 Q120,42 108,48 H12 Q0,42 -4,26 Z" fill="${C2}" stroke="${RL}"/>
      <path d="M18,30 L30,14 H90 L102,30" fill="${C2}" stroke="${RL}"/>
      <rect x="4" y="92" width="112" height="6" fill="${C}" stroke="#d8c7ae"/>
    </g>`;
  }

  // Cảnh "Hai bên gia đình": hai ngôi nhà nối bằng con đường đỏ
  function village() {
    const f = id("sh");
    return `<svg viewBox="0 0 360 170" class="art art-village" aria-hidden="true">
      <defs>${shadow(f)}</defs>
      <path d="M0,150 Q90,110 180,128 Q270,146 360,100 L360,118 Q270,164 180,146 Q90,128 0,170 Z" fill="${R}"/>
      <g filter="url(#${f})">
        ${house(14, 0.9)}${house(236, 0.9)}
        <path d="M140,132 Q180,104 220,132" fill="none" stroke="${C}" stroke-width="10"/>
        <path d="M140,132 Q180,104 220,132" fill="none" stroke="#d8c7ae" stroke-width="1"/>
        <g transform="translate(166,76)">
          <path d="M-4,10 L14,0 L32,10 Z" fill="${R}"/>
          <rect x="0" y="10" width="28" height="30" fill="${C}" stroke="${RL}"/>
          <rect x="6" y="16" width="16" height="20" fill="${R}"/>
          <line x1="-22" y1="30" x2="50" y2="30" stroke="#5e3a1a" stroke-width="2"/>
        </g>
      </g>
    </svg>`;
  }

  function hands() {
    const f = id("sh");
    let pat = "";
    for (let i = 0; i < 6; i++) pat += `<path d="M${8 + i * 7},6 h5 v5 h-3 v-2" fill="none"/>`;
    return `<svg viewBox="0 0 320 150" class="art art-hands" aria-hidden="true">
      <defs>${shadow(f)}</defs>
      <g filter="url(#${f})">
        <path d="M0,70 Q60,60 110,82 L118,110 Q60,104 0,124 Z" fill="${C}" stroke="#d8c7ae"/>
        <g transform="translate(82,78) rotate(18)" stroke="${R}" stroke-width="1.4">${pat}</g>
        <path d="M110,82 Q150,92 172,100 Q186,108 178,114 Q160,118 118,110 Z" fill="${SK}"/>
        <path d="M320,30 Q260,40 214,74 L226,100 Q270,76 320,70 Z" fill="${R}"/>
        <path d="M214,74 Q190,84 168,96 Q160,104 170,110 Q196,108 226,100 Z" fill="${SK}"/>
        <path d="M150,104 q8,-4 16,0 M160,110 q8,-4 16,0" stroke="#d4b49c" fill="none"/>
      </g>
    </svg>`;
  }

  function divider() {
    return `<svg viewBox="0 0 200 16" class="art art-divider" aria-hidden="true">
      <path d="M0,8 H84 M116,8 H200" stroke="${RL}" stroke-width="1"/>
      <path d="M100,1 L107,8 L100,15 L93,8 Z" fill="none" stroke="${R}" stroke-width="1.2"/>
      <circle cx="100" cy="8" r="2" fill="${R}"/>
    </svg>`;
  }

  function corner(cls) {
    return `<svg viewBox="0 0 40 40" class="corner ${cls}" aria-hidden="true">
      <path d="M2,38 V2 H38 M8,38 V8 H38 M8,16 H16 V8" fill="none" stroke="currentColor" stroke-width="1.2"/>
    </svg>`;
  }

  return { roof, lattice, couple, bride, groom, walkCouple, stage, table, envelope, lantern, village, hands, divider, corner };
})();
