/* v1.40.0 手書きの自動採点「書き取りパッド」
   書き順データ：KanjiVG（CC BY-SA 3.0, https://kanjivg.tagaini.net）座標は 0〜109
   ・demo  ：書き順アニメ（1画ずつ）
   ・trace ：うすいお手本をなぞる（つぎの1画だけ正解になる）
   ・test  ：何も見ずに書く（どの画から書いても形が合えば入る。書き順ちがいは数えるだけ）
   1画書くごとに判定：合う → きれいな線に置きかわる／合わない → 赤く消える（ミス）
*/
(function () {
  const NS = "http://www.w3.org/2000/svg", N = 24, SIZE = 109;
  let data = null, loading = null, probe = null;
  const cache = {};

  function load() {
    if (data) return Promise.resolve(data);
    if (!loading) loading = fetch("data/strokes.json").then(r => r.json()).then(j => (data = j.k)).catch(e => { loading = null; throw e; });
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
  function pad(el, ch, opt) {
    opt = opt || {};
    const ST = strokesOf(ch);
    el.classList.add("kpad");
    el.innerHTML = `<svg class="kp-svg" viewBox="0 0 ${SIZE} ${SIZE}" aria-hidden="true">
      <g class="kp-guide"><rect x="1.5" y="1.5" width="106" height="106" rx="9"/><path d="M54.5 6v97M6 54.5h97"/></g>
      <g class="kp-model">${ST.map((s, i) => `<path d="${s.d}" data-i="${i}"/>`).join("")}</g>
      <g class="kp-done"></g><g class="kp-miss"></g><g class="kp-hint"></g></svg>
      <canvas class="kp-ink" aria-label="ここに「${opt.label || "漢字"}」を書く"></canvas><div class="kp-num"></div>`;
    const svg = el.querySelector(".kp-svg"), gModel = svg.querySelector(".kp-model"), gDone = svg.querySelector(".kp-done"),
      gMiss = svg.querySelector(".kp-miss"), gHint = svg.querySelector(".kp-hint"), cv = el.querySelector(".kp-ink"), num = el.querySelector(".kp-num");
    const g = cv.getContext("2d"), dpr = Math.min(3, window.devicePixelRatio || 1);
    let mode = "idle", done = [], missRun = 0, pts = [], down = false, timers = [], alive = true;
    const res = { miss: 0, order: 0, hint: false, rev: 0 };
    const fit = () => { const w = el.clientWidth || 240; cv.width = w * dpr; cv.height = w * dpr; };
    fit();
    const clearInk = () => g.clearRect(0, 0, cv.width, cv.height);
    const later = (f, ms) => { const t = setTimeout(() => { if (alive) f(); }, ms); timers.push(t); return t; };
    function addDone(i, anim) {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", ST[i].d); p.setAttribute("class", "kp-st" + (anim ? " in" : ""));
      if (anim) { p.style.strokeDasharray = ST[i].len + 1; p.style.strokeDashoffset = ST[i].len + 1; }
      gDone.appendChild(p);
      if (anim) requestAnimationFrame(() => requestAnimationFrame(() => { p.style.strokeDashoffset = 0; }));
    }
    function paintModel() {
      el.dataset.mode = mode;
      $$(gModel.children).forEach((p, i) => p.classList.toggle("next", mode === "trace" && i === done.length));
      num.textContent = mode === "test" || mode === "trace" ? `${done.length} / ${ST.length}画` : "";
    }
    const $$ = c => Array.from(c);
    function reset() {
      gDone.innerHTML = ""; gMiss.innerHTML = ""; gHint.innerHTML = ""; done = []; missRun = 0; clearInk(); paintModel();
    }
    function showHint() {
      const i = mode === "trace" ? done.length : ST.findIndex((s, k) => !done.includes(k));
      if (i < 0) return;
      gHint.innerHTML = `<path d="${ST[i].d}" class="kp-hp"/>`;
      later(() => { gHint.innerHTML = ""; }, 1600);
    }
    function finish() {
      mode = "fin"; paintModel(); el.classList.add("fin");
      opt.onDone && opt.onDone(Object.assign({}, res));
    }
    function missStroke(p, rev) {
      res.miss++; missRun++; if (rev) res.rev++;
      const pl = document.createElementNS(NS, "polyline");
      pl.setAttribute("points", p.map(x => x.map(v => v.toFixed(1)).join(",")).join(" "));
      pl.setAttribute("class", "kp-x"); gMiss.appendChild(pl);
      later(() => pl.remove(), 650);
      el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake");
      opt.onMiss && opt.onMiss(Object.assign({ rev }, res));
      if (missRun >= 3) { res.hint = true; showHint(); missRun = 0; opt.onHint && opt.onHint(); }
    }
    function endStroke() {
      clearInk();
      if (pts.length < 1) return;
      const p = pts.map(([x, y]) => [x / (cv.width / dpr) * SIZE, y / (cv.height / dpr) * SIZE]);
      pts = [];
      if (mode === "trace") {
        const i = done.length, j = judge(p, ST[i], 1.35);
        if (j.ok) { done.push(i); missRun = 0; addDone(i, true); opt.onStroke && opt.onStroke(i); }
        else missStroke(p, j.rev);
      } else if (mode === "test") {
        const next = ST.findIndex((s, k) => !done.includes(k));
        let best = -1, bs = 1e9, rev = false;
        ST.forEach((s, k) => {
          if (done.includes(k)) return;
          const j = judge(p, s);
          if (j.ok && (k === next ? j.score * 0.8 : j.score) < bs) { bs = k === next ? j.score * 0.8 : j.score; best = k; }
          if (!j.ok && j.rev && k === next) rev = true;
        });
        if (best >= 0) { if (best !== next) res.order++; done.push(best); missRun = 0; addDone(best, true); opt.onStroke && opt.onStroke(best); }
        else missStroke(p, rev);
      }
      paintModel();
      if (done.length === ST.length) later(finish, 260);
    }
    const pos = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left), (e.clientY - b.top)]; };
    const pen = () => { const w = cv.width / dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = g.fillStyle = "rgba(244,241,255,.92)"; g.lineWidth = Math.max(4, w * 0.045); };
    cv.onpointerdown = e => {
      if (mode !== "trace" && mode !== "test") return;
      e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      down = true; const p = pos(e); pts = [p]; pen(); g.beginPath(); g.arc(p[0], p[1], g.lineWidth / 2, 0, Math.PI * 2); g.fill();
      opt.onInk && opt.onInk();
    };
    cv.onpointermove = e => {
      if (!down) return; e.preventDefault();
      const p = pos(e), l = pts[pts.length - 1];
      if (dist(p, l) < 1.2) return;
      pen(); g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(p[0], p[1]); g.stroke(); pts.push(p);
    };
    cv.onpointerup = cv.onpointercancel = e => { if (!down) return; down = false; endStroke(); };

    function demo(speed) {
      speed = speed || 1;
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
        later(() => { mode = "idle"; paintModel(); num.textContent = `${ST.length}画`; ok(); }, t + 200);
      });
    }
    function show() { mode = "show"; reset(); ST.forEach((s, i) => addDone(i, false)); el.classList.add("fin"); num.textContent = `${ST.length}画`; }
    function start(m) { timers.forEach(clearTimeout); timers = []; mode = m; el.classList.remove("fin"); reset(); }
    paintModel();
    return {
      demo, show, start, reset: () => { if (mode === "trace" || mode === "test") reset(); }, hint: showHint,
      get mode() { return mode; }, get res() { return res; }, strokes: ST.length,
      // テスト用：お手本の線をそのままなぞったことにする
      _auto(k) { if (k == null) k = ST.findIndex((x, i) => !done.includes(i)); const s = ST[k]; if (!s) return; const w = cv.width / dpr; pts = s.pts.map(([x, y]) => [x / SIZE * w, y / SIZE * w]); endStroke(); },
      _wrong() { const w = cv.width / dpr; pts = [[w * .08, w * .92], [w * .5, w * .5], [w * .92, w * .08]]; endStroke(); },
      destroy() { alive = false; timers.forEach(clearTimeout); }
    };
  }
  // ミニ表示（できた字を枠に出す）
  function mini(ch) {
    return `<svg class="kp-mini" viewBox="0 0 ${SIZE} ${SIZE}" aria-label="${ch}"><g>${data[ch].map(d => `<path d="${d}"/>`).join("")}</g></svg>`;
  }
  window.Kaki = { load, has, pad, mini, judge, _strokes: strokesOf };
})();
