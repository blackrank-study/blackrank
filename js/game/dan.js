/* 都の灯。遊び方は変えず、遊び終わったときの成績に合わせて、都の地図に灯が1つから3つともる */
(function () {
  // それぞれ [灯1つ, 灯2つ, 灯3つ] の成績。t は地図の下に出す説明
  const RULE = {
    verb: { v: d => d.n, at: [5, 10, 15], t: "3分で5語・10語・15語" },
    emaki: { v: d => d.score, at: [12, 16, 20], t: "20枚のうち12枚・16枚・全部" },
    pagoda: { v: d => -d.miss, at: [-Infinity, -2, 0], t: "登りきる・ミス2回まで・ミスなし" },
    kakita: { v: d => d.ok, at: [5, 8, 10], t: "10問のうち5問・8問・全部" },
    keigo: { v: d => d.score, at: [5, 8, 10], t: "10問のうち5問・8問・全部" },
    bridge: { v: d => d.ok, at: [3, 4, 5], t: "5問のうち3問・4問・全部" },
    p24: { v: d => d.ok, at: [3, 4, 5], t: "ヒントなしで3問・4問・5問" },
    genso: { v: d => d.ok / d.n, at: [.5, .75, 1], t: "半分・4問に3問・全部の正解" },
    chizu: { v: d => d.pt, at: [600, 800, 950], t: "600点・800点・950点" },
    sushiki: { v: d => d.win && d.st === 6 ? d.ch : -1, at: [0, 3, 6], t: "将に勝つ（はじめ・三・六の巻）" }
  };
  const lights = g => { const n = Math.min(3, Store.s.lamp[g] || 0); return [0, 1, 2].map(i => i < n ? 1 : 0); };
  // ゲームが1回終わるたびに呼ばれる
  function finish(d) {
    const r = RULE[d.g]; if (!r) return 0;
    const x = r.v(d), n = r.at.filter(a => x >= a).length, old = Store.s.lamp[d.g] || 0;
    if (n <= old) return 0;
    Store.s.lamp[d.g] = n; Store.save();
    setTimeout(() => BR.toast(`都に灯が${["", "1つ", "2つ", "3つ"][n - old]}ともった`, 2600), 1300);
    return n - old;
  }
  window.Dan = { lights, finish, RULE };
})();
