/* ブラックランクの中で遊びを動かすための土台。
   遊びの部品（BR・Engine・Kaki・Data など）は、レッスンが使う同じ名前のものとぶつからないよう、この囲みの中だけの別ものにする。
   記録は今までと同じ Store.s.games に入れる（スプレッドシートへの同期もそのまま） */
const Host = window.BR, HostStore = window.Store;
let BR, Engine, Kaki, Data, MON, Dan, Cho, Games, Games2, Games3, Oboe;
const SFX = window.SFX;
const PLAY = ["games", "gabout", "verb", "emaki", "pagoda", "kakita", "keigo", "bridge", "p24", "genso", "chizu", "sushiki"];

/* 前からの成績のうち、灯の数に直せるものは、はじめから灯をともしておく */
function oldLamps(g) {
  const L = {}, max = o => Math.max(-1, ...Object.values(o || {}).filter(Number.isFinite)), put = (k, v, at) => { const n = at.filter(a => v >= a).length; if (n) L[k] = n; };
  put("emaki", max(g.emaki && g.emaki.best), [12, 16, 20]);
  if (max(g.pagoda && g.pagoda.best) > 0) L.pagoda = 1;
  put("keigo", (g.keigo || {}).best || 0, [5, 8, 10]);
  put("bridge", (g.bridge || {}).top || 0, [3, 4, 5]);
  put("p24", max(g.p24 && g.p24.top), [3, 4, 5]);
  const gt = (g.genso && g.genso.top) || {}; put("genso", Math.max((gt.f || 0) / 10, (gt.r || 0) / 8), [.5, .75, 1]);
  put("chizu", max(g.chizu && g.chizu.best), [600, 800, 950]);
  const st = Object.keys((g.sushiki || {}).stars || {}).filter(k => k.endsWith("-6") && g.sushiki.stars[k] > 0).map(k => parseInt(k, 10));
  put("sushiki", max(st), [0, 3, 6]);
  return L;
}
const Store = {
  get s() {
    const S = HostStore.s, g = S.games = S.games || {};
    if (!g.lamp) g.lamp = oldLamps(g);
    return { games: g, lamp: g.lamp, set: S.settings, get last() { return g.last || ""; }, set last(v) { g.last = v; } };
  },
  save() { HostStore.save(); return true; },
  // 1回ごとの成績は、今までどおり「できごと」として送る
  log(type, d) { HostStore.log(type, d); if (type === "game") Dan.finish(d); }
};
