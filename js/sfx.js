/* 効果音（ファイルなし・その場で合成）と振動 */
(function () {
  let ctx = null, master = null;
  const S = { on: true, haptic: true };
  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tone(freq, t0, dur, type, vol, slide) {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, c.currentTime + t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, c.currentTime + t0 + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.5, c.currentTime + t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
    o.connect(g); g.connect(master);
    o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.05);
  }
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
    tap()   { tone(1250, 0, 0.045, "square", 0.08); },
    pick()  { tone(880, 0, 0.06, "triangle", 0.25); },
    key()   { tone(1500, 0, 0.03, "square", 0.05); },
    ok()    { tone(784, 0, 0.11, "triangle", 0.45); tone(1175, 0.08, 0.22, "triangle", 0.45); tone(1568, 0.16, 0.25, "sine", 0.18); },
    ng()    { tone(220, 0, 0.16, "sawtooth", 0.18, 160); tone(185, 0.12, 0.24, "sawtooth", 0.16, 110); },
    hint()  { tone(660, 0, 0.08, "sine", 0.25); tone(990, 0.06, 0.12, "sine", 0.18); },
    combo() { [988, 1319, 1760].forEach((f, i) => tone(f, i * 0.05, 0.12, "triangle", 0.25)); },
    lvup()  { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.18, "triangle", 0.35)); },
    coin()  { tone(1319, 0, 0.06, "square", 0.08); tone(1976, 0.05, 0.12, "square", 0.08); },
    fanfare(){ [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.24, "triangle", 0.35)); noise(0.6, 0.6, 0.06, 4000); },
    glitch(){ noise(0, 0.18, 0.12, 900); tone(90, 0, 0.2, "square", 0.08, 40); },
    whoosh(){ noise(0, 0.25, 0.08, 1200); }
  };
  const vib = { tap: 8, pick: 10, key: 6, ok: [14, 40, 22], ng: [40, 50, 40], lvup: [20, 30, 20, 30, 40], fanfare: [30, 40, 30, 40, 80], combo: [10, 20, 10], glitch: [15, 15, 15] };
  window.SFX = {
    set(o) { Object.assign(S, o); },
    play(name) {
      try { if (S.on && lib[name]) lib[name](); } catch (e) {}
      try { if (S.haptic && vib[name] && navigator.vibrate) navigator.vibrate(vib[name]); } catch (e) {}
    },
    unlock() { ac(); }
  };
})();
