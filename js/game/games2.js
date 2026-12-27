/* 勉強ゲーム その2
   熟語ブリッジ・ぴったり24・元素パズル・地図ピン打ち */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmtT = ms => { const s = Math.max(0, ms) / 1000, m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, "0")}`; };
  const alive = el => el && document.body.contains(el);
  const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width="22" height="22"><path d="M15 5l-7 7 7 7"/></svg>';
  const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" width="22" height="22"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const IMG = { bridge: true, p24: true, genso: true, chizu: true }; // 背景の絵（css/games.css）
  const G = () => {
    const s = Store.s; s.games = s.games || {}; const g = s.games;
    g.bridge = g.bridge || { best: 0, plays: 0, miss: {} }; if (g.bridge.top == null) g.bridge.top = null;
    g.p24 = g.p24 || { best: {}, plays: 0 }; g.p24.top = g.p24.top || {};
    g.genso = g.genso || { best: {}, plays: 0, miss: {} }; if (typeof g.genso.best !== "object") g.genso.best = {}; g.genso.top = g.genso.top || {};
    g.chizu = g.chizu || { best: {}, plays: 0, miss: {} };
    return g;
  };
  const prog = (n, i, res) => Array.from({ length: n }, (_, k) => `<i class="${k < i ? (res[k] ? "ok" : "ng") : k === i ? "now" : ""}"></i>`).join("");
  function countdown(root, go) {
    const cnt = document.createElement("div"); cnt.className = "vb-count"; root.appendChild(cnt); let n = 3;
    const step = () => { if (!alive(root)) return; if (!n) { cnt.remove(); go(); return; } cnt.innerHTML = `<b class="num">${n}</b>`; SFX.play("ord", 3 - n); n--; setTimeout(step, 600); };
    step();
  }
  function penFx(root, txt) { const p = $(".kt-pen", root); if (!p) return; p.textContent = txt; p.classList.remove("go"); void p.offsetWidth; p.classList.add("go"); }
  // 結果の画面（共通）
  function result(root, o) {
    root.classList.add("over");
    const res = document.createElement("div"); res.className = "gm-res";
    res.innerHTML = `<div class="gm-res-in">${BR.resPic(o.id)}<div class="rs-k">${o.kick}</div>
      <div class="gm-res-score num">${o.score}</div>
      ${o.newBest ? '<div class="gm-newbest">自己ベスト更新</div>' : o.sub ? `<div class="gm-res-sub">${o.sub}</div>` : ""}
      ${o.say ? `<p class="rs-say">${o.say}</p>` : ""}
      ${o.list || ""}
      <div class="gm-res-btns"><button class="btn dark" id="rBack">もどる</button><button class="btn" id="rAgain"><span class="sheen"></span>もう一度</button></div></div>`;
    root.appendChild(res);
    $("#rBack", res).onclick = o.back; $("#rAgain", res).onclick = o.again;
    SFX.play(o.newBest ? "fanfare" : "chord");
  }
 
  const scH = (n, N, t) => BR.resNum(`${N}問中`, n, t || "問 正解");
  function tick(S, sel) {
    const f = () => { if (!S || S.over) return; if (!alive(S.root)) { S.over = true; S.pad && S.pad.destroy(); return; } $(sel, S.root).textContent = fmtT(BR.now() - S.t0 + S.pen); S.raf = requestAnimationFrame(f); };
    S.raf = requestAnimationFrame(f);
  }

  /* =====================================================================
     熟語ブリッジ
     ===================================================================== */
  // c:真ん中の字 r:その読み w:[上＋c, 左＋c, c＋右, c＋下]（[熟語, 読み]）
  const { BZ, GR } = window.MON;
  const BZ_N = 5;
  let B = null;
  const bzPool = g => BZ.filter(z => window.Kaki && Kaki.has(z.c) && (!g || z.g === g));
  // 学年ごとの自己ベスト。前からの記録は「全部」のもの
  const bzBest = g => { const b = G().bridge; return g ? (b.by || {})[g] ?? null : b.top; };
  const bzCur = () => { const g = G().bridge.gr; return [0, 1, 2, 3].includes(g) ? g : 0; };
  function bzCross(z, open) {
    const other = w => w[0].replace(z.c, "");
    const AR = '<svg viewBox="0 0 24 24"><path d="M5 12h12M12 6l6 6-6 6"/></svg>';
    return `<div class="bz-x${open ? " open" : ""}">
      <div class="bz-c t">${esc(other(z.w[0]))}</div><i class="bz-a d1">${AR}</i>
      <div class="bz-c l">${esc(other(z.w[1]))}</div><i class="bz-a r1">${AR}</i>
      <div class="bz-c m" id="bMid">${open ? esc(z.c) : "<span>？</span>"}</div>
      <i class="bz-a r2">${AR}</i><div class="bz-c r">${esc(other(z.w[2]))}</div>
      <i class="bz-a d2">${AR}</i><div class="bz-c b">${esc(other(z.w[3]))}</div>
    </div>`;
  }
  function bridgeIntro() {
    const ready = window.Kaki && bzPool(0).length >= BZ_N, cur = bzCur(), b = bzBest(cur);
    const demo = { c: "水", w: [["海水"], ["香水"], ["水泳"], ["水道"]] };
    return BR.face({ id: "bridge", cls: "bz-intro", ttl: "熟語ブリッジ",
      pic: bzCross(demo, true),
      lead: "4つの熟語に共通する、まん中の漢字を書こう。",
      go: ready ? BR.grades(cur, g => bzBest(g) != null ? `${bzBest(g)} / ${BZ_N}` : "") + BR.goBtn('id="bStart"', cur ? BR.grNm(cur) : "全部") : '<p class="note">書き順データを読みこみ中です。少し待つか、電波のあるところで開き直してください。</p>',
      sub: ready ? Cho.btn() : "",
      best: b != null ? `${cur ? BR.grNm(cur) + "の" : ""}自己ベスト <b>${BZ_N}問中 ${b}問</b>` : "",
      how: ["中1・中2・中3・全部から、むずかしさをえらびます。中1は小3まで、中2は小4と小5、中3は小6と中学で習う字が答えです。", "まん中があいた十字に、漢字が4つ並んでいます。矢印の向きに読むと、どれもまん中の字と2字の熟語になります。", "上の絵なら「海水・香水・水泳・水道」で、答えは「水」です。", "答えの字を白い枠に指で書いて「できた」を押します。少しくずれていても、どの字かわかれば正解です。", "わからないときは「ヒント」で、まん中の字の読みが出ます。", "正しく書けた字は<b>「漢字帳」</b>に金の印がつきます。"],
      note: `${BZ_N}問で1セットです。小学校〜中学で習う漢字から出ます。時間は気にせず、じっくり考えてください。` });
  }
  function bridgePlayHTML() {
    return `<div class="gm bz">
      <div class="gm-top"><button class="gm-x" id="gx" data-quit aria-label="やめる">${X}<span>やめる</span></button><div class="kt-prog" id="bProg"></div><div class="gm-qn num" id="bN"></div></div>
      <div class="bz-board" id="bBoard"></div>
      <div class="bz-yomi" id="bYomi"></div>
      <div class="kt-padw"><div class="kk-pad kt-pad bz-pad" id="bPad"></div><div class="jd" id="bFlash"></div></div>
      <div class="kt-btns"><button class="vb-hb" id="bHint">ヒント</button><button class="vb-hb" id="bUndo">1画もどす</button><button class="btn kt-ok" id="bOk">できた</button></div>
      <div class="kt-pen"></div>
    </div>`;
  }
  function bzNext() {
    if (B.i >= BZ_N) return bzGoal();
    const z = B.list[B.i]; B.cur = z; B.lock = false; B.hint = false;
    $("#bProg", B.root).innerHTML = prog(BZ_N, B.i, B.res); $("#bN", B.root).textContent = `${B.i + 1} / ${BZ_N}`;
    const bd = $("#bBoard", B.root); bd.innerHTML = bzCross(z, false); bd.classList.remove("in"); void bd.offsetWidth; bd.classList.add("in");
    $("#bYomi", B.root).textContent = ""; $("#bHint", B.root).disabled = false;
    if (B.pad) B.pad.destroy();
    B.pad = Kaki.pad($("#bPad", B.root), z.c, { label: "まん中の字", loose: 1.6 }); B.pad.start();
    // 字のきれいさではなく、どの字かがわかれば正解（画の3分の1までのずれ、画数は1本までの不足はゆるす）
    const ns = Kaki._strokes(z.c).length; B.allow = Math.max(2, Math.ceil(ns / 3)); B.shortOk = ns >= 6 ? 1 : 0;
  }
  function bzHint() {
    if (!B || B.lock || B.hint) return;
    B.hint = true; B.hints++; SFX.play("hint");
    $("#bYomi", B.root).innerHTML = `まん中の字の読み <b>${esc(B.cur.r)}</b>`; $("#bHint", B.root).disabled = true;
  }
  function bzOk() {
    if (!B || B.lock || B.over || !B.pad || !B.pad.ink) return;
    const res = B.pad.grade(); if (!res) return;
    const z = B.cur, good = res.short <= B.shortOk && res.miss <= B.allow;
    B.lock = true; B.res[B.i] = good;
    const fl = $("#bFlash", B.root); if (good) B.pad.settle(true); else B.pad.plain();
    const mid = $("#bMid", B.root); mid.innerHTML = esc(z.c); $(".bz-x", B.root).classList.add("open", good ? "won" : "lost");
    $("#bYomi", B.root).innerHTML = z.w.map(w => `<span><b>${esc(w[0])}</b>${esc(w[1])}</span>`).join("");
    if (good) { B.combo++; if (Cho.add(z.c)) B.got++; SFX.play("ok"); setTimeout(() => SFX.play("combo", B.combo), 120); }
    else { B.combo = 0; SFX.play("ng"); B.wrong.push(z); }
    let gone = false;
    const next = () => { if (gone || !alive(B.root) || B.over) return; gone = true; BR.judgeOff(fl); B.i++; bzNext(); };
    BR.judge(fl, good, z.c, next); if (good) setTimeout(next, 1500);
  }
  function bzGoal() {
    B.over = true; cancelAnimationFrame(B.raf); if (B.pad) B.pad.destroy();
    const g = G(), okN = B.res.filter(Boolean).length, b = bzBest(B.g), newBest = b == null || okN > b;
    g.bridge.plays++; if (newBest) { if (B.g) (g.bridge.by = g.bridge.by || {})[B.g] = okN; else g.bridge.top = okN; }
    B.wrong.forEach(z => g.bridge.miss[z.c] = (g.bridge.miss[z.c] || 0) + 1);
    Store.save(); Store.log("game", { g: "bridge", ok: okN, n: BZ_N });
    result(B.root, {
      id: "bridge", kick: `熟語ブリッジ　${B.g ? BR.grNm(B.g) : "全部"}`, score: scH(okN, BZ_N), newBest: newBest && okN > 0, sub: `自己ベスト ${b}問`, say: (B.hints ? `ヒントを${B.hints}回使った。` : "") + Cho.say(B.got),
      list: B.wrong.length ? `<div class="gm-res-list kt-wl"><div class="k">まちがえた字</div>${B.wrong.map(z => `<div><span>${z.w.map(w => esc(w[0])).join("・")}</span><b class="kt-big">${esc(z.c)}</b></div>`).join("")}</div>` : "",
      back: () => BR.go("bridge"), again: () => bzStart(B.root.parentElement, B.g)
    });
  }
  function bzStart(screen, gr) {
    const miss = G().bridge.miss, pool = shuffle(bzPool(gr));
    const weak = pool.filter(z => miss[z.c]).slice(0, 3), seen = new Set(weak.map(z => z.c)), rest = pool.filter(z => !seen.has(z.c) && (seen.add(z.c), true));
    B = { g: gr, got: 0, list: shuffle(weak.concat(rest.slice(0, BZ_N - weak.length))), i: 0, res: [], wrong: [], hints: 0, combo: 0, over: false, lock: false };
    screen.innerHTML = bridgePlayHTML(); window.scrollTo(0, 0); B.root = screen.firstElementChild;
    $("#gx", B.root).onclick = () => { B.over = true; if (B.pad) B.pad.destroy(); BR.go("bridge"); };
    $("#bOk", B.root).onclick = bzOk; $("#bHint", B.root).onclick = bzHint;
    $("#bUndo", B.root).onclick = () => { if (B.pad && !B.lock) { B.pad.undo(); SFX.play("key"); } };
    bzNext();
  }

  /* =====================================================================
     ぴったり24
     ===================================================================== */
  // 分数で計算する（÷で割り切れなくてもよい）
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
  const fr = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return [n / g, d / g]; };
  const OPS = {
    "+": (a, b) => fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]),
    "−": (a, b) => fr(a[0] * b[1] - b[0] * a[1], a[1] * b[1]),
    "×": (a, b) => fr(a[0] * b[0], a[1] * b[1]),
    "÷": (a, b) => b[0] === 0 ? null : fr(a[0] * b[1], a[1] * b[0])
  };
  const frS = f => f[1] === 1 ? String(f[0]) : `${f[0]}/${f[1]}`;
  const frH = f => f[1] === 1 ? `${f[0]}` : `<span class="p4-fr"><i>${f[0]}</i><i>${f[1]}</i></span>`;
  // 答えを1つ探す：[[a,op,b,=c], ...] の手順
  function solve(nums, frac) {
    const go = (arr, steps) => {
      if (arr.length === 1) return arr[0][0] === 24 && arr[0][1] === 1 ? steps : null;
      for (let i = 0; i < arr.length; i++) for (let j = 0; j < arr.length; j++) {
        if (i === j) continue;
        for (const op of Object.keys(OPS)) {
          if ((op === "+" || op === "×") && i > j) continue;
          const c = OPS[op](arr[i], arr[j]); if (!c || c[0] < 0) continue;
          if (!frac && c[1] !== 1) continue;
          const rest = arr.filter((_, k) => k !== i && k !== j); rest.push(c);
          const r = go(rest, steps.concat([[arr[i], op, arr[j], c]])); if (r) return r;
        }
      }
      return null;
    };
    return go(nums.map(n => [n, 1]), []);
  }
  const P4_MODES = [["easy", "ふつう", "1〜9の数。分数は使わなくても解ける"], ["hard", "むずかしい", "1〜13の数。分数が出てくることもある"]];
  const P4_N = 5;
  let F = null;
  function p4Make(mode) {
    for (let t = 0; t < 500; t++) {
      const mx = mode === "hard" ? 13 : 9, nums = Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * mx));
      const easy = solve(nums, false);
      if (mode === "easy" && easy) return { nums, sol: easy };
      if (mode === "hard") { const s = easy || solve(nums, true); if (s && (!easy || nums.some(n => n > 9) || t > 200)) return { nums, sol: s }; }
    }
    return { nums: [3, 8, 3, 8], sol: solve([3, 8, 3, 8], true) };
  }
  function p24Intro() {
    const g = G();
    const sub = k => g.p24.top[k] != null ? `最高 ${P4_N}問中 ${g.p24.top[k]}問` : "";
    return BR.face({ id: "p24", cls: "p4-intro", ttl: "ぴったり24",
      pic: '<div class="fc-p4"><i>1</i><em>×</em><i>2</i><em>×</em><i>3</i><em>×</em><i>4</i></div><div class="fc-24"><em>＝</em>24</div>',
      lead: "4つの数を ＋－×÷ でつないで、24を作ろう。",
      go: BR.goBtn('data-p4="easy"', "ふつう"), best: sub("easy"),
      how: ["4枚の数のカードが出ます。カード、＋－×÷ のどれか、もう1枚のカードの順にえらぶと、2枚が答えの1枚になります。", "くり返して、最後の1枚を<b>24</b>にできたらクリアです。4枚とも1回ずつ使います。", "やり直したいときは「もどす」で1つ前にもどれます。", "行きづまったら「ヒント」で最初の一手が出ます。その問題は点数に入りません。"],
      note: `${P4_N}問で1セットです。時間は気にせず、じっくり考えてください。`,
      h2: "むずかしさをえらぶ", more: `<div class="pg-modes">${P4_MODES.map(([k, nm, ds]) => `<button class="pg-mode wide" data-p4="${k}"><b>${nm}</b><span>${ds}</span><small>${sub(k)}</small></button>`).join("")}</div>` });
  }
  function p24PlayHTML() {
    return `<div class="gm p4">
      <div class="gm-top"><button class="gm-x" id="gx" data-quit aria-label="やめる">${X}<span>やめる</span></button><div class="kt-prog" id="fProg"></div><div class="gm-qn num" id="fN"></div></div>
      <div class="p4-goal"><span>目標</span><b>24</b></div>
      <div class="p4-cards" id="fCards"></div>
      <div class="p4-ops" id="fOps">${Object.keys(OPS).map(o => `<button class="p4-op" data-op="${o}">${o}</button>`).join("")}</div>
      <div class="p4-log" id="fLog"></div>
      <div class="kt-btns"><button class="vb-hb" id="fHint">ヒント</button><button class="vb-hb" id="fUndo">もどす</button><button class="vb-hb" id="fReset">さいしょから</button></div>
      <div class="kt-pen"></div>
    </div>`;
  }
  function p4Paint() {
    const st = F.st[F.st.length - 1];
    $("#fCards", F.root).innerHTML = st.map((c, i) => c ? `<button class="p4-c${F.sel === i ? " sel" : ""}${c.made ? " made" : ""}" data-i="${i}"><b class="num">${frH(c.v)}</b></button>` : `<div class="p4-c gone"></div>`).join("");
    $$(".p4-c[data-i]", F.root).forEach(b => b.onclick = () => p4Pick(+b.dataset.i));
    $$(".p4-op", F.root).forEach(b => b.classList.toggle("on", b.dataset.op === F.op));
    $("#fLog", F.root).innerHTML = F.log.map(l => `<span>${l}</span>`).join("");
  }
  function p4Pick(i) {
    if (F.lock) return;
    const st = F.st[F.st.length - 1];
    if (F.sel == null || F.sel === i) { F.sel = F.sel === i ? null : i; F.op = null; SFX.play("key"); return p4Paint(); }
    if (!F.op) { F.sel = i; SFX.play("key"); return p4Paint(); }
    const a = st[F.sel].v, b = st[i].v, c = OPS[F.op](a, b);
    if (!c) { SFX.play("ng"); BR.toast && BR.toast("0 では割れません"); return; }
    const nx = st.slice(); nx[F.sel] = null; nx[i] = { v: c, made: true };
    F.st.push(nx); F.log.push(`${frS(a)} ${F.op} ${frS(b)} = ${frS(c)}`); F.sel = null; F.op = null; SFX.play("pick");
    p4Paint();
    const left = nx.filter(Boolean);
    if (left.length === 1) {
      const ok = left[0].v[0] === 24 && left[0].v[1] === 1;
      if (ok) { F.lock = true; SFX.play("lvup"); $("#fCards", F.root).classList.add("win"); setTimeout(() => { if (!alive(F.root) || F.over) return; F.res[F.i] = !F.hinted; F.i++; p4Next(); }, 900); }
      else { SFX.play("ng"); $("#fCards", F.root).classList.add("shake"); setTimeout(() => { if (!alive(F.root)) return; $("#fCards", F.root).classList.remove("shake"); p4Undo(); }, 650); }
    }
  }
  function p4Undo() { if (F.lock || F.st.length < 2) return; F.st.pop(); F.log.pop(); F.sel = null; F.op = null; SFX.play("key"); p4Paint(); }
  function p4Hint() {
    if (F.lock) return;
    const cur = F.st[F.st.length - 1].filter(Boolean).map(c => c.v);
    const fromHere = cur.length > 1 && solveF(cur);
    const s = fromHere || F.q.sol, first = s[0];
    if (!fromHere) { F.st = [F.st[0]]; F.log = []; }
    F.hinted = true; SFX.play("hint");
    F.log.push(`<em>ヒント：${frS(first[0])} ${first[1]} ${frS(first[2])} = ${frS(first[3])}</em>`); F.sel = null; F.op = null; p4Paint(); F.log.pop();
  }
  const solveF = cur => { const go = (arr, steps) => { if (arr.length === 1) return arr[0][0] === 24 && arr[0][1] === 1 ? steps : null; for (let i = 0; i < arr.length; i++) for (let j = 0; j < arr.length; j++) { if (i === j) continue; for (const op of Object.keys(OPS)) { const c = OPS[op](arr[i], arr[j]); if (!c || c[0] < 0) continue; const rest = arr.filter((_, k) => k !== i && k !== j); rest.push(c); const r = go(rest, steps.concat([[arr[i], op, arr[j], c]])); if (r) return r; } } return null; }; return go(cur, []); };
  function p4Next() {
    if (F.i >= P4_N) return p4Goal();
    F.q = p4Make(F.mode); F.st = [shuffle(F.q.nums.slice()).map(n => ({ v: [n, 1] }))]; F.log = []; F.sel = null; F.op = null; F.lock = false; F.hinted = false;
    $("#fProg", F.root).innerHTML = prog(P4_N, F.i, F.res); $("#fN", F.root).textContent = `${F.i + 1} / ${P4_N}`;
    const cs = $("#fCards", F.root); cs.classList.remove("win"); p4Paint(); cs.classList.remove("in"); void cs.offsetWidth; cs.classList.add("in");
  }
  function p4Goal() {
    F.over = true; cancelAnimationFrame(F.raf);
    const g = G(), okN = F.res.filter(Boolean).length, b = g.p24.top[F.mode], newBest = b == null || okN > b;
    g.p24.plays++; if (newBest) g.p24.top[F.mode] = okN;
    Store.save(); Store.log("game", { g: "p24", mode: F.mode, ok: okN, n: P4_N });
    result(F.root, { id: "p24", kick: `ぴったり24　${P4_MODES.find(m => m[0] === F.mode)[1]}`, score: scH(okN, P4_N), newBest: newBest && okN > 0, sub: `自己ベスト ${b}問`, say: okN < P4_N ? `ヒントを使った${P4_N - okN}問は、数に入りません。` : "全部、ヒントなしで解けた。", back: () => BR.go("p24"), again: () => p4Start(F.root.parentElement, F.mode) });
  }
  function p4Start(screen, mode) {
    F = { mode, i: 0, res: [], over: false, lock: false };
    screen.innerHTML = p24PlayHTML(); window.scrollTo(0, 0); F.root = screen.firstElementChild;
    $("#gx", F.root).onclick = () => { F.over = true; BR.go("p24"); };
    $$(".p4-op", F.root).forEach(b => b.onclick = () => { if (F.lock || F.sel == null) return; F.op = F.op === b.dataset.op ? null : b.dataset.op; SFX.play("key"); p4Paint(); });
    $("#fUndo", F.root).onclick = p4Undo; $("#fHint", F.root).onclick = p4Hint;
    $("#fReset", F.root).onclick = () => { if (F.lock) return; F.st = [F.st[0]]; F.log = []; F.sel = null; F.op = null; SFX.play("key"); p4Paint(); };
    p4Next();
  }

  /* =====================================================================
     元素パズル
     ===================================================================== */
  // [名前, 玉の絵の番号（img/games/gs_tama.webp の左上から）, 1＝こい色の文字]
  const AT = { H: ["水素", 0, 1], C: ["炭素", 1, 0], N: ["窒素", 2, 0], O: ["酸素", 3, 0], Na: ["ナトリウム", 4, 0], Mg: ["マグネシウム", 5, 1], S: ["硫黄", 6, 1], Cl: ["塩素", 7, 0], Fe: ["鉄", 8, 0], Cu: ["銅", 9, 0], Ag: ["銀", 10, 1] };
  const parseF = s => [...s.matchAll(/([A-Z][a-z]?)(\d*)/g)].map(m => [m[1], +(m[2] || 1)]);
  // 化学式：n 物質名・f 化学式・m 分子をつくるか・e 説明（文章で）
  // 化学反応式：L 左（反応する物質）・R 右（できる物質）・k 正しい係数・e 説明
  const GS = window.MON.GS.map(q => ({ ...q, s: q.f, f: parseF(q.f) }));
  const GS_MODES = [["f", "化学式", "物質の名前を見て、原子を集めて化学式を作る", 10], ["r", "化学反応式", "係数を決めて、両側の原子の数をそろえる", 8]];
  let M = null;
  const fml = f => f.map(([a, n]) => `${a}${n > 1 ? `<sub>${n}</sub>` : ""}`).join("");
  const fmlS = s => fml(parseF(s));
  const ball = (a, big) => `<i class="gs-b${big ? " big" : ""}${a.length > 1 ? " two" : ""}${AT[a][2] ? " dk" : ""}" style="background-position:${AT[a][1] % 4 * 100 / 3}% ${Math.floor(AT[a][1] / 4) * 50}%">${a}</i>`;
  const gsN = () => GS_MODES.find(m => m[0] === M.mode)[3];
  function gensoIntro() {
    const g = G();
    const sub = (k, n) => g.genso.top[k] != null ? `最高 ${n}問中 ${g.genso.top[k]}問` : "";
    return BR.face({ id: "genso", cls: "gs-intro", ttl: "元素パズル",
      pic: `<div class="fc-gs"><b>水</b><div class="gs-hero">${ball("H", 1)}${ball("O", 1)}${ball("H", 1)}</div><b class="f">H<sub>2</sub>O</b></div>`,
      lead: "原子を集めて、物質の化学式を作ろう。",
      go: BR.goBtn('data-gs="f"', "化学式"), best: sub("f", 10),
      how: ["<b>化学式</b>：「水」のような名前が出ます。原子をタップして、正しい数だけ器に入れます。入れた原子をタップすると取り出せます。", "<b>化学反応式</b>：式の前の数をタップして変えます。左と右で、どの原子も同じ数になれば完成です。いちばん小さい整数にします。", "答えると、正しい答えと説明が出ます。読んだら「次へ」で進みます。"],
      note: `中2の理科に出る化学式と化学反応式から出ます。時間は気にせず、じっくり考えてください。`,
      h2: "問題をえらぶ", more: `<div class="pg-modes">${GS_MODES.map(([k, nm, ds, n]) => `<button class="pg-mode wide" data-gs="${k}"><b>${nm}</b><span>${ds}（${n}問）</span><small>${sub(k, n)}</small></button>`).join("")}</div>` });
  }
  function gensoPlayHTML(mode) {
    return `<div class="gm gs ${mode}">
      <div class="gm-top"><button class="gm-x" id="gx" data-quit aria-label="やめる">${X}<span>やめる</span></button><div class="kt-prog" id="mProg"></div><div class="gm-qn num" id="mN"></div></div>
      <div class="gs-q" id="mQ"></div>
      ${mode === "f" ? '<div class="gs-flask" id="mFlask"><div class="gs-in" id="mIn"></div><div class="gs-f" id="mF"></div></div>' : '<div class="gs-flask gs-eqw" id="mFlask"><div class="gs-eq" id="mEq"></div><div class="gs-tal" id="mTal"></div></div>'}
      <div class="gs-ex" id="mEx"></div>
      ${mode === "f" ? '<div class="gs-cards" id="mCards"></div>' : ""}
      <div class="kt-btns"><button class="vb-hb" id="mClr">${mode === "f" ? "全部出す" : "係数を1にもどす"}</button><button class="btn kt-ok" id="mOk">できた</button></div>
      <div class="kt-pen"></div>
    </div>`;
  }
  const ORDER = ["Na", "Mg", "Fe", "Cu", "Ag", "C", "N", "H", "S", "O", "Cl"];
  function gsBuilt() {
    // 入れた原子 → 化学式（問題と同じ元素なら問題の順、ちがう元素はうしろ）
    const cnt = {}; M.in.forEach(a => cnt[a] = (cnt[a] || 0) + 1);
    const ord = M.cur.f.map(x => x[0]).concat(ORDER.filter(a => !M.cur.f.some(x => x[0] === a)));
    return ord.filter(a => cnt[a]).map(a => [a, cnt[a]]);
  }
  // 反応式：左右の原子の数
  function grCount(q, k) {
    const sides = [{}, {}], all = q.L.concat(q.R);
    all.forEach((s, i) => parseF(s).forEach(([a, n]) => { const t = sides[i < q.L.length ? 0 : 1]; t[a] = (t[a] || 0) + n * k[i]; }));
    const els = []; all.forEach(s => parseF(s).forEach(([a]) => { if (!els.includes(a)) els.push(a); }));
    return els.map(a => [a, sides[0][a] || 0, sides[1][a] || 0]);
  }
  function gsPaint() {
    if (M.mode === "r") {
      const q = M.cur, term = (s, i) => `<button class="gs-k${M.k[i] > 1 ? " on" : ""}" data-i="${i}">${M.k[i] > 1 ? M.k[i] : ""}</button><b>${fmlS(s)}</b>`;
      $("#mEq", M.root).innerHTML = q.L.map((s, i) => term(s, i)).join('<i>+</i>') + '<i class="ar">→</i>' + q.R.map((s, i) => term(s, i + q.L.length)).join('<i>+</i>');
      $$(".gs-k", M.root).forEach(b => b.onclick = () => { if (M.lock) return; const i = +b.dataset.i; M.k[i] = M.k[i] >= 6 ? 1 : M.k[i] + 1; SFX.play("key"); gsPaint(); });
      $("#mTal", M.root).innerHTML = grCount(q, M.k).map(([a, l, r]) => `<div class="${l === r ? "eq" : ""}">${ball(a)}<span class="num">${l}</span><em>${l === r ? "=" : "≠"}</em><span class="num">${r}</span></div>`).join("");
      return;
    }
    $("#mIn", M.root).innerHTML = M.in.map((a, k) => `<button class="gs-pick" data-k="${k}">${ball(a)}</button>`).join("") || '<span class="gs-empty">原子を入れる</span>';
    $$(".gs-pick", M.root).forEach(b => b.onclick = () => { if (M.lock) return; M.in.splice(+b.dataset.k, 1); SFX.play("key"); gsPaint(); });
    const f = gsBuilt(); $("#mF", M.root).innerHTML = f.length ? fml(f) : "";
  }
  function gsNext() {
    if (M.i >= gsN()) return gsGoal();
    const q = M.list[M.i]; M.cur = q; M.in = []; M.lock = false;
    $("#mProg", M.root).innerHTML = prog(gsN(), M.i, M.res); $("#mN", M.root).textContent = `${M.i + 1} / ${gsN()}`;
    $("#mOk", M.root).textContent = "できた"; $("#mClr", M.root).disabled = false;
    const qe = $("#mQ", M.root);
    qe.innerHTML = M.mode === "f" ? `<b>${esc(q.n)}</b><span>${q.m ? "分子をつくる物質" : "分子をつくらない物質"}</span>` : `<b class="r">${esc(q.n)}</b><span>係数をタップして、両側の原子の数をそろえる</span>`;
    qe.classList.remove("in"); void qe.offsetWidth; qe.classList.add("in");
    if (M.mode === "f") {
      const need = q.f.map(x => x[0]), extra = shuffle(Object.keys(AT).filter(a => !need.includes(a))).slice(0, Math.max(0, 6 - need.length));
      $("#mCards", M.root).innerHTML = shuffle(need.concat(extra)).map(a => `<button class="gs-card" data-a="${a}">${ball(a, 1)}<span${AT[a][0].length > 5 ? ' class="lg"' : ""}>${AT[a][0]}</span></button>`).join("");
      $$(".gs-card", M.root).forEach(b => b.onclick = () => { if (M.lock) return; if (M.in.length >= 10) { SFX.play("ng"); return; } M.in.push(b.dataset.a); SFX.play("pick"); gsPaint(); });
    } else M.k = q.L.concat(q.R).map(() => 1);
    $("#mEx", M.root).innerHTML = ""; $("#mFlask", M.root).classList.remove("ok", "ng"); $$(".gs-mk", M.root).forEach(x => x.remove());
    gsPaint();
  }
  function gsOk() {
    if (!M || M.over) return;
    if (M.lock) { if (M.done) { M.done = false; M.i++; gsNext(); } return; }
    const q = M.cur; let good, ans;
    if (M.mode === "f") {
      if (!M.in.length) return;
      const f = gsBuilt(); good = f.length === q.f.length && q.f.every(([a, n]) => f.some(([b, m]) => a === b && n === m)); ans = fml(q.f);
    } else {
      // つり合っていて、いちばん小さい整数なら正解
      const bal = grCount(q, M.k).every(([, l, r]) => l === r), g0 = M.k.reduce((a, b) => gcd(a, b));
      good = bal && g0 === 1;
      const t = (s, i) => `${q.k[i] > 1 ? q.k[i] : ""}${fmlS(s)}`;
      ans = q.L.map(t).join(" + ") + " → " + q.R.map((s, i) => t(s, i + q.L.length)).join(" + ");
      if (bal && g0 > 1) ans = `<small>つり合っていますが、係数は全部${g0}でわれます</small><br>` + ans;
    }
    M.lock = true; M.res[M.i] = good;
    $("#mFlask", M.root).classList.add(good ? "ok" : "ng");
    $("#mFlask", M.root).insertAdjacentHTML("beforeend", `<em class="gs-mk">${good ? "正" : "誤"}</em>`);
    $("#mEx", M.root).innerHTML = `<div class="gs-ans">${good ? "" : '<span class="gs-lb">正しい式</span>'}${ans}</div><p>${esc(q.e)}</p>`;
    if (good) { M.combo++; SFX.play("ok"); setTimeout(() => SFX.play("combo", M.combo), 120); }
    else { M.combo = 0; SFX.play("ng"); M.wrong.push(q); }
    // 説明を読めるように、自動では進まない（「次へ」で進む）
    setTimeout(() => { if (!alive(M.root) || M.over) return; M.done = true; $("#mOk", M.root).textContent = M.i + 1 >= gsN() ? "結果を見る" : "次へ"; $("#mClr", M.root).disabled = true; }, 350);
  }
  function gsGoal() {
    M.over = true; cancelAnimationFrame(M.raf);
    const N = gsN(), g = G(), okN = M.res.filter(Boolean).length, b = g.genso.top[M.mode], newBest = b == null || okN > b;
    g.genso.plays++; if (newBest) g.genso.top[M.mode] = okN;
    M.wrong.forEach(q => g.genso.miss[M.mode + ":" + q.n] = (g.genso.miss[M.mode + ":" + q.n] || 0) + 1);
    Store.save(); Store.log("game", { g: "genso", mode: M.mode, ok: okN, n: N });
    const wl = q => M.mode === "f" ? fml(q.f) : q.L.map((s, i) => `${q.k[i] > 1 ? q.k[i] : ""}${fmlS(s)}`).join("+") + "→" + q.R.map((s, i) => `${q.k[i + q.L.length] > 1 ? q.k[i + q.L.length] : ""}${fmlS(s)}`).join("+");
    result(M.root, {
      id: "genso", kick: `元素パズル　${GS_MODES.find(m => m[0] === M.mode)[1]}`, score: scH(okN, N), newBest: newBest && okN > 0, sub: `自己ベスト ${b}問`,
      list: M.wrong.length ? `<div class="gm-res-list kt-wl"><div class="k">まちがえた問題</div>${M.wrong.map(q => `<div><span>${esc(q.n)}</span><b class="gs-rf">${wl(q)}</b></div>`).join("")}</div>` : "",
      back: () => BR.go("genso"), again: () => gsStart(M.root.parentElement, M.mode)
    });
  }
  function gsStart(screen, mode) {
    const src = mode === "f" ? GS : GR, N = GS_MODES.find(m => m[0] === mode)[3];
    const miss = G().genso.miss, pool = shuffle(src.slice()), weak = pool.filter(q => miss[mode + ":" + q.n]).slice(0, 3);
    M = { mode, list: shuffle(weak.concat(pool.filter(q => !weak.includes(q)).slice(0, N - weak.length))), i: 0, res: [], wrong: [], combo: 0, over: false, lock: false };
    screen.innerHTML = gensoPlayHTML(mode); window.scrollTo(0, 0); M.root = screen.firstElementChild;
    $("#gx", M.root).onclick = () => { M.over = true; BR.go("genso"); };
    $("#mOk", M.root).onclick = gsOk;
    $("#mClr", M.root).onclick = () => { if (M.lock) return; if (mode === "f") M.in = []; else M.k = M.k.map(() => 1); SFX.play("key"); gsPaint(); };
    gsNext();
  }

  /* =====================================================================
     地図ピン打ち
     ===================================================================== */
  // 地図：Natural Earth（パブリックドメイン）から tools/build_mapgame.py で作った data/mapgame.json
  // data/chiri.json は地方・地形・海と、説明から当てる問題（道具/chizu/build.py で作る）
  let MAP = null, mapLoading = null;
  const rings = (d, open) => (open ? d.split("M") : d.split("Z")).filter(Boolean).map(s => s.replace("M", "").split("L").map(p => p.split(" ").map(Number)));
  const loadMap = () => MAP ? Promise.resolve(MAP) : (mapLoading = mapLoading || Promise.all([Data.get("mapgame"), Data.get("chiri")]).then(([j, c]) => {
    j.jp.p.forEach(p => p.R = rings(p.d)); j.w.q.forEach(p => p.R = rings(p.d));
    c.f.forEach(f => {
      // 地方は都道府県の集まり、州は国の集まり（ロシアはウラル山脈のあたりで分ける）
      const part = f.ps ? j.jp.p.filter(p => f.ps.includes(p.n)) : f.r ? j.w.q.filter(p => p.r === f.r && p.n !== "ロシア" || f.r === "アジア" && p.n === "日本") : null;
      if (part) { f.R = part.flatMap(p => p.R); f.d = part.map(p => p.d).join("") + (f.d || ""); if (f.r) f.R = rings(f.d); const big = part.slice().sort((a, b) => b.d.length - a.d.length)[0]; f.l = f.l || big.l; }
      else f.R = rings(f.d, f.line);
    });
    j.ja = c.ja; j.f = c.f; j.c = c.c;
    return (MAP = j);
  }).catch(e => { mapLoading = null; throw e; }));
  const CZ_MODES = [
    ["jp", "都道府県", "都道府県の名前から場所をさがす", "日本"], ["jpc", "県庁所在地から", "県庁所在地の名前から、その都道府県をさがす"], ["jr", "地方・地域", "8つの地方と、山陰・北陸・東海などの分け方"], ["jt", "山・川・平野", "山脈、火山、川、平野、半島、島など"],
    ["w", "世界の国", "授業によく出る国をさがす", "世界"], ["wa", "世界の国 ぜんぶ", "日本をのぞく世界中の国。小さな島国も出る"], ["wc", "首都から", "首都の名前から、その国をさがす"], ["wt", "世界の地形", "6つの州、山脈、砂漠、川、半島など"],
    ["se", "海と海流", "三大洋、黒潮などの海流、湾、日本のはしの島など", "海"],
    ["cl", "説明から当てる", "産業・気候・自然の説明を読んで、合う場所をさがす", "まとめ"]];
  const capOf = q => (/^首都(.+?)。/.exec(q.f) || [])[1] || "";
  const factOf = q => { const c = capOf(q), r = q.f.replace(/^首都.+?。/, ""); return (c ? `首都は${c}です。` : "") + r; };
  // 出す問題の集まり。{ q: 場所, m: 地図, ask: 説明の問題文 }
  function czPool(key) {
    const jp = MAP.jp.p, w = MAP.w.q.filter(q => !q.x);
    if (key === "jp" || key === "jpc") return jp.map(q => ({ q, m: "jp" }));
    if (key === "wa") return w.map(q => ({ q, m: "w" }));
    if (key === "w" || key === "wc") return w.filter(q => q.m).map(q => ({ q, m: "w" }));
    if (key === "cl") return MAP.c.map(([n, m, ask]) => ({ q: MAP.f.find(f => f.n === n && f.m === m) || (m === "jp" ? jp : w).find(p => p.n === n), m, ask }));
    return MAP.f.filter(f => f.k === key).map(q => ({ q, m: q.m }));
  }
  const czKm = { jp: 400, ja: 1500, w: 4000 };
  const CZ_N = 10;
  let Z = null;
  const inside = (pt, R) => R.some(r => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; });
  const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return [a[0] + t * dx, a[1] + t * dy]; };
  const hav = (a, b) => { const r = Math.PI / 180, dLa = (b[1] - a[1]) * r, dLo = (b[0] - a[0]) * r, h = Math.sin(dLa / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLo / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
  const wLL = p => [((p[0] + MAP.w.lon0 + 540) % 360) - 180, -p[1]];
  // いちばん近い場所と、そこまでの km
  function czNear(pt, q) {
    if (!q.line && inside(pt, q.R) || q.s && Math.hypot(pt[0] - q.l[0], pt[1] - q.l[1]) <= q.s) return { km: 0, at: pt };
    let best = q.R.length ? { km: 1e9, at: null } : { km: Z.mode !== "w" ? Math.hypot(q.l[0] - pt[0], q.l[1] - pt[1]) : hav(wLL(pt), wLL(q.l)), at: q.l };
    q.R.forEach(r => { for (let i = 0; i < r.length - (q.line ? 1 : 0); i++) { const c = segD(pt, r[i], r[(i + 1) % r.length]); const km = Z.mode !== "w" ? Math.hypot(c[0] - pt[0], c[1] - pt[1]) : hav(wLL(pt), wLL(c)); if (km < best.km) best = { km, at: c }; } });
    if (q.line) best.km = Math.max(0, best.km - q.w); // 川や海流は、線の近くなら正解
    return best;
  }
  const czKey = q => (q.k ? q.m : q.c ? "jp" : "w") + ":" + q.n;
  const czScore = km => km <= 0 ? 100 : Math.round(100 * Math.max(0, 1 - km / czKm[Z.mode]) ** 2);
  function chizuIntro() {
    const g = G();
    return BR.face({ id: "chizu", cls: "cz-intro", ttl: "地図ピン打ち",
      pic: '<b class="fc-cz">ここは、どこ？</b><svg class="fc-pin" viewBox="0 0 60 60"><circle cx="30" cy="30" r="27"/><circle cx="30" cy="30" r="17"/><circle cx="30" cy="30" r="8"/></svg>',
      lead: "名前を見て、地図の正しい場所にピンを立てよう。",
      go: BR.goBtn('data-cz="jp"', "都道府県"), best: g.chizu.best.jp != null ? `自己ベスト <b>${g.chizu.best.jp}点</b>` : "",
      how: ["場所の名前が出るので、地図でその場所をタップします。ピンが立ちます。", "2本の指で広げると大きくなり、指でずらすと動きます。場所が決まったら「決定」を押します。", "ピンが正しい場所の中なら<b>100点</b>です。外れても、近いほど点が高くなります。", "川や海流は、線の近くにピンを立てれば正解です。小さな国や島には、丸い印がついています。", "「説明から当てる」では、名前のかわりに説明が出ます。"],
      note: `${CZ_N}問で1000点満点です。地図：Natural Earth`,
      h2: "", more: CZ_MODES.map(([k, nm, ds, h], i) => `${h ? `${i ? "</div>" : ""}<h2 class="fc-h2">${h}</h2><div class="pg-modes">` : ""}<button class="pg-mode wide" data-cz="${k}"><b>${nm}</b><span>${ds}</span><small>${g.chizu.best[k] != null ? "最高 " + g.chizu.best[k] + "点" : ""}</small></button>`).join("") + "</div>" });
  }
  function chizuPlayHTML() {
    return `<div class="gm cz">
      <div class="gm-top"><button class="gm-x" id="gx" data-quit aria-label="やめる">${X}<span>やめる</span></button><div class="kt-prog" id="zProg"></div><div class="cz-pt"><b class="num" id="zPt">0</b><span>点</span></div></div>
      <div class="cz-q" id="zQ"></div>
      <div class="cz-mapw" id="zW"><svg class="cz-map" id="zMap"></svg>
        <div class="cz-zb"><button id="zIn" aria-label="拡大">＋</button><button id="zOutB" aria-label="縮小">－</button></div>
        <button class="cz-out" id="zOut">全体を見る</button></div>
      <div class="cz-ans" id="zAns"></div>
    </div>`;
  }
  function czDraw() {
    const m = MAP[Z.mode], svg = $("#zMap", Z.root), R = svg.getBoundingClientRect(), A = R.width / R.height || 1, B = m.vb;
    // 枠の形に合わせて「全体」の範囲を広げる（上下や左右は海）
    Z.vb0 = B[2] / B[3] > A ? [B[0], B[1] - (B[2] / A - B[3]) / 2, B[2], B[2] / A] : [B[0] - (B[3] * A - B[2]) / 2, B[1], B[3] * A, B[3]];
    // 世界地図は最初から縦いっぱいに（アジアが真ん中）。日本は全体
    Z.home = Z.mode !== "w" ? Z.vb0.slice() : czClamp([-40 - B[3] * A / 2, B[1], B[3] * A, B[3]]);
    svg.setAttribute("viewBox", Z.home.join(" "));
    const ps = Z.mode === "jp" ? m.p : Z.mode === "w" ? m.q : [], c = Z.list[Z.i], q = c.q;
    // 白地図の川（地形と、説明の問題だけ）。小さい国や島には丸い印
    const rv = q.k === "jt" || q.k === "wt" ? MAP.f.filter(f => f.m === Z.mode && f.t === "川") : [];
    const dots = Z.mode === "w" && !q.k ? m.q.filter(p => p.s).map(p => [p.l, p.s]) : /島|海の通り道/.test(q.t || "") ? MAP.f.filter(f => f.m === Z.mode && f.t === q.t && f.o && f.n !== "北方領土").map(f => [f.l, { ja: 45, w: 2, jp: 12 }[Z.mode]]) : [];
    svg.innerHTML = (Z.mode === "jp" ? `<rect class="cz-inset" x="${m.inset[0]}" y="${m.inset[1]}" width="${m.inset[2]}" height="${m.inset[3]}"/>` : `<path class="cz-land" d="${m.land}"/>`) + (m.jp ? `<path class="cz-p" d="${m.jp}"/>` : "")
      + ps.map(p => `<path class="cz-p" d="${p.d}"/>`).join("") + (rv.length ? `<path class="cz-rv" d="${rv.map(f => f.d).join("")}"/>` : "") + dots.map(([l, r]) => `<circle class="cz-sm" cx="${l[0]}" cy="${l[1]}" r="${r}"/>`).join("") + '<g id="zHit"></g><g id="zPinG"></g><g id="zFx"></g>';
    czGestures(svg);
  }
  // いま見えている範囲（地図の外に出すぎない・拡大は最大12倍、世界は40倍）
  function czClamp(vb) {
    const v0 = Z.vb0, asp = v0[2] / v0[3];
    let w = Math.max(v0[2] / (Z.mode === "w" ? 40 : 12), Math.min(v0[2], vb[2])), h = w / asp;
    const x = Math.max(v0[0], Math.min(v0[0] + v0[2] - w, vb[0])), y = Math.max(v0[1], Math.min(v0[1] + v0[3] - h, vb[1]));
    return [x, y, w, h];
  }
  function czSet(vb) {
    Z.vb = czClamp(vb); cancelAnimationFrame(Z.vraf);
    $("#zMap", Z.root).setAttribute("viewBox", Z.vb.join(" "));
    $("#zW", Z.root).classList.toggle("zoomed", Z.vb[2] < Z.vb0[2] * .98);
    czPinPaint();
  }
  function czView(vb, ms) {
    const svg = $("#zMap", Z.root), from = Z.vb || Z.vb0, t0 = performance.now(), to = czClamp(vb);
    Z.vb = to; cancelAnimationFrame(Z.vraf);
    const f = t => { const k = Math.min(1, (t - t0) / (ms || 1)), e = 1 - (1 - k) ** 3; svg.setAttribute("viewBox", from.map((v, i) => v + (to[i] - v) * e).join(" ")); if (k < 1) Z.vraf = requestAnimationFrame(f); else czPinPaint(); };
    Z.vraf = requestAnimationFrame(f);
    $("#zW", Z.root).classList.toggle("zoomed", to[2] < Z.vb0[2] * .98);
  }
  function czZoom(k, cx, cy) { const v = Z.vb || Z.vb0; if (cx == null) { cx = v[0] + v[2] / 2; cy = v[1] + v[3] / 2; } const w = v[2] / k, h = v[3] / k; czView([cx - (cx - v[0]) / k, cy - (cy - v[1]) / k, w, h], 220); }
  function svgPt(e) { const svg = $("#zMap", Z.root), p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; }
  // ピン（置き直せる）。大きさは画面の上でいつも同じに見えるように
  function czPinPaint() {
    const g = $("#zPinG", Z.root); if (!g) return;
    if (!Z.pin || Z.lock) { g.innerHTML = ""; return; }
    const r = (Z.vb || Z.vb0)[2] / 60, [x, y] = Z.pin;
    g.innerHTML = `<circle class="cz-ring2" cx="${x}" cy="${y}" r="${r * 2.2}"/><circle class="cz-pin" cx="${x}" cy="${y}" r="${r * .7}"/>`;
  }
  function czPlace(pt) {
    if (Z.lock) return;
    Z.pin = pt; SFX.play("key"); czPinPaint();
    const b = $("#zGo", Z.root); if (b) b.disabled = false;
    const t = $("#zTip", Z.root); if (t) t.textContent = "よければ「決定」。ちがえばタップで置き直せます";
  }
  // 1本指：ずらして移動／タップでピン　2本指：拡大・縮小
  function czGestures(svg) {
    const P = new Map(); let start = null, moved = false, pinch = null;
    const pos = e => [e.clientX, e.clientY];
    svg.onpointerdown = e => { svg.setPointerCapture && svg.setPointerCapture(e.pointerId); P.set(e.pointerId, pos(e)); if (P.size === 1) { start = { p: pos(e), vb: (Z.vb || Z.vb0).slice() }; moved = false; } else if (P.size === 2) { const [a, b] = [...P.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), vb: (Z.vb || Z.vb0).slice(), c: svgPt({ clientX: (a[0] + b[0]) / 2, clientY: (a[1] + b[1]) / 2 }) }; moved = true; } };
    svg.onpointermove = e => {
      if (!P.has(e.pointerId)) return; P.set(e.pointerId, pos(e));
      const sc = (Z.vb || Z.vb0)[2] / svg.getBoundingClientRect().width;
      if (P.size >= 2 && pinch) {
        const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), k = d / pinch.d, v = pinch.vb, w = v[2] / k, h = v[3] / k, c = pinch.c;
        czSet([c[0] - (c[0] - v[0]) / k, c[1] - (c[1] - v[1]) / k, w, h]);
      } else if (P.size === 1 && start) {
        const dx = e.clientX - start.p[0], dy = e.clientY - start.p[1];
        if (!moved && Math.hypot(dx, dy) > 8) moved = true;
        if (moved) { const s0 = start.vb[2] / svg.getBoundingClientRect().width; czSet([start.vb[0] - dx * s0, start.vb[1] - dy * s0, start.vb[2], start.vb[3]]); }
      }
      void sc;
    };
    const up = e => {
      const was = P.has(e.pointerId); P.delete(e.pointerId);
      if (P.size < 2) pinch = null;
      if (was && P.size === 0) { if (!moved && start && e.type === "pointerup") czPlace(svgPt(e)); start = null; }
      if (P.size === 1) { const [p] = [...P.values()]; start = { p, vb: (Z.vb || Z.vb0).slice() }; }
    };
    svg.onpointerup = up; svg.onpointercancel = up;
    svg.onwheel = e => { e.preventDefault(); const c = svgPt(e); czZoom(e.deltaY < 0 ? 1.25 : 0.8, c[0], c[1]); };
  }
  function czNext() {
    if (Z.i >= CZ_N) return czGoal();
    $("#zW", Z.root).style.height = "";
    const c = Z.list[Z.i], q = c.q; Z.cur = q; Z.lock = false; Z.pin = null;
    // 日本・日本のまわり・世界の地図は、問題に合わせて入れかわる
    const dk = c.m + (q.k || "") + (/島|海の通り道/.test(q.t || "") ? q.t : "");
    if (Z.drawn !== dk) { Z.drawn = dk; Z.mode = c.m; Z.vb = null; czDraw(); }
    $("#zProg", Z.root).innerHTML = prog(CZ_N, Z.i, Z.res);
    const head = c.ask ? "説明に合う場所は？" : q.k ? `この${esc({ 三大洋: "海", 海の地形: "場所" }[q.t] || q.t)}はどこ？${q.line ? "　線の近くにピンを" : ""}` : Z.cap ? (c.m === "jp" ? "県庁所在地がここの都道府県は？" : `首都がここの国は？（${esc(q.r)}）`) : c.m === "jp" ? "この都道府県はどこ？" : `${esc(q.r)}の国`;
    const qe = $("#zQ", Z.root); qe.innerHTML = `<span>${head}</span><b class="${c.ask ? "cz-tx" : q.n.length > 9 ? "l" : ""}">${esc(c.ask || (Z.cap ? (c.m === "jp" ? q.c : capOf(q)) : q.n))}</b>${!c.ask && q.y ? `<i>${esc(q.y)}</i>` : ""}`; qe.classList.remove("in"); void qe.offsetWidth; qe.classList.add("in");
    $("#zAns", Z.root).innerHTML = '<p class="cz-tip" id="zTip">2本指で広げると拡大、指でずらすと移動。タップでピンを置きます</p><button class="btn cz-next" id="zGo" disabled><span class="sheen"></span>決定</button>';
    $("#zGo", Z.root).onclick = () => { if (Z.pin && !Z.lock) czJudge(Z.pin); };
    $("#zHit", Z.root).innerHTML = $("#zFx", Z.root).innerHTML = "";
    Z.vb = null; czView(Z.home, 1); czPinPaint();
  }
  /* 答えの形の描き方。地図帳と同じように、山はぼかした広がりに山の印、川は青、海流は暖流が赤・寒流が青、決まりの線（赤道など）は細い点線 */
  const czKind = q => q.t === "川" ? "rv" : q.t === "海流" ? (/寒流/.test(q.f) ? "cd" : "wm") : q.t === "海の地形" ? "tr" : q.t === "線" ? "ds" : "";
  const czShape = q => { const k = q.line ? "ln " + czKind(q) : "fl"; return ["h2", "h1", "core"].map(c => `<path class="cz-s ${k} ${c}" d="${q.d}"/>`).join(""); };
  function czJudge(pt) {
    Z.lock = true; czPinPaint();
    const q = Z.cur, nr = czNear(pt, q), sc = czScore(nr.km);
    Z.pt += sc; Z.res[Z.i] = sc >= 80; if (sc < 80) Z.wrong.push(q);
    $("#zHit", Z.root).innerHTML = q.k ? czShape(q) : `<path class="cz-p core ${sc === 100 ? "hit" : "near"}" d="${q.d}"/>`; const el = $("#zHit .core", Z.root);
    const r = (Z.vb || Z.vb0)[2] / 45;
    $("#zFx", Z.root).innerHTML = (nr.km > 0 ? `<line class="cz-line" x1="${pt[0]}" y1="${pt[1]}" x2="${nr.at[0]}" y2="${nr.at[1]}"/>` : "")
      + (sc < 100 ? `<circle class="cz-goal" cx="${q.l[0]}" cy="${q.l[1]}" r="${r * 1.3}"/>` : "")
      + `<circle class="cz-ring" cx="${pt[0]}" cy="${pt[1]}" r="${r * 1.6}"/><circle class="cz-pin" cx="${pt[0]}" cy="${pt[1]}" r="${r * .45}"/>`;
    // 答えが見えるように、ピンと答えが両方入る大きさへ
    const bb = q.R.length ? el.getBBox() : { x: q.l[0], y: q.l[1], width: 0, height: 0 }, x0 = Math.min(bb.x, pt[0]), y0 = Math.min(bb.y, pt[1]), x1 = Math.max(bb.x + bb.width, pt[0]), y1 = Math.max(bb.y + bb.height, pt[1]);
    const asp = Z.vb0[2] / Z.vb0[3]; const mz = q.s ? 14 : 6; let w = Math.max(x1 - x0, Z.vb0[2] / mz) * 1.5, h = Math.max(y1 - y0, Z.vb0[3] / mz) * 1.5;
    if (w / h > asp) h = w / asp; else w = h * asp; w = Math.min(w, Z.vb0[2]); h = Math.min(h, Z.vb0[3]);
    czView([Math.max(Z.vb0[0], Math.min(Z.vb0[0] + Z.vb0[2] - w, (x0 + x1) / 2 - w / 2)), Math.max(Z.vb0[1], Math.min(Z.vb0[1] + Z.vb0[3] - h, (y0 + y1) / 2 - h / 2)), w, h], 500);
    if (!q.line && /山|高原/.test(q.t || "")) { // 山の印
      const u = w / 24, at = [];
      for (let y = bb.y, k = 0; y <= bb.y + bb.height; y += u * .85, k++) for (let x = bb.x + (k % 2 ? u * .6 : 0); x <= bb.x + bb.width; x += u * 1.2) if (inside([x, y], q.R)) at.push([x, y]);
      if (!at.length) at.push(q.l);
      $("#zHit", Z.root).insertAdjacentHTML("beforeend", at.map(([x, y]) => `<path class="cz-mt" stroke-width="${u * .07}" d="M${x - u * .46} ${y + u * .3}L${x - u * .06} ${y - u * .34}L${x + u * .46} ${y + u * .3}M${x - u * .06} ${y - u * .34}L${x + u * .06} ${y + u * .04}"/>`).join(""));
    }
    if (q.ar) { // 海流の向き
      const L = el.getTotalLength(), a = w / 34;
      $("#zHit", Z.root).insertAdjacentHTML("beforeend", [.3, .65, 1].map(t => { const p = el.getPointAtLength(L * t), o = el.getPointAtLength(L * t - L * .02), g = Math.atan2(p.y - o.y, p.x - o.x) * 180 / Math.PI; return `<path class="cz-ar ${czKind(q)}" transform="translate(${p.x} ${p.y}) rotate(${g})" d="M${-a} ${-a * .6}L${a * .3} 0L${-a} ${a * .6}L${-a * .62} 0Z"/>`; }).join(""));
    }
    // 外れたときは、ピンを立てた所の名前も出す
    const at = sc === 100 || Z.mode === "ja" ? null : (Z.mode === "jp" ? MAP.jp.p : MAP.w.q).slice().reverse().find(p => p !== q && (p.s && Math.hypot(pt[0] - p.l[0], pt[1] - p.l[1]) <= p.s || inside(pt, p.R)));
    const kmS = nr.km <= 0 ? "ぴったり" : `${nr.km < 10 ? nr.km.toFixed(1) : Math.round(nr.km)} km はなれていた`;
    const info = q.k ? esc(q.f) : Z.mode === "jp" ? `${esc(q.r)}地方。県庁所在地は${esc(q.c)}です。` : esc(factOf(q));
    $("#zAns", Z.root).innerHTML = `<div class="cz-res ${sc === 100 ? "hit" : sc >= 80 ? "good" : "miss"}"><div class="cz-hd"><b>${esc(q.n)}</b><span>${kmS}</span><strong class="num">+${sc}</strong></div><div class="cz-inf"><span>${info}</span>${at ? `<em>ピンを立てたのは、${esc(at.n)}</em>` : ""}</div></div><button class="btn cz-next" id="zNext"><span class="sheen"></span>${Z.i + 1 >= CZ_N ? "結果を見る" : "つぎへ"}</button>`;
    $("#zNext", Z.root).onclick = () => { SFX.play("tap"); Z.i++; czNext(); };
    // 説明がボタンにかくれないように、答えのあいだは地図を低くする
    const mw = $("#zW", Z.root), over = $("#zAns", Z.root).getBoundingClientRect().bottom + 14 - innerHeight + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sab")) || 0);
    if (over > 0) mw.style.height = Math.max(130, mw.offsetHeight - over) + "px";
    $("#zPt", Z.root).textContent = Z.pt;
    SFX.play(sc === 100 ? "ok" : sc >= 60 ? "coin" : "ng");
    if (sc === 100) setTimeout(() => SFX.play("combo", 3), 140);
  }
  function czGoal() {
    Z.over = true;
    const g = G(), b = g.chizu.best[Z.key], newBest = b == null || Z.pt > b;
    g.chizu.plays++; if (newBest) g.chizu.best[Z.key] = Z.pt;
    Z.wrong.forEach(q => { const key = czKey(q); g.chizu.miss[key] = (g.chizu.miss[key] || 0) + 1; });
    Store.save(); Store.log("game", { g: "chizu", mode: Z.key, pt: Z.pt, n: CZ_N });
    result(Z.root, {
      id: "chizu", kick: `地図ピン打ち　${CZ_MODES.find(m => m[0] === Z.key)[1]}`, score: BR.resNum("1000点中", Z.pt, "点"), newBest, sub: b != null ? `自己ベスト ${b}点` : "", say: `${CZ_N}問中 ${Z.res.filter(Boolean).length}問が、80点以上。`,
      list: Z.wrong.length ? `<div class="gm-res-list"><div class="k">もう一度見ておきたい場所</div>${Z.wrong.map(q => `<div><span>${esc(q.n)}</span><small>${q.k ? esc(q.t) : q.c ? esc(q.c) : capOf(q) ? "首都 " + esc(capOf(q)) : esc(q.r)}</small></div>`).join("")}</div>` : "",
      back: () => BR.go("chizu"), again: () => czStart(Z.root.parentElement, Z.key)
    });
  }
  function czStart(screen, key) {
    const cap = key === "jpc" || key === "wc";
    loadMap().then(() => {
      if (!alive(screen)) return;
      const miss = G().chizu.miss, pool = shuffle(czPool(key));
      const weak = pool.filter(c => miss[czKey(c.q)]).slice(0, 3), ord = ["jp", "ja", "w"];
      // 地図が何度も入れかわらないように、日本→日本のまわり→世界の順に出す
      const list = shuffle(weak.concat(pool.filter(c => !weak.includes(c)).slice(0, CZ_N - weak.length))).sort((a, b) => ord.indexOf(a.m) - ord.indexOf(b.m));
      Z = { mode: list[0].m, cap, key, list, i: 0, pt: 0, res: [], wrong: [], over: false, lock: true };
      screen.innerHTML = chizuPlayHTML(); window.scrollTo(0, 0); Z.root = screen.firstElementChild; Z.root.classList.add("k-" + key);
      $("#gx", Z.root).onclick = () => { Z.over = true; BR.go("chizu"); };
      $("#zOut", Z.root).onclick = e => { e.stopPropagation(); SFX.play("key"); czView(Z.vb0, 300); };
      $("#zIn", Z.root).onclick = e => { e.stopPropagation(); SFX.play("key"); czZoom(1.8); };
      $("#zOutB", Z.root).onclick = e => { e.stopPropagation(); SFX.play("key"); czZoom(1 / 1.8); };
      czNext();
    }).catch(() => BR.toast && BR.toast("地図を読みこめませんでした。電波のあるところでもう一度"));
  }

  function register() {
    if (!window.BR || !BR.SCREENS) return;
    const back = r => { $("#gx", r).onclick = () => BR.go("games", null, { back: true }); };
    BR.SCREENS.bridge = {
      html: () => bridgeIntro(),
      bind(r) {
        back(r); const s = $("#bStart", r); if (s) s.onclick = () => { SFX.play("pick"); bzStart(r, bzCur()); };
        BR.gradeBind(r, "bridge"); Cho.bind(r, "bridge");
        if (!s && window.Kaki) Kaki.load().then(() => { if (alive(r) && document.body.dataset.route === "bridge") BR.go("bridge"); }).catch(() => {});
      }
    };
    BR.SCREENS.p24 = { html: () => p24Intro(), bind(r) { back(r); $$("[data-p4]", r).forEach(b => b.onclick = () => { SFX.play("pick"); p4Start(r, b.dataset.p4); }); } };
    BR.SCREENS.genso = { html: () => gensoIntro(), bind(r) { back(r); $$("[data-gs]", r).forEach(b => b.onclick = () => { SFX.play("pick"); gsStart(r, b.dataset.gs); }); } };
    BR.SCREENS.chizu = { html: () => chizuIntro(), bind(r) { back(r); loadMap().catch(() => {}); $$("[data-cz]", r).forEach(b => b.onclick = () => { SFX.play("pick"); czStart(r, b.dataset.cz); }); } };
  }
  register();
  window.Games2 = {
    BZ, GS, GR, AT, grCount, parseF, solve, IMG, loadMap, bzPool,
    get B() { return B; }, get F() { return F; }, get M() { return M; }, get Z() { return Z; },
    bzOk: () => bzOk(), p4Pick: i => p4Pick(i), p4Op: o => { F.op = o; }, p4Hint: () => p4Hint(), gsAdd: a => { M.in.push(a); gsPaint(); }, gsSetK: k => { M.k = k.slice(); gsPaint(); }, gsOk: () => gsOk(),
    czPool: k => czPool(k), get MAP() { return MAP; }, czJudge: pt => czJudge(pt), czPlace: pt => czPlace(pt), czZoom: (k, x, y) => czZoom(k, x, y), czNear: (pt, q) => czNear(pt, q), czScore: km => czScore(km), czNext: () => { Z.i++; czNext(); }
  };
})();
