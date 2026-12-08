/* BLACK RANK 勉強ゲーム その2（v1.47.0）
   熟語ブリッジ（中では「熟語の橋」）：まわりの4字と熟語になる、真ん中の字を手書きで
   ぴったり24（中では「算木の二十四」）：4つの数と ＋－×÷ で 24 を作る
   元素パズル（中では「薬師の調合」）：原子カードを集めて化学式を作る
   地図ピン打ち（中では「金泥の地図」）：都道府県・世界の国の場所をタップ。近いほど高得点 */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmtT = ms => { const s = Math.max(0, ms) / 1000, m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, "0")}`; };
  const alive = el => el && document.body.contains(el);
  const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width="22" height="22"><path d="M15 5l-7 7 7 7"/></svg>';
  const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" width="22" height="22"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const IMG = { bridge: false, p24: false, genso: false, chizu: false }; // 絵が届いたら true
  const G = () => {
    const s = Store.s; s.games = s.games || {}; const g = s.games;
    g.bridge = g.bridge || { best: 0, plays: 0, miss: {} };
    g.p24 = g.p24 || { best: {}, plays: 0 };
    g.genso = g.genso || { best: 0, plays: 0, miss: {} };
    g.chizu = g.chizu || { best: {}, plays: 0, miss: {} };
    return g;
  };
  const top = (kick, ttl) => `<div class="gm-top"><button class="gm-x" id="gx" aria-label="もどる">${BACK}</button><div><div class="k en sub gm-kick">${kick}</div><div class="gm-ttl">${ttl}</div></div></div>`;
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
    res.innerHTML = `<div class="gm-res-in"><div class="k en gm-kick">${o.kick || "FINISH"}</div>
      <div class="gm-res-score num">${o.score}</div>
      ${o.newBest ? '<div class="gm-newbest">自己ベスト更新</div>' : o.sub ? `<div class="gm-res-sub">${o.sub}</div>` : ""}
      ${o.rows ? `<div class="gm-res-row">${o.rows.map(([b, s]) => `<div><b class="num">${b}</b><span>${s}</span></div>`).join("")}</div>` : ""}
      ${o.list || ""}
      <div class="gm-res-btns"><button class="btn dark" id="rBack">もどる</button><button class="btn" id="rAgain"><span class="sheen"></span>もう一度</button></div></div>`;
    root.appendChild(res);
    $("#rBack", res).onclick = o.back; $("#rAgain", res).onclick = o.again;
    SFX.play(o.newBest ? "fanfare" : "chord");
    BR.bindPress && BR.bindPress(res);
  }
  function tick(S, sel) {
    const f = () => { if (!S || S.over) return; if (!alive(S.root)) { S.over = true; S.pad && S.pad.destroy(); return; } $(sel, S.root).textContent = fmtT(performance.now() - S.t0 + S.pen); S.raf = requestAnimationFrame(f); };
    S.raf = requestAnimationFrame(f);
  }

  /* =====================================================================
     熟語ブリッジ
     ===================================================================== */
  // c:真ん中の字 r:その読み w:[上＋c, 左＋c, c＋右, c＋下]（[熟語, 読み]）
  const BZ = [
    ["水", "すい", "海水かいすい", "香水こうすい", "水泳すいえい", "水道すいどう"],
    ["火", "か", "花火はなび", "消火しょうか", "火山かざん", "火災かさい"],
    ["力", "りょく・りき", "努力どりょく", "能力のうりょく", "力士りきし", "力作りきさく"],
    ["心", "しん", "安心あんしん", "中心ちゅうしん", "心配しんぱい", "心臓しんぞう"],
    ["天", "てん", "晴天せいてん", "雨天うてん", "天気てんき", "天才てんさい"],
    ["地", "ち・じ", "土地とち", "各地かくち", "地震じしん", "地図ちず"],
    ["気", "き", "天気てんき", "元気げんき", "気温きおん", "気候きこう"],
    ["学", "がく", "科学かがく", "入学にゅうがく", "学校がっこう", "学習がくしゅう"],
    ["生", "せい", "先生せんせい", "人生じんせい", "生活せいかつ", "生命せいめい"],
    ["名", "めい", "有名ゆうめい", "氏名しめい", "名所めいしょ", "名物めいぶつ"],
    ["発", "はつ", "出発しゅっぱつ", "開発かいはつ", "発見はっけん", "発表はっぴょう"],
    ["意", "い", "注意ちゅうい", "用意ようい", "意見いけん", "意味いみ"],
    ["会", "かい", "社会しゃかい", "機会きかい", "会話かいわ", "会議かいぎ"],
    ["動", "どう", "運動うんどう", "活動かつどう", "動物どうぶつ", "動作どうさ"],
    ["自", "じ", "各自かくじ", "独自どくじ", "自然しぜん", "自由じゆう"],
    ["手", "しゅ・て", "選手せんしゅ", "拍手はくしゅ", "手紙てがみ", "手段しゅだん"],
    ["物", "ぶつ", "動物どうぶつ", "植物しょくぶつ", "物語ものがたり", "物価ぶっか"],
    ["実", "じつ", "事実じじつ", "現実げんじつ", "実験じっけん", "実行じっこう"],
    ["体", "たい", "全体ぜんたい", "身体しんたい", "体重たいじゅう", "体育たいいく"],
    ["期", "き", "時期じき", "定期ていき", "期待きたい", "期間きかん"],
    ["感", "かん", "予感よかん", "共感きょうかん", "感動かんどう", "感謝かんしゃ"],
    ["情", "じょう", "感情かんじょう", "友情ゆうじょう", "情報じょうほう", "情熱じょうねつ"],
    ["決", "けつ", "解決かいけつ", "対決たいけつ", "決定けってい", "決心けっしん"],
    ["想", "そう", "予想よそう", "感想かんそう", "想像そうぞう", "想定そうてい"],
    ["戦", "せん", "作戦さくせん", "挑戦ちょうせん", "戦争せんそう", "戦力せんりょく"],
    ["星", "せい・ほし", "火星かせい", "流星りゅうせい", "星座せいざ", "星空ほしぞら"],
    ["雪", "せつ・ゆき", "大雪おおゆき", "初雪はつゆき", "雪国ゆきぐに", "雪原せつげん"],
    ["光", "こう", "日光にっこう", "観光かんこう", "光線こうせん", "光景こうけい"],
    ["歴", "れき", "学歴がくれき", "経歴けいれき", "歴史れきし", "歴代れきだい"],
    ["記", "き", "日記にっき", "暗記あんき", "記録きろく", "記念きねん"],
    ["録", "ろく", "記録きろく", "登録とうろく", "録音ろくおん", "録画ろくが"],
    ["談", "だん", "相談そうだん", "会談かいだん", "談話だんわ", "談笑だんしょう"],
    ["演", "えん", "出演しゅつえん", "公演こうえん", "演奏えんそう", "演技えんぎ"],
    ["給", "きゅう", "供給きょうきゅう", "月給げっきゅう", "給食きゅうしょく", "給料きゅうりょう"],
    ["景", "けい", "風景ふうけい", "夜景やけい", "景色けしき", "景気けいき"],
    ["極", "きょく", "南極なんきょく", "積極せっきょく", "極端きょくたん", "極限きょくげん"],
    ["輸", "ゆ", "運輸うんゆ", "密輸みつゆ", "輸入ゆにゅう", "輸出ゆしゅつ"],
    ["温", "おん", "体温たいおん", "気温きおん", "温度おんど", "温泉おんせん"],
    ["鉄", "てつ", "私鉄してつ", "製鉄せいてつ", "鉄道てつどう", "鉄橋てっきょう"],
    ["歩", "ほ", "散歩さんぽ", "徒歩とほ", "歩道ほどう", "歩行ほこう"],
    ["夢", "む・ゆめ", "悪夢あくむ", "初夢はつゆめ", "夢中むちゅう", "夢想むそう"],
    ["熱", "ねつ", "情熱じょうねつ", "加熱かねつ", "熱心ねっしん", "熱帯ねったい"],
    ["冷", "れい", "寒冷かんれい", "保冷ほれい", "冷静れいせい", "冷蔵れいぞう"],
    ["港", "こう", "空港くうこう", "開港かいこう", "港町みなとまち", "港湾こうわん"],
    ["演", "えん", "講演こうえん", "主演しゅえん", "演説えんぜつ", "演劇えんげき"],
    ["象", "しょう・ぞう", "印象いんしょう", "対象たいしょう", "象徴しょうちょう", "象牙ぞうげ"],
    ["絶", "ぜつ", "拒絶きょぜつ", "気絶きぜつ", "絶対ぜったい", "絶望ぜつぼう"],
    ["容", "よう", "内容ないよう", "美容びよう", "容器ようき", "容易ようい"]
  ].map(([c, r, ...w]) => ({ c, r, w: w.map(s => { const m = /^(\p{sc=Han}+)(.+)$/u.exec(s); return [m[1], m[2]]; }) }));
  const BZ_N = 10, BZ_PEN = 5000, BZ_HINT = 5000;
  let B = null;
  const bzPool = () => BZ.filter(z => window.Kaki && Kaki.has(z.c));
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
    const g = G(), ready = window.Kaki && bzPool().length >= BZ_N;
    const demo = { c: "水", w: [["海水"], ["香水"], ["水泳"], ["水道"]] };
    return `<div class="gm bz-intro">${top("KANJI BRIDGE", "熟語ブリッジ")}
      <div class="bz-hero">${bzCross(demo, true)}</div>
      <div class="card gm-rules"><div class="gm-rules-h">遊び方</div>
        <div>まん中があいた十字に、漢字が4つ並んでいます。矢印の向きに読むと、どれもまん中の字と2字の熟語になります。上の例なら「海水・香水・水泳・水道」で、答えは「水」です。</div>
        <div>答えの字を、白い枠に指で書いて「できた」を押します。わからないときは「ヒント」で、まん中の字の読みが出ます（${BZ_HINT / 1000}秒たされます）。まちがえると正しい字が出て、<b class="ng">${BZ_PEN / 1000}秒</b>たされます。</div>
        <div>${BZ_N}問を解き終えるまでのタイムが記録になります。漢検4級までの字で作ってあります。自己ベスト ${g.bridge.best ? `<b class="gold">${fmtT(g.bridge.best)}</b>` : "まだなし"}</div></div>
      ${ready ? '<button class="btn bz-go" id="bStart"><span class="sheen"></span>はじめる</button>' : '<p class="note">書き順データを読みこみ中です。少し待つか、電波のあるところで開き直してください。</p>'}
    </div>`;
  }
  function bridgePlayHTML() {
    return `<div class="gm bz">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="やめる">${X}</button><div class="kt-prog" id="bProg"></div><div class="pg-time" id="bTime">0:00.0</div></div>
      <div class="bz-board" id="bBoard"></div>
      <div class="bz-yomi" id="bYomi"></div>
      <div class="kt-padw"><div class="kk-pad kt-pad bz-pad" id="bPad"></div><div class="kt-flash bz-flash" id="bFlash"></div></div>
      <div class="kt-btns"><button class="vb-hb" id="bHint">ヒント</button><button class="vb-hb" id="bUndo">1画もどす</button><button class="btn kt-ok" id="bOk">できた</button></div>
      <div class="kt-pen"></div>
    </div>`;
  }
  function bzNext() {
    if (B.i >= BZ_N) return bzGoal();
    const z = B.list[B.i]; B.cur = z; B.lock = false; B.hint = false;
    $("#bProg", B.root).innerHTML = prog(BZ_N, B.i, B.res);
    const bd = $("#bBoard", B.root); bd.innerHTML = bzCross(z, false); bd.classList.remove("in"); void bd.offsetWidth; bd.classList.add("in");
    $("#bYomi", B.root).textContent = ""; $("#bHint", B.root).disabled = false;
    if (B.pad) B.pad.destroy();
    B.pad = Kaki.pad($("#bPad", B.root), z.c, { label: "まん中の字" }); B.pad.start();
    B.allow = Math.max(1, Math.floor(Kaki._strokes(z.c).length / 6));
  }
  function bzHint() {
    if (!B || B.lock || B.hint) return;
    B.hint = true; B.pen += BZ_HINT; penFx(B.root, "+5秒"); SFX.play("hint");
    $("#bYomi", B.root).innerHTML = `まん中の字の読み <b>${esc(B.cur.r)}</b>`; $("#bHint", B.root).disabled = true;
  }
  function bzOk() {
    if (!B || B.lock || B.over || !B.pad || !B.pad.ink) return;
    const res = B.pad.grade(); if (!res) return;
    const z = B.cur, good = !res.short && res.miss <= B.allow;
    B.lock = true; B.res[B.i] = good;
    const fl = $("#bFlash", B.root); fl.className = "kt-flash bz-flash " + (good ? "ok" : "ng"); fl.innerHTML = good ? "" : `<span>${esc(z.c)}</span>`;
    const mid = $("#bMid", B.root); mid.innerHTML = esc(z.c); $(".bz-x", B.root).classList.add("open", good ? "won" : "lost");
    $("#bYomi", B.root).innerHTML = z.w.map(w => `<span><b>${esc(w[0])}</b>${esc(w[1])}</span>`).join("");
    if (good) { B.combo++; SFX.play("ok"); setTimeout(() => SFX.play("combo", B.combo), 120); }
    else { B.combo = 0; SFX.play("ng"); B.pen += BZ_PEN; penFx(B.root, "+5秒"); B.wrong.push(z); }
    setTimeout(() => { if (!alive(B.root) || B.over) return; fl.className = "kt-flash bz-flash"; B.i++; bzNext(); }, good ? 1100 : 2200);
  }
  function bzGoal() {
    B.over = true; cancelAnimationFrame(B.raf); if (B.pad) B.pad.destroy();
    const ms = Math.round(performance.now() - B.t0 + B.pen), g = G(), b = g.bridge.best, newBest = !b || ms < b, okN = B.res.filter(Boolean).length;
    g.bridge.plays++; if (newBest) g.bridge.best = ms;
    B.wrong.forEach(z => g.bridge.miss[z.c] = (g.bridge.miss[z.c] || 0) + 1);
    Store.save(); Store.log("game", { g: "bridge", ms, ok: okN, n: BZ_N });
    result(B.root, {
      score: fmtT(ms), newBest, sub: `自己ベスト ${fmtT(b)}`, rows: [[okN, `/ ${BZ_N} 正解`], [(B.pen / 1000) | 0, "秒たした"]],
      list: B.wrong.length ? `<div class="gm-res-list kt-wl"><div class="k">まちがえた字</div>${B.wrong.map(z => `<div><span>${z.w.map(w => esc(w[0])).join("・")}</span><b class="kt-big">${esc(z.c)}</b></div>`).join("")}</div>` : "",
      back: () => BR.go("bridge"), again: () => bzStart(B.root.parentElement)
    });
  }
  function bzStart(screen) {
    const miss = G().bridge.miss, pool = shuffle(bzPool());
    const weak = pool.filter(z => miss[z.c]).slice(0, 3), seen = new Set(weak.map(z => z.c)), rest = pool.filter(z => !seen.has(z.c) && (seen.add(z.c), true));
    B = { list: shuffle(weak.concat(rest.slice(0, BZ_N - weak.length))), i: 0, res: [], wrong: [], pen: 0, combo: 0, over: false, lock: true };
    screen.innerHTML = bridgePlayHTML(); B.root = screen.firstElementChild;
    $("#gx", B.root).onclick = () => { B.over = true; if (B.pad) B.pad.destroy(); BR.go("bridge"); };
    $("#bOk", B.root).onclick = bzOk; $("#bHint", B.root).onclick = bzHint;
    $("#bUndo", B.root).onclick = () => { if (B.pad && !B.lock) { B.pad.undo(); SFX.play("key"); } };
    BR.bindPress && BR.bindPress(B.root);
    bzNext(); B.lock = true;
    countdown(B.root, () => { B.lock = false; B.t0 = performance.now(); tick(B, "#bTime"); });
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
  const P4_N = 5, P4_HINT = 10000;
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
    return `<div class="gm p4-intro">${top("MAKE 24", "ぴったり24")}
      <div class="p4-hero"><div class="p4-hero-n">24</div><div class="p4-hero-s">四つの数で、二十四を作る</div></div>
      <div class="card gm-rules"><div class="gm-rules-h">遊び方</div>
        <div>4枚の数のカードが出ます。カードを1枚えらび、＋－×÷ のどれかをえらび、もう1枚をえらぶと、2枚が計算した答えの1枚になります。</div>
        <div>これをくり返して、最後の1枚を<b>24</b>にできたらクリアです。4枚とも1回ずつ使います。やり直したいときは「もどす」で1つ前にもどれます。</div>
        <div>行きづまったら「ヒント」で最初の一手が出ます（${P4_HINT / 1000}秒たされます）。${P4_N}問を解き終えるまでのタイムが記録になります。</div></div>
      <div class="pg-modes">${P4_MODES.map(([k, nm, ds]) => `<button class="pg-mode wide" data-p4="${k}"><b>${nm}</b><span>${ds}</span><small>${g.p24.best[k] ? "自己ベスト " + fmtT(g.p24.best[k]) : ""}</small></button>`).join("")}</div>
    </div>`;
  }
  function p24PlayHTML() {
    return `<div class="gm p4">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="やめる">${X}</button><div class="kt-prog" id="fProg"></div><div class="pg-time" id="fTime">0:00.0</div></div>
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
    F.hinted = true; F.pen += P4_HINT; penFx(F.root, "+10秒"); SFX.play("hint");
    F.log.push(`<em>ヒント：${frS(first[0])} ${first[1]} ${frS(first[2])} = ${frS(first[3])}</em>`); F.sel = null; F.op = null; p4Paint(); F.log.pop();
  }
  const solveF = cur => { const go = (arr, steps) => { if (arr.length === 1) return arr[0][0] === 24 && arr[0][1] === 1 ? steps : null; for (let i = 0; i < arr.length; i++) for (let j = 0; j < arr.length; j++) { if (i === j) continue; for (const op of Object.keys(OPS)) { const c = OPS[op](arr[i], arr[j]); if (!c || c[0] < 0) continue; const rest = arr.filter((_, k) => k !== i && k !== j); rest.push(c); const r = go(rest, steps.concat([[arr[i], op, arr[j], c]])); if (r) return r; } } return null; }; return go(cur, []); };
  function p4Next() {
    if (F.i >= P4_N) return p4Goal();
    F.q = p4Make(F.mode); F.st = [shuffle(F.q.nums.slice()).map(n => ({ v: [n, 1] }))]; F.log = []; F.sel = null; F.op = null; F.lock = false; F.hinted = false;
    $("#fProg", F.root).innerHTML = prog(P4_N, F.i, F.res);
    const cs = $("#fCards", F.root); cs.classList.remove("win"); p4Paint(); cs.classList.remove("in"); void cs.offsetWidth; cs.classList.add("in");
  }
  function p4Goal() {
    F.over = true; cancelAnimationFrame(F.raf);
    const ms = Math.round(performance.now() - F.t0 + F.pen), g = G(), b = g.p24.best[F.mode], newBest = !b || ms < b;
    g.p24.plays++; if (newBest) g.p24.best[F.mode] = ms;
    Store.save(); Store.log("game", { g: "p24", mode: F.mode, ms, n: P4_N });
    result(F.root, { score: fmtT(ms), newBest, sub: `自己ベスト ${fmtT(b)}`, rows: [[F.res.filter(Boolean).length, `/ ${P4_N} ヒントなし`], [(F.pen / 1000) | 0, "秒たした"]], back: () => BR.go("p24"), again: () => p4Start(F.root.parentElement, F.mode) });
  }
  function p4Start(screen, mode) {
    F = { mode, i: 0, res: [], pen: 0, over: false, lock: true };
    screen.innerHTML = p24PlayHTML(); F.root = screen.firstElementChild;
    $("#gx", F.root).onclick = () => { F.over = true; BR.go("p24"); };
    $$(".p4-op", F.root).forEach(b => b.onclick = () => { if (F.lock || F.sel == null) return; F.op = F.op === b.dataset.op ? null : b.dataset.op; SFX.play("key"); p4Paint(); });
    $("#fUndo", F.root).onclick = p4Undo; $("#fHint", F.root).onclick = p4Hint;
    $("#fReset", F.root).onclick = () => { if (F.lock) return; F.st = [F.st[0]]; F.log = []; F.sel = null; F.op = null; SFX.play("key"); p4Paint(); };
    BR.bindPress && BR.bindPress(F.root);
    p4Next(); F.lock = true;
    countdown(F.root, () => { F.lock = false; F.t0 = performance.now(); tick(F, "#fTime"); });
  }

  /* =====================================================================
     元素パズル
     ===================================================================== */
  const AT = { H: ["水素", "#f4f1ea", "#222"], C: ["炭素", "#3a3a42", "#fff"], N: ["窒素", "#4f7ee8", "#fff"], O: ["酸素", "#e2513f", "#fff"], Na: ["ナトリウム", "#9a6fe0", "#fff"], Mg: ["マグネシウム", "#9fb3a8", "#14201a"], S: ["硫黄", "#f2d24a", "#2a2000"], Cl: ["塩素", "#59c46a", "#062010"], Fe: ["鉄", "#8a6a5c", "#fff"], Cu: ["銅", "#d0844a", "#fff"], Ag: ["銀", "#cfd6e0", "#1b2230"] };
  // n:物質名 f:化学式（左から） m:分子かどうか e:説明
  const GS = [
    { n: "水素", f: [["H", 2]], m: 1, e: "水素原子が2個結びついた分子。燃えると水ができる" },
    { n: "酸素", f: [["O", 2]], m: 1, e: "酸素原子が2個結びついた分子。ものが燃えるのを助ける" },
    { n: "窒素", f: [["N", 2]], m: 1, e: "窒素原子が2個結びついた分子。空気の約8割" },
    { n: "塩素", f: [["Cl", 2]], m: 1, e: "塩素原子が2個結びついた分子。黄緑色で、においが強い" },
    { n: "水", f: [["H", 2], ["O", 1]], m: 1, e: "水素原子2個と酸素原子1個の分子。水の電気分解で水素と酸素に分かれる" },
    { n: "二酸化炭素", f: [["C", 1], ["O", 2]], m: 1, e: "炭素原子1個と酸素原子2個の分子。石灰水を白くにごらせる" },
    { n: "アンモニア", f: [["N", 1], ["H", 3]], m: 1, e: "窒素原子1個と水素原子3個の分子。水にとてもよくとけ、においが強い" },
    { n: "塩化水素", f: [["H", 1], ["Cl", 1]], m: 1, e: "水素原子1個と塩素原子1個の分子。水にとけたものが塩酸" },
    { n: "塩化ナトリウム", f: [["Na", 1], ["Cl", 1]], m: 0, e: "ナトリウムと塩素が1：1で集まった物質（分子をつくらない）。食塩のこと" },
    { n: "酸化銅", f: [["Cu", 1], ["O", 1]], m: 0, e: "銅と酸素が1：1。銅を加熱すると黒い酸化銅になる（分子をつくらない）" },
    { n: "酸化マグネシウム", f: [["Mg", 1], ["O", 1]], m: 0, e: "マグネシウムが燃えてできる白い物質。1：1（分子をつくらない）" },
    { n: "酸化銀", f: [["Ag", 2], ["O", 1]], m: 0, e: "銀2：酸素1。加熱すると銀と酸素に分かれる（分子をつくらない）" },
    { n: "硫化鉄", f: [["Fe", 1], ["S", 1]], m: 0, e: "鉄と硫黄を加熱してできる。1：1（分子をつくらない）" },
    { n: "硫化銅", f: [["Cu", 1], ["S", 1]], m: 0, e: "銅と硫黄が1：1で結びついた黒い物質（分子をつくらない）" },
    { n: "塩化銅", f: [["Cu", 1], ["Cl", 2]], m: 0, e: "銅1：塩素2。水溶液を電気分解すると銅と塩素に分かれる（分子をつくらない）" },
    { n: "炭酸水素ナトリウム", f: [["Na", 1], ["H", 1], ["C", 1], ["O", 3]], m: 0, e: "重曹。加熱すると炭酸ナトリウム・水・二酸化炭素に分かれる" },
    { n: "炭酸ナトリウム", f: [["Na", 2], ["C", 1], ["O", 3]], m: 0, e: "炭酸水素ナトリウムを加熱すると残る白い物質。水によくとける" },
    { n: "水酸化ナトリウム", f: [["Na", 1], ["O", 1], ["H", 1]], m: 0, e: "水の電気分解で、電流を流れやすくするために水にとかす物質" }
  ];
  const GS_N = 10, GS_PEN = 5000;
  let M = null;
  const fml = f => f.map(([a, n]) => `${a}${n > 1 ? `<sub>${n}</sub>` : ""}`).join("");
  const ball = (a, big) => `<i class="gs-b${big ? " big" : ""}${a.length > 1 ? " two" : ""}" style="--bc:${AT[a][1]};--bt:${AT[a][2]}">${a}</i>`;
  function gensoIntro() {
    const g = G();
    return `<div class="gm gs-intro">${top("ELEMENT PUZZLE", "元素パズル")}
      <div class="gs-hero">${ball("H", 1)}${ball("O", 1)}${ball("H", 1)}<div class="gs-hero-s">H<sub>2</sub>O</div></div>
      <div class="card gm-rules"><div class="gm-rules-h">遊び方</div>
        <div>「水」「二酸化炭素」のような物質の名前が出ます。下の原子カードをタップして、その物質をつくる原子を、正しい数だけ入れます。入れすぎたら、入れた原子をタップすると出せます。</div>
        <div>入れた原子から、化学式が自動で組み立てられます。「できた」で合っていれば次へ。まちがえると正しい化学式が出て、<b class="ng">${GS_PEN / 1000}秒</b>たされます。</div>
        <div>中2の理科に出る化学式から${GS_N}問。解き終えるまでのタイムが記録になります。自己ベスト ${g.genso.best ? `<b class="gold">${fmtT(g.genso.best)}</b>` : "まだなし"}</div></div>
      <button class="btn gs-go" id="mStart"><span class="sheen"></span>はじめる</button>
    </div>`;
  }
  function gensoPlayHTML() {
    return `<div class="gm gs">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="やめる">${X}</button><div class="kt-prog" id="mProg"></div><div class="pg-time" id="mTime">0:00.0</div></div>
      <div class="gs-q" id="mQ"></div>
      <div class="gs-flask" id="mFlask"><div class="gs-in" id="mIn"></div><div class="gs-f" id="mF"></div></div>
      <div class="gs-ex" id="mEx"></div>
      <div class="gs-cards" id="mCards"></div>
      <div class="kt-btns"><button class="vb-hb" id="mClr">全部出す</button><button class="btn kt-ok" id="mOk">できた</button></div>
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
  function gsPaint() {
    $("#mIn", M.root).innerHTML = M.in.map((a, k) => `<button class="gs-pick" data-k="${k}">${ball(a)}</button>`).join("") || '<span class="gs-empty">原子を入れる</span>';
    $$(".gs-pick", M.root).forEach(b => b.onclick = () => { if (M.lock) return; M.in.splice(+b.dataset.k, 1); SFX.play("key"); gsPaint(); });
    const f = gsBuilt(); $("#mF", M.root).innerHTML = f.length ? fml(f) : "";
  }
  function gsNext() {
    if (M.i >= GS_N) return gsGoal();
    const q = M.list[M.i]; M.cur = q; M.in = []; M.lock = false;
    $("#mProg", M.root).innerHTML = prog(GS_N, M.i, M.res);
    const qe = $("#mQ", M.root); qe.innerHTML = `<b>${esc(q.n)}</b><span>${q.m ? "分子" : "分子をつくらない物質"}</span>`; qe.classList.remove("in"); void qe.offsetWidth; qe.classList.add("in");
    const need = q.f.map(x => x[0]), extra = shuffle(Object.keys(AT).filter(a => !need.includes(a))).slice(0, Math.max(0, 6 - need.length));
    $("#mCards", M.root).innerHTML = shuffle(need.concat(extra)).map(a => `<button class="gs-card" data-a="${a}">${ball(a, 1)}<span>${AT[a][0]}</span></button>`).join("");
    $$(".gs-card", M.root).forEach(b => b.onclick = () => { if (M.lock) return; if (M.in.length >= 8) { SFX.play("ng"); return; } M.in.push(b.dataset.a); SFX.play("pick"); gsPaint(); });
    $("#mEx", M.root).innerHTML = ""; $("#mFlask", M.root).className = "gs-flask";
    gsPaint();
  }
  function gsOk() {
    if (!M || M.lock || !M.in.length) return;
    const f = gsBuilt(), q = M.cur, good = f.length === q.f.length && q.f.every(([a, n]) => f.some(([b, m]) => a === b && n === m));
    M.lock = true; M.res[M.i] = good;
    $("#mFlask", M.root).className = "gs-flask " + (good ? "ok" : "ng");
    $("#mEx", M.root).innerHTML = `<div class="gs-ans">${fml(q.f)}</div><p>${esc(q.e)}</p>`;
    if (good) { M.combo++; SFX.play("ok"); setTimeout(() => SFX.play("combo", M.combo), 120); }
    else { M.combo = 0; SFX.play("ng"); M.pen += GS_PEN; penFx(M.root, "+5秒"); M.wrong.push(q); }
    setTimeout(() => { if (!alive(M.root) || M.over) return; M.i++; gsNext(); }, good ? 1500 : 2600);
  }
  function gsGoal() {
    M.over = true; cancelAnimationFrame(M.raf);
    const ms = Math.round(performance.now() - M.t0 + M.pen), g = G(), b = g.genso.best, newBest = !b || ms < b, okN = M.res.filter(Boolean).length;
    g.genso.plays++; if (newBest) g.genso.best = ms;
    M.wrong.forEach(q => g.genso.miss[q.n] = (g.genso.miss[q.n] || 0) + 1);
    Store.save(); Store.log("game", { g: "genso", ms, ok: okN, n: GS_N });
    result(M.root, {
      score: fmtT(ms), newBest, sub: `自己ベスト ${fmtT(b)}`, rows: [[okN, `/ ${GS_N} 正解`], [(M.pen / 1000) | 0, "秒たした"]],
      list: M.wrong.length ? `<div class="gm-res-list kt-wl"><div class="k">まちがえた化学式</div>${M.wrong.map(q => `<div><span>${esc(q.n)}</span><b class="gs-rf">${fml(q.f)}</b></div>`).join("")}</div>` : "",
      back: () => BR.go("genso"), again: () => gsStart(M.root.parentElement)
    });
  }
  function gsStart(screen) {
    const miss = G().genso.miss, pool = shuffle(GS.slice()), weak = pool.filter(q => miss[q.n]).slice(0, 3);
    M = { list: shuffle(weak.concat(pool.filter(q => !weak.includes(q)).slice(0, GS_N - weak.length))), i: 0, res: [], wrong: [], pen: 0, combo: 0, over: false, lock: true };
    screen.innerHTML = gensoPlayHTML(); M.root = screen.firstElementChild;
    $("#gx", M.root).onclick = () => { M.over = true; BR.go("genso"); };
    $("#mOk", M.root).onclick = gsOk;
    $("#mClr", M.root).onclick = () => { if (M.lock) return; M.in = []; SFX.play("key"); gsPaint(); };
    BR.bindPress && BR.bindPress(M.root);
    gsNext(); M.lock = true;
    countdown(M.root, () => { M.lock = false; M.t0 = performance.now(); tick(M, "#mTime"); });
  }

  /* =====================================================================
     地図ピン打ち
     ===================================================================== */
  // 地図：Natural Earth（パブリックドメイン）から tools/build_mapgame.py で作った data/mapgame.json
  let MAP = null, mapLoading = null;
  const loadMap = () => MAP ? Promise.resolve(MAP) : (mapLoading = mapLoading || fetch("data/mapgame.json").then(r => r.json()).then(j => {
    const rings = d => d.split("Z").filter(Boolean).map(s => s.slice(1).split("L").map(p => p.split(" ").map(Number)));
    j.jp.p.forEach(p => p.R = rings(p.d)); j.w.q.forEach(p => p.R = rings(p.d));
    return (MAP = j);
  }).catch(e => { mapLoading = null; throw e; }));
  const CZ_MODES = [["jp", "都道府県", "日本地図で、47都道府県の場所"], ["w", "世界の国", "世界地図で、地理で習う国の場所"]];
  const CZ_N = 10;
  let Z = null;
  const inside = (pt, R) => R.some(r => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; });
  const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return [a[0] + t * dx, a[1] + t * dy]; };
  const hav = (a, b) => { const r = Math.PI / 180, dLa = (b[1] - a[1]) * r, dLo = (b[0] - a[0]) * r, h = Math.sin(dLa / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLo / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
  const wLL = p => [((p[0] + MAP.w.lon0 + 540) % 360) - 180, -p[1]];
  // いちばん近い場所と、そこまでの km
  function czNear(pt, q) {
    if (inside(pt, q.R)) return { km: 0, at: pt };
    let best = { km: 1e9, at: null };
    q.R.forEach(r => { for (let i = 0; i < r.length; i++) { const c = segD(pt, r[i], r[(i + 1) % r.length]); const km = Z.mode === "jp" ? Math.hypot(c[0] - pt[0], c[1] - pt[1]) : hav(wLL(pt), wLL(c)); if (km < best.km) best = { km, at: c }; } });
    return best;
  }
  const czScore = km => km <= 0 ? 100 : Math.round(100 * Math.max(0, 1 - km / (Z.mode === "jp" ? 400 : 4000)) ** 2);
  function chizuIntro() {
    const g = G();
    return `<div class="gm cz-intro">${top("MAP PIN", "地図ピン打ち")}
      <div class="cz-hero"><svg viewBox="0 0 120 120" class="cz-hero-pin"><circle cx="60" cy="60" r="46"/><circle cx="60" cy="60" r="28"/><circle cx="60" cy="60" r="8"/></svg></div>
      <div class="card gm-rules"><div class="gm-rules-h">遊び方</div>
        <div>「奈良県」のように場所の名前が出ます。地図のだいたいの場所をタップすると、そのあたりが大きくなります。もう一度タップしたところにピンが立ちます。</div>
        <div>ピンが正しい場所の中なら<b>100点</b>。外れても、近いほど点が高くなります。答えの場所と、県庁所在地や首都も出ます。</div>
        <div>${CZ_N}問で1000点満点です。まずは都道府県から、慣れたら世界の国にも挑戦してください。</div></div>
      <div class="pg-modes">${CZ_MODES.map(([k, nm, ds]) => `<button class="pg-mode wide" data-cz="${k}"><b>${nm}</b><span>${ds}</span><small>${g.chizu.best[k] != null ? "最高 " + g.chizu.best[k] + "点" : ""}</small></button>`).join("")}</div>
      <p class="cz-src">地図：Natural Earth</p>
    </div>`;
  }
  function chizuPlayHTML() {
    return `<div class="gm cz">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="やめる">${X}</button><div class="kt-prog" id="zProg"></div><div class="cz-pt"><b class="num" id="zPt">0</b><span>点</span></div></div>
      <div class="cz-q" id="zQ"></div>
      <div class="cz-mapw" id="zW"><svg class="cz-map" id="zMap"></svg><button class="cz-out" id="zOut">全体を見る</button></div>
      <div class="cz-ans" id="zAns"></div>
    </div>`;
  }
  function czDraw() {
    const m = Z.mode === "jp" ? MAP.jp : MAP.w, svg = $("#zMap", Z.root);
    Z.vb0 = m.vb.slice();
    svg.setAttribute("viewBox", Z.vb0.join(" "));
    svg.innerHTML = (Z.mode === "jp" ? `<rect class="cz-inset" x="${m.inset[0]}" y="${m.inset[1]}" width="${m.inset[2]}" height="${m.inset[3]}"/>` : `<path class="cz-land" d="${m.land}"/>`)
      + (Z.mode === "jp" ? m.p : m.q).map((p, k) => `<path class="cz-p" data-k="${k}" d="${p.d}"/>`).join("") + '<g id="zFx"></g>';
    svg.onclick = czTap;
  }
  function czView(vb, ms) {
    const svg = $("#zMap", Z.root), from = Z.vb || Z.vb0, t0 = performance.now();
    Z.vb = vb; cancelAnimationFrame(Z.vraf);
    const f = t => { const k = Math.min(1, (t - t0) / (ms || 1)), e = 1 - (1 - k) ** 3; svg.setAttribute("viewBox", from.map((v, i) => v + (vb[i] - v) * e).join(" ")); if (k < 1) Z.vraf = requestAnimationFrame(f); };
    Z.vraf = requestAnimationFrame(f);
    $("#zW", Z.root).classList.toggle("zoomed", vb[2] < Z.vb0[2]);
  }
  function svgPt(e) { const svg = $("#zMap", Z.root), p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; }
  function czTap(e) {
    if (Z.lock) return;
    const pt = svgPt(e);
    if (!Z.zoomed) {
      const k = Z.mode === "jp" ? 2.6 : 4, w = Z.vb0[2] / k, h = Z.vb0[3] / k;
      const x = Math.max(Z.vb0[0], Math.min(Z.vb0[0] + Z.vb0[2] - w, pt[0] - w / 2)), y = Math.max(Z.vb0[1], Math.min(Z.vb0[1] + Z.vb0[3] - h, pt[1] - h / 2));
      Z.zoomed = true; SFX.play("whoosh"); czView([x, y, w, h], 320); return;
    }
    czJudge(pt);
  }
  function czNext() {
    if (Z.i >= CZ_N) return czGoal();
    const q = Z.list[Z.i]; Z.cur = q; Z.lock = false; Z.zoomed = false;
    $("#zProg", Z.root).innerHTML = prog(CZ_N, Z.i, Z.res);
    const qe = $("#zQ", Z.root); qe.innerHTML = `<span>${Z.mode === "jp" ? "この都道府県はどこ？" : `${esc(q.r)}の国`}</span><b>${esc(q.n)}</b>`; qe.classList.remove("in"); void qe.offsetWidth; qe.classList.add("in");
    $("#zAns", Z.root).innerHTML = '<p class="cz-tip">だいたいの場所をタップ → もう一度タップでピン</p>';
    $$(".cz-p", Z.root).forEach(p => p.classList.remove("hit", "near"));
    $("#zFx", Z.root).innerHTML = "";
    Z.vb = null; czView(Z.vb0, 1);
  }
  function czJudge(pt) {
    Z.lock = true;
    const q = Z.cur, k = (Z.mode === "jp" ? MAP.jp.p : MAP.w.q).indexOf(q), nr = czNear(pt, q), sc = czScore(nr.km);
    Z.pt += sc; Z.res[Z.i] = sc >= 80; if (sc < 80) Z.wrong.push(q);
    const el = $(`.cz-p[data-k="${k}"]`, Z.root); el.classList.add(sc === 100 ? "hit" : "near"); el.parentNode.insertBefore(el, $("#zFx", Z.root));
    const r = Z.vb[2] / 30;
    $("#zFx", Z.root).innerHTML = (nr.km > 0 ? `<line class="cz-line" x1="${pt[0]}" y1="${pt[1]}" x2="${nr.at[0]}" y2="${nr.at[1]}"/>` : "")
      + (sc < 100 ? `<circle class="cz-goal" cx="${q.l[0]}" cy="${q.l[1]}" r="${r * 1.3}"/>` : "")
      + `<circle class="cz-ring" cx="${pt[0]}" cy="${pt[1]}" r="${r * 1.6}"/><circle class="cz-pin" cx="${pt[0]}" cy="${pt[1]}" r="${r * .45}"/>`;
    // 答えが見えるように、ピンと答えが両方入る大きさへ
    const bb = el.getBBox(), x0 = Math.min(bb.x, pt[0]), y0 = Math.min(bb.y, pt[1]), x1 = Math.max(bb.x + bb.width, pt[0]), y1 = Math.max(bb.y + bb.height, pt[1]);
    const asp = Z.vb0[2] / Z.vb0[3]; let w = Math.max(x1 - x0, Z.vb0[2] / 6) * 1.5, h = Math.max(y1 - y0, Z.vb0[3] / 6) * 1.5;
    if (w / h > asp) h = w / asp; else w = h * asp; w = Math.min(w, Z.vb0[2]); h = Math.min(h, Z.vb0[3]);
    czView([Math.max(Z.vb0[0], Math.min(Z.vb0[0] + Z.vb0[2] - w, (x0 + x1) / 2 - w / 2)), Math.max(Z.vb0[1], Math.min(Z.vb0[1] + Z.vb0[3] - h, (y0 + y1) / 2 - h / 2)), w, h], 500);
    const kmS = nr.km <= 0 ? "ぴったり" : `${nr.km < 10 ? nr.km.toFixed(1) : Math.round(nr.km)} km はなれていた`;
    const info = Z.mode === "jp" ? `${esc(q.r)}地方・県庁所在地は${esc(q.c)}` : esc(q.f);
    $("#zAns", Z.root).innerHTML = `<div class="cz-res ${sc === 100 ? "hit" : sc >= 80 ? "good" : "miss"}"><div class="cz-sc"><b class="num">+${sc}</b><span>${kmS}</span></div><div class="cz-inf"><b>${esc(q.n)}</b><span>${info}</span></div></div><button class="btn cz-next" id="zNext"><span class="sheen"></span>${Z.i + 1 >= CZ_N ? "結果を見る" : "つぎへ"}</button>`;
    $("#zNext", Z.root).onclick = () => { SFX.play("tap"); Z.i++; czNext(); };
    BR.bindPress && BR.bindPress($("#zAns", Z.root));
    $("#zPt", Z.root).textContent = Z.pt;
    SFX.play(sc === 100 ? "ok" : sc >= 60 ? "coin" : "ng");
    if (sc === 100) setTimeout(() => SFX.play("combo", 3), 140);
  }
  function czGoal() {
    Z.over = true;
    const g = G(), b = g.chizu.best[Z.mode], newBest = b == null || Z.pt > b;
    g.chizu.plays++; if (newBest) g.chizu.best[Z.mode] = Z.pt;
    Z.wrong.forEach(q => { const key = Z.mode + ":" + q.n; g.chizu.miss[key] = (g.chizu.miss[key] || 0) + 1; });
    Store.save(); Store.log("game", { g: "chizu", mode: Z.mode, pt: Z.pt, n: CZ_N });
    result(Z.root, {
      score: `${Z.pt}<small>/1000</small>`, newBest, sub: b != null ? `最高 ${b}点` : "", rows: [[Z.res.filter(Boolean).length, `/ ${CZ_N} 80点以上`]],
      list: Z.wrong.length ? `<div class="gm-res-list"><div class="k">もう一度見ておきたい場所</div>${Z.wrong.map(q => `<div><span>${esc(q.n)}</span><small>${Z.mode === "jp" ? esc(q.c) : esc(q.r)}</small></div>`).join("")}</div>` : "",
      back: () => BR.go("chizu"), again: () => czStart(Z.root.parentElement, Z.mode)
    });
  }
  function czStart(screen, mode) {
    loadMap().then(() => {
      if (!alive(screen)) return;
      const all = mode === "jp" ? MAP.jp.p : MAP.w.q, miss = G().chizu.miss, pool = shuffle(all.slice());
      const weak = pool.filter(q => miss[mode + ":" + q.n]).slice(0, 3);
      Z = { mode, list: shuffle(weak.concat(pool.filter(q => !weak.includes(q)).slice(0, CZ_N - weak.length))), i: 0, pt: 0, res: [], wrong: [], over: false, lock: true };
      screen.innerHTML = chizuPlayHTML(); Z.root = screen.firstElementChild; Z.root.classList.add(mode);
      $("#gx", Z.root).onclick = () => { Z.over = true; BR.go("chizu"); };
      $("#zOut", Z.root).onclick = e => { e.stopPropagation(); if (Z.lock) return; Z.zoomed = false; SFX.play("key"); czView(Z.vb0, 300); };
      czDraw(); czNext();
    }).catch(() => BR.toast && BR.toast("地図を読みこめませんでした。電波のあるところでもう一度"));
  }

  /* ---------- ハブ（games.js の一覧に足す） ---------- */
  const I_BZ = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>';
  const I_24 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h5M7.5 4.5v5M14 7h5M5 17h5M14 15l5 4M19 15l-5 4"/></svg>';
  const I_GS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="16" r="3"/><circle cx="17" cy="16" r="3"/><circle cx="12" cy="7" r="3.5"/><path d="M9 14l1.5-4.5M15 14l-1.5-4.5"/></svg>';
  const I_CZ = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/></svg>';
  function hub() {
    const g = G(), cb = g.chizu.best;
    const best = v => `<div class="gm-best"><span>最高</span><b class="num">${v}</b></div>`;
    return `<button class="gm-item" id="gBridge"><div class="gm-ico bz">${I_BZ}</div><div class="grow"><div class="nm">熟語ブリッジ</div><div class="ds">まわりの4つの字と熟語になる、まん中の1字を手書きで答えるゲーム。漢検4級までの字</div></div>${best(g.bridge.best ? fmtT(g.bridge.best) : "-")}</button>
      <button class="gm-item" id="gP24"><div class="gm-ico p4">${I_24}</div><div class="grow"><div class="nm">ぴったり24</div><div class="ds">4つの数と ＋－×÷ を使って24を作る計算パズル。ヒントボタンつき</div></div>${best(g.p24.best.easy ? fmtT(g.p24.best.easy) : "-")}</button>
      <button class="gm-item" id="gGenso"><div class="gm-ico gs">${I_GS}</div><div class="grow"><div class="nm">元素パズル</div><div class="ds">原子のカードを組み合わせて、水やアンモニアなどの化学式を作るゲーム。中2の理科</div></div>${best(g.genso.best ? fmtT(g.genso.best) : "-")}</button>
      <button class="gm-item" id="gChizu"><div class="gm-ico cz">${I_CZ}</div><div class="grow"><div class="nm">地図ピン打ち</div><div class="ds">都道府県や世界の国の場所を地図でタップするゲーム。近いほど高得点で、県庁所在地や首都も覚えられる</div></div>${best(cb.jp != null ? cb.jp : "-")}</button>`;
  }
  function bindHub(r) {
    [["#gBridge", "bridge"], ["#gP24", "p24"], ["#gGenso", "genso"], ["#gChizu", "chizu"]].forEach(([s, rt]) => { const b = $(s, r); if (b) b.onclick = () => { SFX.play("pick"); BR.go(rt); }; });
  }

  function register() {
    if (!window.BR || !BR.SCREENS) return;
    const back = r => { $("#gx", r).onclick = () => BR.go("games", null, { back: true }); };
    BR.SCREENS.bridge = {
      html: () => bridgeIntro(),
      bind(r) {
        back(r); const s = $("#bStart", r); if (s) s.onclick = () => { SFX.play("pick"); bzStart(r); };
        if (!s && window.Kaki) Kaki.load().then(() => { if (alive(r) && document.body.dataset.route === "bridge") BR.go("bridge"); }).catch(() => {});
      }
    };
    BR.SCREENS.p24 = { html: () => p24Intro(), bind(r) { back(r); $$("[data-p4]", r).forEach(b => b.onclick = () => { SFX.play("pick"); p4Start(r, b.dataset.p4); }); } };
    BR.SCREENS.genso = { html: () => gensoIntro(), bind(r) { back(r); $("#mStart", r).onclick = () => { SFX.play("pick"); gsStart(r); }; } };
    BR.SCREENS.chizu = { html: () => chizuIntro(), bind(r) { back(r); loadMap().catch(() => {}); $$("[data-cz]", r).forEach(b => b.onclick = () => { SFX.play("pick"); czStart(r, b.dataset.cz); }); } };
  }
  register();
  window.Games2 = {
    hub, bindHub, BZ, GS, AT, solve, IMG, loadMap, bzPool,
    get B() { return B; }, get F() { return F; }, get M() { return M; }, get Z() { return Z; },
    bzOk: () => bzOk(), p4Pick: i => p4Pick(i), p4Op: o => { F.op = o; }, p4Hint: () => p4Hint(), gsAdd: a => { M.in.push(a); gsPaint(); }, gsOk: () => gsOk(),
    czJudge: pt => czJudge(pt), czNear: (pt, q) => czNear(pt, q), czScore: km => czScore(km), czNext: () => { Z.i++; czNext(); }
  };
})();
