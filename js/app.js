/* BLACK RANK 画面 */
(function () {
  const C = window.BR_CONFIG;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const app = $("#app"), nav = $("#nav"), sheet = $("#sheet"), kbd = $("#kbd"), modal = $("#modal"), toastEl = $("#toast"), fx = $("#fx");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = n => Number(n).toLocaleString("ja-JP");
  const RANKS = C.RANKS;
  const ANG = { b: "① 基本", o: "② 応用", h: "③ ひとひねり", k: "④ 形を変える" };
  const LVN = { 1: "基本", 2: "標準", 3: "応用", 4: "C問題形式" };
  // 理科・社会は C問題がないので Lv4 は「入試形式」
  const lvn = (lv, unit) => { const sj = (Engine.data.units.find(u => u.id === unit) || {}).subject; return lv === 4 && ["sci", "soc"].includes(sj) ? "入試形式" : lv === 4 && sj === "kanken" ? "難しい字" : LVN[lv]; };
  // 教科（open: 使える教科）
  const SUBJ = [
    { id: "math", name: "数学", en: "MATH ・ 東京書籍", open: true },
    { id: "eng", name: "英語", en: "ENGLISH ・ 中2＋英検準2級", open: true },
    { id: "sci", name: "理科", en: "SCIENCE ・ 啓林館", open: true },
    { id: "soc", name: "社会", en: "SOCIAL ・ 帝国書院", open: true },
    { id: "jpn", name: "国語", en: "JAPANESE ・ 三省堂", open: true }
  ];
  const curSubj = () => SUBJ.find(x => x.id === (S.settings.subj || "math")) || SUBJ[0];
  const subjTabs = () => `<div class="tabs" role="tablist">${SUBJ.map(x => x.open
    ? `<button class="tab${x.id === curSubj().id ? " on" : ""}" role="tab" aria-selected="${x.id === curSubj().id}" data-subj="${x.id}">${x.name}</button>`
    : `<button class="tab lock" role="tab" aria-disabled="true" data-lock="${x.name}">${IC.lock}${x.name}</button>`).join("")}</div>`;
  const bindTabs = (r, scr) => $$("[data-subj]", r).forEach(b => b.onclick = () => {
    if (S.settings.subj === b.dataset.subj) return;
    S.settings.subj = b.dataset.subj; Store.save(); go(scr);
  });
  const IC = {
    bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/></svg>',
    map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    gem: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M6 3h12l4 6-10 12L2 9zM2 9h20M9 3l3 18M15 3l-3 18"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5l1.6 2.6 3-.6.9 2.9 2.8 1.2-.8 2.9 1.9 2.4-2.2 2 .3 3-3 .5-1.5 2.6-2.7-1.3-2.7 1.3-1.5-2.6-3-.5.3-3-2.2-2 1.9-2.4-.8-2.9 2.8-1.2.9-2.9 3 .6z"/></svg>',
    flame: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3-1-3 0-6 1-9.5z"/></svg>',
    pt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l8 10-8 10-8-10z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10" stroke-width="2.2"/><path d="M7 12.5l3.2 3.2L17 9"/></svg>',
    ng: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><circle cx="12" cy="12" r="10" stroke-width="2.2"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>',
    gate: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M2 7.5h20l-3-3.5H5zM4.5 12h15l-2-2.5h-11zM6 12v9M18 12v9M10 12v9M14 12v9M12 4V2.5"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    bulb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z"/></svg>',
    redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v5h5"/></svg>',
    del: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M9 5h11v14H9l-6-7z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5" stroke-linecap="round"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H3v2a4 4 0 0 0 4 4M17 6h4v2a4 4 0 0 1-4 4M12 14v4M8 21h8M9 18h6"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M7 18a5 5 0 0 1-.6-10A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"/></svg>',
    ticket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z"/><path d="M14 7v10" stroke-dasharray="2 2"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>',
    medal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M8 2h8l-2 7h-4zM12 22a6 6 0 1 0 0-12 6 6 0 0 0 0 12z"/><path d="M12 13.5l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z" fill="currentColor" stroke="none"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7"/></svg>',
    oni: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 2.5l1.3 4.6M16.5 2.5l-1.3 4.6M4.5 13.5a7.5 7.5 0 0 0 15 0c0-3.2-1.6-5.6-3.6-6.6H8.1c-2 1-3.6 3.4-3.6 6.6z"/><path d="M8 11.6l2.4 1.1M16 11.6l-2.4 1.1M9 16.6h6M10.4 16.6v1.5M13.6 16.6v1.5"/></svg>',
    phones: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4.5" height="7" rx="1.6"/><rect x="16.5" y="14" width="4.5" height="7" rx="1.6"/></svg>',
    timer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 10v3.8l2.6 1.8M9.5 2.5h5"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z"/></svg>',
    heartF: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.5s-8.6-5-8.6-11A5.1 5.1 0 0 1 12 6a5.1 5.1 0 0 1 8.6 3.5c0 6-8.6 11-8.6 11z"/></svg>',
    heartX: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z"/><path d="M12.6 7.6l-2 3.6 3 1.8-1.8 3.4"/></svg>',
    pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1.2-4.6L15.6 5a2.1 2.1 0 0 1 3 3L8.2 18.4zM13.6 7l3 3"/></svg>',
    ear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 9.5a5.5 5.5 0 0 1 11 0c0 3.2-3 4.2-3 7.2a3 3 0 0 1-5.6 1.4"/><path d="M9.8 10a2.2 2.2 0 0 1 4.4 0c0 1.3-1.2 1.8-1.7 2.8"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/></svg>',
    speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L13 5v14l-5.5-4.5H4z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.6 7.6 0 0 1 0 11"/></svg>',
    turtle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 16.5a8 7.5 0 0 1 16 0z"/><path d="M8 9.6l1.6 6.9M13 9.6l-1.6 6.9M18.2 13.2h1.6a2 2 0 1 0-1-3.7M5.5 16.5v2.6M15.5 16.5v2.6"/></svg>',
    ask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9.5L5 20v-4H4z"/><path d="M12 8v5M9.5 10.5h5"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8zM18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.6"/><circle cx="12" cy="16.8" r=".4" fill="currentColor"/></svg>'
  };

  /* 文の中に入れるアイコン（絵文字のかわり）。cls: gold / beni / ok / sub */
  const I = (name, cls) => IC[name].replace("<svg", `<svg class="ico ${cls || ""}" aria-hidden="true"`);

  /* ---------- 共通 ---------- */
  let S, route = "home", routeArg = null, sess = null, cur = null, lessonState = null;
  function toast(msg, ms) {
    toastEl.textContent = msg; toastEl.classList.add("show");
    clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.classList.remove("show"), ms || 2200);
  }
  function openModal(html, onBind) {
    modal.innerHTML = `<div class="box">${html}</div>`;
    modal.classList.add("show");
    modal.onclick = e => { if (e.target === modal) closeModal(); };
    onBind && onBind(modal.firstElementChild);
  }
  function closeModal() { modal.classList.remove("show"); modal.innerHTML = ""; }
  function confirmBox(title, text, okLabel, onOk, danger, cancelLabel) {
    openModal(`<h3>${title}</h3><p class="sub" style="margin:0 0 18px;font-size:15px">${text}</p>
      <div class="stack"><button class="btn ${danger ? "ng" : ""}" data-ok>${okLabel}</button><button class="btn dark" data-cancel>${cancelLabel || "やめる"}</button></div>`, b => {
      $("[data-ok]", b).onclick = () => { closeModal(); onOk(); };
      $("[data-cancel]", b).onclick = closeModal;
    });
  }
  function bindPress(root) {
    // v1.55.0 押したときの見た目はCSS（:active）だけ。画面を移るだけのボタンは無音・振動なし（Appleのやり方：音と振動は大事な場面だけ）
  }
  function sparks(x, y, color, n) {
    for (let i = 0; i < (n || 18); i++) {
      const d = document.createElement("i");
      d.className = "spark";
      d.style.left = x + "px"; d.style.top = y + "px"; d.style.background = color || "var(--ok)";
      fx.appendChild(d);
      const a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 110;
      d.animate([{ transform: "translate(-50%,-50%) scale(1) rotate(0)", opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * r}px), calc(-50% + ${Math.sin(a) * r - 30}px)) scale(.3) rotate(${Math.random() * 360}deg)`, opacity: 0 }],
        { duration: 650 + Math.random() * 350, easing: "cubic-bezier(.2,.8,.2,1)" }).onfinish = () => d.remove();
    }
  }
  function flash(color) {
    const f = document.createElement("div"); f.className = "flash"; f.style.background = color;
    document.body.appendChild(f); setTimeout(() => f.remove(), 600);
  }
  function countUp(el, to, dur, tick) {
    const from = 0, t0 = performance.now(); let last = -1, n = 0;
    const step = t => {
      const p = Math.min(1, (t - t0) / dur), v = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      el.textContent = fmt(v);
      if (tick && v !== last && v % Math.max(1, Math.round(to / 12)) === 0) SFX.play("coinUp", n++);
      last = v;
      if (p < 1) requestAnimationFrame(step);
      else if (tick && to > 0) SFX.play("chord");
    };
    requestAnimationFrame(step);
  }
  function ring(p, size) {
    const r = 23, c = 2 * Math.PI * r;
    return `<svg viewBox="0 0 54 54" width="${size || 54}" height="${size || 54}"><circle cx="27" cy="27" r="${r}" fill="none" stroke="#22222b" stroke-width="5"/><circle cx="27" cy="27" r="${r}" fill="none" stroke="${p >= 1 ? "var(--ok)" : "var(--ink)"}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${c * p} ${c}"/></svg>`;
  }

  /* ---------- 画面きりかえ ---------- */
  const NAV = [["home", "ホーム", IC.home], ["map", "マップ", IC.map], ["shop", "ショップ", IC.bag], ["rank", "ランク", IC.gem]];
  function renderNav() {
    const pend = S.redeems.some(r => r.status === "pending");
    nav.innerHTML = `<div class="in">${NAV.map(([id, l, ic]) => `<button data-go="${id}" class="${route === id || (route === "unit" && id === "map") || (id === "home" && ["weak", "eiken", "kanken", "ekw"].includes(route)) ? "on" : ""}" aria-label="${l}">${ic}<span>${l}</span>${id === "shop" && pend ? '<i class="dot"></i>' : ""}</button>`).join("")}</div>`;
    $$("[data-go]", nav).forEach(b => b.onclick = () => go(b.dataset.go));
    bindPress(nav);
  }
  const GMW = ["games", "gabout", "verb", "emaki", "pagoda", "kakita", "keigo", "bridge", "p24", "genso", "chizu", "sushiki"];
  // link の media や disabled を変えると、iPhone の Safari は見た目のファイルを読みなおし、その間は大きさをはかれない（都の地図がくずれた）。
  // 読みこみずみの中身（sheet）の側を切りかえると、その場で効く
  function cssOn(id, on) { const s = $("#" + id).sheet; if (s) s.media.mediaText = on ? "all" : "not all"; return !!s; }
  function go(r, arg, opt) {
    opt = opt || {};
    if (r !== "lesson") { hideKbd(); hideSheet(); }
    if (r === "home" || r === "shop" || r === "rank") Engine.rollover();
    const back = opt.back;
    route = r; routeArg = arg;
    document.body.dataset.route = r; // v1.45.0 ゲームごとの世界（背景）
    // v1.58.0 遊びの画面の間は、見た目のファイルを css/app.css から css/play.css へ丸ごと切りかえる（レッスンの見た目とまざらない）
    const gmw = GMW.includes(r);
    document.body.classList.toggle("gmw", gmw);
    if (!cssOn("cssPlay", gmw)) $("#cssPlay").addEventListener("load", () => { if (route === r) go(r, arg, opt); }, { once: true });
    else cssOn("cssApp", !gmw);
    const full = ["lesson", "result", "parent", "welcome", "cards", "dojo", "ekwr"].includes(r) || gmw;
    nav.classList.toggle("off", full);
    app.classList.toggle("full", full);
    const fn = SCREENS[r] || SCREENS.home;
    app.innerHTML = `<div class="screen${back ? " back" : ""}">${fn.html(arg)}</div>`;
    fn.bind && fn.bind(app.firstElementChild, arg);
    bindPress(app);
    if (!full) renderNav();
    window.scrollTo(0, 0);
    if (r !== "lesson") maybeUpdate();
  }

  /* ---------- ヘッダー ---------- */
  // ロゴ：ふだんは月の金でしずかに光る。休んで宝石にヒビが入っているときだけグリッチ
  function header() {
    const w = Engine.wallet(), st = Engine.streak(), bad = Engine.decayState() !== "ok";
    return `<div class="hdr"><div class="logo ${bad ? "glitch" : "moonlit"}" data-text="BLACK RANK">BLACK RANK</div>
      <div class="pills"><span class="pill${st ? " hot" : ""}" aria-label="連続${st}日">${IC.flame.replace("<svg", `<svg style="color:${st ? "var(--gold)" : "var(--mute)"}"`)}<span>${st}</span></span>
      <span class="pill" aria-label="${w.balance}ポイント">${IC.pt.replace("<svg", '<svg style="color:var(--gold)"')}<span>${fmt(w.balance)}</span></span></div></div>`;
  }

  /* ---------- 月丸（ホームのひとこと） ---------- */
  // 場面で表情とセリフが変わる。上から順に当てはまったものを使う
  function tsukimaru() {
    const ds = Engine.decayState(), n = Engine.idleDays(), q = Engine.quota(), st = S.streak.n;
    const met = q.met, nm = nextMilestone(st);
    const uid = Engine.autoUnit(), u = Engine.data.units.find(x => x.id === uid), un = u ? u.name : "";
    const h = new Date().getHours();
    if (ds === "down" || ds === "glitch") return ["sad", `${n}日ぶり…さみしかった。<br>1問だけでもやろ`];
    if (ds === "crack") return ["surprised", "宝石にヒビ！<br>1問解けば直るよ"];
    if (met && q.unlimited) return ["joy", "テスト前モード！<br>解くほどポイント"];
    if (met) return [h >= 21 ? "sleepy" : "happy", h >= 21 ? "今日のぶんはOK。<br>おやすみ" : "ノルマ達成！<br>えらすぎる"];
    if (q.unlimited) return ["think", "テスト前モード。<br>何回でもポイント"];
    if (h >= 22 || h < 5) return ["sleepy", "もう遅いよ。<br>1レッスンだけやって寝よ"];
    if (st && nm && nm - st === 1) return ["joy", `あと1日で${nm}日！<br>ボーナス +${C.MILESTONES[nm]}pt`];
    if (st && h >= 19) return ["think", `連続${st}日、<br>今日もつなごう`];
    if (q.done > 0 && q.done < q.lessons) return ["happy", `いいね、あと${Math.max(0, q.lessons - q.done)}回。<br>この調子`];
    if (h < 11) return ["normal", `おはよう。<br>今日は「${un}」から`];
    return ["normal", `今日は「${un}」、<br>${q.size}問いこう`];
  }

  /* ---------- 主役：宝石＋月丸 ---------- */
  function heroCard() {
    const ds = Engine.decayState(), p = Engine.power(), r = S.rank, next = RANKS[r + 1];
    const n = Engine.idleDays();
    const tag = ds === "crack" ? `${n}日休んでヒビが入った` : ds === "glitch" ? `${n}日休んでグリッチ中` : ds === "down" ? `${n}日休んでランクダウン` : "";
    const [face, line] = tsukimaru();
    const pc = Math.round(p * 100), jp = ["水晶", "柘榴石", "黄玉", "翠玉", "青玉", "金剛石", "春日"][r] || "";
    // v1.54.0 ランクは黒い会員カード。宝石の色だけが差し色（--rk）、ふちと文字の一部が金
    return `<section class="hero rc" aria-label="ランクと月丸" style="--rk:${(window.GEM_COLOR || [])[r] || "#cfd0d8"}">
      <div class="rc-card${ds !== "ok" ? " bad" : ""}"><i class="rc-fr"></i><i class="rc-sh"></i>
        <div class="rc-lab en">RANK CARD ・ 偏差値 ${RANKS[r].dev}</div>
        <div class="rc-gem"><i class="halo"></i>${GEM(r, { crack: ds !== "ok", cls: "float" })}</div>
        <div class="rc-name">${RANKS[r].id}</div>
        <div class="rc-jp">${jp}</div>
        <div class="rc-bot"><div class="meter"><i style="width:${pc}%"></i></div>
          <div class="rc-sub"><span>${next ? `${next.id} 昇格戦まで` : "最高ランク"}</span><span class="num">${next ? pc + "%" : ""}</span></div></div>
        ${tag ? `<div class="state-tag">${tag}</div>` : ""}
      </div>
      <div class="hero-cat rc-say"><img class="chara cat ${face}" src="img/chara/cat_${face}.webp" alt="月丸" width="120" height="146"><div class="bubble">${line}</div></div>
    </section>`;
  }
  /* ---------- ホーム ---------- */
  const SCREENS = {};
  SCREENS.home = {
    html() {
      const q = Engine.quota(), due = Engine.dueList(curSubj().id).length, t = Engine.today();
      const dots = Array.from({ length: q.lessons }, (_, i) => `<i class="${i < q.done ? "on" : ""}"></i>`).join("");
      const met = q.met && !q.unlimited;
      const days = ["日", "月", "火", "水", "木", "金", "土"];
      const wk = Array.from({ length: 7 }, (_, i) => { const ds = Engine.addDays(t, i - 6); const [y, m, d] = ds.split("-").map(Number); const dt = new Date(y, m - 1, d); const done = Engine.isMet(ds), frz = Engine.isFrozen(ds); return `<div class="${done ? "done" : frz ? "frz" : ""}${i === 6 ? " today" : ""}"><b>${done ? IC.check.replace("<svg", '<svg width="14" height="14"') : frz ? IC.moon : d}</b>${days[dt.getDay()]}</div>`; }).join("");
      const uid = Engine.autoUnit(), u = Engine.data.units.find(x => x.id === uid), us = Engine.unitStats(uid);
      const weakN = weakList().filter(x => x.weak).length;
      const chev = IC.back.replace("<svg", '<svg width="18" height="18" class="chev"');
      return `${header()}<div class="stack">
        ${heroCard()}
        <div class="card lesson-card">
          <div class="row between"><div><div class="k">TODAY</div><h2>${met ? "今日のノルマ達成！" : q.unlimited ? "テスト前モード" : "今日のレッスン"}</h2></div>
          <div class="num lc-count">${q.unlimited ? "∞" : `${Math.min(q.done, q.lessons)}<small>/${q.lessons}</small>`}</div></div>
          ${q.unlimited ? '<p class="sub" style="margin:6px 0 12px;font-size:13px">テスト前なので、何回でもポイントがもらえます</p>' : `<div class="quota-dots">${dots}</div>`}
          ${subjTabs()}
          <div class="lc-next"><span class="sj-dot sj-${curSubj().id}"></span><div class="grow"><div class="nm">${u.name}</div><div class="ds num">Lv${us.lv} ${lvn(us.lv, uid)} ・ ${q.size}問</div></div><span class="ds">おまかせ</span></div>
          <button class="btn" id="start"><span class="sheen"></span>${IC.play}${!met ? "レッスンをはじめる" : Engine.canEarn(uid) ? "ボーナスレッスン ＋pt" : "おかわり練習（ポイントなし）"}</button>
        </div>
        ${installHint()}
        ${statsRow()}
        <div class="sec-title"><b>MORE</b><span>ほかの練習</span></div>
        <div class="card flat more-list">
          <button class="more" id="weakGo"><i class="mi ng">${IC.target}</i><div class="grow"><div class="nm">ニガテ特訓</div><div class="ds">${weakN ? `ニガテが ${weakN}こ。選んで集中練習` : "テーマを選んで集中練習"}</div></div>${chev}</button>
          <button class="more" id="gmGo"><i class="mi gmi">${IC.sparkle}</i><div class="grow"><div class="nm">勉強ゲーム</div><div class="ds">都の地図から10本。年表・不規則動詞・五重塔・書き取り・敬語・熟語・24・数式・元素・地図</div></div>${chev}</button>
          <button class="more" id="ekGo"><i class="mi kk">${IC.gate}</i><div class="grow"><div class="nm">英検の門</div><div class="ds">${ekHomeLine()}</div></div>${chev}</button>
          <button class="more" id="kkGo"><i class="mi kk">${IC.gate}</i><div class="grow"><div class="nm">漢検の門</div><div class="ds">${kkHomeLine()}</div></div>${chev}</button>
          ${due ? `<button class="more" id="review"><i class="mi">${IC.redo}<b class="num">${due}</b></i><div class="grow"><div class="nm">出し直しの問題</div><div class="ds">前にまちがえた問題が ${due}問${(() => { const ru = Engine.reviewUnit(curSubj().id), uu = Engine.data.units.find(x => x.id === ru); return uu ? "。まずは「" + uu.name + "」から" : ""; })()}</div></div>${chev}</button>` : ""}
        </div>
        ${questCard()}
        <div class="sec-title"><b>THIS WEEK</b><span>${IC.check.replace("<svg", '<svg width="11" height="11" style="vertical-align:-1px"')} ノルマ達成　${IC.moon.replace("<svg", '<svg width="11" height="11" style="vertical-align:-1px"')} おやすみ</span></div>
        <div class="card flat"><div class="week">${wk}</div></div>
        <p class="note" style="text-align:center;margin:4px 0 0">v${C.APP_VERSION}<br><small style="opacity:.7">書き順データ：<a href="https://kanjivg.tagaini.net" target="_blank" rel="noopener" style="color:inherit">KanjiVG</a>（CC BY-SA 3.0）</small></p>
      </div>`;
    },
    bind(r) {
      $("#start", r).onclick = () => startLesson();
      $("#weakGo", r).onclick = () => go("weak");
      $("#kkGo", r).onclick = () => go("kanken");
      $("#ekGo", r).onclick = () => go("eiken");
      $("#gmGo", r).onclick = () => go("games");
      const rv = $("#review", r); if (rv) rv.onclick = () => startLesson(null, { reviewOnly: true });
      $$("[data-lock]", r).forEach(b => b.onclick = () => { SFX.play("glitch"); toast(b.dataset.lock + "は準備中です"); });
      bindTabs(r, "home");
      const tk = $("#tkGo", r); if (tk) tk.onclick = () => go("shop");
      const ih = $("#ihClose", r); if (ih) ih.onclick = () => { localStorage.setItem("br.ih", "1"); ih.closest(".card").remove(); };
      const cat = $(".hero-cat", r); if (cat) cat.onclick = () => { cat.classList.remove("hop"); void cat.offsetWidth; cat.classList.add("hop"); SFX.play("pick"); };
    }
  };
  // 3つの数字：連続記録・エナジー・おやすみチケット
  function statsRow() {
    const n = S.streak.n, nm = nextMilestone(n), met = Engine.quota().met;
    const E = S.energy, mx = C.ENERGY.max, full = E.n >= mx, tk = S.tickets.have;
    return `<div class="stats">
      <div class="stat${n ? " on" : ""}"><i class="si">${IC.flame}</i><b class="num">${n}<small>日</small></b><span>${met ? "今日はOK" : nm ? `あと${nm - n}日で+${C.MILESTONES[nm]}pt` : "連続記録"}</span></div>
      <div class="stat${full ? " full" : ""}"><i class="si">${IC.bolt}</i><b class="num">${Math.min(E.n, mx)}<small>/${mx}</small></b><div class="meter${full ? " ok" : ""}"><i style="width:${Math.min(100, E.n / mx * 100)}%"></i></div><span>${full ? `次は ×${C.ENERGY.boost}` : "エナジー"}</span></div>
      <button class="stat" id="tkGo" aria-label="おやすみチケット ${tk}枚"><i class="si tk">${Array.from({ length: C.TICKET.max }, (_, i) => `<em class="${i < tk ? "on" : ""}">${IC.ticket}</em>`).join("")}</i><b class="num">${tk}<small>枚</small></b><span>おやすみ券</span></button>
    </div>`;
  }
  // ニガテ特訓：いまの教科のテーマ（ニガテ→正解率の低い順→まだ解いていない）
  function weakList() {
    const sj = curSubj().id, units = Engine.data.units.filter(u => u.status === "open" && (u.subject || "math") === sj).map(u => u.id);
    return Engine.themeStats().filter(b => units.includes(b.unit))
      .map(b => Object.assign(b, { weak: b.tries >= 3 && b.rate < 0.8 }))
      .sort((a, b) => (b.weak - a.weak) || ((a.rate === null) - (b.rate === null)) || ((a.rate || 0) - (b.rate || 0)));
  }
  function nextMilestone(n) { return Object.keys(C.MILESTONES).map(Number).find(m => m > n); }
  function questCard() {
    Engine.ensureQuests(Engine.today());
    const Q = S.quests; if (!Q) return "";
    const ym = Engine.today().slice(0, 7), md = S.questDays[ym] || 0, got = S.badges.includes(ym);
    return `<div class="card quest-card${Q.cleared ? " clear" : ""}"><div class="row between"><div><div class="k">DAILY QUEST</div><h2>${Q.cleared ? "クエストぜんぶクリア！" : "今日のクエスト"}</h2></div><span class="badge ${Q.cleared ? "w" : "o"} num">${Q.cleared ? "+" + C.QUEST.bonus + "pt 獲得" : "ぜんぶで +" + C.QUEST.bonus + "pt"}</span></div>
      <div class="qs-list">${Q.list.map(x => `<div class="qs${x.done ? " done" : ""}"><i>${x.done ? IC.check : ""}</i><span class="grow">${x.name}</span><b class="num">${x.prog}/${x.goal}</b></div>`).join("")}</div>
      <div class="qs-month"><span>${got ? IC.medal.replace("<svg", '<svg width="16" height="16"') + " 今月のバッジ獲得！" : `今月 ${md}/${C.QUEST.badgeDays}日 クリアでバッジ`}</span><div class="meter ok"><i style="width:${Math.min(100, md / C.QUEST.badgeDays * 100)}%"></i></div></div></div>`;
  }
  function installHint() {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
    if (standalone || localStorage.getItem("br.ih")) return "";
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    return `<div class="card flat" style="border-style:dashed"><div class="row between"><div class="k">INSTALL</div><button class="icon-btn" id="ihClose" aria-label="閉じる" style="width:44px;height:44px;margin:-12px -12px -12px 0">${IC.x}</button></div>
      <p style="margin:4px 0 0;font-size:14px;line-height:1.7">ホーム画面に追加すると、アプリのように全画面で使えて、電波がなくても解けます。<br><span class="sub">${ios ? `Safari の ${IC.share.replace("<svg", '<svg width="16" height="16" style="vertical-align:-3px"')} 共有 →「ホーム画面に追加」` : "ブラウザのメニュー →「ホーム画面に追加」"}</span></p></div>`;
  }

  /* ---------- ニガテ特訓 ---------- */
  SCREENS.weak = {
    html() {
      const list = weakList();
      return `<div class="hdr"><button class="icon-btn" id="back" aria-label="もどる">${IC.back}</button><div style="font-weight:900;font-size:18px">ニガテ特訓</div><span style="width:44px"></span></div>
        <div style="margin-bottom:14px">${subjTabs()}</div>
        <p class="sub" style="margin:0 0 12px;font-size:13px">テーマを選ぶと、そのテーマの問題だけで練習します</p>
        <div class="stack" style="gap:10px">${list.map(b => {
          const pct = b.rate === null ? "−" : Math.round(b.rate * 100) + "%", pt = Engine.isMet(Engine.today()) && Engine.canEarn(b.unit);
          return `<button class="unit${b.weak ? " weak-on" : ""}" data-th="${esc(b.k)}" data-u="${b.unit}"><div class="ring">${b.rate === null ? ring(0) : ring(b.rate)}<b>${pct}</b></div>
            <div class="grow"><div class="nm">${b.k}</div><div class="ds">${b.unitName} ・ ${b.n}問${b.tries ? ` ・ ${b.tries}回解いた` : " ・ まだ解いていない"}</div></div>
            ${pt ? '<span class="badge o">pt</span>' : ""}${b.weak ? '<span class="badge w">ニガテ</span>' : ""}</button>`;
        }).join("") || '<div class="empty">まだテーマがありません</div>'}</div>`;
    },
    bind(r) {
      $("#back", r).onclick = () => go("home", null, { back: true });
      bindTabs(r, "weak");
      $$("[data-lock]", r).forEach(b => b.onclick = () => { SFX.play("glitch"); toast(b.dataset.lock + "は準備中です"); });
      $$("[data-th]", r).forEach(b => b.onclick = () => startLesson(b.dataset.u, { theme: b.dataset.th }));
    }
  };

  /* ---------- マップ（v1.16.0 縦の一本道） ---------- */
  // 上が中1 → 下へ進む。終わった島＝金、いまここ＝紅（月丸が横にすわる）、まだ＝暗い、準備中＝鍵
  const ZIG = [0, 56, 84, 56, 0, -56, -84, -56];
  function mapNodes(sj, only) {
    const units = Engine.data.units.filter(u => (u.subject || "math") === sj && (!only || only(u))), out = [];
    let cur = null, n = 0, lastStage = null;
    units.forEach(u => {
      if (u.stage !== lastStage) { out.push({ band: u.stage }); lastStage = u.stage; }
      const open = u.status === "open", us = open ? Engine.unitStats(u.id) : null, p = us && us.total ? us.mastered / us.total : 0;
      const st = !open ? "soon" : p >= 1 ? "done" : "open";
      const node = { u, us, p, st, x: ZIG[n++ % ZIG.length] };
      if (st === "open" && !cur) { node.st = "cur"; cur = node; }
      out.push(node);
      if (open && u.id === C.BOSS.unit) out.push({ sp: "boss", x: ZIG[n++ % ZIG.length] });
      if (open && u.id === C.LISTEN_EXAM.unit) out.push({ sp: "exam", x: ZIG[n++ % ZIG.length] });
    });
    return out;
  }
  function islandHTML(nd) {
    if (nd.band) return `<div class="stage-h">${nd.band}</div>`;
    const side = nd.x > 0 ? "l" : "r";
    if (nd.sp) {
      const boss = nd.sp === "boss", open = boss ? Engine.bossOpen() : Engine.examOpen();
      const won = boss ? (S.boss && S.boss.wins) : (S.exam && S.exam.passes);
      return `<div class="mrow"><button class="isl sp${open ? "" : " soon"}${won ? " won" : ""}" id="${nd.sp}" style="left:${nd.x}px" aria-label="${boss ? "英検ボス戦" : "リスニング本番チャレンジ"}">
        <span class="disc">${open ? (boss ? IC.oni : IC.phones) : IC.lock}</span><span class="lb">${boss ? "英検ボス戦" : "本番チャレンジ"}</span></button></div>`;
    }
    const u = nd.u, earn = nd.st !== "soon" && Engine.isMet(Engine.today()) && Engine.canEarn(u.id);
    const mid = nd.st === "soon" ? IC.lock : nd.st === "done" ? IC.check : `<b>${Math.round(nd.p * 100)}</b>`;
    return `<div class="mrow"><button class="isl ${nd.st}" data-unit="${u.id}" style="left:${nd.x}px" aria-label="${u.name}">
      ${nd.st === "soon" ? "" : `<span class="rg">${ring(nd.p, 84)}</span>`}<span class="disc">${mid}</span>
      ${earn ? '<i class="ptd">pt</i>' : ""}
      ${nd.st !== "soon" && Engine.dojoCleared(u.id) ? '<i class="hanko isl-hanko" aria-label="皆伝">皆伝</i>' : ""}
      <span class="lb">${u.name}${u.weak ? ' <span class="badge w">苦手</span>' : ""}</span>
      ${nd.st === "cur" ? `<img class="chara mcat ${side}" src="img/chara/cat_happy.webp" alt="月丸" width="58" height="70">` : ""}</button></div>`;
  }
  function unitSheet(id, note) {
    const u = Engine.data.units.find(x => x.id === id), us = Engine.unitStats(id), p = us.total ? us.mastered / us.total : 0;
    openModal(`<h3>${u.name}${u.weak ? ' <span class="badge w">苦手</span>' : ""}</h3>${note ? `<p class="sheet-note">${note}</p>` : ""}
      <div class="meter ok" style="margin:10px 0 8px"><i style="width:${p * 100}%"></i></div>
      <p class="sub" style="margin:0 0 16px;font-size:14px">習得 ${us.mastered}/${us.total}問 ・ いま Lv${us.lv}</p>
      <div class="stack"><button class="btn" data-ok>はじめる</button><button class="btn dark" data-cancel>とじる</button></div>`, b => {
      $("[data-ok]", b).onclick = () => { closeModal(); go("unit", id); };
      $("[data-cancel]", b).onclick = closeModal;
    });
  }
  function drawPath(r) {
    const box = $(".mpath", r); if (!box) return;
    const R = box.getBoundingClientRect(), isl = $$(".isl", box);
    const pts = isl.map(b => { const q = b.getBoundingClientRect(); return [Math.round(q.left - R.left + q.width / 2), Math.round(q.top - R.top + q.height / 2), b.classList.contains("done") || b.classList.contains("won")]; });
    const old = $("svg.road", box); old && old.remove();
    if (pts.length < 2) return;
    let d = "", g = "";
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], my = (y0 + y1) / 2;
      const seg = `M${x0} ${y0}C${x0} ${my} ${x1} ${my} ${x1} ${y1}`;
      if (pts[i - 1][2] && (pts[i][2] || isl[i].classList.contains("cur"))) g += seg; else d += seg;
    }
    box.insertAdjacentHTML("afterbegin", `<svg class="road" width="${box.offsetWidth}" height="${box.offsetHeight}"><path d="${d}" class="rd"/><path d="${g}" class="rd lit"/></svg>`);
  }
  /* ---------- v1.33.0 地理の入口「真夜中の地球儀」 ---------- */
  // 世界地図の州 → 日本を押すと日本地図へズーム → 7地方。押すとその単元へ（地図クイズではない）
  // 光り方：単元なし＝暗い／解ける＝ぼんやり（進むほど明るく）／クリア＝明るく光る
  const GEO_W = { asia: ["アジア", "g1-asia"], europe: ["ヨーロッパ", "g1-europe"], africa: ["アフリカ", "g1-africa"],
    namerica: ["北アメリカ", "g1-namerica"], samerica: ["南アメリカ", "g1-samerica"], oceania: ["オセアニア", "g1-oceania"] };
  // v1.36.0 日本の諸地域を7地方の単元に分けた（1地方＝1単元）
  const GEO_J = { hokkaido: ["北海道", "g2-hokkaido"], tohoku: ["東北", "g2-tohoku"], kanto: ["関東", "g2-kanto"], chubu: ["中部", "g2-chubu"],
    kinki: ["近畿", "g2-kinki"], chushikoku: ["中国・四国", "g2-chushi"], kyushu: ["九州", "g2-kyushu"] };
  const isGeo = u => (u.subject === "soc") && /^g\d/.test(u.id);
  function geoState(uid) {
    const u = uid && Engine.data.units.find(x => x.id === uid);
    if (!u || u.status !== "open") return { st: "none", p: 0, u };
    const us = Engine.unitStats(u.id), p = us.total ? us.mastered / us.total : 0;
    return { st: p >= 1 ? "done" : "open", p, u };
  }
  const geoCheck = (x, y, s) => `<path class="gl-ck" transform="translate(${x} ${y}) scale(${s})" d="M-4 0l3 3 6-7"/>`;
  function globeHTML() {
    const G = window.BR_GLOBE; if (!G) return "";
    const W = G.world, J = G.japan, onMap = new Set([...Object.values(GEO_W), ...Object.values(GEO_J)].map(v => v[1]));
    let lit = 0, all = 0;
    const wReg = Object.entries(GEO_W).map(([k, [nm, uid]]) => {
      const g = geoState(uid); all++; if (g.st === "done") lit++;
      return { k, nm, uid, ...g };
    });
    const jReg = Object.entries(GEO_J).map(([k, [nm, uid]]) => ({ k, nm, uid, ...geoState(uid) }));
    const jBest = jReg.some(r => r.st === "done") ? "done" : jReg.some(r => r.st === "open") ? "open" : "none";
    const jP = Math.max(0, ...jReg.map(r => r.p));
    const jIds = [...new Set(jReg.map(r => r.uid))]; jIds.forEach(id => { all++; if (geoState(id).st === "done") lit++; });
    const off = Engine.data.units.filter(u => isGeo(u) && !onMap.has(u.id));
    off.forEach(u => { all++; if (geoState(u.id).st === "done") lit++; });
    const lw = 34, jb = W.jpBox, jx = (jb[0] + jb[2]) / 2, jy = (jb[1] + jb[3]) / 2;
    const defs = `<defs>
      <radialGradient id="glSea" cx="50%" cy="42%" r="62%"><stop offset="0" stop-color="#16195a"/><stop offset=".7" stop-color="#0c0f36"/><stop offset="1" stop-color="#080a26"/></radialGradient>
      <linearGradient id="glRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8f7bff"/><stop offset=".5" stop-color="#d36bff"/><stop offset="1" stop-color="#ff4fb8"/></linearGradient>
      <linearGradient id="glOpen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d2f8f"/><stop offset="1" stop-color="#2a1a5c"/></linearGradient>
      <linearGradient id="glDone" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9b7bff"/><stop offset=".55" stop-color="#d066ff"/><stop offset="1" stop-color="#ff5fbf"/></linearGradient>
      <linearGradient id="glSweep" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#e9d8ff" stop-opacity=".13"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <filter id="glGlow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="glSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
      <filter id="glGlowJ" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="glSoftJ" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
      <clipPath id="glClip"><path d="${W.edge}"/></clipPath></defs>`;
    const regPath = (r, d, glow) => `<g class="gl-r ${r.st}" style="--p:${r.p.toFixed(2)}" data-gr="${r.k}" data-uref="${r.uid}" role="button" aria-label="${r.nm}">
      ${r.st !== "none" ? `<path class="gl-halo" d="${d}" filter="url(#${glow})"/>` : ""}<path class="gl-land" d="${d}"/><path class="gl-hit" d="${d}"/></g>`;
    const seal = (r, fs) => r.st !== "none" && Engine.dojoCleared(r.uid) ? `<g class="isl-hanko gl-seal" transform="translate(${(r.nm.length * fs * .55 + fs * .55).toFixed(1)} ${(-fs * .2).toFixed(1)}) rotate(-12)" aria-label="皆伝"><circle r="${(fs * .62).toFixed(1)}"/><text font-size="${(fs * .42).toFixed(1)}" text-anchor="middle" dominant-baseline="central">皆伝</text></g>` : "";
    const label = (r, x, y, fs, ck) => `<g class="gl-lb ${r.st}" data-uref="${r.uid}" transform="translate(${x} ${y})"><text font-size="${fs}" text-anchor="middle" dominant-baseline="central">${r.nm}</text>${r.st === "done" ? geoCheck(0, -fs * 1.05, ck) : ""}${seal(r, fs)}</g>`;
    const world = `<svg class="gl-w" viewBox="${W.vb.join(" ")}" aria-label="世界地図">${defs}
      <path class="gl-rim-glow" d="${W.edge}" filter="url(#glSoft)"/><path class="gl-sea" d="${W.edge}"/>
      <g clip-path="url(#glClip)"><path class="gl-grat" d="${W.grat}"/><path class="gl-eq" d="${W.eq}"/>
      ${wReg.map(r => regPath(r, W.reg[r.k], "glGlow")).join("")}
      <g class="gl-r ${jBest}" style="--p:${jP.toFixed(2)}" data-gr="jp"><path class="gl-halo" d="${W.jp}" filter="url(#glGlow)"/><path class="gl-land" d="${W.jp}"/></g>
      <rect class="gl-sweep" x="${W.vb[0]}" y="${W.vb[1]}" width="260" height="${W.vb[3]}" fill="url(#glSweep)"/></g>
      <path class="gl-rim" d="${W.edge}"/>
      <g class="gl-jpm ${jBest}" data-gr="jp" transform="translate(${jx.toFixed(1)} ${jy.toFixed(1)})"><circle class="gl-jp-ring" r="26"/><circle class="gl-jp-ring r2" r="26"/><circle class="gl-jp-hit" r="46"/></g>
      <g class="gl-lb jp ${jBest}" data-gr="jp" transform="translate(${(jx + 62).toFixed(1)} ${(jy + 4).toFixed(1)})"><rect class="gl-tag" x="-34" y="-22" width="68" height="44" rx="22"/><text font-size="${lw * .82}" text-anchor="middle" dominant-baseline="central">日本</text></g>
      ${wReg.map(r => label(r, W.lab[r.k][0], W.lab[r.k][1], lw, 2.6)).join("")}</svg>`;
    const ji = J.inset;
    const japan = `<svg class="gl-j" viewBox="${J.vb.join(" ")}" aria-label="日本地図">
      ${ji ? `<rect class="gl-inset" x="${ji[0]}" y="${ji[1]}" width="${ji[2]}" height="${ji[3]}" rx="3"/><text class="gl-inset-t" x="${ji[0] + 3}" y="${ji[1] + 6.5}" font-size="4.6">沖縄・奄美</text>` : ""}
      ${jReg.map(r => regPath(r, J.reg[r.k], "glGlowJ")).join("")}
      ${jReg.filter(r => J.lab[r.k].length > 2).map(r => { const [x, y, ax, ay] = J.lab[r.k], dx = x - ax, dy = y - ay, L = Math.hypot(dx, dy) || 1, cut = Math.min(L - 1, Math.abs(dx / L) * r.nm.length * 4.1 + Math.abs(dy / L) * 5.2);
        return `<path class="gl-lead ${r.st}" d="M${ax} ${ay}L${(x - dx / L * cut).toFixed(1)} ${(y - dy / L * cut).toFixed(1)}"/><circle class="gl-lead-d ${r.st}" cx="${ax}" cy="${ay}" r="1"/>`; }).join("")}
      ${jReg.map(r => label(r, J.lab[r.k][0], J.lab[r.k][1], 7.2, .55)).join("")}</svg>`;
    const offBtns = off.map(u => {
      const g = geoState(u.id), pc = Math.round(g.p * 100);
      return `<button class="gl-btn ${g.st}" data-gu="${u.id}" data-uref="${u.id}" style="--p:${g.p.toFixed(2)}">${g.st !== "none" && Engine.dojoCleared(u.id) ? '<i class="hanko isl-hanko gl-bh" aria-label="皆伝">皆伝</i>' : ""}
        <span class="gl-med"><svg viewBox="0 0 40 40"><circle class="t" cx="20" cy="20" r="17"/><circle class="v" cx="20" cy="20" r="17" pathLength="100" stroke-dasharray="${pc} 100"/></svg>
        ${g.st === "done" ? `<svg class="ck" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>` : g.st === "none" ? IC.lock : `<b>${pc}</b>`}</span>
        <span class="gl-bt"><b>${esc(u.name)}</b><small>${esc(u.sub || "")}</small></span><i class="gl-shine"></i></button>`;
    }).join("");
    return `<section class="globe">
      <div class="gl-head"><div><div class="en gl-k">MIDNIGHT GLOBE</div><div class="gl-ttl">真夜中の地球儀</div></div>
      <div class="gl-cnt"><span class="num">${lit}</span><small>/ ${all}</small><em>光った場所</em></div></div>
      <div class="gl-stage${S.settings.geoJp ? " jp" : ""}" id="glStage" data-o="${W.vb.join(",")},${jx.toFixed(1)},${jy.toFixed(1)}">
        <i class="gl-stars" aria-hidden="true"></i>${world}${japan}
        <button class="gl-back" id="glBack" aria-label="世界地図へもどる"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg><span>世界へ</span></button>
        <div class="gl-place" id="glPlace">${S.settings.geoJp ? "日本" : "世界"}</div></div>
      <div class="gl-legend"><span class="none"><i></i>準備中</span><span class="open"><i></i>解ける</span><span class="done"><i></i>クリア</span></div>
      ${offBtns ? `<div class="stage-h">地図の外の単元</div><div class="gl-btns">${offBtns}</div>` : ""}
    </section>`;
  }
  function geoNote(k) {
    const r = GEO_J[k]; if (!r) return "";
    const u = Engine.data.units.find(x => x.id === r[1]);
    return u ? `${r[0]}${k === "hokkaido" ? "" : "地方"}は「${u.name}」で学べます` : "";
  }
  function glOrigin(st) {
    // 地図の変形（ズーム中）に左右されないように、viewBox から日本の位置を計算する
    const sv = st.querySelector(".gl-w"), cs = getComputedStyle(sv), pd = parseFloat(cs.paddingLeft) || 0;
    const [vx, vy, vw, vh, jx, jy] = st.dataset.o.split(",").map(Number), w = sv.clientWidth - pd * 2, h = sv.clientHeight - pd * 2, s = Math.min(w / vw, h / vh);
    const x = pd + (w - vw * s) / 2 + (jx - vx) * s, y = pd + (h - vh * s) / 2 + (jy - vy) * s;
    st.style.setProperty("--ox", x + "px"); st.style.setProperty("--oy", y + "px");
    const R = st.getBoundingClientRect(); return [R.left + x, R.top + y];
  }
  function bindGlobe(r) {
    const st = $("#glStage", r); if (!st) return;
    const place = $("#glPlace", st);
    const ripple = (x, y, big) => {
      const R = st.getBoundingClientRect(), i = document.createElement("i");
      i.className = "gl-rip" + (big ? " big" : ""); i.style.left = (x - R.left) + "px"; i.style.top = (y - R.top) + "px";
      st.appendChild(i); setTimeout(() => i.remove(), 1100);
    };
    const jpOrigin = () => glOrigin(st);
    jpOrigin();
    const zoom = on => {
      if (st.classList.contains("busy")) return;
      st.classList.add("busy"); jpOrigin();
      S.settings.geoJp = on; Store.save(); SFX.play("whoosh");
      st.classList.toggle("jp", on); place.textContent = on ? "日本" : "世界";
      setTimeout(() => st.classList.remove("busy"), 950);
    };
    const open = (g, ev, note) => {
      ripple(ev.clientX, ev.clientY);
      const grp = ev.currentTarget; grp.classList.remove("tap"); void grp.getBoundingClientRect(); grp.classList.add("tap");
      if (!g.u || g.st === "none") { SFX.play("glitch"); toast("ここの単元は次のアップデートで追加します"); return; }
      setTimeout(() => unitSheet(g.u.id, note), 360);
    };
    $$(".gl-w [data-gr]", st).forEach(el => el.addEventListener("click", ev => {
      const k = el.dataset.gr;
      if (k === "jp") { const [x, y] = jpOrigin(); ripple(x, y, true); zoom(true); return; }
      open(geoState(GEO_W[k][1]), ev);
    }));
    $$(".gl-j [data-gr]", st).forEach(el => el.addEventListener("click", ev => {
      const k = el.dataset.gr; open(geoState(GEO_J[k][1]), ev, geoNote(k));
    }));
    $("#glBack", st).onclick = () => zoom(false);
    $$("[data-gu]", r).forEach(b => b.onclick = ev => {
      const g = geoState(b.dataset.gu);
      const R = b.getBoundingClientRect(), i = document.createElement("i");
      i.className = "gl-rip"; i.style.left = (ev.clientX - R.left) + "px"; i.style.top = (ev.clientY - R.top) + "px"; b.appendChild(i); setTimeout(() => i.remove(), 1100);
      if (g.st === "none") { SFX.play("glitch"); toast(g.u.name + "は次のアップデートで追加します"); return; }
      setTimeout(() => unitSheet(g.u.id), 300);
    });
    if (!window._glRz) { window._glRz = 1; addEventListener("resize", () => { const g = route === "map" && $("#glStage"); if (g) glOrigin(g); }); }
  }
  const socSeg = () => { const v = S.settings.socView || "geo";
    return `<div class="seg" role="tablist"><button class="${v === "geo" ? "on" : ""}" data-sv="geo" role="tab" aria-selected="${v === "geo"}">地理</button><button class="${v === "his" ? "on" : ""}" data-sv="his" role="tab" aria-selected="${v === "his"}">歴史</button><i class="seg-ink${v === "his" ? " r" : ""}"></i></div>`; };

  SCREENS.map = {
    html() {
      const soc = curSubj().id === "soc", geo = soc && (S.settings.socView || "geo") === "geo";
      const nodes = geo ? [] : mapNodes(curSubj().id, soc ? (u => !isGeo(u)) : null), hasCur = nodes.some(n => n.st === "cur");
      return `<div class="hdr"><div><div class="k en sub" style="font-size:11px;letter-spacing:.2em">${curSubj().en}</div><div style="font-weight:900;font-size:22px">単元マップ</div></div>
        <span class="pill">${IC.pt}<span>${fmt(Engine.wallet().balance)}</span></span></div>
        <p class="sub" style="margin:-6px 0 0;font-size:13px">苦手な単元から順番に解放していきます</p>
        <div style="margin-top:14px">${subjTabs()}</div>
        ${soc ? socSeg() : ""}
        ${geo ? globeHTML() : `<div class="mpath"><div class="msky" aria-hidden="true"><i class="mmoon"></i><svg class="tou" viewBox="0 0 60 150"><g><rect x="28" y="0" width="4" height="24"/><path d="M4 36h52l-10-12H14z"/><path d="M9 62h42l-9-12H18z"/><path d="M6 88h48l-9-12H15z"/><path d="M3 114h54l-10-12H13z"/><rect x="16" y="114" width="28" height="36"/></g></svg></div>
        ${nodes.map(islandHTML).join("")}</div>`}
        ${hasCur ? `<div class="gocur"><button class="btn sm" id="gocur">いまここへ</button></div>` : ""}`;
    },
    bind(r) {
      bindTabs(r, "map");
      $$("[data-sv]", r).forEach(b => b.onclick = () => { if ((S.settings.socView || "geo") === b.dataset.sv) return; S.settings.socView = b.dataset.sv; Store.save(); SFX.play("pick"); const ink = $(".seg-ink", r); ink && ink.classList.toggle("r", b.dataset.sv === "his"); setTimeout(() => go("map"), 260); });
      bindGlobe(r);
      const bb = $("#boss", r); if (bb) bb.onclick = bossGate;
      const xb = $("#exam", r); if (xb) xb.onclick = examGate;
      $$("[data-unit]", r).forEach(b => b.onclick = () => {
        const u = Engine.data.units.find(x => x.id === b.dataset.unit);
        if (u.status === "open") unitSheet(u.id); else { SFX.play("glitch"); toast(u.name + "は次のアップデートで追加します"); }
      });
      drawPath(r);
      const cur = $(".isl.cur", r), gb = $("#gocur", r);
      const toCur = smooth => cur && cur.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "center" });
      setTimeout(() => { drawPath(r); toCur(false); }, 30);
      if (gb && cur) {
        gb.onclick = () => toCur(true);
        if ("IntersectionObserver" in window) {
          const io = new IntersectionObserver(es => es.forEach(e => gb.parentNode.classList.toggle("show", !e.isIntersecting)));
          io.observe(cur);
        }
      }
      if (!window._mapRz) { window._mapRz = 1; addEventListener("resize", () => { if (route === "map") drawPath(app); }); }
    }
  };
  /* ---------- v1.43.0 漢検の門（4級から。平城京の条に分けた313字） ---------- */
  const KK_GATES = [
    { id: "4", name: "4級", sub: "中学在学程度", open: true },
    { id: "3", name: "3級", sub: "中学卒業程度" },
    { id: "p2", name: "準2級", sub: "高校在学程度" },
    { id: "2", name: "2級", sub: "高校卒業程度" }
  ];
  const isKK = uid => { const u = uid && Engine.data.units.find(x => x.id === uid); return !!(u && u.subject === "kanken"); };
  const kkUnits = () => Engine.data.units.filter(u => u.subject === "kanken" && u.status === "open");
  // 字ごとの状態：0 まだ／1 正解したことがある／2 習得（日をあけて3回正解）
  function kkMap() {
    const m = {};
    Engine.data.questions.forEach(q => {
      if (!q.kj || !isKK(q.unit)) return;
      const s = S.qs[q.id] || {}, v = s.mastered ? 2 : (s.box || 0) > 0 ? 1 : 0;
      const e = m[q.kj] = m[q.kj] || { r: 0, w: 0, rq: null, wq: null };
      if (q.wr) { e.w = v; e.wq = q; } else { e.r = v; e.rq = q; }
    });
    return m;
  }
  function kkHomeLine() {
    const m = Object.values(kkMap()), n = m.length, r = m.filter(e => e.r === 2).length, w = m.filter(e => e.w === 2).length;
    return n ? (r || w ? `4級 ${n}字 ・ 読み ${r} ・ 書き ${w} 習得` : `4級の${n}字。読みと書き取りの練習`) : "準備中";
  }
  const kkGateSvg = `<svg class="kn-mon" viewBox="0 0 120 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M10 20h100l-14-12H24z"/><path d="M60 8V3"/><path d="M18 34h84l-10-9H28z"/><path d="M26 34v28M94 34v28M46 34v28M74 34v28"/><path d="M20 62h80"/><path d="M30 25v-5M90 25v-5M60 25v-5"/></g></svg>`;
  SCREENS.kanken = {
    html() {
      const m = kkMap(), all = Object.keys(m), us = kkUnits();
      const rN = all.filter(k => m[k].r === 2).length, wN = all.filter(k => m[k].w === 2).length;
      const due = Engine.dueList("kanken").length;
      const pc = (a, b) => b ? Math.round(a / b * 100) : 0;
      const gates = KK_GATES.map(g => `<button class="kn-gate${g.open ? " on" : ""}" data-gate="${g.id}" ${g.open ? 'aria-current="true"' : 'aria-disabled="true"'}>${kkGateSvg}<b>${g.name}</b><small>${g.open ? g.sub : "まだ閉じている"}</small></button>`).join("");
      const jo = us.map(u => {
        const ks = [...(u.kk || "")], rr = ks.filter(k => (m[k] || {}).r === 2).length, ww = ks.filter(k => (m[k] || {}).w === 2).length;
        const [jn, rg] = u.name.split("　");
        return `<div class="kn-jo${rr + ww === ks.length * 2 && ks.length ? " gold" : ""}">
          <div class="row between"><div><div class="kn-jn">${jn}</div><div class="kn-rg">${rg || ""}</div></div><div class="kn-ct num"><span>読 ${rr}</span><span>書 ${ww}</span><small>/${ks.length}</small></div></div>
          <div class="kn-pv">${ks.map(k => `<i class="r${(m[k] || {}).r || 0} w${(m[k] || {}).w || 0}">${k}</i>`).join("")}</div>
          <div class="kn-bt"><button class="btn sm dark" data-kk="${u.id}" data-th="読み">読み</button><button class="btn sm" data-kk="${u.id}" data-th="書き取り"><span class="sheen"></span>書き取り</button></div></div>`;
      }).join("");
      const grid = us.map(u => [...(u.kk || "")].map(k => { const e = m[k] || {}; return `<button class="kn-c r${e.r || 0} w${e.w || 0}" data-kc="${k}" aria-label="${k}">${k}</button>`; }).join("")).join("");
      return `<div class="hdr"><button class="icon-btn" id="back" aria-label="もどる" style="margin-left:-10px">${IC.back}</button><div class="grow"><div class="k en sub" style="font-size:11px;letter-spacing:.2em">KANKEN ・ 漢字検定</div><div style="font-weight:900;font-size:22px">漢検の門</div></div>
        <span class="pill">${IC.pt}<span>${fmt(Engine.wallet().balance)}</span></span></div>
        <p class="sub" style="margin:-6px 0 0;font-size:13px">門をくぐるたびに、級がひとつ上がる</p>
        <div class="kn-gates">${gates}</div>
        <div class="card kn-sum">
          <div class="k">4級 ・ 新しく習う字 ${all.length}字</div>
          <div class="kn-mt"><span>読み</span><div class="meter"><i style="width:${pc(rN, all.length)}%"></i></div><b class="num">${rN}<small>/${all.length}</small></b></div>
          <div class="kn-mt"><span>書き取り</span><div class="meter"><i style="width:${pc(wN, all.length)}%"></i></div><b class="num">${wN}<small>/${all.length}</small></b></div>
          <p class="note" style="margin:10px 0 0">日をあけて3回正解すると「習得」。本番は200点満点・60分・140点前後で合格<br>部首・四字熟語などの分野と模試は、次のアップデートで入ります</p>
          ${due ? `<button class="btn dark sm" id="kkRev" style="margin-top:12px">${IC.redo}出し直しの問題 ${due}問</button>` : ""}
        </div>
        <div class="sec-title"><b>JO</b><span>五十音順に、八つの条</span></div>
        ${jo}
        <div class="sec-title"><b>${all.length}</b><span>字の一覧（上の線が読み・下の線が書き）</span></div>
        <div class="card flat kn-grid">${grid}</div>
        <p class="note" style="text-align:center">配当漢字：日本漢字能力検定協会の級別漢字表（2020年度〜）</p>`;
    },
    bind(r) {
      $("#back", r).onclick = () => go("home", null, { back: true }); // v1.56.0 Appleのやり方：入った画面には左上に「もどる」
      $$("[data-gate]", r).forEach(b => b.onclick = () => {
        const g = KK_GATES.find(x => x.id === b.dataset.gate);
        if (!g.open) { SFX.play("glitch"); toast(`${g.name}の門は、4級を通ったあとに開きます`); }
      });
      $$("[data-kk]", r).forEach(b => b.onclick = () => startLesson(b.dataset.kk, { theme: b.dataset.th }));
      const rv = $("#kkRev", r); if (rv) rv.onclick = () => { const ru = Engine.reviewUnit("kanken"); if (ru) startLesson(ru, { reviewOnly: true }); };
      $$("[data-kc]", r).forEach(b => b.onclick = () => kkCard(b.dataset.kc));
    }
  };
  // 字をタップ：読みと書き取りの例、いまの状態
  function kkCard(k) {
    const e = kkMap()[k]; if (!e) return;
    const st = v => v === 2 ? '<b class="kn-st s2">習得</b>' : v === 1 ? '<b class="kn-st s1">正解あり</b>' : '<b class="kn-st">まだ</b>';
    const rq = e.rq, wq = e.wq, u = Engine.data.units.find(x => x.id === (rq || wq).unit);
    const ex = q => q ? q.e.split("<br>")[0] : "";
    openModal(`<div class="kn-big">${k}</div><p class="sub" style="text-align:center;margin:0 0 12px">${u ? u.name.split("　")[0] : ""}</p>
      <div class="kn-ex"><div class="row between"><span>読み</span>${st(e.r)}</div><p>${ex(rq)}</p></div>
      <div class="kn-ex"><div class="row between"><span>書き取り</span>${st(e.w)}</div><p>${ex(wq)}</p></div>
      <div class="stack" style="margin-top:14px"><button class="btn dark" data-cancel>とじる</button></div>`, b => { $("[data-cancel]", b).onclick = closeModal; });
  }
  /* ---------- v1.44.0 英検の門（準2級。大問ごとの条） ---------- */
  const EK_GATES = [
    { id: "3", name: "3級", sub: "合格ずみ", done: true },
    { id: "p2", name: "準2級", sub: "高校中級程度", open: true },
    { id: "p2p", name: "準2級プラス", sub: "" },
    { id: "2", name: "2級", sub: "" }
  ];
  const EK_JO = [
    { jo: "一条", unit: "eiken-p2-vocab", nm: "単語・熟語", ds: "大問1 ・ 本番15問", tip: "長文や会話も、知っている語がふえると楽になる" },
    { jo: "二条", unit: "ek2-conv", nm: "会話文", ds: "大問2 ・ 本番5問", tip: "（　）のすぐあとの返事がいちばんのヒント" },
    { jo: "三条", unit: "ek2-cloze", nm: "長文の空所", ds: "大問3 ・ 本番2問", tip: "空所の前後の文と、つなぎの言葉に注目" },
    { jo: "四条", unit: "ek2-read", nm: "長文の内容", ds: "大問4 ・ 本番7問", tip: "答えは本文の「言いかえ」になっていることが多い" },
    { jo: "五条", unit: "ek2-mail", nm: "英作文 Eメール", ds: "40〜50語 ・ 本番1題", w: "mail", tip: "下線部について質問2つ＋友だちの質問に答える" },
    { jo: "六条", unit: "ek2-op", nm: "英作文 意見", ds: "50〜60語 ・ 本番1題", w: "op", tip: "意見 → 理由2つ → もう一度意見" }
  ];
  const EK_LATER = [{ jo: "七条", nm: "リスニング", ds: "本番30問 ・ 約25分" }, { jo: "八条", nm: "面接", ds: "二次試験 ・ 約6分" }];
  const ekJo = uid => EK_JO.find(j => j.unit === uid);
  const ekW = () => (S.ekw = S.ekw || {});
  const EKW_MAX = { mail: 12, op: 16 };
  const ekWBest = kind => {
    const ws = (Engine.data.writing || []).filter(w => w.kind === kind), m = ekW();
    const sc = ws.map(w => (m[w.id] || {}).best).filter(v => v !== undefined && v !== null);
    return { n: ws.length, done: sc.length, best: sc.length ? Math.max(...sc) : null };
  };
  // でる語：語ごとに 0 まだ／1 正解あり／2 習得
  function ekWords() {
    const m = {};
    Engine.data.questions.forEach(q => {
      if (!q.wd || q.unit !== "eiken-p2-vocab") return;
      const s = S.qs[q.id] || {}, v = s.mastered ? 2 : (s.box || 0) > 0 ? 1 : 0;
      const e = m[q.wd] = m[q.wd] || { v: 0, qs: [] };
      e.v = Math.max(e.v, v); e.qs.push(q);
    });
    return m;
  }
  function ekHomeLine() {
    const u = EK_JO.slice(0, 4).map(j => Engine.unitStats(j.unit)), m = u.reduce((a, b) => a + b.mastered, 0), t = u.reduce((a, b) => a + b.total, 0);
    const wb = ekW(), wn = Object.keys(wb).filter(k => wb[k].n).length;
    return m || wn ? `準2級 ・ 筆記 ${m}/${t} 習得 ・ 英作文 ${wn}題` : "準2級の筆記と英作文を、大問ごとに";
  }
  SCREENS.eiken = {
    html() {
      const due = EK_JO.reduce((a, j) => a + Engine.dueList().filter(q => q.unit === j.unit).length, 0);
      const st = EK_JO.slice(0, 4).map(j => Engine.unitStats(j.unit));
      const rM = st.reduce((a, b) => a + b.mastered, 0), rT = st.reduce((a, b) => a + b.total, 0);
      const pc = (a, b) => b ? Math.round(a / b * 100) : 0;
      const bm = ekWBest("mail"), bo = ekWBest("op");
      const gates = EK_GATES.map(g => `<button class="kn-gate${g.open ? " on" : ""}${g.done ? " done" : ""}" data-egate="${g.id}" ${g.open ? 'aria-current="true"' : g.done ? "" : 'aria-disabled="true"'}>${kkGateSvg}<b>${g.name}</b><small>${g.open || g.done ? g.sub : "まだ閉じている"}</small></button>`).join("");
      // つぎはここ：習得の割合がいちばん低い条（同じなら前の条）
      const rate = j => { const u = Engine.unitStats(j.unit); return u.total ? u.mastered / u.total : 1; };
      const rec = EK_JO.reduce((a, j) => rate(j) < rate(a) ? j : a, EK_JO[0]).unit;
      const jo = EK_JO.map(j => {
        const us = Engine.unitStats(j.unit), wb = j.w ? ekWBest(j.w) : null, on = j.unit === rec;
        const full = us.total && us.mastered === us.total;
        return `<div class="kn-jo ek-jo${full ? " gold" : ""}${on ? " rec" : ""}">
          <div class="row between"><div><div class="kn-jn">${j.jo}<span class="ek-nm">${j.nm}</span></div><div class="kn-rg">${j.ds}</div></div><div class="kn-ct num">${on ? '<b class="ek-next">つぎはここ</b>' : ""}<span>習得 ${us.mastered}</span><small>/${us.total}</small></div></div>
          <div class="meter ek-mt"><i style="width:${pc(us.mastered, us.total)}%"></i></div>
          <p class="ek-tip">${j.tip}</p>
          ${j.w ? `<div class="kn-bt"><button class="btn sm${on ? "" : " dark"}" data-ek="${j.unit}">${on ? '<span class="sheen"></span>' : ""}型の練習</button><button class="btn sm${on ? " dark" : ""}" data-ekw="${j.w}">${on ? "" : '<span class="sheen"></span>'}書く${wb.best !== null ? `<small class="ek-best num">最高 ${wb.best}/${EKW_MAX[j.w]}</small>` : ""}</button></div>`
            : `<div class="ek-bt1"><button class="btn sm${on ? "" : " dark"}" data-ek="${j.unit}">${on ? '<span class="sheen"></span>' : ""}練習する</button></div>`}
        </div>`;
      }).join("");
      const later = EK_LATER.map(j => `<div class="kn-jo ek-jo ek-later"><div class="row between"><div><div class="kn-jn">${j.jo}<span class="ek-nm">${j.nm}</span></div><div class="kn-rg">${j.ds}</div></div>${IC.lock.replace("<svg", '<svg width="20" height="20" style="color:var(--mute)"')}</div><p class="ek-tip">次のアップデートで開きます</p></div>`).join("");
      const wm = ekWords(), wl = Object.keys(wm), wg = wl.filter(k => wm[k].v === 2).length;
      const words = wl.map(k => `<button class="ek-w v${wm[k].v}" data-wd="${esc(k)}">${esc(k)}</button>`).join("");
      return `<div class="hdr"><button class="icon-btn" id="back" aria-label="もどる" style="margin-left:-10px">${IC.back}</button><div class="grow"><div class="k en sub" style="font-size:11px;letter-spacing:.2em">EIKEN ・ 実用英語技能検定</div><div style="font-weight:900;font-size:22px">英検の門</div></div>
        <span class="pill">${IC.pt}<span>${fmt(Engine.wallet().balance)}</span></span></div>
        <p class="sub" style="margin:-6px 0 0;font-size:13px">門をくぐるたびに、級がひとつ上がる</p>
        <div class="kn-gates">${gates}</div>
        <div class="card kn-sum">
          <div class="k">準2級 ・ 一次試験</div>
          <div class="kn-mt"><span>筆記</span><div class="meter"><i style="width:${pc(rM, rT)}%"></i></div><b class="num">${rM}<small>/${rT}</small></b></div>
          <div class="kn-mt"><span>Eメール</span><div class="meter"><i style="width:${pc(bm.best || 0, 12)}%"></i></div><b class="num">${bm.best === null ? "−" : bm.best}<small>/12</small></b></div>
          <div class="kn-mt"><span>意見</span><div class="meter"><i style="width:${pc(bo.best || 0, 16)}%"></i></div><b class="num">${bo.best === null ? "−" : bo.best}<small>/16</small></b></div>
          <div class="ek-key">${I("bulb", "gold")}<span>点数は<b>リーディング・ライティング・リスニング</b>が同じ重さ。英作文2題で、筆記29問と同じだけ点が動く</span></div>
          <p class="note" style="margin:10px 0 0">本番：筆記29問と英作文2題で80分、リスニング30問、合格は約6割。英作文は自分で採点した最高点</p>
          ${due ? `<button class="btn dark sm" id="ekRev" style="margin-top:12px">${IC.redo}出し直しの問題 ${due}問</button>` : ""}
        </div>
        <div class="sec-title"><b>JO</b><span>大問ごとに、六つの条</span></div>
        ${jo}${later}
        <div class="sec-title"><b>${wl.length}</b><span>でる語の一覧（金は習得 ${wg}）</span></div>
        <div class="card flat ek-words">${words}</div>
        <p class="note" style="text-align:center">形式：日本英語検定協会の準2級（2024年度〜）</p>`;
    },
    bind(r) {
      $("#back", r).onclick = () => go("home", null, { back: true }); // v1.56.0 Appleのやり方：入った画面には左上に「もどる」
      $$("[data-egate]", r).forEach(b => b.onclick = () => {
        const g = EK_GATES.find(x => x.id === b.dataset.egate);
        if (g.done) { SFX.play("pick"); toast("3級はもう通った門"); }
        else if (!g.open) { SFX.play("glitch"); toast(`${g.name}の門は、準2級を通ったあとに開きます`); }
      });
      $$("[data-ek]", r).forEach(b => b.onclick = () => startLesson(b.dataset.ek, { gate: "eiken" }));
      $$("[data-ekw]", r).forEach(b => b.onclick = () => go("ekw", b.dataset.ekw));
      $$("[data-wd]", r).forEach(b => b.onclick = () => ekWordCard(b.dataset.wd));
      const rv = $("#ekRev", r); if (rv) rv.onclick = () => {
        const n = {}; Engine.dueList().forEach(q => { if (ekJo(q.unit)) n[q.unit] = (n[q.unit] || 0) + 1; });
        const u = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; if (u) startLesson(u, { reviewOnly: true, gate: "eiken" });
      };
    }
  };
  function ekWordCard(wd) {
    const e = ekWords()[wd]; if (!e) return;
    const st = e.v === 2 ? '<b class="kn-st s2">習得</b>' : e.v === 1 ? '<b class="kn-st s1">正解あり</b>' : '<b class="kn-st">まだ</b>';
    const q = e.qs[e.qs.length - 1];
    openModal(`<div class="ek-big">${esc(wd)}</div>
      <div class="kn-ex"><div class="row between"><span>${q.k}</span>${st}</div><p>${q.e.split("<br>")[0]}</p></div>
      <div class="stack" style="margin-top:14px"><button class="btn dark" data-cancel>とじる</button></div>`, b => { $("[data-cancel]", b).onclick = closeModal; });
  }
  /* ----- 英作文：お題の一覧 ----- */
  const EKW_FORM = {
    mail: [["反応", "That sounds fun! / That's great news!"], ["質問1", "下線部について What / How 〜?"], ["質問2", "下線部について、もう1つ"], ["答え", "As for your question, I think so."], ["理由", "答えの理由を1文"]],
    op: [["意見", "I think (that) 〜. / I don't think so."], ["合図", "I have two reasons."], ["理由1", "First, 〜. ＋説明や例"], ["理由2", "Second, 〜. ＋説明や例"], ["まとめ", "For these reasons, I think 〜."]]
  };
  const ekForm = kind => `<div class="ek-form">${EKW_FORM[kind].map(([r, t]) => `<div><b class="ek-role">${r}</b><span>${t}</span></div>`).join("")}</div>`;
  SCREENS.ekw = {
    html(kind) {
      const j = EK_JO.find(x => x.w === kind), ws = (Engine.data.writing || []).filter(w => w.kind === kind), m = ekW();
      const list = ws.map((w, i) => {
        const s = m[w.id] || {};
        const ttl = kind === "mail" ? `${w.frm} からのメール` : w.q, sub = kind === "mail" ? `下線部：${w.ul}` : w.qja;
        return `<button class="unit ek-wrow" data-wid="${w.id}"><div class="ring ek-no num">${i + 1}</div><div class="grow"><div class="nm">${esc(ttl)}</div><div class="ds">${esc(sub)}</div></div>${s.best !== undefined && s.best !== null ? `<span class="badge${s.best >= EKW_MAX[kind] * 0.75 ? " o" : ""} num">${s.best}/${EKW_MAX[kind]}</span>` : s.draft ? '<span class="badge">書きかけ</span>' : ""}</button>`;
      }).join("");
      return `<div class="hdr"><button class="icon-btn" id="back" aria-label="もどる">${IC.back}</button><div style="font-weight:900;font-size:18px">${j.jo} ${j.nm}</div><span style="width:44px"></span></div>
        <div class="card"><div class="k">${kind === "mail" ? "Eメール ・ 40〜50語 ・ 内容・語い・文法 12点" : "意見 ・ 50〜60語 ・ 内容・構成・語い・文法 16点"}</div>
        <h2 style="margin:6px 0 4px">この型で書く</h2>${ekForm(kind)}
        <p class="note" style="margin:10px 0 0">書いたら、お手本とチェック項目で自分で採点。紙に書いてもOK</p></div>
        <div class="sec-title"><b>${ws.length}</b><span>お題</span></div>
        <div class="stack" style="gap:10px">${list}</div>`;
    },
    bind(r) {
      $("#back", r).onclick = () => go("eiken", null, { back: true });
      $$("[data-wid]", r).forEach(b => b.onclick = () => { ekwr = { id: b.dataset.wid, phase: "write", paper: false, t0: Date.now(), checks: {} }; go("ekwr", b.dataset.wid); });
    }
  };
  /* ----- 英作文：書く → お手本と自己採点 ----- */
  let ekwr = null;
  const EKW_CHECK = {
    mail: [["内容", ["友だちの質問に答えた（I think so. など）", "答えに理由を1文つけた", "下線部について質問を2つした", "メールに書いてあることは聞いていない"]],
      ["語い", ["話題に合った語を使った", "つづりを見直した", "同じ語ばかりくり返していない", "質問の形を変えた（What と How など）"]],
      ["文法", ["どの文にも主語と動詞がある", "疑問文の語順が正しい（did / does のあとは元の形）", "過去・現在の形が合っている", "3単現の s・複数の s を見直した"]]],
    op: [["内容", ["最初に意見をはっきり書いた", "理由が2つある", "理由に説明や具体例がある", "QUESTIONからずれていない"]],
      ["構成", ["I have two reasons. など、理由の数を示した", "First, / Second, で理由を分けた", "最後にもう一度意見を書いた", "because / so / For example で文をつないだ"]],
      ["語い", ["話題に合った語を使った", "つづりを見直した", "同じ語ばかりくり返していない", "QUESTIONの文を丸写ししていない"]],
      ["文法", ["どの文にも主語と動詞がある（Because 〜. だけの文がない）", "should / can のあとは元の形", "3単現の s・複数の s を見直した", "文の終わりにピリオドがある"]]]
  };
  const EKW_RANGE = { mail: [40, 50], op: [50, 60] }, EKW_MIN = { mail: 15, op: 20 };
  const wcount = s => (s.trim().match(/[A-Za-z0-9][A-Za-z0-9'’\-]*/g) || []).length;
  function ekAuto(w, txt) {
    const n = wcount(txt), [lo, hi] = EKW_RANGE[w.kind], out = [[n >= lo && n <= hi, `語数 ${n}語（目安 ${lo}〜${hi}語）`]];
    if (w.kind === "mail") {
      const qn = (txt.match(/\?/g) || []).length;
      out.push([qn >= 2, `質問（? で終わる文）が ${qn}つ`]);
      out.push([/\b(I (don't |do not )?think|As for)\b/i.test(txt), "友だちの質問への答え（I think 〜 / As for 〜）"]);
    } else {
      out.push([/\bI (don't |do not )?think\b/i.test(txt), "意見の文（I think 〜 / I don't think 〜）"]);
      out.push([/\b(First|Second|Also)\b/i.test(txt), "理由の合図（First, / Second, / Also,）"]);
      out.push([/\b(For these reasons|That is why|This is why)\b/i.test(txt), "まとめの文（For these reasons, 〜）"]);
    }
    return out;
  }
  function ekPrompt(w) {
    if (w.kind === "mail") return `<p class="ek-ins">外国人の友だち ${esc(w.frm)} からメールが来た。<b>下線部について質問を2つ</b>書き、<b>友だちの質問にも答えて</b>返信しよう（40〜50語）</p>
      <div class="ek-mail"><div class="ps-m"><span>From: ${esc(w.frm)}</span><span>Subject: Hello!</span></div><p>Hi!</p>${w.body.map(p => `<p>${p}</p>`).join("")}<p>Your friend,<br>${esc(w.frm)}</p></div>`;
    return `<p class="ek-ins">QUESTIONについて、<b>あなたの意見と理由を2つ</b>書こう（50〜60語）</p>
      <div class="ek-q"><b>QUESTION</b><span>${esc(w.q)}</span><button class="au-txt" id="qja">日本語にする</button><small id="qjat" class="hide">${esc(w.qja)}</small></div>`;
  }
  const ekModel = w => `<div class="ek-model">${w.model.map(([r, t]) => `<div><b class="ek-role">${r}</b><span>${esc(t)}</span></div>`).join("")}</div>`;
  SCREENS.ekwr = {
    html(id) {
      const w = (Engine.data.writing || []).find(x => x.id === id), j = EK_JO.find(x => x.w === w.kind), s = ekW()[id] || {};
      const st = ekwr && ekwr.id === id ? ekwr : (ekwr = { id, phase: "write", paper: false, t0: Date.now(), checks: {} });
      const top = `<div class="ltop"><button class="icon-btn" id="ekBack" aria-label="もどる">${IC.back}</button><div class="ek-ttl">${j.jo} ${j.nm}</div><div class="ek-tm num" id="ekTm"></div></div>`;
      if (st.phase === "write") {
        const draft = s.draft || "";
        return `${top}${ekPrompt(w)}
          <details class="ek-det"><summary>${I("bulb", "gold")}型を見る</summary>${ekForm(w.kind)}</details>
          <div class="ek-pad">${w.kind === "mail" ? `<div class="ek-hi">Hi, ${esc(w.frm)}!</div>` : ""}
          <textarea id="ekTx" rows="9" autocapitalize="sentences" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="ここに英語で書こう（紙に書くなら下の「紙に書いた」）">${esc(draft)}</textarea>
          ${w.kind === "mail" ? '<div class="ek-hi">Best wishes,</div>' : ""}
          <div class="ek-cnt"><span id="ekN" class="num"></span><span class="note">目安 ${EKW_RANGE[w.kind].join("〜")}語 ・ ${EKW_MIN[w.kind]}分</span></div></div>
          <div class="lfoot ek-foot"><button class="btn dark" id="ekPaper">紙に書いた</button><button class="btn" id="ekDone" disabled><span class="sheen"></span>書けた・答え合わせ</button></div>`;
      }
      const txt = st.paper ? "" : (s.draft || ""), auto = st.paper ? [] : ekAuto(w, txt);
      const cks = EKW_CHECK[w.kind].map(([v, items], a) => `<div class="ek-ck"><div class="row between"><b>${v}</b><span class="num ek-sc" data-sc="${a}"></span></div>${items.map((t, b) => `<label class="ek-ci"><input type="checkbox" data-ck="${a}-${b}"${st.checks[a + "-" + b] ? " checked" : ""}><span>${t}</span></label>`).join("")}</div>`).join("");
      return `${top}
        ${txt ? `<div class="k" style="margin-top:6px">あなたの英文</div><div class="ek-mine">${esc(txt).replace(/\n/g, "<br>")}</div>
        <div class="ek-auto">${auto.map(([ok, t]) => `<div class="${ok ? "ok" : "ng"}">${ok ? I("ok", "ok") : I("ng", "beni")}<span>${t}</span></div>`).join("")}${(() => { const n = wcount(txt), [lo, hi] = EKW_RANGE[w.kind]; return n < lo ? '<p class="note ek-adv">語数が足りないときは、答えの理由や具体例を1文足そう</p>' : n > hi ? '<p class="note ek-adv">多すぎると内容がぼやける。くり返しをけずろう</p>' : ""; })()}</div>` : `<p class="note" style="margin-top:8px">紙に書いた英文を、お手本と見くらべよう。語数も数えてみて</p>`}
        <div class="k" style="margin-top:14px">お手本（${wcount(w.model.map(x => x[1]).join(" "))}語）</div>${ekModel(w)}
        <button class="au-txt" id="mja">日本語訳を見る</button><p class="ek-ja hide" id="mjat">${esc(w.ja)}</p>
        <div class="k" style="margin-top:14px">自分で採点（本番と同じ観点）</div>
        ${cks}
        <div class="ek-total"><span>合計</span><b class="num" id="ekT"></b></div>
        <div class="lfoot ek-foot"><button class="btn dark" id="ekRe">書きなおす</button><button class="btn" id="ekSave"><span class="sheen"></span>記録する</button></div>`;
    },
    bind(r, id) {
      const w = (Engine.data.writing || []).find(x => x.id === id), st = ekwr, m = ekW();
      const tm = $("#ekTm", r), tick = () => { if (!tm.isConnected) return clearInterval(st.iv); const sec = Math.floor((Date.now() - st.t0) / 1000); tm.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`; tm.classList.toggle("over", sec > EKW_MIN[w.kind] * 60); };
      clearInterval(st.iv); tick(); st.iv = setInterval(tick, 1000);
      $("#ekBack", r).onclick = () => { clearInterval(st.iv); go("ekw", w.kind, { back: true }); };
      const qj = $("#qja", r); if (qj) qj.onclick = () => { $("#qjat", r).classList.toggle("hide"); qj.remove(); };
      if (st.phase === "write") {
        const tx = $("#ekTx", r), nEl = $("#ekN", r), done = $("#ekDone", r), [lo, hi] = EKW_RANGE[w.kind];
        const upd = () => { const n = wcount(tx.value); nEl.textContent = `${n}語`; nEl.className = "num " + (n >= lo && n <= hi ? "in" : n > hi ? "over" : ""); done.disabled = n < 5; };
        tx.oninput = () => { (m[id] = m[id] || {}).draft = tx.value; Store.save(); upd(); };
        upd();
        done.onclick = () => { SFX.play("pick"); st.phase = "check"; st.paper = false; go("ekwr", id); };
        $("#ekPaper", r).onclick = () => { SFX.play("pick"); st.phase = "check"; st.paper = true; go("ekwr", id); };
        return;
      }
      const mj = $("#mja", r); mj.onclick = () => { $("#mjat", r).classList.remove("hide"); mj.remove(); };
      const tot = () => {
        let t = 0;
        EKW_CHECK[w.kind].forEach((_, a) => { const n = $$(`[data-ck^="${a}-"]`, r).filter(x => x.checked).length; t += n; $(`[data-sc="${a}"]`, r).textContent = `${n}/4`; });
        $("#ekT", r).textContent = `${t} / ${EKW_MAX[w.kind]}`; return t;
      };
      $$("[data-ck]", r).forEach(c => c.onchange = () => { st.checks[c.dataset.ck] = c.checked; SFX.play("pick"); tot(); });
      tot();
      $("#ekRe", r).onclick = () => { st.phase = "write"; st.checks = {}; go("ekwr", id, { back: true }); };
      $("#ekSave", r).onclick = () => {
        const t = tot(), e = m[id] = m[id] || {}, words = st.paper ? null : wcount(e.draft || "");
        e.n = (e.n || 0) + 1; e.last = t; e.best = Math.max(e.best || 0, t); e.at = Engine.today(); e.text = e.draft || ""; e.draft = "";
        Store.save(); Store.log("write", { id, score: t, max: EKW_MAX[w.kind], words, paper: st.paper, sec: Math.round((Date.now() - st.t0) / 1000) });
        clearInterval(st.iv); SFX.play("ok"); toast(`${t}/${EKW_MAX[w.kind]} を記録した${t === e.best && e.n > 1 ? "（自己ベスト）" : ""}`);
        ekwr = null; go("ekw", w.kind, { back: true });
      };
    }
  };
  /* ---------- 英検ボス戦の入口 ---------- */
  function bossCard() {
    const B = S.boss || {}, open = Engine.bossOpen(), won = Engine.bossWonToday();
    const ds = !open ? "「単語・熟語」のレッスンを1回終えると出てくる"
      : `${C.BOSS.size}問 ・ 1問${C.BOSS.sec}秒 ・ ミス${C.BOSS.miss}回まで${B.wins ? ` ・ 勝ち ${B.wins}回` : ""}`;
    return `<button class="unit boss-card${open ? "" : " lock"}${B.wins ? " gold" : ""}" id="boss">
      <div class="ring boss-face">${open ? IC.oni : IC.lock.replace("<svg", '<svg width="22" height="22" style="color:var(--mute)"')}</div>
      <div class="grow"><div class="nm">英検ボス戦</div><div class="ds">${ds}</div></div>
      ${open && !won ? `<span class="badge o">+${C.BOSS.pts}pt</span>` : ""}${won ? '<span class="badge">今日は勝ち</span>' : ""}</button>`;
  }
  function bossGate() {
    if (!Engine.bossOpen()) { SFX.play("glitch"); toast("「単語・熟語」のレッスンを1回終えると、ボスがあらわれます", 2800); return; }
    const won = Engine.bossWonToday();
    confirmBox(`${I("oni", "beni")} 英検ボス戦に挑む？`,
      `英検の大問1の形で ${C.BOSS.size}問。<br>${I("timer", "gold")} 1問 ${C.BOSS.sec}秒（時間切れはミス）<br>${I("heart", "beni")} ミスは ${C.BOSS.miss}回まで。${C.BOSS.miss + 1}回目で負け<br>${I("bulb", "gold")} ヒントはなし<br>${won ? "今日はもう勝っているので、ポイントはなし（練習になります）" : `${I("trophy", "gold")} 勝つと +${C.BOSS.pts}pt（1日1回）`}`,
      "挑む", () => startLesson(C.BOSS.unit, { boss: true }));
  }
  /* ---------- v1.14.0 リスニング本番チャレンジの入口 ---------- */
  function examCard() {
    const X = S.exam || {}, open = Engine.examOpen(), done = Engine.examPassedToday(), E = C.LISTEN_EXAM;
    const ds = !open ? "リスニングのレッスンを1回終えると出てくる"
      : `${E.size}問 ・ 1回だけ再生 ・ ヒントなし ・ ${E.pass}問で合格${X.best !== null && X.best !== undefined ? ` ・ ベスト ${X.best}/${E.size}` : ""}`;
    return `<button class="unit exam-card${open ? "" : " lock"}${X.passes ? " gold" : ""}" id="exam">
      <div class="ring boss-face">${open ? IC.phones : IC.lock.replace("<svg", '<svg width="22" height="22" style="color:var(--mute)"')}</div>
      <div class="grow"><div class="nm">リスニング本番チャレンジ</div><div class="ds">${ds}</div></div>
      ${open && !done ? `<span class="badge o">+${E.pts}pt</span>` : ""}${done ? '<span class="badge">今日は合格</span>' : ""}</button>`;
  }
  function examGate() {
    const E = C.LISTEN_EXAM;
    if (!Engine.examOpen()) { SFX.play("glitch"); toast("リスニングのレッスンを1回終えると、本番チャレンジが出てきます", 2800); return; }
    const done = Engine.examPassedToday();
    confirmBox(`${I("phones", "ok")} 本番チャレンジに挑む？`,
      `英検と同じように、音声は<b>1回だけ</b>。<br>${I("pencil", "gold")} いろいろな形から ${E.size}問<br>${I("bulb", "gold")} ヒントと「文字で見る」はなし<br>${I("check", "ok")} ${E.size}問中 ${E.pass}問 正解で合格<br>${done ? "今日はもう合格しているので、ポイントはなし（練習になります）" : `${I("trophy", "gold")} 合格すると +${E.pts}pt（1日1回）`}<br><small>答えたあとは、何回でも聞き直せるよ</small>`,
      "挑む", () => startLesson(E.unit, { exam: true }));
  }
  SCREENS.unit = {
    html(id) {
      const u = Engine.data.units.find(x => x.id === id), us = Engine.unitStats(id), due = Engine.dueList().filter(q => q.unit === id).length;
      const nodes = [1, 2, 3, 4].map((lv, i) => {
        const b = us.by[lv], done = b.t && b.m === b.t, isCur = us.lv === lv, locked = lv > us.lv && !b.seen;
        const off = [-70, 30, 70, -20][i];
        return `<div class="node-wrap" style="transform:translateX(${off}px)">${isCur ? '<span class="now-tag">NOW</span>' : ""}
          <button class="node${isCur ? " cur" : done ? " done" : locked ? " lock" : ""}" data-lv="${lv}" aria-label="Lv${lv}">${locked ? IC.lock : done ? IC.check : IC.star}</button>
          <div class="node-lbl">Lv${lv} ${lvn(lv, id)}<small>習得 ${b.m}/${b.t}</small></div></div>`;
      }).join("");
      return `<div class="hdr"><button class="icon-btn" id="back" aria-label="もどる">${IC.back}</button><div style="font-weight:900;font-size:18px">${u.name}</div><span style="width:44px"></span></div>
        <div class="card"><div class="row between"><div><div class="k">UNIT ・ ${u.stage}</div><h2>${u.name}</h2><div class="sub" style="font-size:13px">${u.sub || ""}</div></div><div class="ring" style="width:64px;height:64px">${ring(us.mastered / us.total, 64)}<b>${us.mastered}</b></div></div>
        <p class="note" style="margin:10px 0 0">日をあけて3回正解すると「習得」。ヒント2まで見た正解は数えません。</p></div>
        ${id === C.LISTEN_EXAM.unit ? `<div style="margin-top:12px">${examCard()}</div>` : ""}
        ${cardEntry(id)}
        ${dojoEntry(id)}
        ${themeCard(Engine.themeStats(null, id), Engine.weakThemes(null, 3, id))}
        <div class="path">${nodes}</div>
        <div class="stack" style="margin-top:8px"><button class="btn" id="go"><span class="sheen"></span>${IC.play}この単元でレッスン</button>
        ${due ? `<button class="btn dark" id="rv">${IC.redo}出し直し ${due}問</button>` : ""}</div>`;
    },
    bind(r, id) {
      $("#back", r).onclick = () => go("map", null, { back: true });
      $("#go", r).onclick = () => startLesson(id);
      const xb = $("#exam", r); if (xb) xb.onclick = examGate;
      const rv = $("#rv", r); if (rv) rv.onclick = () => startLesson(id, { reviewOnly: true });
      const cb = $("#cards", r); if (cb) cb.onclick = () => go("cards", id);
      const db = $("#dojo", r); if (db) db.onclick = () => { dojo = null; go("dojo", id); };
      $$("[data-lv]", r).forEach(b => b.onclick = () => {
        const lv = +b.dataset.lv, us = Engine.unitStats(id);
        if (b.classList.contains("lock")) { SFX.play("glitch"); toast(`Lv${us.lv}で3問連続正解すると Lv${lv} に進めます`, 2600); return; }
        toast(`Lv${lv}：正答率 ${us.by[lv].tries ? Math.round(us.by[lv].ok / us.by[lv].tries * 100) : 0}%（${us.by[lv].tries}回）`);
      });
    }
  };

  /* ---------- v1.17.0 思い出しカード ---------- */
  function cardEntry(id) {
    const all = Engine.cardsOf(id); if (!all.length) return "";
    const due = Engine.cardsDue(id).length, got = Engine.cardsLearned(id);
    const d = S.days[Engine.today()] || {}, left = Math.max(0, C.CARDS.ptMax - (d.cardIds || []).length);
    const n = Math.min(due, C.CARDS.size);
    return `<button class="unit card-entry" id="cards"><div class="ring">${ring(got / all.length)}<b>${got}</b></div>
      <div class="grow"><div class="nm">思い出しカード</div><div class="ds">${due ? `今日のカード ${n}枚` : "今日の分はおわり"} ・ 頭で答えてからめくる</div></div>
      ${due && left ? `<span class="badge o">+${Math.min(left, n) * C.CARDS.pt}pt</span>` : ""}</button>`;
  }
  let cardSess = null;
  const newCardSess = id => ({ unit: id, deck: Engine.cardDeck(id), i: 0, open: false, rs: [] });
  SCREENS.cards = {
    html(id) {
      const u = Engine.data.units.find(x => x.id === id);
      if (!cardSess || cardSess.unit !== id) cardSess = newCardSess(id);
      const cs = cardSess;
      if (cs.i >= cs.deck.length) return cardsDone(u);
      const c = cs.deck[cs.i];
      return `<div class="hdr"><button class="icon-btn" id="back" aria-label="もどる">${IC.x}</button><div style="font-weight:900;font-size:16px">思い出しカード</div><span class="num sub" style="width:44px;text-align:right">${cs.i + 1}/${cs.deck.length}</span></div>
        <div class="cd-bar"><i style="width:${cs.i / cs.deck.length * 100}%"></i></div>
        <div class="cd-wrap"><button class="cd${cs.open ? " open" : ""}" id="flip" aria-label="カードをめくる">
          <div class="cd-face cd-front"><div class="k">${u.name} ・ ${c.k}</div><div class="cd-q">${c.f}</div><div class="cd-tip">${I("bulb", "gold")} 頭の中で答えてから<br><b>タップしてめくる</b></div></div>
          <div class="cd-face cd-back"><div class="k">こたえ</div><div class="cd-q small">${c.f}</div><div class="cd-a">${c.b}</div></div>
        </button></div>
        <div class="cd-rate${cs.open ? " on" : ""}">
          <div class="k" style="text-align:center;margin-bottom:8px">思い出せた？</div>
          <div class="cd-btns"><button class="cd-r ng" data-r="0"><b>わすれた</b><small>明日また</small></button><button class="cd-r mb" data-r="1"><b>あやしい</b><small>3日後</small></button><button class="cd-r ok" data-r="2"><b>おぼえてた</b><small>1週間後〜</small></button></div>
        </div>`;
    },
    bind(r, id) {
      const cs = cardSess, done = cs.i >= cs.deck.length;
      $("#back", r).onclick = () => { if (!done && cs.rs.length) Engine.cardsFinish(id, cs.rs); cardSess = null; go("unit", id, { back: true }); };
      const fl = $("#flip", r);
      if (fl) fl.onclick = () => { if (cs.open) return; cs.open = true; fl.classList.add("open"); $(".cd-rate", r).classList.add("on"); SFX.play("whoosh"); };
      $$("[data-r]", r).forEach(b => b.onclick = () => {
        if (!cs.open) return;
        const rr = +b.dataset.r, c = cs.deck[cs.i], res = Engine.cardRate(c, rr);
        cs.rs.push({ id: c.id, r: rr, pt: res.pt });
        SFX.play(rr === 2 ? "ok" : rr === 1 ? "tap" : "key");
        cs.i++; cs.open = false;
        if (cs.i >= cs.deck.length) { if (cs.rs.length) Engine.cardsFinish(id, cs.rs); SFX.play("fanfare"); }
        go("cards", id);
      });
      $$("[data-cd]", r).forEach(b => b.onclick = () => {
        const a = b.dataset.cd; cardSess = null;
        if (a === "again") go("cards", id);
        else if (a === "lesson") startLesson(id);
        else go("unit", id, { back: true });
      });
    }
  };
  function cardsDone(u) {
    const cs = cardSess, n = cs.rs.length, ok = cs.rs.filter(x => x.r === 2).length, mb = cs.rs.filter(x => x.r === 1).length, ng = n - ok - mb;
    const pts = cs.rs.reduce((a, x) => a + x.pt, 0), more = Engine.cardsDue(u.id).length;
    const face = !n ? "sleepy" : ok === n ? "joy" : ok >= n / 2 ? "happy" : "think";
    const line = !n ? "今日のカードはおわり。また明日ね" : ok === n ? "ぜんぶ思い出せた！" : ng ? `わすれた${ng}枚は、明日また出すよ` : "あやしいのは3日後にもう一回";
    return `<div class="hdr"><button class="icon-btn" id="back" aria-label="もどる">${IC.x}</button><div style="font-weight:900;font-size:16px">思い出しカード</div><span style="width:44px"></span></div>
      <div class="cd-end"><div class="bubble">${line}</div><img class="chara" src="img/chara/cat_${face}.webp" alt="月丸" width="104" height="127"></div>
      ${n ? `<div class="cd-tiles"><div><b class="num" style="color:var(--ok)">${ok}</b><small>おぼえてた</small></div><div><b class="num" style="color:var(--gold)">${mb}</b><small>あやしい</small></div><div><b class="num" style="color:var(--ng)">${ng}</b><small>わすれた</small></div></div>
      <div class="cd-pt"><span class="k">ポイント</span><b class="num">+${pts}pt</b>${pts ? "" : '<small>今日のカードのポイントは受け取りずみ</small>'}</div>` : ""}
      <p class="note" style="text-align:center;margin:14px 0">読み返すより「思い出す」ほうが記憶に残る。<br>日をあけて、またカードが出てきます。</p>
      <div class="stack">${more ? `<button class="btn" data-cd="again"><span class="sheen"></span>${IC.redo}つづけて ${Math.min(more, C.CARDS.size)}枚</button>` : ""}
      <button class="btn${more ? " dark" : ""}" data-cd="lesson">${more ? "" : '<span class="sheen"></span>'}${IC.play}この単元でレッスン</button>
      <button class="link-btn" data-cd="unit" style="align-self:center">単元にもどる</button></div>`;
  }

  /* ---------- v1.19.0 暗記道場 ---------- */
  // カードを覚えきるまで → 最後に漢字の見破り → クリアで島に「皆伝」のハンコ
  const HANKO = (big) => `<span class="hanko${big ? " big" : ""}" aria-label="皆伝">皆伝</span>`;
  const mmss = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  function dojoEntry(id) {
    const all = Engine.cardsOf(id); if (!all.length) return "";
    const info = Engine.dojoInfo(id);
    return `<button class="unit card-entry dojo-entry${info ? " cleared" : ""}" id="dojo"><div class="ring dj-ring">${info ? HANKO() : `<span class="hanko empty">道場</span>`}</div>
      <div class="grow"><div class="nm">暗記道場</div><div class="ds">${all.length}枚を覚えきるまで${info ? ` ・ 自己ベスト ${mmss(info.best)}` : " ・ テスト前の一気おぼえ"}</div></div>
      <span class="badge o">集中</span></button>`;
  }
  let dojo = null;
  function newDojo(id) {
    const deck = Engine.dojoDeck(id);
    return { unit: id, q: deck, total: deck.length, open: false, again: 0, run: 0, pts: 0, start: Date.now(), phase: "card", kj: Engine.dojoKanji(id, C.DOJO.kanji), ki: 0, kok: 0, picked: null, res: null };
  }
  SCREENS.dojo = {
    html(id) {
      const u = Engine.data.units.find(x => x.id === id);
      if (!dojo || dojo.unit !== id) dojo = newDojo(id);
      const d = dojo;
      if (d.phase === "done") return dojoDone(u);
      if (d.phase === "kanji") return dojoKanjiHTML(u);
      const c = d.q[0], left = d.q.length;
      return `<div class="hdr"><button class="icon-btn" id="back" aria-label="やめる">${IC.x}</button><div style="font-weight:900;font-size:16px">暗記道場</div><span class="num dj-left"><b>${left}</b><small>枚</small></span></div>
        <div class="dj-row"><span class="sub">${u.name} ・ のこり ${left}枚</span>${d.run >= 3 ? `<span class="badge o dj-run">${d.run}れんぞく！</span>` : ""}</div>
        <div class="cd-bar dj-bar"><i style="width:${left / d.total * 100}%"></i></div>
        <div class="cd-wrap"><button class="cd${d.open ? " open" : ""}" id="flip" aria-label="カードをめくる">
          <div class="cd-face cd-front"><div class="k">${c.k}</div><div class="cd-q">${c.f}</div><div class="cd-tip">${I("bulb", "gold")} 頭の中で答えてから<br><b>タップしてめくる</b></div></div>
          <div class="cd-face cd-back"><div class="k">こたえ</div><div class="cd-q small">${c.f}</div><div class="cd-a">${c.b}</div></div>
        </button></div>
        <div class="cd-rate${d.open ? " on" : ""}">
          <div class="k" style="text-align:center;margin-bottom:8px">思い出せた？</div>
          <div class="cd-btns dj-btns"><button class="cd-r ng" data-dj="0"><b>もう一回</b><small>${C.DOJO.again}枚あとに また出る</small></button><button class="cd-r ok" data-dj="1"><b>おぼえた</b><small>のこりが 1枚へる</small></button></div>
        </div>`;
    },
    bind(r, id) {
      const d = dojo;
      const bk = $("#back", r);
      if (bk) bk.onclick = () => {
        if (d.phase === "done") { dojo = null; go("unit", id, { back: true }); return; }
        confirmBox("道場をやめる？", "ここまでのタイムは残りません。もらったポイントはそのままです。", "やめる", () => { dojo = null; go("unit", id, { back: true }); }, true);
      };
      if (d.phase === "card") {
        const fl = $("#flip", r);
        fl.onclick = () => { if (d.open) return; d.open = true; fl.classList.add("open"); $(".cd-rate", r).classList.add("on"); SFX.play("whoosh"); };
        $$("[data-dj]", r).forEach(b => b.onclick = () => {
          if (!d.open) return;
          const c = d.q.shift();
          if (b.dataset.dj === "1") { d.pts += Engine.dojoGot(c); d.run++; if (d.run >= 3) SFX.play("combo", d.run); else SFX.play("ok"); }
          else { d.q.splice(Math.min(C.DOJO.again, d.q.length), 0, c); d.again++; d.run = 0; SFX.play("key"); }
          d.open = false;
          if (!d.q.length) { d.cardSec = Math.round((Date.now() - d.start) / 1000); d.phase = d.kj.length ? "kanji" : "done"; if (d.phase === "done") dojoEnd(id); SFX.play("fanfare"); }
          go("dojo", id);
        });
      } else if (d.phase === "kanji") {
        $$("[data-kj]", r).forEach(b => b.onclick = () => {
          if (d.picked !== null) return;
          const k = d.kj[d.ki], v = k.ch[+b.dataset.kj];
          d.picked = +b.dataset.kj;
          const ok = v === k.a; if (ok) d.kok++;
          $$("[data-kj]", r).forEach(x => { x.disabled = true; if (k.ch[+x.dataset.kj] === k.a) x.classList.add("good"); });
          if (!ok) b.classList.add("bad");
          SFX.play(ok ? "ok" : "ng");
          const nx = $("#kjnext", r); nx.disabled = false; nx.textContent = d.ki + 1 < d.kj.length ? "つぎへ" : "クリア！";
          $("#kjmsg", r).innerHTML = ok ? `<b style="color:var(--ok)">正解！</b>` : `<b style="color:var(--ng)">正しくは「${k.a}」</b>`;
        });
        $("#kjnext", r).onclick = () => {
          if (d.picked === null) return;
          d.ki++; d.picked = null;
          if (d.ki >= d.kj.length) { d.phase = "done"; dojoEnd(id); SFX.play("fanfare"); }
          go("dojo", id);
        };
      } else {
        $$("[data-dd]", r).forEach(b => b.onclick = () => {
          const a = b.dataset.dd; dojo = null;
          if (a === "lesson") startLesson(id); else go("unit", id, { back: true });
        });
      }
    }
  };
  function dojoEnd(id) {
    const d = dojo, sec = Math.round((Date.now() - d.start) / 1000);
    d.sec = sec;
    d.res = Engine.dojoFinish(id, { n: d.total, again: d.again, sec, kj: d.kok, kn: d.kj.length, pts: d.pts });
  }
  function dojoKanjiHTML(u) {
    const d = dojo, k = d.kj[d.ki];
    return `<div class="hdr"><button class="icon-btn" id="back" aria-label="やめる">${IC.x}</button><div style="font-weight:900;font-size:16px">暗記道場</div><span style="width:44px"></span></div>
      <div class="qtags"><span class="qtag lv">道場</span><span class="qtag">漢字の見破り ${d.ki + 1}/${d.kj.length}</span></div>
      <p class="qtext">${k.f}。<br><b class="dj-kq">正しい漢字はどれ？</b></p>
      <div class="chs">${k.ch.map((w, i) => `<button class="ch" data-kj="${i}"><span class="ck">${"ABCD"[i]}</span><span class="dj-kw">${w}</span></button>`).join("")}</div>
      <p class="note" id="kjmsg" style="text-align:center;min-height:22px;margin:14px 0">テストでは、まちがった漢字は×になります</p>
      <div class="lfoot"><button class="btn" id="kjnext" disabled>えらんでね</button></div>`;
  }
  function dojoDone(u) {
    const d = dojo, r = d.res || { prev: null, best: d.sec };
    const newBest = r.prev !== null && d.sec < r.prev, first = r.prev === null;
    const face = d.again === 0 ? "joy" : "happy";
    return `<div class="hdr"><button class="icon-btn" id="back" aria-label="とじる">${IC.x}</button><div style="font-weight:900;font-size:16px">暗記道場</div><span style="width:44px"></span></div>
      <div class="cd-end"><div class="bubble">${u.name}の${d.total}枚、<br>ぜんぶ覚えきった！</div><img class="chara" src="img/chara/cat_${face}.webp" alt="月丸" width="104" height="127"></div>
      <div class="dj-stamp">${HANKO(true)}</div>
      <div class="dj-best">${first ? "はじめてのクリア！" : newBest ? `自己ベスト更新！ ${mmss(r.prev)} → ${mmss(d.sec)}` : `自己ベストは ${mmss(r.best)}`}</div>
      <div class="cd-tiles"><div><b class="num">${mmss(d.sec)}</b><small>タイム</small></div><div><b class="num" style="color:var(--ng)">${d.again}</b><small>もう一回</small></div><div><b class="num" style="color:var(--ok)">${d.kok}/${d.kj.length}</b><small>漢字</small></div></div>
      <div class="cd-pt"><span class="k">ポイント</span><b class="num">+${d.pts}pt</b>${d.pts ? "" : '<small>今日のカードのポイントは受け取りずみ</small>'}</div>
      <p class="note" style="text-align:center;margin:14px 0">${first ? `マップの${u.name}の島に「皆伝」のハンコがつきました` : "テスト前に、もう一度やるとさらに速くなるよ"}</p>
      <div class="stack"><button class="btn" data-dd="lesson"><span class="sheen"></span>${IC.play}この島でレッスン</button>
      <button class="link-btn" data-dd="unit" style="align-self:center">島にもどる</button></div>`;
  }

  /* テーマごとの正解率（単元の画面・親の画面） */
  function themeCard(all, weak, showUnit) {
    const pct = b => b.rate === null ? "−" : Math.round(b.rate * 100) + "%";
    const rows = all.map(b => `<div class="kv"><span>${showUnit ? `<span class="sub" style="font-size:12px">${b.unitName}</span> ` : ""}${b.k}${weak.some(w => w.unit === b.unit && w.k === b.k) ? ' <span class="badge w">ニガテ</span>' : ""}</span><span class="num">${pct(b)}<span class="sub" style="font-size:12px">（${b.tries}回）</span></span></div>`).join("");
    return `<div class="card flat"><div class="row between" style="margin-bottom:4px"><div class="k">THEME ・ テーマ別</div><span class="note">正解率</span></div>${rows || '<div class="empty" style="padding:8px">まだありません</div>'}<p class="note" style="margin:6px 0 0">3回以上解いて正解率が80%より低いテーマに「ニガテ」がつきます</p></div>`;
  }

  /* ---------- レッスン ---------- */
  function startLesson(unit, opts) {
    SFX.unlock();
    sess = Engine.startBoost(Engine.newSession(unit, opts));
    if (opts && opts.gate) sess.gate = opts.gate; // v1.44.0 英検の門から始めたら、終わったら門へもどる
    sess.mStart = sess.unit && Engine.data.units.some(u => u.id === sess.unit) ? Engine.unitStats(sess.unit).mastered : null; // v1.16.0 クリア画面の島メーター
    if (opts && opts.reviewOnly && !sess.reviews.length) { toast("出し直しの問題はありません"); return; }
    SFX.play("whoosh");
    nextQ();
  }
  function nextQ(force) {
    stopTimer(); auStop(); document.body.classList.remove("once-on");
    hideSheet();
    // force：テスト用（その問題を「新しい問題」として出す）
    cur = typeof force === "string" ? { q: Engine.data.questions.find(x => x.id === force), review: false } : Engine.pick(sess);
    if (typeof force === "string") sess.used.push(force);
    if (!cur) return endLesson();
    lessonState = { sel: null, vals: (cur.q.inp || []).map(() => ""), field: 0, hints: 0, done: false, order: cur.q.c ? shuffle(cur.q.c.map((_, k) => k)) : cur.q.pk ? shuffle(cur.q.pk.map((_, k) => k)) : cur.q.ord ? shuffleNot(cur.q.ord.map((_, k) => k)) : [], seq: [], pick: [], cut: [] };
    go("lesson");
  }
  // 正しい答えを文字にする（並べかえは番号つきの行）
  function answerText(q) {
    if (q.ord && q.w) { const t = q.ord.filter(x => x[1] >= 0).map(x => x[0]).join(" "), xs = q.ord.filter(x => x[1] < 0).map(x => x[0]); return `<span class="en-ans">${t[0].toUpperCase() + t.slice(1)}${q.end || "."}</span>${xs.length ? `<br><span class="sub">使わない語：${xs.join("・")}</span>` : ""}`; }
    if (q.pk) return `<span class="en-ans">${q.say.split(" ").map((w, n) => q.gap.split(" ")[n].startsWith("（") ? `<u>${w}</u>` : w).join(" ")}</span>`;
    if (q.sp) return `<span class="en-ans"><s>${[].concat(q.ans).map(i => q.sp[i]).join(" ")}</s> → ${q.fix}</span>`;
    if (q.ord) return '<ol class="ord-ans">' + q.ord.map(x => `<li>${x[0]}</li>`).join("") + "</ol>";
    if (q.wr) return `<span class="wr-a">${q.wr}</span>`;
    if (q.kd) return `<span class="kd-a">${q.yomi}</span><br><span class="sub">読む順：${q.kdo.map(i => q.kd[i][0]).join(" → ")}</span>`;
    if (q.cut) return `<span class="cut-a">${q.cut.join('<i>／</i>')}</span>`;
    if (q.c) return q.c[q.ans];
    return q.inp.map((x, k) => `${x.l} ${String(q.ans[k]).split("|")[0].replace(/-/g, "−")} ${x.u || ""}`).join("　");
  }
  // 並べかえは、最初から正しい順にならばないように
  function shuffleNot(a) { for (let n = 0; n < 8; n++) { shuffle(a); if (a.some((v, i) => v !== i)) break; } return a; }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; }
  SCREENS.lesson = {
    html() {
      const q = cur.q, ls = lessonState;
      const prog = sess.i / sess.size * 100;
      const piNote = q.inp && q.inp.some(x => /π/.test(x.u || "")) ? '<p class="note pi-note">π はつけずに、π の前の数を入れよう（例：45π → 45）</p>' : "";
      const body = q.pk
        ? `<div class="gap">${q.gap}</div><div class="sp-lead"><span>${I("ear")} 聞こえた語を2つタップ</span></div><div class="sp pk">${ls.order.map(k => `<button class="sp-w pk-w" data-k="${k}">${q.pk[k]}</button>`).join("")}</div>`
        : q.sp
        ? `<div class="sp-lead"><span>${I("search")} まちがっているところを1か所タップ</span></div><div class="sp">${q.sp.map((w, k) => `<button class="sp-w" data-k="${k}">${w}</button>`).join("")}</div>`
        : q.ord && q.w
        ? `<div class="ord words"><div class="ord-seq" id="oseq"></div><div class="k" style="margin:14px 0 6px">単語をタップしてならべよう</div><div class="ord-pool" id="opool"></div></div>`
        : q.ord
        ? `<div class="ord"><div class="k" style="margin:14px 0 6px">あなたの順番</div><div class="ord-seq" id="oseq"></div><div class="k" style="margin:14px 0 6px">タップして上にならべよう</div><div class="ord-pool" id="opool"></div></div>`
        : q.kd
        ? `<div class="sp-lead"><span>${I("search")} 読む順に漢字をタップ（もう一度タップでやり直し）</span></div><div class="kd" id="kd">${q.kd.map((t, k) => `<button class="kd-t" data-k="${k}" aria-label="${t[0]}"><span class="kd-c">${t[0]}</span>${t[1] ? `<span class="kd-o">${t[1]}</span>` : ""}${t[2] ? `<span class="kd-m">${t[2]}</span>` : ""}<span class="kd-n"></span></button>`).join("")}</div><div class="kd-line" id="kdl"></div>`
        : q.cut
        ? `<div class="sp-lead"><span>${I("search")} 区切るところ（文字と文字のあいだ）をタップ</span></div><div class="cut" id="cut">${[...q.cut.join("")].map((ch, i, a) => `<span class="cut-c" data-i="${i}">${ch}</span>` + (i < a.length - 1 && !/[。、]/.test(a[i + 1]) ? `<button class="cut-g" data-g="${i}" aria-label="${i + 1}文字目のあとで区切る"></button>` : "")).join("")}</div><p class="note cut-note">${q.kind === "単語" ? "「ネ」を入れて切れるのが文節。単語は、それをさらに細かく分ける" : "「ネ」を入れて自然に切れるところが、文節の切れ目"}</p>`
        : q.wr && kkOn(q)
        ? kkHTML(q, ls)
        : q.wr
        ? `<div class="wr" id="wr"><div class="wr-boxes">${[...q.wr].map((ch, k) => `<div class="wr-box"><canvas data-w="${k}" aria-label="${k + 1}文字目を書く"></canvas><span class="wr-ans" aria-hidden="true">${ch}</span></div>`).join("")}</div>
          <div class="wr-tools"><span class="note">指で書こう。とめ・はね・はらいまでていねいに</span><button class="wr-clr" id="wrClr">${IC.redo}書きなおす</button></div>
          <div class="wr-judge hide" id="wrJ"><p class="wr-q">お手本と重ねてみよう。書けた？</p><div class="wr-btns"><button class="btn dark" id="wrNg">${IC.ng}ちがった</button><button class="btn" id="wrOk">${IC.ok}書けた</button></div></div></div>`
        : q.c
        ? `<div class="chs">${ls.order.map((k, i) => `<button class="ch" data-k="${k}"><span class="ck">${"ABCD"[i]}</span><span>${q.c[k]}</span></button>`).join("")}</div>`
        : `<div class="inps">${q.inp.map((x, k) => `<div class="inp">${x.l ? `<label>${x.l}</label>` : ""}<div class="field" data-f="${k}" role="textbox" tabindex="0" aria-label="${esc(x.l || "答え")}"></div>${x.u ? `<span class="u">${x.u}</span>` : ""}</div>`).join("")}</div>${piNote}`;
      const boss = sess.boss ? `<div class="boss-bar"><span class="hearts" aria-label="のこりハート">${hearts()}</span><div class="tbar"><i id="tbar"></i></div><b class="num" id="tsec">${C.BOSS.sec}</b></div>` : "";
      return `<div class="ltop"><button class="icon-btn" id="quit" aria-label="やめる">${IC.x}</button><div class="lbar"><i style="width:${prog}%"></i></div><div class="combo num" id="combo">${sess.combo >= 2 ? "×" + sess.combo : ""}</div></div>
        ${boss}<div class="qtags">${sess.boss ? `<span class="qtag bosst">${I("oni")} ボス戦</span>` : ""}${sess.exam ? `<span class="qtag bosst">${I("phones")} 本番チャレンジ</span>` : ""}<span class="qtag lv">Lv${q.lv}</span>${isKK(q.unit) ? `<span class="qtag">漢検4級 ・ ${q.k}</span>` : `<span class="qtag">${ANG[q.a]}${q.kind ? "（" + q.kind + "）" : ""}</span>`}${q.tag ? `<span class="qtag">${q.tag}</span>` : ""}${ekJo(q.unit) ? `<span class="qtag">英検 ${ekJo(q.unit).jo}</span>` : ""}${cur.review ? '<span class="qtag rv">出し直し</span>' : ""}${sess.theme && !isKK(q.unit) ? '<span class="qtag">特訓</span>' : ""}${sess.boost ? `<span class="qtag boost">${IC.bolt.replace("<svg", '<svg width="11" height="11" style="vertical-align:-1px"')} ×${sess.boost}</span>` : ""}</div>
        ${cur.review ? `<div class="rv-note"><b>${I("redo")} 前にまちがえた問題${cur.ngAt ? `（${Number(cur.ngAt.slice(5, 7))}/${Number(cur.ngAt.slice(8, 10))}）` : ""}</b><span>もう一度チャレンジ！ 正解すると次は3日後、まちがえたら明日また出ます</span></div>` : ""}
        ${q.ps ? `<div class="ek-ps" id="ekPs">${q.ps}</div>` : ""}<p class="qtext">${q.t}</p>${q.au ? `<div class="au"><button class="au-b" data-r="n">${I("speaker")}<span class="au-l">${isOnce() ? "1回だけ再生" : "ふつう"}</span></button><button class="au-b slow" data-r="s">${I("turtle")}ゆっくり</button></div><div class="au-sub"><span id="aumsg"></span><button class="au-txt" id="autxt">音が出ないときは：文字で見る</button></div>${sess.exam ? "" : `<label class="once-sw"><input type="checkbox" id="onceSw"${S.settings.once ? " checked" : ""}><span>${I("target")} 1回だけモード<small>英検の本番と同じ。音声は1回だけ・ゆっくりなし</small></span></label>`}` : ""}${q.ask ? `<div class="ask"><b>QUESTION</b><span class="ask-t">${q.ask}</span><span class="ask-h">質問は音声の最後に流れるよ（本番と同じ）</span></div>` : ""}${FIG(q.fig)}${body}
        <div class="hints${sess.boss || sess.exam ? " hide" : ""}"><button class="hint-btn" id="hint">${IC.bulb}${q.cj ? "ヒント（日本語にする）" : "ヒント"}</button><div id="hs" class="stack" style="gap:10px"></div></div>
        <div class="lfoot${q.wr && kkOn(q) ? " hide" : ""}"><button class="btn" id="chk" disabled>チェック</button></div>`;
    },
    bind(r) {
      const q = cur.q, ls = lessonState;
      $("#quit", r).onclick = () => sess.boss
        ? confirmBox("ボスから逃げる？", "逃げると負けになります。ここまでの答えは記録されています。", "逃げる", () => { sess.boss.fled = true; endLesson(); }, true)
        : confirmBox("レッスンをやめる？", "ここまでの答えは記録されています。", "やめる", () => { if (sess.results.length) endLesson(); else go(isKK(sess.unit) ? "kanken" : sess.gate || "home", null, { back: true }); }, true, "つづける");
      if (sess.boss) startTimer();
      if (q.ord) paintOrd();
      const eps = $("#ekPs", r), eon = eps && $(".ps-on", eps); if (eon) eps.scrollTop = Math.max(0, eon.offsetTop - 70);
      else if (q.pk) $$(".pk-w", r).forEach(b => b.onclick = () => {
        if (ls.done) return;
        const k = +b.dataset.k, n = q.ans.length;
        if (ls.pick.includes(k)) ls.pick = ls.pick.filter(x => x !== k);
        else { if (ls.pick.length >= n) ls.pick.shift(); ls.pick.push(k); }
        $$(".pk-w", r).forEach(x => x.classList.toggle("on", ls.pick.includes(+x.dataset.k)));
        SFX.play("pick"); updChk();
      });
      else if (q.sp) $$(".sp-w", r).forEach(b => b.onclick = () => {
        if (ls.done) return;
        $$(".sp-w", r).forEach(x => x.classList.remove("on")); b.classList.add("on");
        ls.sel = +b.dataset.k; SFX.play("pick"); updChk();
      });
      else if (q.kd) bindKd(r);
      else if (q.cut) bindCut(r);
      else if (q.wr && kkOn(q)) bindKk(r);
      else if (q.wr) bindWr(r);
      else if (q.c) $$(".ch", r).forEach(b => b.onclick = () => {
        if (ls.done) return;
        $$(".ch", r).forEach(x => x.classList.remove("on")); b.classList.add("on");
        ls.sel = +b.dataset.k; SFX.play("pick"); updChk();
      });
      else {
        $$(".field", r).forEach(f => { f.onclick = () => { if (!ls.done) { ls.field = +f.dataset.f; showKbd(); paintFields(); } }; f.onkeydown = e => { if (e.key === "Enter") f.click(); }; });
        setTimeout(() => { if (!ls.done && route === "lesson" && cur && cur.q === q && lessonState === ls) { ls.field = 0; showKbd(); paintFields(); } }, 380);
      }
      if (q.au) {
        ls.plays = 0; paintOnce();
        $$(".au-b", r).forEach(b => b.onclick = () => playAu(q, b.dataset.r));
        const os = $("#onceSw", r);
        if (os) os.onchange = () => { S.settings.once = os.checked; Store.save(); SFX.play("pick"); paintOnce(); toast(os.checked ? "1回だけモード：音声は1回だけ。本番のつもりで！" : "1回だけモードをやめました。何回でも聞けます"); };
        $("#autxt", r).onclick = () => {
          if (ls.textShown) return; ls.textShown = true;
          const d = document.createElement("div"); d.className = "hbox";
          d.innerHTML = `<b>英文（ヒント2あつかい）</b>${q.h[1]}`;
          $("#hs", r).appendChild(d);
          if (ls.hints < 2) { ls.hints = 2; const hb = $("#hint", r); hb.innerHTML = IC.bulb + "ヒントはここまで"; hb.disabled = true; }
          $("#autxt", r).disabled = true; SFX.play("hint");
          setTimeout(() => d.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
        };
        setTimeout(() => { if (route === "lesson" && cur && cur.q === q && lessonState === ls && !ls.done) playAu(q, "n", true); }, 450);
      }
      $("#hint", r).onclick = () => {
        if (ls.hints >= hintMax() || ls.done) return;
        const d = document.createElement("div"); d.className = "hbox";
        // 会話（v1.14.0）：ヒント1は「質問の意味」と「選択肢の日本語」（画面にならんでいる順）
        const body = ls.hints === 0 && q.cj ? `${q.h[0]}<div class="cj">${ls.order.map((k, i) => `<div><span class="ck">${"ABCD"[i]}</span><span>${q.c[k]}<small>${q.cj[k]}</small></span></div>`).join("")}</div>` : q.h[ls.hints];
        d.innerHTML = `<b>HINT ${ls.hints + 1}</b>${body}`;
        $("#hs", r).appendChild(d); ls.hints++; SFX.play("hint");
        paintHint();
        if (ls.hints >= 2) { ls.textShown = true; const at = $("#autxt", r); if (at) at.disabled = true; }
        setTimeout(() => d.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
      };
      $("#chk", r).onclick = () => q.wr && !ls.rev ? wrReveal() : check();
    }
  };
  /* v1.39.0 漢文の読む順：漢字を読む順にタップ（タップずみの字をもう一度タップすると、そこから後をやり直し） */
  function bindKd(r) {
    const ls = lessonState;
    $$(".kd-t", r).forEach(b => b.onclick = () => {
      if (ls.done) return;
      const k = +b.dataset.k, at = ls.seq.indexOf(k);
      ls.seq = at >= 0 ? ls.seq.slice(0, at) : ls.seq.concat(k);
      paintKd(); SFX.play("pick"); updChk();
    });
    paintKd();
  }
  function paintKd() {
    const q = cur.q, ls = lessonState, done = ls.done;
    $$(".kd-t").forEach(b => {
      const k = +b.dataset.k, at = ls.seq.indexOf(k), right = q.kdo.indexOf(k);
      b.classList.toggle("on", at >= 0);
      b.querySelector(".kd-n").textContent = done ? right + 1 : at >= 0 ? at + 1 : "";
      if (done) { b.disabled = true; b.classList.add(ls.seq[right] === k ? "good" : "bad"); }
    });
    const l = $("#kdl"); if (!l) return;
    const seq = done ? q.kdo : ls.seq;
    l.innerHTML = seq.length ? seq.map(k => `<b>${q.kd[k][0]}</b>`).join("<i>→</i>") : '<span class="sub kd-hint">左下＝返り点　右下＝送り仮名</span>';
  }
  /* v1.38.0 文節・単語の区切り：文字と文字のあいだをタップして「／」を入れる（文字をタップしても、近いほうのあいだが切りかわる） */
  function bindCut(r) {
    const ls = lessonState, box = $("#cut", r), n = [...cur.q.cut.join("")].length;
    box.onclick = e => {
      if (ls.done) return;
      let g = -1; const gb = e.target.closest(".cut-g"), cc = e.target.closest(".cut-c");
      if (gb) g = +gb.dataset.g;
      else if (cc) { const i = +cc.dataset.i, b = cc.getBoundingClientRect(); g = e.clientX < b.left + b.width / 2 ? i - 1 : i; }
      if (g < 0 || g >= n - 1) return;
      ls.cut = ls.cut.includes(g) ? ls.cut.filter(x => x !== g) : ls.cut.concat(g).sort((a, b) => a - b);
      $$(".cut-g", box).forEach(b => b.classList.toggle("on", ls.cut.includes(+b.dataset.g)));
      SFX.play("pick"); updChk();
    };
  }
  /* ---------- v1.41.0 書き取りパッド：紙と同じように書く → 「できた」でまとめて判定 → お手本が後ろに重なる ---------- */
  // v1.42.0 書く前に字の形は見せない（書き順アニメは、答え合わせのあとだけ）
  // 「つぎの1画」＝押したときだけ、つぎの画がうすく出る（ヒント1あつかい）
  const kkOn = q => !!(window.Kaki && Kaki.has(q.wr));
  function kkHTML(q, ls) {
    ls.kk = { k: 0, miss: 0, order: 0, rev: 0, short: 0, give: false, tip: 0, allow: 0, phase: "write" };
    const chs = [...q.wr];
    return `<div class="kk" id="kk">
      ${chs.length > 1 ? `<div class="kk-slots">${chs.map((ch, k) => `<div class="kk-slot" data-k="${k}"><span class="kk-q">${k + 1}</span></div>`).join("")}</div>` : ""}
      <div class="kk-pad" id="kkPad"></div>
      <div class="kk-demo hide" id="kkDemo"><div class="kk-demo-pad" id="kkDemoPad"></div><span class="kk-demo-l">書き順</span></div>
      <div class="kk-write"><button class="wr-clr" id="kkUndo" disabled>${I("back")}1画もどす</button><button class="wr-clr" id="kkClr" disabled>${I("redo")}全部消す</button><button class="btn kk-ok" id="kkOk" disabled>${I("ok")}できた</button></div>
      <p class="kk-msg" id="kkMsg"></p>
      <div class="kk-tools"><button class="wr-clr" id="kkHint" disabled>${I("bulb")}つぎの1画</button><button class="wr-clr" id="kkShow" disabled>${I("play")}書き順を見る</button><button class="wr-clr" id="kkGive">${I("help")}わからない</button></div></div>`;
  }
  function bindKk(r) {
    const ls = lessonState, q = cur.q, kk = ls.kk, chs = [...q.wr], box = $("#kkPad", r), msg = $("#kkMsg", r);
    const live = () => lessonState === ls && route === "lesson" && !ls.done;
    const later = (f, ms) => setTimeout(() => { if (live()) f(); }, ms);
    const bUndo = $("#kkUndo", r), bClr = $("#kkClr", r), bOk = $("#kkOk", r), bHint = $("#kkHint", r);
    let pad = null;
    kk.allow = chs.reduce((s, ch) => s + Math.max(1, Math.floor(Kaki._strokes(ch).length / 6)), 0);
    const slot = (k, cls, html) => { const s = $(`.kk-slot[data-k="${k}"]`, r); if (!s) return; s.className = "kk-slot" + (cls ? " " + cls : ""); if (html != null) s.innerHTML = html; };
    const blank = k => slot(k, "", `<span class="kk-q">${k + 1}</span>`);
    const say = t => { msg.innerHTML = t; };
    const okLabel = t => { bOk.innerHTML = t === "next" ? I("play") + "つぎの字へ" : t === "end" ? I("play") + "結果へ" : I("ok") + "できた"; };
    const bShow = $("#kkShow", r), demoBox = $("#kkDemo", r);
    const tools = n => { const w = kk.phase === "write"; bUndo.disabled = bClr.disabled = !w || !n; bOk.disabled = kk.phase === "rev" ? false : !w || !n; bHint.disabled = !w; bShow.disabled = kk.phase !== "rev"; const gv = $("#kkGive", r); if (gv) gv.disabled = kk.phase === "rev"; };
    const mk = (k, o) => { if (pad) pad.destroy(); slot(k, "cur"); kk.k = k; return (pad = Kaki.pad(box, chs[k], Object.assign({ label: chs.length > 1 ? `${k + 1}文字目` : "漢字", onChange: tools }, o))); };
    const of = k => chs.length > 1 ? `（${k + 1}文字目）` : "";
    // 何も見ずに書く。線は書いたまま残る
    function writeChar(k) {
      if (!live()) return;
      kk.phase = "write"; okLabel();
      say(`${I("pencil")} <b>何も見ないで書こう</b>${of(k)}　書けたら「できた」`);
      chs.forEach((ch, j) => { if (j > k) blank(j); });
      demoBox.classList.add("hide");
      mk(k).start(); tools(0);
    }
    // 「できた」：まとめて判定して、お手本を後ろに重ねる
    function grade() {
      const k = kk.k, res = pad.grade(); if (!res) return;
      kk.miss += res.miss; kk.order += res.order; kk.rev += res.rev; kk.short += res.short;
      kk.phase = "rev"; tools(0); SFX.play("pick");
      slot(k, res.miss || res.short ? "did warn" : "did", Kaki.mini(chs[k]));
      const bits = [];
      if (res.short) bits.push(`<b>画数が${res.short}画足りない</b>`);
      if (res.extra) bits.push(`<b>合わない線 ${res.extra}本</b>（赤）`);
      if (res.lack) bits.push(`<b>足りない画 ${res.lack}画</b>（オレンジのお手本）`);
      if (res.rev) bits.push("書く向きが逆の線があったかも");
      say(`${I("search")} 金色の細い線がお手本。` + (bits.length ? bits.join("／") : "<b>ぜんぶの画がお手本と合った</b>"));
      // 書き順は答え合わせのあとだけ見られる。見くらべてから、つぎへ
      okLabel(k + 1 < chs.length ? "next" : "end");
    }
    function finish() { kk.phase = "fin"; ls.self = !kk.give && !kk.short && kk.miss <= kk.allow; check(); }  // 画数が足りないときは、ほかが合っていても不正解
    bUndo.onclick = () => { if (!live() || !pad) return; pad.undo(); SFX.play("key"); };
    bClr.onclick = () => { if (!live() || !pad) return; pad.clear(); SFX.play("key"); };
    bOk.onclick = () => {
      if (!live() || !pad) return;
      if (kk.phase === "write") grade();
      else if (kk.phase === "rev") { if (kk.k + 1 < chs.length) writeChar(kk.k + 1); else { bOk.disabled = true; finish(); } }
    };
    bHint.onclick = () => {
      if (!live() || !pad || kk.phase !== "write") return;
      if (!pad.hint()) return;
      kk.tip++; SFX.play("hint");
      if (ls.hints < 1) { ls.hints = 1; paintHint(); }
      say(`${I("bulb")} 光った線がつぎの画`);
    };
    // 答え合わせのあと：書いた字は残したまま、となりの小さい枠で書き順アニメ
    let demoPad = null;
    bShow.onclick = () => {
      if (!live() || kk.phase !== "rev") return;
      SFX.play("hint");
      demoBox.classList.remove("hide");
      if (demoPad) demoPad.destroy();
      demoPad = Kaki.pad($("#kkDemoPad", r), chs[kk.k], { label: "書き順" });
      demoPad.demo(0.9);
      kk.demo = demoPad;
    };
    $("#kkGive", r).onclick = () => { if (!live()) return; kk.give = true; ls.self = false; check(); };
    kk.pad = () => pad;
    writeChar(0);
  }
  function kkFinish(ok) {
    const ls = lessonState, q = cur.q, kk = ls.kk, chs = [...q.wr];
    $$(".kk-slot").forEach((s, k) => { s.className = "kk-slot did " + (ok ? "good" : "bad"); s.innerHTML = Kaki.mini(chs[k]); });
    const pad = kk.pad && kk.pad();
    // 書いた線とお手本の重なりは残す。「わからない」のときだけ、お手本を出す
    if (kk.give || !pad || pad.mode !== "rev") { if (pad) pad.destroy(); const box = $("#kkPad"); if (box) Kaki.pad(box, chs[Math.min(kk.k, chs.length - 1)]).show(); }
    else pad.settle(ok);
    $("#kk").classList.add("done", ok ? "good" : "bad");
    $$("#kk .kk-tools button, #kk .kk-write button").forEach(b => b.disabled = true);
    const parts = [];
    if (kk.give) parts.push("「わからない」を選んだので、明日もう一度出ます");
    else {
      if (kk.short) parts.push(`画数が ${kk.short}画 足りない`);
      parts.push(kk.miss ? `書きまちがい ${kk.miss}画（${kk.allow}画までなら正解）` : "書きまちがい 0画");
      if (kk.order) parts.push(`書き順ちがい ${kk.order}画`);
    }
    $("#kkMsg").innerHTML = parts.join("<br>");
  }
  /* v1.37.0 漢字の書き：指で書く → お手本と重ねる → 自分で○×（手書きアプリの「お手本合わせ」の形） */
  function bindWr(r) {
    const ls = lessonState;
    ls.inked = false;
    $$("canvas[data-w]", r).forEach(cv => {
      const box = cv.parentElement, dpr = Math.min(3, window.devicePixelRatio || 1);
      const sz = () => box.clientWidth;
      const fit = () => { const w = sz(); cv.width = w * dpr; cv.height = w * dpr; const a = $(".wr-ans", box); if (a) a.style.fontSize = Math.round(w * 0.8) + "px"; };
      fit();
      const g = cv.getContext("2d");
      let down = false, lx = 0, ly = 0;
      const pos = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * dpr, (e.clientY - b.top) * dpr]; };
      const pen = () => { g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = g.fillStyle = "#eef0f6"; g.lineWidth = Math.max(3, sz() * dpr * 0.03); };
      cv.onpointerdown = e => { if (ls.rev || ls.done) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} down = true; [lx, ly] = pos(e); pen(); g.beginPath(); g.arc(lx, ly, g.lineWidth / 2, 0, Math.PI * 2); g.fill(); if (!ls.inked) { ls.inked = true; updChk(); } };
      cv.onpointermove = e => { if (!down) return; e.preventDefault(); const [x, y] = pos(e); pen(); g.beginPath(); g.moveTo(lx, ly); g.lineTo(x, y); g.stroke(); lx = x; ly = y; };
      cv.onpointerup = cv.onpointercancel = () => { down = false; };
    });
    $("#wrClr", r).onclick = () => { if (ls.rev || ls.done) return; $$("canvas[data-w]", r).forEach(cv => cv.getContext("2d").clearRect(0, 0, cv.width, cv.height)); ls.inked = false; SFX.play("key"); updChk(); };
    $("#wrOk", r).onclick = () => { if (ls.done) return; ls.self = true; check(); };
    $("#wrNg", r).onclick = () => { if (ls.done) return; ls.self = false; check(); };
  }
  function wrReveal() {
    const ls = lessonState; if (!ls.inked || ls.rev) return;
    ls.rev = true; SFX.play("pick");
    $("#wr").classList.add("rev"); $("#wrJ").classList.remove("hide"); $("#wrClr").disabled = true;
    $("#chk").parentElement.classList.add("hide"); $("#hint").disabled = true;
    setTimeout(() => { const j = $("#wrJ"); if (j) j.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, 60);
  }
  /* リスニング：音声ファイルを再生（v1.12.0） */
  const auEl = new Audio(); auEl.preload = "auto";
  let auBtn = null;
  function auStop() { try { auEl.pause(); } catch (e) {} if (auBtn) auBtn.classList.remove("on"); auBtn = null; }
  auEl.onended = () => { if (auBtn) auBtn.classList.remove("on"); auBtn = null; if (route === "lesson" && lessonState) paintOnce(); };
  /* v1.14.0 1回だけモード（設定でON、または本番チャレンジ）。答えたあとは何回でも聞ける */
  function isOnce() { return !!(cur && cur.q.au && (S.settings.once || (sess && sess.exam)) && !(lessonState && lessonState.done)); }
  function hintMax() { return sess && sess.exam ? 0 : isOnce() ? 1 : 2; }
  function paintHint() {
    const hb = $("#hint"), ls = lessonState; if (!hb || !ls) return;
    if (ls.done) { hb.disabled = true; return; }
    const mx = hintMax();
    hb.disabled = ls.hints >= mx;
    hb.innerHTML = IC.bulb + (ls.hints >= mx ? (mx < 2 && ls.hints < 2 ? "ヒントはここまで（1回だけモード）" : "ヒントはここまで") : ls.hints === 0 ? (cur.q.cj ? "ヒント（日本語にする）" : "ヒント") : "ヒント2（見ると習得に数えない）");
  }
  function paintOnce() {
    const on = isOnce(), ls = lessonState;
    document.body.classList.toggle("once-on", on);
    const l = $(".au-b[data-r=n] .au-l"), b = $(".au-b[data-r=n]");
    if (l) l.textContent = on ? (ls.plays ? "再生ずみ" : "1回だけ再生") : "ふつう";
    if (b) b.disabled = on && ls.plays > 0 && auBtn !== b;
    if (ls.done) { const at = $("#autxt"); if (at) at.disabled = true; }
    paintHint();
  }
  function playAu(q, rate, auto) {
    const ls = lessonState;
    if (isOnce() && (ls.plays > 0 || rate !== "n")) return;
    auStop();
    const b = $(`.au-b[data-r="${rate}"]`), msg = $("#aumsg");
    auEl.src = `audio/${q.au}_${rate}.mp3`;
    let p; try { auEl.currentTime = 0; p = auEl.play(); } catch (e) { p = Promise.reject(e); }
    if (b) { b.classList.add("on"); auBtn = b; }
    Promise.resolve(p).then(() => { if (msg) msg.textContent = ""; if (isOnce()) { ls.plays++; paintOnce(); } }).catch(() => {
      if (b) b.classList.remove("on"); auBtn = null;
      if (msg) msg.textContent = auto ? "音声ボタンをタップして聞こう" : "音が出ないときは、消音スイッチと音量を確かめてね";
    });
  }
  /* ボス戦：ハートと1問ごとのタイマー */
  let timer = 0;
  function hearts() { const all = C.BOSS.miss + 1, left = Math.max(0, all - sess.boss.miss); return I("heartF").repeat(left) + '<span class="lost">' + I("heart").repeat(all - left) + "</span>"; }
  function stopTimer() { clearInterval(timer); timer = 0; }
  function startTimer() {
    stopTimer();
    const ls = lessonState, end = Date.now() + C.BOSS.sec * 1000;
    timer = setInterval(() => {
      if (ls !== lessonState || ls.done || route !== "lesson") return stopTimer();
      const left = Math.max(0, end - Date.now()), bar = $("#tbar"), sec = $("#tsec");
      if (bar) { bar.style.width = (left / (C.BOSS.sec * 10)) + "%"; bar.classList.toggle("low", left < 10000); }
      if (sec) sec.textContent = Math.ceil(left / 1000);
      if (!left) { stopTimer(); check(true); }
    }, 100);
  }
  // 並べかえ問題の表示
  function paintOrd() {
    const ls = lessonState, q = cur.q, seq = $("#oseq"), pool = $("#opool");
    if (!seq) return;
    seq.innerHTML = ls.seq.length ? ls.seq.map((k, i) => `<button class="ord-item on" data-k="${k}">${q.w ? "" : `<b class="num">${i + 1}</b>`}<span>${q.ord[k][0]}</span></button>`).join("") : `<div class="ord-empty">${q.w ? "ここに英文ができます" : "ここに順番にならびます"}</div>`;
    pool.innerHTML = ls.order.filter(k => !ls.seq.includes(k)).map(k => `<button class="ord-item" data-k="${k}"><span>${q.ord[k][0]}</span></button>`).join("") || '<div class="ord-empty">ぜんぶならべたら「チェック」</div>';
    if (!ls.done) {
      $$("#opool .ord-item").forEach(b => b.onclick = () => { ls.seq.push(+b.dataset.k); SFX.play("ord", ls.seq.length - 1); if (ls.seq.length === ordNeed(q)) SFX.play("ordDone"); paintOrd(); });
      $$("#oseq .ord-item").forEach(b => b.onclick = () => { ls.seq = ls.seq.filter(k => k !== +b.dataset.k); SFX.play("key"); paintOrd(); });
    } else $$(".ord-item").forEach(b => b.disabled = true);
    updChk();
  }
  // v1.13.0 「1語あまる」は、使わない語を1つ残せばチェックできる
  function ordNeed(q) { return q.ord.length - (q.x || 0); }
  function updChk() {
    const ls = lessonState, q = cur.q;
    const ready = q.wr ? (ls.kk ? ls.self != null : ls.rev ? ls.self != null : !!ls.inked) : q.kd ? ls.seq.length === q.kd.length : q.cut ? ls.cut.length > 0 : q.ord ? ls.seq.length === ordNeed(q) : q.pk ? ls.pick.length === q.ans.length : (q.c || q.sp) ? ls.sel !== null : ls.vals.every(v => v.trim());
    const b = $("#chk"); if (b) b.disabled = !ready;
    const kb = $("#kchk"); if (kb) kb.disabled = !ready;
  }
  function paintFields() {
    const ls = lessonState;
    $$(".field").forEach(f => { const k = +f.dataset.f; f.textContent = ls.vals[k].replace(/-/g, "−"); f.classList.toggle("on", kbd.classList.contains("show") && k === ls.field && !ls.done); });
    updChk();
  }
  function showKbd() {
    const keys = [["7"], ["8"], ["9"], ["del"], ["4"], ["5"], ["6"], ["-"], ["1"], ["2"], ["3"], ["/"], ["."], ["0"], ["next"], ["close"]];
    if (!cur || !cur.q.inp) return;
    const many = cur.q.inp.length > 1;
    kbd.innerHTML = `<div class="grid"><button class="btn sm" id="kchk" style="grid-column:1/-1;margin-bottom:6px" disabled>チェック</button>${keys.map(([k]) => {
      if (k === "del") return `<button class="key fn" data-k="del" aria-label="1文字消す">${IC.del}</button>`;
      if (k === "next") return `<button class="key fn" data-k="next" ${many ? "" : "disabled style=\"opacity:.35\""}>次の欄</button>`;
      if (k === "close") return `<button class="key fn" data-k="close">閉じる</button>`;
      return `<button class="key" data-k="${k}">${k === "-" ? "−" : k}</button>`;
    }).join("")}</div>`;
    kbd.classList.add("show"); document.body.classList.add("kbd-on");
    app.style.paddingBottom = kbd.offsetHeight + 16 + "px"; // v1.48.4 body は高さ100%なので、余白は .app につける（body だとスクロールできず答えの枠がキーボードにかくれていた）
    $$(".key", kbd).forEach(b => b.addEventListener("pointerdown", e => { e.preventDefault(); press(b.dataset.k); }));
    $("#kchk", kbd).onclick = () => { hideKbd(); check(); };
    updChk();
    // v1.48.4 キーボードにかくれるときだけ、かくれない分だけ上げる（上げすぎて上の×やゲージがステータスバーの下にもぐらないように）
    setTimeout(() => { const f = $(`.field[data-f="${lessonState.field}"]`); if (!f) return;
      // v1.56.0 図が大きいと問題文が上に押し出されて見えなくなる → キーボードが出ている間だけ、問題文から答えの枠までが入る高さに図を縮める（120px より小さくはしない）
      const fg = $(".fig svg", app), qt = $(".qtext", app);
      if (fg && qt) { const h = fg.getBoundingClientRect().height, over = f.getBoundingClientRect().bottom - qt.getBoundingClientRect().top - (innerHeight - kbd.offsetHeight - 16 - 96); if (over > 0) fg.style.maxHeight = Math.max(120, Math.min(330, h - over)) + "px"; }
      const d = f.getBoundingClientRect().bottom - (innerHeight - kbd.offsetHeight - 16); if (d <= 0) return; const room = document.documentElement.scrollHeight - innerHeight - scrollY; if (d > room) app.style.paddingBottom = (parseFloat(app.style.paddingBottom) || 0) + (d - room) + "px"; scrollBy({ top: d, behavior: "smooth" }); }, 60);
  }
  function hideKbd() { $$(".fig svg", app).forEach(g => g.style.maxHeight = ""); kbd.classList.remove("show"); document.body.classList.remove("kbd-on"); app.style.paddingBottom = ""; $$(".field.on").forEach(f => f.classList.remove("on")); }
  function press(k) {
    const ls = lessonState; if (!ls || ls.done) return;
    let v = ls.vals[ls.field];
    if (k === "del") v = v.slice(0, -1);
    else if (k === "next") { ls.field = (ls.field + 1) % ls.vals.length; SFX.play("key"); paintFields(); return; }
    else if (k === "close") { hideKbd(); paintFields(); return; }
    else if (k === "-") v = v.startsWith("-") ? v.slice(1) : "-" + v;
    else if (v.length < 8) {
      if (k === "/" && (v.includes("/") || !v.replace("-", ""))) return;
      if (k === "." && /\.\d*$/.test(v.split("/").pop())) return;
      v += k;
    }
    ls.vals[ls.field] = v; SFX.play("key");
    paintFields();
  }
  function check(timeout) {
    const ls = lessonState, q = cur.q;
    if (ls.done) return;
    timeout = timeout === true;
    const ready = q.wr ? (ls.kk ? ls.self != null : ls.rev ? ls.self != null : !!ls.inked) : q.kd ? ls.seq.length === q.kd.length : q.cut ? ls.cut.length > 0 : q.ord ? ls.seq.length === ordNeed(q) : q.pk ? ls.pick.length === q.ans.length : (q.c || q.sp) ? ls.sel !== null : ls.vals.every(v => v.trim());
    if (!ready && !timeout) return;
    ls.done = true; hideKbd(); stopTimer();
    if (q.au) paintOnce();
    const given = q.wr ? ls.self === true : q.kd ? (timeout ? [] : ls.seq.slice()) : q.cut ? (timeout ? [] : ls.cut.slice()) : timeout ? (q.ord || q.pk ? [] : (q.c || q.sp) ? -1 : ls.vals) : q.ord ? ls.seq.slice() : q.pk ? ls.pick.slice() : (q.c || q.sp) ? ls.sel : ls.vals;
    const res = Engine.answer(sess, cur, given, ls.hints);
    const btn = $("#chk"), rect = (q.wr ? (ls.kk ? $("#kkPad") : $("#wrJ")) : btn).getBoundingClientRect();
    if (q.ord) { paintOrd(); $("#oseq").classList.add(res.ok ? "good" : "bad"); }
    else if (q.pk) { $$(".pk-w").forEach(b => { const k = +b.dataset.k; b.disabled = true; if (q.ans.includes(k)) b.classList.add("good"); else if (ls.pick.includes(k)) b.classList.add("bad"); }); const gp = $(".gap"); if (gp) gp.innerHTML = answerText(q); }
    else if (q.sp) $$(".sp-w").forEach(b => { const k = +b.dataset.k; b.disabled = true; if ([].concat(q.ans).includes(k)) b.classList.add("good"); else if (k === ls.sel) b.classList.add("bad"); });
    else if (q.kd) { paintKd(); $("#kd").classList.add("done", res.ok ? "good" : "bad"); }
    else if (q.cut) { const R = Engine.cutAns(q); $$(".cut-g").forEach(b => { const g = +b.dataset.g, on = ls.cut.includes(g); b.disabled = true; if (on && R.includes(g)) b.classList.add("good"); else if (on) b.classList.add("bad"); else if (R.includes(g)) b.classList.add("miss"); }); $("#cut").classList.add("done", res.ok ? "good" : "bad"); }
    else if (q.wr && ls.kk) kkFinish(res.ok);
    else if (q.wr) { $$("#wrJ button").forEach(b => b.disabled = true); $("#wrJ").classList.add("hide"); $("#wr").classList.add(res.ok ? "good" : "bad"); }
    else if (q.c) $$(".ch").forEach(b => { const k = +b.dataset.k; b.disabled = true; if (k === q.ans) b.classList.add("good"); else if (k === ls.sel) b.classList.add("bad"); });
    else $$(".field").forEach((f, k) => { f.classList.remove("on"); f.classList.add(res.parts[k] ? "good" : "bad"); });
    $("#hint").disabled = true;
    btn.parentElement.classList.add("hide");
    if (res.ok) {
      SFX.play("combo", sess.combo);
      flash("rgba(62,232,181,.25)");
      sparks(rect.left + rect.width / 2, rect.top, "var(--ok)", 20);
      const cb = $("#combo"); if (cb && sess.combo >= 2) { cb.textContent = "×" + sess.combo; cb.classList.add("pop"); setTimeout(() => cb.classList.remove("pop"), 220); }
    } else {
      SFX.play("ng"); flash("rgba(255,77,94,.22)");
      app.classList.add("shake-s"); setTimeout(() => app.classList.remove("shake-s"), 450);
    }
    $(".lbar i").style.width = (sess.i / sess.size * 100) + "%";
    const ansText = answerText(q);
    const lost = sess.boss && sess.boss.miss > C.BOSS.miss;
    const head = res.ok ? (ls.hints >= 2 ? "正解（ヒント2使用）" : ["正解！", "ナイス！", "その調子！", "完ぺき！"][Math.floor(Math.random() * 4)]) : lost ? "ボスにやられた…" : timeout ? "時間切れ…" : "おしい…";
    if (sess.boss) { const hh = $(".hearts"); if (hh) { hh.innerHTML = hearts(); if (!res.ok) { hh.classList.add("hit"); setTimeout(() => hh.classList.remove("hit"), 500); } } }
    // v1.16.0 月丸がシートから顔を出して声をかける
    const cat = sheetCat(res, ls, lost, timeout);
    sheet.className = "sheet " + (res.ok ? "ok" : "ng");
    sheet.innerHTML = `<div class="in"><div class="scat"><div class="sfuki">${cat.line}</div><img class="chara" src="img/chara/cat_${cat.face}.webp" alt="月丸" width="88" height="107"></div><h3>${res.ok ? IC.ok : IC.ng}${head}${res.pts ? `<span class="pts num">+${res.pts}pt</span>` : ""}</h3>
      ${cur.review && !sess.boss ? `<div class="rv-res">${res.ok ? I("redo", "ok") + " 前にまちがえた問題、今回は正解！ リベンジ成功" : I("redo", "gold") + " 前にもまちがえた問題。明日もう一度出ます"}</div>` : ""}
      <div class="ex">${res.ok ? "" : `<div class="ans">正しい答え：${ansText}</div>`}${q.e}${res.ok || cur.review ? "" : '<p class="again">この問題は、明日もう一度出るよ</p>'}</div>
      <button class="req-btn" id="reqq">${I("ask")} こういう問題をもっとやりたい</button>
      <button class="btn ${res.ok ? "ok" : "ng"}" id="next">${sess.i >= sess.size || lost ? "結果を見る" : "つぎへ"}</button></div>`;
    requestAnimationFrame(() => sheet.classList.add("show"));
    app.style.paddingBottom = sheet.offsetHeight + 24 + "px";
    const nb = $("#next", sheet); bindPress(sheet);
    nb.onclick = () => { app.style.paddingBottom = ""; nextQ(); };
    const rq = $("#reqq", sheet);
    rq.onclick = () => { const okR = Engine.request(q); SFX.play("pick"); rq.disabled = true; rq.innerHTML = IC.check.replace("<svg", '<svg width="14" height="14" style="vertical-align:-2px"') + (okR ? " おうちの人に伝えたよ" : " 今日はもう伝えてあるよ"); };
    setTimeout(() => nb.focus({ preventScroll: true }), 350);
    if (res.lvChange > 0) { const lu = sess.unit; setTimeout(() => { SFX.play("lvup"); toast(`LEVEL UP！ Lv${res.lv} ${lvn(res.lv, lu)} へ`, 2600); }, 500); }
    if (res.lvChange < 0) setTimeout(() => toast(`Lv${res.lv} で足場をかためよう`, 2400), 500);
    if (res.charged) setTimeout(() => { SFX.play("lvup"); toast(`エナジー満タン！ 次のポイントつきレッスンでポイント ×${C.ENERGY.boost}`, 2800); }, 400);
    if (res.mastered) setTimeout(() => { SFX.play("combo"); toast(`${q.id} を習得！`); }, res.lvChange ? 2800 : 500);
    const qd = Engine.drain(["quest"]);
    if (qd.length) setTimeout(() => { SFX.play("coin"); toast("クエスト達成：" + qd.map(e => e.name).join("／"), 2600); }, (res.lvChange ? 2800 : 500) + (res.mastered ? 2300 : 0));
  }
  /* v1.16.0 シートの月丸：顔とセリフ */
  function sheetCat(res, ls, lost, timeout) {
    const pick = a => a[Math.floor(Math.random() * a.length)], c = sess.combo;
    if (res.ok) {
      if (ls.hints >= 2) return { face: "happy", line: "ヒントで分かったね！次はヒントなしで！" };
      if (c >= 10) return { face: "joy", line: c + "れんぞく！天才にゃ！" };
      if (c >= 5) return { face: "joy", line: c + "れんぞく！止まらないにゃ！" };
      if (c >= 3) return { face: "joy", line: c + "れんぞく！すごい！" };
      return { face: "happy", line: pick(["いいね！", "その調子にゃ！", "さすが！", "バッチリ！", "わかってるにゃ！"]) };
    }
    if (lost) return { face: "sad", line: "くやしいにゃ…また挑戦しよう！" };
    if (timeout) return { face: "surprised", line: "時間切れにゃ！次いこう" };
    return { face: "think", line: pick(["おしい！ここを見てにゃ", "だいじょうぶ、ここを見て", "まちがいは伸びるチャンス！"]) };
  }
  function hideSheet() { sheet.classList.remove("show"); app.style.paddingBottom = ""; }
  function endLesson() {
    stopTimer(); auStop(); hideKbd(); hideSheet(); document.body.classList.remove("once-on");
    const prevRankPower = Engine.power();
    Engine.finish(sess);
    go("result");
    Sync.push().then(j => j && j.commands && Engine.applyCommands(j.commands));
  }

  /* ---------- 結果 ---------- */
  SCREENS.result = {
    // v1.16.0 クリア画面：月丸が真ん中・タイル3つ・島のメーター・できごとはバッジにまとめる
    html() {
      const ev = sess.ev = sess.ev || Engine.drain();
      const n = sess.results.length, ok = sess.results.filter(r => r.ok).length, acc = n ? Math.round(ok / n * 100) : 0;
      const lv = Engine.ctl(sess.unit).lv, dlv = lv - sess.lvStart;
      const msg = sess.exam ? (sess.pass ? "PASS" : "TRY AGAIN") : sess.boss ? (sess.win ? "BOSS DOWN" : "DEFEATED") : acc === 100 ? "PERFECT" : acc >= 80 ? "GREAT" : acc >= 50 ? "GOOD" : "KEEP GOING";
      const good = sess.boss ? sess.win : sess.exam ? sess.pass : acc >= 50;
      const face = sess.boss || sess.exam ? (good ? "joy" : "sad") : acc === 100 ? "joy" : acc >= 50 ? "happy" : "think";
      const line = sess.boss ? (sess.win ? "ボスをたおした！さすがにゃ！" : "くやしい！次は勝てるにゃ") : sess.exam ? (sess.pass ? "本番でも聞き取れたにゃ！" : "聞きのがした所を確かめよう")
        : acc === 100 ? "全問正解！天才にゃ！" : acc >= 80 ? "いい感じ！あと少しで全問正解" : acc >= 50 ? "その調子にゃ！" : "まちがえた所は、また出るから大丈夫";
      const wrong = sess.results.filter(r => !r.ok);
      const u = sess.mStart !== null && sess.mStart !== undefined ? Engine.data.units.find(x => x.id === sess.unit) : null;
      let isl = "";
      if (u) {
        const us = Engine.unitStats(u.id), t = us.total || 1, a = Math.round(sess.mStart / t * 100), b = Math.round(us.mastered / t * 100);
        isl = `<div class="clr-isl"><div class="row between"><span class="nm">${u.name}</span><span class="num pc">${b > a ? `${a}% → <b>${b}%</b>` : `<b>${b}%</b>`}</span></div>
          <div class="mt" data-a="${a}" data-b="${b}"><i class="g" style="width:${a}%"></i><i class="n" style="width:${a}%"></i></div>
          <p class="note">${b > a ? `習得 +${us.mastered - sess.mStart}問（${us.mastered}/${us.total}問）` : `習得 ${us.mastered}/${us.total}問 ・ 日をあけて3回正解すると増えるよ`}</p></div>`;
      }
      const ico = (k, c) => IC[k] ? IC[k].replace("<svg", `<svg width="15" height="15" style="vertical-align:-2px${c ? ";color:var(--" + c + ")" : ""}"`) : "";
      const chips = [];
      if (sess.bonus && !sess.boss && !sess.exam) chips.push(`${ico("pt", "gold")} 完了ボーナス <b class="num">+${sess.bonus}pt</b>`);
      if (sess.bonusNeed && !sess.boss && !sess.exam) chips.push(`完了ボーナスは ${sess.size}問中${sess.bonusNeed}問 正解から`);
      if (sess.boost) chips.push(`${ico("bolt", "ok")} エナジー ポイント×${sess.boost}`);
      if (sess.theme) chips.push(isKK(sess.unit) ? `${ico("gate", "gold")} 漢検4級：${sess.theme}` : `${ico("target")} ニガテ特訓：${sess.theme}`);
      ev.filter(e => e.type === "streak").forEach(e => chips.push(`${ico("flame", "gold")} 連続 <b class="num">${e.n}日</b>`));
      if (!sess.reviewOnly && !sess.boss && !sess.exam && !Engine.isMet(Engine.today())) { const qt = Engine.quota(); chips.push(`${ico("flame")} あと ${qt.lessons - qt.done}レッスンで連続 +1日`); }
      ev.filter(e => e.type === "milestone").forEach(e => chips.push(`${e.n}日連続ボーナス <b class="num">+${e.pts}pt</b>`));
      ev.filter(e => e.type === "quest").forEach(e => chips.push(`${ico("check", "ok")} クエスト：${e.name}`));
      ev.filter(e => e.type === "quest-clear").forEach(e => chips.push(`クエスト全クリア <b class="num">+${e.pts}pt</b>`));
      ev.filter(e => e.type === "badge").forEach(e => chips.push(`${ico("medal", "gold")} ${+e.ym.slice(5)}月のバッジ`));
      if (dlv) chips.push(`${dlv > 0 ? "レベルアップ" : "レベル調整"} <b class="num">Lv${sess.lvStart}→Lv${lv}</b>`);
      if (sess.newMastered.length) chips.push(`${ico("star", "gold")} 新しく習得 <b class="num">+${sess.newMastered.length}</b>`);
      const conf = good ? Array.from({ length: 14 }, (_, i) => `<i style="left:${(i * 37 + 11) % 96}%;background:var(--${["gold", "beni", "ok", "sj-eng"][i % 4]});animation-delay:${(i % 7) * .12}s;--r:${(i * 53) % 360}deg"></i>`).join("") : "";
      return `<div class="clr${good ? " good" : ""}"><i class="clr-moon" aria-hidden="true"></i>
        <div class="ttl">${sess.boss ? "BOSS BATTLE" : sess.exam ? "LISTENING CHALLENGE" : "LESSON CLEAR"}</div><div class="clr-big">${msg}</div>
        <div class="clr-stage"><div class="conf" aria-hidden="true">${conf}</div><i class="glow"></i><div class="bubble">${line}</div><img class="chara" src="img/chara/cat_${face}.webp" alt="月丸" width="112" height="136"></div>
        <div class="clr-tiles"><div class="t t1"><span>ポイント</span><b class="num">+<span id="rp">0</span></b></div><div class="t t2"><span>正解</span><b class="num"><span id="rs">0</span>/${n}</b></div><div class="t t3"><span>最大コンボ</span><b class="num">×${sess.maxCombo}</b></div></div>
        ${isl}
        <div class="stack" style="margin-top:12px">
        ${sess.boss ? bossResult() : ""}${sess.exam ? examResult() : ""}
        ${!sess.award && !sess.boss && !sess.exam ? '<div class="card flat"><p class="note" style="margin:0">この単元は今日もうやったので、この練習はポイントなしです。実力ゲージと習得はちゃんと進みます。<br>今日まだやっていない単元なら、ポイントがもらえます（マップの「pt」の印）。</p></div>' : ""}
        </div>
        ${chips.length ? `<div class="clr-chips">${chips.map(c => `<span>${c}</span>`).join("")}</div>` : ""}
        ${wrong.length ? '<p class="note" style="text-align:center;margin:12px 0 0">まちがえた問題は、1日後・3日後・7日後にもう一度出ます</p>' : ""}
        <div class="stack" style="margin-top:14px"><button class="btn" id="tomap"><span class="sheen"></span>${isKK(sess.unit) ? "漢検の門へ" : sess.gate === "eiken" ? "英検の門へ" : "マップへ（次の島へ）"}</button>
        ${wrong.length ? `<button class="btn dark" id="showWrong">まちがえた問題を見る（${wrong.length}問）</button><div id="wrongList" class="hide"></div>` : ""}
        <button class="link-btn" id="home" style="align-self:center">ホームへ</button></div></div>`;
    },
    bind(r) {
      const ok = sess.results.filter(x => x.ok).length;
      setTimeout(() => { countUp($("#rs", r), ok, 700); }, 500);
      const rpv = sess.pts + (sess.bonus || 0); setTimeout(() => { countUp($("#rp", r), rpv, 1100, true); }, 800);
      const mt = $(".clr-isl .mt", r);
      if (mt) setTimeout(() => { const n2 = $(".n", mt); n2.style.width = mt.dataset.b + "%"; if (+mt.dataset.b > +mt.dataset.a) SFX.play("lvup"); }, 1500);
      if ((sess.boss ? sess.win : sess.exam ? sess.pass : ok === sess.results.length) && ok) setTimeout(() => { SFX.play("fanfare"); const rc = $(".clr-stage", r).getBoundingClientRect(); sparks(rc.left + rc.width / 2, rc.top + 60, "var(--gold)", 30); sparks(rc.left + rc.width / 2, rc.top + 60, "var(--ok)", 20); }, 900);
      else setTimeout(() => SFX.play("lvup"), 900);
      const kkU = isKK(sess.unit);
      const subj = () => { if (kkU) return; const uu = Engine.data.units.find(x => x.id === sess.unit); if (uu && uu.subject && S.settings.subj !== uu.subject) { S.settings.subj = uu.subject; Store.save(); } };
      $("#tomap", r).onclick = () => { const eg = sess.gate === "eiken"; if (!eg) subj(); sess = null; go(kkU ? "kanken" : eg ? "eiken" : "map"); };
      $("#home", r).onclick = () => { sess = null; go("home"); };
      const ms = (sess.ev || []).filter(e => e.type === "milestone").pop();
      if (ms) setTimeout(() => celebrate(ms.n, ms.pts), 1700);
      else { const bd = (sess.ev || []).find(e => e.type === "badge"); if (bd) setTimeout(() => { SFX.play("fanfare"); toast(`${+bd.ym.slice(5)}月のバッジを手に入れた！`, 3000); }, 1700); }
      const sw = $("#showWrong", r);
      if (sw) sw.onclick = () => {
        const box = $("#wrongList", r);
        box.innerHTML = sess.results.filter(x => !x.ok).map(x => { const q = Engine.data.questions.find(y => y.id === x.id); const a = answerText(q); return `<div class="hbox" style="margin-top:10px"><b>${q.id}</b><div style="font-weight:700;margin-bottom:6px">${q.t}</div>${FIG(q.fig)}<div style="color:var(--ok);font-weight:900">答え：${a}</div>${q.e}</div>`; }).join("");
        box.classList.remove("hide"); sw.remove();
        setTimeout(() => box.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
      };
    }
  };

  function examResult() {
    const E = C.LISTEN_EXAM, ok = sess.results.filter(x => x.ok).length, n = sess.results.length;
    const head = sess.pass
      ? `<div class="row between"><span class="res-ttl" style="font-weight:900">${I("phones")} 本番チャレンジ 合格！</span><span class="num" style="font-weight:700;color:var(--ok)">${sess.bonus ? "+" + sess.bonus + "pt" : "今日は2回目"}</span></div>`
      : `<div class="res-ttl" style="font-weight:900">${I("phones", "sub")} ${n < sess.size ? "とちゅうでやめた" : "あと " + (E.pass - ok) + "問で合格"}…</div><p class="note" style="margin:6px 0 0">まちがえた問題は「出し直し」に入ります。下の解説で、どこを聞きのがしたか確かめよう</p>`;
    return `<div class="card flat boss-res${sess.pass ? " win" : ""}">${head}<p class="note" style="margin:6px 0 0">${ok}/${sess.size}問 正解（合格ライン ${E.pass}問）${S.exam.best !== null ? ` ・ ベスト ${S.exam.best}問` : ""}</p></div>`;
  }
  function bossResult() {
    const b = sess.boss, all = C.BOSS.miss + 1;
    const head = sess.win
      ? `<div class="row between"><span class="res-ttl" style="font-weight:900">${I("trophy")} 英検ボスをたおした！</span><span class="num" style="font-weight:700;color:var(--ok)">${sess.bonus ? "+" + sess.bonus + "pt" : "今日は2回目"}</span></div>`
      : `<div class="res-ttl" style="font-weight:900">${I("heartX", "sub")} ${b.fled ? "ボスから逃げた" : "ボスにやられた"}…</div><p class="note" style="margin:6px 0 0">まちがえた問題は「出し直し」に入ります。単語・熟語のレッスンで力をつけて、また挑戦しよう</p>`;
    return `<div class="card flat boss-res${sess.win ? " win" : ""}">${head}<div class="hearts" style="margin-top:8px">${hearts()}</div><p class="note" style="margin:6px 0 0">ミス ${b.miss}回 ・ ${sess.results.length}/${sess.size}問${S.boss.best !== null ? ` ・ ベスト ミス${S.boss.best}回` : ""}</p></div>`;
  }

  /* ---------- ショップ ---------- */
  SCREENS.shop = {
    html() {
      const w = Engine.wallet();
      const yenLeft = w.cap - w.month;
      return `<div class="hdr"><div style="font-weight:900;font-size:22px">ショップ</div><span class="pill">${IC.pt}<span>${fmt(w.balance)}</span></span></div>
        <div class="card wallet corner"><div class="k">POINTS</div><div class="big num" style="margin-top:8px"><span id="wb">${fmt(w.balance)}</span><small>pt</small></div>
        <div class="sub" style="font-size:13px;margin-top:6px">100pt ＝ 100円 ・ 今月あと ${fmt(Math.max(0, yenLeft))}円まで交換できる</div>
        <div class="meter ok" style="margin-top:12px"><i style="width:${Math.min(100, w.month / w.cap * 100)}%"></i></div>
        ${w.held ? `<div class="note" style="margin-top:8px">承認待ち ${fmt(w.held)}pt</div>` : ""}
        <div class="note" style="margin-top:8px">今日はあと ${fmt(Engine.dayLeft())}pt もらえる（1日 ${C.POINTS.dayMax}pt まで）。英検・漢検の単元は ${C.POINTS.focus}倍</div></div>
        <div class="card ticket-card" style="margin-top:14px"><div class="gift"><div class="gift-logo tk">${IC.ticket}</div><div class="grow"><h3>おやすみチケット</h3><div class="sub" style="font-size:12px;line-height:1.6">ノルマができなかった日に自動で使われて、連続記録と宝石を守る（最大${C.TICKET.max}枚）</div></div></div>
          <div class="row between" style="margin-top:12px"><span class="num" style="font-weight:700">持っている ${S.tickets.have} / ${C.TICKET.max}枚</span><button class="btn sm inline" id="buyTk" ${S.tickets.have >= C.TICKET.max || w.balance < C.TICKET.price ? "disabled" : ""}>${fmt(C.TICKET.price)}pt で買う</button></div></div>
        <div class="stack" style="margin-top:14px">${C.GIFTS.map(g => `<div class="card"><div class="gift"><div class="gift-logo${g.id === "SHEIN" ? " alt" : ""}">${g.name}</div><div><h3>${g.name} ギフトカード</h3><div class="sub" style="font-size:12px">親が承認したら、コードをもらえます</div></div></div>
          <div class="amounts">${g.amounts.map(a => `<button class="amt" data-g="${g.id}" data-y="${a}" ${a > w.balance || a > yenLeft ? "disabled" : ""}>${fmt(a)}円</button>`).join("")}</div></div>`).join("")}
        <div class="sec-title"><b>HISTORY</b><span>${S.redeems.length}件</span></div>
        <div class="card flat">${S.redeems.length ? S.redeems.slice(0, 20).map(r => `<div class="req"><div><div style="font-weight:700">${r.gift} ${fmt(r.yen)}円</div><div class="note">${new Date(r.at).toLocaleDateString("ja-JP")}</div></div><span class="st ${r.status}">${{ pending: "承認待ち", approved: "承認ずみ", rejected: "見送り" }[r.status]}</span></div>`).join("") : '<div class="empty">まだ交換していません。<br>レッスンでポイントをためよう</div>'}</div>
        ${S.redeems.some(r => r.status === "pending") ? '<button class="btn dark" id="approve">おうちの人が承認する（PIN）</button>' : ""}
        <p class="note">ポイントは「正解した分」。ランク（実力）とは別で、ポイントでランクは上がりません。</p></div>`;
    },
    bind(r) {
      $$(".amt", r).forEach(b => b.onclick = () => {
        const g = b.dataset.g, y = +b.dataset.y;
        confirmBox(`${g} ${fmt(y)}円 と交換する？`, `${fmt(y)}pt を使います。おうちの人が承認すると交換できます。`, "交換をお願いする", () => {
          const res = Engine.requestGift(g, y);
          if (res.error) { toast(res.error); return; }
          SFX.play("coin"); toast("お願いを送りました！"); go("shop");
          Sync.push();
        });
      });
      const ap = $("#approve", r); if (ap) ap.onclick = () => pinGate(() => go("parent", "gifts"));
      const bt = $("#buyTk", r);
      if (bt) bt.onclick = () => confirmBox("おやすみチケットを買う？", `${fmt(C.TICKET.price)}pt を使います。ノルマができなかった日に自動で1枚使われます。`, "買う", () => {
        const res = Engine.buyTicket();
        if (res.error) { toast(res.error); return; }
        SFX.play("coin"); toast("おやすみチケットを買いました"); go("shop"); Sync.push();
      });
    }
  };

  /* ---------- ランク ---------- */
  SCREENS.rank = {
    html() {
      const r = S.rank, p = Engine.power(), ds = Engine.decayState();
      const total = Object.values(S.days).reduce((a, d) => a + (d.q || 0), 0), okN = Object.values(S.days).reduce((a, d) => a + (d.ok || 0), 0);
      const mastered = Object.values(S.qs).filter(s => s.mastered).length;
      return `<div class="hdr"><div style="font-weight:900;font-size:22px">ランク</div><button class="icon-btn" id="parent" aria-label="おうちの人">${IC.gear}</button></div>
        <div class="card" style="text-align:center;padding:24px 16px">${GEM(r, { crack: ds !== "ok", cls: "float" }).replace('class="gem', 'style="width:130px;height:143px" class="gem')}
          <div class="rank-name glitch" data-text="${RANKS[r].id}" style="font-size:34px;margin-top:10px">${RANKS[r].id}</div>
          <div class="sub" style="font-size:13px;margin-top:6px">偏差値 ${RANKS[r].dev} のレベル</div>
          <div class="meter" style="margin:16px 0 6px"><i style="width:${Math.round(p * 100)}%"></i></div>
          <div class="note">実力ゲージ ${Math.round(p * 100)}% ・ 習得した問題と難しさで決まる（量では上がらない）</div></div>
        <div class="card flat" style="margin-top:14px"><div class="row"><div style="color:var(--sub)">${IC.trophy.replace("<svg", '<svg width="34" height="34"')}</div><div class="grow"><h3>${RANKS[r + 1] ? RANKS[r + 1].id + " 昇格戦" : "最高ランク"}</h3><div class="sub" style="font-size:13px">本番形式10問。苦手単元が残っていると受けられません。単元がそろったらアップデートで解放します</div></div>${IC.lock.replace("<svg", '<svg width="22" height="22" style="color:var(--mute)"')}</div></div>
        <div class="sec-title"><b>LADDER</b><span>偏差値の目安</span></div>
        <div class="card flat">${RANKS.map((x, i) => `<div class="kv lad${i === r ? " on" : i > r ? " up" : ""}" style="--rk:${(window.GEM_COLOR || [])[i] || "#cfd0d8"}"><span class="lad-n">${GEM(i, { mono: i > r }).replace('class="gem', 'class="gem lad-g')}${x.id}</span><span>${x.dev}</span></div>`).slice().reverse().join("")}</div>
        <div class="sec-title"><b>STATS</b></div>
        <div class="stats"><div class="stat"><b class="num">${fmt(total)}</b><span>といた問題</span></div><div class="stat"><b class="num">${total ? Math.round(okN / total * 100) : 0}%</b><span>正解率</span></div><div class="stat"><b class="num">${mastered}</b><span>習得</span></div></div>
        <div class="sec-title"><b>BADGES</b><span>月${C.QUEST.badgeDays}日クエストクリア</span></div>
        <div class="card flat">${S.badges.length ? `<div class="badges">${S.badges.map(ym => `<div class="bdg">${IC.medal}<span class="num">${ym.slice(0, 4)}.${ym.slice(5)}</span></div>`).join("")}</div>` : '<div class="empty" style="padding:8px">まだありません。デイリークエストを月' + C.QUEST.badgeDays + '日クリアすると、その月のバッジ</div>'}
          <div class="kv" style="margin-top:6px"><span>いちばん長い連続記録</span><span class="num">${S.streak.best}日</span></div></div>
        <div class="card flat" style="margin-top:14px"><div class="k" style="margin-bottom:4px">休みすぎると…</div>
          <div class="kv"><span>${C.DECAY.crack}日</span><span style="font-family:var(--jp)">宝石にヒビ</span></div><div class="kv"><span>${C.DECAY.glitch}日</span><span style="font-family:var(--jp)">グリッチ（画面がバグる）</span></div><div class="kv"><span>${C.DECAY.down}日</span><span style="font-family:var(--jp)">ランクが1つ下がる</span></div>
          <p class="note" style="margin:8px 0 0">1問でも解けば元にもどる。おやすみチケットを使った日は数えない</p></div>
        ${Store.hasParent() ? `<div class="sec-title"><b>PARENT</b><span>親用</span></div><div class="card flat"><div class="setting"><div><div class="t">親用の画面へ</div><div class="d">娘さんの記録を見る・交換を承認する</div></div><button class="btn dark sm inline" id="toparent">切りかえ</button></div></div>` : ""}
        <div class="sec-title"><b>SETTINGS</b></div>
        <div class="card flat"><div class="setting"><div><div class="t">効果音</div></div><button class="switch" data-set="sound" role="switch" aria-checked="${S.settings.sound}" aria-label="効果音"></button></div>
        <div class="setting"><div><div class="t">振動</div><div class="d">対応しているスマホだけ</div></div><button class="switch" data-set="haptic" role="switch" aria-checked="${S.settings.haptic}" aria-label="振動"></button></div></div>
        <p class="note" style="text-align:center">BLACK RANK v${C.APP_VERSION} ・ 問題データ ${Engine.data.version}<br>書き順データ：KanjiVG（CC BY-SA 3.0, kanjivg.tagaini.net）</p>`;
    },
    bind(r) {
      $("#parent", r).onclick = () => pinGate(() => go("parent"));
      const tp = $("#toparent", r); if (tp) tp.onclick = () => Store.switchTo("parent");
      $$("[data-set]", r).forEach(b => b.onclick = () => {
        const k = b.dataset.set; S.settings[k] = !S.settings[k]; b.setAttribute("aria-checked", S.settings[k]);
        SFX.set({ on: S.settings.sound, haptic: S.settings.haptic }); Store.save(); SFX.play("pick");
      });
    }
  };

  /* ---------- PIN ---------- */
  function pinHash() { return S.role === "parent" ? (S.remote && S.remote.snap && S.remote.snap.pin) : S.pin; }
  function pinGate(onOk) {
    const setting = !pinHash();
    let val = "", first = null;
    const draw = (msg) => {
      openModal(`<h3 style="text-align:center">${setting ? (first ? "もう一度入力" : "おうちの人のPINを決める") : "おうちの人のPIN"}</h3>
        <p class="sub" style="text-align:center;margin:0;font-size:13px">${msg || (setting ? "4けたの数字。娘さんに見られないように" : "4けたの数字を入力")}</p>
        <div class="pin-dots" id="pd">${[0, 1, 2, 3].map(i => `<i class="${i < val.length ? "on" : ""}"></i>`).join("")}</div>
        <div class="pinpad">${["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map(k => k ? `<button class="key${k === "del" ? " fn" : ""}" data-p="${k}" aria-label="${k === "del" ? "消す" : k}">${k === "del" ? IC.del : k}</button>` : "<span></span>").join("")}</div>
        <button class="link-btn" data-cancel style="display:block;margin:12px auto 0">キャンセル</button>`, b => {
        $("[data-cancel]", b).onclick = closeModal;
        $$("[data-p]", b).forEach(x => x.addEventListener("pointerdown", async e => {
          e.preventDefault(); SFX.play("key");
          const k = x.dataset.p;
          if (k === "del") val = val.slice(0, -1); else if (val.length < 4) val += k;
          $$("#pd i", b).forEach((d, i) => d.classList.toggle("on", i < val.length));
          if (val.length === 4) {
            const h = await Store.hash(val);
            if (setting) {
              if (!first) { first = h; val = ""; setTimeout(() => draw(), 150); return; }
              if (first !== h) { first = null; val = ""; SFX.play("ng"); setTimeout(() => draw("一致しませんでした。もう一度"), 150); return; }
              S.pin = h; Store.save(true); Store.log("pin-set", {}); closeModal(); SFX.play("ok"); onOk(); return;
            }
            if (h === pinHash()) { closeModal(); SFX.play("ok"); onOk(); }
            else { SFX.play("ng"); $("#pd", b).classList.add("bad"); setTimeout(() => { val = ""; draw("ちがいます"); }, 400); }
          }
        }));
      });
    };
    if (setting && S.role === "parent") { toast("娘さんのスマホでPINを決めて、同期してください", 3000); return; }
    draw();
  }

  /* ---------- 親の画面 ---------- */
  function pdata() { return S.role === "parent" ? (S.remote && S.remote.snap) : S; }
  SCREENS.parent = {
    html(tab) {
      tab = tab || "home";
      const P = pdata();
      const isRemote = S.role === "parent";
      const tabs = [["home", "記録"], ["gifts", "交換"], ["set", "設定"]];
      let body = "";
      if (!P) body = `<div class="card flat empty">まだ娘さんのスマホから記録が届いていません。<br>娘さんのスマホで「設定」→「同期」を入れてから、1回レッスンをすると届きます。</div>`;
      else if (tab === "home") body = parentHome(P);
      else if (tab === "gifts") body = parentGifts(P);
      if (tab === "set") body = parentSettings(P);
      return `<div class="hdr"><button class="icon-btn" id="pback" aria-label="もどる">${isRemote ? IC.redo : IC.back}</button><div style="font-weight:900;font-size:18px">おうちの人</div><span class="pill" style="font-size:12px">${isRemote ? IC.cloud + "親のスマホ" : "PIN OK"}</span></div>
        ${isRemote && S.remote ? `<p class="note" style="margin:-6px 0 10px;text-align:center">最終更新 ${S.remote.at ? new Date(S.remote.at).toLocaleString("ja-JP") : "-"}</p>` : ""}
        <div class="tabs" style="margin-bottom:14px">${tabs.map(([id, l]) => `<button class="tab${tab === id ? " on" : ""}" data-pt="${id}">${l}</button>`).join("")}</div>
        <div class="stack">${body}</div>`;
    },
    bind(r, tab) {
      $("#pback", r).onclick = () => { if (S.role === "parent") { Sync.pull().then(() => go("parent", tab)); toast("読みこみ中…"); } else go("rank", null, { back: true }); };
      $$("[data-pt]", r).forEach(b => b.onclick = () => go("parent", b.dataset.pt));
      bindParent(r, tab || "home");
    }
  };
  function parentHome(P) {
    const t = Engine.today();
    const days = Array.from({ length: 14 }, (_, i) => Engine.addDays(t, i - 13));
    const vals = days.map(d => (P.days[d] && P.days[d].q) || 0), mx = Math.max(10, ...vals);
    const sum = (n, k) => days.slice(-n).reduce((a, d) => a + ((P.days[d] && P.days[d][k]) || 0), 0);
    const q7 = sum(7, "q"), ok7 = sum(7, "ok"), sec7 = sum(7, "sec");
    const units = Engine.openUnits();
    const qsP = P.qs || {};
    const weak = Engine.data.questions.filter(q => qsP[q.id] && qsP[q.id].ng).sort((a, b) => qsP[b.id].ng - qsP[a.id].ng).slice(0, 8);
    return `<div class="stats"><div class="stat"><b class="num">${(P.days[t] && P.days[t].q) || 0}</b><span>今日の問題</span></div><div class="stat"><b class="num">${q7 ? Math.round(ok7 / q7 * 100) : 0}%</b><span>7日の正解率</span></div><div class="stat"><b class="num">${Math.round(sec7 / 60)}</b><span>7日の分数</span></div></div>
      <div class="card flat"><div class="row between"><div class="k">14 DAYS</div><span class="note">1日の問題数</span></div>
      <div class="bars">${days.map((d, i) => `<div><i class="${vals[i] ? "" : "zero"}" style="height:${vals[i] / mx * 100}%"></i><span>${+d.slice(8)}</span></div>`).join("")}</div></div>
      ${units.map(u => {
      const list = Engine.unitQs(u.id), by = {};
      [1, 2, 3, 4].forEach(l => by[l] = { t: 0, m: 0, ok: 0, tr: 0 });
      list.forEach(q => { const s = qsP[q.id] || {}; by[q.lv].t++; if (s.mastered) by[q.lv].m++; by[q.lv].ok += s.ok || 0; by[q.lv].tr += s.seen || 0; });
      return `<div class="card flat"><div class="row between"><h3>${u.name}</h3><span class="num sub" style="font-size:13px">いま Lv${(P.unitCtl[u.id] || { lv: 1 }).lv}</span></div>
          ${[1, 2, 3, 4].map(l => `<div class="lvrow"><b>Lv${l}</b><div class="meter ok"><i style="width:${by[l].t ? by[l].m / by[l].t * 100 : 0}%"></i></div><span>${by[l].tr ? Math.round(by[l].ok / by[l].tr * 100) + "%" : "−"}</span></div>`).join("")}
          <p class="note" style="margin:6px 0 0">バー＝習得の割合　右の数字＝正解率</p></div>`;
    }).join("")}
      ${parentWeak(P)}
      <div class="card flat"><div class="k" style="margin-bottom:6px">まちがいが多い問題</div>${weak.length ? weak.map(q => `<div class="kv"><span>${q.id}　<span class="sub" style="font-size:12px">${ANG[q.a]}</span></span><span>×${qsP[q.id].ng} ○${qsP[q.id].ok}</span></div>`).join("") : '<div class="empty" style="padding:8px">まだありません</div>'}</div>
      <div class="card flat"><div class="kv"><span>ランク</span><span>${RANKS[P.rank].id}</span></div><div class="kv"><span>ポイント（たまった合計）</span><span>${fmt(P.points.earned)}pt</span></div><div class="kv"><span>連続記録（最高）</span><span>${(P.streak || {}).n || 0}日（${(P.streak || {}).best || 0}日）</span></div><div class="kv"><span>おやすみチケット</span><span>${(P.tickets || {}).have || 0}枚（使った日 ${(P.frozen || []).length}日）</span></div><div class="kv"><span>今月のクエストクリア</span><span>${((P.questDays || {})[t.slice(0, 7)]) || 0}日${(P.badges || []).includes(t.slice(0, 7)) ? " ・ バッジ獲得" : ""}</span></div><div class="kv"><span>最後に勉強した日</span><span>${P.lastStudy || "−"}</span></div><div class="kv"><span>はじめた日</span><span>${P.startDate || "−"}</span></div></div>`;
  }
  function parentWeak(P) {
    const weak = Engine.weakThemes(P.qs || {}, 3);
    const req = (P.requests || []).slice(0, 10);
    const qn = id => { const q = Engine.data.questions.find(x => x.id === id); return q ? q : null; };
    return `<div class="card flat"><div class="k" style="margin-bottom:6px">苦手なテーマ TOP3</div>${weak.length ? weak.map((b, i) => `<div class="kv"><span><b class="num">${i + 1}</b>　<span class="sub" style="font-size:12px">${b.unitName}</span> ${b.k}</span><span class="num">${Math.round(b.rate * 100)}%<span class="sub" style="font-size:12px">（${b.tries}回）</span></span></div>`).join("") : '<div class="empty" style="padding:8px">まだありません（3回以上解いたテーマから出ます）</div>'}</div>
      <div class="card flat"><div class="k" style="margin-bottom:6px">${I("ask")} もっとやりたい（リクエスト）</div>${req.length ? req.map(r => { const q = qn(r.q); const u = q && Engine.data.units.find(x => x.id === q.unit); return `<div class="kv"><span>${r.q}　<span class="sub" style="font-size:12px">${u ? u.name : ""}・${r.k}</span></span><span class="note">${r.date.slice(5).replace("-", "/")}</span></div>`; }).join("") : '<div class="empty" style="padding:8px">まだありません</div>'}<p class="note" style="margin:6px 0 0">リクエストがたまったら、Claudeに「この問題に似た問題を作って」とたのめます</p></div>
      ${themeCard(Engine.themeStats(P.qs || {}), weak, true)}`;
  }
  function parentGifts(P) {
    const pend = P.redeems.filter(r => r.status === "pending");
    const sentIds = (S.remote && S.remote.pending || []).map(c => c.payload && c.payload.id);
    return `<div class="card"><div class="k" style="margin-bottom:6px">承認待ち</div>${pend.length ? pend.map(r => `<div class="req"><div><div style="font-weight:900">${r.gift} ${fmt(r.yen)}円</div><div class="note">${new Date(r.at).toLocaleString("ja-JP")}</div></div>
      ${sentIds.includes(r.id) ? '<span class="st pending">送信ずみ</span>' : `<div class="row" style="gap:8px"><button class="btn ng sm inline" data-rj="${r.id}">見送る</button><button class="btn ok sm inline" data-ap="${r.id}">承認</button></div>`}</div>`).join("") : '<div class="empty">承認待ちはありません</div>'}</div>
      <p class="note">承認したら、${S.role === "parent" ? "娘さんのスマホが次に同期したときに反映されます。" : ""}ギフトカードを買ってコードを娘さんに渡してください。</p>
      <div class="card flat"><div class="k" style="margin-bottom:6px">これまで</div>${P.redeems.filter(r => r.status !== "pending").slice(0, 30).map(r => `<div class="req"><span>${r.gift} ${fmt(r.yen)}円　<span class="note">${new Date(r.at).toLocaleDateString("ja-JP")}</span></span><span class="st ${r.status}">${r.status === "approved" ? "承認" : "見送り"}</span></div>`).join("") || '<div class="empty" style="padding:8px">まだありません</div>'}</div>`;
  }
  function parentSettings(P) {
    const remote = S.role === "parent";
    const st = (P && P.settings) || S.settings;
    const base = location.href.split("#")[0];
    return `<div class="card flat"><div class="setting"><div><div class="t">テスト前モード</div><div class="d">ノルマなし・何回でもポイント</div></div><button class="switch" id="tm" role="switch" aria-checked="${!!st.testMode}" aria-label="テスト前モード"></button></div>
      <div class="setting"><div><div class="t">ランク</div><div class="d">模試の結果に合わせて直せます</div></div><select class="txt-in" id="rk" style="width:150px">${RANKS.map((x, i) => `<option value="${i}" ${P && P.rank === i ? "selected" : ""}>${x.id}（${x.dev}）</option>`).join("")}</select></div>
      ${remote ? "" : '<div class="setting"><div><div class="t">PINを変える</div></div><button class="btn dark sm inline" id="pinc">変える</button></div>'}</div>
      <div class="sec-title"><b>SYNC</b><span>スプレッドシート</span></div>
      <div class="card flat stack" style="gap:10px">
        <label class="sub" style="font-size:13px;font-weight:700" for="su">Apps Script のURL</label><input class="txt-in" id="su" value="${esc(S.sync.url)}" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off">
        <label class="sub" style="font-size:13px;font-weight:700" for="sk">あいことば</label><input class="txt-in" id="sk" value="${esc(S.sync.key)}" placeholder="スプレッドシートと同じもの" autocomplete="off">
        <div class="row"><button class="btn sm" id="ss">保存してテスト</button></div>
        <div class="note" id="sst">${S.sync.lastOk ? "最後に同期：" + new Date(S.sync.lastOk).toLocaleString("ja-JP") : "まだ同期していません"}${S.sync.err ? "<br>エラー：" + esc(S.sync.err) : ""}${!remote && S.queue.length ? `<br>送信待ち ${S.queue.length}件` : ""}</div>
      </div>
      ${!remote && S.sync.url ? `<div class="card flat"><div class="k" style="margin-bottom:6px">親のスマホで見る</div><p class="note" style="margin:0 0 10px">このリンクを親のスマホで開くと、娘さんの記録を見たり、交換を承認したりできます（LINEなどで自分に送ってください）。</p><button class="btn dark sm" id="plink">${IC.share}親用リンクをコピー</button></div>` : ""}
      ${!remote ? `<div class="sec-title"><b>DATA</b></div><div class="card flat"><div class="setting"><div><div class="t">記録をファイルに保存</div><div class="d">機種変更のときのバックアップ</div></div><button class="btn dark sm inline" id="exp">保存</button></div>
      <div class="setting"><div><div class="t">ファイルから戻す</div></div><button class="btn dark sm inline" id="imp">選ぶ</button><input type="file" id="impf" accept="application/json" class="hide"></div>
      <div class="setting"><div><div class="t" style="color:var(--ng)">記録をぜんぶ消す</div></div><button class="btn ng sm inline" id="rst">消す</button></div></div>` : `<div class="card flat"><div class="setting"><div><div class="t">自分の勉強へ</div><div class="d">このスマホで、自分の記録をつけます。娘さんの記録とはつながりません</div></div><button class="btn dark sm inline" id="tostu">切りかえ</button></div></div>`}
      <input type="hidden" id="baseurl" value="${esc(base)}">`;
  }
  function bindParent(r, tab) {
    const remote = S.role === "parent";
    const send = async (type, payload, local) => {
      if (!remote) { local(); return true; }
      try { await Sync.command(type, payload); await Sync.pull(); toast("送信しました"); return true; } catch (e) { toast("送信できませんでした：" + e.message, 3000); return false; }
    };
    $$("[data-ap],[data-rj]", r).forEach(b => b.onclick = async () => {
      const id = b.dataset.ap || b.dataset.rj, ok = !!b.dataset.ap;
      await send(ok ? "approve" : "reject", { id }, () => { Engine.decide(id, ok); Sync.push(); });
      SFX.play(ok ? "coin" : "tap"); go("parent", "gifts");
    });
    const tm = $("#tm", r);
    if (tm) tm.onclick = async () => {
      const v = tm.getAttribute("aria-checked") !== "true";
      const ok = await send("set", { testMode: v }, () => { S.settings.testMode = v; Store.save(true); Store.log("setting", { testMode: v }); });
      if (ok) tm.setAttribute("aria-checked", v);
    };
    const rk = $("#rk", r);
    if (rk) rk.onchange = async () => { const v = +rk.value; await send("rank", { rank: v }, () => { S.rank = v; Store.save(true); Store.log("rank-set", { rank: v }); }); toast("ランクを " + RANKS[v].id + " にしました"); };
    const pc = $("#pinc", r); if (pc) pc.onclick = () => { S.pin = null; pinGate(() => { toast("PINを変えました"); go("parent", "set"); }); };
    const ss = $("#ss", r);
    if (ss) ss.onclick = async () => {
      S.sync.url = $("#su", r).value.trim(); S.sync.key = $("#sk", r).value.trim(); Store.save(true);
      $("#sst", r).textContent = "つないでいます…";
      try { await Sync.test(); toast("つながりました！"); if (remote) await Sync.pull(); else await Sync.push(); go("parent", "set"); }
      catch (e) { $("#sst", r).textContent = "つながりません：" + e.message; SFX.play("ng"); }
    };
    const pl = $("#plink", r);
    if (pl) pl.onclick = async () => {
      const code = btoa(unescape(encodeURIComponent(JSON.stringify({ u: S.sync.url, k: S.sync.key }))));
      const link = $("#baseurl", r).value + "#parent=" + code;
      try { if (navigator.share) await navigator.share({ title: "BLACK RANK（親用）", url: link }); else { await navigator.clipboard.writeText(link); toast("コピーしました"); } }
      catch (e) { try { await navigator.clipboard.writeText(link); toast("コピーしました"); } catch (e2) { prompt("このリンクをコピーしてください", link); } }
    };
    const ex = $("#exp", r);
    if (ex) ex.onclick = () => {
      const blob = new Blob([JSON.stringify(Store.snapshot(), null, 1)], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `blackrank-backup-${Engine.today()}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    const im = $("#imp", r), imf = $("#impf", r);
    if (im) { im.onclick = () => imf.click(); imf.onchange = async () => { try { const j = JSON.parse(await imf.files[0].text()); if (!j.qs || !j.days) throw 0; confirmBox("この記録に置きかえる？", "いまのスマホの記録は上書きされます。", "置きかえる", () => { const sync = S.sync; Store.replace(j); S = Store.s; S.sync = sync; Store.save(true); toast("戻しました"); go("home"); }, true); } catch (e) { toast("ファイルが読めませんでした"); } }; }
    const rs = $("#rst", r);
    if (rs) rs.onclick = () => confirmBox("記録をぜんぶ消す？", "ポイント・ランク・習得がすべて最初にもどります。元にはもどせません。", "ぜんぶ消す", () => { const sync = S.sync; Store.reset(); S = Store.s; S.sync = sync; Store.save(true); go("welcome"); }, true);
    const ts = $("#tostu", r);
    if (ts) ts.onclick = () => {
      if (!Store.studentLooksCopied()) { Store.switchTo("student"); return; }
      // 自分の勉強のほうに、娘さんの記録のコピーが入っているとき
      openModal(`<h3>自分の勉強を始める？</h3><p class="sub" style="margin:0 0 18px;font-size:15px">このスマホの「自分の勉強」には、娘さんの記録のコピーが入っています。<br>新しく始めると、コピーを消して、まっさらな自分の記録でスタートします。娘さんの記録（娘さんのスマホ・スプレッドシート）はそのままです。</p>
        <div class="stack"><button class="btn" data-new>新しく始める</button><button class="btn dark" data-own>娘さんのスマホとして使う</button><button class="btn dark" data-cancel>やめる</button></div>`, b => {
        $("[data-new]", b).onclick = () => { closeModal(); Store.resetStudent(); Store.switchTo("student"); };
        $("[data-own]", b).onclick = () => { closeModal(); Store.dropParent(); Store.switchTo("student"); };
        $("[data-cancel]", b).onclick = closeModal;
      });
    };
  }

  /* ---------- はじめての画面 ---------- */
  SCREENS.welcome = {
    html() {
      return `<div style="min-height:calc(100vh - 60px);display:flex;flex-direction:column;justify-content:center;gap:22px;text-align:center">
        <div>${GEM(S.rank, { cls: "float" }).replace('class="gem', 'style="width:150px;height:165px" class="gem')}</div>
        <div><div class="logo glitch" data-text="BLACK RANK" style="font-size:34px">BLACK RANK</div><p class="sub" style="margin:12px 0 0;font-size:15px">毎日すこしずつ、実力を上げていこう。</p></div>
        <div class="card flat rules" style="text-align:left">
        <div class="rl"><b>ランク</b><span>解く力がつくと上がる宝石</span></div>
        <div class="rl"><b>ポイント</b><span>正解した分だけたまる → ギフトカードに交換</span></div>
        <div class="rl"><b>習得</b><span>日をあけて3回正解でクリア</span></div>
        <div class="rl"><b>休みすぎると</b><span>宝石にヒビ → ランクが下がる</span></div></div>
        <button class="btn" id="go"><span class="sheen"></span>はじめる</button></div>`;
    },
    bind(r) { $("#go", r).onclick = () => { SFX.unlock(); SFX.play("fanfare"); localStorage.setItem("br.welcomed", "1"); go("home"); }; }
  };

  /* ---------- ランクダウンなどの演出 ---------- */
  function celebrate(n, pts) {
    const el = document.createElement("div"); el.className = "rankup milestone";
    el.innerHTML = `<div class="rays"></div><div class="ms-fire">${IC.flame}</div><div class="ms-num num glitch" data-text="${n}">${n}</div><div class="rank-name" style="font-size:26px;margin-top:0">DAYS STREAK</div><p class="sub" style="margin:10px 0 6px">${n}日連続でノルマ達成！</p><div class="ms-pts num">+${fmt(pts)}pt</div><button class="btn" style="max-width:320px;margin-top:22px">やったね</button>`;
    document.body.appendChild(el); SFX.play("fanfare");
    setTimeout(() => { const rc = el.querySelector(".ms-num").getBoundingClientRect(); sparks(rc.left + rc.width / 2, rc.top + rc.height / 2, "var(--ink)", 34); sparks(rc.left + rc.width / 2, rc.top + rc.height / 2, "var(--ok)", 24); }, 400);
    el.querySelector("button").onclick = () => el.remove();
  }
  function rolloverNotice() {
    const ev = Engine.drain(["ticket-use", "streak-reset"]);
    const used = ev.filter(e => e.type === "ticket-use"), reset = ev.find(e => e.type === "streak-reset");
    if (!used.length && !reset) return false;
    const md = ds => `${+ds.slice(5, 7)}/${+ds.slice(8)}`;
    openModal(`<div style="text-align:center">${used.length ? `<div class="ms-tk">${IC.ticket}</div><h3>おやすみチケットを使いました</h3><p class="sub" style="margin:6px 0 0;font-size:14px">${used.map(e => md(e.date)).join("・")} はおやすみ扱い。<br>連続記録と宝石は守られました（のこり ${used[used.length - 1].left}枚）</p>` : ""}
      ${reset ? `<h3 style="${used.length ? "margin-top:18px" : ""}">連続記録が 0 にもどりました</h3><p class="sub" style="margin:6px 0 0;font-size:14px">${md(reset.date)} にノルマができなかったので、${reset.prev}日でストップ。<br>今日からまた1日目！</p>` : ""}
      <button class="btn" data-ok style="margin-top:18px">OK</button></div>`, b => { $("[data-ok]", b).onclick = closeModal; });
    SFX.play(reset ? "glitch" : "coin");
    return true;
  }
  function decayIntro(quiet) {
    rolloverNotice();
    const down = Engine.applyDecay();
    const ds = Engine.decayState();
    document.documentElement.classList.toggle("decay-glitch", ds === "glitch" || ds === "down");
    if (down) {
      const el = document.createElement("div"); el.className = "rankup";
      el.innerHTML = `<div class="rays"></div>${GEM(S.rank, { crack: true })}<div class="rank-name glitch" data-text="RANK DOWN" style="color:var(--ng)">RANK DOWN</div><p class="sub" style="margin:10px 0 24px">${C.DECAY.down}日勉強しなかったので ${RANKS[S.rank].id} に下がりました</p><button class="btn" style="max-width:320px">取りもどす</button>`;
      document.body.appendChild(el); SFX.play("glitch");
      el.querySelector("button").onclick = () => el.remove();
    } else if (!quiet && (ds === "crack" || ds === "glitch")) {
      setTimeout(() => { SFX.play("glitch"); toast(ds === "crack" ? `${Engine.idleDays()}日休んだので宝石にヒビ。1問解けば直る` : `${Engine.idleDays()}日休んで画面がバグってる。1問解けば直る`, 3200); }, 900);
    }
  }

  /* ---------- アップデート ---------- */
  let waitingSW = null;
  function maybeUpdate() {
    if (waitingSW && route !== "lesson") { waitingSW.postMessage("skip"); waitingSW = null; }
  }
  function registerSW() {
    if (!("serviceWorker" in navigator) || location.protocol === "file:") return;
    navigator.serviceWorker.register("sw.js").then(reg => {
      const track = w => w && w.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) { waitingSW = w; maybeUpdate(); } });
      if (reg.waiting && navigator.serviceWorker.controller) { waitingSW = reg.waiting; maybeUpdate(); }
      reg.update().catch(() => { }); // 開いたらすぐ新しい版を確認
      reg.addEventListener("updatefound", () => { track(reg.installing); if (navigator.serviceWorker.controller) toast("新しい版を読みこんでいます。このまま少し待ってください", 3500); });
      setInterval(() => reg.update().catch(() => { }), 30 * 60 * 1000);
      document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => { }); });
    }).catch(() => { });
    let reloaded = false; const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (reloaded || !hadController) return; reloaded = true; sessionStorage.setItem("br.updated", "1"); location.reload(); });
  }

  /* ---------- 同期のタイミング ---------- */
  async function syncNow() {
    if (S.role === "parent") { await Sync.pull(); if (route === "parent") go("parent", routeArg); return; }
    const j = await Sync.push();
    if (j && j.commands && j.commands.length) {
      const n = Engine.applyCommands(j.commands);
      if (n) { toast("おうちの人から届きました"); if (route !== "lesson" && !GMW.includes(route)) go(route, routeArg); Sync.push(); }
    }
  }

  /* ---------- 起動 ---------- */
  async function boot() {
    // 親用リンク（v1.22.0：親用の置き場所にだけ入れる。自分の勉強の記録にはさわらない）
    const m = location.hash.match(/parent=([^&]+)/);
    if (m) {
      try { const j = JSON.parse(decodeURIComponent(escape(atob(m[1])))); Store.setParentLink(j.u, j.k); } catch (e) { }
      history.replaceState(null, "", location.pathname + location.search);
    }
    S = Store.load();
    SFX.set({ on: S.settings.sound, haptic: S.settings.haptic });
    let data;
    // v1.40.0 書き順データ（なくても動く：そのときは自分で○×の形）
    const kp = window.Kaki ? Kaki.load().catch(() => null) : Promise.resolve(null);
    try { data = await (await fetch("data/questions.json", { cache: "no-cache" })).json(); }
    catch (e) { app.innerHTML = '<div class="empty">問題データが読みこめませんでした。電波のあるところで一度開いてください。</div>'; $("#boot").classList.add("off"); return; }
    Engine.setData(data);
    await kp;
    // スマホの記録が空で、スプレッドシートに記録があれば戻す（機種変更・消えたとき）
    if (S.role === "student" && !S.lastStudy && Sync.ready()) {
      try { const j = await Sync.get({ a: "pull" }); if (j.snapshot && j.snapshot.lastStudy) { const sync = S.sync; Store.replace(j.snapshot); S = Store.s; S.sync = sync; S.role = "student"; Store.save(true); toast("スプレッドシートから記録を戻しました", 3000); } } catch (e) { }
    }
    if (sessionStorage.getItem("br.updated")) { sessionStorage.removeItem("br.updated"); setTimeout(() => toast("アップデートしました v" + C.APP_VERSION, 3000), 600); }
    if (S.seenVersion !== C.APP_VERSION) { S.seenVersion = C.APP_VERSION; Store.save(); }
    setTimeout(() => $("#boot").classList.add("off"), 450);
    if (S.role === "parent") {
      nav.classList.add("off");
      await Sync.pull();
      if (pinHash()) { app.innerHTML = ""; pinGate(() => go("parent")); go("parent"); app.style.filter = "blur(12px)"; const obs = new MutationObserver(() => { if (!modal.classList.contains("show")) { app.style.filter = ""; obs.disconnect(); } }); obs.observe(modal, { attributes: true }); }
      else go("parent");
    } else if (!localStorage.getItem("br.welcomed") && !S.lastStudy) go("welcome");
    else { go("home"); decayIntro(); }
    registerSW();
    // v1.48.4 スクロールしたとき、上のステータスバーの下に字がもぐってもやがかからないよう、そこだけ背景色でふさぐ
    { const sc = document.createElement("div"); sc.className = "satcover"; document.body.appendChild(sc);
      const upd = () => document.documentElement.classList.toggle("scrolled", scrollY > 2); addEventListener("scroll", upd, { passive: true }); upd(); }
    syncNow();
    window.addEventListener("online", syncNow);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { syncNow(); if (route === "home") { go("home"); decayIntro(true); } } });
    setInterval(() => { if (S.queue.length && route !== "lesson") syncNow(); }, 90 * 1000);
  }
  window.BR = { show(id) { sess = Engine.newSession(); sess.reviews = [id]; sess.size = 1; nextQ(); }, showNew(id) { sess = Engine.newSession(); sess.reviews = []; sess.size = 1; nextQ(id); }, go, get sess() { return sess; }, get cur() { return cur; }, get ls() { return lessonState; }, press, check, start: startLesson, paintOnce, SCREENS, bindPress, toast, sparks, countUp, flash };
  document.addEventListener("DOMContentLoaded", boot);
})();
