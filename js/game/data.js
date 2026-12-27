/* 問題データの読みこみ（同じ場所に置いたファイルだけを読む） */
(function () {
  const V = document.documentElement.dataset.v || "";
  const wait = {};
  window.Engine = { data: { questions: [], units: [] } };
  const get = name => wait[name] || (wait[name] = fetch(`data/${name}.json?v=${V}`).then(r => { if (!r.ok) throw new Error(name + " " + r.status); return r.json(); }).catch(e => { wait[name] = null; throw e; }));
  const Data = window.Data = {
    get,
    load: () => Promise.all([get("tower"), get("kaki"), Kaki.load()]).then(([tower, kaki]) => {
      const qs = [], units = new Map(), unit = (id, subject, name) => { if (!units.has(id)) units.set(id, { id, subject, name, status: "open" }); return id; };
      // 4択：c のはじめが正解。画面では並びをまぜる
      tower.forEach(q => qs.push({ id: q.id, t: q.t, c: q.c, ans: 0, lv: q.lv, e: q.e, unit: unit(`${q.s}|${q.k ? 1 : 0}|${q.u}`, q.k ? "kanken" : q.s, q.u) }));
      // 書き取り：g は学年のめやす（1〜3）
      kaki.forEach(q => qs.push({ id: q.id, t: q.t, wr: q.a, e: q.e, g: q.g, unit: unit("kk", "kanken", "漢字") }));
      Engine.data = { questions: qs, units: [...units.values()] };
    })
  };
})();
