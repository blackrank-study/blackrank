/* ブログ版だけに入れる：更新のお知らせと、利用人数の合図。
   印は br-app.v1 に置く。学習の記録（shin-tameshi.v2 と heijo-manabi.v1）には書かない。
   送るのは first（使い始めた）、home（ホーム画面から初めて開いた）、month（その月に初めて使った）の名前だけ。 */
(function () {
  const KEY = "br-app.v1", URL_ = "/wp-json/blackrank/v1/count", NEWS = {"id": 2, "t": ["元素パズルが新しくなりました。玉をつないで分子を作る、全51問です。", "前の記録と灯は、そのまま残ります。"]};
  let s = {}, can = true, show = false, sent = false;
  try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && typeof j === "object") s = j; } catch (e) { /* こわれていたら、はじめから */ }
  // 書きこめない端末では、毎回くり返さないよう、お知らせも合図も出さない
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { can = false; } return can; };
  save();
  const month = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
  const standalone = () => navigator.standalone === true || matchMedia("(display-mode:standalone)").matches;

  function count() {
    if (sent || !can) return;
    sent = true; // 1回開くごとに、ためすのは1回だけ
    const m = month(), k = [];
    if (!s.first) k.push("first");
    if (!s.home && standalone()) k.push("home");
    if (s.month !== m) k.push("month");
    if (!k.length) return;
    // Cookie は付けない。届いたときだけ印を付け、届かなければ次に開いたときに送る
    fetch(URL_, { method: "POST", credentials: "omit", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k }) })
      .then(r => { if (!r.ok) return; for (const x of k) s[x] = x === "month" ? m : 1; save(); }).catch(() => { });
  }

  window.Shirase = {
    /* はじめの画面：初めての人には、今の版のお知らせを出さない */
    fresh() { if (s.news !== NEWS.id) { s.news = NEWS.id; save(); } },
    /* ホーム：お知らせの中身。1度出したら、次に開いたときは出さない */
    html() {
      count();
      if ((s.news || 0) < NEWS.id) { s.news = NEWS.id; show = save(); }
      return show ? `<section class="tl" id="nws" style="margin-bottom:14px"><div class="tlh"><h2>アップデートしました</h2></div><p style="margin:6px 0 12px;line-height:1.7">${NEWS.t.join("<br>")}</p><button class="bt o" data-a="nws">とじる</button></section>` : "";
    },
    close() { show = false; }
  };
})();
