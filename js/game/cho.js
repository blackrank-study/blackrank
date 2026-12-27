/* 漢字帳。書き取りと熟語ブリッジで正しく書けた字に、金の印がつく。
   数えるのは「一度でも正しく書けた字」。まちがえても減らない */
(function () {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const TAB = [[1, "中1"], [2, "中2"], [3, "中3"], [0, "小学校"]];
  const got = () => { const g = Store.s.games; return g.cho = g.cho || {}; };
  // 学年 → 字のならび。中学の字は MON.KJ、それ以外で遊びに出る字は「小学校」
  let L = null;
  function lists() {
    const qs = Engine.data.questions.filter(q => q.wr);
    if (L || !qs.length) return L;
    const { KJ, BZ } = MON, jh = new Set(Object.values(KJ).join(""));
    const el = [...new Set(BZ.map(z => z.c).join("") + qs.map(q => q.wr).join(""))].filter(c => !jh.has(c) && Kaki.has(c));
    return L = { 1: [...KJ[1]], 2: [...KJ[2]], 3: [...KJ[3]], 0: el };
  }
  const cnt = g => lists()[g].filter(c => got()[c]).length;
  // 正しく書けたとき。はじめての字なら true
  function add(c) { const o = got(); if (o[c]) return false; o[c] = 1; Store.save(); return true; }
  const say = n => n ? `<span class="cho-n">漢字帳に${n}字ふえた。</span>` : "";
  const btn = () => { const l = lists(); if (!l) return ""; const k = TAB.reduce((a, t) => a + cnt(t[0]), 0); return `<button class="btn dark fc-sub" data-cho><span>漢字帳<small>書けた字 ${k}</small></span></button>`; };
  const bind = (r, id) => { const b = $("[data-cho]", r); if (b) b.onclick = () => { SFX.play("pick"); open(r, id); }; };

  let scr = null, from = "", tab = 1, left = false;
  function open(r, id) { scr = r; from = id; const g = (Store.s.games[id] || {}).gr; tab = [1, 2, 3].includes(g) ? g : 1; left = false; draw(); }
  const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width="22" height="22"><path d="M15 5l-7 7 7 7"/></svg>';
  function draw() {
    const l = lists(), all = l[tab], ok = cnt(tab), o = got(), nm = TAB.find(t => t[0] === tab)[1], show = left ? all.filter(c => !o[c]) : all;
    scr.innerHTML = `<div class="gm ob ch"><div class="gm-top"><button class="gm-x" id="gx" aria-label="もどる">${BACK}<span>もどる</span></button><div class="gm-ttl">漢字帳</div></div>
      <div class="ch-tb" role="tablist">${TAB.map(([g, t]) => `<button role="tab" aria-selected="${g === tab}" class="${g === tab ? "on" : ""}" data-t="${g}">${t}</button>`).join("")}</div>
      <div class="ch-sum"><span>${nm}の漢字</span><b>${ok}</b><span>/ ${all.length}</span></div><div class="ob-bar"><i style="width:${ok / all.length * 100}%"></i></div>
      <div class="ch-hd"><p>正しく書けた字に、金の印がつく。<br>字を押すと、書き順が見える。</p><button class="btn dark ch-f" id="cF" aria-pressed="${left}">${left ? "全部見せる" : "まだの字だけ"}</button></div>
      ${show.length ? `<div class="ch-g">${show.map(c => `<button data-c="${c}" class="${o[c] ? "ok" : ""}" aria-label="${c}${o[c] ? "、書けた" : "、まだ"}">${c}</button>`).join("")}</div>` : '<p class="ob-lead ch-all">全部書けた。</p>'}</div>`;
    $("#gx", scr).onclick = () => { SFX.play("tap"); BR.go(from, null, { back: true }); };
    $$("[data-t]", scr).forEach(b => b.onclick = () => { tab = +b.dataset.t; SFX.play("tap"); draw(); });
    $("#cF", scr).onclick = () => { left = !left; SFX.play("tap"); draw(); };
    $(".ch-g", scr) && ($(".ch-g", scr).onclick = e => { const b = e.target.closest("[data-c]"); if (b) card(b.dataset.c, b); });
  }
  /* 1字のページ：書き順・使い方 */
  function card(c, from) {
    SFX.play("pick");
    const s = Engine.data.questions.filter(q => q.wr && q.wr.includes(c)).slice(0, 2).map(q => String(q.t).replace(/^.*?<br>/, "").replace(/<u>(.*?)<\/u>/, (m, k) => `<ruby>${esc(q.wr)}<rt>${k}</rt></ruby>`));
    const w = MON.BZ.flatMap(z => z.w).filter(x => x[0].includes(c)), seen = new Set(), ws = w.filter(x => !seen.has(x[0]) && seen.add(x[0])).slice(0, 4);
    const d = document.createElement("div"); d.className = "ask ch-c"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", c);
    d.innerHTML = `<div class="ask-in"><div class="ch-st${got()[c] ? " ok" : ""}">${got()[c] ? "書けた" : "まだ"}</div><div class="kk-pad kt-pad" id="cP"></div><button class="lk" id="cD">書き順をもう一度</button>
      ${s.map(t => `<p class="ch-s">${t}</p>`).join("")}${ws.length ? `<div class="ch-w">${ws.map(x => `<span><b>${x[0]}</b>${x[1]}</span>`).join("")}</div>` : ""}<button class="btn" id="cX">とじる</button></div>`;
    document.body.appendChild(d);
    const p = Kaki.pad($("#cP", d), c, { label: "漢字" }); p.demo(1.3);
    const key = e => { if (e.key === "Escape") close(); };
    const close = () => { p.destroy(); d.remove(); removeEventListener("keydown", key); removeEventListener("hashchange", close); from.isConnected && from.focus({ preventScroll: true }); };
    $("#cD", d).onclick = () => p.demo(1.3); $("#cX", d).onclick = () => { SFX.play("tap"); close(); };
    d.onclick = e => { if (e.target === d) close(); }; addEventListener("keydown", key); addEventListener("hashchange", close); $("#cX", d).focus({ preventScroll: true });
  }
  window.Cho = { add, say, btn, bind, open, lists, cnt };
})();
