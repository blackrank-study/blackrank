/* BLACK RANK 勉強ゲーム その2（v1.47.0）
   熟語ブリッジ（中では「熟語の橋」）：まわりの4字と熟語になる、真ん中の字を手書きで
   ぴったり24（中では「算木の二十四」）：4つの数と ＋－×÷ で 24 を作る
   元素パズル（中では「薬師の調合」）：原子カードを集めて化学式を作る
   地図ピン打ち（中では「金泥の地図」）：都道府県・世界の国の場所をタップ。近いほど高得点 */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmtT = ms => { const s = Math.max(0, ms) / 1000, m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, "0")}`; };
  const alive = el => el && document.body.contains(el);
  const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width="22" height="22"><path d="M15 5l-7 7 7 7"/></svg>';
  const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" width="22" height="22"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const IMG = { bridge: true, p24: true, genso: true, chizu: true }; // 背景の絵（css/games.css）
  const G = () => {
    const s = Store.s; s.games = s.games || {}; const g = s.games;
    g.bridge = g.bridge || { best: 0, plays: 0, miss: {} }; if (g.bridge.top == null) g.bridge.top = null;
    g.p24 = g.p24 || { best: {}, plays: 0 }; g.p24.top = g.p24.top || {};
    g.genso = g.genso || { best: {}, plays: 0, miss: {} }; if (typeof g.genso.best !== "object") g.genso.best = {}; g.genso.top = g.genso.top || {};
    g.chizu = g.chizu || { best: {}, plays: 0, miss: {} };
    return g;
  };
  const top = (kick, ttl) => `<div class="gm-top"><button class="gm-x" id="gx" aria-label="もどる">${BACK}</button><div><div class="k en sub gm-kick">${kick}</div><div class="gm-ttl">${ttl}</div></div></div>`;
  const prog = (n, i, res) => Array.from({ length: n }, (_, k) => `<i class="${k < i ? (res[k] ? "ok" : "ng") : k === i ? "now" : ""}"></i>`).join("");
  function countdown(root, go) {
    const cnt = document.createElement("div"); cnt.className = "vb-count"; root.appendChild(cnt); let n = 3;
    const step = () => { if (!alive(root)) return; if (!n) { cnt.remove(); go(); return; } cnt.innerHTML = `<b class="num">${n}</b>`; SFX.play("ord", 3 - n); n--; setTimeout(step, 600); };
    step();
  }
  function penFx(root, txt) { const p = $(".kt-pen", root); if (!p) return; p.textContent = txt; p.classList.remove("go"); void p.offsetWidth; p.classList.add("go"); }
  // 結果の画面（共通）
  function result(root, o) {
    root.classList.add("over");
    const res = document.createElement("div"); res.className = "gm-res";
    res.innerHTML = `<div class="gm-res-in"><div class="k en gm-kick">${o.kick || "FINISH"}</div>
      <div class="gm-res-score num">${o.score}</div>
      ${o.newBest ? '<div class="gm-newbest">自己ベスト更新</div>' : o.sub ? `<div class="gm-res-sub">${o.sub}</div>` : ""}
      ${o.rows ? `<div class="gm-res-row">${o.rows.map(([b, s]) => `<div><b class="num">${b}</b><span>${s}</span></div>`).join("")}</div>` : ""}
      ${o.list || ""}
      <div class="gm-res-btns"><button class="btn dark" id="rBack">もどる</button><button class="btn" id="rAgain"><span class="sheen"></span>もう一度</button></div></div>`;
    root.appendChild(res);
    $("#rBack", res).onclick = o.back; $("#rAgain", res).onclick = o.again;
    SFX.play(o.newBest ? "fanfare" : "chord");
    BR.bindPress && BR.bindPress(res);
  }
  // v1.48.2 じっくり考えるゲームは点数（何問正解か）。タイムは出さない
  const scH = (n, N) => `${n}<small>/${N}</small>`;
  function tick(S, sel) {
    const f = () => { if (!S || S.over) return; if (!alive(S.root)) { S.over = true; S.pad && S.pad.destroy(); return; } $(sel, S.root).textContent = fmtT(performance.now() - S.t0 + S.pen); S.raf = requestAnimationFrame(f); };
    S.raf = requestAnimationFrame(f);
  }

  /* =====================================================================
     熟語ブリッジ
     ===================================================================== */
  // c:真ん中の字 r:その読み w:[上＋c, 左＋c, c＋右, c＋下]（[熟語, 読み]）
  const BZ = [
    ["水", "すい", "海水かいすい", "香水こうすい", "水泳すいえい", "水道すいどう"],
    ["火", "か", "花火はなび", "消火しょうか", "火山かざん", "火災かさい"],
    ["力", "りょく・りき", "努力どりょく", "能力のうりょく", "力士りきし", "力作りきさく"],
    ["心", "しん", "安心あんしん", "中心ちゅうしん", "心配しんぱい", "心臓しんぞう"],
    ["天", "てん", "晴天せいてん", "雨天うてん", "天気てんき", "天才てんさい"],
    ["地", "ち・じ", "土地とち", "各地かくち", "地震じしん", "地図ちず"],
    ["気", "き", "天気てんき", "元気げんき", "気温きおん", "気候きこう"],
    ["学", "がく", "科学かがく", "入学にゅうがく", "学校がっこう", "学習がくしゅう"],
    ["生", "せい", "先生せんせい", "人生じんせい", "生活せいかつ", "生命せいめい"],
    ["名", "めい", "有名ゆうめい", "氏名しめい", "名所めいしょ", "名物めいぶつ"],
    ["発", "はつ", "出発しゅっぱつ", "開発かいはつ", "発見はっけん", "発表はっぴょう"],
    ["意", "い", "注意ちゅうい", "用意ようい", "意見いけん", "意味いみ"],
    ["会", "かい", "社会しゃかい", "機会きかい", "会話かいわ", "会議かいぎ"],
    ["動", "どう", "運動うんどう", "活動かつどう", "動物どうぶつ", "動作どうさ"],
    ["自", "じ", "各自かくじ", "独自どくじ", "自然しぜん", "自由じゆう"],
    ["手", "しゅ・て", "選手せんしゅ", "拍手はくしゅ", "手紙てがみ", "手段しゅだん"],
    ["物", "ぶつ", "動物どうぶつ", "植物しょくぶつ", "物語ものがたり", "物価ぶっか"],
    ["実", "じつ", "事実じじつ", "現実げんじつ", "実験じっけん", "実行じっこう"],
    ["体", "たい", "全体ぜんたい", "身体しんたい", "体重たいじゅう", "体育たいいく"],
    ["期", "き", "時期じき", "定期ていき", "期待きたい", "期間きかん"],
    ["感", "かん", "予感よかん", "共感きょうかん", "感動かんどう", "感謝かんしゃ"],
    ["情", "じょう", "感情かんじょう", "友情ゆうじょう", "情報じょうほう", "情熱じょうねつ"],
    ["決", "けつ", "解決かいけつ", "対決たいけつ", "決定けってい", "決心けっしん"],
    ["想", "そう", "予想よそう", "感想かんそう", "想像そうぞう", "想定そうてい"],
    ["戦", "せん", "作戦さくせん", "挑戦ちょうせん", "戦争せんそう", "戦力せんりょく"],
    ["星", "せい・ほし", "火星かせい", "流星りゅうせい", "星座せいざ", "星空ほしぞら"],
    ["雪", "せつ・ゆき", "大雪おおゆき", "初雪はつゆき", "雪国ゆきぐに", "雪原せつげん"],
    ["光", "こう", "日光にっこう", "観光かんこう", "光線こうせん", "光景こうけい"],
    ["歴", "れき", "学歴がくれき", "経歴けいれき", "歴史れきし", "歴代れきだい"],
    ["記", "き", "日記にっき", "暗記あんき", "記録きろく", "記念きねん"],
    ["録", "ろく", "記録きろく", "登録とうろく", "録音ろくおん", "録画ろくが"],
    ["談", "だん", "相談そうだん", "会談かいだん", "談話だんわ", "談笑だんしょう"],
    ["演", "えん", "出演しゅつえん", "公演こうえん", "演奏えんそう", "演技えんぎ"],
    ["給", "きゅう", "供給きょうきゅう", "月給げっきゅう", "給食きゅうしょく", "給料きゅうりょう"],
    ["景", "けい", "風景ふうけい", "夜景やけい", "景色けしき", "景気けいき"],
    ["極", "きょく", "南極なんきょく", "積極せっきょく", "極端きょくたん", "極限きょくげん"],
    ["輸", "ゆ", "運輸うんゆ", "密輸みつゆ", "輸入ゆにゅう", "輸出ゆしゅつ"],
    ["温", "おん", "体温たいおん", "気温きおん", "温度おんど", "温泉おんせん"],
    ["鉄", "てつ", "私鉄してつ", "製鉄せいてつ", "鉄道てつどう", "鉄橋てっきょう"],
    ["歩", "ほ", "散歩さんぽ", "徒歩とほ", "歩道ほどう", "歩行ほこう"],
    ["夢", "む・ゆめ", "悪夢あくむ", "初夢はつゆめ", "夢中むちゅう", "夢想むそう"],
    ["熱", "ねつ", "情熱じょうねつ", "加熱かねつ", "熱心ねっしん", "熱帯ねったい"],
    ["冷", "れい", "寒冷かんれい", "保冷ほれい", "冷静れいせい", "冷蔵れいぞう"],
    ["港", "こう", "空港くうこう", "開港かいこう", "港町みなとまち", "港湾こうわん"],
    ["象", "しょう・ぞう", "印象いんしょう", "対象たいしょう", "象徴しょうちょう", "象牙ぞうげ"],
    ["絶", "ぜつ", "拒絶きょぜつ", "気絶きぜつ", "絶対ぜったい", "絶望ぜつぼう"],
    ["容", "よう", "内容ないよう", "美容びよう", "容器ようき", "容易ようい"],
    ["山", "さん", "火山かざん", "登山とざん", "山脈さんみゃく", "山頂さんちょう"],
    ["川", "せん・かわ", "河川かせん", "小川おがわ", "川岸かわぎし", "川原かわら"],
    ["海", "かい", "深海しんかい", "航海こうかい", "海岸かいがん", "海外かいがい"],
    ["空", "くう・そら", "青空あおぞら", "上空じょうくう", "空気くうき", "空席くうせき"],
    ["風", "ふう", "台風たいふう", "強風きょうふう", "風景ふうけい", "風車ふうしゃ"],
    ["雨", "う・あめ", "大雨おおあめ", "梅雨つゆ", "雨具あまぐ", "雨量うりょう"],
    ["花", "か・はな", "開花かいか", "生花せいか", "花束はなたば", "花見はなみ"],
    ["木", "もく・ぼく", "樹木じゅもく", "大木たいぼく", "木材もくざい", "木造もくぞう"],
    ["石", "せき", "宝石ほうせき", "化石かせき", "石油せきゆ", "石炭せきたん"],
    ["金", "きん", "料金りょうきん", "現金げんきん", "金曜きんよう", "金属きんぞく"],
    ["道", "どう", "歩道ほどう", "柔道じゅうどう", "道路どうろ", "道具どうぐ"],
    ["車", "しゃ", "電車でんしゃ", "発車はっしゃ", "車道しゃどう", "車窓しゃそう"],
    ["電", "でん", "発電はつでん", "停電ていでん", "電池でんち", "電波でんぱ"],
    ["話", "わ", "会話かいわ", "電話でんわ", "話題わだい", "話術わじゅつ"],
    ["語", "ご", "英語えいご", "単語たんご", "語学ごがく", "語源ごげん"],
    ["文", "ぶん", "作文さくぶん", "注文ちゅうもん", "文化ぶんか", "文章ぶんしょう"],
    ["書", "しょ", "読書どくしょ", "辞書じしょ", "書道しょどう", "書類しょるい"],
    ["読", "どく", "音読おんどく", "愛読あいどく", "読者どくしゃ", "読解どっかい"],
    ["新", "しん", "最新さいしん", "革新かくしん", "新聞しんぶん", "新年しんねん"],
    ["古", "こ", "中古ちゅうこ", "太古たいこ", "古代こだい", "古典こてん"],
    ["時", "じ", "当時とうじ", "同時どうじ", "時代じだい", "時間じかん"],
    ["年", "ねん", "少年しょうねん", "青年せいねん", "年末ねんまつ", "年齢ねんれい"],
    ["日", "にち・じつ", "毎日まいにち", "休日きゅうじつ", "日光にっこう", "日程にってい"],
    ["月", "げつ・がつ", "正月しょうがつ", "満月まんげつ", "月光げっこう", "月末げつまつ"],
    ["国", "こく", "外国がいこく", "全国ぜんこく", "国語こくご", "国民こくみん"],
    ["民", "みん", "国民こくみん", "住民じゅうみん", "民族みんぞく", "民話みんわ"],
    ["家", "か", "作家さっか", "国家こっか", "家族かぞく", "家庭かてい"],
    ["友", "ゆう", "親友しんゆう", "級友きゅうゆう", "友人ゆうじん", "友好ゆうこう"],
    ["人", "じん・にん", "名人めいじん", "他人たにん", "人口じんこう", "人気にんき"],
    ["口", "こう・くち", "人口じんこう", "出口でぐち", "口調くちょう", "口実こうじつ"],
    ["目", "もく", "注目ちゅうもく", "科目かもく", "目標もくひょう", "目的もくてき"],
    ["足", "そく", "遠足えんそく", "満足まんぞく", "足元あしもと", "足跡あしあと"],
    ["声", "せい", "歓声かんせい", "音声おんせい", "声優せいゆう", "声量せいりょう"],
    ["音", "おん", "発音はつおん", "騒音そうおん", "音楽おんがく", "音色ねいろ"],
    ["楽", "がく・らく", "音楽おんがく", "気楽きらく", "楽器がっき", "楽園らくえん"],
    ["画", "が・かく", "映画えいが", "計画けいかく", "画家がか", "画面がめん"],
    ["色", "しょく・しき", "景色けしき", "特色とくしょく", "色紙しきし", "色彩しきさい"],
    ["白", "はく", "空白くうはく", "純白じゅんぱく", "白紙はくし", "白鳥はくちょう"],
    ["黒", "こく", "暗黒あんこく", "漆黒しっこく", "黒板こくばん", "黒字くろじ"],
    ["明", "めい", "説明せつめい", "照明しょうめい", "明日あした", "明確めいかく"],
    ["強", "きょう", "勉強べんきょう", "補強ほきょう", "強力きょうりょく", "強調きょうちょう"],
    ["弱", "じゃく", "強弱きょうじゃく", "貧弱ひんじゃく", "弱点じゃくてん", "弱気よわき"],
    ["長", "ちょう", "校長こうちょう", "成長せいちょう", "長所ちょうしょ", "長期ちょうき"],
    ["短", "たん", "長短ちょうたん", "最短さいたん", "短所たんしょ", "短期たんき"],
    ["高", "こう", "最高さいこう", "残高ざんだか", "高校こうこう", "高速こうそく"],
    ["低", "てい", "最低さいてい", "高低こうてい", "低下ていか", "低温ていおん"],
    ["速", "そく", "高速こうそく", "加速かそく", "速度そくど", "速達そくたつ"],
    ["定", "てい", "決定けってい", "予定よてい", "定価ていか", "定員ていいん"],
    ["安", "あん", "不安ふあん", "治安ちあん", "安心あんしん", "安全あんぜん"],
    ["全", "ぜん", "安全あんぜん", "完全かんぜん", "全員ぜんいん", "全力ぜんりょく"],
    ["正", "せい・しょう", "不正ふせい", "公正こうせい", "正解せいかい", "正直しょうじき"],
    ["解", "かい", "正解せいかい", "理解りかい", "解決かいけつ", "解答かいとう"],
    ["答", "とう", "解答かいとう", "回答かいとう", "答案とうあん", "答辞とうじ"],
    ["問", "もん", "質問しつもん", "学問がくもん", "問題もんだい", "問答もんどう"],
    ["題", "だい", "問題もんだい", "宿題しゅくだい", "題名だいめい", "題材だいざい"],
    ["数", "すう", "点数てんすう", "人数にんずう", "数学すうがく", "数字すうじ"],
    ["字", "じ", "数字すうじ", "漢字かんじ", "字典じてん", "字幕じまく"],
    ["点", "てん", "得点とくてん", "地点ちてん", "点数てんすう", "点検てんけん"],
    ["線", "せん", "直線ちょくせん", "路線ろせん", "線路せんろ", "線香せんこう"],
    ["図", "ず・と", "意図いと", "合図あいず", "図書としょ", "図形ずけい"],
    ["形", "けい", "図形ずけい", "人形にんぎょう", "形式けいしき", "形容けいよう"],
    ["式", "しき", "形式けいしき", "正式せいしき", "式典しきてん", "式場しきじょう"],
    ["場", "じょう", "会場かいじょう", "工場こうじょう", "場所ばしょ", "場面ばめん"],
    ["所", "しょ", "場所ばしょ", "住所じゅうしょ", "所有しょゆう", "所属しょぞく"],
    ["工", "こう", "人工じんこう", "加工かこう", "工場こうじょう", "工夫くふう"],
    ["業", "ぎょう", "工業こうぎょう", "農業のうぎょう", "業者ぎょうしゃ", "業界ぎょうかい"],
    ["産", "さん", "生産せいさん", "財産ざいさん", "産業さんぎょう", "産地さんち"],
    ["品", "ひん", "作品さくひん", "商品しょうひん", "品物しなもの", "品質ひんしつ"],
    ["店", "てん", "書店しょてん", "商店しょうてん", "店員てんいん", "店主てんしゅ"],
    ["社", "しゃ", "会社かいしゃ", "神社じんじゃ", "社会しゃかい", "社長しゃちょう"],
    ["校", "こう", "学校がっこう", "母校ぼこう", "校長こうちょう", "校庭こうてい"],
    ["庭", "てい", "家庭かてい", "校庭こうてい", "庭園ていえん", "庭師にわし"],
    ["園", "えん", "公園こうえん", "庭園ていえん", "園児えんじ", "園芸えんげい"],
    ["主", "しゅ", "店主てんしゅ", "民主みんしゅ", "主人しゅじん", "主張しゅちょう"],
    ["来", "らい", "未来みらい", "将来しょうらい", "来年らいねん", "来客らいきゃく"],
    ["今", "こん", "古今ここん", "昨今さっこん", "今日きょう", "今回こんかい"],
    ["回", "かい", "今回こんかい", "次回じかい", "回答かいとう", "回転かいてん"],
    ["転", "てん", "回転かいてん", "運転うんてん", "転校てんこう", "転送てんそう"],
    ["運", "うん", "幸運こううん", "海運かいうん", "運動うんどう", "運命うんめい"],
    ["送", "そう", "運送うんそう", "放送ほうそう", "送別そうべつ", "送料そうりょう"],
    ["放", "ほう", "開放かいほう", "解放かいほう", "放送ほうそう", "放課ほうか"],
    ["開", "かい", "公開こうかい", "満開まんかい", "開始かいし", "開店かいてん"],
    ["始", "し", "開始かいし", "年始ねんし", "始発しはつ", "始末しまつ"],
    ["終", "しゅう", "最終さいしゅう", "始終しじゅう", "終点しゅうてん", "終了しゅうりょう"],
    ["東", "とう", "関東かんとう", "中東ちゅうとう", "東京とうきょう", "東洋とうよう"],
    ["西", "せい・さい", "関西かんさい", "東西とうざい", "西洋せいよう", "西日にしび"],
    ["南", "なん", "東南とうなん", "指南しなん", "南極なんきょく", "南米なんべい"],
    ["北", "ほく", "東北とうほく", "敗北はいぼく", "北極ほっきょく", "北風きたかぜ"],
    ["春", "しゅん", "青春せいしゅん", "立春りっしゅん", "春分しゅんぶん", "春風はるかぜ"],
    ["夏", "か・なつ", "真夏まなつ", "初夏しょか", "夏季かき", "夏至げし"],
    ["秋", "しゅう", "晩秋ばんしゅう", "立秋りっしゅう", "秋分しゅうぶん", "秋風あきかぜ"],
    ["冬", "とう", "真冬まふゆ", "立冬りっとう", "冬季とうき", "冬眠とうみん"],
    ["鳥", "ちょう", "白鳥はくちょう", "野鳥やちょう", "鳥類ちょうるい", "鳥居とりい"],
    ["魚", "ぎょ", "金魚きんぎょ", "人魚にんぎょ", "魚類ぎょるい", "魚介ぎょかい"],
    ["馬", "ば", "競馬けいば", "乗馬じょうば", "馬車ばしゃ", "馬力ばりき"],
    ["牛", "ぎゅう", "和牛わぎゅう", "乳牛にゅうぎゅう", "牛乳ぎゅうにゅう", "牛肉ぎゅうにく"],
    ["肉", "にく", "牛肉ぎゅうにく", "筋肉きんにく", "肉体にくたい", "肉食にくしょく"],
    ["食", "しょく", "給食きゅうしょく", "朝食ちょうしょく", "食事しょくじ", "食品しょくひん"],
    ["米", "べい", "新米しんまい", "南米なんべい", "米国べいこく", "米作べいさく"],
    ["茶", "ちゃ", "紅茶こうちゃ", "緑茶りょくちゃ", "茶道さどう", "茶色ちゃいろ"],
    ["薬", "やく", "農薬のうやく", "医薬いやく", "薬局やっきょく", "薬品やくひん"],
    ["医", "い", "名医めいい", "獣医じゅうい", "医学いがく", "医者いしゃ"],
    ["病", "びょう", "看病かんびょう", "急病きゅうびょう", "病院びょういん", "病気びょうき"],
    ["院", "いん", "病院びょういん", "入院にゅういん", "院長いんちょう", "院内いんない"],
    ["究", "きゅう", "研究けんきゅう", "探究たんきゅう", "究明きゅうめい", "究極きゅうきょく"],
    ["試", "し", "入試にゅうし", "追試ついし", "試合しあい", "試験しけん"],
    ["合", "ごう", "試合しあい", "集合しゅうごう", "合計ごうけい", "合格ごうかく"],
    ["計", "けい", "合計ごうけい", "時計とけい", "計算けいさん", "計画けいかく"],
    ["算", "さん", "計算けいさん", "予算よさん", "算数さんすう", "算出さんしゅつ"],
    ["世", "せ・せい", "出世しゅっせ", "中世ちゅうせい", "世界せかい", "世紀せいき"],
    ["史", "し", "歴史れきし", "女史じょし", "史上しじょう", "史料しりょう"],
    ["化", "か", "文化ぶんか", "変化へんか", "化石かせき", "化学かがく"],
    ["変", "へん", "大変たいへん", "異変いへん", "変化へんか", "変更へんこう"],
    ["平", "へい", "公平こうへい", "太平たいへい", "平和へいわ", "平野へいや"],
    ["和", "わ", "平和へいわ", "調和ちょうわ", "和食わしょく", "和室わしつ"],
    ["争", "そう", "戦争せんそう", "競争きょうそう", "争点そうてん", "争議そうぎ"],
    ["勝", "しょう", "優勝ゆうしょう", "決勝けっしょう", "勝利しょうり", "勝負しょうぶ"],
    ["負", "ふ", "勝負しょうぶ", "自負じふ", "負担ふたん", "負傷ふしょう"],
    ["利", "り", "勝利しょうり", "便利べんり", "利用りよう", "利益りえき"],
    ["用", "よう", "利用りよう", "使用しよう", "用意ようい", "用紙ようし"],
    ["使", "し", "天使てんし", "大使たいし", "使用しよう", "使命しめい"],
    ["命", "めい", "生命せいめい", "使命しめい", "命令めいれい", "命中めいちゅう"],
    ["令", "れい", "命令めいれい", "法令ほうれい", "令和れいわ", "令状れいじょう"],
    ["法", "ほう", "方法ほうほう", "文法ぶんぽう", "法律ほうりつ", "法則ほうそく"],
    ["方", "ほう", "地方ちほう", "両方りょうほう", "方法ほうほう", "方向ほうこう"],
    ["向", "こう", "方向ほうこう", "意向いこう", "向上こうじょう", "向学こうがく"],
    ["上", "じょう", "向上こうじょう", "頂上ちょうじょう", "上着うわぎ", "上流じょうりゅう"],
    ["下", "か・げ", "地下ちか", "廊下ろうか", "下校げこう", "下流かりゅう"],
    ["流", "りゅう", "上流じょうりゅう", "交流こうりゅう", "流行りゅうこう", "流星りゅうせい"],
    ["交", "こう", "外交がいこう", "社交しゃこう", "交通こうつう", "交代こうたい"],
    ["通", "つう", "交通こうつう", "共通きょうつう", "通学つうがく", "通信つうしん"],
    ["信", "しん", "通信つうしん", "自信じしん", "信号しんごう", "信用しんよう"],
    ["号", "ごう", "信号しんごう", "番号ばんごう", "号令ごうれい", "号外ごうがい"],
    ["番", "ばん", "順番じゅんばん", "当番とうばん", "番号ばんごう", "番組ばんぐみ"],
    ["組", "そ・くみ", "番組ばんぐみ", "骨組ほねぐみ", "組織そしき", "組合くみあい"],
    ["部", "ぶ", "全部ぜんぶ", "内部ないぶ", "部屋へや", "部分ぶぶん"],
    ["分", "ぶん", "部分ぶぶん", "自分じぶん", "分野ぶんや", "分類ぶんるい"],
    ["類", "るい", "分類ぶんるい", "人類じんるい", "類似るいじ", "類語るいご"],
    ["種", "しゅ", "品種ひんしゅ", "人種じんしゅ", "種類しゅるい", "種目しゅもく"]
  ].map(([c, r, ...w]) => ({ c, r, w: w.map(s => { const m = /^(\p{sc=Han}+)(.+)$/u.exec(s); return [m[1], m[2]]; }) }));
  const BZ_N = 5;
  let B = null;
  const bzPool = () => BZ.filter(z => window.Kaki && Kaki.has(z.c));
  function bzCross(z, open) {
    const other = w => w[0].replace(z.c, "");
    const AR = '<svg viewBox="0 0 24 24"><path d="M5 12h12M12 6l6 6-6 6"/></svg>';
    return `<div class="bz-x${open ? " open" : ""}">
      <div class="bz-c t">${esc(other(z.w[0]))}</div><i class="bz-a d1">${AR}</i>
      <div class="bz-c l">${esc(other(z.w[1]))}</div><i class="bz-a r1">${AR}</i>
      <div class="bz-c m" id="bMid">${open ? esc(z.c) : "<span>？</span>"}</div>
      <i class="bz-a r2">${AR}</i><div class="bz-c r">${esc(other(z.w[2]))}</div>
      <i class="bz-a d2">${AR}</i><div class="bz-c b">${esc(other(z.w[3]))}</div>
    </div>`;
  }
  function bridgeIntro() {
    const g = G(), ready = window.Kaki && bzPool().length >= BZ_N;
    const demo = { c: "水", w: [["海水"], ["香水"], ["水泳"], ["水道"]] };
    return `<div class="gm bz-intro">${top("KANJI BRIDGE", "熟語ブリッジ")}
      <div class="bz-hero">${bzCross(demo, true)}</div>
      <div class="card gm-rules"><div class="gm-rules-h">遊び方</div>
        <div>まん中があいた十字に、漢字が4つ並んでいます。矢印の向きに読むと、どれもまん中の字と2字の熟語になります。上の例なら「海水・香水・水泳・水道」で、答えは「水」です。</div>
        <div>答えの字を、白い枠に指で書いて「できた」を押します。字の形が少しくずれていても、どの字を書いたかがわかれば正解です。わからないときは「ヒント」で、まん中の字の読みが出ます。まちがえると正しい字が出ます。</div>
        <div>${BZ_N}問で1セットです。何問正解できたかが記録になります。時間は気にせず、じっくり考えてください。小学校〜中学で習う漢字で作った${BZ.length}問から出ます。最高 ${g.bridge.top != null ? `<b class="gold">${g.bridge.top} / ${BZ_N}</b>` : "まだなし"}</div></div>
      ${ready ? '<button class="btn bz-go" id="bStart"><span class="sheen"></span>はじめる</button>' : '<p class="note">書き順データを読みこみ中です。少し待つか、電波のあるところで開き直してください。</p>'}
    </div>`;
  }
  function bridgePlayHTML() {
    return `<div class="gm bz">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="やめる">${X}</button><div class="kt-prog" id="bProg"></div><div class="gm-qn num" id="bN"></div></div>
      <div class="bz-board" id="bBoard"></div>
      <div class="bz-yomi" id="bYomi"></div>
      <div class="kt-padw"><div class="kk-pad kt-pad bz-pad" id="bPad"></div><div class="kt-flash bz-flash" id="bFlash"></div></div>
      <div class="kt-btns"><button class="vb-hb" id="bHint">ヒント</button><button class="vb-hb" id="bUndo">1画もどす</button><button class="btn kt-ok" id="bOk">できた</button></div>
      <div class="kt-pen"></div>
    </div>`;
  }
  function bzNext() {
    if (B.i >= BZ_N) return bzGoal();
    const z = B.list[B.i]; B.cur = z; B.lock = false; B.hint = false;
    $("#bProg", B.root).innerHTML = prog(BZ_N, B.i, B.res); $("#bN", B.root).textContent = `${B.i + 1} / ${BZ_N}`;
    const bd = $("#bBoard", B.root); bd.innerHTML = bzCross(z, false); bd.classList.remove("in"); void bd.offsetWidth; bd.classList.add("in");
    $("#bYomi", B.root).textContent = ""; $("#bHint", B.root).disabled = false;
    if (B.pad) B.pad.destroy();
    B.pad = Kaki.pad($("#bPad", B.root), z.c, { label: "まん中の字", loose: 1.6 }); B.pad.start();
    // 字のきれいさではなく、どの字かがわかれば正解（画の3分の1までのずれ、画数は1本までの不足はゆるす）
    const ns = Kaki._strokes(z.c).length; B.allow = Math.max(2, Math.ceil(ns / 3)); B.shortOk = ns >= 6 ? 1 : 0;
  }
  function bzHint() {
    if (!B || B.lock || B.hint) return;
    B.hint = true; B.hints++; SFX.play("hint");
    $("#bYomi", B.root).innerHTML = `まん中の字の読み <b>${esc(B.cur.r)}</b>`; $("#bHint", B.root).disabled = true;
  }
  function bzOk() {
    if (!B || B.lock || B.over || !B.pad || !B.pad.ink) return;
    const res = B.pad.grade(); if (!res) return;
    const z = B.cur, good = res.short <= B.shortOk && res.miss <= B.allow;
    B.lock = true; B.res[B.i] = good;
    const fl = $("#bFlash", B.root); fl.className = "kt-flash bz-flash " + (good ? "ok" : "ng"); fl.innerHTML = good ? "" : `<span>${esc(z.c)}</span>`;
    const mid = $("#bMid", B.root); mid.innerHTML = esc(z.c); $(".bz-x", B.root).classList.add("open", good ? "won" : "lost");
    $("#bYomi", B.root).innerHTML = z.w.map(w => `<span><b>${esc(w[0])}</b>${esc(w[1])}</span>`).join("");
    if (good) { B.combo++; SFX.play("ok"); setTimeout(() => SFX.play("combo", B.combo), 120); }
    else { B.combo = 0; SFX.play("ng"); B.wrong.push(z); }
    setTimeout(() => { if (!alive(B.root) || B.over) return; fl.className = "kt-flash bz-flash"; fl.innerHTML = ""; B.i++; bzNext(); }, good ? 1100 : 2200);
  }
  function bzGoal() {
    B.over = true; cancelAnimationFrame(B.raf); if (B.pad) B.pad.destroy();
    const g = G(), okN = B.res.filter(Boolean).length, b = g.bridge.top, newBest = b == null || okN > b;
    g.bridge.plays++; if (newBest) g.bridge.top = okN;
    B.wrong.forEach(z => g.bridge.miss[z.c] = (g.bridge.miss[z.c] || 0) + 1);
    Store.save(); Store.log("game", { g: "bridge", ok: okN, n: BZ_N });
    result(B.root, {
      kick: "RESULT", score: scH(okN, BZ_N), newBest: newBest && okN > 0, sub: `最高 ${b} / ${BZ_N}`, rows: [[okN, "問 正解"], [B.hints, "回 ヒント"]],
      list: B.wrong.length ? `<div class="gm-res-list kt-wl"><div class="k">まちがえた字</div>${B.wrong.map(z => `<div><span>${z.w.map(w => esc(w[0])).join("・")}</span><b class="kt-big">${esc(z.c)}</b></div>`).join("")}</div>` : "",
      back: () => BR.go("bridge"), again: () => bzStart(B.root.parentElement)
    });
  }
  function bzStart(screen) {
    const miss = G().bridge.miss, pool = shuffle(bzPool());
    const weak = pool.filter(z => miss[z.c]).slice(0, 3), seen = new Set(weak.map(z => z.c)), rest = pool.filter(z => !seen.has(z.c) && (seen.add(z.c), true));
    B = { list: shuffle(weak.concat(rest.slice(0, BZ_N - weak.length))), i: 0, res: [], wrong: [], hints: 0, combo: 0, over: false, lock: false };
    screen.innerHTML = bridgePlayHTML(); window.scrollTo(0, 0); // v1.48.4 上にずれたまま始まらないように B.root = screen.firstElementChild;
    $("#gx", B.root).onclick = () => { B.over = true; if (B.pad) B.pad.destroy(); BR.go("bridge"); };
    $("#bOk", B.root).onclick = bzOk; $("#bHint", B.root).onclick = bzHint;
    $("#bUndo", B.root).onclick = () => { if (B.pad && !B.lock) { B.pad.undo(); SFX.play("key"); } };
    BR.bindPress && BR.bindPress(B.root);
    bzNext();
  }

  /* =====================================================================
     ぴったり24
     ===================================================================== */
  // 分数で計算する（÷で割り切れなくてもよい）
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
  const fr = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return [n / g, d / g]; };
  const OPS = {
    "+": (a, b) => fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]),
    "−": (a, b) => fr(a[0] * b[1] - b[0] * a[1], a[1] * b[1]),
    "×": (a, b) => fr(a[0] * b[0], a[1] * b[1]),
    "÷": (a, b) => b[0] === 0 ? null : fr(a[0] * b[1], a[1] * b[0])
  };
  const frS = f => f[1] === 1 ? String(f[0]) : `${f[0]}/${f[1]}`;
  const frH = f => f[1] === 1 ? `${f[0]}` : `<span class="p4-fr"><i>${f[0]}</i><i>${f[1]}</i></span>`;
  // 答えを1つ探す：[[a,op,b,=c], ...] の手順
  function solve(nums, frac) {
    const go = (arr, steps) => {
      if (arr.length === 1) return arr[0][0] === 24 && arr[0][1] === 1 ? steps : null;
      for (let i = 0; i < arr.length; i++) for (let j = 0; j < arr.length; j++) {
        if (i === j) continue;
        for (const op of Object.keys(OPS)) {
          if ((op === "+" || op === "×") && i > j) continue;
          const c = OPS[op](arr[i], arr[j]); if (!c || c[0] < 0) continue;
          if (!frac && c[1] !== 1) continue;
          const rest = arr.filter((_, k) => k !== i && k !== j); rest.push(c);
          const r = go(rest, steps.concat([[arr[i], op, arr[j], c]])); if (r) return r;
        }
      }
      return null;
    };
    return go(nums.map(n => [n, 1]), []);
  }
  const P4_MODES = [["easy", "ふつう", "1〜9の数。分数は使わなくても解ける"], ["hard", "むずかしい", "1〜13の数。分数が出てくることもある"]];
  const P4_N = 5;
  let F = null;
  function p4Make(mode) {
    for (let t = 0; t < 500; t++) {
      const mx = mode === "hard" ? 13 : 9, nums = Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * mx));
      const easy = solve(nums, false);
      if (mode === "easy" && easy) return { nums, sol: easy };
      if (mode === "hard") { const s = easy || solve(nums, true); if (s && (!easy || nums.some(n => n > 9) || t > 200)) return { nums, sol: s }; }
    }
    return { nums: [3, 8, 3, 8], sol: solve([3, 8, 3, 8], true) };
  }
  function p24Intro() {
    const g = G();
    return `<div class="gm p4-intro">${top("MAKE 24", "ぴったり24")}
      <div class="p4-hero"><div class="p4-hero-n">24</div><div class="p4-hero-s">四つの数で、二十四を作る</div></div>
      <div class="card gm-rules"><div class="gm-rules-h">遊び方</div>
        <div>4枚の数のカードが出ます。カードを1枚えらび、＋－×÷ のどれかをえらび、もう1枚をえらぶと、2枚が計算した答えの1枚になります。</div>
        <div>これをくり返して、最後の1枚を<b>24</b>にできたらクリアです。4枚とも1回ずつ使います。やり直したいときは「もどす」で1つ前にもどれます。</div>
        <div>${P4_N}問で1セットです。ヒントを使わずに解けた問題の数が点数になります。時間は気にせず、じっくり考えてください。行きづまったら「ヒント」で最初の一手が出ます（その問題は点数に入りません）。</div></div>
      <div class="pg-modes">${P4_MODES.map(([k, nm, ds]) => `<button class="pg-mode wide" data-p4="${k}"><b>${nm}</b><span>${ds}</span><small>${g.p24.top[k] != null ? `最高 ${g.p24.top[k]} / ${P4_N}` : ""}</small></button>`).join("")}</div>
    </div>`;
  }
  function p24PlayHTML() {
    return `<div class="gm p4">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="やめる">${X}</button><div class="kt-prog" id="fProg"></div><div class="gm-qn num" id="fN"></div></div>
      <div class="p4-goal"><span>目標</span><b>24</b></div>
      <div class="p4-cards" id="fCards"></div>
      <div class="p4-ops" id="fOps">${Object.keys(OPS).map(o => `<button class="p4-op" data-op="${o}">${o}</button>`).join("")}</div>
      <div class="p4-log" id="fLog"></div>
      <div class="kt-btns"><button class="vb-hb" id="fHint">ヒント</button><button class="vb-hb" id="fUndo">もどす</button><button class="vb-hb" id="fReset">さいしょから</button></div>
      <div class="kt-pen"></div>
    </div>`;
  }
  function p4Paint() {
    const st = F.st[F.st.length - 1];
    $("#fCards", F.root).innerHTML = st.map((c, i) => c ? `<button class="p4-c${F.sel === i ? " sel" : ""}${c.made ? " made" : ""}" data-i="${i}"><b class="num">${frH(c.v)}</b></button>` : `<div class="p4-c gone"></div>`).join("");
    $$(".p4-c[data-i]", F.root).forEach(b => b.onclick = () => p4Pick(+b.dataset.i));
    $$(".p4-op", F.root).forEach(b => b.classList.toggle("on", b.dataset.op === F.op));
    $("#fLog", F.root).innerHTML = F.log.map(l => `<span>${l}</span>`).join("");
  }
  function p4Pick(i) {
    if (F.lock) return;
    const st = F.st[F.st.length - 1];
    if (F.sel == null || F.sel === i) { F.sel = F.sel === i ? null : i; F.op = null; SFX.play("key"); return p4Paint(); }
    if (!F.op) { F.sel = i; SFX.play("key"); return p4Paint(); }
    const a = st[F.sel].v, b = st[i].v, c = OPS[F.op](a, b);
    if (!c) { SFX.play("ng"); BR.toast && BR.toast("0 では割れません"); return; }
    const nx = st.slice(); nx[F.sel] = null; nx[i] = { v: c, made: true };
    F.st.push(nx); F.log.push(`${frS(a)} ${F.op} ${frS(b)} = ${frS(c)}`); F.sel = null; F.op = null; SFX.play("pick");
    p4Paint();
    const left = nx.filter(Boolean);
    if (left.length === 1) {
      const ok = left[0].v[0] === 24 && left[0].v[1] === 1;
      if (ok) { F.lock = true; SFX.play("lvup"); $("#fCards", F.root).classList.add("win"); setTimeout(() => { if (!alive(F.root) || F.over) return; F.res[F.i] = !F.hinted; F.i++; p4Next(); }, 900); }
      else { SFX.play("ng"); $("#fCards", F.root).classList.add("shake"); setTimeout(() => { if (!alive(F.root)) return; $("#fCards", F.root).classList.remove("shake"); p4Undo(); }, 650); }
    }
  }
  function p4Undo() { if (F.lock || F.st.length < 2) return; F.st.pop(); F.log.pop(); F.sel = null; F.op = null; SFX.play("key"); p4Paint(); }
  function p4Hint() {
    if (F.lock) return;
    const cur = F.st[F.st.length - 1].filter(Boolean).map(c => c.v);
    const fromHere = cur.length > 1 && solveF(cur);
    const s = fromHere || F.q.sol, first = s[0];
    if (!fromHere) { F.st = [F.st[0]]; F.log = []; }
    F.hinted = true; SFX.play("hint");
    F.log.push(`<em>ヒント：${frS(first[0])} ${first[1]} ${frS(first[2])} = ${frS(first[3])}</em>`); F.sel = null; F.op = null; p4Paint(); F.log.pop();
  }
  const solveF = cur => { const go = (arr, steps) => { if (arr.length === 1) return arr[0][0] === 24 && arr[0][1] === 1 ? steps : null; for (let i = 0; i < arr.length; i++) for (let j = 0; j < arr.length; j++) { if (i === j) continue; for (const op of Object.keys(OPS)) { const c = OPS[op](arr[i], arr[j]); if (!c || c[0] < 0) continue; const rest = arr.filter((_, k) => k !== i && k !== j); rest.push(c); const r = go(rest, steps.concat([[arr[i], op, arr[j], c]])); if (r) return r; } } return null; }; return go(cur, []); };
  function p4Next() {
    if (F.i >= P4_N) return p4Goal();
    F.q = p4Make(F.mode); F.st = [shuffle(F.q.nums.slice()).map(n => ({ v: [n, 1] }))]; F.log = []; F.sel = null; F.op = null; F.lock = false; F.hinted = false;
    $("#fProg", F.root).innerHTML = prog(P4_N, F.i, F.res); $("#fN", F.root).textContent = `${F.i + 1} / ${P4_N}`;
    const cs = $("#fCards", F.root); cs.classList.remove("win"); p4Paint(); cs.classList.remove("in"); void cs.offsetWidth; cs.classList.add("in");
  }
  function p4Goal() {
    F.over = true; cancelAnimationFrame(F.raf);
    const g = G(), okN = F.res.filter(Boolean).length, b = g.p24.top[F.mode], newBest = b == null || okN > b;
    g.p24.plays++; if (newBest) g.p24.top[F.mode] = okN;
    Store.save(); Store.log("game", { g: "p24", mode: F.mode, ok: okN, n: P4_N });
    result(F.root, { kick: "RESULT", score: scH(okN, P4_N), newBest: newBest && okN > 0, sub: `最高 ${b} / ${P4_N}`, rows: [[okN, "問 ヒントなしで正解"], [P4_N - okN, "問 ヒントを使った"]], back: () => BR.go("p24"), again: () => p4Start(F.root.parentElement, F.mode) });
  }
  function p4Start(screen, mode) {
    F = { mode, i: 0, res: [], over: false, lock: false };
    screen.innerHTML = p24PlayHTML(); window.scrollTo(0, 0); F.root = screen.firstElementChild;
    $("#gx", F.root).onclick = () => { F.over = true; BR.go("p24"); };
    $$(".p4-op", F.root).forEach(b => b.onclick = () => { if (F.lock || F.sel == null) return; F.op = F.op === b.dataset.op ? null : b.dataset.op; SFX.play("key"); p4Paint(); });
    $("#fUndo", F.root).onclick = p4Undo; $("#fHint", F.root).onclick = p4Hint;
    $("#fReset", F.root).onclick = () => { if (F.lock) return; F.st = [F.st[0]]; F.log = []; F.sel = null; F.op = null; SFX.play("key"); p4Paint(); };
    BR.bindPress && BR.bindPress(F.root);
    p4Next();
  }

  /* =====================================================================
     元素パズル
     ===================================================================== */
  const AT = { H: ["水素", "#f4f1ea", "#222"], C: ["炭素", "#3a3a42", "#fff"], N: ["窒素", "#4f7ee8", "#fff"], O: ["酸素", "#e2513f", "#fff"], Na: ["ナトリウム", "#9a6fe0", "#fff"], Mg: ["マグネシウム", "#9fb3a8", "#14201a"], S: ["硫黄", "#f2d24a", "#2a2000"], Cl: ["塩素", "#59c46a", "#062010"], Fe: ["鉄", "#8a6a5c", "#fff"], Cu: ["銅", "#d0844a", "#fff"], Ag: ["銀", "#cfd6e0", "#1b2230"] };
  const parseF = s => [...s.matchAll(/([A-Z][a-z]?)(\d*)/g)].map(m => [m[1], +(m[2] || 1)]);
  // 化学式：n 物質名・f 化学式・m 分子をつくるか・e 説明（文章で）
  const GS = [
    { n: "水素", f: "H2", m: 1, e: "水素原子が2個結びついて、1つの分子になっています。水素が燃えると、酸素と結びついて水ができます。" },
    { n: "酸素", f: "O2", m: 1, e: "酸素原子が2個結びついて、1つの分子になっています。ものが燃えるのを助けるはたらきがあります。" },
    { n: "窒素", f: "N2", m: 1, e: "窒素原子が2個結びついた分子です。空気のおよそ8割は窒素です。" },
    { n: "塩素", f: "Cl2", m: 1, e: "塩素原子が2個結びついた分子です。黄緑色の気体で、プールのようなにおいがします。" },
    { n: "鉄", f: "Fe", m: 0, e: "鉄原子がたくさん集まってできています。分子をつくらないので、原子1個分の記号「Fe」で表します。" },
    { n: "銅", f: "Cu", m: 0, e: "銅原子がたくさん集まってできています。分子をつくらないので「Cu」と書きます。" },
    { n: "銀", f: "Ag", m: 0, e: "銀原子がたくさん集まってできています。分子をつくらないので「Ag」と書きます。" },
    { n: "マグネシウム", f: "Mg", m: 0, e: "マグネシウム原子が集まってできた金属です。分子をつくらないので「Mg」と書きます。" },
    { n: "炭素", f: "C", m: 0, e: "炭素原子が集まってできています。木炭の主な成分で、「C」と書きます。" },
    { n: "硫黄", f: "S", m: 0, e: "硫黄原子が集まってできた黄色い固体です。「S」と書きます。" },
    { n: "ナトリウム", f: "Na", m: 0, e: "ナトリウム原子が集まってできたやわらかい金属です。「Na」と書きます。" },
    { n: "水", f: "H2O", m: 1, e: "水素原子2個と酸素原子1個が結びついた分子です。電気分解すると、水素と酸素に分かれます。" },
    { n: "二酸化炭素", f: "CO2", m: 1, e: "炭素原子1個と酸素原子2個が結びついた分子です。石灰水に通すと白くにごります。" },
    { n: "アンモニア", f: "NH3", m: 1, e: "窒素原子1個と水素原子3個が結びついた分子です。水にとてもよくとけ、鼻をさすにおいがします。" },
    { n: "塩化水素", f: "HCl", m: 1, e: "水素原子1個と塩素原子1個が結びついた分子です。塩化水素が水にとけたものが塩酸です。" },
    { n: "メタン", f: "CH4", m: 1, e: "炭素原子1個と水素原子4個が結びついた分子です。都市ガスの主な成分で、燃えると二酸化炭素と水ができます。" },
    { n: "塩化ナトリウム", f: "NaCl", m: 0, e: "ナトリウムと塩素が1対1の数で集まった物質で、分子はつくりません。食塩のことです。" },
    { n: "酸化銅", f: "CuO", m: 0, e: "銅と酸素が1対1の数で結びついた黒い物質です。銅を加熱するとできます。" },
    { n: "酸化マグネシウム", f: "MgO", m: 0, e: "マグネシウムと酸素が1対1で結びついた白い物質です。マグネシウムが燃えるとできます。" },
    { n: "酸化銀", f: "Ag2O", m: 0, e: "銀2つに対して酸素1つの割合で結びついた黒い物質です。加熱すると、銀と酸素に分かれます。" },
    { n: "硫化鉄", f: "FeS", m: 0, e: "鉄と硫黄が1対1で結びついた物質です。鉄と硫黄の混合物を加熱するとできます。" },
    { n: "硫化銅", f: "CuS", m: 0, e: "銅と硫黄が1対1で結びついた黒い物質です。銅を硫黄の気体の中で加熱するとできます。" },
    { n: "塩化銅", f: "CuCl2", m: 0, e: "銅1つに対して塩素2つの割合で集まった物質です。水溶液を電気分解すると、銅と塩素に分かれます。" },
    { n: "塩化マグネシウム", f: "MgCl2", m: 0, e: "マグネシウム1つに対して塩素2つの割合で集まった物質です。マグネシウムを塩酸に入れるとできます。" },
    { n: "炭酸水素ナトリウム", f: "NaHCO3", m: 0, e: "重曹（ベーキングパウダー）のことです。加熱すると、炭酸ナトリウムと水と二酸化炭素に分かれます。" },
    { n: "炭酸ナトリウム", f: "Na2CO3", m: 0, e: "炭酸水素ナトリウムを加熱したあとに残る白い物質です。水によくとけ、強いアルカリ性を示します。" },
    { n: "水酸化ナトリウム", f: "NaOH", m: 0, e: "水を電気分解するとき、電流を流れやすくするために水にとかす物質です。" }
  ].map(q => ({ ...q, s: q.f, f: parseF(q.f) }));
  // 化学反応式：L 左（反応する物質）・R 右（できる物質）・k 正しい係数・e 説明
  const GR = [
    { n: "水素が燃える", L: ["H2", "O2"], R: ["H2O"], k: [2, 1, 2], e: "水素分子2個と酸素分子1個から、水分子が2個できます。両側とも水素原子が4個、酸素原子が2個になります。" },
    { n: "水の電気分解", L: ["H2O"], R: ["H2", "O2"], k: [2, 2, 1], e: "水分子2個が、水素分子2個と酸素分子1個に分かれます。できる水素の体積は酸素の2倍です。" },
    { n: "銅を加熱する", L: ["Cu", "O2"], R: ["CuO"], k: [2, 1, 2], e: "銅原子2個と酸素分子1個が結びついて、酸化銅が2つできます。" },
    { n: "マグネシウムが燃える", L: ["Mg", "O2"], R: ["MgO"], k: [2, 1, 2], e: "マグネシウム原子2個と酸素分子1個が結びついて、酸化マグネシウムが2つできます。" },
    { n: "酸化銀を加熱する", L: ["Ag2O"], R: ["Ag", "O2"], k: [2, 4, 1], e: "酸化銀2つから、銀原子4個と酸素分子1個ができます。酸素を2個にそろえるのがポイントです。" },
    { n: "鉄と硫黄を加熱する", L: ["Fe", "S"], R: ["FeS"], k: [1, 1, 1], e: "鉄原子1個と硫黄原子1個が結びついて、硫化鉄ができます。係数はすべて1です。" },
    { n: "銅と硫黄を加熱する", L: ["Cu", "S"], R: ["CuS"], k: [1, 1, 1], e: "銅原子1個と硫黄原子1個が結びついて、硫化銅ができます。係数はすべて1です。" },
    { n: "炭素が燃える", L: ["C", "O2"], R: ["CO2"], k: [1, 1, 1], e: "炭素原子1個と酸素分子1個が結びついて、二酸化炭素ができます。係数はすべて1です。" },
    { n: "酸化銅を炭素で還元する", L: ["CuO", "C"], R: ["Cu", "CO2"], k: [2, 1, 2, 1], e: "炭素が酸化銅から酸素をうばいます。酸化銅2つと炭素1個から、銅2個と二酸化炭素1個ができます。" },
    { n: "酸化銅を水素で還元する", L: ["CuO", "H2"], R: ["Cu", "H2O"], k: [1, 1, 1, 1], e: "水素が酸化銅から酸素をうばい、銅と水ができます。係数はすべて1です。" },
    { n: "塩化銅水溶液の電気分解", L: ["CuCl2"], R: ["Cu", "Cl2"], k: [1, 1, 1], e: "塩化銅が、陰極につく銅と、陽極から出る塩素に分かれます。係数はすべて1です。" },
    { n: "塩酸の電気分解", L: ["HCl"], R: ["H2", "Cl2"], k: [2, 1, 1], e: "塩化水素2つから、水素分子1個と塩素分子1個ができます。" },
    { n: "炭酸水素ナトリウムを加熱する", L: ["NaHCO3"], R: ["Na2CO3", "H2O", "CO2"], k: [2, 1, 1, 1], e: "炭酸水素ナトリウム2つから、炭酸ナトリウムと水と二酸化炭素が1つずつできます。" },
    { n: "メタンが燃える", L: ["CH4", "O2"], R: ["CO2", "H2O"], k: [1, 2, 1, 2], e: "メタン1個と酸素分子2個から、二酸化炭素1個と水分子2個ができます。" },
    { n: "ナトリウムと塩素が結びつく", L: ["Na", "Cl2"], R: ["NaCl"], k: [2, 1, 2], e: "ナトリウム原子2個と塩素分子1個から、塩化ナトリウムが2つできます。" },
    { n: "マグネシウムを塩酸に入れる", L: ["Mg", "HCl"], R: ["MgCl2", "H2"], k: [1, 2, 1, 1], e: "マグネシウムが塩酸と反応して、塩化マグネシウムと水素ができます。塩化水素は2つ必要です。" },
    { n: "マグネシウムが二酸化炭素の中で燃える", L: ["Mg", "CO2"], R: ["MgO", "C"], k: [2, 1, 2, 1], e: "マグネシウムが二酸化炭素から酸素をうばい、酸化マグネシウムと炭素ができます。" },
    { n: "窒素と水素からアンモニアができる", L: ["N2", "H2"], R: ["NH3"], k: [1, 3, 2], e: "窒素分子1個と水素分子3個から、アンモニア分子が2個できます。" },
    { n: "水素と塩素が結びつく", L: ["H2", "Cl2"], R: ["HCl"], k: [1, 1, 2], e: "水素分子1個と塩素分子1個から、塩化水素が2つできます。" }
  ];
  const GS_MODES = [["f", "化学式", "物質の名前を見て、原子を集めて化学式を作る", 10], ["r", "化学反応式", "係数を決めて、両側の原子の数をそろえる", 8]];
  let M = null;
  const fml = f => f.map(([a, n]) => `${a}${n > 1 ? `<sub>${n}</sub>` : ""}`).join("");
  const fmlS = s => fml(parseF(s));
  const ball = (a, big) => `<i class="gs-b${big ? " big" : ""}${a.length > 1 ? " two" : ""}" style="--bc:${AT[a][1]};--bt:${AT[a][2]}">${a}</i>`;
  const gsN = () => GS_MODES.find(m => m[0] === M.mode)[3];
  function gensoIntro() {
    const g = G();
    return `<div class="gm gs-intro">${top("ELEMENT PUZZLE", "元素パズル")}
      <div class="gs-hero">${ball("H", 1)}${ball("O", 1)}${ball("H", 1)}<div class="gs-hero-s">H<sub>2</sub>O</div></div>
      <div class="card gm-rules"><div class="gm-rules-h">遊び方</div>
        <div>「化学式」では、「水」のような物質の名前が出ます。原子のカードをタップして、その物質をつくる原子を正しい数だけ入れてください。入れた原子をタップすると取り出せます。入れた原子から化学式が自動で組み立てられます。</div>
        <div>「化学反応式」では、反応式の係数（物質の前の数）をタップして変えます。左と右で、どの原子も同じ数になれば完成です。係数はいちばん小さい整数にしてください。</div>
        <div>答えると、正しい答えと説明が出ます。読んだら「次へ」で進みます。何問正解できたかが点数になります。時間は気にせず、じっくり考えてください。中2の理科に出る化学式${GS.length}問と化学反応式${GR.length}問から出ます。</div></div>
      <div class="pg-modes">${GS_MODES.map(([k, nm, ds, n]) => `<button class="pg-mode wide" data-gs="${k}"><b>${nm}</b><span>${ds}（${n}問）</span><small>${g.genso.top[k] != null ? `最高 ${g.genso.top[k]} / ${n}` : ""}</small></button>`).join("")}</div>
    </div>`;
  }
  function gensoPlayHTML(mode) {
    return `<div class="gm gs ${mode}">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="やめる">${X}</button><div class="kt-prog" id="mProg"></div><div class="gm-qn num" id="mN"></div></div>
      <div class="gs-q" id="mQ"></div>
      ${mode === "f" ? '<div class="gs-flask" id="mFlask"><div class="gs-in" id="mIn"></div><div class="gs-f" id="mF"></div></div>' : '<div class="gs-flask gs-eqw" id="mFlask"><div class="gs-eq" id="mEq"></div><div class="gs-tal" id="mTal"></div></div>'}
      <div class="gs-ex" id="mEx"></div>
      ${mode === "f" ? '<div class="gs-cards" id="mCards"></div>' : ""}
      <div class="kt-btns"><button class="vb-hb" id="mClr">${mode === "f" ? "全部出す" : "係数を1にもどす"}</button><button class="btn kt-ok" id="mOk">できた</button></div>
      <div class="kt-pen"></div>
    </div>`;
  }
  const ORDER = ["Na", "Mg", "Fe", "Cu", "Ag", "C", "N", "H", "S", "O", "Cl"];
  function gsBuilt() {
    // 入れた原子 → 化学式（問題と同じ元素なら問題の順、ちがう元素はうしろ）
    const cnt = {}; M.in.forEach(a => cnt[a] = (cnt[a] || 0) + 1);
    const ord = M.cur.f.map(x => x[0]).concat(ORDER.filter(a => !M.cur.f.some(x => x[0] === a)));
    return ord.filter(a => cnt[a]).map(a => [a, cnt[a]]);
  }
  // 反応式：左右の原子の数
  function grCount(q, k) {
    const sides = [{}, {}], all = q.L.concat(q.R);
    all.forEach((s, i) => parseF(s).forEach(([a, n]) => { const t = sides[i < q.L.length ? 0 : 1]; t[a] = (t[a] || 0) + n * k[i]; }));
    const els = []; all.forEach(s => parseF(s).forEach(([a]) => { if (!els.includes(a)) els.push(a); }));
    return els.map(a => [a, sides[0][a] || 0, sides[1][a] || 0]);
  }
  function gsPaint() {
    if (M.mode === "r") {
      const q = M.cur, term = (s, i) => `<button class="gs-k${M.k[i] > 1 ? " on" : ""}" data-i="${i}">${M.k[i] > 1 ? M.k[i] : ""}</button><b>${fmlS(s)}</b>`;
      $("#mEq", M.root).innerHTML = q.L.map((s, i) => term(s, i)).join('<i>+</i>') + '<i class="ar">→</i>' + q.R.map((s, i) => term(s, i + q.L.length)).join('<i>+</i>');
      $$(".gs-k", M.root).forEach(b => b.onclick = () => { if (M.lock) return; const i = +b.dataset.i; M.k[i] = M.k[i] >= 6 ? 1 : M.k[i] + 1; SFX.play("key"); gsPaint(); });
      $("#mTal", M.root).innerHTML = grCount(q, M.k).map(([a, l, r]) => `<div class="${l === r ? "eq" : ""}">${ball(a)}<span class="num">${l}</span><em>${l === r ? "=" : "≠"}</em><span class="num">${r}</span></div>`).join("");
      return;
    }
    $("#mIn", M.root).innerHTML = M.in.map((a, k) => `<button class="gs-pick" data-k="${k}">${ball(a)}</button>`).join("") || '<span class="gs-empty">原子を入れる</span>';
    $$(".gs-pick", M.root).forEach(b => b.onclick = () => { if (M.lock) return; M.in.splice(+b.dataset.k, 1); SFX.play("key"); gsPaint(); });
    const f = gsBuilt(); $("#mF", M.root).innerHTML = f.length ? fml(f) : "";
  }
  function gsNext() {
    if (M.i >= gsN()) return gsGoal();
    const q = M.list[M.i]; M.cur = q; M.in = []; M.lock = false;
    $("#mProg", M.root).innerHTML = prog(gsN(), M.i, M.res); $("#mN", M.root).textContent = `${M.i + 1} / ${gsN()}`;
    $("#mOk", M.root).textContent = "できた"; $("#mClr", M.root).disabled = false;
    const qe = $("#mQ", M.root);
    qe.innerHTML = M.mode === "f" ? `<b>${esc(q.n)}</b><span>${q.m ? "分子をつくる物質" : "分子をつくらない物質"}</span>` : `<b class="r">${esc(q.n)}</b><span>係数をタップして、両側の原子の数をそろえる</span>`;
    qe.classList.remove("in"); void qe.offsetWidth; qe.classList.add("in");
    if (M.mode === "f") {
      const need = q.f.map(x => x[0]), extra = shuffle(Object.keys(AT).filter(a => !need.includes(a))).slice(0, Math.max(0, 6 - need.length));
      $("#mCards", M.root).innerHTML = shuffle(need.concat(extra)).map(a => `<button class="gs-card" data-a="${a}">${ball(a, 1)}<span>${AT[a][0]}</span></button>`).join("");
      $$(".gs-card", M.root).forEach(b => b.onclick = () => { if (M.lock) return; if (M.in.length >= 10) { SFX.play("ng"); return; } M.in.push(b.dataset.a); SFX.play("pick"); gsPaint(); });
    } else M.k = q.L.concat(q.R).map(() => 1);
    $("#mEx", M.root).innerHTML = ""; $("#mFlask", M.root).classList.remove("ok", "ng");
    gsPaint();
  }
  function gsOk() {
    if (!M || M.over) return;
    if (M.lock) { if (M.done) { M.done = false; M.i++; gsNext(); } return; }
    const q = M.cur; let good, ans;
    if (M.mode === "f") {
      if (!M.in.length) return;
      const f = gsBuilt(); good = f.length === q.f.length && q.f.every(([a, n]) => f.some(([b, m]) => a === b && n === m)); ans = fml(q.f);
    } else {
      // つり合っていて、いちばん小さい整数なら正解
      const bal = grCount(q, M.k).every(([, l, r]) => l === r), g0 = M.k.reduce((a, b) => gcd(a, b));
      good = bal && g0 === 1;
      const t = (s, i) => `${q.k[i] > 1 ? q.k[i] : ""}${fmlS(s)}`;
      ans = q.L.map(t).join(" + ") + " → " + q.R.map((s, i) => t(s, i + q.L.length)).join(" + ");
      if (bal && g0 > 1) ans = `<small>つり合っていますが、係数は全部${g0}でわれます</small><br>` + ans;
    }
    M.lock = true; M.res[M.i] = good;
    $("#mFlask", M.root).classList.add(good ? "ok" : "ng");
    $("#mEx", M.root).innerHTML = `<div class="gs-ans">${ans}</div><p>${esc(q.e)}</p>`;
    if (good) { M.combo++; SFX.play("ok"); setTimeout(() => SFX.play("combo", M.combo), 120); }
    else { M.combo = 0; SFX.play("ng"); M.wrong.push(q); }
    // 説明を読めるように、自動では進まない（「次へ」で進む）
    setTimeout(() => { if (!alive(M.root) || M.over) return; M.done = true; $("#mOk", M.root).textContent = M.i + 1 >= gsN() ? "結果を見る" : "次へ"; $("#mClr", M.root).disabled = true; }, 350);
  }
  function gsGoal() {
    M.over = true; cancelAnimationFrame(M.raf);
    const N = gsN(), g = G(), okN = M.res.filter(Boolean).length, b = g.genso.top[M.mode], newBest = b == null || okN > b;
    g.genso.plays++; if (newBest) g.genso.top[M.mode] = okN;
    M.wrong.forEach(q => g.genso.miss[M.mode + ":" + q.n] = (g.genso.miss[M.mode + ":" + q.n] || 0) + 1);
    Store.save(); Store.log("game", { g: "genso", mode: M.mode, ok: okN, n: N });
    const wl = q => M.mode === "f" ? fml(q.f) : q.L.map((s, i) => `${q.k[i] > 1 ? q.k[i] : ""}${fmlS(s)}`).join("+") + "→" + q.R.map((s, i) => `${q.k[i + q.L.length] > 1 ? q.k[i + q.L.length] : ""}${fmlS(s)}`).join("+");
    result(M.root, {
      kick: "RESULT", score: scH(okN, N), newBest: newBest && okN > 0, sub: `最高 ${b} / ${N}`, rows: [[okN, "問 正解"], [N - okN, "問 まちがい"]],
      list: M.wrong.length ? `<div class="gm-res-list kt-wl"><div class="k">まちがえた問題</div>${M.wrong.map(q => `<div><span>${esc(q.n)}</span><b class="gs-rf">${wl(q)}</b></div>`).join("")}</div>` : "",
      back: () => BR.go("genso"), again: () => gsStart(M.root.parentElement, M.mode)
    });
  }
  function gsStart(screen, mode) {
    const src = mode === "f" ? GS : GR, N = GS_MODES.find(m => m[0] === mode)[3];
    const miss = G().genso.miss, pool = shuffle(src.slice()), weak = pool.filter(q => miss[mode + ":" + q.n]).slice(0, 3);
    M = { mode, list: shuffle(weak.concat(pool.filter(q => !weak.includes(q)).slice(0, N - weak.length))), i: 0, res: [], wrong: [], combo: 0, over: false, lock: false };
    screen.innerHTML = gensoPlayHTML(mode); window.scrollTo(0, 0); // v1.48.4 上にずれたまま始まらないように M.root = screen.firstElementChild;
    $("#gx", M.root).onclick = () => { M.over = true; BR.go("genso"); };
    $("#mOk", M.root).onclick = gsOk;
    $("#mClr", M.root).onclick = () => { if (M.lock) return; if (mode === "f") M.in = []; else M.k = M.k.map(() => 1); SFX.play("key"); gsPaint(); };
    BR.bindPress && BR.bindPress(M.root);
    gsNext();
  }

  /* =====================================================================
     地図ピン打ち
     ===================================================================== */
  // 地図：Natural Earth（パブリックドメイン）から tools/build_mapgame.py で作った data/mapgame.json
  let MAP = null, mapLoading = null;
  const loadMap = () => MAP ? Promise.resolve(MAP) : (mapLoading = mapLoading || fetch("data/mapgame.json").then(r => r.json()).then(j => {
    const rings = d => d.split("Z").filter(Boolean).map(s => s.slice(1).split("L").map(p => p.split(" ").map(Number)));
    j.jp.p.forEach(p => p.R = rings(p.d)); j.w.q.forEach(p => p.R = rings(p.d));
    return (MAP = j);
  }).catch(e => { mapLoading = null; throw e; }));
  const CZ_MODES = [["jp", "都道府県", "都道府県の名前を見て、場所をタップ（47）"], ["jpc", "県庁所在地から", "県庁所在地の名前から、その都道府県をさがす（47）"], ["w", "世界の国", "国の名前を見て、世界地図で場所をタップ"], ["wc", "首都から", "首都の名前から、その国をさがす"]];
  const capOf = q => (/^首都(.+?)。/.exec(q.f) || [])[1] || "";
  const factOf = q => { const c = capOf(q), r = q.f.replace(/^首都.+?。/, ""); return `首都は${c}です。${r}`; };
  const CZ_N = 10;
  let Z = null;
  const inside = (pt, R) => R.some(r => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; });
  const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return [a[0] + t * dx, a[1] + t * dy]; };
  const hav = (a, b) => { const r = Math.PI / 180, dLa = (b[1] - a[1]) * r, dLo = (b[0] - a[0]) * r, h = Math.sin(dLa / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLo / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
  const wLL = p => [((p[0] + MAP.w.lon0 + 540) % 360) - 180, -p[1]];
  // いちばん近い場所と、そこまでの km
  function czNear(pt, q) {
    if (inside(pt, q.R)) return { km: 0, at: pt };
    let best = { km: 1e9, at: null };
    q.R.forEach(r => { for (let i = 0; i < r.length; i++) { const c = segD(pt, r[i], r[(i + 1) % r.length]); const km = Z.mode === "jp" ? Math.hypot(c[0] - pt[0], c[1] - pt[1]) : hav(wLL(pt), wLL(c)); if (km < best.km) best = { km, at: c }; } });
    return best;
  }
  const czScore = km => km <= 0 ? 100 : Math.round(100 * Math.max(0, 1 - km / (Z.mode === "jp" ? 400 : 4000)) ** 2);
  function chizuIntro() {
    const g = G();
    return `<div class="gm cz-intro">${top("MAP PIN", "地図ピン打ち")}
      <div class="cz-hero"><svg viewBox="0 0 120 120" class="cz-hero-pin"><circle cx="60" cy="60" r="46"/><circle cx="60" cy="60" r="28"/><circle cx="60" cy="60" r="8"/></svg></div>
      <div class="card gm-rules"><div class="gm-rules-h">遊び方</div>
        <div>「奈良県」のように場所の名前が出ます。地図のだいたいの場所をタップすると、そのあたりが大きくなります。もう一度タップしたところにピンが立ちます。</div>
        <div>ピンが正しい場所の中なら<b>100点</b>。外れても、近いほど点が高くなります。答えの場所と、県庁所在地や首都も出ます。</div>
        <div>「県庁所在地から」「首都から」では、出てくる都市の名前から、その都道府県や国をさがします。</div>
        <div>${CZ_N}問で1000点満点です。まずは都道府県から、慣れたら世界の国にも挑戦してください。</div></div>
      <div class="pg-modes">${CZ_MODES.map(([k, nm, ds]) => `<button class="pg-mode wide" data-cz="${k}"><b>${nm}</b><span>${k === "w" ? `国の名前を見て、世界地図で場所をタップ（${MAP ? MAP.w.q.length : "約80"}）` : k === "wc" ? "首都の名前から、その国をさがす" : ds}</span><small>${g.chizu.best[k] != null ? "最高 " + g.chizu.best[k] + "点" : ""}</small></button>`).join("")}</div>
      <p class="cz-src">地図：Natural Earth</p>
    </div>`;
  }
  function chizuPlayHTML() {
    return `<div class="gm cz">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="やめる">${X}</button><div class="kt-prog" id="zProg"></div><div class="cz-pt"><b class="num" id="zPt">0</b><span>点</span></div></div>
      <div class="cz-q" id="zQ"></div>
      <div class="cz-mapw" id="zW"><svg class="cz-map" id="zMap"></svg>
        <div class="cz-zb"><button id="zIn" aria-label="拡大">＋</button><button id="zOutB" aria-label="縮小">－</button></div>
        <button class="cz-out" id="zOut">全体を見る</button></div>
      <div class="cz-ans" id="zAns"></div>
    </div>`;
  }
  function czDraw() {
    const m = Z.mode === "jp" ? MAP.jp : MAP.w, svg = $("#zMap", Z.root), R = svg.getBoundingClientRect(), A = R.width / R.height || 1, B = m.vb;
    // 枠の形に合わせて「全体」の範囲を広げる（上下や左右は海）
    Z.vb0 = B[2] / B[3] > A ? [B[0], B[1] - (B[2] / A - B[3]) / 2, B[2], B[2] / A] : [B[0] - (B[3] * A - B[2]) / 2, B[1], B[3] * A, B[3]];
    // 世界地図は最初から縦いっぱいに（アジアが真ん中）。日本は全体
    Z.home = Z.mode === "jp" ? Z.vb0.slice() : czClamp([-40 - B[3] * A / 2, B[1], B[3] * A, B[3]]);
    svg.setAttribute("viewBox", Z.home.join(" "));
    svg.innerHTML = (Z.mode === "jp" ? `<rect class="cz-inset" x="${m.inset[0]}" y="${m.inset[1]}" width="${m.inset[2]}" height="${m.inset[3]}"/>` : `<path class="cz-land" d="${m.land}"/>`)
      + (Z.mode === "jp" ? m.p : m.q).map((p, k) => `<path class="cz-p" data-k="${k}" d="${p.d}"/>`).join("") + '<g id="zPinG"></g><g id="zFx"></g>';
    czGestures(svg);
  }
  // いま見えている範囲（地図の外に出すぎない・拡大は最大12倍）
  function czClamp(vb) {
    const v0 = Z.vb0, asp = v0[2] / v0[3];
    let w = Math.max(v0[2] / 12, Math.min(v0[2], vb[2])), h = w / asp;
    const x = Math.max(v0[0], Math.min(v0[0] + v0[2] - w, vb[0])), y = Math.max(v0[1], Math.min(v0[1] + v0[3] - h, vb[1]));
    return [x, y, w, h];
  }
  function czSet(vb) {
    Z.vb = czClamp(vb); cancelAnimationFrame(Z.vraf);
    $("#zMap", Z.root).setAttribute("viewBox", Z.vb.join(" "));
    $("#zW", Z.root).classList.toggle("zoomed", Z.vb[2] < Z.vb0[2] * .98);
    czPinPaint();
  }
  function czView(vb, ms) {
    const svg = $("#zMap", Z.root), from = Z.vb || Z.vb0, t0 = performance.now(), to = czClamp(vb);
    Z.vb = to; cancelAnimationFrame(Z.vraf);
    const f = t => { const k = Math.min(1, (t - t0) / (ms || 1)), e = 1 - (1 - k) ** 3; svg.setAttribute("viewBox", from.map((v, i) => v + (to[i] - v) * e).join(" ")); if (k < 1) Z.vraf = requestAnimationFrame(f); else czPinPaint(); };
    Z.vraf = requestAnimationFrame(f);
    $("#zW", Z.root).classList.toggle("zoomed", to[2] < Z.vb0[2] * .98);
  }
  function czZoom(k, cx, cy) { const v = Z.vb || Z.vb0; if (cx == null) { cx = v[0] + v[2] / 2; cy = v[1] + v[3] / 2; } const w = v[2] / k, h = v[3] / k; czView([cx - (cx - v[0]) / k, cy - (cy - v[1]) / k, w, h], 220); }
  function svgPt(e) { const svg = $("#zMap", Z.root), p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; }
  // ピン（置き直せる）。大きさは画面の上でいつも同じに見えるように
  function czPinPaint() {
    const g = $("#zPinG", Z.root); if (!g) return;
    if (!Z.pin || Z.lock) { g.innerHTML = ""; return; }
    const r = (Z.vb || Z.vb0)[2] / 60, [x, y] = Z.pin;
    g.innerHTML = `<circle class="cz-ring2" cx="${x}" cy="${y}" r="${r * 2.2}"/><circle class="cz-pin" cx="${x}" cy="${y}" r="${r * .7}"/>`;
  }
  function czPlace(pt) {
    if (Z.lock) return;
    Z.pin = pt; SFX.play("key"); czPinPaint();
    const b = $("#zGo", Z.root); if (b) b.disabled = false;
    const t = $("#zTip", Z.root); if (t) t.textContent = "よければ「決定」。ちがえばタップで置き直せます";
  }
  // 1本指：ずらして移動／タップでピン　2本指：拡大・縮小
  function czGestures(svg) {
    const P = new Map(); let start = null, moved = false, pinch = null;
    const pos = e => [e.clientX, e.clientY];
    svg.onpointerdown = e => { svg.setPointerCapture && svg.setPointerCapture(e.pointerId); P.set(e.pointerId, pos(e)); if (P.size === 1) { start = { p: pos(e), vb: (Z.vb || Z.vb0).slice() }; moved = false; } else if (P.size === 2) { const [a, b] = [...P.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), vb: (Z.vb || Z.vb0).slice(), c: svgPt({ clientX: (a[0] + b[0]) / 2, clientY: (a[1] + b[1]) / 2 }) }; moved = true; } };
    svg.onpointermove = e => {
      if (!P.has(e.pointerId)) return; P.set(e.pointerId, pos(e));
      const sc = (Z.vb || Z.vb0)[2] / svg.getBoundingClientRect().width;
      if (P.size >= 2 && pinch) {
        const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), k = d / pinch.d, v = pinch.vb, w = v[2] / k, h = v[3] / k, c = pinch.c;
        czSet([c[0] - (c[0] - v[0]) / k, c[1] - (c[1] - v[1]) / k, w, h]);
      } else if (P.size === 1 && start) {
        const dx = e.clientX - start.p[0], dy = e.clientY - start.p[1];
        if (!moved && Math.hypot(dx, dy) > 8) moved = true;
        if (moved) { const s0 = start.vb[2] / svg.getBoundingClientRect().width; czSet([start.vb[0] - dx * s0, start.vb[1] - dy * s0, start.vb[2], start.vb[3]]); }
      }
      void sc;
    };
    const up = e => {
      const was = P.has(e.pointerId); P.delete(e.pointerId);
      if (P.size < 2) pinch = null;
      if (was && P.size === 0) { if (!moved && start && e.type === "pointerup") czPlace(svgPt(e)); start = null; }
      if (P.size === 1) { const [p] = [...P.values()]; start = { p, vb: (Z.vb || Z.vb0).slice() }; }
    };
    svg.onpointerup = up; svg.onpointercancel = up;
    svg.onwheel = e => { e.preventDefault(); const c = svgPt(e); czZoom(e.deltaY < 0 ? 1.25 : 0.8, c[0], c[1]); };
  }
  function czNext() {
    if (Z.i >= CZ_N) return czGoal();
    const q = Z.list[Z.i]; Z.cur = q; Z.lock = false; Z.pin = null;
    $("#zProg", Z.root).innerHTML = prog(CZ_N, Z.i, Z.res);
    const qe = $("#zQ", Z.root); qe.innerHTML = Z.cap ? `<span>${Z.mode === "jp" ? "県庁所在地がここの都道府県は？" : `首都がここの国は？（${esc(q.r)}）`}</span><b>${esc(Z.mode === "jp" ? q.c : capOf(q))}</b>` : `<span>${Z.mode === "jp" ? "この都道府県はどこ？" : `${esc(q.r)}の国`}</span><b>${esc(q.n)}</b>`; qe.classList.remove("in"); void qe.offsetWidth; qe.classList.add("in");
    $("#zAns", Z.root).innerHTML = '<p class="cz-tip" id="zTip">2本指で広げると拡大、指でずらすと移動。タップでピンを置きます</p><button class="btn cz-next" id="zGo" disabled><span class="sheen"></span>決定</button>';
    $("#zGo", Z.root).onclick = () => { if (Z.pin && !Z.lock) czJudge(Z.pin); };
    BR.bindPress && BR.bindPress($("#zAns", Z.root));
    $$(".cz-p", Z.root).forEach(p => p.classList.remove("hit", "near"));
    $("#zFx", Z.root).innerHTML = "";
    Z.vb = null; czView(Z.home, 1); czPinPaint();
  }
  function czJudge(pt) {
    Z.lock = true; czPinPaint();
    const q = Z.cur, k = (Z.mode === "jp" ? MAP.jp.p : MAP.w.q).indexOf(q), nr = czNear(pt, q), sc = czScore(nr.km);
    Z.pt += sc; Z.res[Z.i] = sc >= 80; if (sc < 80) Z.wrong.push(q);
    const el = $(`.cz-p[data-k="${k}"]`, Z.root); el.classList.add(sc === 100 ? "hit" : "near"); el.parentNode.insertBefore(el, $("#zFx", Z.root));
    const r = (Z.vb || Z.vb0)[2] / 45;
    $("#zFx", Z.root).innerHTML = (nr.km > 0 ? `<line class="cz-line" x1="${pt[0]}" y1="${pt[1]}" x2="${nr.at[0]}" y2="${nr.at[1]}"/>` : "")
      + (sc < 100 ? `<circle class="cz-goal" cx="${q.l[0]}" cy="${q.l[1]}" r="${r * 1.3}"/>` : "")
      + `<circle class="cz-ring" cx="${pt[0]}" cy="${pt[1]}" r="${r * 1.6}"/><circle class="cz-pin" cx="${pt[0]}" cy="${pt[1]}" r="${r * .45}"/>`;
    // 答えが見えるように、ピンと答えが両方入る大きさへ
    const bb = el.getBBox(), x0 = Math.min(bb.x, pt[0]), y0 = Math.min(bb.y, pt[1]), x1 = Math.max(bb.x + bb.width, pt[0]), y1 = Math.max(bb.y + bb.height, pt[1]);
    const asp = Z.vb0[2] / Z.vb0[3]; let w = Math.max(x1 - x0, Z.vb0[2] / 6) * 1.5, h = Math.max(y1 - y0, Z.vb0[3] / 6) * 1.5;
    if (w / h > asp) h = w / asp; else w = h * asp; w = Math.min(w, Z.vb0[2]); h = Math.min(h, Z.vb0[3]);
    czView([Math.max(Z.vb0[0], Math.min(Z.vb0[0] + Z.vb0[2] - w, (x0 + x1) / 2 - w / 2)), Math.max(Z.vb0[1], Math.min(Z.vb0[1] + Z.vb0[3] - h, (y0 + y1) / 2 - h / 2)), w, h], 500);
    const kmS = nr.km <= 0 ? "ぴったり" : `${nr.km < 10 ? nr.km.toFixed(1) : Math.round(nr.km)} km はなれていた`;
    const info = Z.mode === "jp" ? `${esc(q.r)}地方。県庁所在地は${esc(q.c)}です。` : esc(factOf(q));
    $("#zAns", Z.root).innerHTML = `<div class="cz-res ${sc === 100 ? "hit" : sc >= 80 ? "good" : "miss"}"><div class="cz-sc"><b class="num">+${sc}</b><span>${kmS}</span></div><div class="cz-inf"><b>${esc(q.n)}</b><span>${info}</span></div></div><button class="btn cz-next" id="zNext"><span class="sheen"></span>${Z.i + 1 >= CZ_N ? "結果を見る" : "つぎへ"}</button>`;
    $("#zNext", Z.root).onclick = () => { SFX.play("tap"); Z.i++; czNext(); };
    BR.bindPress && BR.bindPress($("#zAns", Z.root));
    $("#zPt", Z.root).textContent = Z.pt;
    SFX.play(sc === 100 ? "ok" : sc >= 60 ? "coin" : "ng");
    if (sc === 100) setTimeout(() => SFX.play("combo", 3), 140);
  }
  function czGoal() {
    Z.over = true;
    const g = G(), b = g.chizu.best[Z.key], newBest = b == null || Z.pt > b;
    g.chizu.plays++; if (newBest) g.chizu.best[Z.key] = Z.pt;
    Z.wrong.forEach(q => { const key = Z.mode + ":" + q.n; g.chizu.miss[key] = (g.chizu.miss[key] || 0) + 1; });
    Store.save(); Store.log("game", { g: "chizu", mode: Z.key, pt: Z.pt, n: CZ_N });
    result(Z.root, {
      score: `${Z.pt}<small>/1000</small>`, newBest, sub: b != null ? `最高 ${b}点` : "", rows: [[Z.res.filter(Boolean).length, `/ ${CZ_N} 80点以上`]],
      list: Z.wrong.length ? `<div class="gm-res-list"><div class="k">もう一度見ておきたい場所</div>${Z.wrong.map(q => `<div><span>${esc(q.n)}</span><small>${Z.mode === "jp" ? esc(q.c) : "首都 " + esc(capOf(q))}</small></div>`).join("")}</div>` : "",
      back: () => BR.go("chizu"), again: () => czStart(Z.root.parentElement, Z.key)
    });
  }
  function czStart(screen, key) {
    const mode = key.startsWith("jp") ? "jp" : "w", cap = key.endsWith("c");
    loadMap().then(() => {
      if (!alive(screen)) return;
      const all = mode === "jp" ? MAP.jp.p : MAP.w.q, miss = G().chizu.miss, pool = shuffle(all.slice());
      const weak = pool.filter(q => miss[mode + ":" + q.n]).slice(0, 3);
      Z = { mode, cap, key, list: shuffle(weak.concat(pool.filter(q => !weak.includes(q)).slice(0, CZ_N - weak.length))), i: 0, pt: 0, res: [], wrong: [], over: false, lock: true };
      screen.innerHTML = chizuPlayHTML(); window.scrollTo(0, 0); // v1.48.4 上にずれたまま始まらないように Z.root = screen.firstElementChild; Z.root.classList.add(mode);
      $("#gx", Z.root).onclick = () => { Z.over = true; BR.go("chizu"); };
      $("#zOut", Z.root).onclick = e => { e.stopPropagation(); SFX.play("key"); czView(Z.vb0, 300); };
      $("#zIn", Z.root).onclick = e => { e.stopPropagation(); SFX.play("key"); czZoom(1.8); };
      $("#zOutB", Z.root).onclick = e => { e.stopPropagation(); SFX.play("key"); czZoom(1 / 1.8); };
      czDraw(); czNext();
    }).catch(() => BR.toast && BR.toast("地図を読みこめませんでした。電波のあるところでもう一度"));
  }

  /* ---------- ハブ（games.js の一覧に足す） ---------- */
  const I_BZ = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>';
  const I_24 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h5M7.5 4.5v5M14 7h5M5 17h5M14 15l5 4M19 15l-5 4"/></svg>';
  const I_GS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="16" r="3"/><circle cx="17" cy="16" r="3"/><circle cx="12" cy="7" r="3.5"/><path d="M9 14l1.5-4.5M15 14l-1.5-4.5"/></svg>';
  const I_CZ = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/></svg>';
  function hub() {
    const g = G(), cb = g.chizu.best;
    const best = v => `<div class="gm-best"><span>最高</span><b class="num">${v}</b></div>`;
    return `<button class="gm-item" id="gBridge"><div class="gm-ico bz">${I_BZ}</div><div class="grow"><div class="nm">熟語ブリッジ</div><div class="ds">まわりの4つの字と熟語になる、まん中の1字を手書きで答えるゲーム。小学校〜中学の漢字で${BZ.length}問</div></div>${best(g.bridge.top != null ? scH(g.bridge.top, BZ_N) : "-")}</button>
      <button class="gm-item" id="gP24"><div class="gm-ico p4">${I_24}</div><div class="grow"><div class="nm">ぴったり24</div><div class="ds">4つの数と ＋－×÷ を使って24を作る計算パズル。ヒントボタンつき</div></div>${best(g.p24.top.easy != null ? scH(g.p24.top.easy, P4_N) : "-")}</button>
      <button class="gm-item" id="gGenso"><div class="gm-ico gs">${I_GS}</div><div class="grow"><div class="nm">元素パズル</div><div class="ds">原子のカードを組み合わせて化学式を作ったり、化学反応式の係数をそろえたりするゲーム。中2の理科</div></div>${best(g.genso.top.f != null ? scH(g.genso.top.f, GS_MODES[0][3]) : "-")}</button>
      <button class="gm-item" id="gChizu"><div class="gm-ico cz">${I_CZ}</div><div class="grow"><div class="nm">地図ピン打ち</div><div class="ds">都道府県や世界の国の場所を地図でタップするゲーム。近いほど高得点で、県庁所在地や首都も覚えられる</div></div>${best(cb.jp != null ? cb.jp : "-")}</button>`;
  }
  function bindHub(r) {
    [["#gBridge", "bridge"], ["#gP24", "p24"], ["#gGenso", "genso"], ["#gChizu", "chizu"]].forEach(([s, rt]) => { const b = $(s, r); if (b) b.onclick = () => { SFX.play("pick"); BR.go(rt); }; });
  }

  function register() {
    if (!window.BR || !BR.SCREENS) return;
    const back = r => { $("#gx", r).onclick = () => BR.go("games", null, { back: true }); };
    BR.SCREENS.bridge = {
      html: () => bridgeIntro(),
      bind(r) {
        back(r); const s = $("#bStart", r); if (s) s.onclick = () => { SFX.play("pick"); bzStart(r); };
        if (!s && window.Kaki) Kaki.load().then(() => { if (alive(r) && document.body.dataset.route === "bridge") BR.go("bridge"); }).catch(() => {});
      }
    };
    BR.SCREENS.p24 = { html: () => p24Intro(), bind(r) { back(r); $$("[data-p4]", r).forEach(b => b.onclick = () => { SFX.play("pick"); p4Start(r, b.dataset.p4); }); } };
    BR.SCREENS.genso = { html: () => gensoIntro(), bind(r) { back(r); $$("[data-gs]", r).forEach(b => b.onclick = () => { SFX.play("pick"); gsStart(r, b.dataset.gs); }); } };
    BR.SCREENS.chizu = { html: () => chizuIntro(), bind(r) { back(r); loadMap().catch(() => {}); $$("[data-cz]", r).forEach(b => b.onclick = () => { SFX.play("pick"); czStart(r, b.dataset.cz); }); } };
  }
  register();
  window.Games2 = {
    hub, bindHub, BZ, GS, GR, AT, grCount, parseF, solve, IMG, loadMap, bzPool,
    get B() { return B; }, get F() { return F; }, get M() { return M; }, get Z() { return Z; },
    bzOk: () => bzOk(), p4Pick: i => p4Pick(i), p4Op: o => { F.op = o; }, p4Hint: () => p4Hint(), gsAdd: a => { M.in.push(a); gsPaint(); }, gsSetK: k => { M.k = k.slice(); gsPaint(); }, gsOk: () => gsOk(),
    czJudge: pt => czJudge(pt), czPlace: pt => czPlace(pt), czZoom: (k, x, y) => czZoom(k, x, y), czNear: (pt, q) => czNear(pt, q), czScore: km => czScore(km), czNext: () => { Z.i++; czNext(); }
  };
})();
