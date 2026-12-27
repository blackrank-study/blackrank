/* 画面の切りかえと、ゲーム共通の小さな部品 */
(function () {
  const $ = s => document.querySelector(s);
  const app = $("#gapp"), fx = $("#fx"), toastEl = $("#toast"), SCREENS = {};
  const GAMES = ["verb", "emaki", "pagoda", "kakita", "keigo", "bridge", "p24", "genso", "chizu", "sushiki"];
  let route = "", toastT = 0;
  const bg = document.createElement("div"); bg.id = "gmBg"; bg.setAttribute("aria-hidden", "true"); bg.innerHTML = "<i></i>"; document.body.insertBefore(bg, document.body.firstChild);

  // opt.keep：同じ画面を描きなおすだけ（位置を動かさない）
  function go(r, arg, opt) {
    opt = opt || {};
    if (r === "lesson" && !BR.hasSess() || r === "result" && !BR.hasRes()) r = "home";
    if (!SCREENS[r]) r = "home";
    
    if (route === "lesson" || route === "cards") BR.leaveLesson();
    askClose(); holdOff();
    const y = scrollY;
    route = r;
    document.body.dataset.route = r;
    // 表紙・都の地図・ゲームの中のほかは、黒い画面の見た目（css/kuro.css）
    document.body.classList.toggle("kr", !["cover", "games"].includes(r) && !GAMES.includes(r));
    app.classList.toggle("full", GAMES.includes(r) || ["lesson", "result", "cards", "card"].includes(r));
    const fn = SCREENS[r];
    app.innerHTML = `<div class="screen${opt.back ? " back" : ""}">${fn.html(arg)}</div>`;
    fn.bind && fn.bind(app.firstElementChild, arg);
    BR.nav(r);
    if (GAMES.includes(r) && Store.s.last !== r) { Store.s.last = r; Store.save(); }
    if (!opt.keep && location.hash.slice(1) !== r) location.hash = r;
    window.scrollTo(0, opt.keep ? y : 0);
  }
  // 端末の「もどる」でも前の画面へ戻れるように
  addEventListener("hashchange", () => { if (!window.GON) return; const h = location.hash.slice(1); if (h !== route) go(h, null, { back: true }); });

  function toast(msg, ms) { toastEl.textContent = msg; toastEl.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("show"), ms || 2200); }
  function sparks(x, y, color, n) {
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    for (let i = 0; i < (n || 18); i++) {
      const d = document.createElement("i"); d.className = "spark";
      d.style.left = x + "px"; d.style.top = y + "px"; d.style.background = color || "var(--ok)"; fx.appendChild(d);
      const a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 110;
      d.animate([{ transform: "translate(-50%,-50%) scale(1) rotate(0)", opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r}px), calc(-50% + ${Math.sin(a) * r - 30}px)) scale(.3) rotate(${Math.random() * 360}deg)`, opacity: 0 }], { duration: 650 + Math.random() * 350, easing: "cubic-bezier(.2,.8,.2,1)" }).onfinish = () => d.remove();
    }
  }
  function countUp(el, to, dur, tick) {
    const t0 = performance.now(); let last = -1, n = 0;
    const step = t => {
      const p = Math.min(1, (t - t0) / dur), v = Math.round(to * (1 - Math.pow(1 - p, 3)));
      el.textContent = v.toLocaleString("ja-JP");
      if (tick && v !== last && v % Math.max(1, Math.round(to / 12)) === 0) SFX.play("coinUp", n++);
      last = v;
      if (p < 1) requestAnimationFrame(step); else if (tick && to > 0) SFX.play("chord");
    };
    requestAnimationFrame(step);
  }
  /* 最初の画面：絵・短い1文・「はじめる」。くわしい遊び方は押したら開く
     id 遊びの名前（絵のクラス）・cls・ttl 題・pic 絵の中身・lead 1文・go ボタン・best 自己ベスト・how 遊び方（配列）・h2,more ほかの出し方 */
  const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width="22" height="22"><path d="M15 5l-7 7 7 7"/></svg>';
  function face(o) {
    return `<div class="gm fc ${o.cls}">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="地図へもどる">${BACK}<span>地図</span></button><div class="gm-ttl">${o.ttl}</div></div>
      <div class="fc-pic fc-${o.id}">${o.pic}</div>
      <p class="fc-lead">${o.lead}</p>
      ${o.go}${o.sub || ""}
      ${o.best ? `<div class="fc-best">${o.best}</div>` : ""}
      <details class="sk-more"><summary>くわしい遊び方</summary><ol class="sk-steps">${o.how.map(t => `<li>${t}</li>`).join("")}</ol>${o.note ? `<div class="sk-note">${o.note}</div>` : ""}</details>
      ${o.more ? `<h2 class="fc-h2">${o.h2}</h2>${o.more}` : ""}
    </div>`;
  }
  /* 遊びの時計。印を見せている間や「やめますか？」の間は止まる（hold で止め、release で動かす） */
  let lost = 0, heldAt = 0, holds = 0;
  const now = () => (holds ? heldAt : performance.now()) - lost;
  function hold() { if (!holds++) heldAt = performance.now(); }
  function release() { if (holds && !--holds) lost += performance.now() - heldAt; }
  function holdOff() { if (holds) { holds = 1; release(); } }
  /* 遊んでいる途中の「やめる」は、まちがって消えないように一度聞く */
  let ask = null;
  function askClose() { if (!ask) return; ask.remove(); ask = null; removeEventListener("keydown", askKey, true); }
  function askKey(e) { if (e.key === "Escape") { e.preventDefault(); ask.querySelector(".ask-no").click(); } e.stopImmediatePropagation(); }
  addEventListener("click", e => {
    const b = e.target.closest && e.target.closest(".gm-x[data-quit]"); if (!b || ask || b.closest(".gm.over")) return;
    e.stopPropagation(); e.preventDefault(); hold(); SFX.play("tap");
    ask = document.createElement("div"); ask.className = "ask"; ask.setAttribute("role", "dialog"); ask.setAttribute("aria-modal", "true"); ask.setAttribute("aria-labelledby", "askT");
    ask.innerHTML = '<div class="ask-in"><b id="askT">やめますか？</b><p>この回の記録は残りません。</p><div class="ask-b"><button class="btn dark ask-no">つづける</button><button class="btn ask-yes">やめる</button></div></div>';
    document.body.appendChild(ask);
    ask.querySelector(".ask-no").onclick = () => { askClose(); release(); };
    ask.querySelector(".ask-yes").onclick = () => { askClose(); b.onclick && b.onclick(); };
    addEventListener("keydown", askKey, true); ask.querySelector(".ask-no").focus();
  }, true);
  /* 書いた字の判定の印。正は字の上に朱の印、誤は自分の字とお手本を左右に並べて「つぎへ」 */
  function seal(ok) { return `<svg class="seal ${ok ? "ok" : "ng"}" viewBox="0 0 100 100" role="img" aria-label="${ok ? "正解" : "まちがい"}"><rect x="5" y="5" width="90" height="90" rx="13"/><rect x="12" y="12" width="76" height="76" rx="8"/><text x="50" y="72" text-anchor="middle">${ok ? "正" : "誤"}</text></svg>`; }
  function judge(box, ok, ch, next) {
    box.className = "jd " + (ok ? "ok" : "ng");
    if (ok) { box.innerHTML = seal(true); return; }
    const cv = box.parentElement.querySelector("canvas.kp-ink");
    box.innerHTML = `<div class="jd-2"><figure><div class="jd-k"><img src="${cv.toDataURL()}" alt="自分が書いた字">${seal(false)}</div><figcaption>あなたの字</figcaption></figure><figure><div class="jd-k">${Kaki.mini(ch)}</div><figcaption>お手本</figcaption></figure></div>`;
    // 下の「できた」の場所を「つぎへ」に入れかえる
    const bs = box.closest(".gm").querySelector(".kt-btns"); bs.classList.add("done"); bs.insertAdjacentHTML("beforeend", '<button class="btn jd-n">つぎへ</button>');
    bs.querySelector(".jd-n").onclick = () => { SFX.play("tap"); next(); };
  }
  const judgeOff = box => { box.className = "jd"; box.innerHTML = ""; const n = box.closest(".gm").querySelector(".jd-n"); if (n) { n.parentElement.classList.remove("done"); n.remove(); } };
  /* 学年えらび（書き取り・熟語ブリッジ）。えらんだ学年は覚えておき、「はじめる」はその学年で始まる */
  const GR = [[1, "中1"], [2, "中2"], [3, "中3"], [0, "全部"]], grNm = g => GR.find(x => x[0] === g)[1];
  const grades = (cur, best) => `<div class="gr-4" role="radiogroup" aria-label="学年">${GR.map(([g, nm]) => `<button class="gr-b${g === cur ? " on" : ""}" role="radio" aria-checked="${g === cur}" data-gr="${g}"><b>${nm}</b><small>${best(g)}</small></button>`).join("")}</div>`;
  const gradeBind = (r, id) => r.querySelectorAll("[data-gr]").forEach(b => b.onclick = () => { SFX.play("tap"); Store.s.games[id].gr = +b.dataset.gr; Store.save(); go(id, null, { keep: true }); });
  const goBtn = (attr, sub) => `<button class="btn fc-go" ${attr}><span>はじめる${sub ? `<small>${sub}</small>` : ""}</span></button>`;
  // 結果の上にのせる遊びの絵と、「10問中 9問 正解」の書き方
  const resPic = id => `<img class="rs-pic" src="img/games/mr_${id}.webp" alt="" width="192" height="192">`;
  const resNum = (pre, n, post, id) => `<span class="rs-n"><small>${pre}</small><b${id ? ` id="${id}"` : ""}>${n}</b><small>${post}</small></span>`;
  window.BR = { grNm, grades, gradeBind, now, hold, release, judge, judgeOff, SCREENS, GAMES, go, toast, sparks, countUp, face, goBtn, resPic, resNum, start() { const s = Store.s.set; BR.daily(); SFX.set(s); const h = location.hash.slice(1); go(SCREENS[h] ? h : "home", null, { keep: true }); Data.load().then(() => { if (app.querySelector(".pg-intro,.kt-intro,.bz-intro")) go(route, null, { keep: true }); }).catch(() => toast("問題を読みこめませんでした。電波のある所で開き直してください", 4000)); } };
})();
