/* ゲームの入口：表紙と都の地図 */
(function () {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  // 大路（教科）と、その通りにある遊び。新しい遊びはここに1行足す
  const ROADS = [
    { nm: "国語", rd: "一条大路", c: "#d9705a", g: ["kakita", "keigo", "bridge"] },
    { nm: "社会", rd: "二条大路", c: "#e0a93f", g: ["emaki", "chizu"] },
    { nm: "数学", rd: "三条大路", c: "#6f9fe0", g: ["p24", "sushiki"] },
    { nm: "理科", rd: "四条大路", c: "#6dbb8c", g: ["genso"] },
    { nm: "英語", rd: "五条大路", c: "#b48ad6", g: ["verb"] }
  ];
  const INFO = {
    pagoda: ["五重塔のぼり", "4択に答えて塔を登る。まちがえると下の階へ落ちる。5教科の復習に。"],
    kakita: ["書き取り", "カタカナの部分を漢字で書く。10問を書き終えるまでの時間を計る。"],
    keigo: ["敬語さがし", "文の中のまちがった敬語を見つけて直す。尊敬語と謙譲語の使い分け。"],
    bridge: ["熟語ブリッジ", "まわりの4字と熟語になる、まん中の1字を考えて書く。"],
    emaki: ["年表ならべ", "歴史の出来事を古い順に並べて、時代の流れを覚える。"],
    chizu: ["地図ピン打ち", "都道府県や世界の国の場所を、地図の上で当てる。"],
    p24: ["ぴったり24", "4つの数を足したり引いたり、かけたり割ったりして24を作る。"],
    sushiki: ["数式ファイターズ", "式の書かれた門をくぐって兵をふやす。正負の数から文字式まで。"],
    genso: ["元素パズル", "玉をつないで分子を作り、反応式を組み立てる。6つの単元で51問。"],
    verb: ["不規則動詞", "go・went・gone。過去形と過去分詞を、3分でいくつ打てるか。"]
  };
  const roadOf = g => ROADS.find(r => r.g.includes(g));
  const total = () => BR.GAMES.reduce((a, g) => a + Dan.lights(g).reduce((x, y) => x + y, 0), 0);
  let sel = "";

  // 表紙。下のメニューの「ゲーム」を押すとここから入る（ゲームからもどるときは地図へ）
  const HOME = '<button class="gm-x" id="mHome" aria-label="ホームへもどる"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width="22" height="22"><path d="M15 5l-7 7 7 7"/></svg><span>ホーム</span></button>';
  const home = r => { $("#mHome", r).onclick = () => BR.go("home", null, { back: true }); };
  BR.SCREENS.cover = {
    html: () => `<div class="cv${total() >= 30 ? " all" : ""}">${HOME}<div class="cv-in"><h1>平城<br>まなび帖</h1><p>月夜の都を歩いて、<br>中学の5教科を10の遊びで覚える。</p><button class="btn" id="cGo">都に入る</button><small>${total() >= 30 ? "30の灯がそろい、都が明るくなった" : `都の灯　${total()} / 30`}</small></div></div>`,
    bind(r) { home(r); $("#cGo", r).onclick = () => { SFX.unlock && SFX.unlock(); SFX.play("whoosh"); BR.go("games"); }; }
  };
  // 地図の段。教科の大路を上から順に。遊びの少ない教科は1段に2つ並べる
  const ROWS = [["国語"], ["社会"], ["数学"], ["理科", "英語"]];
  const PLACE = {}; // 遊び → 地図の横の位置と段
  ROWS.forEach((row, i) => { const w = 382 / row.length; row.forEach((nm, k) => { const r = ROADS.find(v => v.nm === nm), x0 = 4 + w * k + 38, u = (w - 38) / r.g.length; r.x = x0 - 34; r.y = i; r.g.forEach((g, j) => { PLACE[g] = [x0 + u * (j + .5), i]; }); }); });
  // 都の地図。画面の高さに合わせて、段の間かくと丸窓の大きさをつめる
  // iPhone の上下の余白（切り欠きとホームバー）の合計は、題と紙の高さをはかって入れる
  let edge = 0;
  function mapSVG() {
    // 地図は画面の幅に合わせて大きくなる。題と下の紙をのぞいた高さを地図のめもりに直してから、段の間かくを決める
    const low = innerHeight <= 620, k = Math.min(innerWidth, 480) / 390, box = (innerHeight - (low ? 200 : 280) - edge) / k;
    const step = Math.max(62, Math.min(106, (box - 128) / 3.63)), R = Math.min(33, step * .315), y0 = 84 + R + 14, H = y0 + step * 3 + R + 24, M = 'font-family="var(--mincho)" font-weight="800"';
    const n = g => Dan.lights(g).reduce((x, y) => x + y, 0);
    // 丸窓のふちの下がわに、灯を3つ
    const lamps = (g, x, y, r) => Dan.lights(g).map((v, i) => { const a = (i - 1) * .42; return `<circle cx="${x + Math.sin(a) * r}" cy="${y + Math.cos(a) * r}" r="4" class="lp${v ? " on" : ""}"/>`; }).join("");
    let s = `<svg class="mp" viewBox="0 0 390 ${H}" role="group" aria-label="都の地図">`;
    // 背景の都。遊んだ場所のまわりから明かりがともり、30の灯で都全体が明るくなる
    const pic = (f, a) => `<image href="img/games/${f}.webp" x="-29" y="-50" width="448" height="598" ${a}/>`;
    s += pic("miyako", 'opacity=".8"');
    if (total()) {
      const spots = [["pagoda", 195, 38]].concat(Object.keys(PLACE).map(g => [g, PLACE[g][0], y0 + PLACE[g][1] * step]));
      s += `<defs><radialGradient id="mG"><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="mL" maskUnits="userSpaceOnUse" x="-29" y="-50" width="448" height="598">${total() >= 30 ? '<rect x="-29" y="-50" width="448" height="598" fill="#fff"/>' : spots.filter(p => n(p[0])).map(p => `<circle cx="${p[1]}" cy="${p[2]}" r="${[0, 56, 72, 90][n(p[0])]}" fill="url(#mG)"/>`).join("")}</mask></defs>` + pic("miyako_akari", 'mask="url(#mL)" opacity=".8"');
    }
    s += `<defs><linearGradient id="mF" x2="0" y2="1"><stop stop-color="#0b0e1c" stop-opacity="0"/><stop offset="1" stop-color="#0b0e1c"/></linearGradient>
      <linearGradient id="mK" x2="1" y2="1"><stop stop-color="#fff0c2"/><stop offset=".3" stop-color="#d9a94f"/><stop offset=".55" stop-color="#7d5420"/><stop offset=".8" stop-color="#e6bd6a"/><stop offset="1" stop-color="#8a5f28"/></linearGradient>
      <linearGradient id="mP" x2="1" y2="0"><stop stop-color="#080a18" stop-opacity=".92"/><stop offset=".5" stop-color="#080a18" stop-opacity=".55"/><stop offset="1" stop-color="#080a18" stop-opacity="0"/></linearGradient>
      <clipPath id="mC" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath><clipPath id="mQ"><rect x="18" y="0" width="354" height="76" rx="8"/></clipPath></defs><rect x="-30" y="468" width="450" height="82" fill="url(#mF)"/>`;
    // 五重塔は都のまん中。横長の絵の額にする
    s += `<g class="st pg${sel === "pagoda" ? " on" : ""}" data-g="pagoda" tabindex="0" role="button" aria-label="五重塔のぼり"><rect class="sh" x="18" y="0" width="354" height="76" rx="8"/><g clip-path="url(#mQ)"><image href="img/games/mr_pagoda.webp" x="18" y="-21" width="354" height="118"/><rect x="18" y="0" width="200" height="76" fill="url(#mP)"/></g><rect class="rim" x="18" y="0" width="354" height="76" rx="8"/><rect class="rim2" x="22" y="4" width="346" height="68" rx="5"/><text x="36" y="35" font-size="21" ${M}>五重塔のぼり</text><text x="36" y="57" font-size="13" class="sm">5教科ぜんぶ</text>${[0, 1, 2].map(i => `<circle cx="${318 + i * 15}" cy="60" r="4" class="lp${Dan.lights("pagoda")[i] ? " on" : ""}"/>`).join("")}</g>`;
    ROADS.forEach(r => {
      // 教科の札（黒漆と金）。絵の上に、教科の名前を金の字で重ねる
      const y = y0 + r.y * step, h = Math.min(70, step - 3), w = h * 112 / 258, t = y - h / 2, x = r.x + 13, fs = Math.min(15, h * .225);
      s += `<g class="mk"><image href="img/games/fuda_${ROADS.indexOf(r) + 1}.webp" x="${x - w / 2}" y="${t}" width="${w}" height="${h}"/><text x="${x}" y="${t + h * .45}" font-size="${fs}" text-anchor="middle">${r.nm[0]}</text><text x="${x}" y="${t + h * .45 + fs * 1.16}" font-size="${fs}" text-anchor="middle">${r.nm[1]}</text></g>`;
      r.g.forEach(g => { const cx = PLACE[g][0]; s += `<g class="st${sel === g ? " on" : ""}" data-g="${g}" tabindex="0" role="button" aria-label="${INFO[g][0]}"><rect class="hit" x="${cx - 50}" y="${y - R - 6}" width="100" height="${step - 4}"/><g class="md"><circle class="sh" cx="${cx}" cy="${y}" r="${R}"/><image href="img/games/mr_${g}.webp" x="${cx - R}" y="${y - R}" width="${R * 2}" height="${R * 2}" clip-path="url(#mC)"/><circle class="rim" cx="${cx}" cy="${y}" r="${R}"/>${lamps(g, cx, y, R)}</g><text x="${cx}" y="${y + R + 20}" text-anchor="middle" font-size="15" ${M}>${INFO[g][0]}</text></g>`; });
    });
    return s + "</svg>";
  }
  function sheetHTML() {
    const [nm, ds] = INFO[sel], r = roadOf(sel), l = Dan.lights(sel);
    return `<div class="mp-rd">${r ? `${r.rd}　${r.nm}` : "都のまん中　全教科"}</div><h2>${nm}</h2><p>${ds}</p><div class="mp-l"><span class="mp-ls" role="img" aria-label="灯は${l.filter(Boolean).length}つ">${l.map(v => `<i class="${v ? "on" : ""}"></i>`).join("")}</span><span>灯の目安：${Dan.RULE[sel].t}</span></div><button class="btn" id="mGo">遊ぶ</button>`;
  }
  BR.SCREENS.games = {
    html() {
      if (!INFO[sel]) sel = INFO[Store.s.last] ? Store.s.last : "emaki";
      return `<div class="mpw"><header class="mp-h">${HOME}<h1>都の地図</h1><div class="mp-t"><b>${total()}</b> / 30 の灯</div><button class="mp-i" id="mAbout" aria-label="設定とこのアプリについて"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg></button></header><div id="mMap">${mapSVG()}</div></div><section class="mp-s" id="mS">${sheetHTML()}</section>`;
    },
    bind(r) {
      const go = () => { $("#mGo", r).onclick = () => { SFX.unlock && SFX.unlock(); SFX.play("pick"); BR.go(sel); }; };
      const pick = g => { if (g === sel) return BR.go(sel); sel = g; SFX.play("tap"); $("#mS", r).innerHTML = sheetHTML(); go(); $$(".st", r).forEach(e => e.classList.toggle("on", e.dataset.g === sel)); };
      const press = () => $$(".st", r).forEach(e => { e.onclick = () => pick(e.dataset.g); e.onkeydown = k => { if (k.key === "Enter" || k.key === " ") { k.preventDefault(); pick(e.dataset.g); } }; });
      // 下の紙にかくれないように、画面の大きさが変わったら描きなおす
      const fit = () => { if (!r.isConnected) return removeEventListener("resize", fit); const hh = parseFloat(getComputedStyle($(".mp-h", r)).height); /* 見た目のファイルがまだ効いていないと数にならない。少し待ってはかりなおす */ if (!(hh > 0)) setTimeout(fit, 80); edge = hh > 0 ? hh - (innerHeight <= 620 ? 48 : 64) + parseFloat(getComputedStyle($("#mS", r)).paddingBottom) - (innerHeight <= 620 ? 12 : 18) : 0; $("#mMap", r).innerHTML = mapSVG(); press(); };
      addEventListener("resize", fit); fit();
      $("#mAbout", r).onclick = () => BR.go("about", "games"); home(r); go();
    }
  };

})();
