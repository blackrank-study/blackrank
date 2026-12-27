/* 先に覚える：めくるカードと一覧。いまは不規則動詞だけ。ほかの遊びも DECKS に足せば使える */
(function () {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width="22" height="22"><path d="M15 5l-7 7 7 7"/></svg>';

  /* ---------- 不規則動詞：変わり方の似た仲間 ---------- */
  // h 大きな分け方・nm 仲間の名前・tip 覚え方・w 入る語（原形）
  const VG = [
    { h: "3つとも同じ", nm: "変わらない", tip: "3つとも形が変わらない。read だけは、過去形と過去分詞を「レッド」と読む。", w: "cut put set let hit hurt read shut cost spread quit upset broadcast" },
    { h: "過去分詞が、もとの形にもどる", nm: "come の仲間", tip: "過去形だけ変わって、過去分詞はもとの形にもどる。", w: "come become overcome run" },
    { h: "過去形と過去分詞が同じ", nm: "ought・aught になる", tip: "どちらも ought か aught で終わる。読み方は両方とも「オート」。", w: "buy bring think fight seek catch teach" },
    { nm: "最後の d が t になる", tip: "最後の d を t に変えるだけ。", w: "send spend lend build bend" },
    { nm: "短い「エ」と、最後の t", tip: "ee や ea が短い「エ」の音になり、最後が t になる。", w: "feel keep sleep sweep weep leave mean deal" },
    { nm: "短い「エ」になる", tip: "ee や ea の長い音が、短い「エ」の音になる。flee だけは最後に d もつく。", w: "meet feed lead bleed flee" },
    { nm: "まん中が u になる", tip: "まん中が u に変わる。won だけは o と書くけれど、同じ「ア」の音。", w: "win dig hang stick strike swing spin" },
    { nm: "最後が d になる", tip: "過去形も過去分詞も、最後が d で終わる。", w: "have make say pay lay tell sell hear find hold stand understand" },
    { nm: "1つずつ覚える", tip: "まとまった決まりがない6語。1つずつ覚えよう。", w: "sit lose shoot light slide shine" },
    { h: "3つともちがう", nm: "i → a → u", tip: "まん中の字が i、a、u の順に変わる。", w: "sing swim drink begin ring sink shrink" },
    { nm: "ew になり、n がつく", tip: "過去形は ew で終わる。過去分詞は最後に n がつく。", w: "know grow throw blow fly draw withdraw" },
    { nm: "o が入り、n がつく", tip: "過去形に o が入る。過去分詞はその形に n や en がつく。", w: "speak break steal choose wake freeze get forget wear tear" },
    { nm: "o になり、i にもどる", tip: "過去形は o。過去分詞は i にもどって en がつく。", w: "write drive ride rise" },
    { nm: "もとの形に n がつく", tip: "過去分詞は、もとの形に n や en をつけた形。", w: "see eat give forgive take shake mistake fall forbid" },
    { nm: "1つずつ覚える", tip: "まとまった決まりがない7語。1つずつ覚えよう。", w: "be do go show hide bite lie" }
  ];
  // 読み（原形 過去形 過去分詞）。のばす「オウ」と、th・v の音はできるだけ近いカタカナで書く
  const YM = {
    cut: "カット カット カット", put: "プット プット プット", set: "セット セット セット", let: "レット レット レット", hit: "ヒット ヒット ヒット", hurt: "ハート ハート ハート", read: "リード レッド レッド", shut: "シャット シャット シャット", cost: "コスト コスト コスト", spread: "スプレッド スプレッド スプレッド", quit: "クウィット クウィット クウィット", upset: "アプセット アプセット アプセット", broadcast: "ブロードキャスト ブロードキャスト ブロードキャスト",
    come: "カム ケイム カム", become: "ビカム ビケイム ビカム", overcome: "オウヴァカム オウヴァケイム オウヴァカム", run: "ラン ラン ラン",
    buy: "バイ ボート ボート", bring: "ブリング ブロート ブロート", think: "スィンク ソート ソート", fight: "ファイト フォート フォート", seek: "スィーク ソート ソート", catch: "キャッチ コート コート", teach: "ティーチ トート トート",
    send: "センド セント セント", spend: "スペンド スペント スペント", lend: "レンド レント レント", build: "ビルド ビルト ビルト", bend: "ベンド ベント ベント",
    feel: "フィール フェルト フェルト", keep: "キープ ケプト ケプト", sleep: "スリープ スレプト スレプト", sweep: "スウィープ スウェプト スウェプト", weep: "ウィープ ウェプト ウェプト", leave: "リーヴ レフト レフト", mean: "ミーン メント メント", deal: "ディール デルト デルト",
    meet: "ミート メット メット", feed: "フィード フェッド フェッド", lead: "リード レッド レッド", bleed: "ブリード ブレッド ブレッド", flee: "フリー フレッド フレッド",
    win: "ウィン ワン ワン", dig: "ディグ ダグ ダグ", hang: "ハング ハング ハング", stick: "スティック スタック スタック", strike: "ストライク ストラック ストラック", swing: "スウィング スワング スワング", spin: "スピン スパン スパン",
    have: "ハヴ ハッド ハッド", make: "メイク メイド メイド", say: "セイ セッド セッド", pay: "ペイ ペイド ペイド", lay: "レイ レイド レイド", tell: "テル トウルド トウルド", sell: "セル ソウルド ソウルド", hear: "ヒア ハード ハード", find: "ファインド ファウンド ファウンド", hold: "ホウルド ヘルド ヘルド", stand: "スタンド ストゥッド ストゥッド", understand: "アンダスタンド アンダストゥッド アンダストゥッド",
    sit: "スィット サット サット", lose: "ルーズ ロスト ロスト", shoot: "シュート ショット ショット", light: "ライト リット リット", slide: "スライド スリッド スリッド", shine: "シャイン ショウン ショウン",
    sing: "スィング サング サング", swim: "スウィム スワム スワム", drink: "ドリンク ドランク ドランク", begin: "ビギン ビギャン ビガン", ring: "リング ラング ラング", sink: "スィンク サンク サンク", shrink: "シュリンク シュランク シュランク",
    know: "ノウ ニュー ノウン", grow: "グロウ グルー グロウン", throw: "スロウ スルー スロウン", blow: "ブロウ ブルー ブロウン", fly: "フライ フルー フロウン", draw: "ドロー ドルー ドローン", withdraw: "ウィズドロー ウィズドルー ウィズドローン",
    speak: "スピーク スポウク スポウクン", break: "ブレイク ブロウク ブロウクン", steal: "スティール ストウル ストウルン", choose: "チューズ チョウズ チョウズン", wake: "ウェイク ウォウク ウォウクン", freeze: "フリーズ フロウズ フロウズン", get: "ゲット ゴット ゴトゥン", forget: "フォゲット フォゴット フォゴトゥン", wear: "ウェア ウォー ウォーン", tear: "テア トー トーン",
    write: "ライト ロウト リトゥン", drive: "ドライヴ ドロウヴ ドリヴン", ride: "ライド ロウド リドゥン", rise: "ライズ ロウズ リズン",
    see: "スィー ソー スィーン", eat: "イート エイト イートゥン", give: "ギヴ ゲイヴ ギヴン", forgive: "フォギヴ フォゲイヴ フォギヴン", take: "テイク トゥック テイクン", shake: "シェイク シュック シェイクン", mistake: "ミステイク ミストゥック ミステイクン", fall: "フォール フェル フォールン", forbid: "フォビッド フォベイド フォビドゥン",
    be: "ビー ワズ ビーン", do: "ドゥー ディッド ダン", go: "ゴウ ウェント ゴーン", show: "ショウ ショウド ショウン", hide: "ハイド ヒッド ヒドゥン", bite: "バイト ビット ビトゥン", lie: "ライ レイ レイン"
  };
  const yom = v => (YM[v[0]] || "").split(" "), ym = (v, i) => { const y = yom(v)[i]; return y ? `<u>${y}</u>` : ""; };
  const NOTE = { be: "主語が you・複数なら過去形は were（ワー）", lie: "「うそをつく」の lie は lied・lied（どちらもライド）", get: "過去分詞は got（ゴット）も使う" };
  // カタカナにすると、べつの語と同じに見えるもの（読みを消したときは出さない）
  const OTO = {
    buy: "bought の「ボー」は、口を大きくあけてのばす。boat（船）は「ボウト」で、べつの音。", catch: "caught の「コー」は、口を大きくあけてのばす。coat（上着）は「コウト」で、べつの音。",
    think: "th は、舌の先を上の歯に軽くあてて出す音。sink（沈む）の s とはちがう。", throw: "th は、舌の先を上の歯に軽くあてて出す音。slow（おそい）の s とはちがう。",
    hurt: "口をあまりあけずに「アー」とのばす。heart（心）とはちがう音。", hear: "heard は、口をあまりあけずに「アー」とのばす。hard（かたい）とはちがう音。"
  };
  // カタカナでは同じでも、つづりと音がちがう語
  const same = v => { const y = yom(v); return [[0, 1], [1, 2]].some(([a, b]) => y[a] && y[a] === y[b] && v[a] !== v[b]); };
  const AU = "読みは同じ字でも、a は「エ」に近い「ア」、u は短い「ア」。";
  const note = v => { return (NOTE[v[0]] || v[4] ? `<p>${NOTE[v[0]] || v[4]}</p>` : "") + (same(v) || OTO[v[0]] ? `<p class="au">${OTO[v[0]] || AU}</p>` : ""); };
  // もとの形から変わったところに色をつける
  const mark = (b, t) => { let i = 0; while (i < b.length && b[i] === t[i]) i++; return b === t ? esc(t) : esc(t.slice(0, i)) + `<em>${esc(t.slice(i))}</em>`; };
  const DECKS = {
    verb: () => {
      const by = {}; MON.VERBS.forEach(v => by[v[0]] = v);
      const groups = VG.map(g => ({ ...g, items: g.w.split(" ").map(w => by[w]).filter(Boolean) }));
      // どの仲間にも入っていない語があれば、最後にまとめる（語を足したときのため）
      const has = new Set(groups.flatMap(g => g.items)), rest = MON.VERBS.filter(v => !has.has(v));
      if (rest.length) groups.push({ h: "そのほか", nm: "あとから入った語", tip: "1つずつ覚えよう。", items: rest });
      const s = Store.s.games.verb = Store.s.games.verb || { best: 0, plays: 0, miss: {} }; s.known = s.known || {};
      return {
        ttl: "不規則動詞を覚える", yomi: true, unit: "語", known: s.known, groups, key: v => v[0],
        ex: g => g.items[0].slice(0, 3).join("・"),
        front: v => `<div class="ob-w">${ym(v, 0)}${v[0]}</div><div class="ob-m">${esc(v[3])}</div><div class="ob-a"><span>過去形<b>？</b></span><span>過去分詞<b>？</b></span></div>`,
        back: v => `<div class="ob-w s"><span>${ym(v, 0)}${v[0]}</span><small>${esc(v[3])}</small></div><div class="ob-rr${Math.max(v[1].length, v[2].length) > 8 ? " l" : ""}"><div class="ob-r"><small>過去形</small><b>${ym(v, 1)}${mark(v[0], v[1])}</b></div><div class="ob-r"><small>過去分詞</small><b>${ym(v, 2)}${mark(v[0], v[2])}</b></div></div>${note(v)}`,
        head: "<span>もとの形</span><span>過去形</span><span>過去分詞</span>",
        row: v => `<b>${ym(v, 0)}${v[0]}<small>${esc(v[3])}</small></b><i>${ym(v, 1)}${mark(v[0], v[1])}</i><i>${ym(v, 2)}${mark(v[0], v[2])}</i>${note(v)}`,
        play: (scr, items) => Games.verbStart(scr, items)
      };
    }
  };

  let D = null, scr = null, id = "";
  const cnt = g => g.items.filter(v => D.known[D.key(v)]).length;
  const top = (t, right) => `<div class="gm-top"><button class="gm-x" id="gx" aria-label="もどる">${BACK}<span>もどる</span></button><div class="gm-ttl">${t}</div>${right || ""}</div>`;
  // 読みを出すか消すか。えらんだほうを覚えておく
  const yOn = () => Store.s.set.yomi !== false;
  const yBtn = c => D.yomi ? `<button class="${c}" id="oY" aria-pressed="${yOn()}">${yOn() ? "読みを消す" : "読みを出す"}</button>` : "";
  const yBind = () => { const b = $("#oY", scr); if (b) b.onclick = () => { Store.s.set.yomi = !yOn(); Store.save(); SFX.play("tap"); $(".ob", scr).classList.toggle("noy", !yOn()); b.setAttribute("aria-pressed", yOn()); b.textContent = yOn() ? "読みを消す" : "読みを出す"; }; };
  const show = (html, back) => { scr.innerHTML = `<div class="gm ob${yOn() ? "" : " noy"}">${html}</div>`; scrollTo(0, 0); $("#gx", scr).onclick = () => { SFX.play("tap"); back(); }; };

  /* 仲間をえらぶ */
  function home() {
    const all = D.groups.reduce((a, g) => a + g.items.length, 0), ok = D.groups.reduce((a, g) => a + cnt(g), 0);
    show(`${top(D.ttl)}
      <p class="ob-lead">変わり方の似た仲間ごとに覚えよう。</p>
      <div class="ob-bar"><i style="width:${ok / all * 100}%"></i></div><div class="ob-sum">覚えた <b>${ok}</b> / ${all}${D.unit}</div>
      <button class="btn dark ob-all" id="oAll">一覧を見る</button>
      ${D.groups.map((g, i) => `${g.h ? `<h2 class="fc-h2">${g.h}</h2>` : ""}<button class="ob-g${cnt(g) === g.items.length ? " done" : ""}" data-i="${i}"><span class="n">${g.nm}</span><span class="x">${D.ex(g)}</span><span class="c">${cnt(g) === g.items.length ? "覚えた" : `${cnt(g)} / ${g.items.length}`}</span></button>`).join("")}`,
      () => BR.go(id));
    $("#oAll", scr).onclick = () => { SFX.play("pick"); list(D.groups, home); };
    $$(".ob-g", scr).forEach(b => b.onclick = () => { SFX.play("pick"); list([D.groups[+b.dataset.i]], home); });
  }

  /* 一覧。「答えをかくす」と、行を押したときだけ見える */
  function list(gs, back) {
    const one = gs.length === 1;
    show(`${top(one ? gs[0].nm : "一覧")}
      ${one ? `<p class="ob-tip">${gs[0].tip}</p><button class="btn ob-go" id="oGo"><span>カードで覚える</span></button>` : ""}
      <div class="ob-2"><button class="btn dark ob-hide" id="oHide" aria-pressed="false">答えをかくす</button>${yBtn("btn dark ob-hide")}</div>
      ${gs.map(g => `${one ? "" : `<h2 class="fc-h2">${g.nm}</h2>`}<div class="ob-t"><div class="hd">${D.head}</div>${g.items.map(v => `<button class="${D.known[D.key(v)] ? "ok" : ""}">${D.row(v)}</button>`).join("")}</div>`).join("")}`, back);
    yBind(); const root = $(".ob", scr);
    $("#oHide", scr).onclick = e => { const on = root.classList.toggle("hid"); SFX.play("tap"); e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "答えを見せる" : "答えをかくす"; $$(".ob-t button", scr).forEach(b => b.classList.remove("see")); };
    $$(".ob-t button", scr).forEach(b => b.onclick = () => { if (root.classList.contains("hid")) { b.classList.toggle("see"); SFX.play("key"); } });
    if (one) $("#oGo", scr).onclick = () => { SFX.play("pick"); cards(gs[0]); };
  }

  /* めくるカード。「まだ」にした語は、あとでもう一度出る */
  function cards(g) {
    const left = g.items.filter(v => !D.known[D.key(v)]), q = (left.length ? left : g.items).slice(), N = q.length; let ok = 0, open = false;
    const quit = () => list([g], home);
    show(`${top(g.nm, '<div class="gm-qn num" id="oN"></div>')}<div class="ob-bar"><i id="oB"></i></div><p class="ob-tip s">${g.tip}</p>
      <div class="ob-cw"><button class="ob-c" id="oC" aria-label="カードをめくる"><span class="f"></span><span class="b"></span></button>${yBtn("ob-y")}</div>
      <div class="ob-ft" id="oF"></div>`, quit);
    const C = $("#oC", scr), F = $("#oF", scr);
    const paint = () => {
      open = false; const v = q[0];
      $("#oN", scr).textContent = `のこり ${q.length}${D.unit}`; $("#oB", scr).style.width = ok / N * 100 + "%";
      C.classList.remove("open", "in"); void C.offsetWidth; C.classList.add("in");
      $(".f", C).innerHTML = D.front(v) + '<div class="ob-h">答えを思いうかべてから、押してめくる</div>'; $(".b", C).innerHTML = "";
      F.innerHTML = '<button class="btn" id="oO"><span>めくる</span></button>'; $("#oO", F).onclick = flip;
    };
    const flip = () => {
      if (open) return; open = true; SFX.play("whoosh"); $(".b", C).innerHTML = D.back(q[0]); C.classList.add("open");
      F.innerHTML = '<button class="btn dark" id="oNo">まだ</button><button class="btn" id="oYes"><span>覚えた</span></button>';
      $("#oNo", F).onclick = () => next(false); $("#oYes", F).onclick = () => next(true);
    };
    const next = yes => {
      const v = q.shift(), k = D.key(v);
      if (yes) { D.known[k] = 1; ok++; SFX.play("ok"); } else { delete D.known[k]; q.push(v); SFX.play("tap"); }
      Store.save(); if (q.length) paint(); else done();
    };
    const done = () => {
      SFX.play("ordDone");
      const i = D.groups.indexOf(g), nx = D.groups.find((x, j) => j > i && cnt(x) < x.items.length) || D.groups.find(x => cnt(x) < x.items.length);
      show(`${top(g.nm)}<div class="ob-done"><div class="ob-seal">覚</div><h2>${g.items.length}${D.unit}、覚えた</h2><p>忘れないうちに、遊んで確かめよう。<br>いま覚えた${D.unit}が先に出ます。</p>
        <button class="btn" id="oP"><span>遊んで確かめる</span></button>${nx ? `<button class="btn dark" id="oX"><span>次の仲間へ<small>${nx.nm}</small></span></button>` : ""}<button class="lk" id="oL">一覧を見る</button></div>`, home);
      $("#oP", scr).onclick = () => { SFX.unlock && SFX.unlock(); SFX.play("pick"); D.play(scr, g.items); };
      if (nx) $("#oX", scr).onclick = () => { SFX.play("pick"); list([nx], home); };
      $("#oL", scr).onclick = quit;
    };
    C.onclick = flip; yBind(); paint();
  }
  window.Oboe = { DECKS, VG, open(screen, name) { scr = screen; id = name; D = DECKS[name](); home(); } };
})();
