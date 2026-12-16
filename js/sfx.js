/* 効果音（ファイルなし・その場で合成）と振動 */
(function () {
  let ctx = null, master = null, fx = null;
  const S = { on: true, haptic: true };
  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
      // 響き：短いやまびこ（木琴の余韻・和音に使う）
      fx = ctx.createGain(); const d = ctx.createDelay(); d.delayTime.value = 0.11;
      const fb = ctx.createGain(); fb.gain.value = 0.25; const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3500;
      const wet = ctx.createGain(); wet.gain.value = 0.2;
      fx.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(master);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tone(freq, t0, dur, type, vol, slide, wet) {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, c.currentTime + t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, c.currentTime + t0 + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.5, c.currentTime + t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
    o.connect(g); g.connect(master); if (wet) g.connect(fx);
    o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.05);
  }
  // 木琴：基音＋4倍音（すぐ消える）
  function mar(f, t0, vol, dur, wet) {
    tone(f, t0, dur || 0.35, "sine", vol, 0, wet);
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
    o.frequency.value = f * 4;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.1);
  }
  const st = n => Math.pow(2, n / 12);
  const ORD = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  function noise(t0, dur, vol, hp) {
    const c = ac(); if (!c) return;
    const len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = "highpass"; f.frequency.value = hp || 2000;
    const g = c.createGain(); g.gain.value = vol || 0.2;
    s.connect(f); f.connect(g); g.connect(master); s.start(c.currentTime + t0);
  }
  const lib = {
    tap()   { tone(500 * (0.95 + Math.random() * 0.1), 0, 0.045, "sine", 0.24, 1700); },  // ぷちっ（水滴）
    pick()  { mar(784, 0, 0.35, 0.18); },                                                  // コン（木琴）
    key()   { tone(1500, 0, 0.03, "square", 0.05); },
    ok(k)   { const r = st(k || 0); mar(1047 * r, 0, 0.45, 0.3); mar(1568 * r, 0.09, 0.45, 0.45, true); },  // コロン（木琴の2音）
    ng()    { tone(600, 0, 0.35, "sine", 0.25, 200); },                                     // しゅん（しぼむ音）
    hint()  { tone(660, 0, 0.08, "sine", 0.25); tone(990, 0.06, 0.12, "sine", 0.18); },
    // 連続正解：続くほど「コロン」が重なる（1問目1つ・2問2つ・3問以上3つ）
    combo(n) { const L = Math.max(1, Math.min(n || 1, 3)); for (let j = 0; j < L; j++) { const r = st(j * 4), t = j * 0.07; mar(1047 * r, t, 0.45 / (1 + j * 0.3), 0.3); mar(1568 * r, t + 0.09, 0.45 / (1 + j * 0.3), 0.45, true); } },
    // ならべかえ：置くたびに木琴が1段ずつ上がる
    ord(i)  { mar(784 * st(ORD[Math.min(i || 0, ORD.length - 1)]), 0, 0.32, 0.25); },
    ordDone(){ [0, 4, 7, 12].forEach((s2, i) => mar(784 * st(s2), 0.12 + i * 0.04, 0.22, 0.6, true)); },
    lvup()  { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.18, "triangle", 0.35)); },
    coin()  { tone(1319, 0, 0.06, "square", 0.08); tone(1976, 0.05, 0.12, "square", 0.08); },
    // ポイントが増える：回数ごとに「チャリ」が上がる
    coinUp(n) { const r = st(n || 0); tone(1047 * r, 0, 0.05, "square", 0.05); tone(2093 * r, 0.01, 0.09, "sine", 0.12); },
    chord() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.03, 0.7, "sine", 0.14, 0, true)); },
    fanfare(){ [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.24, "triangle", 0.35)); noise(0.6, 0.6, 0.06, 4000); },
    glitch(){ noise(0, 0.18, 0.12, 900); tone(90, 0, 0.2, "square", 0.08, 40); },
    whoosh(){ noise(0, 0.25, 0.08, 1200); }
  };
  const vib = { tap: 8, pick: 10, key: 6, ok: [14, 40, 22], ng: [40, 50, 40], lvup: [20, 30, 20, 30, 40], fanfare: [30, 40, 30, 40, 80], combo: [10, 20, 10], ord: 8, glitch: [15, 15, 15] };
  // v1.55.0 iPhone は navigator.vibrate が無いので、Safari の「スイッチ」を裏で押したときの軽い振動を使う（iOS 17.4〜。新しいiOSでは効かないこともある）
  // 大事な場面だけ：回数＝コツンの数
  const tick = { pick: 1, ok: 1, ng: 2, lvup: 2, fanfare: 2, glitch: 1 };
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
    set(o) { Object.assign(S, o); },
    play(name, arg) {
      try { if (S.on && lib[name]) lib[name](arg); } catch (e) {}
      try {
        if (!S.haptic) return;
        if (navigator.vibrate) { if (vib[name]) navigator.vibrate(vib[name]); }
        else if (tick[name]) iosTick(tick[name]);
      } catch (e) {}
    },
    unlock() { ac(); }
  };
})();
