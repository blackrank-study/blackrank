/* 効果音（ファイルなし・その場で計算して作る）と振動
   音は5種類。SFX.set({kit:"stone"}) で切りかえる。種類の一覧は SFX.kits */
(function () {
  const SR = 44100, TAU = Math.PI * 2;
  const st = n => Math.pow(2, n / 12);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };

  /* ---- 音の部品 ---- */
  // 響く物：倍音 [比, 強さ, 消えるまでの秒] を重ねる
  function modal(o, t, f, parts, v, atk = 0.002) {
    const s = Math.round(t * SR);
    for (const [r, a, d] of parts) {
      const w = TAU * f * r / SR;
      if (f * r > 15000) continue;
      const n = Math.min(o.length - s, Math.round(d * 1.3 * SR)), k = -5 / (d * SR), A = atk * SR, fade = 0.2 * n;
      for (let i = 0; i < n; i++) o[s + i] += v * a * Math.sin(w * i) * Math.exp(k * i) * Math.min(1, i / A) * Math.min(1, (n - i) / fade);
    }
  }
  // こすれ・当たりの雑音（帯域をしぼる）
  function hiss(o, t, d, fc, q, v, fc2) {
    const s = Math.round(t * SR), n = Math.min(o.length - s, Math.round(d * SR));
    let lo = 0, bd = 0;
    for (let i = 0; i < n; i++) {
      const x = i / n, f = 2 * Math.sin(Math.PI * Math.min(fc2 ? fc * Math.pow(fc2 / fc, x) : fc, 7000) / SR);
      const hi = rnd() - lo - bd / q; bd += f * hi; lo += f * bd;
      o[s + i] += v * bd * Math.min(1, i / 40) * (1 - x) * (1 - x);
    }
  }
  // 沈む音：高さが f0 から f1 へ落ちる
  function thud(o, t, f0, f1, d, v) {
    const s = Math.round(t * SR), n = Math.min(o.length - s, Math.round(d * SR)); let p = 0;
    for (let i = 0; i < n; i++) {
      p += TAU * (f1 + (f0 - f1) * Math.exp(-i / (0.02 * SR))) / SR;
      o[s + i] += v * (Math.sin(p) + 0.25 * Math.sin(2 * p)) * Math.exp(-5 * i / n) * Math.min(1, i / 60) * Math.min(1, (n - i) / 200);
    }
  }
  // はじいた弦：bend は半音いくつ分ずれながら鳴るか
  function pluck(o, t, f, d, v, soft = 0.5, bend = 0) {
    const s = Math.round(t * SR), n = Math.min(o.length - s, Math.round(d * SR));
    const N = 4096, b = new Float32Array(N), L0 = SR / f;
    let y = 0, z = 0; const L = Math.ceil(L0), ex = new Float32Array(L);
    for (let i = 0; i < L; i++) { y += (1 - soft) * 0.6 * (rnd() - y); z += (1 - soft) * 0.9 * (y - z); ex[i] = z; }
    const m = ex.reduce((a, c) => a + c, 0) / L, pos = Math.round(L * 0.18);
    const loss = Math.pow(0.001, 1 / (f * d));
    let w = 0, pr = 0;
    for (let i = 0; i < n; i++) {
      const len = SR / (f * st(bend * (1 - Math.exp(-i / (0.07 * SR))))) - 0.25;
      let r = w - len; while (r < 0) r += N;
      const i0 = Math.floor(r), fr = r - i0, c = b[i0 % N] * (1 - fr) + b[(i0 + 1) % N] * fr;
      const e = i < L ? ex[i] - m - (i >= pos ? 0.6 * (ex[i - pos] - m) : 0) : 0;
      const x = e + loss * (0.75 * c + 0.25 * pr); pr = c;
      b[w] = x; w = (w + 1) % N;
      o[s + i] += v * x * Math.min(1, (n - i) / (0.1 * SR));
    }
  }
  // 部屋の響き
  function room(o, mix, len) {
    const wet = new Float32Array(o.length);
    for (const T of [1423, 1637, 1811, 1999]) {
      const b = new Float32Array(T), g = Math.pow(0.001, T / SR / len); let i = 0, lp = 0;
      for (let n = 0; n < o.length; n++) { const y = b[i]; lp = y * 0.65 + lp * 0.35; b[i] = o[n] + lp * g; wet[n] += y * 0.25; i = (i + 1) % T; }
    }
    for (const T of [241, 83]) {
      const b = new Float32Array(T); let i = 0;
      for (let n = 0; n < o.length; n++) { const y = b[i], x = wet[n]; b[i] = x + y * 0.6; wet[n] = y - 0.6 * b[i]; i = (i + 1) % T; }
    }
    for (let n = 0; n < o.length; n++) o[n] += mix * wet[n];
  }

  /* ---- 楽器 ---- */
  const YO = [0, 2, 5, 7, 9, 12, 14, 17, 19, 21, 24];
  const koto = (o, t, k, v, d = 1.1, soft = 0.35, bend = 0) => pluck(o, t, 440 * st(YO[k]), d, v, soft, bend);
  const felt = (o, t, n, v, d = 0.8) => { modal(o, t, 349 * st(n), [[1, 1, d], [2.002, 0.45, d * 0.6], [3.01, 0.16, d * 0.35], [4.03, 0.06, d * 0.2]], v, 0.007); hiss(o, t, 0.03, 700, 0.8, v * 0.22); };
  const stone = (o, t, f, v) => { thud(o, t, f * 1.7, f * 0.62, 0.11, v); modal(o, t, f * 2.4, [[1, 0.5, 0.045], [1.83, 0.3, 0.03]], v, 0.001); };
  const take = (o, t, n, v, d = 1) => { modal(o, t, 392 * st(n), [[1, 1, 0.24 * d], [2.98, 0.22, 0.07 * d], [5.1, 0.07, 0.03]], v, 0.004); hiss(o, t, 0.09 * d, 392 * st(n) * 2, 5, v * 0.16); };
  const dou = (o, t, n, v, d = 1) => { modal(o, t, 262 * st(n), [[1, 0.8, 1.3 * d], [1.005, 0.4, 1.3 * d], [2, 0.6, 0.9 * d], [2.41, 0.28, 0.6 * d], [3.02, 0.2, 0.45 * d], [4.2, 0.08, 0.2 * d]], v, 0.008); };
  const gen = (o, t, n, v, d = 1, bend = 0) => { pluck(o, t, 196 * st(n), 1.1 * d, v * 3, 0.93, bend); if (!bend) modal(o, t, 196 * st(n), [[1, 0.35, 0.55 * d], [2, 0.16, 0.35 * d]], v, 0.004); thud(o, t, 300, 150, 0.05, v * 0.12); };
  const seq = (a, dt, fn) => a.forEach((x, i) => fn(x, i * dt, i));

  /* ---- 音の種類 → 場面ごとの音。o は書きこむ波形、n は段 ---- */
  const KIT = {
    stone: { room: [0.1, 0.6], s: {
      tap: o => stone(o, 0, 330, 1),
      pick: o => { stone(o, 0, 300, 0.7); felt(o, 0.012, 7, 0.8, 0.35); },
      key: o => stone(o, 0, 560, 1),
      ok: o => { felt(o, 0, 9, 0.8, 0.6); felt(o, 0.1, 16, 0.9, 1); felt(o, 0.1, 4, 0.5, 1); },
      combo: (o, n) => { seq([4, 9, 11, 16, 21].slice(0, n + 2), 0.08, (x, t) => felt(o, t, x, 0.8, 0.9)); felt(o, 0, -3, 0.5, 1); },
      ng: o => { stone(o, 0, 230, 0.8); felt(o, 0, -1, 0.7, 0.35); felt(o, 0.12, -3, 0.7, 0.45); },
      hint: o => seq([16, 14], 0.12, (x, t) => felt(o, t, x, 0.8, 0.5)),
      ord: (o, n) => { stone(o, 0, 300, 0.4); felt(o, 0, [0, 4, 7, 9, 14, 16, 19, 21, 26, 28, 31][n], 0.9, 0.45); },
      coin: o => seq([0, 2, 5, 7], 0.13, (k, t) => { stone(o, t, 640, 0.4); felt(o, t + 0.01, 19 + k, 0.8, 0.3); }),
      coinUp: (o, n) => { stone(o, 0, 640, 0.4); felt(o, 0.01, 14 + n * 1.5, 0.8, 0.3); },
      chord: o => seq([-8, -1, 4, 9, 11, 16], 0.035, (x, t) => felt(o, t, x, 0.5, 1.8)),
      fanfare: o => { [[-8, 4, 11], [-3, 9, 13], [-1, 8, 16]].forEach((c, i) => c.forEach(x => felt(o, i * 0.27, x, 0.5, 0.8))); [-15, -3, 4, 9, 16, 21].forEach((x, i) => felt(o, 0.84 + i * 0.03, x, 0.5, 2)); },
      ordDone: o => seq([-3, 4, 9, 13, 16], 0.04, (x, t) => felt(o, 0.1 + t, x, 0.5, 1.1)),
      lvup: o => { seq([4, 9, 11], 0.09, (x, t) => felt(o, t, x, 0.8, 0.6)); [4, 11, 16].forEach(x => felt(o, 0.3, x, 0.55, 1.1)); },
      glitch: o => { stone(o, 0, 220, 0.8); felt(o, 0, 1, 0.7, 0.7); felt(o, 0.24, -4, 0.7, 1.1); },
      don: o => { thud(o, 0, 300, 82, 0.3, 1); stone(o, 0, 260, 0.6); },
      clash: o => { thud(o, 0, 460, 72, 0.4, 1.1); stone(o, 0, 420, 0.9); stone(o, 0.045, 300, 0.7); hiss(o, 0, 0.16, 800, 0.7, 0.9); },
      whoosh: o => { hiss(o, 0, 0.26, 420, 1.6, 1, 1500); felt(o, 0.1, 9, 0.12, 0.3); },
      hit: o => { thud(o, 0, 420, 90, 0.24, 1); stone(o, 0, 420, 0.8); hiss(o, 0, 0.05, 900, 0.7, 0.8); } } },
    koto: { room: [0.18, 0.9], s: {
      tap: o => pluck(o, 0, 587, 0.16, 1, 0.55),
      pick: o => koto(o, 0, 3, 1, 0.5),
      key: o => pluck(o, 0, 1175, 0.07, 1, 0.5),
      ok: o => { koto(o, 0, 3, 0.7); koto(o, 0.07, 5, 0.75); koto(o, 0.14, 8, 1, 1.3); },
      combo: (o, n) => seq([1, 3, 4, 5, 7, 8, 10].slice(0, 1 + n * 2), 0.055, (x, t) => koto(o, t, x, 0.85, 1.2)),
      ng: o => pluck(o, 0, 294, 0.6, 1, 0.6, -1.6),
      hint: o => koto(o, 0, 6, 0.9, 0.9, 0.25, 0.9),
      ord: (o, n) => koto(o, 0, Math.min(n + 1, 10), 1, 0.6),
      coin: o => seq([0, 1, 2, 3], 0.13, (n, t) => { koto(o, t, 5 + n, 0.7, 0.3, 0.1); koto(o, t + 0.05, 6 + n, 0.8, 0.4, 0.1); }),
      coinUp: (o, n) => pluck(o, 0, 880 * st(n), 0.3, 0.8, 0.3),
      chord: o => { pluck(o, 0, 220, 1.8, 0.7, 0.4); seq([0, 3, 5, 6, 8], 0.075, (x, t) => koto(o, t, x, 0.65, 1.8)); },
      fanfare: o => { seq([10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], 0.05, (x, t) => koto(o, t, x, 0.45, 0.8)); pluck(o, 0.72, 220, 2, 0.8, 0.35); seq([3, 5, 8, 10], 0.09, (x, t) => koto(o, 0.72 + t, x, 0.75, 1.9)); },
      ordDone: o => seq([3, 5, 6, 8, 10], 0.045, (x, t) => koto(o, 0.1 + t, x, 0.6, 1.4)),
      lvup: o => { seq([1, 3, 5], 0.08, (x, t) => koto(o, t, x, 0.8, 0.8)); koto(o, 0.28, 8, 0.9, 1.4); koto(o, 0.28, 5, 0.6, 1.4); },
      glitch: o => { pluck(o, 0, 330, 0.8, 0.9, 0.55, -2); pluck(o, 0.26, 220, 1.2, 1, 0.6, -2); },
      don: o => { thud(o, 0, 280, 88, 0.28, 1); pluck(o, 0, 147, 0.3, 0.6, 0.5); },
      clash: o => { thud(o, 0, 420, 80, 0.32, 1); for (const f of [220, 233, 330]) pluck(o, 0, f, 0.6, 0.6, 0.15); hiss(o, 0, 0.1, 1300, 0.8, 0.5); },
      whoosh: o => { hiss(o, 0, 0.2, 700, 1.4, 0.25, 2600); seq([3, 5, 6, 7, 8], 0.035, (x, t) => koto(o, t, x, 0.3, 0.35)); },
      hit: o => { pluck(o, 0, 220, 0.35, 1, 0.1); pluck(o, 0, 311, 0.25, 0.7, 0.1); thud(o, 0, 280, 120, 0.12, 0.7); } } },
    take: { room: [0.24, 1.0], s: {
      tap: o => take(o, 0, 2, 1, 0.5),
      pick: o => take(o, 0, 7, 1),
      key: o => take(o, 0, 12, 1, 0.25),
      ok: o => { take(o, 0, 5, 0.7); take(o, 0.1, 10, 0.8); take(o, 0.17, 17, 1, 1.8); },
      combo: (o, n) => seq([0, 5, 10, 12, 17, 22].slice(0, n * 2), 0.08, (x, t) => take(o, t, x, 0.9, 1.4)),
      ng: o => { take(o, 0, 0, 0.9, 1); take(o, 0.15, -5, 0.9, 1.2); },
      hint: o => { take(o, 0, 14, 0.8, 0.8); take(o, 0.16, 17, 0.6, 1); },
      ord: (o, n) => take(o, 0, [0, 3, 5, 10, 12, 15, 17, 22, 24, 27, 29][n], 1),
      coin: o => seq([0, 2, 5, 7], 0.13, (k, t) => take(o, t, 15 + k, 1, 0.8)),
      coinUp: (o, n) => take(o, 0, 12 + n, 1, 0.7),
      chord: o => { [[0, -7], [0.17, 5], [0.34, 3], [0.6, 10], [0.6, -2]].forEach(([t, x]) => take(o, t, x, 0.8, 2.6)); },
      fanfare: o => { seq([0, 5, 3, 10, 8, 15], 0.12, (x, t) => take(o, t, x, 0.8, 1.2)); [-7, 5, 10, 17].forEach((x, i) => take(o, 0.86 + i * 0.05, x, 0.65, 4)); },
      ordDone: o => seq([0, 5, 10, 12, 17], 0.05, (x, t) => take(o, 0.1 + t, x, 0.6, 2.2)),
      lvup: o => { seq([3, 5, 10], 0.1, (x, t) => take(o, t, x, 0.8, 1.1)); take(o, 0.33, 15, 0.9, 2.2); take(o, 0.33, 3, 0.6, 2.2); },
      glitch: o => { take(o, 0, 3, 0.9, 1.3); take(o, 0.2, 0, 0.8, 1.3); take(o, 0.44, -7, 1, 2); },
      don: o => { thud(o, 0, 290, 86, 0.3, 1); take(o, 0, -9, 0.6, 0.8); },
      clash: o => { thud(o, 0, 440, 78, 0.34, 1.1); take(o, 0, -3, 0.8, 0.8); take(o, 0.03, 4, 0.7, 0.8); hiss(o, 0, 0.14, 1000, 0.7, 0.8); },
      whoosh: o => { hiss(o, 0, 0.3, 500, 3, 1, 1400); },
      hit: o => { take(o, 0, -3, 1, 0.7); thud(o, 0, 360, 110, 0.18, 0.8); hiss(o, 0, 0.05, 900, 0.8, 0.5); } } },
    dou: { room: [0.16, 1.2], s: {
      tap: o => { stone(o, 0, 300, 0.7); dou(o, 0, 12, 0.6, 0.12); },
      pick: o => dou(o, 0, 9, 1, 0.35),
      key: o => dou(o, 0, 19, 1, 0.06),
      ok: o => { dou(o, 0, 9, 0.7, 0.6); dou(o, 0.13, 14, 1, 1); },
      combo: (o, n) => { seq([2, 9, 14, 18].slice(0, n + 1), 0.11, (x, t) => dou(o, t, x, 0.8, 0.9)); dou(o, 0, -10, 0.3, 1); },
      ng: o => { dou(o, 0, 3, 0.9, 0.22); dou(o, 0.15, 2, 0.9, 0.3); },
      hint: o => dou(o, 0, 21, 0.9, 0.5),
      ord: (o, n) => dou(o, 0, [2, 4, 9, 11, 14, 16, 21, 23, 26, 28, 33][n], 1, 0.35),
      coin: o => seq([0, 3, 5, 8], 0.13, (k, t) => dou(o, t, 18 + k, 0.9, 0.2)),
      coinUp: (o, n) => dou(o, 0, 14 + n, 0.9, 0.2),
      chord: o => { dou(o, 0, -3, 0.7, 1.6); dou(o, 0.22, 6, 0.6, 1.5); dou(o, 0.44, 14, 0.6, 1.4); },
      fanfare: o => { [[0, 2], [0.26, 9], [0.52, 6]].forEach(([t, x]) => dou(o, t, x, 0.7, 0.8)); [-10, 2, 9, 14, 18].forEach((x, i) => dou(o, 0.9 + i * 0.03, x, 0.55, 1.9)); },
      ordDone: o => seq([2, 9, 14, 18, 21], 0.04, (x, t) => dou(o, 0.1 + t, x, 0.5, 1)),
      lvup: o => { dou(o, 0, 6, 0.7, 0.5); dou(o, 0.13, 9, 0.7, 0.5); [2, 14, 18].forEach(x => dou(o, 0.28, x, 0.55, 1.1)); },
      glitch: o => { dou(o, 0, 5, 0.8, 0.6); dou(o, 0.28, -1, 0.9, 1.1); },
      don: o => { thud(o, 0, 300, 84, 0.32, 1); dou(o, 0, -10, 0.45, 0.25); },
      clash: o => { thud(o, 0, 440, 74, 0.36, 1.1); dou(o, 0, -4, 0.7, 0.6); dou(o, 0, 2.6, 0.5, 0.4); hiss(o, 0, 0.12, 1100, 0.7, 0.8); },
      whoosh: o => { hiss(o, 0, 0.28, 450, 1.8, 1, 1700); dou(o, 0.08, 21, 0.07, 0.4); },
      hit: o => { dou(o, 0, -4, 0.9, 0.3); thud(o, 0, 380, 100, 0.22, 1); hiss(o, 0, 0.04, 1000, 0.8, 0.6); } } },
    gen: { room: [0.1, 0.6], s: {
      tap: o => gen(o, 0, 7, 1, 0.16),
      pick: o => gen(o, 0, 12, 1, 0.4),
      key: o => gen(o, 0, 21, 1, 0.08),
      ok: o => { gen(o, 0, 7, 0.8, 0.8); gen(o, 0.085, 14, 0.9, 1); gen(o, 0.17, 19, 1, 1.2); },
      combo: (o, n) => seq([0, 7, 12, 14, 19, 24].slice(0, n * 2), 0.07, (x, t) => gen(o, t, x, 0.85, 1.1)),
      ng: o => { gen(o, 0, 5, 0.9, 0.3); gen(o, 0.12, 3, 1, 0.5, -1); },
      hint: o => gen(o, 0, 17, 0.9, 0.6, 2),
      ord: (o, n) => gen(o, 0, [5, 7, 10, 12, 17, 19, 22, 24, 29, 31, 34][n], 1, 0.5),
      coin: o => seq([0, 1, 2, 3], 0.13, (n, t) => { gen(o, t, 19 + n * 2, 0.8, 0.2); gen(o, t + 0.055, 24 + n * 2, 0.8, 0.25); }),
      coinUp: (o, n) => gen(o, 0, 14 + n, 0.9, 0.25),
      chord: o => seq([-5, 2, 9, 12, 16], 0.055, (x, t) => gen(o, t, x, 0.6, 1.9)),
      fanfare: o => { [[0, 0], [0.16, 12], [0.28, 7], [0.44, 14], [0.56, 12], [0.7, 17]].forEach(([t, x]) => gen(o, t, x, 0.8, 0.6)); seq([-5, 7, 12, 16, 19, 24], 0.035, (x, t) => gen(o, 0.92 + t, x, 0.6, 2.1)); },
      ordDone: o => seq([0, 7, 12, 16, 19], 0.045, (x, t) => gen(o, 0.1 + t, x, 0.6, 1.4)),
      lvup: o => { seq([7, 12, 14], 0.09, (x, t) => gen(o, t, x, 0.8, 0.6)); [7, 14, 19].forEach(x => gen(o, 0.3, x, 0.6, 1.4)); },
      glitch: o => { gen(o, 0, 8, 0.9, 0.7, -1); gen(o, 0.27, 1, 1, 1.1, -1.5); },
      don: o => { thud(o, 0, 290, 84, 0.3, 1); gen(o, 0, -5, 0.6, 0.35); },
      clash: o => { thud(o, 0, 430, 76, 0.34, 1.1); gen(o, 0, 0, 0.8, 0.5); gen(o, 0, 1, 0.8, 0.5); hiss(o, 0, 0.12, 900, 0.7, 0.8); },
      whoosh: o => { hiss(o, 0, 0.22, 420, 1.6, 0.8, 1300); gen(o, 0.02, 7, 0.2, 0.3, 3); },
      hit: o => { gen(o, 0, -2, 1, 0.3); gen(o, 0, 4, 0.7, 0.2); thud(o, 0, 330, 100, 0.2, 0.9); hiss(o, 0, 0.04, 900, 0.8, 0.5); } } }
  };
  const NAMES = [["stone", "黒い石"], ["take", "竹の筒"], ["dou", "青銅の鐘"], ["gen", "低い弦"], ["koto", "琴の弦"]];
  // 長さ（秒）と大きさ。大きさは小さなスピーカーで聞こえる帯域でそろえる
  const LEN = { tap: .35, pick: .9, key: .25, ok: 1.9, combo: 2.1, ng: 1.1, hint: 1.2, ord: 1, ordDone: 2, coin: 1.2, coinUp: .6, chord: 2.8, lvup: 2, fanfare: 3.8, glitch: 2, don: .6, hit: .7, clash: 1, whoosh: .6 };
  const LOUD = { tap: .1, pick: .12, key: .06, ok: .17, combo: .18, ng: .12, hint: .11, ord: .13, ordDone: .16, coin: .11, coinUp: .08, chord: .16, lvup: .17, fanfare: .19, glitch: .13, don: .16, hit: .14, clash: .18, whoosh: .06 };
  // 段のある音（続けるほど高く・にぎやかになる）：[最初, 最後]
  const STEP = { combo: [1, 3], ord: [0, 10], coinUp: [0, 12] };
  function loud(o) {
    const a = Math.exp(-TAU * 350 / SR); let lp = 0, m = 0, e = 0; const W = 2205, q = new Float32Array(W);
    for (let i = 0; i < o.length; i++) { lp = o[i] * (1 - a) + lp * a; const h = (o[i] - lp) ** 2; e += h - q[i % W]; q[i % W] = h; if (e > m) m = e; }
    return Math.sqrt(m / W);
  }
  function render(kit, name, n) {
    seed = 7;
    const o = new Float32Array(Math.round(LEN[name] * SR)), K = KIT[kit];
    K.s[name](o, n); room(o, ...K.room);
    for (let i = 0, lp = 0; i < o.length; i++) { lp += 0.0085 * (o[i] - lp); o[i] -= lp; }   // 聞こえない低い成分を取る
    const g = LOUD[name] / loud(o);
    let end = 0;
    for (let i = 0; i < o.length; i++) {
      let x = o[i] * g; const y = Math.abs(x);
      if (y > 0.6) x = Math.sign(x) * (0.6 + 0.35 * Math.tanh((y - 0.6) / 0.35));   // 割れないように丸める
      o[i] = x; if (y > 0.0015) end = i;
    }
    const L = Math.min(o.length, end + 2205), F = Math.min(L, 4410);
    for (let i = L - F; i < L; i++) o[i] *= (L - i) / F;
    return o.slice(0, L);
  }

  /* ---- 鳴らす ---- */
  const S = { on: true, haptic: true, kit: "stone" };
  let ctx = null, buf = {}, live = [], warm = 0;
  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state !== "running") { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    return ctx;
  }
  function get(name, n) {
    const id = name + n;
    if (!buf[id]) { const d = render(S.kit, name, n), b = ctx.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); buf[id] = b; }
    return buf[id];
  }
  // よく使う音は、手の空いたときに先に作っておく
  function warmUp() {
    clearTimeout(warm);
    const list = [["tap", 0], ["pick", 0], ["ok", 0], ["ng", 0], ["key", 0], ["combo", 1], ["combo", 2], ["combo", 3], ["whoosh", 0], ["hit", 0], ["clash", 0], ["don", 0], ["chord", 0], ["fanfare", 0]];
    const next = () => { const x = list.shift(); if (!x || !S.on) return; try { get(x[0], x[1]); } catch (e) {} warm = setTimeout(next, 60); };
    warm = setTimeout(next, 200);
  }
  function sound(name, arg) {
    const c = ac(); if (!c) return;
    const r = STEP[name], n = r ? Math.max(r[0], Math.min(r[1], Math.round(+arg || 0))) : 0;
    const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime;
    s.buffer = get(name, n);
    if (name === "hit") s.playbackRate.value = 0.92 + Math.random() * 0.16;
    else if (name === "tap" || name === "key") s.playbackRate.value = 0.98 + Math.random() * 0.04;
    // 前の音の余韻は少し下げて、重なって割れないようにする
    live.forEach(v => { v.gain.cancelScheduledValues(t); v.gain.setTargetAtTime(0.35, t, 0.03); });
    s.connect(g); g.connect(c.destination); s.start();
    live.push(g); s.onended = () => { live = live.filter(v => v !== g); g.disconnect(); };
  }
  const vib = { tap: 8, pick: 10, key: 6, ok: [14, 40, 22], ng: [40, 50, 40], lvup: [20, 30, 20, 30, 40], fanfare: [30, 40, 30, 40, 80], combo: [10, 20, 10], ord: 8, glitch: [15, 15, 15], don: 14, clash: [30, 20, 30] };
  // v1.55.0 iPhone は navigator.vibrate が無いので、Safari の「スイッチ」を裏で押したときの軽い振動を使う（iOS 17.4〜。新しいiOSでは効かないこともある）
  // 大事な場面だけ：回数＝コツンの数
  const tick = { pick: 1, ok: 1, ng: 2, lvup: 2, fanfare: 2, glitch: 1, clash: 1 };
  let sw = null;
  function iosTick(n) {
    if (!sw) {
      sw = document.createElement("label");
      sw.setAttribute("aria-hidden", "true");
      sw.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;clip-path:inset(50%)";
      const i = document.createElement("input"); i.type = "checkbox"; i.setAttribute("switch", ""); i.tabIndex = -1;
      sw.appendChild(i); document.body.appendChild(sw);
    }
    sw.click();
    if (n > 1) setTimeout(() => sw.click(), 90);
  }
  window.SFX = {
    kits: NAMES,
    // on（または sound）・haptic・kit。知らない種類は「黒い石」にする
    set(o) {
      if ("sound" in o) S.on = !!o.sound;
      if ("on" in o) S.on = !!o.on;
      if ("haptic" in o) S.haptic = !!o.haptic;
      const k = KIT.hasOwnProperty(o.kit) ? o.kit : "stone";
      if (k !== S.kit) { S.kit = k; buf = {}; if (ctx) warmUp(); }
    },
    play(name, arg) {
      try { if (S.on && KIT[S.kit].s[name]) sound(name, arg); } catch (e) {}
      try {
        if (!S.haptic) return;
        if (navigator.vibrate) { if (vib[name]) navigator.vibrate(vib[name]); }
        else if (tick[name]) iosTick(tick[name]);
      } catch (e) {}
    },
    unlock() { const first = !ctx; ac(); if (first && ctx) warmUp(); },
    render, SR
  };
})();
