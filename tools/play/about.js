/* 遊びの設定と、使わせてもらった素材（ブラックランク用） */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  BR.SCREENS.gabout = {
    html() {
      const s = Store.s.set;
      return `<div class="ab"><div class="ab-h"><button class="gm-x" id="gx" aria-label="地図へもどる"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width="22" height="22"><path d="M15 5l-7 7 7 7"/></svg><span>地図</span></button><h1>設定と灯のこと</h1></div>
        <section><h2>設定</h2><label class="sw"><span>音</span><input type="checkbox" id="aS" ${s.sound ? "checked" : ""}></label><label class="sw"><span>振動（対応している端末だけ）</span><input type="checkbox" id="aH" ${s.haptic ? "checked" : ""}></label><p>レッスンの音と振動も、いっしょに変わります。</p></section>
        <section><h2>都の灯</h2><p>遊び終わると、成績に合わせて都に灯がともります。1つの遊びに3つずつ、全部で30。30の灯がそろうと、都全体が明るくなります。</p></section>
        <section><h2>使わせてもらった素材</h2><p>漢字の書き順データ：<a href="https://kanjivg.tagaini.net/" target="_blank" rel="noopener">KanjiVG</a>（© Ulrich Apel、<a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>。使う字だけをぬき出しています）<br>熟語と読みの確認：<a href="https://www.edrdg.org/jmdict/j_jmdict.html" target="_blank" rel="noopener">JMdict / KANJIDIC</a>（© <a href="https://www.edrdg.org/" target="_blank" rel="noopener">EDRDG</a>、<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>）<br>地図：<a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a></p></section></div>`;
    },
    bind(r) {
      $("#gx", r).onclick = () => BR.go("games", null, { back: true });
      const set = (id, k) => { $(id, r).onchange = e => { Store.s.set[k] = e.target.checked; Store.save(); SFX.set({ on: Store.s.set.sound, haptic: Store.s.set.haptic }); SFX.play("tap"); }; };
      set("#aS", "sound"); set("#aH", "haptic");
    }
  };
})();
/* 画面の登録。問題データは、はじめて遊びを開いたときに読む */
(function () {
  let ready = false, busy = false;
  const redraw = () => { const r = document.body.dataset.route, a = document.querySelector("#app"); if (PLAY.includes(r) && a.querySelector(".pg-intro,.kt-intro,.bz-intro")) BR.go(r, null, { keep: true }); };
  const load = () => {
    if (ready || busy) return; busy = true;
    Data.load().then(() => { ready = true; redraw(); }).catch(() => BR.toast("問題を読みこめませんでした。電波のある所で開き直してください", 4000)).finally(() => { busy = false; });
  };
  PLAY.forEach(id => {
    const fn = BR.SCREENS[id];
    Host.SCREENS[id] = { html(arg) { load(); BR.leave(); if (BR.GAMES.includes(id)) { const s = Store.s; if (s.last !== id) { s.last = id; Store.save(); } } return fn.html(arg); }, bind(r, arg) { fn.bind && fn.bind(r, arg); } };
  });
  Object.assign(window, { Games, Games2, Games3 });
  window.Play = { load: () => Data.load(), Engine: () => Engine, Kaki, MON, Dan, Cho, Data, BR };
})();
