/* 勉強ゲーム その1
   不規則動詞の活用練習・年表ならべ・五重塔のぼり・書き取りタイムアタック・敬語のまちがい探し
   問題は js/mondai.js と data/ にある */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = n => Number(n).toLocaleString("ja-JP");
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const G = () => { const s = Store.s; s.games = s.games || {}; s.games.verb = s.games.verb || { best: 0, plays: 0, miss: {} }; s.games.emaki = s.games.emaki || { best: {}, plays: 0, miss: {} }; return s.games; };
  const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width="22" height="22"><path d="M15 5l-7 7 7 7"/></svg>';
  const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" width="22" height="22"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const alive = el => el && document.body.contains(el);

  /* ---------- データ：不規則動詞（中学で出るもの） ---------- */
  // [原形, 過去形, 過去分詞, 意味, 注]
  const { VERBS, BASIC, EV, KG } = window.MON;
  const vType = v => v[1] === v[0] && v[2] === v[0] ? "AAA" : v[2] === v[0] ? "ABA" : v[1] === v[2] ? "ABB" : "ABC";
  const TYPE_NM = { ABC: "A-B-C 型：原形・過去形・過去分詞が3つともちがう形", ABB: "A-B-B 型：過去形と過去分詞が同じ形", ABA: "A-B-A 型：過去分詞が原形と同じ形にもどる", AAA: "A-A-A 型：3つとも同じ形" };

  /* ---------- データ：年表カード ---------- */
  // y:年 n:出来事 h:表のひとこと（年は書かない） w:だれの（vs で対立） d:裏の説明 e:巻
  const ERAS = [
    { id: "ko", nm: "古代", ds: "奴国の金印〜壇ノ浦", img: "era_ko" },
    { id: "chu", nm: "中世", ds: "鎌倉〜戦国・関ヶ原", img: "era_chu" },
    { id: "kin", nm: "近世", ds: "江戸幕府〜大政奉還", img: "era_kin" },
    { id: "kn", nm: "近代・現代", ds: "明治維新〜現代", img: "era_kn" },
    { id: "all", nm: "全時代", ds: "時代をまたいで並べる", img: "heijo" }
  ];
  const ROUNDS = 5, PER = 4;
  const KN = ["〇", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

  /* ---------- 活用一閃 ---------- */
  let V = null;
  function verbIntro() {
    const g = G();
    const w = (t, on) => `<span class="fc-w">${[...t].map((c, i) => `<i class="${i ? (i < on ? "" : "no") : "h"}">${i < on ? c : ""}</i>`).join("")}</span>`;
    return BR.face({ id: "verb", cls: "vb-intro", ttl: "不規則動詞の活用練習",
      pic: `<img class="fc-mm" src="img/games/tsukimaru_ken.webp" alt="" width="560" height="512"><div class="fc-vb"><div class="b">go<small>行く</small></div><small>過去形</small>${w("went", 4)}<small>過去分詞</small>${w("gone", 2)}</div>`,
      lead: "過去形と過去分詞を打とう。3分で何語できる？",
      go: BR.goBtn('id="vStart"'), sub: '<button class="btn dark fc-sub" id="vOboe"><span>先に覚える<small>カードと一覧</small></span></button>', best: g.verb.plays ? `自己ベスト <b>${fmt(g.verb.best)}点</b>　${g.verb.plays}回あそんだ` : "",
      how: ["動詞の原形と意味が出ます。その<b>過去形</b>と<b>過去分詞</b>を、下のキーで打ちます。", "どちらも<b>最初の1文字</b>は、金色で見えています。2文字目から打ちます。", "まちがった文字は入らず、マスが朱色にふるえます。", "続けて正しく答えると<b>「連」</b>がふえて、1語の点が多くなります。", "わからないときは<b>「もう1文字」</b>で次の文字が見えます（連は半分になります）。<b>「とばす」</b>なら、答えを見て次へ進みます。"],
      note: "まちがえた語は最後に一覧で出ます。次に遊ぶとき、多めに出ます。" });
  }
  function verbOrder() {
    const miss = G().verb.miss, all = shuffle(VERBS.slice());
    const weak = all.filter(v => miss[v[0]] > 0).slice(0, 6);
    const rest = all.filter(v => !weak.includes(v));
    const head = shuffle(weak.concat(rest.splice(0, 12 - weak.length)));
    return head.concat(rest);
  }
  function verbPlayHTML() {
    return `<div class="gm vb">
      <div class="gm-top"><button class="gm-x" id="gx" data-quit aria-label="やめる">${X}<span>やめる</span></button><div class="vb-bar" aria-hidden="true"><i><b class="vb-ember"></b></i></div><div class="vb-secw"><small>のこり</small><span class="vb-sec num">3:00</span></div></div>
      <div class="vb-head"><div><div class="k en gm-kick">SCORE</div><div class="num vb-score">0</div></div><img class="vb-mm" src="img/games/tsukimaru_ken.webp" alt="" width="560" height="512"><div class="vb-combo"><div class="n">0</div><div class="k">連</div></div></div>
      <div class="vb-card" id="vCard"></div>
      <div class="vb-hints"><button class="vb-hb" id="vHint">もう1文字<small>連が半分</small></button><button class="vb-hb" id="vType">変わり方<small id="vTypeS">A-B-C など</small></button><button class="vb-hb skip" id="vSkip">とばす<small>答えを見て次へ</small></button></div>
      <div class="vb-log" id="vLog"></div>
      <div class="vb-kb" id="vKb">${["qwertyuiop", "asdfghjkl", "_zxcvbnm<"].map(r => `<div class="vb-kr">${[...r].map(c => c === "_" ? '<button class="vb-k w" data-k="pass">とばす</button>' : c === "<" ? '<button class="vb-k w" data-k="bs" aria-label="1文字もどす">もどす</button>' : `<button class="vb-k" data-k="${c}">${c}</button>`).join("")}</div>`).join("")}</div>
      <div class="vb-count" id="vCount"></div>
    </div>`;
  }
  function vPaint() {
    const c = V.cur, el = $("#vCard", V.root); if (!el) return;
    const row = (k, lab) => {
      const a = c.v[k + 1], t = c.t[k];
      return `<div class="vb-lab">${lab}</div><div class="vb-word${k === c.slot ? " on" : ""}${c.done[k] ? " done" : ""}" data-s="${k}">${[...a].map((ch, i) => {
        const has = i < t.length, cls = !has ? (i === t.length && k === c.slot ? "cur" : "") : (c.src[k][i] === "g" ? "h" : c.src[k][i] === "x" ? "pass" : "ok");
        return `<i class="vb-ch ${cls}" data-i="${i}">${has ? t[i] : ""}</i>`;
      }).join("")}</div>`;
    };
    el.innerHTML = `<div class="vb-jp">${esc(c.v[3])}</div><div class="vb-base en">${c.v[0]}</div>
      <div class="vb-slots">${row(0, "過去形")}${row(1, "過去分詞")}</div>${c.showType ? `<div class="vb-type">${TYPE_NM[vType(c.v)]}</div>` : ""}${c.v[4] && (c.done[1] || c.passed) ? `<div class="vb-note">${esc(c.v[4])}</div>` : ""}`;
    const words = $$(".vb-word", el);
    // 長い語は1マスを小さく
    words.forEach(w => { const n = w.children.length; w.style.setProperty("--cw", Math.min(38, Math.floor(270 / n) - 5) + "px"); });
  }
  function vNext() {
    const v = V.list[V.idx++ % V.list.length];
    V.cur = { v, slot: 0, t: [v[1][0], v[2][0]], src: [["g"], ["g"]], done: [false, false], miss: false, hint: false, showType: false, passed: false };
    $("#vTypeS", V.root).textContent = "A-B-C など";
    vPaint();
    const cd = $("#vCard", V.root); cd.classList.remove("in"); void cd.offsetWidth; cd.classList.add("in");
  }
  function vHud() {
    $(".vb-score", V.root).textContent = fmt(V.score);
    const cn = $(".vb-combo .n", V.root); cn.textContent = V.combo;
    $(".vb-combo", V.root).classList.toggle("hot", V.combo >= 3);
  }
  function vBump(sel) { const e = $(sel, V.root); if (!e) return; e.classList.remove("bump"); void e.offsetWidth; e.classList.add("bump"); }
  function vKey(ch) {
    if (!V || V.over || !V.cur || V.lockT) return;
    const c = V.cur, k = c.slot, a = c.v[k + 1];
    if (ch === "pass") return vPass();
    if (ch === "bs") return; // 合っている字しか入らないので、もどすは見た目だけ（誤タップの安心用）
    const need = a[c.t[k].length];
    if (ch === need) {
      c.t[k] += ch; c.src[k].push("u");
      SFX.play("key");
      vPaint();
      const cell = $(`.vb-word[data-s="${k}"] .vb-ch[data-i="${c.t[k].length - 1}"]`, V.root); if (cell) cell.classList.add("pop");
      if (c.t[k] === a) vWordDone(k);
    } else {
      SFX.play("ng"); c.miss = true;
      if (V.combo) { V.combo = 0; vHud(); }
      const cell = $(`.vb-word[data-s="${k}"] .vb-ch.cur`, V.root);
      if (cell) { cell.textContent = ch; cell.classList.add("bad"); setTimeout(() => { if (cell.isConnected) { cell.textContent = ""; cell.classList.remove("bad"); } }, 260); }
      V.wrongKeys++;
    }
  }
  function vWordDone(k) {
    const c = V.cur; c.done[k] = true;
    if (k === 0) { c.slot = 1; SFX.play("pick"); vPaint(); if (c.t[1] === c.v[2]) vWordDone(1); return; }
    // 1枚クリア
    V.cleared++;
    const clean = !c.miss && !c.hint;
    if (clean) V.combo++; else if (c.miss) V.combo = 0;
    const pts = c.hint ? 40 : 100 + Math.min(V.combo, 10) * 20;
    V.score += pts;
    V.done.push({ v: c.v, ok: clean });
    if (!clean) V.missed.add(c.v[0]); else V.good.add(c.v[0]);
    SFX.play(clean ? "combo" : "ok", clean ? V.combo : 0);
    vHud(); vBump(".vb-combo .n");
    vPaint();
    const cd = $("#vCard", V.root); cd.classList.add("clear");
    if (clean) vBump(".vb-mm");
    const r = cd.getBoundingClientRect();
    if (clean && window.BR && BR.sparks) BR.sparks(r.left + r.width / 2, r.top + r.height / 2, V.combo >= 5 ? "var(--gold)" : "var(--ok)", 10 + Math.min(V.combo, 10));
    vFloat("+" + pts, r);
    vLog(c.v, clean);
    V.lockT = setTimeout(() => { V.lockT = 0; if (!V.over && alive(V.root)) { cd.classList.remove("clear"); vNext(); } }, 380);
  }
  function vFloat(txt, r) {
    const f = document.createElement("div"); f.className = "vb-float num"; f.textContent = txt;
    f.style.left = (r.left + r.width - 70) + "px"; f.style.top = (r.top + 14) + "px";
    document.body.appendChild(f); setTimeout(() => f.remove(), 800);
  }
  function vLog(v, ok) {
    const lg = $("#vLog", V.root); if (!lg) return;
    V.log.unshift(`<div class="${ok ? "" : "ng"}"><span class="en">${v[0]} · ${v[1]} · ${v[2]}</span>${ok ? "" : '<small>もう一度</small>'}</div>`);
    V.log = V.log.slice(0, 3); lg.innerHTML = V.log.join("");
  }
  function vHint() {
    if (!V || V.over || V.lockT) return;
    const c = V.cur, k = c.slot, a = c.v[k + 1];
    c.t[k] += a[c.t[k].length]; c.src[k].push("g"); c.hint = true;
    V.combo = Math.floor(V.combo / 2); V.hints++; vHud();
    SFX.play("hint"); vPaint();
    if (c.t[k] === a) vWordDone(k);
  }
  function vShowType() {
    if (!V || V.over || V.lockT) return;
    const c = V.cur; if (c.showType) return;
    c.showType = true; SFX.play("pick"); $("#vTypeS", V.root).textContent = vType(c.v).split("").join("-"); vPaint();
  }
  function vPass() {
    if (!V || V.over || V.lockT || !V.cur || V.cur.passed) return;
    const c = V.cur; c.passed = true;
    for (const k of [0, 1]) { const a = c.v[k + 1]; while (c.t[k].length < a.length) { c.t[k] += a[c.t[k].length]; c.src[k].push("x"); } }
    V.combo = 0; V.missed.add(c.v[0]); V.done.push({ v: c.v, ok: false }); vHud(); vLog(c.v, false);
    SFX.play("ng"); vPaint();
    $("#vCard", V.root).classList.add("passed");
    V.lockT = setTimeout(() => { V.lockT = 0; if (!V.over && alive(V.root)) { $("#vCard", V.root).classList.remove("passed"); vNext(); } }, 1100);
  }
  function vTick() {
    if (!V || V.over) return;
    if (!alive(V.root)) { vStop(); return; }
    const left = Math.max(0, V.end - BR.now()), s = Math.ceil(left / 1000);
    const bar = $(".vb-bar i", V.root); bar.style.transform = `scaleX(${left / V.dur})`;
    const sec = $(".vb-sec", V.root);
    const ts = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; if (sec.textContent !== ts) { sec.textContent = ts; if (s <= 10 && s > 0) { SFX.play("key"); vBump(".vb-sec"); } }
    V.root.classList.toggle("hurry", s <= 10);
    if (left <= 0) return vOver();
    V.raf = requestAnimationFrame(vTick);
  }
  function vStop() { if (!V) return; V.over = true; cancelAnimationFrame(V.raf); clearTimeout(V.lockT); document.removeEventListener("keydown", V.onKey); }
  function vOver() {
    vStop();
    const g = G(), best = g.verb.best, newBest = V.score > best;
    g.verb.plays++;
    if (newBest) g.verb.best = V.score;
    V.missed.forEach(w => g.verb.miss[w] = (g.verb.miss[w] || 0) + 1);
    V.good.forEach(w => { if (g.verb.miss[w]) { g.verb.miss[w]--; if (!g.verb.miss[w]) delete g.verb.miss[w]; } });
    Store.save();
    Store.log("game", { g: "verb", score: V.score, n: V.cleared, miss: V.missed.size, hints: V.hints });
    SFX.play("whoosh");
    const r = V.root, miss = V.done.filter(d => !d.ok);
    r.classList.add("over");
    const res = document.createElement("div"); res.className = "gm-res";
    res.innerHTML = `<div class="gm-res-in">
      <img class="gm-res-mm" src="img/games/tsukimaru_ken.webp" alt="" width="560" height="512"><div class="rs-k">不規則動詞の結果</div>
      <div class="gm-res-score num"><span class="rs-n"><b id="vRes">0</b><small>点</small></span></div>
      ${newBest ? '<div class="gm-newbest">自己ベスト更新</div>' : `<div class="gm-res-sub">自己ベスト ${fmt(Math.max(best, V.score))}</div>`}
      <p class="rs-say">${V.cleared}語を完成。まちがえずにできたのは${V.done.filter(d => d.ok).length}語${V.hints ? `、ヒントは${V.hints}回` : ""}。</p>
      ${miss.length ? `<div class="gm-res-list"><div class="k">もう一度見ておく</div>${miss.slice(0, 8).map(d => `<div><span class="en">${d.v[0]} · <b>${d.v[1]}</b> · <b>${d.v[2]}</b></span><small>${esc(d.v[3])}</small></div>`).join("")}</div>` : ""}
      <div class="gm-res-btns"><button class="btn dark" id="vBack">都の地図へ</button><button class="btn" id="vAgain"><span class="sheen"></span>もう一度</button></div></div>`;
    r.appendChild(res);
    if (window.BR && BR.countUp) BR.countUp($("#vRes", res), V.score, 900, true); else $("#vRes", res).textContent = fmt(V.score);
    if (newBest) setTimeout(() => { SFX.play("fanfare"); const b = $(".gm-newbest", res); if (b) { const q = b.getBoundingClientRect(); BR.sparks && BR.sparks(q.left + q.width / 2, q.top, "var(--gold)", 26); } }, 950);
    $("#vBack", res).onclick = () => BR.go("games");
    $("#vAgain", res).onclick = () => verbStart(r.parentElement);
  }
  function verbStart(screen, first) {
    screen.innerHTML = verbPlayHTML(); window.scrollTo(0, 0); 
    const root = screen.firstElementChild;
    V = { root, list: first ? shuffle(first.slice()).concat(verbOrder().filter(v => !first.includes(v))) : verbOrder(), idx: 0, score: 0, combo: 0, cleared: 0, hints: 0, wrongKeys: 0, done: [], missed: new Set(), good: new Set(), log: [], dur: 180000, over: false, lockT: 0 };
    $("#gx", root).onclick = () => { vStop(); BR.go("games"); };
    $$(".vb-k", root).forEach(b => {
      b.addEventListener("pointerdown", e => { e.preventDefault(); b.classList.add("press"); vKey(b.dataset.k); });
      ["pointerup", "pointerleave", "pointercancel"].forEach(ev => b.addEventListener(ev, () => b.classList.remove("press")));
    });
    $("#vHint", root).onclick = vHint;
    $("#vType", root).onclick = vShowType;
    $("#vSkip", root).onclick = vPass;
    V.onKey = e => { if (!alive(root)) return vStop(); const k = e.key.toLowerCase(); if (/^[a-z]$/.test(k)) { e.preventDefault(); vKey(k); } else if (k === "enter") vPass(); };
    // はじめる前に 3・2・1
    const cnt = $("#vCount", root); let n = 3;
    V.lockT = 1;
    const step = () => {
      if (!alive(root)) return;
      if (n === 0) { cnt.remove(); V.lockT = 0; V.end = BR.now() + V.dur; document.addEventListener("keydown", V.onKey); V.raf = requestAnimationFrame(vTick); return; }
      cnt.innerHTML = `<b class="num">${n}</b>`; SFX.play("ord", 3 - n); n--; setTimeout(step, 600);
    };
    vNext(); step();
  }

  /* ---------- 時代絵巻 ---------- */
  let E = null;
  const CH = innerHeight < 620 ? 84 : innerHeight < 720 ? 94 : 112, GAP = innerHeight < 620 ? 6 : innerHeight < 720 ? 10 : 14; // カードの高さとすき間
  function emakiPick() {
    const g = G();
    const card = e => { const n = e.id === "all" ? EV.length : EV.filter(x => x.e === e.id).length, b = g.emaki.best[e.id];
      return `<button class="em-era" data-era="${e.id}">${e.img ? `<i class="em-era-img" style="background-image:url(img/games/${e.img}.webp)"></i>` : ""}<div class="grow"><div class="nm">${e.nm}</div><div class="ds">${e.ds}</div></div><div class="gm-best"><span>最高</span><b class="num">${b == null ? "-" : b}<small>/${ROUNDS * PER}</small></b></div></button>`; };
    return BR.face({ id: "emaki", cls: "em-pick", ttl: "年表ならべ",
      pic: `<div class="fc-ax"><span>古い</span><i></i><span>新しい</span></div><div class="fc-cds">${["大化の改新", "平城京に都をうつす", "平安京に都をうつす", "鎌倉幕府ができる"].map(t => `<b>${t}</b>`).join("")}</div>`,
      lead: "古い出来事が上になるように、4枚を並べよう。",
      go: BR.goBtn('data-era="ko"', "古代"),
      how: ["歴史の出来事が書かれたカードが4枚出ます。古い順に上から並ぶように、指で動かします。", "並べたら「確定して裏返す」を押します。裏に年号と、だれの出来事かが書いてあります。", "合っていれば緑の「正」、ちがえば朱の「誤」が押されて、正しくは何番目かが出ます。", `これを${ROUNDS}回くり返します（全部で${ROUNDS * PER}枚）。`],
      h2: "時代をえらぶ", more: `<div class="em-eras">${ERAS.map(card).join("")}</div>` });
  }
  const yr = y => y < 0 ? "前" + -y : y;   // 紀元前
  function emPickRound(era) {
    const pool = (era === "all" ? EV : EV.filter(x => x.e === era)).slice().sort((a, b) => a.y - b.y);
    const miss = G().emaki.miss;
    // 近い年の出来事どうしで出す（全時代は少し広く）。まちがえたものを入れやすく
    // 年がとても近い出来事は、いっしょに出さない
    const win = { all: 48, kn: 30, kin: 26, chu: 22, ko: 21 }[era];   // 年の広がりが前と同じくらいになる枚数
    for (let tries = 0; tries < 60; tries++) {
      const near = tries < 40 ? 4 : 1;
      const weak = pool.filter(x => miss[x.n] && !E.used.has(x.n));
      const anchor = weak.length && Math.random() < .5 ? weak[Math.floor(Math.random() * weak.length)] : pool[Math.floor(Math.random() * pool.length)];
      const ai = pool.indexOf(anchor), lo = Math.max(0, Math.min(ai - Math.floor(win / 2), pool.length - win));
      const cand = shuffle(pool.slice(lo, lo + win).filter(x => x !== anchor && !E.used.has(x.n)));
      const pick = [anchor];
      for (const c of cand) { if (pick.length >= PER) break; if (!pick.some(p => Math.abs(p.y - c.y) < near)) pick.push(c); }
      if (pick.length === PER && !E.used.has(anchor.n)) { pick.forEach(p => E.used.add(p.n)); let order = shuffle(pick.slice()); for (let k = 0; k < 6 && order.every((p, i) => p === pick.slice().sort((a, b) => a.y - b.y)[i]); k++) order = shuffle(order); return order; }
    }
    E.used.clear(); return emPickRound(era);
  }
  const whoHTML = w => w.map(x => x === "vs" ? '<span class="em-vs">vs</span>' : `<span class="em-who">${esc(x)}</span>`).join("");
  function emakiPlayHTML() {
    return `<div class="gm em">
      <div class="gm-top"><button class="gm-x" id="gx" data-quit aria-label="やめる">${X}<span>やめる</span></button><div><div class="gm-kj">${ERAS.find(e => e.id === E.era).nm}</div><div class="gm-ttl">年表ならべ</div></div><span class="em-prog" id="eProg"></span></div>
      <div class="em-inst" id="eInst">古い出来事が上になるように、カードを指で動かして並べかえる</div>
      <div class="em-stage" id="eStage" style="height:${PER * (CH + GAP) - GAP}px"><div class="em-axis"><span class="o">古い</span><span class="n">新しい</span></div></div>
      <div class="em-foot" id="eFoot"><button class="btn" id="eGo"><span class="sheen"></span>確定して裏返す</button></div>
    </div>`;
  }
  function emRound() {
    E.cards = emPickRound(E.era); E.phase = "order";
    $("#eProg", E.root).innerHTML = `第${KN[E.round + 1]}巻<small> / ${KN[ROUNDS]}</small>`;
    $("#eInst", E.root).textContent = "古い出来事が上になるように、カードを指で動かして並べかえる";
    const st = $("#eStage", E.root);
    $$(".em-card,.em-gap,.em-dot", st).forEach(x => x.remove());
    E.cards.forEach((c, i) => {
      const d = document.createElement("div");
      d.className = "em-card"; d.dataset.n = c.n;
      d.innerHTML = `<div class="em-in"><div class="em-f"><i class="em-cord"></i><div><div class="em-nm">${esc(c.n)}</div><div class="em-h">${esc(c.h)}</div></div></div>
        <div class="em-b"><div class="em-yr"><b class="num">${yr(c.y)}</b><span class="em-nm2">${esc(c.n)}</span><i class="em-mk"></i></div><div class="em-ws">${whoHTML(c.w)}</div><p>${esc(c.d)}</p></div></div>`;
      d.style.transform = `translateY(${i * (CH + GAP) + 30}px)`; d.style.opacity = "0";
      st.appendChild(d); c.el = d;
      const dot = document.createElement("i"); dot.className = "em-dot"; dot.style.top = (i * (CH + GAP) + CH / 2 - 6) + "px"; st.appendChild(dot);
      setTimeout(() => { d.style.transition = ""; d.style.opacity = ""; emPlace(); SFX.play("ord", i); }, 80 + i * 90);
      emDrag(d);
    });
    $("#eFoot", E.root).innerHTML = '<button class="btn" id="eGo"><span class="sheen"></span>確定して裏返す</button>';
    $("#eGo", E.root).onclick = emReveal;
  }
  function emPlace(skip) { E.cards.forEach((c, i) => { if (c.el !== skip) c.el.style.transform = `translateY(${i * (CH + GAP)}px)`; }); }
  function emDrag(el) {
    let sy = 0, oy = 0, on = false, id = null;
    el.addEventListener("pointerdown", e => {
      if (E.phase !== "order") return;
      on = true; id = e.pointerId; el.setPointerCapture(id);
      const i = E.cards.findIndex(c => c.el === el); oy = i * (CH + GAP); sy = e.clientY;
      el.classList.add("drag"); SFX.play("pick");
      el.style.transform = `translateY(${oy}px) scale(1.04) rotate(-1.2deg)`;
    });
    el.addEventListener("pointermove", e => {
      if (!on) return;
      const max = (E.cards.length - 1) * (CH + GAP), y = Math.max(-10, Math.min(max + 10, oy + e.clientY - sy));
      el.style.transform = `translateY(${y}px) scale(1.04) rotate(-1.2deg)`;
      const from = E.cards.findIndex(c => c.el === el), to = Math.max(0, Math.min(E.cards.length - 1, Math.round(y / (CH + GAP))));
      if (to !== from) { const [c] = E.cards.splice(from, 1); E.cards.splice(to, 0, c); emPlace(el); SFX.play("tap"); }
    });
    const up = () => { if (!on) return; on = false; el.classList.remove("drag"); emPlace(); SFX.play("ord", E.cards.findIndex(c => c.el === el)); };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  }
  function emReveal() {
    if (E.phase !== "order") return;
    E.phase = "flip";
    $("#eFoot", E.root).innerHTML = "";
    const right = E.cards.slice().sort((a, b) => a.y - b.y);
    let ok = 0;
    E.cards.forEach((c, i) => {
      c.ok = right[i] === c; if (c.ok) ok++;
     
      if (!c.ok) { const w = document.createElement("div"); w.className = "em-was"; w.textContent = `正しくは${KN[right.indexOf(c) + 1]}番目`; c.el.appendChild(w); }
      setTimeout(() => {
        if (!alive(E.root)) return;
        c.el.classList.add("flip", c.ok ? "ok" : "ng");
        $(".em-mk", c.el).textContent = c.ok ? "正" : "誤";
        SFX.play(c.ok ? "ord" : "tap", i + 2);
      }, 150 + i * 300);
    });
    const tEnd = 150 + E.cards.length * 300 + 350;
    setTimeout(() => {
      if (!alive(E.root)) return;
      const perfect = ok === E.cards.length;
      E.score += ok; E.log.push({ cards: right, ok });
      right.forEach(c => { const m = G().emaki.miss; if (!c.ok) m[c.n] = (m[c.n] || 0) + 1; else if (m[c.n]) { m[c.n]--; if (!m[c.n]) delete m[c.n]; } });
      const last = E.round + 1 >= ROUNDS;
      const next = () => { if (last) emOver(); else { E.round++; emRound(); } };
      const nextBtn = `<button class="btn" id="eNext"><span class="sheen"></span>${last ? "結果を見る" : "つぎの4枚"}</button>`;
      if (perfect) {
        emGaps(); SFX.play("ordDone"); const r = $("#eStage", E.root).getBoundingClientRect(); BR.sparks && BR.sparks(r.left + r.width / 2, r.top + 40, "var(--gold)", 22);
        $("#eInst", E.root).innerHTML = '<b class="gold">4枚とも正しい</b>　年と「だれの」を読んでおこう';
        $("#eFoot", E.root).innerHTML = nextBtn;
      } else {
        // まずは自分が置いた順のまま。年を見くらべてから「正しい順に並べる」で動かす
        $("#eInst", E.root).innerHTML = `<b>${ok} / ${E.cards.length}</b>　あなたが置いた順のまま。朱色の札は場所がちがう。年を見くらべよう`;
        $("#eFoot", E.root).innerHTML = `<div class="em-btns"><button class="btn dark" id="eFix">正しい順にする</button>${nextBtn}</div>`;
        $("#eFix", E.root).onclick = () => {
          E.cards = right; emPlace(); SFX.play("whoosh");
          $$(".em-was", E.root).forEach(x => x.parentNode.removeChild(x));
          right.forEach(c => { if (!c.ok) { c.el.classList.add("fixed"); $(".em-mk", c.el).textContent = "直"; } });
          setTimeout(() => { if (alive(E.root)) emGaps(); }, 450);
          $("#eInst", E.root).innerHTML = `<b>${ok} / ${E.cards.length}</b>　正しい順に並べなおした。朱色の札の年をもう一度見ておこう`;
          const f = $("#eFix", E.root); if (f) f.style.display = "none";
        };
      }
      $("#eNext", E.root).onclick = next;
    }, tEnd);
  }
  function emGaps() {
    const st = $("#eStage", E.root);
    for (let i = 0; i < E.cards.length - 1; i++) {
      const g = document.createElement("div"); g.className = "em-gap";
      const d = E.cards[i + 1].y - E.cards[i].y;
      g.textContent = `${d}年後`; g.style.top = ((i + 1) * (CH + GAP) - GAP / 2 - 9) + "px"; g.style.animationDelay = (i * 0.08) + "s";
      st.appendChild(g);
    }
  }
  function emOver() {
    const g = G(), b = g.emaki.best[E.era], newBest = b == null || E.score > b;
    g.emaki.plays++; if (newBest) g.emaki.best[E.era] = E.score;
    Store.save();
    Store.log("game", { g: "emaki", era: E.era, score: E.score, n: ROUNDS * PER });
    const wrong = [];
    E.log.forEach(l => l.cards.forEach(c => { if (!c.ok) wrong.push(c); }));
    const r = E.root;
    r.classList.add("over");
    const res = document.createElement("div"); res.className = "gm-res";
    res.innerHTML = `<div class="gm-res-in">
      ${BR.resPic("emaki")}<div class="rs-k">年表ならべ　${ERAS.find(e => e.id === E.era).nm}</div>
      <div class="gm-res-score num">${BR.resNum(`${ROUNDS * PER}枚中`, 0, "枚 正しい", "eRes")}</div>
      ${newBest && E.score > 0 ? '<div class="gm-newbest">自己ベスト更新</div>' : `<div class="gm-res-sub">自己ベスト ${Math.max(b || 0, E.score)}枚</div>`}
      ${wrong.length ? `<div class="gm-res-list"><div class="k">まちがえた出来事</div>${wrong.sort((a, b2) => a.y - b2.y).slice(0, 8).map(c => `<div><span><b class="num gold">${yr(c.y)}</b>　${esc(c.n)}</span><small>${esc(c.w.filter(x => x !== "vs").slice(0, 2).join("・"))}</small></div>`).join("")}</div>` : '<div class="gm-res-sub" style="margin-top:14px">全部正しい順に並べられた</div>'}
      <div class="gm-res-btns"><button class="btn dark" id="eBack">時代をえらぶ</button><button class="btn" id="eAgain"><span class="sheen"></span>もう一度</button></div></div>`;
    r.appendChild(res);
    if (BR.countUp) BR.countUp($("#eRes", res), E.score, 700, true); else $("#eRes", res).textContent = E.score;
    if (newBest && E.score > 0) setTimeout(() => SFX.play("fanfare"), 800);
    $("#eBack", res).onclick = () => BR.go("emaki");
    $("#eAgain", res).onclick = () => emStart(r.parentElement, E.era);
  }
  function emStart(screen, era) {
    E = { era, round: 0, score: 0, log: [], used: new Set(), phase: "order" };
    screen.innerHTML = emakiPlayHTML(); window.scrollTo(0, 0); 
    E.root = screen.firstElementChild;
    $("#gx", E.root).onclick = () => BR.go("emaki");
    emRound();
  }

  /* ---------- 共通：タイマー表示 ---------- */
  const fmtT = ms => { const s = Math.max(0, ms) / 1000, m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, "0")}`; };
  const SJ = { soc: "社会", kanken: "漢字", eng: "英語", jpn: "国語", math: "数学", sci: "理科" };
  const unitOf = id => Engine.data.units.find(u => u.id === id) || {};
  const G2 = () => { const g = G(); g.pagoda = g.pagoda || { best: {}, plays: 0 }; g.kakita = g.kakita || { best: 0, plays: 0, miss: {} }; g.keigo = g.keigo || { best: 0, plays: 0, miss: {} }; return g; };

  /* ---------- 五重塔のぼり ---------- */
  // 全教科の4択（基本・標準）。10階まで登るタイム。まちがえると1階下がる
  const TOP = 10;
  const IMG = { hakase: true, pagoda: true, kaki: true, keigo: true }; // 絵が届いたら true
  let P = null;
  function pgPool(sj) {
    return Engine.data.questions.filter(q => {
      if (!q.c || q.ans == null || q.c.length !== 4 || q.au || q.ps || q.fig || q.ord || q.pk || q.wr || !(q.lv <= 2)) return false;
      const u = unitOf(q.unit); if (u.status !== "open") return false;
      if (String(q.t).replace(/<[^>]+>/g, "").length > 90) return false;
      return sj === "all" || u.subject === sj;
    });
  }
  const PG_MODES = [["all", "全教科"], ["soc", "社会"], ["eng", "英語"], ["jpn", "国語"], ["kanken", "漢字"], ["sci", "理科"], ["math", "数学"]];
  function pagodaIntro() {
    const g = G2();
    return BR.face({ id: "pagoda", cls: "pg-intro", ttl: "五重塔のぼり",
      pic: '<img class="fc-mm" src="img/games/tsukimaru_jump.webp" alt="" width="520" height="476"><div class="fc-pg"><b class="ok">正解　1階のぼる</b><b class="no">まちがい　1階おりる</b></div>',
      lead: "4択に答えて、10階のてっぺんまで登ろう。",
      go: BR.goBtn('data-pg="all"', "全教科"), best: g.pagoda.best.all ? `自己ベスト <b>${fmtT(g.pagoda.best.all)}</b>` : "",
      how: ["基本の問題が4択で出ます。正解すると1階上がり、まちがえると1階下がります。", "10階のてっぺんに着いたらゴールです。かかった時間が記録になります。", "まちがえなければ、10問で登れます。"],
      h2: "教科をえらぶ", more: `<div class="pg-modes">${PG_MODES.map(([id, nm]) => { const n = pgPool(id).length, b = g.pagoda.best[id]; return n >= 20 && id !== "all" ? `<button class="pg-mode" data-pg="${id}"><b>${nm}</b><small>${b ? "最高 " + fmtT(b) : "記録なし"}</small></button>` : ""; }).join("")}</div>` });
  }
  // 塔の絵（img/games/pg_to.webp）と、窓の場所 [左, 上, 幅, 高さ]（%）。屋根1つに窓が2つ＝2階ぶん。1階から10階の順
  const PG_W = [[34.1, 83.2, 9.4, 2.9], [56.3, 83.2, 9.4, 2.9], [36, 69.5, 8.3, 3.2], [55.7, 69.5, 8.3, 3.2], [37.2, 56.8, 7.2, 3], [55.3, 56.8, 7.2, 3], [38.5, 44.4, 6.6, 2.9], [54.8, 44.4, 6.8, 2.9], [39.1, 32.2, 6.3, 2.7], [54.8, 32.2, 6.3, 2.7]];
  const pgTower = () => `<div class="pg-tower"><img src="img/games/pg_to.webp" alt="" width="510" height="960">${PG_W.map((w, i) => `<i data-f="${i + 1}" style="left:${w[0]}%;top:${w[1]}%;width:${w[2]}%;height:${w[3]}%"></i>`).join("")}</div>`;
  function pagodaPlayHTML() {
    return `<div class="gm pg">
      <div class="gm-top"><button class="gm-x" id="gx" data-quit aria-label="やめる">${X}<span>やめる</span></button><div><div class="gm-kj">${PG_MODES.find(m => m[0] === P.sj)[1]}</div><div class="gm-ttl">五重塔のぼり</div></div><div class="pg-time" id="pTime">0:00.0</div></div>
      <div class="pg-main"><div class="pg-left" id="pTower">${pgTower()}<img class="pg-mm" id="pMM" src="img/games/tsukimaru_jump.webp" alt="" width="520" height="476"></div>
        <div class="pg-right"><div class="pg-floor"><b id="pF">0</b><span>階 / ${TOP}階</span></div><div class="pg-miss" id="pMiss"></div></div></div>
      <div class="pg-q" id="pQ"></div>
    </div>`;
  }
  function pgNext() {
    if (!P.pool.length) P.pool = shuffle(pgPool(P.sj).filter(q => !P.seen.has(q.id)));
    const q = P.pool.pop(); P.seen.add(q.id); P.cur = q; P.lock = false;
    const u = unitOf(q.unit), order = shuffle([0, 1, 2, 3]);
    P.order = order;
    $("#pQ", P.root).innerHTML = `<div class="pg-qt"><div class="pg-sj">${esc(SJ[u.subject] || "")}・${esc(String(u.name || "").split("　")[0])}</div><div class="pg-t">${q.t}</div></div>
      <div class="pg-cs">${order.map((i, k) => `<button class="pg-c" data-i="${i}"><span class="lt">${"ABCD"[k]}</span><span class="tx">${q.c[i]}</span></button>`).join("")}</div>`;
    const qb = $("#pQ", P.root); qb.classList.remove("in"); void qb.offsetWidth; qb.classList.add("in");
    $$(".pg-c", P.root).forEach(b => b.addEventListener("pointerdown", () => SFX.play("tap"), { passive: true }));
    $$(".pg-c", P.root).forEach(b => b.onclick = () => pgAnswer(+b.dataset.i, b));
  }
  function pgPaint(dir) {
    $$(".pg-tower i", P.root).forEach(w => { const f = +w.dataset.f; w.classList.toggle("on", f <= P.f); w.classList.toggle("nx", f === P.f + 1); });
    $("#pF", P.root).textContent = P.f;
    // 月丸は塔の右、いまいる階の高さに
    const mm = $("#pMM", P.root), tw = $(".pg-tower", P.root);
    if (mm && tw) { const w = PG_W[Math.max(1, P.f) - 1], H = tw.offsetHeight; mm.style.transform = `translate(${tw.offsetWidth * (P.f ? .66 + w[1] / 700 : .8)}px, ${H * (P.f ? w[1] / 100 : .95) - mm.offsetWidth * .72}px)`; }
    if (dir && mm) { mm.classList.remove("up", "down"); void mm.offsetWidth; mm.classList.add(dir > 0 ? "up" : "down"); }
    $("#pMiss", P.root).innerHTML = P.miss ? `まちがい <b>${P.miss}</b>` : "";
  }
  function pgAnswer(i, btn) {
    if (!P || P.lock || P.over) return;
    P.lock = true; P.n++;
    const q = P.cur, ok = i === q.ans;
    if (ok) {
      P.f++; btn.classList.add("ok"); SFX.play("combo", Math.min(3, P.f)); pgPaint(1);
      const r = btn.getBoundingClientRect(); BR.sparks && BR.sparks(r.left + 40, r.top + r.height / 2, "var(--ok)", 10);
      if (P.f >= TOP) return setTimeout(pgGoal, 420);
      setTimeout(() => { if (alive(P.root) && !P.over) pgNext(); }, 380);
    } else {
      P.miss++; P.wrong.push(q); btn.classList.add("ng");
      const right = $(`.pg-c[data-i="${q.ans}"]`, P.root); if (right) right.classList.add("ok");
      SFX.play("ng"); if (P.f > 0) P.f--; pgPaint(-1);
      $("#pQ", P.root).classList.add("shake");
      setTimeout(() => { if (alive(P.root) && !P.over) { $("#pQ", P.root).classList.remove("shake"); pgNext(); } }, 1100);
    }
  }
  function pgTick() {
    if (!P || P.over) return;
    if (!alive(P.root)) { P.over = true; return; }
    $("#pTime", P.root).textContent = fmtT(BR.now() - P.t0);
    P.raf = requestAnimationFrame(pgTick);
  }
  function pgGoal() {
    if (!P || P.over) return;
    P.over = true; cancelAnimationFrame(P.raf);
    const ms = Math.round(BR.now() - P.t0), g = G2(), b = g.pagoda.best[P.sj], newBest = !b || ms < b;
    g.pagoda.plays++; if (newBest) g.pagoda.best[P.sj] = ms;
    Store.save(); Store.log("game", { g: "pagoda", sj: P.sj, ms, n: P.n, miss: P.miss });
    SFX.play("fanfare");
    P.root.classList.add("goal", "over");
    const res = document.createElement("div"); res.className = "gm-res";
    res.innerHTML = `<div class="gm-res-in"><img class="gm-res-mm" src="img/games/tsukimaru_ken.webp" alt="" width="560" height="512">
      <div class="rs-k">五重塔のぼり　${PG_MODES.find(m => m[0] === P.sj)[1]}</div>
      <div class="gm-res-score num">${fmtT(ms)}</div>
      ${newBest ? '<div class="gm-newbest">自己ベスト更新</div>' : `<div class="gm-res-sub">自己ベスト ${fmtT(b)}</div>`}
      <p class="rs-say">${P.n}問でてっぺんに着いた。${P.miss ? `まちがいは${P.miss}問。` : "まちがいなし。"}</p>
      ${P.wrong.length ? `<div class="gm-res-list"><div class="k">まちがえた問題の答え</div>${P.wrong.slice(0, 8).map(q => `<div><span>${(unitOf(q.unit).subject === "kanken" ? String(q.t).replace(/^.*?<br>/, "") : String(q.t).replace(/<br>.*/, "")).replace(/<[^>]+>/g, "").slice(0, 26)}</span><small class="ok">${String(q.c[q.ans]).replace(/<[^>]+>/g, "")}</small></div>`).join("")}</div>` : ""}
      <div class="gm-res-btns"><button class="btn dark" id="pBack">教科をえらぶ</button><button class="btn" id="pAgain"><span class="sheen"></span>もう一度</button></div></div>`;
    P.root.appendChild(res);
    if (newBest) setTimeout(() => { const q = $(".gm-newbest", res); if (q && BR.sparks) { const r = q.getBoundingClientRect(); BR.sparks(r.left + r.width / 2, r.top, "var(--gold)", 26); } }, 300);
    $("#pBack", res).onclick = () => BR.go("pagoda");
    $("#pAgain", res).onclick = () => pgStart(P.root.parentElement, P.sj);
  }
  function pgStart(screen, sj) {
    P = { sj, f: 0, n: 0, miss: 0, wrong: [], seen: new Set(), pool: shuffle(pgPool(sj)), over: false, lock: true };
    screen.innerHTML = pagodaPlayHTML(); window.scrollTo(0, 0); P.root = screen.firstElementChild;
    $("#gx", P.root).onclick = () => { P.over = true; BR.go("pagoda"); };
    pgPaint(); pgNext(); P.lock = true;
    const cnt = document.createElement("div"); cnt.className = "vb-count"; P.root.appendChild(cnt); let n = 3;
    const step = () => { if (!alive(P.root)) return; if (!n) { cnt.remove(); P.lock = false; P.t0 = BR.now(); P.raf = requestAnimationFrame(pgTick); return; } cnt.innerHTML = `<b class="num">${n}</b>`; SFX.play("ord", 3 - n); n--; setTimeout(step, 600); };
    step();
  }

  /* ---------- 書き取りタイムアタック ---------- */
  // 書き取りの問題（data/kaki.json）から10問。10字を書き終えるタイム。まちがいは +5秒
  const KT_N = 10, KT_PEN = 5000;
  let K = null;
  const ktPool = g => Engine.data.questions.filter(q => q.wr && window.Kaki && Kaki.has(q.wr) && (!g || q.g === g));
  // 学年ごとの自己ベスト。前からの記録は「全部」のもの
  const ktBest = g => { const k = G2().kakita; return g ? (k.by || {})[g] : k.best; };
  const ktCur = () => { const g = G2().kakita.gr; return [0, 1, 2, 3].includes(g) ? g : 0; };
  function kakitaIntro() {
    const ready = window.Kaki && ktPool(0).length > 0, cur = ktCur(), b = ktBest(cur);
    return BR.face({ id: "kakita", cls: "kt-intro", ttl: "書き取りタイムアタック",
      pic: '<div class="fc-kt"><div class="q"><u>イリョウ</u>の進歩</div><div class="ks"><i>医</i><i>療</i></div></div>',
      lead: `カタカナを漢字で書こう。${KT_N}問を何秒で書ける？`,
      go: ready ? BR.grades(cur, g => ktBest(g) ? fmtT(ktBest(g)) : "") + BR.goBtn('data-kt="1"', cur ? BR.grNm(cur) + "の漢字" : "全部の漢字") : '<p class="note">書き順データを読みこみ中です。電波のあるところで開き直してください。</p>',
      sub: ready ? Cho.btn() : "",
      best: b ? `${cur ? BR.grNm(cur) + "の" : ""}自己ベスト <b>${fmtT(b)}</b>` : "",
      how: ["中1・中2・中3・全部から、学年をえらびます。漢字を習う学年は教科書でちがうので、めやすです。", "文の中のカタカナを漢字にして、白い枠に指で書きます。書けたら「できた」を押します。", "形がお手本と合っていれば「正」の印が出て、次の問題へ進みます。", "まちがえると正しい字が出て、タイムに<b>5秒</b>足されます。お手本を見ている間、時計は止まります。", `${KT_N}問を書き終えるまでの時間が記録になります。`, "正しく書けた字は<b>「漢字帳」</b>に金の印がつきます。"] });
  }
  function kakitaPlayHTML() {
    return `<div class="gm kt">
      <div class="gm-top"><button class="gm-x" id="gx" data-quit aria-label="やめる">${X}<span>やめる</span></button><div class="kt-prog" id="kProg"></div><div class="pg-time" id="kTime">0:00.0</div></div>
      <div class="kt-q" id="kQ"></div>
      <div class="kt-slots" id="kSlots"></div>
      <div class="kt-padw"><div class="kk-pad kt-pad" id="kPad"></div><div class="jd" id="kFlash"></div></div>
      <div class="kt-btns"><button class="vb-hb" id="kUndo">1画もどす</button><button class="vb-hb" id="kClr">全部消す</button><button class="btn kt-ok" id="kOk">できた</button></div>
      <div class="kt-pen" id="kPen"></div>
    </div>`;
  }
  function ktNext() {
    if (K.i >= KT_N) return ktGoal();
    const q = K.list[K.i]; K.cur = q; K.k = 0; K.bad = false; K.lock = false;
    $("#kProg", K.root).innerHTML = Array.from({ length: KT_N }, (_, i) => `<i class="${i < K.i ? (K.res[i] ? "ok" : "ng") : i === K.i ? "now" : ""}"></i>`).join("");
    $("#kQ", K.root).innerHTML = String(q.t).replace(/^.*?<br>/, "");
    const qb = $("#kQ", K.root); qb.classList.remove("in"); void qb.offsetWidth; qb.classList.add("in");
    const chs = [...q.wr];
    $("#kSlots", K.root).innerHTML = chs.length > 1 ? chs.map((c, k) => `<i data-k="${k}" class="${k === 0 ? "now" : ""}">${k + 1}</i>`).join("") : "";
    ktChar();
  }
  function ktChar() {
    const ch = [...K.cur.wr][K.k], box = $("#kPad", K.root);
    if (K.pad) K.pad.destroy();
    K.pad = Kaki.pad(box, ch, { label: "漢字" }); K.pad.start();
    K.allow = Math.max(1, Math.floor(Kaki._strokes(ch).length / 6));
    $$("#kSlots i", K.root).forEach((s, k) => s.classList.toggle("now", k === K.k));
  }
  function ktOk() {
    if (!K || K.lock || K.over || !K.pad || !K.pad.ink) return;
    const res = K.pad.grade(); if (!res) return;
    const chs = [...K.cur.wr], ch = chs[K.k], good = !res.short && res.miss <= K.allow;
    const sl = $(`#kSlots i[data-k="${K.k}"]`, K.root); if (sl) { sl.className = good ? "ok" : "ng"; sl.innerHTML = Kaki.mini(ch); }
    if (!good) K.bad = true;
    K.lock = true;
    const fl = $("#kFlash", K.root);
    if (good) K.pad.settle(true); else K.pad.plain(); BR.hold();
    if (good && Cho.add(ch)) K.got++;
    if (good) SFX.play("ok"); else { SFX.play("ng"); K.pen += KT_PEN; ktPenFx(); }
    let gone = false;
    const next = () => {
      if (gone || !alive(K.root) || K.over) return; gone = true;
      BR.release(); BR.judgeOff(fl);
      if (K.k + 1 < chs.length) { K.k++; K.lock = false; ktChar(); return; }
      K.res[K.i] = !K.bad; if (K.bad) K.wrong.push(K.cur);
      if (!K.bad) { K.combo++; SFX.play("combo", K.combo); } else K.combo = 0;
      K.i++; ktNext();
    };
    BR.judge(fl, good, ch, next); if (good) setTimeout(next, 800);
  }
  function ktPenFx() { const p = $("#kPen", K.root); p.textContent = "+5秒"; p.classList.remove("go"); void p.offsetWidth; p.classList.add("go"); }
  function ktTick() {
    if (!K || K.over) return;
    if (!alive(K.root)) { K.over = true; if (K.pad) K.pad.destroy(); return; }
    $("#kTime", K.root).textContent = fmtT(BR.now() - K.t0 + K.pen);
    K.raf = requestAnimationFrame(ktTick);
  }
  function ktGoal() {
    K.over = true; cancelAnimationFrame(K.raf); if (K.pad) K.pad.destroy();
    const ms = Math.round(BR.now() - K.t0 + K.pen), g = G2(), b = ktBest(K.src), newBest = !b || ms < b, okN = K.res.filter(Boolean).length;
    g.kakita.plays++; if (newBest) { if (K.src) (g.kakita.by = g.kakita.by || {})[K.src] = ms; else g.kakita.best = ms; }
    K.wrong.forEach(q => g.kakita.miss[q.id] = (g.kakita.miss[q.id] || 0) + 1);
    Store.save(); Store.log("game", { g: "kakita", src: K.src, ms, ok: okN, n: KT_N });
    SFX.play(newBest ? "fanfare" : "chord");
    K.root.classList.add("over");
    const res = document.createElement("div"); res.className = "gm-res";
    res.innerHTML = `<div class="gm-res-in">${BR.resPic("kakita")}<div class="rs-k">書き取りタイムアタック　${K.src ? BR.grNm(K.src) : "全部"}</div>
      <div class="gm-res-score num">${fmtT(ms)}</div>
      ${newBest ? '<div class="gm-newbest">自己ベスト更新</div>' : `<div class="gm-res-sub">自己ベスト ${fmtT(b)}</div>`}
      <p class="rs-say">${KT_N}問中 ${okN}問 正解。${K.pen ? `まちがえた分の${(K.pen / 1000) | 0}秒を足した時間です。` : ""}${Cho.say(K.got)}</p>
      ${K.wrong.length ? `<div class="gm-res-list kt-wl"><div class="k">まちがえた字</div>${K.wrong.map(q => `<div><span>${String(q.t).replace(/^.*?<br>/, "").replace(/<u>(.*?)<\/u>/, "【$1】").replace(/<[^>]+>/g, "")}</span><b class="kt-big">${esc(q.wr)}</b></div>`).join("")}</div>` : ""}
      <div class="gm-res-btns"><button class="btn dark" id="kBack">もどる</button><button class="btn" id="kAgain"><span class="sheen"></span>もう一度</button></div></div>`;
    K.root.appendChild(res);
    $("#kBack", res).onclick = () => BR.go("kakita");
    $("#kAgain", res).onclick = () => ktStart(K.root.parentElement, K.src);
  }
  function ktStart(screen, src) {
    const miss = G2().kakita.miss, pool = shuffle(ktPool(src));
    const weak = pool.filter(q => miss[q.id]).slice(0, 3), list = shuffle(weak.concat(pool.filter(q => !weak.includes(q)).slice(0, KT_N - weak.length)));
    K = { src, list, i: 0, res: [], wrong: [], pen: 0, combo: 0, got: 0, over: false, lock: true };
    screen.innerHTML = kakitaPlayHTML(); window.scrollTo(0, 0); K.root = screen.firstElementChild;
    $("#gx", K.root).onclick = () => { K.over = true; if (K.pad) K.pad.destroy(); BR.go("kakita"); };
    $("#kOk", K.root).onclick = ktOk;
    $("#kUndo", K.root).onclick = () => { if (K.pad && !K.lock) { K.pad.undo(); SFX.play("key"); } };
    $("#kClr", K.root).onclick = () => { if (K.pad && !K.lock) { K.pad.clear(); SFX.play("key"); } };
    ktNext(); K.lock = true;
    const cnt = document.createElement("div"); cnt.className = "vb-count"; K.root.appendChild(cnt); let n = 3;
    const step = () => { if (!alive(K.root)) return; if (!n) { cnt.remove(); K.lock = false; K.t0 = BR.now(); K.raf = requestAnimationFrame(ktTick); return; } cnt.innerHTML = `<b class="num">${n}</b>`; SFX.play("ord", 3 - n); n--; setTimeout(step, 600); };
    step();
  }

  /* ---------- 敬語：無礼者を探せ ---------- */
  // w:相手 m:自分の立場 s:文（語のまとまり） x:まちがった語の番号 c:[正しい直し方, まちがい, まちがい] e:解説
  const KG_N = 10;
  let Q = null;
  function keigoIntro() {
    const g = G2();
    return BR.face({ id: "keigo", cls: "kg-intro", ttl: "敬語のまちがい探し",
      pic: '<div class="fc-kg"><div class="p">先生がそう<s>申しました</s></div><i></i><div class="p ok">先生がそう<b>おっしゃいました</b></div></div><img class="fc-hk" src="img/games/hakase.webp" alt="" width="512" height="512">',
      lead: "まちがった敬語を見つけて、正しく直そう。",
      go: BR.goBtn('id="qStart"'), best: g.keigo.best ? `自己ベスト <b>${KG_N}問中 ${g.keigo.best}問</b>` : "",
      how: ["だれに向かって話しているかと、1つの文が出ます。まちがった敬語が<b>1つだけ</b>まざっています。", "まちがっている部分を<b>タップして見つけます</b>。次に、正しい言い方を3つの中から選びます。", "まちがえると、上の<b>品位</b>の灯が1つ消えます。5つ全部消えたら終わりです。", `全部で${KG_N}問です。答えたあとに、なぜまちがいかの説明が出ます。`] });
  }
  function keigoPlayHTML() {
    return `<div class="gm kg">
      <div class="gm-top"><button class="gm-x" id="gx" data-quit aria-label="やめる">${X}<span>やめる</span></button><div class="kg-lamps" id="qL" aria-label="品位"></div><span class="kg-prog" id="qP"></span></div>
      <div class="kg-scene" id="qS"></div>
      <div class="kg-sent" id="qT"></div>
      <div class="kg-step" id="qStep"></div>
      <div class="kg-cs" id="qC"></div>
      <div class="kg-ex" id="qE"></div>
      <div class="kg-foot" id="qF"></div>
      ${IMG.hakase ? '<img class="kg-hk-s" id="qH" src="img/games/hakase.webp" alt="" width="512" height="512">' : ""}
      <div class="kg-bub" id="qB">無礼であるぞ</div>
    </div>`;
  }
  function kgLamps() { $("#qL", Q.root).innerHTML = `<span>品位</span>` + Array.from({ length: 5 }, (_, i) => `<i class="${i < Q.life ? "" : "off"}"></i>`).join(""); }
  function kgNext() {
    if (Q.i >= Q.list.length || Q.life <= 0) return kgOver();
    const it = Q.list[Q.i]; Q.cur = it; Q.phase = "find"; Q.bad = false; Q.root.classList.remove("done"); scrollTo(0, 0);
    $("#qP", Q.root).textContent = `${Q.i + 1} / ${Q.list.length}`;
    $("#qS", Q.root).innerHTML = `<div><span>相手</span><b>${esc(it.w)}</b></div><div><span>あなた</span><b>${esc(it.m)}</b></div>`;
    $("#qT", Q.root).innerHTML = it.s.map((t, i) => `<button class="kg-tk" data-i="${i}">${esc(t)}</button>`).join("");
    $("#qStep", Q.root).innerHTML = "まちがった敬語はどこ？　<b>タップして見つける</b>";
    $("#qC", Q.root).innerHTML = ""; $("#qE", Q.root).innerHTML = ""; $("#qF", Q.root).innerHTML = "";
    const tt = $("#qT", Q.root); tt.classList.remove("in"); void tt.offsetWidth; tt.classList.add("in");
    $$(".kg-tk", Q.root).forEach(b => b.onclick = () => kgFind(+b.dataset.i, b));
    kgHakase("");
  }
  function kgHakase(mood) { const h = $("#qH", Q.root); if (!h) return; h.src = `img/games/${mood === "frown" ? "hakase_angry" : "hakase"}.webp`; h.classList.remove("pop", "frown"); void h.offsetWidth; if (mood) h.classList.add(mood === "frown" ? "frown" : "pop"); const b = $("#qB", Q.root); if (b) { b.classList.toggle("on", mood === "frown"); clearTimeout(Q.bubT); if (mood === "frown") Q.bubT = setTimeout(() => b.classList.remove("on"), 1400); } }
  function kgLose(el) {
    Q.life--; Q.bad = true; kgLamps(); SFX.play("ng"); kgHakase("frown");
    if (el) { el.classList.add("shake"); setTimeout(() => el.classList.remove("shake"), 300); }
  }
  function kgFind(i, btn) {
    if (Q.phase !== "find") return;
    const it = Q.cur;
    if (i !== it.x) { btn.classList.add("miss"); kgLose(btn); if (Q.life <= 0) return kgShow(false); return; }
    Q.phase = "fix"; SFX.play("pick"); btn.classList.add("hit");
    $$(".kg-tk", Q.root).forEach(b => b.disabled = true);
    $("#qStep", Q.root).innerHTML = `見つけた。「<b>${esc(it.s[it.x])}</b>」を正しく直すと？`;
    const order = shuffle([0, 1, 2]);
    $("#qC", Q.root).innerHTML = order.map((k, j) => `<button class="kg-c" data-k="${k}"><span class="lt">${"ABC"[j]}</span>${esc(it.c[k])}</button>`).join("");
    $$(".kg-c", Q.root).forEach(b => { b.addEventListener("pointerdown", () => SFX.play("tap"), { passive: true }); b.onclick = () => kgFix(+b.dataset.k, b); });
  }
  function kgFix(k, btn) {
    if (Q.phase !== "fix") return;
    if (k !== 0) { btn.classList.add("ng"); kgLose(btn); }
    kgShow(k === 0, btn);
  }
  function kgShow(ok) {
    Q.phase = "done"; Q.root.classList.add("done");
    const it = Q.cur, clean = ok && !Q.bad;
    $$(".kg-c", Q.root).forEach(b => { b.disabled = true; if (b.dataset.k === "0") b.classList.add("ok"); });
    const hit = $(`.kg-tk[data-i="${it.x}"]`, Q.root); if (hit) { hit.classList.add("hit", "fixed"); hit.innerHTML = `<s>${esc(it.s[it.x])}</s><b>${esc(it.c[0])}</b>`; }
    if (clean) { Q.score++; SFX.play("combo", 1); kgHakase("pop"); } else { Q.wrong.push(it); G2().keigo.miss[it.s.join("")] = (G2().keigo.miss[it.s.join("")] || 0) + 1; }
    $("#qE", Q.root).innerHTML = `<div class="kg-ex-h ${clean ? "ok" : "ng"}">${clean ? "正しい" : "正しくは"}　${esc(it.c[0])}</div><div>${esc(it.e)}</div>`;
    Q.i++;
    const last = Q.i >= Q.list.length || Q.life <= 0;
    $("#qF", Q.root).innerHTML = `<button class="btn" id="qN"><span class="sheen"></span>${last ? "結果を見る" : "つぎの問題"}</button>`;
    $("#qN", Q.root).onclick = kgNext;
  }
  function kgOver() {
    const g = G2(), b = g.keigo.best, newBest = Q.score > b;
    g.keigo.plays++; if (newBest) g.keigo.best = Q.score;
    Store.save(); Store.log("game", { g: "keigo", score: Q.score, n: Q.list.length, life: Q.life });
    SFX.play(newBest ? "fanfare" : "chord");
    Q.root.classList.add("over");
    const res = document.createElement("div"); res.className = "gm-res";
    res.innerHTML = `<div class="gm-res-in">${BR.resPic("keigo")}<div class="rs-k">${Q.life > 0 ? "敬語のまちがい探し" : "品位の灯が全部消えた"}</div>
      <div class="gm-res-score num">${BR.resNum(`${Q.list.length}問中`, Q.score, "問 正解")}</div>
      ${newBest && Q.score ? '<div class="gm-newbest">自己ベスト更新</div>' : `<div class="gm-res-sub">自己ベスト ${Math.max(b, Q.score)}問</div>`}
      ${Q.wrong.length ? `<div class="gm-res-list"><div class="k">まちがえた敬語</div>${Q.wrong.map(it => `<div><span><s>${esc(it.s[it.x])}</s></span><small class="ok">${esc(it.c[0])}</small></div>`).join("")}</div>` : ""}
      <div class="gm-res-btns"><button class="btn dark" id="qBack">都の地図へ</button><button class="btn" id="qAgain"><span class="sheen"></span>もう一度</button></div></div>`;
    Q.root.appendChild(res);
    $("#qBack", res).onclick = () => BR.go("games");
    $("#qAgain", res).onclick = () => kgStart(Q.root.parentElement);
  }
  function kgStart(screen) {
    const miss = G2().keigo.miss, all = shuffle(KG.slice()), weak = all.filter(it => miss[it.s.join("")]).slice(0, 4);
    Q = { list: shuffle(weak.concat(all.filter(it => !weak.includes(it)).slice(0, KG_N - weak.length))), i: 0, life: 5, score: 0, wrong: [] };
    screen.innerHTML = keigoPlayHTML(); window.scrollTo(0, 0); Q.root = screen.firstElementChild;
    $("#gx", Q.root).onclick = () => BR.go("games");
    kgLamps(); kgNext();
  }

  /* ---------- 画面の登録 ---------- */
  function register() {
    if (!window.BR || !BR.SCREENS) return;
    BR.SCREENS.verb = {
      html: () => verbIntro(),
      bind(r) {
        $("#gx", r).onclick = () => BR.go("games", null, { back: true });
        $("#vStart", r).onclick = () => { SFX.unlock && SFX.unlock(); verbStart(r); };
        $("#vOboe", r).onclick = () => { SFX.play("pick"); Oboe.open(r, "verb"); };
      }
    };
    BR.SCREENS.pagoda = {
      html: () => pagodaIntro(),
      bind(r) { $("#gx", r).onclick = () => BR.go("games", null, { back: true }); $$("[data-pg]", r).forEach(b => b.onclick = () => { SFX.play("pick"); pgStart(r, b.dataset.pg); }); }
    };
    BR.SCREENS.kakita = {
      html: () => kakitaIntro(),
      bind(r) { $("#gx", r).onclick = () => BR.go("games", null, { back: true }); $$("[data-kt]", r).forEach(b => b.onclick = () => { SFX.play("pick"); ktStart(r, ktCur()); }); BR.gradeBind(r, "kakita"); Cho.bind(r, "kakita"); }
    };
    BR.SCREENS.keigo = {
      html: () => keigoIntro(),
      bind(r) { $("#gx", r).onclick = () => BR.go("games", null, { back: true }); $("#qStart", r).onclick = () => { SFX.play("pick"); kgStart(r); }; }
    };
    BR.SCREENS.emaki = {
      html: () => emakiPick(),
      bind(r) {
        $("#gx", r).onclick = () => BR.go("games", null, { back: true });
        $$("[data-era]", r).forEach(b => b.onclick = () => { SFX.play("pick"); emStart(r, b.dataset.era); });
      }
    };
  }
  register();
  window.Games = { verbStart, VERBS, EV, ERAS, KG, vType, pgPool, ktPool, get P() { return P; }, get K() { return K; }, get Q() { return Q; }, pgAnswer: i => pgAnswer(i, document.querySelector(`.pg-c[data-i="${i}"]`)), ktOk: () => ktOk(), kgFind: i => kgFind(i, document.querySelector(`.kg-tk[data-i="${i}"]`)), kgFix: k => kgFix(k, document.querySelector(`.kg-c[data-k="${k}"]`)), kgNext: () => kgNext(), get V() { return V; }, get E() { return E; }, key: ch => vKey(ch), hint: () => vHint(), pass: () => vPass(), end: () => V && !V.over && vOver(), reveal: () => emReveal(), order: idx => { E.cards = idx.map(i => E.cards[i]); emPlace(); } };
})();
