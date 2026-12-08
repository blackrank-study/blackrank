/* 学習のしくみ：出題・正誤判定・出し直し・習得・Lv自動調整・ポイント・ランク */
(function () {
  const C = window.BR_CONFIG;
  let D = null; // 問題データ
  const S = () => Store.s;

  /* ---------- 日付 ---------- */
  const pad = n => String(n).padStart(2, "0");
  const dstr = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  let clockOffset = 0; // テスト用
  const now = () => new Date(Date.now() + clockOffset);
  const today = () => dstr(now());
  const addDays = (ds, n) => { const [y, m, d] = ds.split("-").map(Number); const x = new Date(y, m - 1, d + n); return dstr(x); };
  const diffDays = (a, b) => { const [y1, m1, d1] = a.split("-").map(Number), [y2, m2, d2] = b.split("-").map(Number); return Math.round((new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / 864e5); };

  /* ---------- 正誤判定 ---------- */
  const norm = v => String(v).replace(/[０-９]/g, d => String.fromCharCode(d.charCodeAt(0) - 65248))
    .replace(/[−ー－‐–]/g, "-").replace(/[／÷]/g, "/").replace(/[．]/g, ".").replace(/\s/g, "");
  function toNum(s) {
    s = norm(s);
    let m = s.match(/^(-?)(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
    if (m) { const d = parseFloat(m[3]); if (!d) return NaN; return (m[1] ? -1 : 1) * parseFloat(m[2]) / d; }
    m = s.match(/^-?\d+(?:\.\d+)?$/) || s.match(/^-?\.\d+$/);
    return m ? parseFloat(s) : NaN;
  }
  function checkOne(given, accepted) {
    const g = norm(given);
    if (!g) return false;
    const alts = String(accepted).split("|");
    if (alts.some(a => norm(a) === g)) return true;
    // 2/4 と 1/2、0.5 と 1/2 のように値が同じなら正解（ただし答えが数のときだけ）
    const gv = toNum(g);
    return !isNaN(gv) && alts.some(a => { const av = toNum(a); return !isNaN(av) && Math.abs(av - gv) < 1e-9; });
  }
  // 区切りの位置（何文字目のあとか、0から）
  function cutAns(q) { const R = []; let n = 0; q.cut.slice(0, -1).forEach(w => { n += [...w].length; R.push(n - 1); }); return R; }
  function grade(q, answer) {
    // 並べかえ：同じグループ（順番を入れかえてもよい行）の中は自由。グループの順が守られていれば正解
    // 英語の単語ならべかえ：同じ単語どうしは入れかわってもよいので、文字で比べる
    if (q.ord && q.w) {
      const say = a => a.join(" ").toLowerCase().replace(/\s+/g, " ").trim();
      // v1.13.0 「1語あまる」：番号が -1 の語は使わない語。使わない語が1つ残る形で正解
      const use = q.ord.filter(x => x[1] >= 0), a = answer || [];
      const g = say(a.map(i => q.ord[i][0]));
      const ok = a.length === use.length && a.every(i => q.ord[i] && q.ord[i][1] >= 0) && [say(use.map(x => x[0]))].concat((q.alt || []).map(x => say([x]))).includes(g);
      return { ok, parts: [ok] };
    }
    if (q.ord) {
      const g = (answer || []).map(i => q.ord[i][1]);
      const ok = g.length === q.ord.length && new Set(answer).size === g.length && g.every((v, i) => !i || v >= g[i - 1]);
      return { ok, parts: [ok] };
    }
    // 見破り：まちがっている場所をタップ
    if (q.sp) { const ok = [].concat(q.ans).includes(answer); return { ok, parts: [ok] }; }
    // v1.13.0 聞き分け：5つから2つ（順番は自由）
    if (q.pk) { const a = [].concat(answer == null ? [] : answer); const ok = a.length === q.ans.length && new Set(a).size === a.length && q.ans.every(i => a.includes(i)); return { ok, parts: [ok] }; }
    // v1.37.0 漢字の書き：お手本と重ねて自分で○×（true が「書けた」）
    if (q.wr) { const ok = answer === true; return { ok, parts: [ok] }; }
    // v1.39.0 漢文の読む順：タップした順が、返り点どおりの順（kdo）とぴったり同じなら正解
    if (q.kd) { const a = [].concat(answer == null ? [] : answer); const ok = a.length === q.kdo.length && q.kdo.every((v, i) => v === a[i]); return { ok, parts: [ok] }; }
    // v1.38.0 文節・単語の区切り：入れた「／」の位置が、正しい区切りとぴったり同じなら正解
    if (q.cut) { const R = cutAns(q), a = [...new Set([].concat(answer == null ? [] : answer))].sort((x, y) => x - y); const ok = a.length === R.length && R.every((v, i) => v === a[i]); return { ok, parts: [ok] }; }
    if (q.c) return { ok: answer === q.ans, parts: [answer === q.ans] };
    const parts = q.inp.map((_, k) => checkOne(answer[k] || "", q.ans[k]));
    return { ok: parts.every(Boolean), parts };
  }

  /* ---------- 問題の状態 ---------- */
  const qs = id => (S().qs[id] = S().qs[id] || { box: 0, seen: 0, ok: 0, ng: 0, due: null, last: null, counted: null, mastered: false });
  const unitQs = u => D.questions.filter(q => q.unit === u);
  const openUnits = () => D.units.filter(u => u.status === "open");
  const ctl = u => (S().unitCtl[u] = S().unitCtl[u] || { lv: 1, okRun: 0, ngRun: 0 });

  // subj を渡すと、その教科の出し直しだけ（v1.9.1：英語・理科で数学が出ないように）
  function dueList(subj) {
    const t = today();
    return D.questions.filter(q => { const s = S().qs[q.id]; if (!(s && !s.mastered && s.due && s.due <= t)) return false; const u = openUnits().find(x => x.id === q.unit); return !!u && (!subj || (u.subject || "math") === subj); });
  }

  /* ---------- 1日のノルマ ---------- */
  function week() {
    if (!S().startDate) return 1;
    return Math.floor(diffDays(S().startDate, today()) / 7) + 1;
  }
  function quota() {
    const w = week();
    const size = w <= 1 ? 5 : 10;
    const lessons = w <= 2 ? 1 : 2;
    const d = S().days[today()] || { lessons: 0 };
    return { size, lessons, done: d.lessons || 0, unlimited: !!S().settings.testMode, met: (d.lessons || 0) >= lessons, week: w };
  }

  /* ---------- ポイントがもらえるか（ノルマ後は、今日まだやっていない単元だけ） ---------- */
  const dayRec = t => S().days[t] = S().days[t] || { q: 0, ok: 0, pts: 0, lessons: 0, sec: 0 };
  function unitDoneToday(u) { const d = S().days[today()]; return !!(d && (d.ptUnits || []).includes(u)); }
  function canEarn(u) { const qt = quota(); return qt.unlimited || !qt.met || !unitDoneToday(u); }

  /* ---------- 出題 ---------- */
  function newSession(unitId, opts) {
    opts = opts || {};
    if (opts.boss) return bossSession();
    if (opts.exam) return examSession();
    const qt = quota();
    // v1.10.0 出題ルール：レッスンの問題は（出し直しも）その単元だけ
    const unit = unitId || (opts.reviewOnly ? reviewUnit() : null) || autoUnit();
    const th = opts.theme || null;
    const due = dueList().filter(q => q.unit === unit && (!th || q.k === th)).map(q => q.id);
    let size = opts.size || qt.size;
    if (th) size = Math.min(size, unitQs(unit).filter(q => q.k === th).length);
    // 出し直しは1回のレッスンで最大 REVIEW_RATE（5問なら2問、10問なら4問）。「出し直しだけ」は最大10問
    const nReview = opts.reviewOnly ? Math.min(10, due.length) : Math.min(due.length, Math.floor(size * C.REVIEW_RATE));
    return {
      unit, size: opts.reviewOnly ? Math.max(1, nReview) : size,
      reviews: due.slice(0, nReview),
      used: [], results: [], i: 0, combo: 0, maxCombo: 0, pts: 0,
      lvStart: ctl(unit).lv, lvEvents: [], newMastered: [],
      award: opts.reviewOnly ? (qt.unlimited || !qt.met) : canEarn(unit), reviewOnly: !!opts.reviewOnly, theme: th,
      started: Date.now()
    };
  }
  /* ---------- おまかせ：しばらくやっていない単元から ---------- */
  const subjOf = u => u.subject || "math";
  function autoUnit(subj) {
    const L = S().unitLast || {};
    const sj = subj || S().settings.subj || "math";
    let ou = openUnits().filter(u => subjOf(u) === sj);
    if (!ou.length) ou = openUnits();
    const list = ou.map((u, i) => {
      const st = unitStats(u.id);
      return { id: u.id, last: L[u.id] || 0, m: st.total ? st.mastered / st.total : 0, i };
    });
    list.sort((a, b) => a.last - b.last || a.m - b.m || a.i - b.i);
    // 習ったばかりの単元（focus の日まで）：まだやっていないか、古いほうの半分に入っていたら先に出す → 少し多めに出る
    const t = today(), half = Math.ceil(list.length / 2);
    const f = list.findIndex((x, k) => (k < half || !x.last) && (D.units.find(u => u.id === x.id) || {}).focus >= t);
    if (f > 0) return list[f].id;
    return (list[0] || {}).id;
  }
  // ホームの「出し直し」：いまの教科で、出し直しが一番多い単元
  function reviewUnit(subj) {
    const sj = subj || S().settings.subj || "math", n = {};
    dueList(sj).forEach(q => { n[q.unit] = (n[q.unit] || 0) + 1; });
    const ids = Object.keys(n).sort((a, b) => n[b] - n[a]);
    return ids[0] || null;
  }
  // エナジー満タンなら、ポイントがもらえるレッスンでブースト発動（エナジーは0にもどる）
  function startBoost(sess) {
    const E = S().energy;
    if (sess.award && !sess.reviewOnly && E.n >= C.ENERGY.max) { sess.boost = C.ENERGY.boost; E.n = 0; E.boosts = (E.boosts || 0) + 1; Store.save(); }
    return sess;
  }
  function pick(sess) {
    if (sess.i >= sess.size) return null;
    if (sess.boss || sess.exam) {
      if (sess.boss && sess.boss.miss > C.BOSS.miss) return null;
      const id = (sess.boss || sess.exam).list[sess.i], q = D.questions.find(x => x.id === id);
      sess.used.push(id);
      return q ? { q, review: false } : null;
    }
    // 1) 出し直しの問題
    while (sess.reviews.length) {
      const id = sess.reviews.shift();
      if (!sess.used.includes(id)) { const q = D.questions.find(x => x.id === id); if (q) { sess.used.push(id); return { q, review: true, ngAt: (S().qs[id] || {}).ngAt || null }; } }
    }
    if (sess.reviewOnly) return null;
    // 2) いまの Lv の新しい問題
    const lv = ctl(sess.unit).lv, t = today();
    const lastA = sess.used.length ? (D.questions.find(x => x.id === sess.used[sess.used.length - 1]) || {}).a : null;
    const all = unitQs(sess.unit).filter(q => !sess.used.includes(q.id) && (!sess.theme || q.k === sess.theme));
    // 出し直し待ち（今日が出し直しの日）の問題は「出し直し」としてだけ出す。今日もう出た問題も出さない（ほかに問題がないときだけ）
    const isDue = q => { const s = S().qs[q.id]; return !!(s && !s.mastered && s.due && s.due <= t); };
    const fresh = all.filter(q => !isDue(q) && (S().qs[q.id] || {}).last !== t);
    const pool = fresh.length ? fresh : all;
    const score = q => {
      const s = S().qs[q.id];
      let p = Math.abs(q.lv - lv) * 100;
      if (q.lv > lv) p += 20;               // 上より下を先に
      if (!s || !s.seen) p += 0;            // まだ解いていない → いちばん先
      else if (s.mastered) p += 600;        // 習得ずみ → いちばん後
      else if (s.last === t) p += 1000;     // 今日もう出た → 出さない
      else if (s.due && s.due > t) p += 300; // 出し直しの日を待っている
      else p += 150;                        // 前に解いた（同じLvの新しい問題 > 前に解いた問題 > 2つ上のLvの新しい問題）
      if (q.a === lastA) p += 15;           // 角度が続かないように
      return p + Math.random() * 10;
    };
    pool.sort((a, b) => score(a) - score(b));
    const q = pool[0];
    if (!q) return null;
    sess.used.push(q.id);
    return { q, review: false };
  }

  /* ---------- 解答 ---------- */
  function answer(sess, item, given, hints) {
    const q = item.q, g = grade(q, given), s = qs(q.id), t = today();
    const c = ctl(sess.unit);
    const ok = g.ok, h2 = hints >= 2;
    s.seen++; s.last = t;
    let mastered = false, lvChange = 0;
    if (ok) {
      s.ok++;
      if (h2) {
        s.due = addDays(t, 1);             // ヒント2を見た正解は数えない
      } else if (s.counted !== t) {
        s.box = Math.min(3, s.box + 1); s.counted = t;
        if (s.box >= 3) { if (!s.mastered) { mastered = true; sess.newMastered.push(q.id); } s.mastered = true; s.due = null; }
        else s.due = addDays(t, s.box === 1 ? 3 : 7);
      }
    } else {
      s.ng++; s.box = 0; s.mastered = false; s.due = addDays(t, 1); s.ngAt = t; // 1日後→3日後→7日後
    }
    // Lv 自動調整（3問連続正解でアップ、2回つづけてまちがえたらダウン）
    if (!item.review && !sess.boss && !sess.exam) {
      if (ok && !h2) { c.okRun++; c.ngRun = 0; } else if (!ok) { c.ngRun++; c.okRun = 0; } else { c.okRun = 0; }
      if (c.okRun >= 3 && c.lv < 4) { c.lv++; c.okRun = 0; lvChange = 1; }
      if (c.ngRun >= 2 && c.lv > 1) { c.lv--; c.ngRun = 0; lvChange = -1; }
      if (lvChange) sess.lvEvents.push({ at: sess.i, d: lvChange, lv: c.lv });
    }
    // ポイント
    let pts = 0;
    // 同じ問題でポイントがつくのは1日1回まで（テスト前モードは別）
    const dd = dayRec(t), firstToday = !(dd.ptQs || []).includes(q.id);
    if (sess.award && !sess.boss && !sess.exam && (firstToday || quota().unlimited)) {
      pts = ok ? C.POINTS.lv[q.lv] : C.POINTS.wrong;
      if (ok && h2) pts = Math.ceil(pts / 2);
      if (ok && item.review) pts += C.POINTS.reviewBonus;
      if (firstToday) (dd.ptQs = dd.ptQs || []).push(q.id);
      pts = Math.round(pts * (sess.boost || 1) * focusMul(q.unit));
    }
    sess.combo = ok ? sess.combo + 1 : 0;
    if (sess.boss && !ok) sess.boss.miss++;
    // エナジー：ヒント2なしの正解でたまる（3連続以上はおまけ）
    let charged = false;
    if (ok && !h2) { const E = S().energy, was = E.n; E.n = Math.min(C.ENERGY.max, E.n + C.ENERGY.ok + (sess.combo >= 3 ? C.ENERGY.combo : 0)); charged = was < C.ENERGY.max && E.n >= C.ENERGY.max; }
    sess.maxCombo = Math.max(sess.maxCombo, sess.combo);
    if (pts) pts = earn(pts);
    sess.pts += pts;
    sess.results.push({ id: q.id, ok, hints, lv: q.lv, review: item.review, pts });
    sess.i++;
    const d = S().days[t] = S().days[t] || { q: 0, ok: 0, pts: 0, lessons: 0, sec: 0 };
    d.q++; if (ok) d.ok++;
    if (!S().startDate) S().startDate = t;
    S().lastStudy = t;
    if (sess.boss) Store.log("boss-answer", { q: q.id, ok, timeout: given === -1 || (Array.isArray(given) && !given.length) });
    questStep({ ok, nohint: ok && !hints, lv2: ok && q.lv >= 2, review: !!item.review, combo: sess.combo });
    Store.log("answer", { q: q.id, unit: q.unit, lv: q.lv, ok, hints, review: item.review, pts, given: String(q.ord && q.w ? given.map(i => q.ord[i][0]).join(" ") : q.pk ? "聞き分け:" + [].concat(given).map(i => q.pk[i]).join(" / ") : q.sp ? "見破り:" + q.sp[given] : q.kd ? "読む順:" + [].concat(given).map(i => (q.kd[i] || ["?"])[0]).join("→") : q.cut ? "区切り:" + [...q.cut.join("")].map((ch, i) => ch + ([].concat(given).includes(i) ? "／" : "")).join("") : q.ord ? given.map(i => i + 1).join("→") : Array.isArray(given) ? given.join(" / ") : (q.c ? q.c[given] : given)).replace(/<[^>]+>/g, "") });
    Store.save();
    return { ok, parts: g.parts, pts, mastered, lvChange, lv: c.lv, charged };
  }

  function finish(sess) {
    if (sess.boss) return bossFinish(sess);
    if (sess.exam) return examFinish(sess);
    const t = today(), d = S().days[t] = S().days[t] || { q: 0, ok: 0, pts: 0, lessons: 0, sec: 0 };
    let bonus = 0;
    // 完了ボーナスは合格ライン（正解率 bonusPass 以上）のときだけ
    const okN = sess.results.filter(r => r.ok).length, need = Math.ceil(sess.size * (C.POINTS.bonusPass || 0));
    sess.bonusNeed = 0;
    if (sess.award && !sess.reviewOnly && sess.results.length >= sess.size) {
      if (okN >= need) { bonus = earn(Math.round(C.POINTS.lessonBonus * (sess.boost || 1) * focusMul(sess.unit))); }
      else sess.bonusNeed = need;
    }
    if (!sess.reviewOnly) { d.lessons = (d.lessons || 0) + 1; S().unitLast[sess.unit] = Date.now(); if (!(d.ptUnits = d.ptUnits || []).includes(sess.unit)) d.ptUnits.push(sess.unit); }
    const full = !sess.reviewOnly && sess.results.length >= sess.size;
    if (full && sess.results.filter(r => r.ok).length / sess.results.length >= 0.8) questStep({ acc: true });
    if (!sess.reviewOnly && !d.met && d.lessons >= quota().lessons) markMet(t, d);
    d.sec = (d.sec || 0) + Math.round((Date.now() - sess.started) / 1000);
    sess.bonus = bonus;
    Store.log("lesson", { v: C.APP_VERSION, unit: sess.unit, theme: sess.theme || "", boost: sess.boost || 0, n: sess.results.length, ok: sess.results.filter(r => r.ok).length, pts: sess.pts + bonus, lv: ctl(sess.unit).lv, sec: Math.round((Date.now() - sess.started) / 1000) });
    Store.save(true);
    return sess;
  }

  /* ---------- 英検ボス戦 ---------- */
  // 単元を1回でもクリア（レッスンを終える）すると出てくる
  const bossOpen = () => !!(S().unitLast || {})[C.BOSS.unit];
  const bossWonToday = () => (S().boss || {}).lastWin === today();
  function bossSession() {
    // 英検の形（Lv2〜4）から、まだ習得していない問題を多めに、ランダムに15問
    const pool = unitQs(C.BOSS.unit).filter(q => q.lv >= 2);
    const sc = q => (S().qs[q.id] && S().qs[q.id].mastered ? 1 : 0) + Math.random() * 1.5;
    const list = pool.map(q => [sc(q), q.id]).sort((a, b) => a[0] - b[0]).slice(0, C.BOSS.size).map(x => x[1]);
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    S().boss.tries++;
    Store.log("boss-start", { n: list.length });
    return {
      unit: C.BOSS.unit, size: list.length, reviews: [], used: [], results: [], i: 0, combo: 0, maxCombo: 0, pts: 0,
      lvStart: ctl(C.BOSS.unit).lv, lvEvents: [], newMastered: [], award: false, reviewOnly: false, theme: null,
      boss: { list, miss: 0 }, started: Date.now()
    };
  }
  function bossFinish(sess) {
    const t = today(), d = dayRec(t), B = S().boss, n = sess.results.length;
    const win = sess.boss.miss <= C.BOSS.miss && n >= sess.size;
    let bonus = 0;
    if (win) {
      B.wins++;
      if (B.lastWin !== t) bonus = earn(C.BOSS.pts);
      B.lastWin = t;
      if (B.best === null || sess.boss.miss < B.best) B.best = sess.boss.miss;
    }
    sess.win = win; sess.bonus = bonus;
    d.sec = (d.sec || 0) + Math.round((Date.now() - sess.started) / 1000);
    Store.log("boss", { win, n, ok: sess.results.filter(r => r.ok).length, miss: sess.boss.miss, pts: bonus, sec: Math.round((Date.now() - sess.started) / 1000) });
    Store.save(true);
    return sess;
  }

  /* ---------- v1.14.0 リスニング本番チャレンジ ---------- */
  // リスニングの単元を1回でもクリアすると出てくる。10問・1回だけ再生・ヒントなし。合格（6問以上）で +pt（1日1回）
  const EX = C.LISTEN_EXAM;
  const examOpen = () => !!(S().unitLast || {})[EX.unit];
  const examPassedToday = () => (S().exam || {}).lastPass === today();
  function examSession() {
    // まだ習得していない問題を多めに。同じ形（kind）が続きすぎないように、形ごとに順番に取る
    const sc = q => (S().qs[q.id] && S().qs[q.id].mastered ? 1 : 0) + Math.random() * 1.5;
    const byKind = {};
    unitQs(EX.unit).map(q => [sc(q), q]).sort((a, b) => a[0] - b[0]).forEach(([, q]) => (byKind[q.kind] = byKind[q.kind] || []).push(q.id));
    const kinds = Object.keys(byKind); for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    const list = [];
    for (let r = 0; list.length < EX.size && kinds.some(k => byKind[k].length); r++) kinds.forEach(k => { if (list.length < EX.size && byKind[k].length) list.push(byKind[k].shift()); });
    S().exam.tries++;
    Store.log("exam-start", { n: list.length });
    return {
      unit: EX.unit, size: list.length, reviews: [], used: [], results: [], i: 0, combo: 0, maxCombo: 0, pts: 0,
      lvStart: ctl(EX.unit).lv, lvEvents: [], newMastered: [], award: false, reviewOnly: false, theme: null,
      exam: { list }, started: Date.now()
    };
  }
  function examFinish(sess) {
    const t = today(), d = dayRec(t), X = S().exam, n = sess.results.length, ok = sess.results.filter(r => r.ok).length;
    const pass = n >= sess.size && ok >= EX.pass;
    let bonus = 0;
    if (pass) {
      X.passes++;
      if (X.lastPass !== t) bonus = earn(EX.pts);
      X.lastPass = t;
    }
    if (n >= sess.size && (X.best === null || ok > X.best)) X.best = ok;
    sess.pass = pass; sess.bonus = bonus;
    d.sec = (d.sec || 0) + Math.round((Date.now() - sess.started) / 1000);
    Store.log("exam", { pass, n, ok, pts: bonus, sec: Math.round((Date.now() - sess.started) / 1000) });
    Store.save(true);
    return sess;
  }

  /* ---------- できごと（画面に知らせるもの） ---------- */
  let events = [];
  const emit = e => events.push(e);
  function drain(types) {
    const out = events.filter(e => !types || types.includes(e.type));
    events = events.filter(e => types && !types.includes(e.type));
    return out;
  }
  // v1.48.0 1日の上限（POINTS.dayMax）をこえた分は入らない。free=true は上限の外（連続日数ボーナス）。実際に入った分を返す
  function earn(pts, free) {
    const t = today(), d = S().days[t] = S().days[t] || { q: 0, ok: 0, pts: 0, lessons: 0, sec: 0 };
    if (!free && C.POINTS.dayMax) { const used = d.capPts || 0; pts = Math.max(0, Math.min(pts, C.POINTS.dayMax - used)); d.capPts = used + pts; }
    S().points.earned += pts; d.pts += pts;
    return pts;
  }
  function dayLeft() { const d = S().days[today()] || {}; return C.POINTS.dayMax ? Math.max(0, C.POINTS.dayMax - (d.capPts || 0)) : Infinity; }
  // 英検・漢検の単元は ×POINTS.focus
  function focusMul(uid) { const u = D.units.find(x => x.id === uid) || {}; return (u.subject === "kanken" || /英検|漢検/.test(u.stage || "")) ? (C.POINTS.focus || 1) : 1; }

  /* ---------- 連続記録 ---------- */
  // ノルマを達成した日に +1。達成しなかった日があると 0（おやすみチケットがあれば自動で使う）
  function markMet(t, d) {
    d.met = true;
    const st = S().streak;
    st.n++; st.best = Math.max(st.best, st.n);
    Store.log("streak", { n: st.n, best: st.best });
    emit({ type: "streak", n: st.n });
    const bonus = C.MILESTONES[st.n];
    if (bonus) {
      earn(bonus, true);
      Store.log("milestone", { n: st.n, pts: bonus });
      emit({ type: "milestone", n: st.n, pts: bonus });
    }
    questStep({ quota: true });
  }
  const isMet = ds => !!(S().days[ds] && S().days[ds].met);
  const isFrozen = ds => S().frozen.includes(ds);
  // 日付が変わったら、きのうまでの日をしめる
  function rollover() {
    const t = today(), s = S();
    let changed = false;
    if (!s.rolled) { s.rolled = addDays(t, -1); changed = true; }
    let ds = addDays(s.rolled, 1);
    while (ds < t) {
      if (s.startDate && ds >= s.startDate && !isMet(ds) && !isFrozen(ds)) {
        if (s.tickets.have > 0) {
          s.tickets.have--; s.frozen.push(ds);
          Store.log("ticket-use", { date: ds, left: s.tickets.have, streak: s.streak.n });
          emit({ type: "ticket-use", date: ds, left: s.tickets.have });
        } else if (s.streak.n > 0) {
          Store.log("streak-reset", { date: ds, prev: s.streak.n });
          emit({ type: "streak-reset", date: ds, prev: s.streak.n });
          s.streak.n = 0;
        }
      }
      s.rolled = ds; ds = addDays(ds, 1); changed = true;
    }
    if (s.frozen.length > 400) s.frozen = s.frozen.slice(-400);
    if (ensureQuests(t)) changed = true;
    if (changed) Store.save(true);
  }
  function streak() { return S().streak.n; }

  /* ---------- おやすみチケット ---------- */
  function buyTicket() {
    const tk = S().tickets, w = wallet();
    if (tk.have >= C.TICKET.max) return { error: "チケットは " + C.TICKET.max + " 枚までです" };
    if (w.balance < C.TICKET.price) return { error: "ポイントが足りません" };
    tk.have++; tk.spent += C.TICKET.price; tk.bought++;
    Store.log("ticket-buy", { pts: C.TICKET.price, have: tk.have });
    Store.save(true);
    return { ok: true };
  }

  /* ---------- デイリークエスト ---------- */
  const QDEF = {
    quota:  { name: () => "今日のノルマを達成する", goal: () => 1 },
    combo:  { name: g => g + "問連続で正解する", goal: q => q.size >= 10 ? 5 : 3 },
    nohint: { name: g => "ヒントなしで " + g + "問 正解する", goal: q => Math.ceil(q.size * q.lessons * 0.6) },
    lv2:    { name: g => "Lv2以上の問題を " + g + "問 正解する", goal: () => 3 },
    acc:    { name: () => "正解率80%以上でレッスンを終える", goal: () => 1 },
    review: { name: g => "出し直しの問題を " + g + "問 解く", goal: () => 3 }
  };
  function seeded(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
  function ensureQuests(t) {
    if (!D) return false;
    if (S().quests && S().quests.date === t) return false;
    const q = quota(), rnd = seeded("q" + t);
    const pool = ["combo", "nohint", "lv2", "acc"];
    if (dueList().length >= 3) pool.push("review");
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const ids = ["quota"].concat(pool.slice(0, 2));
    S().quests = { date: t, cleared: false, list: ids.map(id => { const g = QDEF[id].goal(q); return { id, name: QDEF[id].name(g), goal: g, prog: 0, done: false }; }) };
    return true;
  }
  function questStep(ev) {
    const t = today();
    ensureQuests(t);
    const Q = S().quests;
    if (!Q) return;
    Q.list.forEach(x => {
      if (x.done) return;
      if (x.id === "combo") x.prog = Math.max(x.prog, ev.combo || 0);
      else if (ev[x.id]) x.prog++;
      if (x.prog >= x.goal) {
        x.done = true; x.prog = x.goal;
        Store.log("quest", { id: x.id, name: x.name });
        emit({ type: "quest", name: x.name });
      }
    });
    if (!Q.cleared && Q.list.every(x => x.done)) {
      Q.cleared = true;
      const qp = earn(C.QUEST.bonus);
      const ym = t.slice(0, 7);
      S().questDays[ym] = (S().questDays[ym] || 0) + 1;
      Store.log("quest-clear", { pts: qp, monthDays: S().questDays[ym] });
      emit({ type: "quest-clear", pts: qp, days: S().questDays[ym] });
      if (S().questDays[ym] >= C.QUEST.badgeDays && !S().badges.includes(ym)) {
        S().badges.push(ym);
        Store.log("badge", { ym });
        emit({ type: "badge", ym });
      }
    }
  }

  /* ---------- サボり ---------- */
  // 勉強しなかった日数（最後に勉強した日の次の日〜きのう。チケットを使った日は数えない）
  function idleDays() {
    const last = S().lastStudy;
    if (!last) return 0;
    let n = 0, ds = addDays(last, 1);
    const t = today();
    while (ds < t) { if (!isFrozen(ds)) n++; ds = addDays(ds, 1); }
    return n;
  }
  function decayState() {
    const n = idleDays();
    if (n >= C.DECAY.down) return "down";
    if (n >= C.DECAY.glitch) return "glitch";
    if (n >= C.DECAY.crack) return "crack";
    return "ok";
  }
  // 7日休むとランクが1つ下がる（7日ごとに1回）
  function applyDecay() {
    const n = idleDays();
    if (n < C.DECAY.down || !S().lastStudy) return 0;
    const blocks = Math.floor(n / C.DECAY.down);
    const key = S().lastStudy + ":" + blocks;
    if (S().decayDone === key) return 0;
    const prevBlocks = S().decayDone && S().decayDone.startsWith(S().lastStudy + ":") ? Number(S().decayDone.split(":")[1]) : 0;
    const down = Math.min(S().rank, blocks - prevBlocks);
    S().rank -= down; S().decayDone = key;
    if (down) Store.log("decay", { down, rank: S().rank });
    Store.save(true);
    return down;
  }

  /* ---------- 実力ゲージ・進み具合 ---------- */
  function unitStats(u) {
    const list = unitQs(u);
    const by = {};
    [1, 2, 3, 4].forEach(l => by[l] = { t: 0, m: 0, seen: 0, ok: 0, tries: 0 });
    let m = 0;
    list.forEach(q => {
      const s = S().qs[q.id] || {};
      by[q.lv].t++;
      if (s.mastered) { by[q.lv].m++; m++; }
      if (s.seen) { by[q.lv].seen++; by[q.lv].ok += s.ok || 0; by[q.lv].tries += s.seen; }
    });
    return { total: list.length, mastered: m, by, lv: ctl(u).lv };
  }
  function power() {
    let w = 0, got = 0;
    // v1.43.0 漢検はランク（偏差値の実力ゲージ）に入れない
    openUnits().filter(u => u.subject !== "kanken").forEach(u => unitQs(u.id).forEach(q => { w += q.lv; const s = S().qs[q.id]; if (s) got += q.lv * (s.mastered ? 1 : Math.min(s.box, 2) / 3); }));
    return w ? got / w : 0;
  }

  /* ---------- 苦手なテーマ ---------- */
  // テーマごとの正解率（qsMap を渡すと親のスマホの記録でも計算できる）
  function themeStats(qsMap, unitId) {
    qsMap = qsMap || S().qs;
    const by = {};
    D.questions.forEach(q => {
      if (!q.k || (unitId && q.unit !== unitId)) return;
      const u = D.units.find(x => x.id === q.unit);
      if (!u || u.status !== "open") return;
      const key = q.unit + "|" + q.k;
      const b = by[key] = by[key] || { unit: q.unit, unitName: u.name, k: q.k, tries: 0, ok: 0, n: 0 };
      const s = qsMap[q.id];
      b.n++;
      if (s && s.seen) { b.tries += s.seen; b.ok += s.ok || 0; }
    });
    return Object.values(by).map(b => Object.assign(b, { rate: b.tries ? b.ok / b.tries : null }));
  }
  // 3回以上解いて、正解率が 80% より低いテーマを、低い順に
  function weakThemes(qsMap, n, unitId) {
    return themeStats(qsMap, unitId).filter(b => b.tries >= 3 && b.rate < 0.8).sort((a, b) => a.rate - b.rate || b.tries - a.tries).slice(0, n || 3);
  }

  /* ---------- リクエスト（こういう問題をもっとやりたい） ---------- */
  function request(q) {
    const t = today(), R = S().requests;
    if (R.some(r => r.q === q.id && r.date === t)) return false;
    R.unshift({ q: q.id, unit: q.unit, k: q.k || "", date: t, at: Date.now() });
    if (R.length > 60) R.length = 60;
    Store.log("request", { q: q.id, unit: q.unit, k: q.k || "" });
    Store.save(true);
    return true;
  }

  /* ---------- ポイント・金券 ---------- */
  function wallet() {
    const r = S().redeems;
    const spent = r.filter(x => x.status === "approved").reduce((a, x) => a + x.pts, 0);
    const held = r.filter(x => x.status === "pending").reduce((a, x) => a + x.pts, 0);
    const ym = today().slice(0, 7);
    const month = r.filter(x => x.status !== "rejected" && x.ym === ym).reduce((a, x) => a + x.yen, 0);
    const tk = (S().tickets && S().tickets.spent) || 0;
    return { earned: S().points.earned, balance: S().points.earned - spent - held - tk, held, month, cap: C.GIFT_MONTHLY_CAP };
  }
  function requestGift(gift, yen) {
    const w = wallet();
    if (yen > w.balance) return { error: "ポイントが足りません" };
    if (w.month + yen > w.cap) return { error: "今月の上限（" + w.cap.toLocaleString() + "円）をこえます" };
    const r = { id: "r" + Date.now().toString(36), gift, yen, pts: yen, status: "pending", at: Date.now(), ym: today().slice(0, 7) };
    S().redeems.unshift(r);
    Store.log("redeem", { id: r.id, gift, yen });
    Store.save(true);
    return { ok: true, r };
  }
  function decide(id, ok, from) {
    const r = S().redeems.find(x => x.id === id);
    if (!r || r.status !== "pending") return false;
    r.status = ok ? "approved" : "rejected"; r.decided = Date.now(); r.by = from || "pin";
    Store.log("redeem-" + r.status, { id });
    Store.save(true);
    return true;
  }
  // 親のスマホからの指示を反映
  function applyCommands(cmds) {
    let n = 0;
    (cmds || []).forEach(c => {
      if (c.type === "approve" || c.type === "reject") { if (decide(c.payload.id, c.type === "approve", "remote")) n++; }
      else if (c.type === "set") { Object.assign(S().settings, c.payload); n++; }
      else if (c.type === "rank") { S().rank = c.payload.rank; n++; }
      S().acks.push(c.id);
    });
    if (n) Store.save(true);
    return n;
  }


  /* ---------- v1.17.0 思い出しカード ---------- */
  // 頭の中で答えてからめくり、自分で「わすれた／あやしい／おぼえてた」をつける
  // わすれた → 明日、あやしい → 3日後、おぼえてた → 1週間後（続けて覚えていたら 2週間後 → 1か月後）
  const cardsOf = u => (D.cards || []).filter(c => c.unit === u);
  const cardRec = () => (S().cards = S().cards || {});
  function cardsDue(u) { const t = today(), cs = cardRec(); return cardsOf(u).filter(c => !cs[c.id] || cs[c.id].next <= t); }
  function cardDeck(u) {
    const t = today(), cs = cardRec(), all = cardsOf(u);
    const due = all.filter(c => cs[c.id] && cs[c.id].next <= t).sort((a, b) => cs[a.id].next < cs[b.id].next ? -1 : cs[a.id].next > cs[b.id].next ? 1 : 0);
    const fresh = all.filter(c => !cs[c.id]);
    return due.concat(fresh).slice(0, C.CARDS.size);
  }
  function cardsLearned(u) { const cs = cardRec(); return cardsOf(u).filter(c => cs[c.id] && (cs[c.id].streak || 0) >= 2).length; }
  function cardRate(c, r) {
    const t = today(), cs = cardRec(), x = cs[c.id] || { n: 0, ok: 0, streak: 0 };
    x.n++;
    if (r === 2) { x.ok++; x.streak = (x.streak || 0) + 1; } else x.streak = 0;
    const gap = r === 0 ? 1 : r === 1 ? 3 : [7, 14, 30][Math.min(x.streak, 3) - 1];
    x.next = addDays(t, gap); x.last = t; x.r = r; cs[c.id] = x;
    const d = dayRec(t); d.cardIds = d.cardIds || [];
    let pt = 0;
    if (!d.cardIds.includes(c.id)) { if (d.cardIds.length < C.CARDS.ptMax) pt = earn(C.CARDS.pt); d.cardIds.push(c.id); }
    Store.save();
    return { pt, gap };
  }
  function cardsFinish(u, rs) {
    const d = dayRec(today());
    d.cards = (d.cards || 0) + rs.length;
    Store.log("cards", { unit: u, n: rs.length, ok: rs.filter(x => x.r === 2).length, maybe: rs.filter(x => x.r === 1).length, ng: rs.filter(x => x.r === 0).length, pts: rs.reduce((a, x) => a + x.pt, 0) });
    Store.save(true);
  }

  /* ---------- v1.19.0 暗記道場 ---------- */
  // 島のカードをぜんぶ「おぼえた」にするまで続ける。もう一回 → 3枚あとにまた出る
  // カードの「次に出す日」は変えない（毎日の思い出しカードとは別）。ポイントは思い出しカードと同じ上限を使う
  const dojoRec = () => (S().dojo = S().dojo || {});
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function dojoDeck(u) { return shuffle(cardsOf(u)); }
  function dojoKanji(u, n) {
    return shuffle((D.kanji || []).filter(k => k.unit === u)).slice(0, n || 3).map(k => ({ id: k.id, f: k.f, a: k.a, ch: shuffle([k.a].concat(k.w)) }));
  }
  function dojoGot(c) {
    const d = dayRec(today()); d.cardIds = d.cardIds || [];
    let pt = 0;
    if (!d.cardIds.includes(c.id)) { if (d.cardIds.length < C.CARDS.ptMax) pt = earn(C.CARDS.pt); d.cardIds.push(c.id); }
    Store.save();
    return pt;
  }
  function dojoFinish(u, r) {
    const x = dojoRec()[u] || { clears: 0, best: null, last: null };
    const prev = x.best;
    x.clears++; x.last = today();
    if (prev === null || r.sec < prev) x.best = r.sec;
    dojoRec()[u] = x;
    const d = dayRec(today()); d.dojo = (d.dojo || 0) + 1;
    Store.log("dojo", { unit: u, n: r.n, again: r.again, sec: r.sec, best: x.best, kanji: r.kj + "/" + r.kn, pts: r.pts });
    Store.save(true);
    return { prev, best: x.best, clears: x.clears };
  }
  const dojoInfo = u => dojoRec()[u] || null;
  const dojoCleared = u => !!(dojoRec()[u] && dojoRec()[u].clears);

  window.Engine = {
    setData(d) { D = d; }, get data() { return D; },
    today, addDays, diffDays, norm, grade, checkOne, cutAns,
    qs, ctl, unitQs, openUnits, dueList, quota, week,
    newSession, pick, answer, finish, bossOpen, bossWonToday, examOpen, examPassedToday,
    streak, idleDays, decayState, applyDecay, rollover, isMet, isFrozen, buyTicket, ensureQuests, drain,
    unitStats, power, canEarn, dayLeft, focusMul, startBoost, unitDoneToday, wallet, autoUnit, reviewUnit, themeStats, weakThemes, request, requestGift, decide, applyCommands,
    cardsOf, cardsDue, cardDeck, cardsLearned, cardRate, cardsFinish,
    dojoDeck, dojoKanji, dojoGot, dojoFinish, dojoInfo, dojoCleared,
    _shift(days) { clockOffset += days * 864e5; }
  };
})();
