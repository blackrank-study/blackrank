/* 問題の図（グラフ・長方形・表・ミス探し） */
(function () {
  const mn = v => { v = Math.round(v * 100) / 100; return v < 0 ? "−" + (-v) : String(v); };
  function G(o) {
    const [x0, x1] = o.x, [y0, y1] = o.y, sx = o.sx || 1, sy = o.sy || 1, lx = o.lx || 1, ly = o.ly || 1;
    const nx = (x1 - x0) / sx, ny = (y1 - y0) / sy, U = x => (x - x0) / sx, V = y => (y1 - y) / sy, u0 = U(0), v0 = V(0);
    const L = o.grid ? 1.7 : 1.0, R = o.xl ? 3.4 : 1.3, T = 1.1, B = o.grid ? 1.0 : 0.7;
    let s = `<svg viewBox="${-L} ${-T} ${nx + L + R} ${ny + T + B}" role="img" aria-label="図">`;
    if (o.grid) {
      for (let i = 0; i <= nx; i++) s += `<line x1="${i}" y1="0" x2="${i}" y2="${ny}" stroke="#24242c" stroke-width=".04"/>`;
      for (let j = 0; j <= ny; j++) s += `<line x1="0" y1="${j}" x2="${nx}" y2="${j}" stroke="#24242c" stroke-width=".04"/>`;
    }
    (o.poly ? [o.poly] : []).forEach(p => s += `<polygon points="${p.map(q => U(q[0]) + "," + V(q[1])).join(" ")}" fill="#cfd0d8" fill-opacity=".16"/>`);
    s += `<line x1="${Math.min(0, u0 - .3)}" y1="${v0}" x2="${nx + .6}" y2="${v0}" stroke="#8c8d98" stroke-width=".06"/><polygon points="${nx + .95},${v0} ${nx + .55},${v0 - .2} ${nx + .55},${v0 + .2}" fill="#8c8d98"/>`;
    s += `<line x1="${u0}" y1="${Math.max(ny, v0 + .3)}" x2="${u0}" y2="-.6" stroke="#8c8d98" stroke-width=".06"/><polygon points="${u0},-.95 ${u0 - .2},-.55 ${u0 + .2},-.55" fill="#8c8d98"/>`;
    (o.segs || []).forEach(g => {
      const d = g[4] === "d" ? ' stroke-dasharray=".25 .15"' : "";
      const w = g[4] === "f" ? ".05" : ".08";
      s += `<line x1="${U(g[0])}" y1="${V(g[1])}" x2="${U(g[2])}" y2="${V(g[3])}" stroke="#e6e6ec" stroke-width="${w}" stroke-linecap="round"${d}/>`;
    });
    if (o.vseg) { const [a, b, c] = o.vseg; s += `<line x1="${U(a)}" y1="${V(b)}" x2="${U(a)}" y2="${V(c)}" stroke="#f3f3f6" stroke-width=".07"/>`; }
    s += '<g font-family="Chakra,sans-serif" font-size=".55" fill="#a0a0ad">';
    if (o.grid) {
      for (let i = 0; i <= nx; i += lx) { const v = x0 + i * sx; if (v) s += `<text x="${i}" y="${v0 + .72}" text-anchor="middle" stroke="#0d0d11" stroke-width=".14" paint-order="stroke">${mn(v)}</text>`; }
      for (let j = 0; j <= ny; j += ly) { const v = y1 - j * sy; if (v) s += `<text x="${u0 - .18}" y="${j + .19}" text-anchor="end">${mn(v)}</text>`; }
      s += `<text x="${u0 - .18}" y="${v0 + .72}" text-anchor="end">O</text>`;
    }
    s += `<text x="${nx + 1.05}" y="${v0 + .2}" fill="#f3f3f6">${o.xl || "x"}</text><text x="${u0 + .3}" y="-.55" fill="#f3f3f6">${o.yl || "y"}</text></g>`;
    s += '<g font-family="Chakra,ZKG,sans-serif" font-size=".6" fill="#f3f3f6">';
    (o.pts || []).forEach(p => {
      if (p[2] !== "O") s += `<circle cx="${U(p[0])}" cy="${V(p[1])}" r=".11" fill="#f3f3f6"/>`;
      if (p[2]) s += `<text x="${U(p[0]) + p[3]}" y="${V(p[1]) + p[4]}">${p[2]}</text>`;
    });
    (o.txt || []).forEach(t => { const it = /^[ℓmn]$/.test(t[2]); s += `<text x="${U(t[0])}" y="${V(t[1])}" fill="#cfd0d8"${it ? ' font-family="Georgia,serif" font-style="italic" font-weight="400"' : ""}>${t[2] === "ℓ" ? "l" : t[2]}</text>`; });
    s += "</g></svg>";
    if (!o.grid) s += '<div class="cap">※ 図は正確とは限りません</div>';
    return s;
  }
  function RECT(o) {
    const k = 30, W = o.w * k, H = o.h * k, ox = 40, oy = 20, X = x => ox + x * k, Y = y => oy + H - y * k;
    const pts = { A: [0, o.h], B: [0, 0], C: [o.w, 0], D: [o.w, o.h] }; const P = o.p;
    const tri = (o.tri || "ABP").split("").map(c => c === "P" ? P : pts[c]);
    let s = `<svg viewBox="0 0 ${W + 90} ${H + 80}" role="img" aria-label="長方形の図"><polygon points="${tri.map(p => X(p[0]) + "," + Y(p[1])).join(" ")}" fill="#cfd0d8" fill-opacity=".2"/><rect x="${ox}" y="${oy}" width="${W}" height="${H}" fill="none" stroke="#cfd0d8" stroke-width="2"/>`;
    s += `<circle cx="${X(P[0])}" cy="${Y(P[1])}" r="5" fill="#fff"/><g font-family="Chakra,sans-serif" font-size="14" fill="#a0a0ad"><text x="${ox - 16}" y="${oy - 4}">A</text><text x="${ox - 16}" y="${oy + H + 16}">B</text><text x="${ox + W + 6}" y="${oy + H + 16}">C</text><text x="${ox + W + 6}" y="${oy - 4}">D</text><text x="${X(P[0]) + 9}" y="${Y(P[1]) + 5}" fill="#fff">P</text><text x="${ox - 38}" y="${oy + H / 2 + 5}">${o.h}cm</text><text x="${ox + W / 2 - 12}" y="${oy + H + 20}">${o.w}cm</text></g>`;
    s += `<text x="${ox}" y="${oy + H + 48}" font-family="ZKG,sans-serif" font-size="13" fill="#a0a0ad">P の動き：${o.path.split("").join(" → ")}</text></svg>`;
    return s;
  }
  window.FIG = function (f) {
    if (!f) return "";
    let h = "";
    if (f.g) h = G(f.g);
    else if (f.rect) h = RECT(f.rect);
    else if (f.table) h = "<table>" + f.table.map((r, i) => "<tr>" + r.map((c, j) => (i === 0 || j === 0) ? `<th>${c}</th>` : `<td>${c}</td>`).join("") + "</tr>").join("") + "</table>";
    else if (f.svg) h = f.svg;
    else if (f.work) h = '<div class="work">' + f.work.map(w => `<div>${w}</div>`).join("") + "</div>";
    return `<div class="fig">${h}</div>`;
  };
})();
