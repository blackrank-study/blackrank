/* 手書きの自動採点「書き取りパッド」
   書き順データ：KanjiVG（CC BY-SA 3.0, https://kanjivg.tagaini.net）座標は 0〜109
   ・demo  ：書き順アニメ（1画ずつ）
   ・write ：何も見ずに書く。線は書いたまま残す（補正しない・なぞりはなし）
   ・rev   ：「できた」でまとめて判定 → お手本が後ろにうすく重なる（どの画から書いても形が合えば入る。書き順ちがいは数えるだけ）
*/
(function () {
  const NS = "http://www.w3.org/2000/svg", N = 24, SIZE = 109;
  let data = null, loading = null, probe = null;
  const cache = {};

  function load() {
    if (data) return Promise.resolve(data);
    if (!loading) loading = window.addU("strokes").then(() => (data = window.STROKES)).catch(e => { loading = null; throw e; });
    return loading;
  }
  const has = w => !!data && [...(w || "")].every(ch => data[ch]);

  /* ---------- 形をくらべる ---------- */
  function sampleD(d) {
    if (!probe) {
      const s = document.createElementNS(NS, "svg");
      s.setAttribute("width", "0"); s.setAttribute("height", "0");
      s.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden";
      probe = document.createElementNS(NS, "path"); s.appendChild(probe); document.body.appendChild(s);
    }
    probe.setAttribute("d", d);
    const L = probe.getTotalLength(), pts = [];
    for (let i = 0; i < N; i++) { const p = probe.getPointAtLength(L * i / (N - 1)); pts.push([p.x, p.y]); }
    return { pts, len: L };
  }
  function strokesOf(ch) {
    if (cache[ch]) return cache[ch];
    return (cache[ch] = data[ch].map(d => Object.assign({ d }, sampleD(d))));
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function plen(p) { let s = 0; for (let i = 1; i < p.length; i++) s += dist(p[i - 1], p[i]); return s; }
  function resample(p, n) {
    if (p.length === 1) return Array.from({ length: n }, () => p[0].slice());
    const L = plen(p), out = [p[0].slice()];
    if (!L) return Array.from({ length: n }, () => p[0].slice());
    const step = L / (n - 1); let acc = 0, i = 1, prev = p[0].slice();
    while (out.length < n - 1 && i < p.length) {
      const d = dist(prev, p[i]);
      if (acc + d >= step) { const t = (step - acc) / d; prev = [prev[0] + t * (p[i][0] - prev[0]), prev[1] + t * (p[i][1] - prev[1])]; out.push(prev.slice()); acc = 0; }
      else { acc += d; prev = p[i].slice(); i++; }
    }
    while (out.length < n) out.push(p[p.length - 1].slice());
    return out;
  }
  const mean = (a, b) => a.reduce((s, p, i) => s + dist(p, b[i]), 0) / a.length;
  // 1画の判定。th が大きいほどあまい
  function judge(user, st, loose) {
    const u = resample(user, N), ul = plen(user);
    const fwd = mean(u, st.pts), rev = mean(u, st.pts.slice().reverse());
    const th = Math.min(19, 10.5 + st.len * 0.07) * (loose || 1);
    const short = st.len < 14, ratio = ul / Math.max(st.len, 1);
    const sizeOk = short ? ul < 34 : ratio > 0.4 && ratio < 2.4;
    // 書きはじめ→書きおわりの向き（長い画だけ）：横線と縦線、逆向きを見分ける
    let cos = 1;
    if (st.len > 18 && ul > 8) {
      const a = [u[N - 1][0] - u[0][0], u[N - 1][1] - u[0][1]], b = [st.pts[N - 1][0] - st.pts[0][0], st.pts[N - 1][1] - st.pts[0][1]];
      const na = Math.hypot(a[0], a[1]), nb = Math.hypot(b[0], b[1]);
      if (na > 6 && nb > 6) cos = (a[0] * b[0] + a[1] * b[1]) / (na * nb);
    }
    return { ok: fwd <= th && sizeOk && cos > 0.55, rev: !short && rev <= th && sizeOk && (rev < fwd * 0.6 || cos < -0.55), score: fwd };
  }

  /* ---------- パッド ---------- */
  // v1.41.0 紙と同じ書き方：線は指の動きのまま残す（補正しない）。書きおわって「できた」で、まとめて判定
  // 判定のあと、お手本が後ろにうすく重なる。合わない線は赤、書きわすれた画はお手本がオレンジで光る
  function pad(el, ch, opt) {
    opt = opt || {};
    const ST = strokesOf(ch);
    // 前の字の「判定ずみ」の印を先に消す（残っていると、次の答えが一瞬だけ見えてしまう）
    el.classList.add("kpad"); el.classList.remove("fin"); el.dataset.mode = "idle";
    el.innerHTML = `<svg class="kp-svg" viewBox="0 0 ${SIZE} ${SIZE}" aria-hidden="true">
      <g class="kp-guide"><rect x="1.5" y="1.5" width="106" height="106" rx="9"/><path d="M54.5 6v97M6 54.5h97"/></g>
      <g class="kp-model"></g>
      <g class="kp-done"></g><g class="kp-hint"></g></svg>
      <canvas class="kp-ink" aria-label="ここに「${opt.label || "漢字"}」を書く"></canvas><div class="kp-num"></div>`;
    const svg = el.querySelector(".kp-svg"), gModel = svg.querySelector(".kp-model"), gDone = svg.querySelector(".kp-done"),
      gHint = svg.querySelector(".kp-hint"), cv = el.querySelector(".kp-ink"), num = el.querySelector(".kp-num");
    const g = cv.getContext("2d"), dpr = Math.min(3, window.devicePixelRatio || 1);
    let mode = "idle", ink = [], marks = null, pts = null, timers = [], alive = true;
    let res = { miss: 0, order: 0, hint: 0, rev: 0, extra: 0, lack: 0, short: 0 };
    // お手本の線は、判定したときに初めて画面に入れる（書いている間は、どこにも答えがない）
    const model = on => { gModel.innerHTML = on ? ST.map((s, i) => `<path d="${s.d}" data-i="${i}"/>`).join("") : ""; };
    const W = () => cv.width / dpr;
    const fit = () => { const w = el.clientWidth || 240; cv.width = w * dpr; cv.height = w * dpr; };
    fit();
    const later = (f, ms) => { const t = setTimeout(() => { if (alive) f(); }, ms); timers.push(t); return t; };
    const $$ = c => Array.from(c);
    const lw = () => Math.max(2.5, W() * 0.027);  // v1.42.0 細く（画数の多い字も書けるように）
    function line(p, color) {
      // p は 0〜109 の座標。書いたとおりの点をそのままつなぐ（なめらかにしない）
      const k = W() / SIZE;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = g.fillStyle = color; g.lineWidth = lw();
      if (p.length === 1) { g.beginPath(); g.arc(p[0][0] * k, p[0][1] * k, g.lineWidth / 2, 0, Math.PI * 2); g.fill(); return; }
      g.beginPath(); g.moveTo(p[0][0] * k, p[0][1] * k); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0] * k, p[i][1] * k); g.stroke();
    }
    // 判定のあとは書いた線を少しすかして、後ろのお手本が見えるようにする
    const INK = "rgba(244,241,255,.92)", SEE = "rgba(244,241,255,.5)", BAD = "rgba(255,92,112,.8)", GOOD = "rgba(120,240,200,.6)";
    function redraw() {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      ink.forEach((p, i) => line(p, marks ? (marks[i] ? (opt.good === true ? GOOD : SEE) : BAD) : INK));
    }
    function paint() {
      el.dataset.mode = mode;
      num.textContent = mode === "write" ? (ink.length ? `${ink.length}画` : "") : mode === "rev" || mode === "show" ? `${ST.length}画` : "";
      opt.onChange && opt.onChange(ink.length);
    }
    function reset() {
      gDone.innerHTML = ""; gHint.innerHTML = ""; ink = []; marks = null; pts = null;
      model(false);
      res = { miss: 0, order: 0, hint: 0, rev: 0, extra: 0, lack: 0, short: 0 };
      redraw(); paint();
    }
    // ヒント：押したときだけ、つぎの1画（書いた画数のつぎ）をうすく見せる
    function showHint() {
      if (mode !== "write") return false;
      const i = Math.min(ink.length, ST.length - 1);
      res.hint++;
      gHint.innerHTML = `<path d="${ST[i].d}" class="kp-hp"/>`;
      later(() => { gHint.innerHTML = ""; }, 1800);
      return true;
    }
    function undo() { if (mode !== "write" || !ink.length) return; ink.pop(); redraw(); paint(); }
    function clear() { if (mode !== "write") return; ink = []; redraw(); paint(); }
    // まとめて判定：書いた順に、まだ使っていないお手本の画と形をくらべる（書き順どおりの画を少し優先）
    function grade() {
      if (mode !== "write") return null;
      const used = [], m = [];
      let rev = 0, order = 0;
      ink.forEach(p => {
        const next = ST.findIndex((s, k) => !used.includes(k));
        let best = -1, bs = 1e9, r = false;
        ST.forEach((s, k) => {
          if (used.includes(k)) return;
          const j = judge(p, s, opt.loose), sc = k === next ? j.score * 0.8 : j.score;
          if (j.ok && sc < bs) { bs = sc; best = k; }
          if (!j.ok && j.rev && k === next) r = true;
        });
        if (best >= 0) { if (best !== next) order++; used.push(best); m.push(true); }
        else { m.push(false); if (r) rev++; }
      });
      const extra = m.filter(x => !x).length, lack = ST.length - used.length, short = Math.max(0, ST.length - ink.length);
      // short：画数そのものが足りない（書きわすれ）。これは見のがさない
      res = Object.assign(res, { order, rev, extra, lack, short, miss: Math.max(extra, lack) });
      model(true); marks = m; mode = "rev"; el.classList.add("fin");
      ST.forEach((s, k) => { if (!used.includes(k)) gModel.children[k].classList.add("lack"); });
      redraw(); paint();
      return Object.assign({}, res);
    }
    // 正解・不正解が決まったあと、書いた線の色をそろえる
    function settle(ok) { opt.good = ok; if (marks) redraw(); }
    // 判定の色をやめて、書いたままの線にもどす（お手本と並べるとき）
    function plain() { marks = null; redraw(); }
    const pos = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * SIZE, (e.clientY - b.top) / b.height * SIZE]; };
    cv.onpointerdown = e => {
      if (mode !== "write") return;
      e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      pts = [pos(e)]; line(pts, INK);
      opt.onInk && opt.onInk();
    };
    cv.onpointermove = e => {
      if (!pts) return; e.preventDefault();
      const p = pos(e), l = pts[pts.length - 1];
      if (dist(p, l) < 0.5) return;
      pts.push(p); line([l, p], INK);
    };
    cv.onpointerup = cv.onpointercancel = () => { if (!pts) return; ink.push(pts); pts = null; paint(); };

    function demo(speed) {
      speed = speed || 1;
      timers.forEach(clearTimeout); timers = [];
      mode = "demo"; reset(); el.classList.remove("fin");
      return new Promise(ok => {
        let t = 250;
        ST.forEach((s, i) => {
          const dur = Math.max(260, s.len * 9) / speed;
          later(() => {
            const p = document.createElementNS(NS, "path");
            p.setAttribute("d", s.d); p.setAttribute("class", "kp-st demo");
            p.style.strokeDasharray = s.len + 1; p.style.strokeDashoffset = s.len + 1; p.style.transition = `stroke-dashoffset ${dur}ms linear`;
            gDone.appendChild(p); num.textContent = `${i + 1} / ${ST.length}画`;
            requestAnimationFrame(() => requestAnimationFrame(() => { p.style.strokeDashoffset = 0; }));
          }, t);
          t += dur + 140 / speed;
        });
        later(() => { mode = "idle"; paint(); num.textContent = `${ST.length}画`; ok(); }, t + 200);
      });
    }
    // お手本だけを見せる（「わからない」のとき）
    function show() {
      mode = "show"; reset();
      gDone.innerHTML = ST.map(s => `<path d="${s.d}" class="kp-st"/>`).join("");
      el.classList.add("fin"); paint();
    }
    function start() { timers.forEach(clearTimeout); timers = []; mode = "write"; el.classList.remove("fin"); reset(); }
    paint();
    return {
      demo, show, start, grade, undo, clear, settle, plain, hint: showHint,
      get mode() { return mode; }, get res() { return res; }, get ink() { return ink.length; }, strokes: ST.length,
      // テスト用：お手本の線をそのまま書いたことにする（k を省くと書き順どおりのつぎの画）
      _auto(k) { if (mode !== "write") return; if (k == null) k = ink.length; const s = ST[k]; if (!s) return; ink.push(s.pts.map(x => x.slice())); redraw(); paint(); },
      _wrong() { if (mode !== "write") return; ink.push([[9, 100], [54, 54], [100, 9]]); redraw(); paint(); },
      destroy() { alive = false; timers.forEach(clearTimeout); }
    };
  }

  // ミニ表示（できた字を枠に出す）
  function mini(ch) {
    return `<svg class="kp-mini" viewBox="0 0 ${SIZE} ${SIZE}" aria-label="${ch}"><g>${data[ch].map(d => `<path d="${d}"/>`).join("")}</g></svg>`;
  }
  window.Kaki = { load, has, pad, mini, judge, _strokes: strokesOf };
})();
