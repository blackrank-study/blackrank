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
  function grade(q, answer) {
    if (q.c) return { ok: answer === q.ans, parts: [answer === q.ans] };
    const parts = q.inp.map((_, k) => checkOne(answer[k] || "", q.ans[k]));
    return { ok: parts.every(Boolean), parts };
  }

  /* ---------- 問題の状態 ---------- */
  const qs = id => (S().qs[id] = S().qs[id] || { box: 0, seen: 0, ok: 0, ng: 0, due: null, last: null, counted: null, mastered: false });
  const unitQs = u => D.questions.filter(q => q.unit === u);
  const openUnits = () => D.units.filter(u => u.status === "open");
  const ctl = u => (S().unitCtl[u] = S().unitCtl[u] || { lv: 1, okRun: 0, ngRun: 0 });

  function dueList() {
    const t = today();
    return D.questions.filter(q => { const s = S().qs[q.id]; return s && !s.mastered && s.due && s.due <= t && openUnits().some(u => u.id === q.unit); });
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

  /* ---------- 出題 ---------- */
  function newSession(unitId, opts) {
    opts = opts || {};
    const qt = quota();
    const unit = unitId || (openUnits()[0] || {}).id;
    const due = dueList().filter(q => !unitId || q.unit === unitId).map(q => q.id);
    const size = opts.size || qt.size;
    const nReview = opts.reviewOnly ? Math.min(size, due.length) : Math.min(due.length, Math.ceil(size / 2));
    return {
      unit, size: opts.reviewOnly ? Math.max(1, nReview) : size,
      reviews: due.slice(0, nReview),
      used: [], results: [], i: 0, combo: 0, maxCombo: 0, pts: 0,
      lvStart: ctl(unit).lv, lvEvents: [], newMastered: [],
      award: qt.unlimited || !qt.met, reviewOnly: !!opts.reviewOnly,
      started: Date.now()
    };
  }
  function pick(sess) {
    if (sess.i >= sess.size) return null;
    // 1) 出し直しの問題
    while (sess.reviews.length) {
      const id = sess.reviews.shift();
      if (!sess.used.includes(id)) { const q = D.questions.find(x => x.id === id); if (q) { sess.used.push(id); return { q, review: true }; } }
    }
    if (sess.reviewOnly) return null;
    // 2) いまの Lv の新しい問題
    const lv = ctl(sess.unit).lv, t = today();
    const lastA = sess.used.length ? (D.questions.find(x => x.id === sess.used[sess.used.length - 1]) || {}).a : null;
    const pool = unitQs(sess.unit).filter(q => !sess.used.includes(q.id));
    const score = q => {
      const s = S().qs[q.id];
      let p = Math.abs(q.lv - lv) * 100;
      if (q.lv > lv) p += 20;               // 上より下を先に
      if (!s || !s.seen) p += 0;            // まだ解いていない
      else if (s.mastered) p += 400;
      else if (s.due && s.due > t) p += 200; // 出し直しの日を待っている
      else if (s.last === t) p += 300;
      else p += 50;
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
      s.ng++; s.box = 0; s.mastered = false; s.due = addDays(t, 1); // 1日後→3日後→7日後
    }
    // Lv 自動調整（3問連続正解でアップ、2回つづけてまちがえたらダウン）
    if (!item.review) {
      if (ok && !h2) { c.okRun++; c.ngRun = 0; } else if (!ok) { c.ngRun++; c.okRun = 0; } else { c.okRun = 0; }
      if (c.okRun >= 3 && c.lv < 4) { c.lv++; c.okRun = 0; lvChange = 1; }
      if (c.ngRun >= 2 && c.lv > 1) { c.lv--; c.ngRun = 0; lvChange = -1; }
      if (lvChange) sess.lvEvents.push({ at: sess.i, d: lvChange, lv: c.lv });
    }
    // ポイント
    let pts = 0;
    if (sess.award) {
      pts = ok ? C.POINTS.lv[q.lv] : C.POINTS.wrong;
      if (ok && h2) pts = Math.ceil(pts / 2);
      if (ok && item.review) pts += C.POINTS.reviewBonus;
    }
    sess.combo = ok ? sess.combo + 1 : 0;
    sess.maxCombo = Math.max(sess.maxCombo, sess.combo);
    sess.pts += pts;
    sess.results.push({ id: q.id, ok, hints, lv: q.lv, review: item.review, pts });
    sess.i++;
    S().points.earned += pts;
    const d = S().days[t] = S().days[t] || { q: 0, ok: 0, pts: 0, lessons: 0, sec: 0 };
    d.q++; if (ok) d.ok++; d.pts += pts;
    if (!S().startDate) S().startDate = t;
    S().lastStudy = t;
    Store.log("answer", { q: q.id, unit: q.unit, lv: q.lv, ok, hints, review: item.review, pts, given: Array.isArray(given) ? given.join(" / ") : (q.c ? q.c[given] : given) });
    Store.save();
    return { ok, parts: g.parts, pts, mastered, lvChange, lv: c.lv };
  }

  function finish(sess) {
    const t = today(), d = S().days[t] = S().days[t] || { q: 0, ok: 0, pts: 0, lessons: 0, sec: 0 };
    let bonus = 0;
    if (sess.award && !sess.reviewOnly && sess.results.length >= sess.size) { bonus = C.POINTS.lessonBonus; S().points.earned += bonus; d.pts += bonus; }
    if (!sess.reviewOnly) d.lessons = (d.lessons || 0) + 1;
    d.sec = (d.sec || 0) + Math.round((Date.now() - sess.started) / 1000);
    sess.bonus = bonus;
    Store.log("lesson", { unit: sess.unit, n: sess.results.length, ok: sess.results.filter(r => r.ok).length, pts: sess.pts + bonus, lv: ctl(sess.unit).lv, sec: Math.round((Date.now() - sess.started) / 1000) });
    Store.save(true);
    return sess;
  }

  /* ---------- 連続日数・サボり ---------- */
  function streak() {
    let n = 0, t = today();
    const has = ds => (S().days[ds] && S().days[ds].q > 0);
    if (!has(t)) t = addDays(t, -1);
    while (has(t)) { n++; t = addDays(t, -1); }
    return n;
  }
  function idleDays() { return S().lastStudy ? diffDays(S().lastStudy, today()) : 0; }
  function decayState() {
    const n = idleDays();
    if (n >= C.DECAY.down) return "down";
    if (n >= C.DECAY.glitch) return "glitch";
    if (n >= C.DECAY.crack) return "crack";
    return "ok";
  }
  // 14日あいたらランクが1つ下がる（14日ごとに1回）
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
    openUnits().forEach(u => unitQs(u.id).forEach(q => { w += q.lv; const s = S().qs[q.id]; if (s) got += q.lv * (s.mastered ? 1 : Math.min(s.box, 2) / 3); }));
    return w ? got / w : 0;
  }

  /* ---------- ポイント・金券 ---------- */
  function wallet() {
    const r = S().redeems;
    const spent = r.filter(x => x.status === "approved").reduce((a, x) => a + x.pts, 0);
    const held = r.filter(x => x.status === "pending").reduce((a, x) => a + x.pts, 0);
    const ym = today().slice(0, 7);
    const month = r.filter(x => x.status !== "rejected" && x.ym === ym).reduce((a, x) => a + x.yen, 0);
    return { earned: S().points.earned, balance: S().points.earned - spent - held, held, month, cap: C.GIFT_MONTHLY_CAP };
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

  window.Engine = {
    setData(d) { D = d; }, get data() { return D; },
    today, addDays, diffDays, norm, grade, checkOne,
    qs, ctl, unitQs, openUnits, dueList, quota, week,
    newSession, pick, answer, finish,
    streak, idleDays, decayState, applyDecay,
    unitStats, power, wallet, requestGift, decide, applyCommands,
    _shift(days) { clockOffset += days * 864e5; }
  };
})();
