/* BLACK RANK 勉強ゲーム その3
   数式ファイターズ（中では「数式の行軍」）：自分の軍勢の数を x として大路を進み、左右の門の式から得な方を一瞬で選ぶ。
   最後に鬼の軍勢とぶつかり、多ければ勝ち。全部を計算させず「決まりを知っていれば比べて分かる」門を出す。
   巻：一 正負の数／二 累乗／三 分数とわり算／四 文字式の値／五 まぜる（ボス） */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const alive = el => el && document.body.contains(el);
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width="22" height="22"><path d="M15 5l-7 7 7 7"/></svg>';
  const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" width="22" height="22"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const CN = c => c === 0 ? "はじめの巻" : KN[c] + "の巻";
  const KN = ["〇", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
  const G = () => { const s = Store.s; s.games = s.games || {}; const g = s.games; g.sushiki = g.sushiki || { stars: {}, plays: 0, miss: {} }; return g.sushiki; };
  const neg = n => n < 0 ? `(−${-n})` : `${n}`;
  const num = n => n < 0 ? `−${-n}` : `${n}`;

  /* ---------- 門（式）---------- */
  // t: 種類（ふり返りの説明に使う） s: 門に書く式 f: x→結果 ok: 使えるか（大きすぎ・割り切れない等を出さない）
  const OP = {
    add: a => ({ t: "add", s: `＋${a}`, f: x => x + a }),
    sub: a => ({ t: "sub", s: `−${a}`, f: x => x - a }),
    addN: a => ({ t: "addN", s: `＋(−${a})`, f: x => x - a }),
    subN: a => ({ t: "subN", s: `−(−${a})`, f: x => x + a }),
    mul: a => ({ t: "mul", s: `×${a}`, f: x => x * a }),
    mulN: a => ({ t: "mulN", s: `×(−${a})`, f: x => -x * a }),
    flip: () => ({ t: "flip", s: "×(−1)", f: x => -x }),
    sq: () => ({ t: "sq", s: "x²", f: x => x * x, ok: x => Math.abs(x) <= 12 }),
    nsq: () => ({ t: "nsq", s: "−x²", f: x => -x * x, ok: x => Math.abs(x) <= 12 }),
    psq: () => ({ t: "psq", s: "(−x)²", f: x => x * x, ok: x => Math.abs(x) <= 12 }),
    cube: () => ({ t: "cube", s: "x³", f: x => x * x * x, ok: x => Math.abs(x) <= 5 }),
    div: a => ({ t: "div", s: `÷${a}`, f: x => x / a, ok: x => x % a === 0 }),
    divN: a => ({ t: "divN", s: `÷(−${a})`, f: x => -x / a, ok: x => x % a === 0 }),
    half: () => ({ t: "half", s: "×½", f: x => x / 2, ok: x => x % 2 === 0 }),
    frac: (p, q) => ({ t: "frac", s: `×${p}/${q}`, f: x => x * p / q, ok: x => x % q === 0 }),
    zero: () => ({ t: "zero", s: "×0", f: () => 0 }),
    ex: (s, f, t) => ({ t: t || "ex", s, f })
  };
  // 文字式の門（四の巻）
  const EXPR = [
    () => { const a = rnd(2, 4), b = rnd(1, 9); return OP.ex(`${a}x−${b}`, x => a * x - b, "lin"); },
    () => { const a = rnd(2, 4), b = rnd(1, 9); return OP.ex(`${a}x＋${b}`, x => a * x + b, "lin"); },
    () => { const a = rnd(2, 3), b = rnd(1, 6); return OP.ex(`${a}(x＋${b})`, x => a * (x + b), "dist"); },
    () => { const a = rnd(2, 3), b = rnd(1, 6); return OP.ex(`${a}(x−${b})`, x => a * (x - b), "dist"); },
    () => { const b = rnd(10, 40); return OP.ex(`−x＋${b}`, x => -x + b, "negx"); },
    () => OP.ex("x＋x", x => 2 * x, "like"),
    () => { const a = rnd(3, 5); return OP.ex(`${a}x−x`, x => (a - 1) * x, "like"); },
    () => { const b = rnd(5, 20); return OP.ex(`x/2＋${b}`, x => x / 2 + b, "half2"); }
  ];
  EXPR.forEach(g => { const o = g(); if (o.t === "half2") o.ok = x => x % 2 === 0; });
  const exprGate = () => { const o = pick(EXPR)(); if (o.t === "half2") o.ok = x => x % 2 === 0; return o; };
  // 難しさ tier：1＝陣1〜2（差がはっきり）／2＝陣3〜4（まぎらわしい種類も）／3＝陣5と大将（わな門も）
  const T = (tier, lists) => pick(lists.slice(0, tier).flat())();
  const POOL = {
    0: (t = 3) => T(t, [[() => OP.add(rnd(2, 15)), () => OP.sub(rnd(2, 9)), () => OP.mul(2)], [() => OP.mul(3), () => OP.div(2), () => OP.sub(rnd(5, 15))], [() => OP.div(3), () => OP.mul(4), () => OP.ex("×1", x => x, "one"), () => OP.add(rnd(20, 40))]]),
    1: (t = 3) => T(t, [[() => OP.add(rnd(3, 20)), () => OP.sub(rnd(3, 20)), () => OP.mul(2), () => OP.addN(rnd(3, 20))], [() => OP.subN(rnd(3, 20)), () => OP.flip(), () => OP.mulN(2)], [() => OP.zero(), () => OP.mulN(3), () => OP.subN(rnd(1, 4))]]),
    2: (t = 3) => T(t, [[() => OP.sq(), () => OP.add(rnd(5, 30)), () => OP.mul(rnd(2, 3))], [() => OP.nsq(), () => OP.psq(), () => OP.flip()], [() => OP.cube(), () => OP.mulN(rnd(2, 3))]]),
    3: (t = 3) => T(t, [[() => OP.div(rnd(2, 4)), () => OP.half(), () => OP.mul(2), () => OP.add(rnd(5, 20)), () => OP.sub(rnd(5, 20))], [() => OP.divN(rnd(2, 3)), () => OP.frac(3, 2), () => OP.frac(2, 3)], [() => OP.zero()]]),
    4: (t = 3) => T(t, [[() => pick(EXPR.slice(0, 2))(), () => OP.add(rnd(5, 20)), () => OP.mul(2)], [() => pick(EXPR.slice(2, 6))(), () => pick(EXPR.slice(2, 6))()], [() => exprGate(), () => pick(EXPR.slice(4))()]]),
    5: (t = 3) => T(t, [[() => PROP(rnd(2, 4)), () => OP.add(rnd(5, 20)), () => PROP(rnd(2, 3)), () => OP.sub(rnd(3, 12))], [() => INV(invA()), () => PROPN(rnd(1, 3)), () => INV(invA())], [() => INVN(invA()), () => PROPH(), () => PROPN(rnd(2, 4))]]),
    6: (t = 3) => T(t, [[() => CALC[0](), () => CALC[1](), () => CALC[2](), () => OP.mul(2)], [() => CALC[3](), () => CALC[4](), () => CALC[5]()], [() => CALC[6](), () => CALC[7](), () => CALC[8]()]]),
    7: (t = 3) => POOL[rnd(1, 6)](t)
  };
  // 比例・反比例（五の巻）
  const PROP = a => OP.ex(`y＝${a}x`, x => a * x, "prop");
  const PROPN = a => OP.ex(a === 1 ? "y＝−x" : `y＝−${a}x`, x => -a * x, "propn");
  const PROPH = () => OP.ex("y＝x/2", x => x / 2, "proph");
  // 反比例の門は、今の兵の数でわり切れる数にする（大きな数なのに、くぐると小さくなる）
  let CX = 1;
  const invA = () => Math.abs(CX || 1) * pick([2, 3, 4, 5, 6]);
  const INV = a => ({ t: "inv", s: `y＝${a}/x`, f: x => a / x, ok: x => x !== 0 && a % x === 0 });
  const INVN = a => ({ t: "invn", s: `y＝−${a}/x`, f: x => -a / x, ok: x => x !== 0 && a % x === 0 });
  // 式の計算（六の巻・中2）：整理してから入れると速い
  const CALC = [
    () => { const a = rnd(3, 5), b = rnd(1, 9); return OP.ex(`${a}x−${a - 1}x＋${b}`, x => x + b, "like2"); },
    () => { const b = rnd(2, 9); return OP.ex(`2x−(x−${b})`, x => x + b, "paren"); },
    () => { const b = rnd(2, 6); return OP.ex(`3(x＋${b})−x`, x => 2 * x + 3 * b, "dist2"); },
    () => { const b = rnd(3, 9); return OP.ex(`x−2(x−${b})`, x => -x + 2 * b, "dist2"); },
    () => { const b = rnd(2, 9); return OP.ex(`−(x−${b})`, x => -x + b, "paren"); },
    () => { const a = rnd(2, 3), b = rnd(1, 5); return OP.ex(`(${a * 2}x＋${b * 2})÷2`, x => a * x + b, "divx"); },
    () => { const b = rnd(1, 4), c = rnd(1, 4); return OP.ex(`3(x−${b})−2(x−${c})`, x => x - 3 * b + 2 * c, "dist2"); },
    () => { const b = rnd(2, 6); return OP.ex(`4x−3(x＋${b})`, x => x - 3 * b, "dist2"); },
    () => { const b = rnd(2, 8); return OP.ex(`x＋x＋x−${b}`, x => 3 * x - b, "like2"); }
  ];
  // 決まり（巻のはじめに見せる・まちがえたときの説明）
  const WHY = {
    add: "たし算はそのまま増える。", sub: "ひき算はそのまま減る。",
    addN: "＋(−a) は −a と同じ。負の数をたすと減る。", subN: "−(−a) は ＋a と同じ。負の数をひくと増える。",
    mul: "正の数をかけると、正なら増え、負ならもっと小さくなる。", mulN: "負の数をかけると、正と負が入れかわる。",
    flip: "×(−1) は符号だけが入れかわる。負の軍勢を正にもどせる。",
    sq: "x² は x×x。負×負は正なので、x が負でも正になる。", psq: "(−x)² も x² と同じ。負×負は正。",
    nsq: "−x² は x² に − をつけたもの。x が何でも 0 以下になる。", cube: "x³ は x×x×x。負の数を3回かけると負のまま。",
    div: "正の数でわると、0 に近づく。", divN: "負の数でわると、0 に近づいて正と負が入れかわる。",
    half: "×½ は ÷2 と同じ。", frac: "×3/2 は 1.5倍で増え、×2/3 は 3分の2 で減る（x が正のとき）。",
    zero: "0 をかけると、何でも 0 になる。", prop: "y＝ax（比例）は、x が a 倍になる。", propn: "y＝−ax は、x が正なら負になる。比例の数が負だと向きが逆。", proph: "y＝x/2 は x の半分。", inv: "y＝a/x（反比例）は、x が大きいほど小さくなる。x が大きいときは比例の門のほうが得。", invn: "y＝−a/x は、x が正ならいつも負。", like2: "同じ x の項をまとめてから入れる。3x−2x＝x。", paren: "−( ) をはずすと、かっこの中の符号が全部かわる。", dist2: "分配してから整理する。3(x＋2)−x＝2x＋6。", divx: "(6x＋8)÷2 は、どちらの項も2でわって 3x＋4。", one: "×1 は何も変わらない。", lin: "式に x の値を入れて計算する。かけ算が先。",
    dist: "a(x＋b) は ax＋ab。かっこの中を先に計算してもよい。", negx: "−x＋b は、x が大きいほど小さくなる。",
    like: "x＋x＝2x、3x−x＝2x のように、x の項はまとめられる。", half2: "x/2 は x の半分。", ex: ""
  };
  const RULE = {
    0: { nm: "数だけで", rule: "兵の数が門の式で変わる。兵10人で ×2 の門なら20人、−3 の門なら7人。大きくなる方を選ぶ。" },
    1: { nm: "正負の数", rule: "マイナスの数をひくと増える。×(−1) をくぐると、プラスとマイナスが入れかわる。" },
    2: { nm: "累乗", rule: "マイナス×マイナスはプラス。x² はいつも0以上、−x² はいつも0以下。" },
    3: { nm: "分数とわり算", rule: "÷2 と ×½ は同じ。×0 をくぐると0になってしまう。マイナスでわると符号が入れかわる。" },
    4: { nm: "文字式の値", rule: "門の式の x に今の兵の数を入れて計算する。かけ算が先。" },
    5: { nm: "比例と反比例", rule: "y＝ax（比例）は x が大きいほど大きい。y＝a/x（反比例）は x が大きいほど小さい。" },
    6: { nm: "式の計算（中2）", rule: "長い式は、まとめてから x を入れると速い。−( ) は中の符号が全部かわる。" },
    7: { nm: "まぜる", rule: "これまでの決まりを全部使う総まとめ。迷ったら、差が大きくなりそうな方を見る。" }
  };
  const STAGES = 6; // 各巻のステージ数（6番目が巻の大将戦）

  /* ---------- ステージを作る ---------- */
  // 2つの門の結果に、はっきり差があり、数が大きくなりすぎない組だけを出す
  function makeStage(ch, st) {
    const boss = st === STAGES, tier = boss || st >= 5 ? 3 : st >= 3 ? 2 : 1;
    const nG = boss ? 7 : 5;
    const minGap = [0, 6, 3, 1][tier];
    for (let tries = 0; tries < 400; tries++) {
      let x = ch === 2 || ch === 7 ? (Math.random() < .35 ? -rnd(3, 6) : rnd(4, 9)) : rnd(6, 14); if (ch === 1 && Math.random() < .25) x = -rnd(4, 9);
      const start = x, gates = []; let fail = false;
      for (let i = 0; i < nG && !fail; i++) {
        let ok = false;
        for (let k = 0; k < 60; k++) {
          CX = x; const a = POOL[ch](tier), b = POOL[ch](tier);
          if (a.s === b.s) continue;
          if ((a.ok && !a.ok(x)) || (b.ok && !b.ok(x))) continue;
          const ra = a.f(x), rb = b.f(x);
          if (!Number.isInteger(ra) || !Number.isInteger(rb) || Math.abs(ra) > 150 || Math.abs(rb) > 150) continue;
          const gap = Math.abs(ra - rb); if (gap < minGap) continue;
          if (i === 0 && Math.max(ra, rb) <= 0) continue;
          const L = Math.random() < .5;
          gates.push({ L: L ? a : b, R: L ? b : a, x }); x = Math.max(ra, rb); ok = true; break;
        }
        if (!ok) fail = true;
      }
      if (fail || x < 8) continue;
      // 大将は、ほぼ全部よい門を選ばないと勝てない数
      const enemy = Math.max(3, Math.round(x * (boss ? .9 : .5 + st * .05)));
      return { ch, st, start, gates, best: x, enemy, speed: (boss ? 1.12 : .9 + st * .03) * (ch === 7 ? 1.05 : 1) };
    }
    return makeStage(ch, st);
  }

  /* ---------- 画面：巻とステージをえらぶ ---------- */
  const key = (c, s) => `${c}-${s}`;
  const starsOf = (c, s) => G().stars[key(c, s)] || 0;
  const open = (c, s) => (s === 1 && c <= 1) || (s > 1 ? starsOf(c, s - 1) > 0 : starsOf(c - 1, STAGES) > 0);
  const starHTML = n => `<span class="sk-st">${[1, 2, 3].map(i => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span>`;
  function intro() {
    let tot = 0; Object.values(G().stars).forEach(v => tot += v);
    return `<div class="gm sk-intro">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="もどる">${BACK}</button><div><div class="k en sub gm-kick">FORMULA MARCH</div><div class="gm-ttl">数式ファイターズ</div></div><div class="gm-qn num">★ ${tot}</div></div>
      <div class="card gm-rules sk-rules"><div class="gm-rules-h">遊び方</div>
        <div class="sk-demo"><div class="sk-dm-me"><img src="img/games/sk_hei.webp" alt=""><b class="num">兵 10</b></div>
          <div class="sk-dm-gs"><div class="sk-dm-g on"><span class="sk-dm-p">×2</span><em>→ 兵 20</em></div><div class="sk-dm-g"><span class="sk-dm-p">−3</span><em>→ 兵 7</em></div></div></div>
        <ol class="sk-steps"><li>兵が大路を進むと、左右に門が出てくる。</li><li>指を左右にすべらせて、<b>兵が多くなる方</b>の門をくぐる。</li><li>最後に鬼とぶつかる。兵が多ければ勝ち。</li></ol>
        <div class="sk-note">3回続けてよい門を選ぶと「勢い」で兵が増える。全部よい方の門なら星3つ。四の巻からは、兵の数を x と書いた式が出る。</div></div>
      <div class="sk-chs">${[0, 1, 2, 3, 4, 5, 6, 7].map(c => `<div class="sk-ch${open(c, 1) ? "" : " lock"}"><div class="sk-ch-h"><b>${CN(c)}</b><span>${RULE[c].nm}</span></div>
        <div class="sk-ch-r">${esc(RULE[c].rule)}</div>
        <div class="sk-sts">${Array.from({ length: STAGES }, (_, i) => i + 1).map(s => `<button class="sk-sb${s === STAGES ? " boss" : ""}" data-c="${c}" data-s="${s}" ${open(c, s) ? "" : "disabled"}><b class="num">${s === STAGES ? "将" : s}</b>${starHTML(starsOf(c, s))}</button>`).join("")}</div></div>`).join("")}</div>
    </div>`;
  }

  /* ---------- 遊ぶ ---------- */
  // v1.50: カメラを軍のすぐ後ろへ。軍は道のまん中を走り、指ですべらせて左右へ寄せる。式は門の額に大きく
  let M = null;
  function playHTML() {
    return `<div class="gm sk">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="やめる">${X}</button><div class="sk-hd"><div class="k en sub gm-kick">${CN(M.S.ch)} ・ ${M.S.st === STAGES ? "大将戦" : "第" + KN[M.S.st] + "陣"}</div><div class="sk-en">${M.S.st === STAGES ? "鬼の大将" : "鬼の軍勢"} <b class="num">${M.S.enemy}</b></div></div><div class="sk-pr num" id="kPr"></div></div>
      <div class="sk-cw" id="kCw"><canvas id="kCv"></canvas><div class="sk-ft" id="kFt"><span>指を左右にすべらせて、兵が多くなる門へ</span></div></div>
    </div>`;
  }
  // 遠近：z=0 が自分、z=ZF が地平線。HY＝地平線の高さ、BY＝自分の足もと
  // v1.51: 高いところから見下ろす。道はほぼまっすぐ奥へ（左右の寄りを弱く）。HY＝地平線、BY＝自分の足もと、LW＝門の左右の間かく
  const ZF = 2600, ZG = 2000, D = 800, HY = .24, BY = .80, LW = .21, KC = 1, RW = .36;
  // 大きさは遠くでも小さくなりすぎず、近くで急に大きくならないように（酔わないように）
  const SZ = sc => sc <= 1 ? .45 + .55 * sc : 1;
  function proj(W, H, z, lane) {
    const hy = H * HY, by = H * BY - (M && M.sab || 0) * .5, sc = D / (D + z);
    return { y: hy + (by - hy) * sc, x: W / 2 + lane * W * LW * (KC + (1 - KC) * sc), s: SZ(sc) };
  }
  // 門は1組ずつ：次の門は前の門をくぐるころに遠くに現れる
  const GAP = 1500, FIRST = 1500, V0 = 360;
  function start(screen, ch, st) {
    const S = makeStage(ch, st); loadImgs();
    M = { S, x: S.start, px: 0, tx: 0, side: 0, gi: 0, over: false, picks: [], phase: "march", t0: 0, pops: [], units: [], last: 0, enemyZ: 0, battle: null, bump: 0, flash: null, msg: null, dist: 0, disp: S.start, parts: [], banner: null, streak: 0, bonus: null, boost: 1, bonusN: 0 };
    screen.innerHTML = playHTML(); window.scrollTo(0, 0); M.root = screen.firstElementChild;
    $("#gx", M.root).onclick = () => { M.over = true; BR.go("sushiki"); };
    const cv = $("#kCv", M.root), cw = $("#kCw", M.root);
    const fit = () => { M.root.style.height = Math.max(420, innerHeight - M.root.getBoundingClientRect().top - scrollY) + "px"; const r = cw.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.height * dpr; cv.style.width = r.width + "px"; cv.style.height = r.height + "px"; M.dpr = dpr; M.W = r.width; M.H = r.height; const pr = document.createElement("div"); pr.style.cssText = "position:fixed;height:var(--sab);width:1px"; document.body.appendChild(pr); M.sab = pr.offsetHeight || 0; pr.remove(); };
    fit(); M.fit = fit; addEventListener("resize", fit);
    M.ctx = cv.getContext("2d");
    // 操作：指を置いたまま左右にすべらせると軍がついてくる。軽くタップしたら、その側へ寄る
    let drag = null;
    const setT = v => { const nv = Math.max(-1.15, Math.min(1.15, v)); const ns = nv < -.08 ? -1 : nv > .08 ? 1 : 0; if (ns && ns !== M.side) SFX.play("key"); if (ns) M.side = ns; M.tx = nv; };
    cw.addEventListener("pointerdown", e => { if (M.phase !== "march") return; e.preventDefault(); drag = { x0: e.clientX, p0: M.tx, moved: false, id: e.pointerId }; try { cw.setPointerCapture(e.pointerId); } catch (_) {} });
    cw.addEventListener("pointermove", e => { if (!drag || M.phase !== "march") return; const dx = e.clientX - drag.x0; if (Math.abs(dx) > 8) drag.moved = true; if (drag.moved) setT(drag.p0 + dx / (M.W * .22)); });
    const up = e => { if (!drag) return; if (!drag.moved && M.phase === "march") { const r = cw.getBoundingClientRect(); setT(e.clientX - r.left < r.width / 2 ? -1 : 1); } drag = null; };
    cw.addEventListener("pointerup", up); cw.addEventListener("pointercancel", () => drag = null);
    M.onKey = e => { if (M.phase !== "march") return; if (e.key === "ArrowLeft") setT(-1); if (e.key === "ArrowRight") setT(1); };
    document.addEventListener("keydown", M.onKey);
    M.S.gates.forEach((g, i) => g.z = FIRST + i * GAP);
    M.enemyZ = FIRST + M.S.gates.length * GAP + 300; M.total = M.enemyZ - 280;
    M.banner = { t: performance.now() + 150, txt: "出陣", col: "#f2e9d8" };
    syncUnits(true);
    M.t0 = performance.now(); M.last = M.t0;
    const loop = t => { if (M.over || !alive(M.root)) { cleanup(); return; } step(Math.min(50, t - M.last) / 1000); M.last = t; draw(); M.raf = requestAnimationFrame(loop); };
    M.raf = requestAnimationFrame(loop);
    SFX.play("whoosh");
  }
  function cleanup() { if (!M) return; cancelAnimationFrame(M.raf); removeEventListener("resize", M.fit); document.removeEventListener("keydown", M.onKey); }
  // 画面に出す兵の数（最大 60 人。それ以上は数字で）
  const MAXU = 50;
  function syncUnits(init) {
    const n = Math.min(MAXU, Math.abs(M.x)), u = M.units, now = performance.now();
    while (u.length < n) { const k = u.length, a = k * 2.399, r = Math.sqrt(k) * 6.5; u.push({ ox: Math.cos(a) * r, oy: Math.sin(a) * r * .45, born: init ? 0 : now + Math.random() * 180, ph: Math.random() * 6 }); }
    while (u.length > n) { const d = u.pop(); M.pops.push({ x: d.ox, y: d.oy, t: now, dead: true }); }
  }
  function step(dt) {
    const S = M.S, ng0 = M.phase === "march" ? S.gates[M.gi] : null;
    // テンポ：門と門のあいだは速く進み、門が近づくと落ち着く
    const want = ng0 && ng0.z > 1150 ? 1.8 : (!ng0 && M.phase === "march" ? 1.5 : 1); M.boost += (want - M.boost) * Math.min(1, dt * 3);
    const v = V0 * S.speed * M.boost;
    M.px += (M.tx - M.px) * Math.min(1, dt * 10);
    M.disp += (M.x - M.disp) * Math.min(1, dt * 7); if (Math.abs(M.x - M.disp) < .5) M.disp = M.x;
    stepParts(dt);
    if (M.phase === "march") {
      S.gates.forEach(g => g.z -= v * dt); M.enemyZ -= v * dt; M.dist += v * dt;
      const g = S.gates[M.gi];
      if (g && g.z <= 0) passGate(g);
      $("#kPr", M.root).textContent = `門 ${Math.min(M.gi + 1, S.gates.length)} / ${S.gates.length}`;
      if (M.gi >= S.gates.length && M.enemyZ <= 280) startBattle();
    } else if (M.phase === "battle") {
      const b = M.battle; b.acc += dt * Math.max(8, Math.min(60, (Math.abs(M.x) + b.e) / 1.6));
      while (b.acc >= 1 && M.x > 0 && b.e > 0) { b.acc--; M.x--; b.e--; syncUnits(); if (Math.random() < .25) SFX.play("tap"); }
      if (M.x <= 0 || b.e <= 0) { M.phase = "end"; const w = M.x > 0; M.banner = { t: performance.now(), txt: w ? "勝鬨" : "敗走", col: w ? "#ffd98a" : "#ff8a74" }; setTimeout(() => finish(), 1500); }
    }
  }
  function passGate(g) {
    // まだどちらにも寄せていなければ、近い方（まん中なら右）
    const sd = M.px < -.02 ? -1 : M.px > .02 ? 1 : (M.side || 1);
    const take = sd < 0 ? g.L : g.R, other = sd < 0 ? g.R : g.L;
    const before = M.x, after = take.f(before), alt = other.f(before), good = after >= alt;
    M.x = after; M.gi++;
    M.picks.push({ x: before, take, other, after, alt, good });
    const now = performance.now();
    M.bump = now; M.flash = { t: now, good, sd };
    burst(sd, good);
    M.pops.push({ big: true, from: before, to: after, op: take.s, t: now, good });
    if (!good) { M.msg = { t: now, txt: `${other.s} なら ${num(alt)} だった` }; M.streak = 0; }
    else {
      M.msg = null; M.streak++;
      // ごほうび：勢い（3回続けてよい門）。兵が正のときだけ
      const tags = []; let add = 0;
      if (M.x > 0 && M.streak % 3 === 0) { const b = Math.max(2, Math.ceil(M.x * .1)); add += b; tags.push(`勢い ＋${b}`); }
      if (add) { M.x += add; M.bonusN += add; M.bonus = { t: now + 350, txt: tags.join("　") }; setTimeout(() => { if (M && !M.over) { syncUnits(); SFX.play("coinUp"); } }, 350); }
    }
    syncUnits();
    if (good) SFX.play(after > before ? "coinUp" : "ok"); else { SFX.play("ng"); M.shake = now; }
    if (!good) { const m = G().miss; m[take.t + ">" + other.t] = (m[take.t + ">" + other.t] || 0) + 1; }
    if (M.gi === 1) { const ft = $("#kFt", M.root); if (ft) ft.style.opacity = "0"; }
  }
  function startBattle() {
    M.phase = "battle"; M.battle = { e: M.S.enemy, acc: 0 }; M.tx = 0;
    SFX.play("lvup");
    const ft = $("#kFt", M.root); if (ft) ft.style.opacity = "0"; M.banner = { t: performance.now(), txt: M.S.st === STAGES ? "大将戦" : "合戦", col: "#ffb4a2" };
  }
  function finish() {
    if (M.over) return; M.over = true; cleanup();
    const S = M.S, win = M.x > 0 && M.battle.e <= 0 && M.x > 0, bad = M.picks.filter(p => !p.good).length;
    const stars = !win ? 0 : bad === 0 ? 3 : bad <= 1 ? 2 : 1;
    const g = G(), k = key(S.ch, S.st), prev = g.stars[k] || 0; g.plays++;
    if (stars > prev) g.stars[k] = stars;
    Store.save(); Store.log("game", { g: "sushiki", ch: S.ch, st: S.st, win, stars, bad, n: S.gates.length });
    const res = document.createElement("div"); res.className = "gm-res";
    const wrong = M.picks.filter(p => !p.good);
    res.innerHTML = `<div class="gm-res-in"><div class="k en gm-kick">${win ? "VICTORY" : "DEFEAT"}</div>
      <div class="gm-res-score">${win ? "勝利" : "敗走"}</div>
      <div class="sk-rst">${starHTML(stars)}</div>
      ${stars > prev && win ? '<div class="gm-newbest">星を更新</div>' : ""}
      <div class="gm-res-row"><div><b class="num">${M.picks.length - bad}</b><span>得な門</span></div><div><b class="num">${bad}</b><span>損な門</span></div><div><b class="num">${Math.max(0, M.x)}</b><span>残った兵</span></div></div>
      ${wrong.length ? `<div class="gm-res-list sk-wl"><div class="k">損した門（なぜこっちが得か）</div>${wrong.map(p => `<div class="sk-w"><div class="sk-wx">x ＝ ${num(p.x)} のとき</div><div class="sk-wg"><span class="ng">${esc(p.take.s)} → ${num(p.after)}</span><span class="ok">${esc(p.other.s)} → ${num(p.alt)}</span></div><p>${esc(WHY[p.other.t] || WHY[p.take.t] || "")}</p></div>`).join("")}</div>` : ""}
      <div class="gm-res-btns"><button class="btn dark" id="rBack">もどる</button><button class="btn" id="rAgain"><span class="sheen"></span>${win && S.st < STAGES ? "つぎの陣へ" : "もう一度"}</button></div></div>`;
    M.root.classList.add("over"); M.root.appendChild(res);
    $("#rBack", res).onclick = () => BR.go("sushiki");
    $("#rAgain", res).onclick = () => { const nx = win && S.st < STAGES ? S.st + 1 : S.st; start(M.root.parentElement, S.ch, nx); };
    SFX.play(win ? "fanfare" : "chord"); BR.bindPress && BR.bindPress(res);
  }

  /* ---------- 絵 ---------- */
  // sk_bg：朱雀大路（消失点は 横0.5・縦0.553）／sk_mon：門（額の中心は 横0.5・縦0.34、額の幅は門の0.36）／sk_hei・sk_oni：兵と鬼
  const IMG = {};
  function loadImgs() {
    if (IMG.ready) return;
    IMG.ready = true;
    ["sk_far", "sk_road", "sk_gate", "sk_mon", "sk_hei", "sk_oni", "sk_boss"].forEach(n => { const im = new Image(); im.onload = () => { IMG[n] = im; if (n === "sk_hei") IMG.heiR = tint(im, "rgba(200,40,40,.62)"); }; im.src = `img/games/${n}.webp`; });
  }
  // 負の軍勢は赤く染めた兵
  function tint(im, col) { const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d"); x.drawImage(im, 0, 0); x.globalCompositeOperation = "source-atop"; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; }

  /* ---------- 描く（絵がまだ読めていなければ図形で） ---------- */
  const FONT = '"BRMincho",serif';
  function draw() {
    const c = M.ctx, W = M.W, H = M.H, now = performance.now();
    c.setTransform(M.dpr, 0, 0, M.dpr, 0, 0);
    let sx = 0; if (M.shake && now - M.shake < 300) sx = Math.sin(now / 18) * 7 * (1 - (now - M.shake) / 300);
    c.save(); c.translate(sx, 0);
    const off = M.phase === "march" ? ((now - M.t0) * V0 / 1000 * M.S.speed) % 240 : 0;
    const hy = H * HY;
    if (IMG.sk_far) {
      // 遠景（空と朱雀門）：絵の地平線（縦0.806）を画面の地平線にそろえる
      // 進むほど朱雀門が近づく（少しずつ大きく）
      const prog = Math.min(1, M.dist / M.total), im = IMG.sk_far, vy = .806, k = Math.max(W / im.width, hy / (vy * im.height)) * (1 + .45 * prog * prog), iw = im.width * k, ih = im.height * k;
      c.drawImage(im, W / 2 - iw / 2, hy - ih * vy, iw, ih);
    } else if (IMG.sk_bg) {
      const im = IMG.sk_bg, vy = .553, k = Math.max(W * 1.25 / im.width, hy / (vy * im.height)), iw = im.width * k, ih = im.height * k;
      c.drawImage(im, W / 2 - iw / 2, hy - ih * vy, iw, ih);
    } else {
      const sky = c.createLinearGradient(0, 0, 0, hy); sky.addColorStop(0, "#0b1030"); sky.addColorStop(1, "#1d1a3a"); c.fillStyle = sky; c.fillRect(-10, 0, W + 20, hy);
    }
    // 地面（道の外）
    const gd = c.createLinearGradient(0, hy, 0, H); gd.addColorStop(0, "#07080a"); gd.addColorStop(1, "#0b0d0e"); c.fillStyle = gd; c.fillRect(-10, hy, W + 20, H - hy + 10);
    const rl = RW / LW;
    if (IMG.sk_road) drawRoad(c, W, H, hy, now);
    else {
      const A = proj(W, H, ZF * 4, -rl), B = proj(W, H, ZF * 4, rl), P = proj(W, H, -400, -rl), Q = proj(W, H, -400, rl);
      c.fillStyle = "#3a3530"; c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.lineTo(Q.x, Q.y); c.lineTo(P.x, P.y); c.fill();
    }
    // 地平線のぼかし
    const fg = c.createLinearGradient(0, hy - 20, 0, hy + 50); fg.addColorStop(0, "rgba(10,10,22,0)"); fg.addColorStop(.4, "rgba(10,10,22,.55)"); fg.addColorStop(1, "rgba(10,10,22,0)"); c.fillStyle = fg; c.fillRect(-10, hy - 20, W + 20, 70);
    // まん中の仕切り線（左の門と右の門の境め）
    const ng = M.phase === "march" ? M.S.gates[M.gi] : null;
    if (ng && ng.z < ZF) { const a = proj(W, H, ng.z, 0), b = proj(W, H, -200, 0); c.strokeStyle = "rgba(255,214,150,.22)"; c.setLineDash([8, 10]); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.setLineDash([]); }
    // 門（遠い順に）
    const sdNow = M.px < -.02 ? -1 : M.px > .02 ? 1 : 0;
    const gs = M.S.gates.filter((g, i) => i >= M.gi && g.z < ZG).sort((u, v) => v.z - u.z);
    gs.forEach(g => { const a = Math.max(0, Math.min(1, (ZG - g.z) / 300)); c.globalAlpha = a; GE = easeBack(a); drawPost(c, W, H, g.z); [-1, 1].forEach(ln => drawGate(c, W, H, g.z, ln, ln < 0 ? g.L : g.R, g === ng && sdNow === ln)); GE = 1; c.globalAlpha = 1; });
    // 鬼の軍勢
    if (M.enemyZ < ZF) drawArmy(c, W, H, Math.max(90, M.enemyZ), 0, M.phase === "battle" || M.phase === "end" ? M.battle.e : M.S.enemy, true);
    // くぐった門の側が光る
    if (M.flash && now - M.flash.t < 500) { const k = 1 - (now - M.flash.t) / 500; const gr = c.createLinearGradient(M.flash.sd < 0 ? 0 : W, 0, W / 2, 0); gr.addColorStop(0, M.flash.good ? `rgba(255,205,110,${.45 * k})` : `rgba(230,40,40,${.55 * k})`); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(0, 0, W, H); }
    // 勢いがあるときは軍の足もとが金に光る
    if (M.streak >= 2 && M.phase !== "end") { const o = proj(W, H, 0, M.px), r = W * .3, gl = c.createRadialGradient(o.x, o.y, 0, o.x, o.y, r); const a = Math.min(.45, .15 * M.streak) * (.8 + .2 * Math.sin(now / 160)); gl.addColorStop(0, `rgba(255,205,110,${a})`); gl.addColorStop(1, "rgba(255,205,110,0)"); c.fillStyle = gl; c.fillRect(o.x - r, o.y - r * .6, r * 2, r * 1.2); }
    // 自分の軍勢
    drawArmy(c, W, H, 0, M.px, M.x, false);
    // くぐった門は手前へ流れて消える（軍が門を通りぬける感じ）
    M.S.gates.forEach((g, i) => { if (i < M.gi && g.z > -70) { c.globalAlpha = Math.max(0, Math.min(.8, (g.z + 70) / 90)); [-1, 1].forEach(ln => drawGate(c, W, H, 0, ln, ln < 0 ? g.L : g.R, false)); c.globalAlpha = 1; } });
    // 門をくぐったときの数の変化（まん中に大きく）
    M.pops = M.pops.filter(o => now - o.t < (o.big ? 1400 : 700));
    M.pops.forEach(o => {
      if (o.big) {
        const k = (now - o.t) / 1400, a = k < .75 ? 1 : 1 - (k - .75) / .25, pop = 1 + .35 * Math.max(0, 1 - k * 6);
        const y = H * .2 - 16 * k; c.globalAlpha = a; c.textAlign = "center"; c.textBaseline = "middle";
        c.font = `800 ${Math.round(W * .06)}px ${FONT}`; c.fillStyle = "rgba(242,233,216,.85)"; outline(c, o.op, W / 2, y - W * .085, 4);
        const t = `${num(o.from)} → ${num(o.to)}`; c.font = `900 ${Math.round(W * .11 * pop)}px ${FONT}`; c.fillStyle = o.good ? "#ffd98a" : "#ff7d66"; outline(c, t, W / 2, y, 6);
        c.globalAlpha = 1;
      } else if (o.dead) { const k = (now - o.t) / 700, base = proj(W, H, 0, M.px), s = W / 390; c.globalAlpha = 1 - k; c.fillStyle = "#d33"; c.beginPath(); c.arc(base.x + o.x * s * 1.9, base.y + o.y * s * 1.9 - 30 * k, 3.5, 0, 7); c.fill(); c.globalAlpha = 1; }
    });
    // まちがえたら一言
    if (M.msg && now - M.msg.t < 2200) { const k = (now - M.msg.t) / 2200; c.globalAlpha = k > .8 ? (1 - k) / .2 : 1; c.font = `700 ${Math.round(W * .048)}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; const tw = c.measureText(M.msg.txt).width + 28, y = H * .2 + W * .1; c.fillStyle = "rgba(60,8,10,.88)"; rr(c, W / 2 - tw / 2, y - 17, tw, 34, 17); c.fill(); c.fillStyle = "#ffd0c4"; c.fillText(M.msg.txt, W / 2, y + 1); c.globalAlpha = 1; }
    if (M.bonus && now > M.bonus.t && now - M.bonus.t < 1400) { const k = (now - M.bonus.t) / 1400; c.globalAlpha = k > .75 ? (1 - k) / .25 : Math.min(1, k * 6); c.font = `800 ${Math.round(W * .055)}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#ffe39a"; c.shadowColor = "rgba(255,200,90,.9)"; c.shadowBlur = 12; outline(c, M.bonus.txt, W / 2, H * .2 + W * .1 - 10 * k, 4); c.shadowBlur = 0; c.globalAlpha = 1; }
    drawParts(c);
    drawProgress(c, W, H);
    drawBanner(c, W, H, now);
    c.restore();
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
  function outline(c, t, x, y, lw) { c.lineJoin = "round"; c.lineWidth = lw; c.strokeStyle = "rgba(8,6,14,.9)"; c.strokeText(t, x, y); c.fillText(t, x, y); }
  // 道の絵（真上から見た石だたみ・上下がつながる）を、1行ずつ寝かせて手前へ流す
  const RF = .365; // 絵の横幅のうち、道の半分の幅
  function drawRoad(c, W, H, hy, now) {
    const im = IMG.sk_road, by = H * BY - (M.sab || 0) * .5, tw = im.width, th = im.height;
    // 手前で正方形に見えるよう、絵の1px が何 z か
    const near = 2 * W * RW / (2 * RF) / tw, zpp = near * D / (by - hy);
    const dist = M.dist;
    const step = 2;
    for (let y = Math.ceil(hy + 1); y < H; y += step) {
      const sc = (y - hy) / (by - hy); if (sc <= 0) continue;
      const z = D / sc - D, rw = W * RW * (KC + (1 - KC) * sc), w = rw / RF;
      let v = ((-(z + dist) / zpp) % th + th) % th;
      const sh = Math.max(1, Math.min(th - v, (D / ((y + step - hy) / (by - hy)) - D - z) / -zpp));
      c.drawImage(im, 0, v, tw, Math.min(sh, th - v), W / 2 - w / 2, y, w, step + .5);
    }
  }
  // 左右の門のあいだの柱（どちらか一方しか通れない）
  function drawPost(c, W, H, z) {
    // 朱塗りの柱に金の擬宝珠（橋の欄干の親柱のような形）
    const o = proj(W, H, z, 0), s = o.s * W / 390, x = o.x, y = o.y, w = 12 * s, h = 92 * s;
    if (y < 0) return;
    c.save();
    c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(x, y, w * 1.6, w * .45, 0, 0, 7); c.fill();
    // 石の台
    c.fillStyle = "#6d6a66"; c.beginPath(); c.moveTo(x - w * 1.05, y); c.lineTo(x + w * 1.05, y); c.lineTo(x + w * .8, y - 10 * s); c.lineTo(x - w * .8, y - 10 * s); c.fill();
    c.fillStyle = "#8c8883"; c.fillRect(x - w * .8, y - 12 * s, w * 1.6, 2.5 * s);
    // 柱（左が明るい朱、右が暗い朱）
    const cg = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); cg.addColorStop(0, "#d2452c"); cg.addColorStop(.45, "#b3321f"); cg.addColorStop(1, "#6e1a10");
    c.fillStyle = cg; c.fillRect(x - w / 2, y - h, w, h - 12 * s);
    // 金の帯（上と下）
    c.fillStyle = "#d9a441"; c.fillRect(x - w * .58, y - h + 2 * s, w * 1.16, 3.5 * s); c.fillRect(x - w * .58, y - 22 * s, w * 1.16, 3 * s);
    // 擬宝珠
    const ty = y - h; c.fillStyle = "#e6b550";
    c.beginPath(); c.moveTo(x - w * .62, ty); c.quadraticCurveTo(x - w * .9, ty - 9 * s, x, ty - 17 * s); c.quadraticCurveTo(x + w * .9, ty - 9 * s, x + w * .62, ty); c.closePath(); c.fill();
    c.fillStyle = "#fff0c0"; c.beginPath(); c.arc(x - w * .2, ty - 8 * s, 1.6 * s, 0, 7); c.fill();
    c.fillStyle = "#e6b550"; c.beginPath(); c.arc(x, ty - 19 * s, 2.2 * s, 0, 7); c.fill();
    c.restore();
  }
  // 鬼の大将（大将戦）：大きな1体。数が体力
  function drawBoss(c, W, H, z, n) {
    const o = proj(W, H, z, 0), s = o.s * W / 390, now = performance.now(), full = M.S.enemy, k = Math.max(0, n) / full;
    const spr = IMG.sk_boss || IMG.sk_oni, hh = (150 + 90 * k) * s * (1 + .03 * Math.sin(now / 160)), ww = spr ? hh * spr.width / spr.height : hh * .6;
    const gl = c.createRadialGradient(o.x, o.y - hh * .5, 0, o.x, o.y - hh * .5, hh * .8); gl.addColorStop(0, "rgba(220,40,30,.45)"); gl.addColorStop(1, "rgba(220,40,30,0)"); c.fillStyle = gl; c.fillRect(o.x - hh, o.y - hh * 1.4, hh * 2, hh * 1.6);
    if (spr) c.drawImage(spr, o.x - ww / 2, o.y - hh, ww, hh); else { c.fillStyle = "#3a0d10"; c.fillRect(o.x - ww / 2, o.y - hh, ww, hh); }
    const fs = Math.max(15, 26 * s), ly = o.y - hh - fs * 1.6, bw = Math.max(120, 200 * s);
    c.font = `800 ${fs}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#ffb4a2"; outline(c, `鬼の大将 ${Math.max(0, n)}`, o.x, ly, 5);
    c.fillStyle = "rgba(20,4,6,.85)"; rr(c, o.x - bw / 2, ly + fs * .75, bw, 9, 4); c.fill(); c.fillStyle = "#e0402e"; rr(c, o.x - bw / 2, ly + fs * .75, bw * k, 9, 4); c.fill();
  }
  // 門：sk_gate（朱塗りの楼門・黒漆の額）。額は 横0.5・縦0.41、内側の幅0.32。くぐる所は 横0.29〜0.71・縦0.55〜1
  let GE = 1;
  const easeBack = t => { const c1 = 1.5; return t >= 1 ? 1 : 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  function drawGate(c, W, H, z, ln, op, sel) {
    const o = proj(W, H, z, ln), s = o.s * GE, x = o.x, y = o.y, now = performance.now();
    if (y < 0 || s <= 0) return;
    const im = IMG.sk_gate || IMG.sk_mon, gw = W * (IMG.sk_gate ? .4 : .34) * s, gh = im ? gw * im.height / im.width : gw * .7;
    c.save();
    // 結界の膜（柱のあいだ）：選んでいる方は金、もう一方は青白く
    const fx = x - gw * .21, fw = gw * .42, fy = y - gh * .45, fh = gh * .45;
    const fg = c.createLinearGradient(0, fy, 0, y); fg.addColorStop(0, sel ? "rgba(255,214,120,.42)" : "rgba(170,200,255,.22)"); fg.addColorStop(1, sel ? "rgba(255,190,90,.12)" : "rgba(150,180,255,.06)");
    c.fillStyle = fg; c.fillRect(fx, fy, fw, fh);
    c.save(); c.beginPath(); c.rect(fx, fy, fw, fh); c.clip();
    c.strokeStyle = sel ? "rgba(255,236,180,.35)" : "rgba(220,235,255,.18)"; c.lineWidth = Math.max(1, 2 * s);
    const sh = (now / 18) % (24 * s + 1);
    for (let k = -fh; k < fw + fh; k += 24 * s) { c.beginPath(); c.moveTo(fx + k + sh, fy + fh); c.lineTo(fx + k + sh + fh * .6, fy); c.stroke(); }
    c.restore();
    if (sel) { c.shadowColor = "rgba(255,200,100,.9)"; c.shadowBlur = 28 * s; }
    if (im) c.drawImage(im, x - gw / 2, y - gh, gw, gh);
    c.shadowBlur = 0;
    // 額：黒漆に金の字
    const pw = gw * (IMG.sk_gate ? .4 : .5), ph = gh * (IMG.sk_gate ? .16 : .2), py = y - gh + gh * (IMG.sk_gate ? .41 : .34);
    // 字の大きさ：額の高さに合わせ、長い式は額を横にのばす（門の幅の8割まで）
    let fs = Math.max(8, gh * .13); c.font = `800 ${fs}px ${FONT}`; let tw = c.measureText(op.s).width;
    if (tw > gw * .78) { fs *= gw * .78 / tw; c.font = `800 ${fs}px ${FONT}`; tw = c.measureText(op.s).width; }
    if (IMG.sk_gate) { const qw = Math.max(gw * .44, tw + 16 * s), qh = gh * .18; c.fillStyle = "#0d0908"; c.fillRect(x - qw / 2, py - qh / 2, qw, qh); c.strokeStyle = "#d8b25a"; c.lineWidth = Math.max(1, 2.2 * s); c.strokeRect(x - qw / 2, py - qh / 2, qw, qh); c.strokeStyle = "rgba(216,178,90,.45)"; c.lineWidth = Math.max(.6, 1 * s); c.strokeRect(x - qw / 2 + 3 * s, py - qh / 2 + 3 * s, qw - 6 * s, qh - 6 * s); }
    else { c.fillStyle = "#120c0a"; c.fillRect(x - pw / 2, py - ph / 2, pw, ph); c.strokeStyle = "#c9a24a"; c.lineWidth = Math.max(1, 2 * s); c.strokeRect(x - pw / 2, py - ph / 2, pw, ph); }
    c.textAlign = "center"; c.textBaseline = "middle";
    const tg = c.createLinearGradient(0, py - fs / 2, 0, py + fs / 2); tg.addColorStop(0, sel ? "#fff4cf" : "#ffe4a0"); tg.addColorStop(1, sel ? "#ffcf5a" : "#c99a3e");
    if (sel) { c.shadowColor = "rgba(255,210,120,.9)"; c.shadowBlur = 10 * s; }
    c.fillStyle = tg; c.fillText(op.s, x, py + fs * .05);
    c.restore();
  }
  /* ---------- 演出：粒・道のり・大きな文字 ---------- */
  function burst(sd, good) {
    const o = proj(M.W, M.H, 0, sd), s = o.s * M.W / 390, gh = M.W * .4 * .665, cy = o.y - gh * .35;
    const n = good ? 46 : 22;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (good ? 120 + Math.random() * 260 : 60 + Math.random() * 160) * s;
      M.parts.push(good
        ? { x: o.x + (Math.random() - .5) * M.W * .16, y: cy + (Math.random() - .5) * gh * .4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120 * s, g: 380 * s, life: .9 + Math.random() * .5, t: 0, r: (2.5 + Math.random() * 3.5) * s, col: Math.random() < .6 ? "#ffc955" : "#fff0b8", rot: Math.random() * 6, leaf: true }
        : { x: o.x + (Math.random() - .5) * M.W * .12, y: cy + (Math.random() - .5) * gh * .3, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 520 * s, life: .7 + Math.random() * .4, t: 0, r: (3 + Math.random() * 7) * s, col: "#a3170f", ink: true });
    }
  }
  function stepParts(dt) {
    for (const p of M.parts) { p.t += dt; p.vx *= (1 - dt * 1.6); p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.rot != null) p.rot += dt * 8; }
    M.parts = M.parts.filter(p => p.t < p.life);
  }
  function drawParts(c) {
    c.save(); c.globalCompositeOperation = "lighter";
    for (const p of M.parts) {
      const k = 1 - p.t / p.life; c.globalAlpha = Math.max(0, Math.min(1, k * 1.4)); c.fillStyle = p.col;
      if (p.leaf) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.r, -p.r * .55, p.r * 2, p.r * 1.1); c.restore(); }
      else { c.globalCompositeOperation = "source-over"; c.beginPath(); c.arc(p.x, p.y, p.r * (1 + (1 - k) * .4), 0, 7); c.fill(); c.globalCompositeOperation = "lighter"; }
    }
    c.restore(); c.globalAlpha = 1;
  }
  // 道のり：上に細い金の線。門の印と、最後に鬼の印
  function drawProgress(c, W, H) {
    const tb = c.createLinearGradient(0, 0, 0, 40); tb.addColorStop(0, "rgba(6,8,20,.75)"); tb.addColorStop(1, "rgba(6,8,20,0)"); c.fillStyle = tb; c.fillRect(0, 0, W, 40);
    const x0 = 28, x1 = W - 28, y = 16, n = M.S.gates.length, prog = Math.min(1, M.dist / M.total), boss = M.S.st === STAGES;
    c.strokeStyle = "rgba(233,196,126,.28)"; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
    c.strokeStyle = "#e9c47e"; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + (x1 - x0) * prog, y); c.stroke();
    M.S.gates.forEach((g, i) => {
      const gx = x0 + (x1 - x0) * Math.min(1, (FIRST + i * GAP) / M.total), done = i < M.gi, pk = M.picks[i];
      c.save(); c.translate(gx, y); c.rotate(Math.PI / 4);
      c.fillStyle = done ? (pk && pk.good ? "#ffcf5a" : "#c8402a") : "rgba(20,16,24,.9)"; c.fillRect(-4, -4, 8, 8);
      c.strokeStyle = done ? "rgba(0,0,0,.4)" : "rgba(233,196,126,.6)"; c.lineWidth = 1.2; c.strokeRect(-4, -4, 8, 8); c.restore();
    });
    c.fillStyle = "#8f1d14"; rr(c, x1 - 9, y - 9, 18, 18, 3); c.fill();
    c.fillStyle = "#f6e3c8"; c.font = `800 12px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(boss ? "将" : "鬼", x1, y + 1);
    const px = x0 + (x1 - x0) * prog; c.fillStyle = "#fff4cf"; c.shadowColor = "rgba(255,210,120,.9)"; c.shadowBlur = 8; c.beginPath(); c.arc(px, y, 4.5, 0, 7); c.fill(); c.shadowBlur = 0;
  }
  // 大きな筆文字（出陣・合戦・勝鬨・敗走）
  function drawBanner(c, W, H, now) {
    const b = M.banner; if (!b) return; const k = (now - b.t) / 1300; if (k < 0) return; if (k > 1) { M.banner = null; return; }
    const ein = Math.min(1, k / .18), sc = 1.5 - .5 * (1 - Math.pow(1 - ein, 3)), a = k < .75 ? ein : (1 - k) / .25, cy = H * .36;
    c.save(); c.globalAlpha = a;
    const band = c.createLinearGradient(0, 0, W, 0); band.addColorStop(0, "rgba(6,6,12,0)"); band.addColorStop(.2, "rgba(6,6,12,.78)"); band.addColorStop(.8, "rgba(6,6,12,.78)"); band.addColorStop(1, "rgba(6,6,12,0)");
    c.fillStyle = band; c.fillRect(0, cy - W * .13, W, W * .26);
    c.strokeStyle = "rgba(201,162,74,.7)"; c.lineWidth = 1.5; [-1, 1].forEach(d => { c.beginPath(); c.moveTo(W * .15, cy + d * W * .13); c.lineTo(W * .85, cy + d * W * .13); c.stroke(); });
    c.translate(W / 2, cy); c.scale(sc, sc); c.font = `900 ${Math.round(W * .17)}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillStyle = b.col; c.shadowColor = "rgba(0,0,0,.8)"; c.shadowBlur = 16; c.fillText(b.txt, 0, W * .01);
    c.restore();
  }
  function drawArmy(c, W, H, z, ln, n, enemy) {
    if (enemy && M.S.st === STAGES) return drawBoss(c, W, H, z, n);
    const o = proj(W, H, z, ln), s = o.s * (W / 390), now = performance.now();
    const cnt = enemy ? Math.min(MAXU, Math.max(0, n)) : M.units.length, negA = !enemy && n < 0;
    // 自分の軍は画面からはみ出さないように
    if (!enemy) { const hw = Math.sqrt(Math.max(1, cnt)) * 6.5 * s * 2.2 + 18 * s; o.x = Math.max(hw, Math.min(W - hw, o.x)); }
    const L = [];
    for (let i = cnt - 1; i >= 0; i--) {
      const u = enemy ? { ox: Math.cos(i * 2.399) * Math.sqrt(i) * 6.5, oy: Math.sin(i * 2.399) * Math.sqrt(i) * 3, ph: i } : M.units[i];
      if (u.born > now) continue;
      const bob = Math.sin(now / 110 + u.ph) * 2, px = o.x + u.ox * s * 2.2, py = o.y + u.oy * s * 2.2 + bob * s;
      const born = u.born ? Math.min(1, (now - u.born) / 260) : 1, r = 17 * s * (born < 1 ? .4 + .9 * born - .3 * born * born : 1);
      L.push([px, py, r]);
    }
    L.sort((a, b) => a[1] - b[1]);
    for (const [px, py, r] of L) {
      const spr = enemy ? IMG.sk_oni : negA ? IMG.heiR : IMG.sk_hei;
      if (spr) { const hh = r * 4.4, ww = hh * spr.width / spr.height; c.drawImage(spr, px - ww / 2, py + r * 1.2 - hh, ww, hh); continue; }
      c.fillStyle = enemy ? "#2a0d10" : negA ? "#4a1418" : "#1c2550"; c.beginPath(); c.moveTo(px - r * 1.1, py + r * 1.2); c.lineTo(px + r * 1.1, py + r * 1.2); c.lineTo(px + r * .7, py - r); c.lineTo(px - r * .7, py - r); c.fill();
      c.fillStyle = enemy ? "#c8463c" : negA ? "#e0675a" : "#e9c47e"; c.beginPath(); c.arc(px, py - r * 1.5, r * .72, 0, 7); c.fill();
    }
    // 軍の上の数（くぐった直後は大きく弾む）
    const spread = Math.sqrt(Math.max(1, cnt)) * 6.5 * s * 2.2 * .45;
    const top = o.y - spread - 17 * s * 4.4 + 17 * s * 1.2;
    const bump = !enemy && M.bump ? Math.max(0, 1 - (now - M.bump) / 350) : 0;
    const fs = (enemy ? Math.max(15, 30 * s) : 30 * Math.min(1.25, W / 390)) * (1 + .45 * bump);
    // 自分の数は軍の足もと（門の額と重ならないように）、鬼の数は頭の上
    const ly = enemy ? top - fs * .8 : o.y + spread + 17 * s * 1.2 + fs * .75;
    c.textAlign = "center"; c.textBaseline = "middle";
    if (enemy) {
      const label = `鬼 ${Math.max(0, n)}`; c.font = `800 ${fs}px ${FONT}`;
      const tw = c.measureText(label).width + fs * .9, rad = fs * .62;
      c.fillStyle = "rgba(60,8,10,.88)"; rr(c, o.x - tw / 2, ly - rad, tw, rad * 2, rad); c.fill();
      c.strokeStyle = "rgba(255,110,90,.7)"; c.lineWidth = 1.5; c.stroke(); c.fillStyle = "#ffb4a2"; c.fillText(label, o.x, ly + 1);
      return;
    }
    // 自分の数：黒漆の札に金の数字、左に朱印（兵 か x）
    const dv = Math.round(M.disp), txt = num(dv), seal = M.S.ch >= 4 ? "x" : "兵";
    c.font = `800 ${fs}px ${FONT}`; const nw = c.measureText(txt).width, sw = fs * 1.05, pad = fs * .4, tw = sw + pad + nw + pad * 1.6, hgt = fs * 1.3, lx = o.x - tw / 2;
    const pg = c.createLinearGradient(0, ly - hgt / 2, 0, ly + hgt / 2); pg.addColorStop(0, negA ? "#2a0c0e" : "#17110f"); pg.addColorStop(1, negA ? "#170506" : "#0a0807");
    c.fillStyle = pg; rr(c, lx, ly - hgt / 2, tw, hgt, 4); c.fill();
    c.strokeStyle = bump ? "#ffe39a" : "#c9a24a"; c.lineWidth = bump ? 2.5 : 1.5; c.stroke();
    c.strokeStyle = "rgba(201,162,74,.35)"; c.lineWidth = 1; rr(c, lx + 3, ly - hgt / 2 + 3, tw - 6, hgt - 6, 2); c.stroke();
    c.fillStyle = "#b3321f"; rr(c, lx + pad * .7, ly - sw / 2, sw, sw, 3); c.fill();
    c.fillStyle = "#f6e3c8"; c.font = `800 ${fs * .62}px ${FONT}`; c.fillText(seal, lx + pad * .7 + sw / 2, ly + 1);
    const ng2 = c.createLinearGradient(0, ly - fs / 2, 0, ly + fs / 2); ng2.addColorStop(0, negA ? "#ffc2b4" : "#fff4cf"); ng2.addColorStop(1, negA ? "#ff7d66" : "#e9b44c");
    c.fillStyle = ng2; c.font = `800 ${fs}px ${FONT}`; c.textAlign = "left"; c.fillText(txt, lx + pad * .7 + sw + pad, ly + fs * .05);
  }

  /* ---------- つなぐ ---------- */
  const I_SK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V9M20 20V9M2.5 8h19M3 5.5h18"/><path d="M8 13h3M9.5 11.5v3M13.5 13h3"/></svg>';
  function hub() {
    let tot = 0; Object.values(G().stars).forEach(v => tot += v);
    return `<button class="gm-item" id="gSushiki"><div class="gm-ico sk">${I_SK}</div><div class="grow"><div class="nm">数式ファイターズ</div><div class="ds">兵をひきいて大路を進み、左右の門に書かれた式から、兵が多くなる方を選んでくぐるゲーム。数だけの門から始まり、正負の数・累乗・文字式・比例と反比例・中2の式の計算へと進む</div></div><div class="gm-best"><span>星</span><b class="num">${tot}<small>/${8 * STAGES * 3}</small></b></div></button>`;
  }
  function bindHub(r) { const b = $("#gSushiki", r); if (b) b.onclick = () => { SFX.play("pick"); BR.go("sushiki"); }; }
  function reg() {
    if (!window.BR || !BR.SCREENS) return;
    BR.SCREENS.sushiki = {
      html: () => intro(),
      bind(r) { loadImgs(); $("#gx", r).onclick = () => BR.go("games", null, { back: true }); $$(".sk-sb", r).forEach(b => b.onclick = () => { SFX.play("pick"); start(r, +b.dataset.c, +b.dataset.s); }); }
    };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", reg); else reg();
  window.Games3 = { hub, bindHub, makeStage, OP, POOL, WHY, RULE, STAGES, get M() { return M; }, pick: lane => { if (M) { M.tx = lane; M.side = lane; } } };
})();
