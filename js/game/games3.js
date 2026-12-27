/* 勉強ゲーム その3
   数式ファイターズ：自分の軍勢の数を x として大路を進み、左右の門の式から得な方を選ぶ。
   最後に鬼の軍勢とぶつかり、多ければ勝ち。全部を計算させず「決まりを知っていれば比べて分かる」門を出す */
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
  const G = () => { const g = Store.s.games; const k = g.sushiki = g.sushiki && g.sushiki.stars ? g.sushiki : { stars: {}, plays: 0 }; k.miss = k.miss || {}; return k; };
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
  // ex：巻の一覧に出す例。[兵の数, 門, 途中の計算, 結果]
  const RULE = {
    0: { nm: "たす・ひく・かける・わる", rule: "ふつうの計算だけ。兵が多くなる門をくぐろう。", ex: [[10, "×2", "", 20], [10, "−3", "", 7]] },
    1: { nm: "正負の数", rule: "マイナスの数が出てくる。マイナスをひくと、兵はふえる。", ex: [[10, "−(−3)", "10＋3", 13], [10, "＋(−3)", "10−3", 7]] },
    2: { nm: "累乗", rule: "x は、今の兵の数のこと。x² は、同じ数を2回かける。", ex: [[5, "x²", "5×5", 25], [5, "−x²", "−(5×5)", -25]] },
    3: { nm: "分数とわり算", rule: "÷3 は3つに分けた1つ分。×½ は半分になる。", ex: [[12, "÷3", "", 4], [12, "×½", "", 6]] },
    4: { nm: "文字式の値", rule: "x のところに、今の兵の数を入れて計算する。", ex: [[10, "2x＋3", "2×10＋3", 23], [10, "3(x−2)", "3×8", 24]] },
    5: { nm: "比例と反比例", rule: "x に今の兵の数を入れる。出てきた y が、次の兵の数。", ex: [[6, "y＝2x", "2×6", 12], [6, "y＝18/x", "18÷6", 3]] },
    6: { nm: "式の計算（中2）", rule: "長い式は、先に短くまとめる。それから x に兵の数を入れる。", ex: [[10, "5x−4x＋3", "x＋3", 13], [10, "2x−(x−4)", "x＋4", 14]] },
    7: { nm: "まぜる", rule: "一の巻から六の巻までの門が、まざって出てくる。むずかしい門があったら、その巻にもどって練習しよう。" }
  };
  const exHTML = c => (RULE[c].ex || []).map(([n, g, m, r]) => `<div class="sk-ex"><span>兵${n}</span><b>${g}</b><span>${m ? `${m} ＝ ` : "→ "}<em>${num(r)}</em></span></div>`).join("");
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
  const starHTML = n => `<span class="sk-st">${[1, 2, 3].map(i => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span>`;
  // つぎに遊ぶ所：まだ勝っていない、いちばん前の陣
  function nextStage() { for (let c = 0; c < 8; c++) for (let s = 1; s <= STAGES; s++) if (!starsOf(c, s)) return [c, s]; return [7, STAGES]; }
  const stName = (c, s) => `${CN(c)} ${s === STAGES ? "大将戦" : "第" + KN[s] + "陣"}`;
  function intro() {
    let tot = 0; Object.values(G().stars).forEach(v => tot += v);
    const [nc, ns] = nextStage(), hg = (op, n, on) => `<div class="sk-hg${on ? " on" : ""}"><b>${op}</b><img src="img/games/sk_gate.webp" alt=""><em>兵 ${n}</em></div>`;
    return `<div class="gm sk-intro">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="地図へもどる">${BACK}<span>地図</span></button><div><div class="gm-ttl">数式ファイターズ</div></div><div class="gm-qn num">★ ${tot}</div></div>
      <div class="sk-hero" role="img" aria-label="兵10で ×2 の門をくぐると兵20、−3 の門をくぐると兵7"><div class="sk-hgs">${hg("×2", 20, true)}${hg("−3", 7)}</div><div class="sk-hme">${'<img src="img/games/sk_hei_ao.webp" alt="">'.repeat(5)}</div><div class="sk-hn">兵 10</div></div>
      <p class="sk-lead">兵が多くなる門をくぐって、鬼に勝とう。</p>
      <button class="btn sk-go" id="kGo" data-c="${nc}" data-s="${ns}"><span>はじめる<small>${stName(nc, ns)}</small></span></button>
      <details class="sk-more"><summary>くわしい遊び方</summary>
        <ol class="sk-steps"><li>兵が大路を進むと、左右に門が出てくる。</li><li>指を左右にすべらせて、<b>兵が多くなる方</b>の門をくぐる。</li><li>最後に鬼とぶつかる。兵が多ければ勝ち。</li></ol>
        <div class="sk-note">3回続けてよい門を選ぶと「勢い」で兵が増える。全部よい方の門なら星3つ。門の式にある x は、今の兵の数のこと。</div></details>
      <h2 class="sk-h2">巻と陣をえらぶ</h2>
      <div class="sk-chs">${[0, 1, 2, 3, 4, 5, 6, 7].map(c => `<div class="sk-ch"><div class="sk-ch-h"><b>${CN(c)}</b><span>${RULE[c].nm}</span></div>
        <div class="sk-ch-r">${esc(RULE[c].rule)}</div>${exHTML(c)}
        <div class="sk-sts">${Array.from({ length: STAGES }, (_, i) => i + 1).map(s => `<button class="sk-sb${s === STAGES ? " boss" : ""}" data-c="${c}" data-s="${s}"><b class="num">${s === STAGES ? "将" : s}</b>${starHTML(starsOf(c, s))}</button>`).join("")}</div></div>`).join("")}</div>
    </div>`;
  }

  /* ---------- 遊ぶ ---------- */
  // カメラを軍のすぐ後ろへ。軍は道のまん中を走り、指ですべらせて左右へ寄せる。式は門の額に大きく
  let M = null;
  function playHTML() {
    return `<div class="gm sk">
      <div class="gm-top"><button class="gm-x" id="gx" data-quit aria-label="やめる">${X}<span>やめる</span></button><div class="sk-hd"><div class="k en sub gm-kick">${CN(M.S.ch)} ・ ${M.S.st === STAGES ? "大将戦" : "第" + KN[M.S.st] + "陣"}</div><div class="sk-en">${M.S.st === STAGES ? "鬼の大将" : "鬼の軍勢"} <b class="num">${M.S.enemy}</b></div></div><div class="sk-pr num" id="kPr"></div></div>
      <div class="sk-cw" id="kCw"><canvas id="kCv"></canvas><div class="sk-ft" id="kFt"><span>指を左右にすべらせて、兵が多くなる門へ</span></div></div>
    </div>`;
  }
  // 遠近：z=0 が自分、z=ZF が地平線。HY＝地平線の高さ、BY＝自分の足もと
  // 高いところから見下ろす。道はほぼまっすぐ奥へ（左右の寄りを弱く）。HY＝地平線、BY＝自分の足もと、LW＝門の左右の間かく
  const ZF = 2600, ZG = 2000, D = 800, HY = .19, BY = .80, LW = .21, KC = 1, RW = .36;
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
    M = { S, x: S.start, px: 0, tx: 0, side: 0, gi: 0, over: false, picks: [], phase: "march", t0: 0, pops: [], units: [], last: 0, enemyZ: 0, battle: null, bump: 0, flash: null, msg: null, dist: 0, disp: S.start, parts: [], banner: null, streak: 0, bonus: null, falls: [], hits: [], ax: 0, top: 0, calm: matchMedia("(prefers-reduced-motion:reduce)").matches, boost: 1, bonusN: 0 };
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
    M.banner = { t: BR.now() + 150, txt: "出陣", col: "#f2e9d8" };
    syncUnits(true);
    M.t0 = BR.now(); M.last = M.t0;
    const loop = () => { const t = BR.now(); if (M.over || !alive(M.root)) { cleanup(); return; } step(Math.min(50, t - M.last) / 1000); M.last = t; draw(); M.raf = requestAnimationFrame(loop); };
    M.raf = requestAnimationFrame(loop);
    SFX.play("whoosh");
  }
  function cleanup() { if (!M) return; cancelAnimationFrame(M.raf); removeEventListener("resize", M.fit); document.removeEventListener("keydown", M.onKey); }
  // 画面に出す兵の数：40人までは1人ずつ。それより多いときは少しずつ間引き、隊列を広げて見せる（最大88人）
  const shown = n => n <= 40 ? n : Math.round(40 + (Math.min(n, 160) - 40) * .4);
  // 隊列：横長にならべる。人数がふえるほど1人は小さく、隊列は広く
  function layout(cnt) {
    const k = Math.max(.6, Math.min(1.1, Math.sqrt(20 / Math.max(1, cnt)))), cols = Math.max(1, Math.ceil(Math.sqrt(cnt * 1.5))), rows = Math.max(1, Math.ceil(cnt / cols)), dx = 26 * k, dy = 19 * k;
    return { k, hw: cols * dx / 2 + 8 * k, hh: (rows - 1) * dy / 2, at(i) { const r = Math.floor(i / cols), n = r === rows - 1 ? cnt - r * cols : cols; return [(i % cols - (n - 1) / 2) * dx + (n === cols && r % 2 ? dx * .25 : 0), (r - (rows - 1) / 2) * dy]; } };
  }
  function syncUnits(init) {
    const n = shown(Math.abs(M.x)), u = M.units, now = BR.now();
    while (u.length < n) u.push({ x: (Math.random() - .5) * 60, y: 40 + Math.random() * 20, born: init ? 0 : now + Math.random() * 220, ph: Math.random() * 6 });
    while (u.length > n) { const d = u.pop(); fall(M.ax + d.x * M.W / 390, M.ay + d.y * M.W / 390, M.x < 0 ? "kage" : "hei", 1); }
  }
  // 倒れた兵・鬼が飛んで消える
  function fall(x, y, kind, dir) { if (M.falls.length > 40) return; M.falls.push({ x, y, kind, t: BR.now(), vx: dir > 0 ? (Math.random() - .5) * 190 : (Math.random() < .5 ? -1 : 1) * (130 + Math.random() * 170), vy: dir > 0 ? -105 - Math.random() * 90 : -50 - Math.random() * 70, w: (Math.random() - .5) * 9 }); }
  function hitAt(x, y, r) { M.hits.push({ x, y, r, t: BR.now(), a: Math.random() * 3 }); }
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
      // まずぶつかり、それから数がへっていく（2秒くらい）。勝ち負けは兵と鬼の数だけで決まる
      const b = M.battle, now = BR.now(), W = M.W, H = M.H; if (now - b.t0 < 420) return;
      if (!b.met) { b.met = true; M.shake = now; SFX.play("clash"); hitAt(W / 2, frontY(), W * .2); }
      b.acc += dt * Math.max(6, Math.min(Math.abs(M.x), M.S.enemy) / 1.9);
      while (b.acc >= 1 && M.x > 0 && b.e > 0) { b.acc--; M.x--; b.e--; syncUnits(); const u = shown(b.e); if (u < b.u) { b.u = u; if (M.S.st !== STAGES) fall(W / 2 + (Math.random() - .5) * W * .34, frontY() - W * .04, "oni", -1); } }
      if (now - b.hit > 110) { b.hit = now; b.flash = now; hitAt(W / 2 + (Math.random() - .5) * W * .36, frontY() + (Math.random() - .5) * W * .08, W * (.05 + Math.random() * .05)); if (++b.n % 2) SFX.play("hit"); if (b.n % 3 === 0) { M.shake = now - 170; } }
      if (M.x <= 0 || b.e <= 0) { M.phase = "end"; const w = M.x > 0; M.win = w; b.end = now; M.shake = now; hitAt(W / 2, frontY(), W * .3); SFX.play("clash"); M.banner = { big: true, t: BR.now(), txt: w ? "勝鬨" : "敗走", col: w ? "#ffd98a" : "#ff8a74" }; setTimeout(() => finish(), 1500); }
    }
  }
  function passGate(g) {
    // まだどちらにも寄せていなければ、近い方（まん中なら右）
    const sd = M.px < -.02 ? -1 : M.px > .02 ? 1 : (M.side || 1);
    const take = sd < 0 ? g.L : g.R, other = sd < 0 ? g.R : g.L;
    const before = M.x, after = take.f(before), alt = other.f(before), good = after >= alt;
    M.x = after; M.gi++;
    M.picks.push({ x: before, take, other, after, alt, good });
    const now = BR.now();
    M.bump = now; M.flash = { t: now, good, sd };
    burst(sd, good);
    M.ring = { t: now, good }; if (good) SFX.play("don");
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
  const frontY = () => M.H * BY - (M.sab || 0) * .5 - M.W * .3;
  function startBattle() {
    M.phase = "battle"; M.battle = { e: M.S.enemy, acc: 0, t0: BR.now(), u: shown(M.S.enemy), hit: 0, n: 0 }; M.tx = 0;
    SFX.play("lvup");
    const ft = $("#kFt", M.root); if (ft) ft.style.opacity = "0"; M.banner = { t: BR.now(), txt: M.S.st === STAGES ? "大将戦" : "合戦", col: "#ffb4a2" };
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
    res.innerHTML = `<div class="gm-res-in"><div class="sk-rh${win ? " win" : ""}">${`<img src="img/games/${win ? "sk_hei_ao" : "sk_oni_aka"}.webp" alt="">`.repeat(3)}</div>
      <div class="gm-res-score">${win ? "勝利" : "敗走"}</div>
      <div class="sk-rst">${starHTML(stars)}</div>
      ${stars > prev && win ? '<div class="gm-newbest">星を更新</div>' : ""}
      <div class="gm-res-row"><div><b class="num">${M.picks.length - bad}</b><span>正しい門</span></div><div><b class="num">${bad}</b><span>まちがえた門</span></div><div><b class="num">${Math.max(0, Math.round(M.x))}</b><span>残った兵</span></div></div>
      ${wrong.length ? `<div class="gm-res-list sk-wl"><div class="k">まちがえた門</div>${wrong.map(p => { const hasX = /x/.test(p.take.s + p.other.s); return `<div class="sk-w"><div class="sk-wx">兵が ${num(p.x)} のとき${hasX ? `（x ＝ ${num(p.x)}）` : ""}</div><div class="sk-wr ng"><span>選んだ門</span><b>${esc(p.take.s)}</b><em>${num(p.after)}</em></div><div class="sk-wr ok"><span>得な門</span><b>${esc(p.other.s)}</b><em>${num(p.alt)}</em></div><p>${esc(WHY[p.other.t] || WHY[p.take.t] || "")}</p></div>`; }).join("")}</div>` : ""}
      <div class="gm-res-btns"><button class="btn dark" id="rBack">もどる</button><button class="btn" id="rAgain"><span class="sheen"></span>${win && S.st < STAGES ? "つぎの陣へ" : "もう一度"}</button></div></div>`;
    M.root.classList.add("over"); M.root.appendChild(res);
    $("#rBack", res).onclick = () => BR.go("sushiki");
    $("#rAgain", res).onclick = () => { const nx = win && S.st < STAGES ? S.st + 1 : S.st; start(M.root.parentElement, S.ch, nx); };
    SFX.play(win ? "fanfare" : "chord"); 
  }

  /* ---------- 絵 ---------- */
  // sk_bg：朱雀大路（消失点は 横0.5・縦0.553）／sk_mon：門（額の中心は 横0.5・縦0.34、額の幅は門の0.36）／sk_hei・sk_oni：兵と鬼
  const IMG = {};
  function loadImgs() {
    if (IMG.ready) return;
    IMG.ready = true;
    ["sk_far", "sk_road", "sk_gate", "sk_hei_ao", "sk_hei_kage", "sk_oni_aka", "sk_boss"].forEach(n => { const im = new Image(); im.onload = () => { IMG[n] = im; if (n === "sk_boss") IMG.bossW = tint(im, "rgba(255,240,215,.6)"); }; im.src = `img/games/${n}.webp`; });
  }
  // 打たれた瞬間の大将（白く光らせる）
  function tint(im, col) { const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d"); x.drawImage(im, 0, 0); x.globalCompositeOperation = "source-atop"; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; }

  /* ---------- 描く（絵がまだ読めていなければ図形で） ---------- */
  const FONT = '"BRMincho",serif';
  function draw() {
    const c = M.ctx, W = M.W, H = M.H, now = BR.now();
    c.setTransform(M.dpr, 0, 0, M.dpr, 0, 0);
    let sx = 0; if (M.shake && !M.calm && now - M.shake < 300) sx = Math.sin(now / 18) * 7 * (1 - (now - M.shake) / 300);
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
    // 両わきの灯りはおさえ、門と兵の通る道だけをほんのり明るく
    const rx = W * (.5 - RW); [[0, rx * 1.25], [W, W - rx * 1.25]].forEach(([a, b]) => { const g = c.createLinearGradient(a, 0, b, 0); g.addColorStop(0, "rgba(5,7,18,.86)"); g.addColorStop(.72, "rgba(5,7,18,.7)"); g.addColorStop(1, "rgba(5,7,18,0)"); c.fillStyle = g; c.fillRect(Math.min(a, b) - 10, hy, Math.abs(b - a) + 10, H - hy); });
    c.globalCompositeOperation = "lighter"; const lg = c.createRadialGradient(W / 2, H * .56, 0, W / 2, H * .56, W * .62); lg.addColorStop(0, "rgba(92,104,128,.42)"); lg.addColorStop(1, "rgba(92,104,128,0)"); c.fillStyle = lg; c.fillRect(rx, hy, W - rx * 2, H - hy); c.globalCompositeOperation = "source-over";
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
    const fight = M.phase === "battle" || M.phase === "end", met = fight ? Math.min(1, (now - M.battle.t0) / 420) : 0;
    if (M.enemyZ < ZF) drawArmy(c, W, H, Math.max(90, M.enemyZ) - 40 * met * met, 0, fight ? M.battle.e : M.S.enemy, true);
    // 門の式は大きな札で。兵や鬼にかくれないよう、門より後にかく
    gs.forEach(g => { c.globalAlpha = Math.max(0, Math.min(1, (ZG - g.z) / 300)); [-1, 1].forEach(ln => drawBoard(c, W, H, g.z, ln, ln < 0 ? g.L : g.R, g === ng && sdNow === ln)); c.globalAlpha = 1; });
    // くぐった門の側が光る
    if (M.flash && now - M.flash.t < 500) { const k = 1 - (now - M.flash.t) / 500; const gr = c.createLinearGradient(M.flash.sd < 0 ? 0 : W, 0, W / 2, 0); gr.addColorStop(0, M.flash.good ? `rgba(255,205,110,${.45 * k})` : `rgba(230,40,40,${.55 * k})`); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(0, 0, W, H); }
    // 勢いがあるときは軍の足もとが金に光る
    if (M.streak >= 2 && M.phase !== "end") { const o = proj(W, H, 0, M.px), r = W * .3, gl = c.createRadialGradient(o.x, o.y, 0, o.x, o.y, r); const a = Math.min(.45, .15 * M.streak) * (.8 + .2 * Math.sin(now / 160)); gl.addColorStop(0, `rgba(255,205,110,${a})`); gl.addColorStop(1, "rgba(255,205,110,0)"); c.fillStyle = gl; c.fillRect(o.x - r, o.y - r * .6, r * 2, r * 1.2); }
    drawRing(c, W, now);
    // 自分の軍勢
    drawArmy(c, W, H, 0, M.px, M.x, false);
    // くぐった門は手前へ流れて消える（軍が門を通りぬける感じ）
    M.S.gates.forEach((g, i) => { if (i < M.gi && g.z > -70) { c.globalAlpha = Math.max(0, Math.min(.8, (g.z + 70) / 90)); [-1, 1].forEach(ln => drawGate(c, W, H, 0, ln, ln < 0 ? g.L : g.R, false)); c.globalAlpha = 1; } });
    drawFalls(c, W, now); drawHits(c, now); drawParts(c);
    LATE.splice(0).forEach(f => f());
    // 門をくぐったときの数の変化：兵のすぐ上に出す
    M.pops = M.pops.filter(o => now - o.t < 1250);
    const tx = Math.max(W * .29, Math.min(W * .71, M.ax)), ty = M.top - W * .085;
    const alphaOf = (k, a) => k < a ? 1 : 1 - (k - a) / (1 - a);
    c.textAlign = "center"; c.textBaseline = "middle";
    M.pops.forEach((o, i) => {
      if (i < M.pops.length - 1) return;
      const k = (now - o.t) / 1250, pop = 1 + .4 * Math.max(0, 1 - k * 7);
      c.globalAlpha = alphaOf(k, .78);
      const t = `${num(o.from)} → ${num(o.to)}`; c.font = `900 ${Math.round(W * .1 * pop)}px ${FONT}`; const tw = c.measureText(t).width, f = Math.min(1, (W - 24) / tw), hw = tw * f / 2 + 10; if (f < 1) c.font = `900 ${Math.floor(W * .1 * pop * f)}px ${FONT}`;
      c.fillStyle = o.good ? "#ffe08a" : "#ff8d78"; outline(c, t, Math.max(hw, Math.min(W - hw, tx)), ty, 7);
      c.globalAlpha = 1;
    });
    // まちがえたら一言、つづけて正しければ勢い
    const tag = (txt, k, bg, fg) => { c.globalAlpha = Math.min(1, k * 8) * alphaOf(k, .8); c.font = `800 ${Math.round(W * .046)}px ${FONT}`; const tw = c.measureText(txt).width + 26, th = W * .082, y = ty - W * .112; c.fillStyle = bg; rr(c, tx - tw / 2, y - th / 2, tw, th, th / 2); c.fill(); c.fillStyle = fg; c.fillText(txt, tx, y + 1); c.globalAlpha = 1; };
    if (M.msg && now - M.msg.t < 1500) tag(M.msg.txt, (now - M.msg.t) / 1500, "rgba(96,14,14,.95)", "#ffe3da");
    else if (M.bonus && now > M.bonus.t && now - M.bonus.t < 1200) tag(M.bonus.txt, (now - M.bonus.t) / 1200, "#f0c25a", "#2a1705");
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
    const bt = M.battle, lose = M.phase === "end" && M.win ? Math.min(1, (BR.now() - bt.end) / 900) : 0; if (lose >= 1) return;
    const o = proj(W, H, z, 0), s = o.s * W / 390, now = BR.now(), full = M.S.enemy, k = Math.max(0, n) / full;
    const spr = IMG.sk_boss || IMG.sk_oni_aka, hh = (150 + 90 * k) * s * (1 + .03 * Math.sin(now / 160)), ww = spr ? hh * spr.width / spr.height : hh * .6;
    const gl = c.createRadialGradient(o.x, o.y - hh * .5, 0, o.x, o.y - hh * .5, hh * .8); gl.addColorStop(0, "rgba(220,40,30,.45)"); gl.addColorStop(1, "rgba(220,40,30,0)"); c.fillStyle = gl; c.fillRect(o.x - hh, o.y - hh * 1.4, hh * 2, hh * 1.6);
    if (spr) { const lit = bt && bt.flash && now - bt.flash < 60 && IMG.bossW; c.save(); c.globalAlpha = 1 - lose * lose; c.translate(o.x, o.y); if (lose) c.rotate(-.9 * lose * lose); c.drawImage(lit || spr, -ww / 2, -hh - (lit ? 5 : 0), ww, hh); c.restore(); if (lose) return; } else { c.fillStyle = "#3a0d10"; c.fillRect(o.x - ww / 2, o.y - hh, ww, hh); }
    const fs = Math.max(15, 26 * s), ly = o.y - hh - fs * 1.6, bw = Math.max(120, 200 * s);
    c.font = `800 ${fs}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#ffb4a2"; outline(c, `鬼の大将 ${Math.max(0, n)}`, o.x, ly, 5);
    c.fillStyle = "rgba(20,4,6,.85)"; rr(c, o.x - bw / 2, ly + fs * .75, bw, 9, 4); c.fill(); c.fillStyle = "#e0402e"; rr(c, o.x - bw / 2, ly + fs * .75, bw * k, 9, 4); c.fill();
  }
  // 門：sk_gate（朱塗りの楼門・黒漆の額）。額は 横0.5・縦0.41、内側の幅0.32。くぐる所は 横0.29〜0.71・縦0.55〜1
  let GE = 1;
  const easeBack = t => { const c1 = 1.5; return t >= 1 ? 1 : 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  function drawGate(c, W, H, z, ln, op, sel) {
    const o = proj(W, H, z, ln), s = o.s * GE, x = o.x, y = o.y, now = BR.now();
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
    if (im) { c.drawImage(im, x - gw / 2, y - gh, gw, gh); c.shadowBlur = 0; const a0 = c.globalAlpha; c.globalCompositeOperation = "lighter"; c.globalAlpha = a0 * (sel ? .34 : .16); c.drawImage(im, x - gw / 2, y - gh, gw, gh); c.globalCompositeOperation = "source-over"; c.globalAlpha = a0; }
    c.shadowBlur = 0;
    c.restore();
  }
  // 式の札：紙の色に墨の字。遠くでも読める大きさにする（いちばん遠くで22px、近くで34px）
  function drawBoard(c, W, H, z, ln, op, sel) {
    const o = proj(W, H, z, ln), u = W / 390, gh = W * .4 * o.s * .665; if (o.y < 0) return;
    let fs = (4 + 30 * o.s) * u; const mx = W * .385; c.font = `800 ${fs}px ${FONT}`; let tw = c.measureText(op.s).width;
    if (tw > mx - 14 * u) { fs *= (mx - 14 * u) / tw; c.font = `800 ${fs}px ${FONT}`; tw = c.measureText(op.s).width; }
    const w = Math.max(tw + 20 * u, 62 * u * o.s + 14 * u), bw = Math.min(mx, w), bh = Math.max(fs * 1.45, 30 * u), x = o.x - bw / 2, y = o.y - gh * .8 - bh;
    c.save();
    c.shadowColor = sel ? "rgba(255,205,95,.95)" : "rgba(0,0,0,.6)"; c.shadowBlur = (sel ? 20 : 8) * u;
    const g = c.createLinearGradient(0, y, 0, y + bh); g.addColorStop(0, sel ? "#fffbea" : "#eee2c4"); g.addColorStop(1, sel ? "#ffe9ae" : "#d6c69c"); c.fillStyle = g; rr(c, x, y, bw, bh, 5 * u); c.fill(); c.shadowBlur = 0;
    c.fillStyle = "#b3321f"; c.fillRect(x + 3 * u, y + 2 * u, bw - 6 * u, 3 * u);
    c.strokeStyle = sel ? "#ffc340" : "#94713a"; c.lineWidth = (sel ? 3.5 : 1.6) * u; rr(c, x, y, bw, bh, 5 * u); c.stroke();
    c.fillStyle = "#1a1009"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(op.s, o.x, y + bh / 2 + 2.5 * u);
    c.restore();
  }
  /* ---------- 演出：粒・道のり・大きな文字 ---------- */
  // くぐった瞬間、兵の足もとから輪が広がる
  function drawRing(c, W, now) {
    const r = M.ring; if (!r) return; const k = (now - r.t) / 520; if (k > 1) { M.ring = null; return; }
    c.save(); c.globalAlpha = (1 - k) * .9; c.strokeStyle = r.good ? "#ffd772" : "#ff5a40"; c.lineWidth = W * .022 * (1 - k) + 1; c.beginPath(); c.ellipse(M.ax, M.ay + W * .04, W * (.1 + .34 * k), W * (.05 + .15 * k), 0, 0, 7); c.stroke(); c.restore();
  }
  const KIND = { hei: "sk_hei_ao", kage: "sk_hei_kage", oni: "sk_oni_aka" };
  function drawFalls(c, W, now) {
    M.falls = M.falls.filter(f => now - f.t < 760);
    M.falls.forEach(f => { const t = (now - f.t) / 1000, k = t / .76, im = IMG[KIND[f.kind]], u = W / 390, h = 44 * u; if (!im) return; c.save(); c.globalAlpha = 1 - k * k; c.translate(f.x + f.vx * t * u, f.y + (f.vy * t + 430 * t * t) * u); c.rotate(M.calm ? 0 : f.w * t); c.drawImage(im, -h * im.width / im.height / 2, -h * .8, h * im.width / im.height, h); c.restore(); });
  }
  // ぶつかった所の光：白い星形
  function drawHits(c, now) {
    M.hits = M.hits.filter(h => now - h.t < 200); if (!M.hits.length) return;
    c.save(); c.globalCompositeOperation = "lighter";
    M.hits.forEach(h => { const k = (now - h.t) / 200, r = h.r * (.5 + .7 * k); c.save(); c.translate(h.x, h.y); c.rotate(h.a); c.globalAlpha = 1 - k; c.fillStyle = "#ffe9b0"; c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, q = i % 2 ? r * .28 : r * (i % 4 ? .7 : 1); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(0, 0, r * .26, 0, 7); c.fill(); c.restore(); });
    c.restore();
  }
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
    const ein = Math.min(1, k / .18), sc = 1.5 - .5 * (1 - Math.pow(1 - ein, 3)), a = k < .75 ? ein : (1 - k) / .25, cy = b.big ? H * .33 : H * .115, bz = b.big ? .17 : .115, bb = b.big ? .13 : .085;
    c.save(); c.globalAlpha = a;
    const band = c.createLinearGradient(0, 0, W, 0); band.addColorStop(0, "rgba(6,6,12,0)"); band.addColorStop(.2, "rgba(6,6,12,.78)"); band.addColorStop(.8, "rgba(6,6,12,.78)"); band.addColorStop(1, "rgba(6,6,12,0)");
    c.fillStyle = band; c.fillRect(0, cy - W * bb, W, W * bb * 2);
    c.strokeStyle = "rgba(201,162,74,.7)"; c.lineWidth = 1.5; [-1, 1].forEach(d => { c.beginPath(); c.moveTo(W * .15, cy + d * W * bb); c.lineTo(W * .85, cy + d * W * bb); c.stroke(); });
    c.translate(W / 2, cy); c.scale(sc, sc); c.font = `900 ${Math.round(W * bz)}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillStyle = b.col; c.shadowColor = "rgba(0,0,0,.8)"; c.shadowBlur = 16; c.fillText(b.txt, 0, W * .01);
    c.restore();
  }
  const LATE = [];   // 数の札。兵や粒をかいたあとにまとめてかく
  function drawArmy(c, W, H, z, ln, n, enemy) {
    if (enemy && M.S.st === STAGES) return drawBoss(c, W, H, z, n);
    const o = proj(W, H, z, ln), s = (enemy ? .62 + .38 * o.s : 1) * (W / 390), now = BR.now(), fight = M.phase === "battle", won = M.phase === "end" && (enemy ? !M.win : M.win);
    const cnt = enemy ? shown(Math.max(0, n)) : M.units.length, negA = !enemy && n < 0, F = layout(cnt), im = IMG[enemy ? "sk_oni_aka" : negA ? "sk_hei_kage" : "sk_hei_ao"];
    // 自分の軍は画面からはみ出さないように
    if (!enemy) { const hw = F.hw * s + 6; o.x = Math.max(hw, Math.min(W - hw, o.x)); if (M.battle) o.y -= W * .035 * Math.min(1, (now - M.battle.t0) / 420); M.ax = o.x; M.ay = o.y; }
    // 足もとの光（味方は青、鬼は赤）
    const gw = (F.hw + 26) * s, gg = c.createRadialGradient(0, 0, 0, 0, 0, gw); gg.addColorStop(0, enemy ? "rgba(255,60,30,.42)" : negA ? "rgba(150,90,220,.4)" : "rgba(80,160,255,.42)"); gg.addColorStop(1, "rgba(0,0,0,0)");
    if (cnt) { c.save(); c.translate(o.x, o.y + 8 * s); c.scale(1, .5); c.fillStyle = gg; c.fillRect(-gw, -gw, gw * 2, gw * 2); c.restore(); }
    for (let i = 0; i < cnt; i++) {
      const [lx, ly] = F.at(i); let px = lx, py = ly, b = 1, ph = i * 1.7;
      if (!enemy) { const u = M.units[i]; ph = u.ph; if (u.born > now) continue; u.x += (lx - u.x) * .16; u.y += (ly - u.y) * .16; px = u.x; py = u.y; b = u.born ? Math.min(1, (now - u.born) / 260) : 1; }
      const hop = won ? Math.abs(Math.sin(now / 150 + ph)) * 13 : fight ? Math.abs(Math.sin(now / 62 + ph)) * 6 : Math.abs(Math.sin(now / 105 + ph)) * 3.2;
      const h = 62 * F.k * s * (b < 1 ? .4 + .9 * b - .3 * b * b : 1), X = o.x + px * s, Y = o.y + py * s;
      c.fillStyle = "rgba(0,0,0,.4)"; c.beginPath(); c.ellipse(X, Y, h * .2, h * .07, 0, 0, 7); c.fill();
      if (im) { const w = h * im.width / im.height; c.drawImage(im, X - w / 2, Y + h * .05 - h - hop * F.k * s, w, h); }
      else { c.fillStyle = enemy ? "#d8402a" : negA ? "#7a5a9a" : "#3d7fd0"; c.fillRect(X - h * .13, Y - h * .7 - hop, h * .26, h * .7); }
    }
    // 軍の上の数（くぐった直後は大きく弾む）
    const spread = F.hh * s, top = o.y - spread - 62 * F.k * s; if (!enemy) M.top = top;
    const bump = !enemy && M.bump ? Math.max(0, 1 - (now - M.bump) / 350) : 0;
    const fs = (enemy ? Math.max(20, 30 * s) : 34 * Math.min(1.25, W / 390)) * (1 + .45 * bump);
    // 自分の数は軍の足もと（門の額と重ならないように）、鬼の数は頭の上
    const ly = enemy ? top - fs * .8 : o.y + spread + 12 * s + fs * .75; if (enemy && !n) return;
    LATE.push(() => {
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
    });
  }

  /* ---------- つなぐ ---------- */
  BR.SCREENS.sushiki = {
    html: intro,
    bind(r) { loadImgs(); $("#gx", r).onclick = () => BR.go("games", null, { back: true }); $$(".sk-sb,.sk-go", r).forEach(b => b.onclick = () => { SFX.unlock && SFX.unlock(); SFX.play("pick"); start(r, +b.dataset.c, +b.dataset.s); }); }
  };
  window.Games3 = { makeStage, OP, POOL, WHY, RULE, STAGES, get M() { return M; }, pick: lane => { if (M) { M.tx = lane; M.side = lane; } } };
})();
