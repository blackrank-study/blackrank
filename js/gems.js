/* ランクの宝石（SVG）。モノトーンの面で立体感を出す */
(function () {
  const LIGHT = -2.2; // 光の向き（左上）
  // v1.54.0 ランクごとの宝石の色（null は銀のまま）。ホームのカードの光もこの色
  const TINT = [null, [176, 24, 52], [214, 138, 38], [22, 150, 104], [38, 84, 210], null, [214, 172, 96]];
  window.GEM_COLOR = ["#cfd0d8", "#e0435f", "#f0b050", "#2fc48a", "#5a86ff", "#e6ecff", "#e9c47e"];
  let tint = null;
  const mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
  const shade = b => {
    b = Math.max(0, Math.min(1, b));
    if (tint) { const c = b < .6 ? mix(tint.map(x => x * .16), tint, b / .6) : mix(tint, [255, 255, 255], (b - .6) / .4 * .62); return `rgb(${c[0]},${c[1]},${c[2]})`; }
    const v = Math.round(40 + b * 205); return `rgb(${v},${v},${Math.min(255, v + 8)})`;
  };
  const P = pts => pts.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  const bright = (a, k) => 0.5 + 0.42 * Math.cos(a - LIGHT) * (k || 1);
  function radial(cx, cy, rx, ry, n, rot, tScale, wobble) {
    const O = [], T = [];
    for (let i = 0; i < n; i++) {
      const a = rot + i * 2 * Math.PI / n;
      const w = wobble ? (1 + wobble * Math.cos(4 * a)) : 1;
      O.push([cx + Math.cos(a) * rx * w, cy + Math.sin(a) * ry * w, a]);
      T.push([cx + Math.cos(a) * rx * tScale * w, cy + Math.sin(a) * ry * tScale * w, a]);
    }
    let s = "";
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, am = (O[i][2] + O[j][2] + (j === 0 ? 2 * Math.PI : 0)) / 2;
      s += `<polygon points="${P([T[i], O[i], O[j]])}" fill="${shade(bright(am, 1) - .08)}"/>`;
      s += `<polygon points="${P([T[i], O[j], T[j]])}" fill="${shade(bright(am, .7) + .06)}"/>`;
    }
    s += `<polygon points="${P(T)}" fill="url(#gt)"/>`;
    s += `<polygon points="${P(O)}" fill="none" stroke="#f3f3f6" stroke-opacity=".55" stroke-width="1.2" stroke-linejoin="round"/>`;
    return s;
  }
  function faces(list) { return list.map(f => `<polygon points="${P(f[0])}" fill="${shade(f[1])}"/>`).join(""); }
  const shapes = [
    // QUARTZ: 六角柱の結晶
    () => faces([
      [[[30, 44], [50, 34], [50, 100], [30, 90]], .42],
      [[[50, 34], [70, 44], [70, 90], [50, 100]], .78],
      [[[30, 44], [50, 6], [50, 34]], .62],
      [[[50, 6], [70, 44], [50, 34]], .95],
      [[[22, 52], [30, 44], [30, 90], [22, 84]], .25],
      [[[70, 44], [78, 52], [78, 84], [70, 90]], .55]
    ]) + `<polyline points="22,52 30,44 50,6 70,44 78,52 78,84 70,90 50,100 30,90 22,84 22,52" fill="none" stroke="#f3f3f6" stroke-opacity=".55" stroke-width="1.2" stroke-linejoin="round"/>`,
    // GARNET: 八角ブリリアント
    () => radial(50, 55, 40, 40, 8, Math.PI / 8, .5),
    // TOPAZ: オーバル
    () => radial(50, 55, 30, 44, 12, 0, .48),
    // EMERALD: エメラルドカット（段）
    () => {
      const ring = (w, h, c) => { const x = 50 - w / 2, y = 55 - h / 2; return [[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]]; };
      const r1 = ring(64, 86, 14), r2 = ring(48, 68, 10), r3 = ring(32, 50, 6);
      let s = "";
      [[r1, r2], [r2, r3]].forEach(([a, b], k) => {
        for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, am = Math.atan2((a[i][1] + a[j][1]) / 2 - 55, (a[i][0] + a[j][0]) / 2 - 50); s += `<polygon points="${P([a[i], a[j], b[j], b[i]])}" fill="${shade(bright(am, 1) - k * .05)}"/>`; }
      });
      s += `<polygon points="${P(r3)}" fill="url(#gt)"/>`;
      s += `<polygon points="${P(r1)}" fill="none" stroke="#f3f3f6" stroke-opacity=".55" stroke-width="1.2"/>`;
      return s;
    },
    // SAPPHIRE: クッション
    () => radial(50, 55, 40, 40, 16, Math.PI / 16, .52, .07),
    // DIAMOND: 横から見たブリリアント
    () => {
      const top = [[30, 26], [70, 26]], g = [[8, 44], [92, 44]], tip = [50, 104];
      let s = faces([
        [[[30, 26], [42, 26], [34, 44], [8, 44]], .55],
        [[[42, 26], [58, 26], [66, 44], [34, 44]], .98],
        [[[58, 26], [70, 26], [92, 44], [66, 44]], .72],
        [[[8, 44], [34, 44], tip], .3],
        [[[34, 44], [50, 44], tip], .62],
        [[[50, 44], [66, 44], tip], .85],
        [[[66, 44], [92, 44], tip], .45]
      ]);
      s += `<polyline points="30,26 70,26 92,44 50,104 8,44 30,26" fill="none" stroke="#f3f3f6" stroke-opacity=".6" stroke-width="1.2" stroke-linejoin="round"/><line x1="8" y1="44" x2="92" y2="44" stroke="#0a0a0c" stroke-opacity=".3"/>`;
      return s;
    },
    // KASUGA: 王冠つきのダイヤ
    () => shapes[5]().replace(/<polyline/, '<polygon points="26,22 30,8 40,17 50,2 60,17 70,8 74,22" fill="url(#gt)" stroke="#f3f3f6" stroke-width="1.2" stroke-linejoin="round"/><polyline')
  ];
  function crackSvg() {
    return `<g stroke="#ff4d5e" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".95"><polyline points="62,18 55,34 63,42 51,58 57,66 46,84"/><polyline points="55,34 44,38"/><polyline points="51,58 64,62"/></g>`;
  }
  window.GEM = function (rank, opt) {
    opt = opt || {};
    const id = "g" + Math.random().toString(36).slice(2, 7);
    const rk = Math.max(0, Math.min(6, rank));
    tint = opt.mono ? null : TINT[rk];
    const body = shapes[rk]().replace(/url\(#gt\)/g, `url(#${id})`);
    const t3 = tint ? [mix(tint, [255, 255, 255], .75), mix(tint, [255, 255, 255], .25), tint.map(x => Math.round(x * .45))].map(c => `rgb(${c})`) : ["#ffffff", "#cfd0d8", "#7d7e89"];
    tint = null;
    const glow = rank === 6 ? `<circle cx="50" cy="55" r="48" fill="url(#${id}r)"/>` : "";
    return `<svg class="gem ${opt.cls || ""}" viewBox="0 0 100 110" aria-hidden="true"><defs>
      <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t3[0]}"/><stop offset=".55" stop-color="${t3[1]}"/><stop offset="1" stop-color="${t3[2]}"/></linearGradient>
      <radialGradient id="${id}r"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    </defs>${glow}${body}${opt.crack ? crackSvg() : ""}<path d="M38 30 l4 -6 l4 6 l-4 6z" fill="#fff" opacity=".85"><animate attributeName="opacity" values="0;.9;0" dur="3.2s" repeatCount="indefinite"/></path></svg>`;
  };
})();
