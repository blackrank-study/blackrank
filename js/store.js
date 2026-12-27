/* 記録の保存。この端末のブラウザの中だけに置き、外へは送らない */
(function () {
  const KEY = "heijo-manabi.v1";
  const fresh = () => ({ v: 2, games: {}, lamp: {}, kr: {}, set: { sound: true, haptic: true }, last: "" });
  let s = fresh();
  try {
    const j = JSON.parse(localStorage.getItem(KEY) || "null");
    // 前の試し版（v1）は、ともした灯と設定だけ引きつぐ
    if (j && j.v === 1 && j.dan) { j.lamp = {}; for (const g of Object.keys(j.dan)) if (Array.isArray(j.dan[g])) j.lamp[g] = j.dan[g].filter(Boolean).length; j.games = {}; j.v = 2; }
    if (j && j.v === 2) for (const k of Object.keys(s)) if (j[k] && typeof j[k] === typeof s[k]) s[k] = j[k];
  } catch (e) { /* 使えないときは、開いている間だけ覚える */ }
  window.Store = {
    get s() { return s; },
    save() { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } },
    log(type, d) { if (type === "game") Dan.finish(d); },
    reset() { const set = s.set; s = fresh(); s.set = set; this.save(); }
  };
})();
