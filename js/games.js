/* BLACK RANK 勉強ゲーム（v1.45.0）
   不規則動詞の活用練習（中では「活用一閃」）：過去形・過去分詞を60秒で
   年表ならべ（中では「時代絵巻」）：出来事カードを古い順に並べて、裏返すと年・だれの・説明 */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = n => Number(n).toLocaleString("ja-JP");
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const G = () => { const s = Store.s; s.games = s.games || {}; s.games.verb = s.games.verb || { best: 0, plays: 0, miss: {} }; s.games.emaki = s.games.emaki || { best: {}, plays: 0, miss: {} }; return s.games; };
  const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width="22" height="22"><path d="M15 5l-7 7 7 7"/></svg>';
  const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" width="22" height="22"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const alive = el => el && document.body.contains(el);

  /* ---------- データ：不規則動詞（中学で出るもの） ---------- */
  // [原形, 過去形, 過去分詞, 意味, 注]
  const VERBS = [
    ["be", "was", "been", "〜である", "主語が you・複数なら過去形は were"],
    ["begin", "began", "begun", "始める"], ["break", "broke", "broken", "壊す"], ["choose", "chose", "chosen", "選ぶ"],
    ["do", "did", "done", "する"], ["draw", "drew", "drawn", "描く"], ["drink", "drank", "drunk", "飲む"],
    ["drive", "drove", "driven", "運転する"], ["eat", "ate", "eaten", "食べる"], ["fall", "fell", "fallen", "落ちる"],
    ["fly", "flew", "flown", "飛ぶ"], ["forget", "forgot", "forgotten", "忘れる"], ["get", "got", "gotten", "手に入れる", "過去分詞は got も使う"],
    ["give", "gave", "given", "あたえる"], ["go", "went", "gone", "行く"], ["grow", "grew", "grown", "育つ"],
    ["know", "knew", "known", "知っている"], ["ride", "rode", "ridden", "乗る"], ["rise", "rose", "risen", "のぼる"],
    ["see", "saw", "seen", "見る"], ["show", "showed", "shown", "見せる"], ["sing", "sang", "sung", "歌う"],
    ["speak", "spoke", "spoken", "話す"], ["steal", "stole", "stolen", "盗む"], ["swim", "swam", "swum", "泳ぐ"],
    ["take", "took", "taken", "取る"], ["throw", "threw", "thrown", "投げる"], ["wake", "woke", "woken", "目が覚める"],
    ["wear", "wore", "worn", "着ている"], ["write", "wrote", "written", "書く"], ["hide", "hid", "hidden", "かくす"],
    ["bite", "bit", "bitten", "かむ"], ["shake", "shook", "shaken", "ふる"], ["forgive", "forgave", "forgiven", "許す"],
    ["become", "became", "become", "なる"], ["come", "came", "come", "来る"], ["run", "ran", "run", "走る"],
    ["bring", "brought", "brought", "持ってくる"], ["build", "built", "built", "建てる"], ["buy", "bought", "bought", "買う"],
    ["catch", "caught", "caught", "つかまえる"], ["feel", "felt", "felt", "感じる"], ["fight", "fought", "fought", "戦う"],
    ["find", "found", "found", "見つける"], ["have", "had", "had", "持っている"], ["hear", "heard", "heard", "聞こえる"],
    ["hold", "held", "held", "持つ・開く"], ["keep", "kept", "kept", "保つ"], ["lead", "led", "led", "導く"],
    ["leave", "left", "left", "去る"], ["lend", "lent", "lent", "貸す"], ["lose", "lost", "lost", "失う"],
    ["make", "made", "made", "作る"], ["mean", "meant", "meant", "意味する"], ["meet", "met", "met", "会う"],
    ["pay", "paid", "paid", "払う"], ["say", "said", "said", "言う"], ["sell", "sold", "sold", "売る"],
    ["send", "sent", "sent", "送る"], ["sit", "sat", "sat", "すわる"], ["sleep", "slept", "slept", "眠る"],
    ["spend", "spent", "spent", "過ごす"], ["stand", "stood", "stood", "立つ"], ["teach", "taught", "taught", "教える"],
    ["tell", "told", "told", "伝える"], ["think", "thought", "thought", "思う"], ["understand", "understood", "understood", "理解する"],
    ["win", "won", "won", "勝つ"], ["feed", "fed", "fed", "えさをやる"], ["shoot", "shot", "shot", "撃つ"],
    ["dig", "dug", "dug", "掘る"], ["swing", "swung", "swung", "ふる・ゆれる"], ["hang", "hung", "hung", "かける"],
    ["cut", "cut", "cut", "切る"], ["hit", "hit", "hit", "打つ"], ["hurt", "hurt", "hurt", "傷つける"],
    ["let", "let", "let", "〜させる"], ["put", "put", "put", "置く"], ["read", "read", "read", "読む", "過去形・過去分詞は「レッド」と読む"],
    ["set", "set", "set", "置く・決める"], ["shut", "shut", "shut", "閉める"], ["cost", "cost", "cost", "（お金が）かかる"],
    // v1.47.0 で追加（高校入試・英検準2級によく出るもの）
    ["blow", "blew", "blown", "（風が）吹く"], ["freeze", "froze", "frozen", "凍る"], ["lay", "laid", "laid", "置く・横たえる", "lie（横になる）の過去形 lay とまちがえやすい"],
    ["lie", "lay", "lain", "横になる", "「うそをつく」の lie は lied・lied"], ["light", "lit", "lit", "火をつける"], ["mistake", "mistook", "mistaken", "まちがえる"],
    ["ring", "rang", "rung", "鳴る"], ["seek", "sought", "sought", "さがし求める"], ["shine", "shone", "shone", "輝く"],
    ["sink", "sank", "sunk", "沈む"], ["slide", "slid", "slid", "すべる"], ["spread", "spread", "spread", "広げる"],
    ["stick", "stuck", "stuck", "くっつける"], ["strike", "struck", "struck", "打つ"], ["sweep", "swept", "swept", "掃く"],
    ["tear", "tore", "torn", "引き裂く"], ["weep", "wept", "wept", "泣く"], ["bend", "bent", "bent", "曲げる"],
    ["deal", "dealt", "dealt", "あつかう"], ["shrink", "shrank", "shrunk", "縮む"], ["spin", "spun", "spun", "回す"],
    ["quit", "quit", "quit", "やめる"], ["upset", "upset", "upset", "動揺させる"], ["bleed", "bled", "bled", "出血する"],
    ["flee", "fled", "fled", "逃げる"], ["forbid", "forbade", "forbidden", "禁止する"], ["overcome", "overcame", "overcome", "乗りこえる"],
    ["withdraw", "withdrew", "withdrawn", "引き出す"], ["broadcast", "broadcast", "broadcast", "放送する"]
  ];
  const vType = v => v[1] === v[0] && v[2] === v[0] ? "AAA" : v[2] === v[0] ? "ABA" : v[1] === v[2] ? "ABB" : "ABC";
  const TYPE_NM = { ABC: "A-B-C 型：原形・過去形・過去分詞が3つともちがう形", ABB: "A-B-B 型：過去形と過去分詞が同じ形", ABA: "A-B-A 型：過去分詞が原形と同じ形にもどる", AAA: "A-A-A 型：3つとも同じ形" };

  /* ---------- データ：年表カード ---------- */
  // y:年 n:出来事 h:表のひとこと（年は書かない） w:だれの（vs で対立） d:裏の説明 e:巻
  const EV = [
    { y: 57, n: "奴国の王が漢に使い", h: "金印をもらう", w: ["奴国の王"], d: "後漢の皇帝から「漢委奴国王」の金印。江戸時代に志賀島で見つかった", e: "ko" },
    { y: 239, n: "卑弥呼が魏に使い", h: "邪馬台国の女王", w: ["卑弥呼"], d: "「親魏倭王」の称号と銅鏡をもらう。魏志倭人伝に書かれている", e: "ko" },
    { y: 538, n: "仏教が伝わる", h: "百済から", w: ["百済の王"], d: "朝鮮半島の百済から仏像や経典が伝わる。のちに蘇我氏が広める", e: "ko" },
    { y: 593, n: "聖徳太子が摂政になる", h: "おばの天皇を助ける", w: ["聖徳太子", "推古天皇"], d: "推古天皇の摂政として、蘇我馬子と力を合わせて政治をする", e: "ko" },
    { y: 603, n: "冠位十二階", h: "能力で役人を選ぶ", w: ["聖徳太子"], d: "家柄ではなく、能力や功績で役人を取り立てる仕組み", e: "ko" },
    { y: 604, n: "十七条の憲法", h: "役人の心がまえ", w: ["聖徳太子"], d: "「和をもって貴しとなす」。役人が守るべき心がまえ", e: "ko" },
    { y: 607, n: "遣隋使を送る", h: "小野妹子", w: ["小野妹子", "聖徳太子"], d: "隋の進んだ制度や文化を学ぶため。対等な国としての国書を持たせた", e: "ko" },
    { y: 645, n: "大化の改新", h: "蘇我氏をたおす", w: ["中大兄皇子", "中臣鎌足", "vs", "蘇我入鹿"], d: "蘇我氏をたおし、土地と人民を国のものにする公地公民をめざす", e: "ko" },
    { y: 663, n: "白村江の戦い", h: "百済を助けに出兵", w: ["倭・百済", "vs", "唐・新羅"], d: "百済を助けに大軍を送ったが大敗。西日本に山城や水城をつくる", e: "ko" },
    { y: 672, n: "壬申の乱", h: "天智天皇のあとつぎ争い", w: ["大海人皇子", "vs", "大友皇子"], d: "勝った大海人皇子が天武天皇になり、天皇の力が強まる", e: "ko" },
    { y: 701, n: "大宝律令", h: "唐にならった法律", w: ["藤原不比等ら"], d: "律は刑罰、令は政治のきまり。律令国家のしくみが整う", e: "ko" },
    { y: 710, n: "平城京に都を移す", h: "奈良の都", w: ["元明天皇"], d: "唐の長安にならった碁盤の目の都。奈良時代の始まり", e: "ko" },
    { y: 743, n: "墾田永年私財法", h: "開いた土地は自分のもの", w: ["聖武天皇"], d: "新しく開墾した土地はずっと私有してよい。のちの荘園のもとになる", e: "ko" },
    { y: 752, n: "東大寺の大仏ができる", h: "国を仏教で守る", w: ["聖武天皇", "行基"], d: "大仏開眼の儀式。行基が民衆に協力をよびかけた", e: "ko" },
    { y: 794, n: "平安京に都を移す", h: "京都の都", w: ["桓武天皇"], d: "政治を立て直すため都を移す。平安時代の始まり", e: "ko" },
    { y: 797, n: "坂上田村麻呂が征夷大将軍に", h: "東北へ", w: ["坂上田村麻呂", "vs", "アテルイ"], d: "朝廷に従わない東北の蝦夷をおさえるために送られた", e: "ko" },
    { y: 894, n: "遣唐使をやめる", h: "唐がおとろえた", w: ["菅原道真"], d: "道真の意見で停止。このあと日本風の国風文化が育つ", e: "ko" },
    { y: 1016, n: "藤原道長が摂政になる", h: "この世をば…", w: ["藤原道長"], d: "娘を天皇のきさきにして力をにぎる。摂関政治の全盛期", e: "ko" },
    { y: 1053, n: "平等院鳳凰堂ができる", h: "10円玉の建物", w: ["藤原頼通"], d: "道長の子の頼通が宇治に建てた阿弥陀堂。極楽浄土をあらわす", e: "ko" },
    { y: 1086, n: "院政が始まる", h: "天皇をゆずったあとも", w: ["白河上皇"], d: "位をゆずった上皇が、院で政治を続ける", e: "ko" },
    { y: 1159, n: "平治の乱", h: "平氏と源氏の戦い", w: ["平清盛", "vs", "源義朝"], d: "清盛が勝ち、平氏が力をのばす。義朝の子の頼朝は伊豆へ流される", e: "ko" },
    { y: 1167, n: "平清盛が太政大臣に", h: "武士で初めて", w: ["平清盛"], d: "武士として初めて太政大臣に。日宋貿易で富を得る", e: "ko" },
    { y: 1185, n: "壇ノ浦の戦い", h: "平氏がほろびる", w: ["源義経", "vs", "平氏"], d: "源氏が平氏をほろぼす。頼朝は守護・地頭を置く", e: "ko" },

    { y: 1192, n: "源頼朝が征夷大将軍に", h: "鎌倉幕府", w: ["源頼朝"], d: "鎌倉に武士の政権。御恩と奉公で将軍と御家人が結びつく", e: "chu" },
    { y: 1221, n: "承久の乱", h: "朝廷が幕府に挑む", w: ["後鳥羽上皇", "vs", "北条義時"], d: "北条政子の呼びかけで御家人がまとまり幕府が勝つ。京都に六波羅探題", e: "chu" },
    { y: 1232, n: "御成敗式目", h: "武士の初めての法律", w: ["北条泰時"], d: "裁判の基準を示した、武士のための最初の法律", e: "chu" },
    { y: 1274, n: "文永の役", h: "元が攻めてくる 1回目", w: ["元・高麗", "vs", "北条時宗"], d: "フビライの元軍が九州北部に上陸。集団戦法と火薬の武器に苦しむ", e: "chu" },
    { y: 1281, n: "弘安の役", h: "元が攻めてくる 2回目", w: ["元", "vs", "北条時宗"], d: "石塁（防塁）と暴風雨で元軍は引きあげる。恩賞が足りず御家人の不満が残る", e: "chu" },
    { y: 1297, n: "永仁の徳政令", h: "借金を帳消しに", w: ["鎌倉幕府"], d: "苦しむ御家人を救うため、手放した土地を取りもどさせた。かえって混乱", e: "chu" },
    { y: 1333, n: "鎌倉幕府がほろびる", h: "幕府に味方した武士が寝返る", w: ["後醍醐天皇", "足利尊氏", "新田義貞"], d: "後醍醐天皇のよびかけに尊氏や義貞がこたえ、幕府をたおす", e: "chu" },
    { y: 1334, n: "建武の新政", h: "天皇中心の政治", w: ["後醍醐天皇"], d: "公家を重んじたため武士の不満が高まり、2年ほどでくずれる", e: "chu" },
    { y: 1338, n: "足利尊氏が征夷大将軍に", h: "室町幕府", w: ["足利尊氏"], d: "京都に幕府を開く。朝廷は南朝と北朝に分かれる", e: "chu" },
    { y: 1392, n: "南北朝の統一", h: "2つの朝廷が1つに", w: ["足利義満"], d: "3代将軍義満が約60年続いた南北朝の争いをまとめる", e: "chu" },
    { y: 1404, n: "日明貿易（勘合貿易）", h: "合い札を使う", w: ["足利義満"], d: "倭寇と区別するため勘合という合い札を使った明との貿易", e: "chu" },
    { y: 1428, n: "正長の土一揆", h: "農民が借金帳消しを求める", w: ["近江の馬借・農民"], d: "徳政を求めて土倉や酒屋をおそった、初めての大きな土一揆", e: "chu" },
    { y: 1467, n: "応仁の乱", h: "京都が11年焼けた", w: ["細川勝元", "vs", "山名宗全"], d: "将軍家のあとつぎ争いがきっかけ。ここから下剋上の戦国時代へ", e: "chu" },
    { y: 1488, n: "加賀の一向一揆", h: "約百年の自治", w: ["一向宗の門徒", "vs", "守護 富樫氏"], d: "浄土真宗（一向宗）の信者が守護をたおし、加賀を自分たちで治めた", e: "chu" },
    { y: 1543, n: "鉄砲が伝わる", h: "種子島に流れ着いた船", w: ["ポルトガル人"], d: "堺や国友で大量につくられ、戦い方が変わる", e: "chu" },
    { y: 1549, n: "キリスト教が伝わる", h: "鹿児島に上陸", w: ["ザビエル"], d: "イエズス会の宣教師。西日本を中心に信者が増える", e: "chu" },
    { y: 1560, n: "桶狭間の戦い", h: "雨の中の奇襲", w: ["織田信長", "vs", "今川義元"], d: "少ない兵で大軍の今川義元を討ち取り、信長の名が広まる", e: "chu" },
    { y: 1573, n: "室町幕府がほろびる", h: "最後の将軍を追い出す", w: ["織田信長", "vs", "足利義昭"], d: "信長が15代将軍の義昭を京都から追放する", e: "chu" },
    { y: 1575, n: "長篠の戦い", h: "鉄砲隊", w: ["織田信長", "徳川家康", "vs", "武田勝頼"], d: "大量の鉄砲で、強い騎馬隊で知られた武田軍を破る", e: "chu" },
    { y: 1576, n: "安土城を築き始める", h: "楽市・楽座の城下町", w: ["織田信長"], d: "琵琶湖のほとりに天守のある城。城下では市の税や座をなくした", e: "chu" },
    { y: 1582, n: "本能寺の変", h: "敵は本能寺にあり", w: ["明智光秀", "vs", "織田信長"], d: "家臣の光秀におそわれ信長が自害。光秀はすぐ秀吉に討たれる", e: "chu" },
    { y: 1588, n: "刀狩", h: "農民から武器を取り上げる", w: ["豊臣秀吉"], d: "一揆を防ぐため。太閤検地とあわせて兵農分離が進む", e: "chu" },
    { y: 1590, n: "豊臣秀吉が全国を統一", h: "小田原を攻める", w: ["豊臣秀吉", "vs", "北条氏"], d: "小田原の北条氏をほろぼし、東北の大名も従えた", e: "chu" },
    { y: 1592, n: "朝鮮に出兵（文禄の役）", h: "明を征服しようとした", w: ["豊臣秀吉", "vs", "朝鮮・明"], d: "李舜臣の水軍などに苦しむ。2回目の慶長の役は秀吉の死で引きあげ", e: "chu" },
    { y: 1600, n: "関ヶ原の戦い", h: "天下分け目", w: ["徳川家康（東軍）", "vs", "石田三成（西軍）"], d: "秀吉の死後の主導権争い。勝った家康が全国を支配する", e: "chu" },

    { y: 1603, n: "江戸幕府を開く", h: "征夷大将軍に", w: ["徳川家康"], d: "江戸に幕府。約260年続く江戸時代の始まり", e: "kin" },
    { y: 1615, n: "大阪の陣で豊臣氏ほろびる", h: "夏の陣", w: ["徳川家康", "vs", "豊臣秀頼"], d: "大阪城が落ち豊臣氏がほろびる。この年に武家諸法度も出す", e: "kin" },
    { y: 1635, n: "参勤交代を制度にする", h: "1年おきに江戸へ", w: ["徳川家光"], d: "武家諸法度に加え、大名に江戸と領地を1年おきに行き来させた", e: "kin" },
    { y: 1637, n: "島原・天草一揆", h: "16才の少年が大将", w: ["天草四郎", "vs", "江戸幕府"], d: "重い年貢とキリスト教への弾圧に反発。幕府は禁教を強める", e: "kin" },
    { y: 1641, n: "オランダ商館を出島へ", h: "鎖国の完成", w: ["江戸幕府"], d: "貿易はオランダと中国に限り、長崎で行う", e: "kin" },
    { y: 1716, n: "享保の改革", h: "米将軍", w: ["徳川吉宗"], d: "目安箱、公事方御定書、新田開発。8代将軍の改革", e: "kin" },
    { y: 1772, n: "田沼意次が老中に", h: "商業を重んじる", w: ["田沼意次"], d: "株仲間をすすめ、商人の力で財政を立て直そうとした。わいろが問題に", e: "kin" },
    { y: 1774, n: "『解体新書』を出版", h: "オランダ語の医学書を訳す", w: ["杉田玄白", "前野良沢"], d: "蘭学がさかんになるきっかけ", e: "kin" },
    { y: 1787, n: "寛政の改革", h: "倹約と朱子学", w: ["松平定信"], d: "田沼の政治を改め、倹約をすすめる。昌平坂学問所で朱子学以外を禁じた", e: "kin" },
    { y: 1825, n: "異国船打払令", h: "外国船を追い払え", w: ["江戸幕府"], d: "近づく外国船を砲撃して追い払う命令。のちにゆるめる", e: "kin" },
    { y: 1837, n: "大塩平八郎の乱", h: "元役人が大阪で", w: ["大塩平八郎"], d: "天保のききんで苦しむ人々を救おうと、幕府の元役人が反乱", e: "kin" },
    { y: 1841, n: "天保の改革", h: "株仲間を解散", w: ["水野忠邦"], d: "倹約令や株仲間の解散。反発が強く2年ほどで失敗", e: "kin" },
    { y: 1853, n: "ペリーが浦賀に来る", h: "黒船4隻", w: ["ペリー"], d: "アメリカの使節が開国を求める大統領の国書を持ってきた", e: "kin" },
    { y: 1854, n: "日米和親条約", h: "2つの港を開く", w: ["ペリー", "江戸幕府"], d: "下田と函館を開き、アメリカ船に水や食料をあたえる", e: "kin" },
    { y: 1858, n: "日米修好通商条約", h: "不平等な条約", w: ["井伊直弼", "ハリス"], d: "5港を開いて貿易。領事裁判権を認め、関税自主権がない", e: "kin" },
    { y: 1860, n: "桜田門外の変", h: "雪の日の江戸城の門", w: ["水戸藩などの浪士", "vs", "井伊直弼"], d: "反対派を処罰した安政の大獄への反発から、大老が暗殺される", e: "kin" },
    { y: 1866, n: "薩長同盟", h: "敵どうしが手を組む", w: ["西郷隆盛", "木戸孝允", "坂本龍馬"], d: "龍馬の仲立ちで薩摩藩と長州藩が倒幕のために同盟", e: "kin" },
    { y: 1867, n: "大政奉還", h: "政権を朝廷に返す", w: ["徳川慶喜"], d: "15代将軍が政権を返し、江戸幕府が終わる。王政復古の大号令が続く", e: "kin" },

    { y: 1868, n: "五箇条の御誓文", h: "新しい政治の方針", w: ["明治天皇"], d: "会議を開いて広く意見を聞くなど、新政府の方針を示す。戊辰戦争もこの年に始まる", e: "kn" },
    { y: 1871, n: "廃藩置県", h: "藩をなくす", w: ["明治政府"], d: "藩を廃止して府と県を置き、中央から府知事・県令を送る", e: "kn" },
    { y: 1872, n: "学制が出る・鉄道が開通", h: "新橋と横浜", w: ["明治政府"], d: "6才以上の男女が小学校へ。富岡製糸場もこの年に始まる", e: "kn" },
    { y: 1873, n: "地租改正・徴兵令", h: "税はお金で", w: ["明治政府"], d: "地価の3%を現金で納める。20才以上の男子に兵役", e: "kn" },
    { y: 1874, n: "民撰議院設立の建白書", h: "国会を開け", w: ["板垣退助"], d: "自由民権運動の始まり", e: "kn" },
    { y: 1877, n: "西南戦争", h: "最後の士族の反乱", w: ["西郷隆盛", "vs", "明治政府"], d: "鹿児島の士族が西郷をおしたてて反乱。徴兵の政府軍が勝つ", e: "kn" },
    { y: 1885, n: "内閣制度ができる", h: "初代総理大臣", w: ["伊藤博文"], d: "伊藤博文が初代内閣総理大臣になる", e: "kn" },
    { y: 1889, n: "大日本帝国憲法", h: "天皇が国民にあたえる", w: ["伊藤博文", "明治天皇"], d: "ドイツ（プロイセン）の憲法を手本に。主権は天皇", e: "kn" },
    { y: 1890, n: "第一回帝国議会", h: "初めての選挙", w: ["有権者は人口の1%ほど"], d: "直接国税15円以上を納める25才以上の男子だけが選挙できた", e: "kn" },
    { y: 1894, n: "日清戦争", h: "朝鮮をめぐって", w: ["日本", "vs", "清"], d: "甲午農民戦争がきっかけ。同じ年に陸奥宗光が領事裁判権をなくす", e: "kn" },
    { y: 1895, n: "下関条約・三国干渉", h: "遼東半島を返す", w: ["伊藤博文", "陸奥宗光", "vs", "李鴻章"], d: "台湾などと賠償金を得るが、ロシア・ドイツ・フランスの要求で遼東半島を返す", e: "kn" },
    { y: 1902, n: "日英同盟", h: "ロシアに対抗", w: ["日本", "イギリス"], d: "南下するロシアに対抗するため、イギリスと同盟", e: "kn" },
    { y: 1904, n: "日露戦争", h: "君死にたまふことなかれ", w: ["日本", "vs", "ロシア"], d: "東郷平八郎が日本海海戦で勝つ。与謝野晶子は反戦の詩をよむ", e: "kn" },
    { y: 1905, n: "ポーツマス条約", h: "賠償金なし", w: ["小村寿太郎", "vs", "ロシア"], d: "アメリカの仲立ち。賠償金がとれず日比谷焼き打ち事件が起きる", e: "kn" },
    { y: 1910, n: "韓国併合", h: "植民地にする", w: ["日本", "vs", "韓国"], d: "朝鮮総督府を置いて支配。前年に伊藤博文が暗殺される", e: "kn" },
    { y: 1911, n: "関税自主権を回復", h: "条約改正の完成", w: ["小村寿太郎"], d: "不平等条約の改正が完了する。中国では辛亥革命", e: "kn" },
    { y: 1914, n: "第一次世界大戦", h: "日英同盟を理由に参戦", w: ["連合国", "vs", "同盟国"], d: "日本はドイツの拠点を攻める。大戦景気で成金が生まれる", e: "kn" },
    { y: 1918, n: "米騒動・原敬内閣", h: "初めての本格的な政党内閣", w: ["原敬"], d: "シベリア出兵で米が値上がりし全国で騒動。そのあと政党内閣ができる", e: "kn" },
    { y: 1923, n: "関東大震災", h: "9月1日", w: ["首都圏"], d: "東京・横浜で大火災。10万人以上が亡くなる", e: "kn" },
    { y: 1925, n: "普通選挙法・治安維持法", h: "25才以上の男子", w: ["加藤高明内閣"], d: "納税額の制限がなくなる。同時に社会運動を取りしまる法律も", e: "kn" },
    { y: 1929, n: "世界恐慌", h: "ニューヨークで株が大暴落", w: ["アメリカから世界へ"], d: "アメリカはニューディール、イギリス・フランスはブロック経済", e: "kn" },
    { y: 1931, n: "満州事変", h: "南満州鉄道の線路を爆破", w: ["関東軍", "vs", "中国"], d: "翌年、満州国をつくる。国際連盟はリットン調査団を送る", e: "kn" },
    { y: 1932, n: "五・一五事件", h: "首相が暗殺される", w: ["海軍の青年将校", "vs", "犬養毅"], d: "政党内閣の時代が終わる", e: "kn" },
    { y: 1933, n: "国際連盟を脱退", h: "満州国を認められず", w: ["日本"], d: "連盟が満州国を認めなかったため。国際的に孤立していく", e: "kn" },
    { y: 1936, n: "二・二六事件", h: "雪の東京で", w: ["陸軍の青年将校"], d: "首相官邸などをおそう。軍部の発言力が強まる", e: "kn" },
    { y: 1937, n: "日中戦争", h: "盧溝橋事件から", w: ["日本", "vs", "中国"], d: "北京郊外の衝突から全面戦争に。翌年に国家総動員法", e: "kn" },
    { y: 1939, n: "第二次世界大戦", h: "ドイツがポーランドに侵攻", w: ["ドイツ", "vs", "イギリス・フランス"], d: "ヒトラーのドイツが侵攻し、イギリスとフランスが宣戦", e: "kn" },
    { y: 1941, n: "太平洋戦争", h: "真珠湾", w: ["日本", "vs", "アメリカ・イギリス"], d: "ハワイの真珠湾とマレー半島を攻撃して始まる", e: "kn" },
    { y: 1945, n: "ポツダム宣言を受け入れる", h: "8月15日", w: ["日本"], d: "広島・長崎に原爆。降伏して戦争が終わる", e: "kn" },
    { y: 1946, n: "日本国憲法を公布", h: "11月3日", w: ["日本"], d: "国民主権・基本的人権の尊重・平和主義。翌年5月3日に施行", e: "kn" },
    { y: 1951, n: "サンフランシスコ平和条約", h: "独立を回復", w: ["吉田茂"], d: "48か国と結ぶ。同じ日に日米安全保障条約", e: "kn" },
    { y: 1956, n: "国際連合に加盟", h: "日ソ共同宣言のあと", w: ["鳩山一郎"], d: "ソ連と国交を回復し、反対がなくなって加盟できた", e: "kn" },
    { y: 1964, n: "東京オリンピック", h: "東海道新幹線も開通", w: ["日本"], d: "高度経済成長のシンボル", e: "kn" },
    { y: 1972, n: "沖縄が日本に復帰", h: "日中国交正常化も", w: ["佐藤栄作", "田中角栄"], d: "沖縄がアメリカから返還される。同じ年に中国と国交正常化", e: "kn" },
    { y: 1973, n: "石油危機", h: "トイレットペーパー騒動", w: ["中東戦争から"], d: "石油の値段が上がり、高度経済成長が終わる", e: "kn" },
    // v1.47.0 で追加
    { y: 478, n: "倭王武が中国の南朝に使い", h: "倭の五王", w: ["倭王武（雄略天皇）"], d: "大和政権の王が中国の南朝に使いを送り、朝鮮半島南部での立場を認めてもらおうとしました。", e: "ko" },
    { y: 630, n: "第1回の遣唐使", h: "犬上御田鍬", w: ["舒明天皇"], d: "隋のあとにおこった唐へ使いを送り、進んだ制度や文化を学ぼうとしました。", e: "ko" },
    { y: 694, n: "藤原京に都を移す", h: "初めての本格的な都", w: ["持統天皇"], d: "中国の都にならって、碁盤の目のように道路を通した日本で初めての本格的な都です。", e: "ko" },
    { y: 708, n: "和同開珎がつくられる", h: "お金の使用", w: ["元明天皇"], d: "唐のお金にならってつくられた銅のお金です。都の建設に使われました。", e: "ko" },
    { y: 712, n: "『古事記』ができる", h: "日本最古の歴史書", w: ["太安万侶"], d: "稗田阿礼が覚えていた神話や伝えを、太安万侶が書きまとめました。", e: "ko" },
    { y: 720, n: "『日本書紀』ができる", h: "国の正式な歴史書", w: ["舎人親王"], d: "天皇の命令で、国のおこりからの歴史を漢文でまとめた本です。", e: "ko" },
    { y: 723, n: "三世一身法", h: "開墾をすすめる", w: ["朝廷"], d: "新しく開いた田は、3代のあいだ自分のものにしてよいという法です。", e: "ko" },
    { y: 741, n: "国分寺を建てる命令", h: "仏教で国を守る", w: ["聖武天皇"], d: "伝染病や反乱が続いたため、国ごとに国分寺と国分尼寺を建てるよう命じました。", e: "ko" },
    { y: 754, n: "鑑真が平城京に来る", h: "唐招提寺", w: ["鑑真"], d: "何度も船の遭難にあいながら来日した唐の僧です。正しい仏教の教えを伝えました。", e: "ko" },
    { y: 784, n: "長岡京に都を移す", h: "平安京の前", w: ["桓武天皇"], d: "奈良の寺の勢力からはなれるため、都を長岡京に移しました。10年後に平安京へ移ります。", e: "ko" },
    { y: 805, n: "最澄が天台宗を伝える", h: "比叡山延暦寺", w: ["最澄"], d: "唐で学んだ最澄が帰国して、比叡山に延暦寺を開きました。", e: "ko" },
    { y: 806, n: "空海が真言宗を伝える", h: "高野山金剛峯寺", w: ["空海"], d: "唐で学んだ空海が帰国して、高野山に金剛峯寺を開きました。", e: "ko" },
    { y: 866, n: "藤原良房が摂政になる", h: "摂関政治の始まり", w: ["藤原良房"], d: "天皇の親せきになった藤原氏が、天皇にかわって政治をするようになりました。", e: "ko" },
    { y: 887, n: "藤原基経が関白になる", h: "大人の天皇を助ける", w: ["藤原基経"], d: "成人した天皇を助ける関白の地位につきました。摂政と関白で政治を動かす形ができます。", e: "ko" },
    { y: 939, n: "平将門の乱", h: "関東で武士が反乱", w: ["平将門"], d: "関東で平将門が「新皇」を名のって反乱をおこしました。武士の力が注目されるきっかけです。", e: "ko" },
    { y: 1175, n: "法然が浄土宗を開く", h: "念仏をとなえる", w: ["法然"], d: "「南無阿弥陀仏」と念仏をとなえれば、だれでも極楽に行けると説きました。", e: "ko" },
    { y: 1180, n: "源頼朝が兵をあげる", h: "源平の争乱", w: ["源頼朝"], d: "伊豆で兵をあげ、平氏をたおす戦いが始まりました。5年後の壇ノ浦の戦いで平氏はほろびます。", e: "ko" },
    { y: 1191, n: "栄西が臨済宗を伝える", h: "座禅と茶", w: ["栄西"], d: "宋で学んだ栄西が、座禅で悟りを開く禅宗を伝えました。茶を飲む習慣も広めました。", e: "chu" },
    { y: 1219, n: "源氏の将軍が3代で絶える", h: "実朝の暗殺", w: ["源実朝"], d: "3代将軍の源実朝が暗殺され、北条氏が執権として幕府の実権をにぎりました。", e: "chu" },
    { y: 1224, n: "親鸞が浄土真宗を開く", h: "一向宗", w: ["親鸞"], d: "法然の弟子の親鸞が、阿弥陀仏を信じる心を大切にする教えを広めました。", e: "chu" },
    { y: 1227, n: "道元が曹洞宗を伝える", h: "ひたすら座禅", w: ["道元"], d: "宋で学んだ道元が、ひたすら座禅をする禅宗を伝え、永平寺を開きました。", e: "chu" },
    { y: 1253, n: "日蓮が日蓮宗を開く", h: "題目をとなえる", w: ["日蓮"], d: "「南無妙法蓮華経」と題目をとなえれば、人も国も救われると説きました。", e: "chu" },
    { y: 1336, n: "朝廷が南と北に分かれる", h: "南北朝時代", w: ["後醍醐天皇", "足利尊氏"], d: "後醍醐天皇が吉野（南朝）に移り、京都の北朝と2つの朝廷が並ぶ時代が始まりました。", e: "chu" },
    { y: 1378, n: "花の御所をつくる", h: "室町幕府", w: ["足利義満"], d: "足利義満が京都の室町に御所をつくりました。幕府の名前のもとになりました。", e: "chu" },
    { y: 1397, n: "金閣を建てる", h: "北山文化", w: ["足利義満"], d: "京都の北山に、金箔をはった金閣を建てました。公家と武家の文化がまざった北山文化の代表です。", e: "chu" },
    { y: 1429, n: "琉球王国ができる", h: "首里城", w: ["尚巴志"], d: "沖縄の3つの国を尚氏が統一しました。日本・中国・東南アジアを結ぶ中継貿易で栄えます。", e: "chu" },
    { y: 1457, n: "コシャマインの戦い", h: "アイヌの人々", w: ["コシャマイン"], d: "蝦夷地で、和人との交易をめぐってアイヌの人々が立ち上がりました。", e: "chu" },
    { y: 1485, n: "山城の国一揆", h: "武士と農民が自治", w: ["山城の武士と農民"], d: "京都の南の山城で、武士と農民が守護大名を追い出し、8年間自分たちで治めました。", e: "chu" },
    { y: 1489, n: "銀閣を建てる", h: "東山文化", w: ["足利義政"], d: "京都の東山に銀閣を建てました。書院造や水墨画など、落ち着いた東山文化の代表です。", e: "chu" },
    { y: 1612, n: "キリスト教を禁止する", h: "禁教令", w: ["徳川家康"], d: "幕府の領地でキリスト教を禁止し、翌年には全国に広げました。", e: "kin" },
    { y: 1639, n: "ポルトガル船の来航を禁止", h: "鎖国の完成", w: ["徳川家光"], d: "キリスト教を広めるおそれがあるポルトガル船を来させなくしました。", e: "kin" },
    { y: 1685, n: "生類憐みの令", h: "犬を大切に", w: ["徳川綱吉"], d: "5代将軍の綱吉が、犬をはじめ生き物の殺生を禁じる命令を出しました。", e: "kin" },
    { y: 1709, n: "新井白石の政治", h: "正徳の治", w: ["新井白石"], d: "生類憐みの令をやめ、金銀の流出をおさえるため長崎貿易を制限しました。", e: "kin" },
    { y: 1732, n: "享保のききん", h: "西日本で凶作", w: ["徳川吉宗のころ"], d: "いなごの害などで西日本が凶作になり、米の値段が上がって打ちこわしもおこりました。", e: "kin" },
    { y: 1782, n: "天明のききん", h: "浅間山の噴火も", w: ["田沼意次のころ"], d: "冷害や浅間山の噴火で大ききんがおこり、百姓一揆や打ちこわしが増えました。", e: "kin" },
    { y: 1792, n: "ラクスマンが根室に来る", h: "ロシアの使節", w: ["ラクスマン"], d: "ロシアの使節が通商を求めて根室に来ました。幕府は北方の守りを考えるようになります。", e: "kin" },
    { y: 1798, n: "『古事記伝』を書き上げる", h: "国学", w: ["本居宣長"], d: "古事記を研究し、仏教や儒教が伝わる前の日本人の考え方を明らかにしようとしました。", e: "kin" },
    { y: 1800, n: "伊能忠敬が測量を始める", h: "正確な日本地図", w: ["伊能忠敬"], d: "蝦夷地から始めて全国を歩いて測り、正確な日本地図をつくりました。", e: "kin" },
    { y: 1808, n: "間宮林蔵が樺太を調べる", h: "間宮海峡", w: ["間宮林蔵"], d: "樺太が島であることを確かめました。大陸との間の海峡は間宮海峡と呼ばれます。", e: "kin" },
    { y: 1823, n: "シーボルトが長崎に来る", h: "鳴滝塾", w: ["シーボルト"], d: "オランダ商館の医者として来日し、鳴滝塾で医学や蘭学を教えました。", e: "kin" },
    { y: 1839, n: "蛮社の獄", h: "幕府が蘭学者を処罰", w: ["渡辺崋山", "高野長英"], d: "異国船打払令を批判した蘭学者たちを、幕府が処罰しました。", e: "kin" },
    { y: 1863, n: "薩英戦争", h: "薩摩とイギリス", w: ["薩摩藩"], d: "生麦事件をきっかけに、薩摩藩がイギリスと戦いました。外国の強さを知り、攘夷をあきらめます。", e: "kin" },
    { y: 1864, n: "四国艦隊が下関を砲撃", h: "長州と4か国", w: ["長州藩"], d: "イギリスなど4か国の艦隊が下関の砲台を攻撃しました。長州藩も攘夷をあきらめます。", e: "kin" },
    { y: 1869, n: "版籍奉還", h: "土地と人民を天皇へ", w: ["明治政府"], d: "大名が治めていた土地（版）と人民（籍）を天皇に返させました。2年後の廃藩置県につながります。", e: "kn" },
    { y: 1876, n: "日朝修好条規", h: "朝鮮を開国させる", w: ["明治政府"], d: "江華島事件をきっかけに、日本に有利な不平等条約を朝鮮に結ばせました。", e: "kn" },
    { y: 1881, n: "国会を開く約束", h: "自由党ができる", w: ["板垣退助", "明治政府"], d: "政府が10年後に国会を開くと約束しました。板垣退助は自由党をつくります。", e: "kn" },
    { y: 1901, n: "八幡製鉄所が操業", h: "重工業の始まり", w: ["明治政府"], d: "日清戦争の賠償金も使って北九州に建てられた官営の製鉄所です。", e: "kn" },
    { y: 1920, n: "国際連盟に加盟", h: "常任理事国", w: ["日本"], d: "第一次世界大戦のあとにできた国際連盟に加わり、常任理事国になりました。", e: "kn" },
    { y: 1938, n: "国家総動員法", h: "戦争のために", w: ["近衛文麿内閣"], d: "戦争のために、国民や物資を議会の承認なしに動かせるようにした法律です。", e: "kn" },
    { y: 1950, n: "朝鮮戦争が始まる", h: "特需景気", w: ["北朝鮮", "韓国"], d: "朝鮮戦争でアメリカ軍の物資の注文が増え、日本の経済が回復しました。警察予備隊もつくられます。", e: "kn" },
    { y: 1960, n: "日米安全保障条約の改定", h: "安保闘争", w: ["岸信介"], d: "アメリカとの安全保障条約を改めました。反対する大きな運動がおこりました。", e: "kn" },
    { y: 1965, n: "日韓基本条約", h: "韓国と国交", w: ["佐藤栄作"], d: "韓国と国交を正常化する条約を結びました。", e: "kn" },
    { y: 1978, n: "日中平和友好条約", h: "中国と友好", w: ["福田赳夫"], d: "1972年の国交正常化に続いて、中国と平和友好条約を結びました。", e: "kn" },
    { y: 1989, n: "冷戦が終わる", h: "マルタ会談", w: ["アメリカ", "ソ連"], d: "アメリカとソ連の首脳が会談し、冷戦の終わりを宣言しました。この年、日本は平成になります。", e: "kn" },
    { y: 1995, n: "阪神・淡路大震災", h: "ボランティア元年", w: ["日本"], d: "兵庫県南部を大きな地震がおそいました。全国からボランティアがかけつけました。", e: "kn" },
    { y: 2011, n: "東日本大震災", h: "原子力発電所の事故", w: ["日本"], d: "東北地方の太平洋沖で大地震と津波がおこり、福島の原子力発電所で事故がおきました。", e: "kn" }
  ];
  const ERAS = [
    { id: "ko", nm: "古代", ds: "奴国の金印〜壇ノ浦", img: "era_ko" },
    { id: "chu", nm: "中世", ds: "鎌倉〜戦国・関ヶ原", img: "era_chu" },
    { id: "kin", nm: "近世", ds: "江戸幕府〜大政奉還", img: "era_kin" },
    { id: "kn", nm: "近代・現代", ds: "明治維新〜現代", img: "era_kn" },
    { id: "all", nm: "全時代", ds: "時代をまたいで並べる", img: "heijo" }
  ];
  const ROUNDS = 5, PER = 4;
  const KN = ["〇", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

  /* ---------- ハブ ---------- */
  function hubHTML() {
    const g = G(), g2 = G2(), eb = Math.max(0, ...Object.values(g.emaki.best));
    const lock = (nm, ds) => `<div class="gm-item lock"><div class="gm-ico">${LK}</div><div class="grow"><div class="nm">${nm}</div><div class="ds">${ds}</div></div><span class="gm-soon">つぎのアップデート</span></div>`;
    return `<div class="gm-banner"><div class="k en">GAMES ・ 遊んで覚える</div><div class="gm-banner-t">勉強ゲーム</div><div class="gm-banner-s">真夜中の平城京で、遊びながら覚える</div></div>
      <button class="gm-item" id="gVerb"><div class="gm-ico eng">${SW}</div><div class="grow"><div class="nm">不規則動詞の活用練習</div><div class="ds">go → went → gone のような、不規則に変わる動詞の過去形と過去分詞を覚えるゲーム。中学と高校入試で出る${VERBS.length}語</div></div><div class="gm-best"><span>最高</span><b class="num">${fmt(g.verb.best)}</b></div></button>
      <button class="gm-item" id="gEmaki"><div class="gm-ico soc">${SC}</div><div class="grow"><div class="nm">年表ならべ</div><div class="ds">歴史の出来事を古い順に並べて、時代の流れを覚えるゲーム。カードの裏に年号と、だれの出来事かが書いてある</div></div><div class="gm-best"><span>最高</span><b class="num">${eb}<small>/${ROUNDS * PER}</small></b></div></button>
      <button class="gm-item" id="gPagoda"><div class="gm-ico pg">${PGI}</div><div class="grow"><div class="nm">五重塔のぼり</div><div class="ds">全教科の基本問題に答えて、10階の塔を登りきるまでのタイムを競うゲーム。まちがえると1階下がる</div></div><div class="gm-best"><span>最高</span><b class="num">${g2.pagoda.best.all ? fmtT(g2.pagoda.best.all) : "-"}</b></div></button>
      <button class="gm-item" id="gKakita"><div class="gm-ico kt">${PEN}</div><div class="grow"><div class="nm">書き取りタイムアタック</div><div class="ds">漢検4級と中2の漢字を10字、手書きで書き終えるまでのタイムを競うゲーム</div></div><div class="gm-best"><span>最高</span><b class="num">${g2.kakita.best ? fmtT(g2.kakita.best) : "-"}</b></div></button>
      <button class="gm-item" id="gKeigo"><div class="gm-ico kg">${FAN}</div><div class="grow"><div class="nm">敬語のまちがい探し</div><div class="ds">場面つきの文から、まちがった敬語を見つけて正しく直すゲーム。尊敬語と謙譲語の使い分けを覚える</div></div><div class="gm-best"><span>最高</span><b class="num">${g2.keigo.best}<small>/10</small></b></div></button>
      ${window.Games3 ? Games3.hub() : ""}${window.Games2 ? Games2.hub() : ""}`;
  }
  const SW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20L18 6"/><path d="M14 4l6 6"/><path d="M6 14l4 4"/></svg>';
  const SC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="3" width="12" height="18" rx="1.5"/><path d="M3 5v14M21 5v14M9 8h6M9 12h6M9 16h4"/></svg>';
  const PGI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v3M7 7h10l-2-2H9zM5 12h14l-3-3H8zM4 17h16l-3-3H7zM8 17v4h8v-4"/></svg>';
  const PEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20c3 0 5-1 7-4l8-10-2-2-10 8c-3 2-4 4-3 8z"/></svg>';
  const FAN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20L3 9a12 12 0 0 1 18 0z"/><path d="M12 20L8 7M12 20V6M12 20l4-13"/></svg>';
  const LK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

  /* ---------- 活用一閃 ---------- */
  let V = null;
  function verbIntro() {
    const g = G();
    return `<div class="gm vb-intro">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="もどる">${BACK}</button><div><div class="k en sub gm-kick">IRREGULAR VERBS</div><div class="gm-ttl">不規則動詞の活用練習</div></div></div>
      <div class="gm-hero"><img class="vb-hero-mm" src="img/games/tsukimaru_ken.webp" alt="" width="560" height="512"><div class="gm-hero-k en">60</div><div class="gm-hero-s">秒で、いくつ言えるか</div></div>
      <div class="card gm-rules">
        <div class="gm-rules-h">遊び方</div>
        <div>動詞の原形と意味が出ます（例：go 行く）。その<b>過去形</b>と<b>過去分詞</b>を、下のキーで打ちこみます。</div>
        <div>どちらも<b>最初の1文字</b>は、はじめから金色で見えています。2文字目から打ちます。</div>
        <div>正しい文字だけがマスに入ります。まちがった文字は入らず、マスが<b class="ng">朱色にふるえます</b>。</div>
        <div>ヒントを使わず、まちがえずに続けて答えると<b class="gold">「連」</b>がふえて、1語の点が多くなります。</div>
        <div>わからないときは<b>「もう1文字」</b>で次の文字が見えます（連は半分になります）。<b>「パス」</b>なら答えを見て次の語へ進みます。</div>
        <div>終わると、まちがえた語の一覧が出ます。まちがえた語は、次に遊ぶとき多めに出ます。</div>
      </div>
      <div class="gm-bestline">自己ベスト <b class="num">${fmt(g.verb.best)}</b>　・　${g.verb.plays}回あそんだ</div>
      <button class="btn" id="vStart"><span class="sheen"></span>はじめる</button>
    </div>`;
  }
  function verbOrder() {
    const miss = G().verb.miss, all = shuffle(VERBS.slice());
    const weak = all.filter(v => miss[v[0]] > 0).slice(0, 6);
    const rest = all.filter(v => !weak.includes(v));
    const head = shuffle(weak.concat(rest.splice(0, 12 - weak.length)));
    return head.concat(rest);
  }
  function verbPlayHTML() {
    return `<div class="gm vb">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="やめる">${X}</button><div class="vb-bar" aria-hidden="true"><i><b class="vb-ember"></b></i></div><div class="vb-secw"><span class="vb-sec num">60</span><small>秒</small></div></div>
      <div class="vb-head"><div><div class="k en gm-kick">SCORE</div><div class="num vb-score">0</div></div><img class="vb-mm" src="img/games/tsukimaru_ken.webp" alt="" width="560" height="512"><div class="vb-combo"><div class="n">0</div><div class="k">連</div></div></div>
      <div class="vb-card" id="vCard"></div>
      <div class="vb-hints"><button class="vb-hb" id="vHint">もう1文字<small>連が半分</small></button><button class="vb-hb" id="vType">変わり方<small id="vTypeS">A-B-C など</small></button><button class="vb-hb skip" id="vSkip">とばす<small>答えを見て次へ</small></button></div>
      <div class="vb-log" id="vLog"></div>
      <div class="vb-kb" id="vKb">${["qwertyuiop", "asdfghjkl", "_zxcvbnm<"].map(r => `<div class="vb-kr">${[...r].map(c => c === "_" ? '<button class="vb-k w" data-k="pass">とばす</button>' : c === "<" ? '<button class="vb-k w" data-k="bs" aria-label="1文字もどす">もどす</button>' : `<button class="vb-k" data-k="${c}">${c}</button>`).join("")}</div>`).join("")}</div>
      <div class="vb-count" id="vCount"></div>
    </div>`;
  }
  function vPaint() {
    const c = V.cur, el = $("#vCard", V.root); if (!el) return;
    const row = (k, lab) => {
      const a = c.v[k + 1], t = c.t[k];
      return `<div class="vb-lab">${lab}</div><div class="vb-word${k === c.slot ? " on" : ""}${c.done[k] ? " done" : ""}" data-s="${k}">${[...a].map((ch, i) => {
        const has = i < t.length, cls = !has ? (i === t.length && k === c.slot ? "cur" : "") : (c.src[k][i] === "g" ? "h" : c.src[k][i] === "x" ? "pass" : "ok");
        return `<i class="vb-ch ${cls}" data-i="${i}">${has ? t[i] : ""}</i>`;
      }).join("")}</div>`;
    };
    el.innerHTML = `<div class="vb-jp">${esc(c.v[3])}</div><div class="vb-base en">${c.v[0]}</div>
      <div class="vb-slots">${row(0, "過去形")}${row(1, "過去分詞")}</div>${c.showType ? `<div class="vb-type">${TYPE_NM[vType(c.v)]}</div>` : ""}${c.v[4] && (c.done[1] || c.passed) ? `<div class="vb-note">${esc(c.v[4])}</div>` : ""}`;
    const words = $$(".vb-word", el);
    // 長い語は1マスを小さく
    words.forEach(w => { const n = w.children.length; w.style.setProperty("--cw", Math.min(38, Math.floor(270 / n) - 5) + "px"); });
  }
  function vNext() {
    const v = V.list[V.idx++ % V.list.length];
    V.cur = { v, slot: 0, t: [v[1][0], v[2][0]], src: [["g"], ["g"]], done: [false, false], miss: false, hint: false, showType: false, passed: false };
    $("#vTypeS", V.root).textContent = "A-B-C など";
    vPaint();
    const cd = $("#vCard", V.root); cd.classList.remove("in"); void cd.offsetWidth; cd.classList.add("in");
  }
  function vHud() {
    $(".vb-score", V.root).textContent = fmt(V.score);
    const cn = $(".vb-combo .n", V.root); cn.textContent = V.combo;
    $(".vb-combo", V.root).classList.toggle("hot", V.combo >= 3);
  }
  function vBump(sel) { const e = $(sel, V.root); if (!e) return; e.classList.remove("bump"); void e.offsetWidth; e.classList.add("bump"); }
  function vKey(ch) {
    if (!V || V.over || !V.cur || V.lockT) return;
    const c = V.cur, k = c.slot, a = c.v[k + 1];
    if (ch === "pass") return vPass();
    if (ch === "bs") return; // 合っている字しか入らないので、もどすは見た目だけ（誤タップの安心用）
    const need = a[c.t[k].length];
    if (ch === need) {
      c.t[k] += ch; c.src[k].push("u");
      SFX.play("key");
      vPaint();
      const cell = $(`.vb-word[data-s="${k}"] .vb-ch[data-i="${c.t[k].length - 1}"]`, V.root); if (cell) cell.classList.add("pop");
      if (c.t[k] === a) vWordDone(k);
    } else {
      SFX.play("ng"); c.miss = true;
      if (V.combo) { V.combo = 0; vHud(); }
      const cell = $(`.vb-word[data-s="${k}"] .vb-ch.cur`, V.root);
      if (cell) { cell.textContent = ch; cell.classList.add("bad"); setTimeout(() => { if (cell.isConnected) { cell.textContent = ""; cell.classList.remove("bad"); } }, 260); }
      V.wrongKeys++;
    }
  }
  function vWordDone(k) {
    const c = V.cur; c.done[k] = true;
    if (k === 0) { c.slot = 1; SFX.play("pick"); vPaint(); if (c.t[1] === c.v[2]) vWordDone(1); return; }
    // 1枚クリア
    V.cleared++;
    const clean = !c.miss && !c.hint;
    if (clean) V.combo++; else if (c.miss) V.combo = 0;
    const pts = c.hint ? 40 : 100 + Math.min(V.combo, 10) * 20;
    V.score += pts;
    V.done.push({ v: c.v, ok: clean });
    if (!clean) V.missed.add(c.v[0]); else V.good.add(c.v[0]);
    SFX.play(clean ? "combo" : "ok", clean ? V.combo : 0);
    vHud(); vBump(".vb-combo .n");
    vPaint();
    const cd = $("#vCard", V.root); cd.classList.add("clear");
    if (clean) vBump(".vb-mm");
    const r = cd.getBoundingClientRect();
    if (clean && window.BR && BR.sparks) BR.sparks(r.left + r.width / 2, r.top + r.height / 2, V.combo >= 5 ? "var(--gold)" : "var(--ok)", 10 + Math.min(V.combo, 10));
    vFloat("+" + pts, r);
    vLog(c.v, clean);
    V.lockT = setTimeout(() => { V.lockT = 0; if (!V.over && alive(V.root)) { cd.classList.remove("clear"); vNext(); } }, 380);
  }
  function vFloat(txt, r) {
    const f = document.createElement("div"); f.className = "vb-float num"; f.textContent = txt;
    f.style.left = (r.left + r.width - 70) + "px"; f.style.top = (r.top + 14) + "px";
    document.body.appendChild(f); setTimeout(() => f.remove(), 800);
  }
  function vLog(v, ok) {
    const lg = $("#vLog", V.root); if (!lg) return;
    V.log.unshift(`<div class="${ok ? "" : "ng"}"><span class="en">${v[0]} · ${v[1]} · ${v[2]}</span>${ok ? "" : '<small>もう一度</small>'}</div>`);
    V.log = V.log.slice(0, 3); lg.innerHTML = V.log.join("");
  }
  function vHint() {
    if (!V || V.over || V.lockT) return;
    const c = V.cur, k = c.slot, a = c.v[k + 1];
    c.t[k] += a[c.t[k].length]; c.src[k].push("g"); c.hint = true;
    V.combo = Math.floor(V.combo / 2); V.hints++; vHud();
    SFX.play("hint"); vPaint();
    if (c.t[k] === a) vWordDone(k);
  }
  function vShowType() {
    if (!V || V.over || V.lockT) return;
    const c = V.cur; if (c.showType) return;
    c.showType = true; SFX.play("pick"); $("#vTypeS", V.root).textContent = vType(c.v).split("").join("-"); vPaint();
  }
  function vPass() {
    if (!V || V.over || V.lockT || !V.cur || V.cur.passed) return;
    const c = V.cur; c.passed = true;
    for (const k of [0, 1]) { const a = c.v[k + 1]; while (c.t[k].length < a.length) { c.t[k] += a[c.t[k].length]; c.src[k].push("x"); } }
    V.combo = 0; V.missed.add(c.v[0]); V.done.push({ v: c.v, ok: false }); vHud(); vLog(c.v, false);
    SFX.play("ng"); vPaint();
    $("#vCard", V.root).classList.add("passed");
    V.lockT = setTimeout(() => { V.lockT = 0; if (!V.over && alive(V.root)) { $("#vCard", V.root).classList.remove("passed"); vNext(); } }, 1100);
  }
  function vTick() {
    if (!V || V.over) return;
    if (!alive(V.root)) { vStop(); return; }
    const left = Math.max(0, V.end - performance.now()), s = Math.ceil(left / 1000);
    const bar = $(".vb-bar i", V.root); bar.style.transform = `scaleX(${left / V.dur})`;
    const sec = $(".vb-sec", V.root);
    if (sec.textContent !== String(s)) { sec.textContent = s; if (s <= 10 && s > 0) { SFX.play("key"); vBump(".vb-sec"); } }
    V.root.classList.toggle("hurry", s <= 10);
    if (left <= 0) return vOver();
    V.raf = requestAnimationFrame(vTick);
  }
  function vStop() { if (!V) return; V.over = true; cancelAnimationFrame(V.raf); clearTimeout(V.lockT); document.removeEventListener("keydown", V.onKey); }
  function vOver() {
    vStop();
    const g = G(), best = g.verb.best, newBest = V.score > best;
    g.verb.plays++;
    if (newBest) g.verb.best = V.score;
    V.missed.forEach(w => g.verb.miss[w] = (g.verb.miss[w] || 0) + 1);
    V.good.forEach(w => { if (g.verb.miss[w]) { g.verb.miss[w]--; if (!g.verb.miss[w]) delete g.verb.miss[w]; } });
    Store.save();
    Store.log("game", { g: "verb", score: V.score, n: V.cleared, miss: V.missed.size, hints: V.hints });
    SFX.play("whoosh");
    const r = V.root, miss = V.done.filter(d => !d.ok);
    r.classList.add("over");
    const res = document.createElement("div"); res.className = "gm-res";
    res.innerHTML = `<div class="gm-res-in">
      <img class="gm-res-mm" src="img/games/tsukimaru_ken.webp" alt="" width="560" height="512"><div class="k en gm-kick">TIME UP</div>
      <div class="gm-res-score num" id="vRes">0</div>
      ${newBest ? '<div class="gm-newbest">自己ベスト更新</div>' : `<div class="gm-res-sub">自己ベスト ${fmt(Math.max(best, V.score))}</div>`}
      <div class="gm-res-row"><div><b class="num">${V.cleared}</b><span>語クリア</span></div><div><b class="num">${V.done.filter(d => d.ok).length}</b><span>ミスなし</span></div><div><b class="num">${V.hints}</b><span>ヒント</span></div></div>
      ${miss.length ? `<div class="gm-res-list"><div class="k">もう一度見ておく</div>${miss.slice(0, 8).map(d => `<div><span class="en">${d.v[0]} · <b>${d.v[1]}</b> · <b>${d.v[2]}</b></span><small>${esc(d.v[3])}</small></div>`).join("")}</div>` : ""}
      <div class="gm-res-btns"><button class="btn dark" id="vBack">ゲーム一覧</button><button class="btn" id="vAgain"><span class="sheen"></span>もう一度</button></div></div>`;
    r.appendChild(res);
    if (window.BR && BR.countUp) BR.countUp($("#vRes", res), V.score, 900, true); else $("#vRes", res).textContent = fmt(V.score);
    if (newBest) setTimeout(() => { SFX.play("fanfare"); const b = $(".gm-newbest", res); if (b) { const q = b.getBoundingClientRect(); BR.sparks && BR.sparks(q.left + q.width / 2, q.top, "var(--gold)", 26); } }, 950);
    $("#vBack", res).onclick = () => BR.go("games");
    $("#vAgain", res).onclick = () => verbStart(r.parentElement);
    BR.bindPress && BR.bindPress(res);
  }
  function verbStart(screen) {
    screen.innerHTML = verbPlayHTML(); window.scrollTo(0, 0);  // v1.48.4 始めたら一番上へ
    const root = screen.firstElementChild;
    V = { root, list: verbOrder(), idx: 0, score: 0, combo: 0, cleared: 0, hints: 0, wrongKeys: 0, done: [], missed: new Set(), good: new Set(), log: [], dur: 60000, over: false, lockT: 0 };
    $("#gx", root).onclick = () => { vStop(); BR.go("games"); };
    $$(".vb-k", root).forEach(b => {
      b.addEventListener("pointerdown", e => { e.preventDefault(); b.classList.add("press"); vKey(b.dataset.k); });
      ["pointerup", "pointerleave", "pointercancel"].forEach(ev => b.addEventListener(ev, () => b.classList.remove("press")));
    });
    $("#vHint", root).onclick = vHint;
    $("#vType", root).onclick = vShowType;
    $("#vSkip", root).onclick = vPass;
    V.onKey = e => { if (!alive(root)) return vStop(); const k = e.key.toLowerCase(); if (/^[a-z]$/.test(k)) { e.preventDefault(); vKey(k); } else if (k === "enter") vPass(); };
    // はじめる前に 3・2・1
    const cnt = $("#vCount", root); let n = 3;
    V.lockT = 1;
    const step = () => {
      if (!alive(root)) return;
      if (n === 0) { cnt.remove(); V.lockT = 0; V.end = performance.now() + V.dur; document.addEventListener("keydown", V.onKey); V.raf = requestAnimationFrame(vTick); return; }
      cnt.innerHTML = `<b class="num">${n}</b>`; SFX.play("ord", 3 - n); n--; setTimeout(step, 600);
    };
    vNext(); step();
  }

  /* ---------- 時代絵巻 ---------- */
  let E = null;
  const CH = 112, GAP = 14; // カードの高さとすき間
  function emakiPick() {
    const g = G();
    return `<div class="gm em-pick">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="もどる">${BACK}</button><div><div class="k en sub gm-kick">TIMELINE</div><div class="gm-ttl">年表ならべ</div></div></div>
      <div class="em-how"><div class="gm-rules-h">遊び方</div><div>歴史の出来事が書かれたカードが4枚出ます。古い出来事が上になるように、カードを指で動かして並べかえます。</div><div>並べたら「確定して裏返す」を押します。カードの裏には年号と、だれの出来事か（だれとだれの戦いか）が書いてあります。合っていれば緑の「正」、置く場所がちがえば朱の「誤」が押され、あなたが何番目に置いたかと正しい場所が出て、正しい順に並びなおします。</div><div>これを${ROUNDS}回くり返して1回の遊びです（全部で${ROUNDS * PER}枚）。まず時代を選んでください。</div></div>
      <div class="em-eras">${ERAS.map(e => { const n = e.id === "all" ? EV.length : EV.filter(x => x.e === e.id).length, b = g.emaki.best[e.id];
        return `<button class="em-era" data-era="${e.id}">${e.img ? `<i class="em-era-img" style="background-image:url(img/games/${e.img}.webp)"></i>` : ""}<div class="grow"><div class="nm">${e.nm}</div><div class="ds">${e.ds} ・ ${n}枚</div></div><div class="gm-best"><span>最高</span><b class="num">${b == null ? "-" : b}<small>/${ROUNDS * PER}</small></b></div></button>`; }).join("")}</div>
    </div>`;
  }
  function emPickRound(era) {
    const pool = (era === "all" ? EV : EV.filter(x => x.e === era)).slice().sort((a, b) => a.y - b.y);
    const miss = G().emaki.miss;
    // 近い年の出来事どうしで出す（全時代は少し広く）。まちがえたものを入れやすく
    const win = era === "all" ? 24 : 8;
    for (let tries = 0; tries < 40; tries++) {
      const weak = pool.filter(x => miss[x.n] && !E.used.has(x.n));
      const anchor = weak.length && Math.random() < .5 ? weak[Math.floor(Math.random() * weak.length)] : pool[Math.floor(Math.random() * pool.length)];
      const ai = pool.indexOf(anchor), lo = Math.max(0, Math.min(ai - Math.floor(win / 2), pool.length - win));
      const cand = shuffle(pool.slice(lo, lo + win).filter(x => x !== anchor && !E.used.has(x.n)));
      const pick = [anchor];
      for (const c of cand) { if (pick.length >= PER) break; if (!pick.some(p => p.y === c.y)) pick.push(c); }
      if (pick.length === PER && !E.used.has(anchor.n)) { pick.forEach(p => E.used.add(p.n)); let order = shuffle(pick.slice()); for (let k = 0; k < 6 && order.every((p, i) => p === pick.slice().sort((a, b) => a.y - b.y)[i]); k++) order = shuffle(order); return order; }
    }
    E.used.clear(); return emPickRound(era);
  }
  const whoHTML = w => w.map(x => x === "vs" ? '<span class="em-vs">vs</span>' : `<span class="em-who">${esc(x)}</span>`).join("");
  function emakiPlayHTML() {
    return `<div class="gm em">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="やめる">${X}</button><div><div class="k en sub gm-kick">TIMELINE ・ ${ERAS.find(e => e.id === E.era).nm}</div><div class="gm-ttl">年表ならべ</div></div><span class="em-prog" id="eProg"></span></div>
      <div class="em-inst" id="eInst">古い出来事が上になるように、カードを指で動かして並べかえる</div>
      <div class="em-stage" id="eStage" style="height:${PER * (CH + GAP) - GAP}px"><div class="em-axis"><span class="o">古い</span><span class="n">新しい</span></div></div>
      <div class="em-foot" id="eFoot"><button class="btn" id="eGo"><span class="sheen"></span>確定して裏返す</button></div>
    </div>`;
  }
  function emRound() {
    E.cards = emPickRound(E.era); E.phase = "order";
    $("#eProg", E.root).innerHTML = `第${KN[E.round + 1]}巻<small> / ${KN[ROUNDS]}</small>`;
    $("#eInst", E.root).textContent = "古い出来事が上になるように、カードを指で動かして並べかえる";
    const st = $("#eStage", E.root);
    $$(".em-card,.em-gap,.em-dot", st).forEach(x => x.remove());
    E.cards.forEach((c, i) => {
      const d = document.createElement("div");
      d.className = "em-card"; d.dataset.n = c.n;
      d.innerHTML = `<div class="em-in"><div class="em-f"><i class="em-cord"></i><div><div class="em-nm">${esc(c.n)}</div><div class="em-h">${esc(c.h)}</div></div></div>
        <div class="em-b"><div class="em-yr"><b class="num">${c.y}</b><span class="em-nm2">${esc(c.n)}</span><i class="em-mk"></i></div><div class="em-ws">${whoHTML(c.w)}</div><p>${esc(c.d)}</p></div></div>`;
      d.style.transform = `translateY(${i * (CH + GAP) + 30}px)`; d.style.opacity = "0";
      st.appendChild(d); c.el = d;
      const dot = document.createElement("i"); dot.className = "em-dot"; dot.style.top = (i * (CH + GAP) + CH / 2 - 6) + "px"; st.appendChild(dot);
      setTimeout(() => { d.style.transition = ""; d.style.opacity = ""; emPlace(); SFX.play("ord", i); }, 80 + i * 90);
      emDrag(d);
    });
    $("#eFoot", E.root).innerHTML = '<button class="btn" id="eGo"><span class="sheen"></span>確定して裏返す</button>';
    $("#eGo", E.root).onclick = emReveal;
    BR.bindPress && BR.bindPress(E.root);
  }
  function emPlace(skip) { E.cards.forEach((c, i) => { if (c.el !== skip) c.el.style.transform = `translateY(${i * (CH + GAP)}px)`; }); }
  function emDrag(el) {
    let sy = 0, oy = 0, on = false, id = null;
    el.addEventListener("pointerdown", e => {
      if (E.phase !== "order") return;
      on = true; id = e.pointerId; el.setPointerCapture(id);
      const i = E.cards.findIndex(c => c.el === el); oy = i * (CH + GAP); sy = e.clientY;
      el.classList.add("drag"); SFX.play("pick");
      el.style.transform = `translateY(${oy}px) scale(1.04) rotate(-1.2deg)`;
    });
    el.addEventListener("pointermove", e => {
      if (!on) return;
      const max = (E.cards.length - 1) * (CH + GAP), y = Math.max(-10, Math.min(max + 10, oy + e.clientY - sy));
      el.style.transform = `translateY(${y}px) scale(1.04) rotate(-1.2deg)`;
      const from = E.cards.findIndex(c => c.el === el), to = Math.max(0, Math.min(E.cards.length - 1, Math.round(y / (CH + GAP))));
      if (to !== from) { const [c] = E.cards.splice(from, 1); E.cards.splice(to, 0, c); emPlace(el); SFX.play("tap"); }
    });
    const up = () => { if (!on) return; on = false; el.classList.remove("drag"); emPlace(); SFX.play("ord", E.cards.findIndex(c => c.el === el)); };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  }
  function emReveal() {
    if (E.phase !== "order") return;
    E.phase = "flip";
    $("#eFoot", E.root).innerHTML = "";
    const right = E.cards.slice().sort((a, b) => a.y - b.y);
    let ok = 0;
    E.cards.forEach((c, i) => {
      c.ok = right[i] === c; if (c.ok) ok++;
      // v1.53.1 裏返したあとも、自分が置いた順のまま見せる（年を見くらべればまちがいが分かる）。勝手に動かすと「正しく並んでいるのに誤」に見えていた
      if (!c.ok) { const w = document.createElement("div"); w.className = "em-was"; w.textContent = `正しくは${KN[right.indexOf(c) + 1]}番目`; c.el.appendChild(w); }
      setTimeout(() => {
        if (!alive(E.root)) return;
        c.el.classList.add("flip", c.ok ? "ok" : "ng");
        $(".em-mk", c.el).textContent = c.ok ? "正" : "誤";
        SFX.play(c.ok ? "ord" : "tap", i + 2);
      }, 150 + i * 300);
    });
    const tEnd = 150 + E.cards.length * 300 + 350;
    setTimeout(() => {
      if (!alive(E.root)) return;
      const perfect = ok === E.cards.length;
      E.score += ok; E.log.push({ cards: right, ok });
      right.forEach(c => { const m = G().emaki.miss; if (!c.ok) m[c.n] = (m[c.n] || 0) + 1; else if (m[c.n]) { m[c.n]--; if (!m[c.n]) delete m[c.n]; } });
      const last = E.round + 1 >= ROUNDS;
      const next = () => { if (last) emOver(); else { E.round++; emRound(); } };
      const nextBtn = `<button class="btn" id="eNext"><span class="sheen"></span>${last ? "結果を見る" : "つぎの4枚"}</button>`;
      if (perfect) {
        emGaps(); SFX.play("ordDone"); const r = $("#eStage", E.root).getBoundingClientRect(); BR.sparks && BR.sparks(r.left + r.width / 2, r.top + 40, "var(--gold)", 22);
        $("#eInst", E.root).innerHTML = '<b class="gold">4枚とも正しい</b>　年と「だれの」を読んでおこう';
        $("#eFoot", E.root).innerHTML = nextBtn;
      } else {
        // まずは自分が置いた順のまま。年を見くらべてから「正しい順に並べる」で動かす
        $("#eInst", E.root).innerHTML = `<b>${ok} / ${E.cards.length}</b>　あなたが置いた順のまま。朱色の札は場所がちがう。年を見くらべよう`;
        $("#eFoot", E.root).innerHTML = `<div class="em-btns"><button class="btn dark" id="eFix">正しい順にする</button>${nextBtn}</div>`;
        $("#eFix", E.root).onclick = () => {
          E.cards = right; emPlace(); SFX.play("whoosh");
          $$(".em-was", E.root).forEach(x => x.parentNode.removeChild(x));
          right.forEach(c => { if (!c.ok) { c.el.classList.add("fixed"); $(".em-mk", c.el).textContent = "直"; } });
          setTimeout(() => { if (alive(E.root)) emGaps(); }, 450);
          $("#eInst", E.root).innerHTML = `<b>${ok} / ${E.cards.length}</b>　正しい順に並べなおした。朱色の札の年をもう一度見ておこう`;
          const f = $("#eFix", E.root); if (f) f.style.display = "none";
        };
      }
      $("#eNext", E.root).onclick = next;
      BR.bindPress && BR.bindPress(E.root);
    }, tEnd);
  }
  function emGaps() {
    const st = $("#eStage", E.root);
    for (let i = 0; i < E.cards.length - 1; i++) {
      const g = document.createElement("div"); g.className = "em-gap";
      const d = E.cards[i + 1].y - E.cards[i].y;
      g.textContent = `${d}年後`; g.style.top = ((i + 1) * (CH + GAP) - GAP / 2 - 9) + "px"; g.style.animationDelay = (i * 0.08) + "s";
      st.appendChild(g);
    }
  }
  function emOver() {
    const g = G(), b = g.emaki.best[E.era], newBest = b == null || E.score > b;
    g.emaki.plays++; if (newBest) g.emaki.best[E.era] = E.score;
    Store.save();
    Store.log("game", { g: "emaki", era: E.era, score: E.score, n: ROUNDS * PER });
    const wrong = [];
    E.log.forEach(l => l.cards.forEach(c => { if (!c.ok) wrong.push(c); }));
    const r = E.root;
    r.classList.add("over");
    const res = document.createElement("div"); res.className = "gm-res";
    res.innerHTML = `<div class="gm-res-in">
      <div class="k en gm-kick">RESULT ・ ${ERAS.find(e => e.id === E.era).nm}</div>
      <div class="gm-res-score num"><span id="eRes">0</span><small>/${ROUNDS * PER}</small></div>
      ${newBest && E.score > 0 ? '<div class="gm-newbest">自己ベスト更新</div>' : `<div class="gm-res-sub">自己ベスト ${Math.max(b || 0, E.score)} / ${ROUNDS * PER}</div>`}
      ${wrong.length ? `<div class="gm-res-list"><div class="k">まちがえた出来事</div>${wrong.sort((a, b2) => a.y - b2.y).slice(0, 8).map(c => `<div><span><b class="num gold">${c.y}</b>　${esc(c.n)}</span><small>${esc(c.w.filter(x => x !== "vs").slice(0, 2).join("・"))}</small></div>`).join("")}</div>` : '<div class="gm-res-sub" style="margin-top:14px">全部正しい順に並べられた</div>'}
      <div class="gm-res-btns"><button class="btn dark" id="eBack">時代をえらぶ</button><button class="btn" id="eAgain"><span class="sheen"></span>もう一度</button></div></div>`;
    r.appendChild(res);
    if (BR.countUp) BR.countUp($("#eRes", res), E.score, 700, true); else $("#eRes", res).textContent = E.score;
    if (newBest && E.score > 0) setTimeout(() => SFX.play("fanfare"), 800);
    $("#eBack", res).onclick = () => BR.go("emaki");
    $("#eAgain", res).onclick = () => emStart(r.parentElement, E.era);
    BR.bindPress && BR.bindPress(res);
  }
  function emStart(screen, era) {
    E = { era, round: 0, score: 0, log: [], used: new Set(), phase: "order" };
    screen.innerHTML = emakiPlayHTML(); window.scrollTo(0, 0);  // v1.48.4 始めたら一番上へ
    E.root = screen.firstElementChild;
    $("#gx", E.root).onclick = () => BR.go("emaki");
    emRound();
  }

  /* ---------- 共通：タイマー表示 ---------- */
  const fmtT = ms => { const s = Math.max(0, ms) / 1000, m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, "0")}`; };
  const SJ = { soc: "社会", kanken: "漢字", eng: "英語", jpn: "国語", math: "数学", sci: "理科" };
  const unitOf = id => Engine.data.units.find(u => u.id === id) || {};
  const G2 = () => { const g = G(); g.pagoda = g.pagoda || { best: {}, plays: 0 }; g.kakita = g.kakita || { best: 0, plays: 0, miss: {} }; g.keigo = g.keigo || { best: 0, plays: 0, miss: {} }; return g; };

  /* ---------- 五重塔のぼり ---------- */
  // 全教科の4択（基本・標準）。10階まで登るタイム。まちがえると1階下がる
  const TOP = 10;
  const IMG = { hakase: true, pagoda: true, kaki: true, keigo: true }; // 絵が届いたら true
  let P = null;
  function pgPool(sj) {
    return Engine.data.questions.filter(q => {
      if (!q.c || q.ans == null || q.c.length !== 4 || q.au || q.ps || q.fig || q.ord || q.pk || q.wr || !(q.lv <= 2)) return false;
      const u = unitOf(q.unit); if (u.status !== "open") return false;
      if (String(q.t).replace(/<[^>]+>/g, "").length > 90) return false;
      return sj === "all" || u.subject === sj;
    });
  }
  const PG_MODES = [["all", "全教科"], ["soc", "社会"], ["eng", "英語"], ["jpn", "国語"], ["kanken", "漢字"], ["sci", "理科"], ["math", "数学"]];
  function pagodaIntro() {
    const g = G2();
    return `<div class="gm pg-intro">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="もどる">${BACK}</button><div><div class="k en sub gm-kick">PAGODA</div><div class="gm-ttl">五重塔のぼり</div></div></div>
      <div class="pg-hero"><img class="pg-hero-mm" src="img/games/tsukimaru_jump.webp" alt="" width="520" height="476"></div>
      <div class="card gm-rules pg-rules"><div class="gm-rules-h">遊び方</div>
        <div>全教科の基本の問題が、4択で出ます。正解すると1階上がり、まちがえると1階下がります。</div>
        <div>10階のてっぺんまで登ったらゴールです。かかった時間が記録になります。まちがえなければ10問で登れます。</div>
        <div>まず、出す教科を選んでください。</div></div>
      <div class="pg-modes">${PG_MODES.map(([id, nm]) => { const n = pgPool(id).length, b = g.pagoda.best[id]; return n >= 20 ? `<button class="pg-mode${id === "all" ? " wide" : ""}" data-pg="${id}"><b>${nm}</b><span>${n}問から</span><small>${b ? "最高 " + fmtT(b) : "記録なし"}</small></button>` : ""; }).join("")}</div>
    </div>`;
  }
  // 塔：5つの屋根（各2階）。f 階まで灯がともる
  function pgTower(f, big) {
    let h = "";
    for (let t = 4; t >= 0; t--) {
      const lo = t * 2 + 1, hi = t * 2 + 2, w = 58 + t * -8;
      h += `<div class="pg-tier" style="--w:${100 - t * 11}%"><div class="pg-roof"></div><div class="pg-body"><i class="${f >= hi ? "on" : ""}${f + 1 === hi ? " nx" : ""}" data-f="${hi}"></i><i class="${f >= lo ? "on" : ""}${f + 1 === lo ? " nx" : ""}" data-f="${lo}"></i></div></div>`;
    }
    return `<div class="pg-tower${big ? " big" : ""}"><div class="pg-spire"></div>${h}<div class="pg-base"></div></div>`;
  }
  function pagodaPlayHTML() {
    return `<div class="gm pg">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="やめる">${X}</button><div><div class="k en sub gm-kick">PAGODA ・ ${PG_MODES.find(m => m[0] === P.sj)[1]}</div><div class="gm-ttl">五重塔のぼり</div></div><div class="pg-time" id="pTime">0:00.0</div></div>
      <div class="pg-main"><div class="pg-left" id="pTower">${pgTower(0)}<img class="pg-mm" id="pMM" src="img/games/tsukimaru_jump.webp" alt="" width="520" height="476"></div>
        <div class="pg-right"><div class="pg-floor"><b id="pF">0</b><span>階 / ${TOP}階</span></div><div class="pg-miss" id="pMiss"></div></div></div>
      <div class="pg-q" id="pQ"></div>
    </div>`;
  }
  function pgNext() {
    if (!P.pool.length) P.pool = shuffle(pgPool(P.sj).filter(q => !P.seen.has(q.id)));
    const q = P.pool.pop(); P.seen.add(q.id); P.cur = q; P.lock = false;
    const u = unitOf(q.unit), order = shuffle([0, 1, 2, 3]);
    P.order = order;
    $("#pQ", P.root).innerHTML = `<div class="pg-qt"><div class="pg-sj">${esc(SJ[u.subject] || "")}・${esc(String(u.name || "").split("　")[0])}</div><div class="pg-t">${q.t}</div></div>
      <div class="pg-cs">${order.map((i, k) => `<button class="pg-c" data-i="${i}"><span class="lt">${"ABCD"[k]}</span><span class="tx">${q.c[i]}</span></button>`).join("")}</div>`;
    const qb = $("#pQ", P.root); qb.classList.remove("in"); void qb.offsetWidth; qb.classList.add("in");
    $$(".pg-c", P.root).forEach(b => b.addEventListener("pointerdown", () => SFX.play("tap"), { passive: true }));
    $$(".pg-c", P.root).forEach(b => b.onclick = () => pgAnswer(+b.dataset.i, b));
  }
  function pgPaint(dir) {
    $("#pTower", P.root).querySelector(".pg-tower").outerHTML = pgTower(P.f);
    $("#pF", P.root).textContent = P.f;
    const mm = $("#pMM", P.root), win = $(`.pg-body i[data-f="${Math.max(1, P.f)}"]`, P.root), box = $("#pTower", P.root);
    if (win && mm) { const a = win.getBoundingClientRect(), b = box.getBoundingClientRect(); mm.style.transform = `translate(${a.left - b.left + a.width / 2 - 30}px, ${a.top - b.top - (P.f ? 46 : 10)}px)`; }
    if (dir && mm) { mm.classList.remove("up", "down"); void mm.offsetWidth; mm.classList.add(dir > 0 ? "up" : "down"); }
    $("#pMiss", P.root).innerHTML = P.miss ? `まちがい <b>${P.miss}</b>` : "";
  }
  function pgAnswer(i, btn) {
    if (!P || P.lock || P.over) return;
    P.lock = true; P.n++;
    const q = P.cur, ok = i === q.ans;
    if (ok) {
      P.f++; btn.classList.add("ok"); SFX.play("combo", Math.min(3, P.f)); pgPaint(1);
      const r = btn.getBoundingClientRect(); BR.sparks && BR.sparks(r.left + 40, r.top + r.height / 2, "var(--ok)", 10);
      if (P.f >= TOP) return setTimeout(pgGoal, 420);
      setTimeout(() => { if (alive(P.root) && !P.over) pgNext(); }, 380);
    } else {
      P.miss++; P.wrong.push(q); btn.classList.add("ng");
      const right = $(`.pg-c[data-i="${q.ans}"]`, P.root); if (right) right.classList.add("ok");
      SFX.play("ng"); if (P.f > 0) P.f--; pgPaint(-1);
      $("#pQ", P.root).classList.add("shake");
      setTimeout(() => { if (alive(P.root) && !P.over) { $("#pQ", P.root).classList.remove("shake"); pgNext(); } }, 1100);
    }
  }
  function pgTick() {
    if (!P || P.over) return;
    if (!alive(P.root)) { P.over = true; return; }
    $("#pTime", P.root).textContent = fmtT(performance.now() - P.t0);
    P.raf = requestAnimationFrame(pgTick);
  }
  function pgGoal() {
    if (!P || P.over) return;
    P.over = true; cancelAnimationFrame(P.raf);
    const ms = Math.round(performance.now() - P.t0), g = G2(), b = g.pagoda.best[P.sj], newBest = !b || ms < b;
    g.pagoda.plays++; if (newBest) g.pagoda.best[P.sj] = ms;
    Store.save(); Store.log("game", { g: "pagoda", sj: P.sj, ms, n: P.n, miss: P.miss });
    SFX.play("fanfare");
    P.root.classList.add("goal", "over");
    const res = document.createElement("div"); res.className = "gm-res";
    res.innerHTML = `<div class="gm-res-in"><img class="gm-res-mm" src="img/games/tsukimaru_ken.webp" alt="" width="560" height="512">
      <div class="k en gm-kick">TOP ・ ${PG_MODES.find(m => m[0] === P.sj)[1]}</div>
      <div class="gm-res-score num">${fmtT(ms)}</div>
      ${newBest ? '<div class="gm-newbest">自己ベスト更新</div>' : `<div class="gm-res-sub">自己ベスト ${fmtT(b)}</div>`}
      <div class="gm-res-row"><div><b class="num">${P.n}</b><span>問</span></div><div><b class="num">${P.miss}</b><span>まちがい</span></div></div>
      ${P.wrong.length ? `<div class="gm-res-list"><div class="k">まちがえた問題の答え</div>${P.wrong.slice(0, 8).map(q => `<div><span>${String(q.t).replace(/<br>.*/, "").replace(/<[^>]+>/g, "").slice(0, 26)}</span><small class="ok">${String(q.c[q.ans]).replace(/<[^>]+>/g, "")}</small></div>`).join("")}</div>` : ""}
      <div class="gm-res-btns"><button class="btn dark" id="pBack">教科をえらぶ</button><button class="btn" id="pAgain"><span class="sheen"></span>もう一度</button></div></div>`;
    P.root.appendChild(res);
    if (newBest) setTimeout(() => { const q = $(".gm-newbest", res); if (q && BR.sparks) { const r = q.getBoundingClientRect(); BR.sparks(r.left + r.width / 2, r.top, "var(--gold)", 26); } }, 300);
    $("#pBack", res).onclick = () => BR.go("pagoda");
    $("#pAgain", res).onclick = () => pgStart(P.root.parentElement, P.sj);
    BR.bindPress && BR.bindPress(res);
  }
  function pgStart(screen, sj) {
    P = { sj, f: 0, n: 0, miss: 0, wrong: [], seen: new Set(), pool: shuffle(pgPool(sj)), over: false, lock: true };
    screen.innerHTML = pagodaPlayHTML(); window.scrollTo(0, 0); P.root = screen.firstElementChild; // v1.48.4 始めたら一番上へ
    $("#gx", P.root).onclick = () => { P.over = true; BR.go("pagoda"); };
    pgPaint(); pgNext(); P.lock = true;
    const cnt = document.createElement("div"); cnt.className = "vb-count"; P.root.appendChild(cnt); let n = 3;
    const step = () => { if (!alive(P.root)) return; if (!n) { cnt.remove(); P.lock = false; P.t0 = performance.now(); P.raf = requestAnimationFrame(pgTick); return; } cnt.innerHTML = `<b class="num">${n}</b>`; SFX.play("ord", 3 - n); n--; setTimeout(step, 600); };
    step();
  }

  /* ---------- 書き取りタイムアタック ---------- */
  // 漢検4級と中2の漢字（書き取りの問題）から10問。10字を書き終えるタイム。まちがいは +5秒
  const KT_N = 10, KT_PEN = 5000;
  let K = null;
  const ktPool = src => Engine.data.questions.filter(q => q.wr && window.Kaki && Kaki.has(q.wr) && unitOf(q.unit).status === "open" && (src === "all" || (src === "kk" ? unitOf(q.unit).subject === "kanken" : unitOf(q.unit).subject !== "kanken")));
  function kakitaIntro() {
    const g = G2(), ready = window.Kaki && ktPool("all").length > 0;
    return `<div class="gm kt-intro">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="もどる">${BACK}</button><div><div class="k en sub gm-kick">KANJI TIME ATTACK</div><div class="gm-ttl">書き取りタイムアタック</div></div></div>
      <div class="kt-hero"><div class="kt-hero-k">十字</div><div class="kt-hero-s">を、何秒で書けるか</div></div>
      <div class="card gm-rules"><div class="gm-rules-h">遊び方</div>
        <div>文の中のカタカナを漢字で書く問題が、${KT_N}問出ます。白い枠に指で書いて「できた」を押します。</div>
        <div>形がお手本と合っていれば正解で、すぐ次の問題へ進みます。まちがえると正しい字が出て、タイムに<b class="ng">5秒</b>足されます。</div>
        <div>${KT_N}問を書き終えるまでの時間が記録になります。自己ベスト ${g.kakita.best ? `<b class="gold">${fmtT(g.kakita.best)}</b>` : "まだなし"}</div></div>
      ${ready ? `<div class="pg-modes"><button class="pg-mode wide" data-kt="all"><b>ぜんぶ</b><span>${ktPool("all").length}問から</span></button><button class="pg-mode" data-kt="kk"><b>漢検4級</b><span>${ktPool("kk").length}問から</span></button><button class="pg-mode" data-kt="j2"><b>中2の漢字</b><span>${ktPool("j2").length}問から</span></button></div>` : '<p class="note">書き順データを読みこみ中です。電波のあるところで開き直してください。</p>'}
    </div>`;
  }
  function kakitaPlayHTML() {
    return `<div class="gm kt">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="やめる">${X}</button><div class="kt-prog" id="kProg"></div><div class="pg-time" id="kTime">0:00.0</div></div>
      <div class="kt-q" id="kQ"></div>
      <div class="kt-slots" id="kSlots"></div>
      <div class="kt-padw"><div class="kk-pad kt-pad" id="kPad"></div><div class="kt-flash" id="kFlash"></div></div>
      <div class="kt-btns"><button class="vb-hb" id="kUndo">1画もどす</button><button class="vb-hb" id="kClr">全部消す</button><button class="btn kt-ok" id="kOk">できた</button></div>
      <div class="kt-pen" id="kPen"></div>
    </div>`;
  }
  function ktNext() {
    if (K.i >= KT_N) return ktGoal();
    const q = K.list[K.i]; K.cur = q; K.k = 0; K.bad = false; K.lock = false;
    $("#kProg", K.root).innerHTML = Array.from({ length: KT_N }, (_, i) => `<i class="${i < K.i ? (K.res[i] ? "ok" : "ng") : i === K.i ? "now" : ""}"></i>`).join("");
    $("#kQ", K.root).innerHTML = String(q.t).replace(/^.*?<br>/, "");
    const qb = $("#kQ", K.root); qb.classList.remove("in"); void qb.offsetWidth; qb.classList.add("in");
    const chs = [...q.wr];
    $("#kSlots", K.root).innerHTML = chs.length > 1 ? chs.map((c, k) => `<i data-k="${k}" class="${k === 0 ? "now" : ""}">${k + 1}</i>`).join("") : "";
    ktChar();
  }
  function ktChar() {
    const ch = [...K.cur.wr][K.k], box = $("#kPad", K.root);
    if (K.pad) K.pad.destroy();
    K.pad = Kaki.pad(box, ch, { label: "漢字" }); K.pad.start();
    K.allow = Math.max(1, Math.floor(Kaki._strokes(ch).length / 6));
    $$("#kSlots i", K.root).forEach((s, k) => s.classList.toggle("now", k === K.k));
  }
  function ktOk() {
    if (!K || K.lock || K.over || !K.pad || !K.pad.ink) return;
    const res = K.pad.grade(); if (!res) return;
    const chs = [...K.cur.wr], ch = chs[K.k], good = !res.short && res.miss <= K.allow;
    const sl = $(`#kSlots i[data-k="${K.k}"]`, K.root); if (sl) { sl.className = good ? "ok" : "ng"; sl.innerHTML = Kaki.mini(ch); }
    if (!good) K.bad = true;
    K.lock = true;
    const fl = $("#kFlash", K.root);
    fl.className = "kt-flash " + (good ? "ok" : "ng"); fl.innerHTML = good ? "" : `<span>${esc(ch)}</span>`;
    if (good) SFX.play("ok"); else { SFX.play("ng"); K.pen += KT_PEN; ktPenFx(); }
    setTimeout(() => {
      if (!alive(K.root) || K.over) return;
      fl.className = "kt-flash"; fl.innerHTML = "";
      if (K.k + 1 < chs.length) { K.k++; K.lock = false; ktChar(); return; }
      K.res[K.i] = !K.bad; if (K.bad) K.wrong.push(K.cur);
      if (!K.bad) { K.combo++; SFX.play("combo", K.combo); } else K.combo = 0;
      K.i++; ktNext();
    }, good ? 260 : 1200);
  }
  function ktPenFx() { const p = $("#kPen", K.root); p.textContent = "+5秒"; p.classList.remove("go"); void p.offsetWidth; p.classList.add("go"); }
  function ktTick() {
    if (!K || K.over) return;
    if (!alive(K.root)) { K.over = true; if (K.pad) K.pad.destroy(); return; }
    $("#kTime", K.root).textContent = fmtT(performance.now() - K.t0 + K.pen);
    K.raf = requestAnimationFrame(ktTick);
  }
  function ktGoal() {
    K.over = true; cancelAnimationFrame(K.raf); if (K.pad) K.pad.destroy();
    const ms = Math.round(performance.now() - K.t0 + K.pen), g = G2(), b = g.kakita.best, newBest = !b || ms < b, okN = K.res.filter(Boolean).length;
    g.kakita.plays++; if (newBest) g.kakita.best = ms;
    K.wrong.forEach(q => g.kakita.miss[q.id] = (g.kakita.miss[q.id] || 0) + 1);
    Store.save(); Store.log("game", { g: "kakita", src: K.src, ms, ok: okN, n: KT_N });
    SFX.play(newBest ? "fanfare" : "chord");
    K.root.classList.add("over");
    const res = document.createElement("div"); res.className = "gm-res";
    res.innerHTML = `<div class="gm-res-in"><div class="k en gm-kick">FINISH</div>
      <div class="gm-res-score num">${fmtT(ms)}</div>
      ${newBest ? '<div class="gm-newbest">自己ベスト更新</div>' : `<div class="gm-res-sub">自己ベスト ${fmtT(b)}</div>`}
      <div class="gm-res-row"><div><b class="num">${okN}</b><span>/ ${KT_N} 正解</span></div><div><b class="num">${(K.pen / 1000) | 0}</b><span>秒たした</span></div></div>
      ${K.wrong.length ? `<div class="gm-res-list kt-wl"><div class="k">まちがえた字</div>${K.wrong.map(q => `<div><span>${String(q.t).replace(/^.*?<br>/, "").replace(/<u>(.*?)<\/u>/, "【$1】").replace(/<[^>]+>/g, "")}</span><b class="kt-big">${esc(q.wr)}</b></div>`).join("")}</div>` : ""}
      <div class="gm-res-btns"><button class="btn dark" id="kBack">もどる</button><button class="btn" id="kAgain"><span class="sheen"></span>もう一度</button></div></div>`;
    K.root.appendChild(res);
    $("#kBack", res).onclick = () => BR.go("kakita");
    $("#kAgain", res).onclick = () => ktStart(K.root.parentElement, K.src);
    BR.bindPress && BR.bindPress(res);
  }
  function ktStart(screen, src) {
    const miss = G2().kakita.miss, pool = shuffle(ktPool(src));
    const weak = pool.filter(q => miss[q.id]).slice(0, 3), list = shuffle(weak.concat(pool.filter(q => !weak.includes(q)).slice(0, KT_N - weak.length)));
    K = { src, list, i: 0, res: [], wrong: [], pen: 0, combo: 0, over: false, lock: true };
    screen.innerHTML = kakitaPlayHTML(); window.scrollTo(0, 0); K.root = screen.firstElementChild; // v1.48.4 始めたら一番上へ
    $("#gx", K.root).onclick = () => { K.over = true; if (K.pad) K.pad.destroy(); BR.go("kakita"); };
    $("#kOk", K.root).onclick = ktOk;
    $("#kUndo", K.root).onclick = () => { if (K.pad && !K.lock) { K.pad.undo(); SFX.play("key"); } };
    $("#kClr", K.root).onclick = () => { if (K.pad && !K.lock) { K.pad.clear(); SFX.play("key"); } };
    BR.bindPress && BR.bindPress(K.root);
    ktNext(); K.lock = true;
    const cnt = document.createElement("div"); cnt.className = "vb-count"; K.root.appendChild(cnt); let n = 3;
    const step = () => { if (!alive(K.root)) return; if (!n) { cnt.remove(); K.lock = false; K.t0 = performance.now(); K.raf = requestAnimationFrame(ktTick); return; } cnt.innerHTML = `<b class="num">${n}</b>`; SFX.play("ord", 3 - n); n--; setTimeout(step, 600); };
    step();
  }

  /* ---------- 敬語：無礼者を探せ ---------- */
  // w:相手 m:自分の立場 s:文（語のまとまり） x:まちがった語の番号 c:[正しい直し方, まちがい, まちがい] e:解説
  const KG = [
    { w: "先生", m: "生徒", s: ["先生が", "私の作品を", "拝見しました。"], x: 2, c: ["ご覧になりました", "お見しました", "拝見なさいました"], e: "「拝見する」は自分が見るときに使う謙譲語です。先生が見るときは、尊敬語の「ご覧になる」を使います。" },
    { w: "先生", m: "生徒", s: ["先生、", "どうぞ", "いただいて", "ください。"], x: 2, c: ["召し上がって", "お食べして", "食べさせて"], e: "「いただく」は自分が食べるときの謙譲語です。相手が食べるときは、尊敬語の「召し上がる」を使います。" },
    { w: "担任の先生", m: "生徒", s: ["母が、", "よろしくと", "おっしゃって", "いました。"], x: 2, c: ["申して", "言われて", "お言いになって"], e: "家の外の人に話すときは、自分の家族の動作に尊敬語を使いません。謙譲語の「申す」を使います。" },
    { w: "先生", m: "生徒", s: ["校長先生が", "朝会で", "お話しになられました。"], x: 2, c: ["お話しになりました", "お話しいたしました", "お話し申し上げました"], e: "「お〜になる」と「られる」の両方を重ねた二重敬語です。「お話しになりました」だけで十分ていねいです。" },
    { w: "父の会社の人（電話）", m: "子ども", s: ["父は", "今、", "いらっしゃいません。"], x: 2, c: ["おりません", "ございません", "おいでになりません"], e: "外の人には、自分の家族が「いる」ことを謙譲語の「おる」で言います。" },
    { w: "先生", m: "生徒", s: ["先生、", "明日", "学校に", "まいりますか。"], x: 3, c: ["いらっしゃいますか", "うかがいますか", "お行きしますか"], e: "「まいる」は自分が行くときの謙譲語です。先生が来る・行くときは、尊敬語の「いらっしゃる」を使います。" },
    { w: "先生", m: "生徒", s: ["明日、", "私が", "先生のお宅に", "いらっしゃいます。"], x: 3, c: ["うかがいます", "おいでになります", "行かれます"], e: "自分が相手のところへ行くときは、謙譲語の「うかがう」を使います。" },
    { w: "図書館の先生", m: "生徒", s: ["この本を", "お借りになっても", "よろしいですか。"], x: 1, c: ["お借りしても", "借りられても", "お借りなさっても"], e: "本を借りるのは自分です。自分の動作には、謙譲語の「お〜する」の形を使います。" },
    { w: "お客様", m: "店の人", s: ["お客様が", "申したとおりに", "いたします。"], x: 1, c: ["おっしゃったとおりに", "申されたとおりに", "お言いしたとおりに"], e: "「申す」は自分が言うときの謙譲語です。お客様が言ったことには、尊敬語の「おっしゃる」を使います。" },
    { w: "先生", m: "生徒", s: ["先生は", "何時ごろ", "お帰りしますか。"], x: 2, c: ["お帰りになりますか", "お帰りいたしますか", "帰られになりますか"], e: "「お〜する」は自分がするときの謙譲語の形です。先生が帰るときは「お〜になる」を使います。" },
    { w: "お客様", m: "店の人", s: ["どうぞ、", "こちらで", "お待ちしてください。"], x: 2, c: ["お待ちください", "お待ちいたしてください", "待たれてください"], e: "「お待ちする」は自分が待つときの謙譲語です。相手に待ってもらうときは「お待ちください」と言います。" },
    { w: "先生", m: "生徒", s: ["明日、", "私が", "先生のお話を", "お聞きになります。"], x: 3, c: ["うかがいます", "お聞きになられます", "聞かれます"], e: "話を聞くのは自分なので、謙譲語の「うかがう」を使います。「お聞きになる」は相手が聞くときの尊敬語です。" },
    { w: "先生", m: "生徒", s: ["校長先生は", "もう", "お帰りになられました。"], x: 2, c: ["お帰りになりました", "お帰りしました", "帰られになりました"], e: "「お〜になる」に「られる」を重ねた二重敬語です。「お帰りになりました」で十分です。" },
    { w: "先生", m: "生徒", s: ["先生、", "この絵を", "ご覧してください。"], x: 2, c: ["ご覧ください", "拝見してください", "ご覧になられてください"], e: "「ご覧する」という言い方はありません。「ご覧ください」か「ご覧になってください」と言います。" },
    { w: "先生", m: "生徒", s: ["先生がくださった本を、", "母が", "お読みになりました。"], x: 2, c: ["拝読しました", "お読みになられました", "読まれました"], e: "母は自分の家族なので、尊敬語は使いません。先生の本を読むので、謙譲語の「拝読する」を使います。" },
    { w: "お客様", m: "店の人", s: ["お荷物は", "こちらで", "お預かりになります。"], x: 2, c: ["お預かりします", "お預かりなさいます", "預かられます"], e: "荷物を預かるのは店の人（自分）です。自分の動作なので、謙譲語の「お〜する」を使います。" },
    { w: "友だち", m: "生徒", s: ["先生が", "まいったら、", "教えてね。"], x: 1, c: ["いらっしゃったら", "うかがったら", "参上したら"], e: "友だちと話していても、先生の動作には尊敬語を使います。先生が来るのは「いらっしゃる」です。" },
    { w: "先生", m: "生徒", s: ["先生、", "重い荷物は", "私が", "お持ちになります。"], x: 3, c: ["お持ちします", "お持ちになられます", "持たれます"], e: "荷物を持つのは自分です。謙譲語の「お持ちする」を使います。" },
    { w: "先生", m: "生徒", s: ["先生は、", "そのことを", "ご存じしていますか。"], x: 2, c: ["ご存じですか", "存じ上げていますか", "ご存じいたしますか"], e: "「知っている」の尊敬語は「ご存じだ」です。「ご存じしている」という言い方はありません。" },
    { w: "先生", m: "生徒", s: ["先生が", "お書きした本を", "読みました。"], x: 1, c: ["お書きになった本を", "お書きいたした本を", "書かせていただいた本を"], e: "本を書いたのは先生です。相手の動作には「お〜になる」を使います。" },
    { w: "先生", m: "生徒", s: ["校長先生が", "おっしゃられたとおりです。"], x: 1, c: ["おっしゃったとおりです", "申されたとおりです", "申し上げたとおりです"], e: "「おっしゃる」はそれだけで尊敬語です。「られる」を足すと二重敬語になります。" },
    { w: "先生", m: "生徒", s: ["私は", "来月、", "京都へ", "いらっしゃる予定です。"], x: 3, c: ["まいる予定です", "おいでになる予定です", "行かれる予定です"], e: "京都へ行くのは自分です。自分の動作には、謙譲語の「まいる」を使います。" },
    { w: "先生", m: "生徒", s: ["先生のお宅で、", "お茶を", "召し上がりました。"], x: 2, c: ["いただきました", "お飲みになりました", "召し上がられました"], e: "お茶を飲んだのは自分です。謙譲語の「いただく」を使います。" },
    { w: "友だちのお母さん（電話）", m: "子ども", s: ["田中くんは", "おりますか。"], x: 1, c: ["いらっしゃいますか", "まいりますか", "ございますか"], e: "相手の家の人のことをたずねるときは、尊敬語の「いらっしゃる」を使います。「おる」は自分側に使う謙譲語です。" },
    { w: "先生", m: "生徒", s: ["お客様が", "お見えになられました。"], x: 1, c: ["お見えになりました", "お見えしました", "見えられました"], e: "「お見えになる」だけで十分な尊敬語です。「られる」を重ねると二重敬語になります。" },
    { w: "先生", m: "生徒", s: ["先生、", "どうぞ", "お座りしてください。"], x: 2, c: ["お座りください", "お座りいたしてください", "座られてください"], e: "「お〜する」は謙譲語の形なので、相手には使いません。「お座りください」と言います。" },
    { w: "先生", m: "生徒", s: ["私は", "先生から", "お手紙を", "くださいました。"], x: 3, c: ["いただきました", "さしあげました", "くれました"], e: "自分がもらったときは、謙譲語の「いただく」を使います。「くださる」は相手がくれたときの尊敬語です。" },
    { w: "先生", m: "生徒", s: ["私たちは", "先生に", "記念品を", "くださいました。"], x: 3, c: ["さしあげました", "いただきました", "くれました"], e: "自分たちが先生にあげたので、謙譲語の「さしあげる」を使います。" },
    { w: "先生", m: "生徒", s: ["先生、", "母が", "先生にお会いになりたいと", "言っています。"], x: 2, c: ["お目にかかりたいと", "お会いになられたいと", "会われたいと"], e: "会いたいのは自分の母です。先生に会うことは、謙譲語の「お目にかかる」で言います。" },
    { w: "お客様", m: "店の人", s: ["お客様、", "こちらの品を", "拝見してください。"], x: 2, c: ["ご覧ください", "お見しください", "拝見なさってください"], e: "品物を見るのはお客様なので、尊敬語の「ご覧ください」を使います。「拝見する」は自分が見るときの言葉です。" },
    // v1.47.0 で追加
    { w: "先生", m: "生徒", s: ["先生、", "このペンを", "お使いしてください。"], x: 2, c: ["お使いください", "お使いいたしてください", "使われてください"], e: "「お〜する」は自分がするときの謙譲語の形です。相手にすすめるときは「お使いください」と言います。" },
    { w: "お客様", m: "店の人", s: ["お客様、", "どうぞ", "いただいてください。"], x: 2, c: ["召し上がってください", "お食べしてください", "いただかれてください"], e: "「いただく」は自分が食べるときの謙譲語です。お客様が食べるときは、尊敬語の「召し上がる」を使います。" },
    { w: "先生", m: "生徒", s: ["さきほど", "先生が", "申された", "とおりです。"], x: 2, c: ["おっしゃった", "申し上げた", "お言いになった"], e: "「申す」は自分が言うときの謙譲語なので、「れる」をつけても尊敬語にはなりません。先生が言うときは「おっしゃる」です。" },
    { w: "校長先生", m: "生徒", s: ["校長先生は", "毎朝", "何時に", "参られますか。"], x: 3, c: ["いらっしゃいますか", "うかがわれますか", "お参りしますか"], e: "「参る」は自分が行く・来るときの謙譲語です。校長先生が来るときは「いらっしゃる」を使います。" },
    { w: "取引先の人（電話）", m: "会社の人", s: ["申し訳ありません。", "社長の田中は", "ただいま", "外出なさっています。"], x: 3, c: ["外出しております", "外出されています", "ご外出になっています"], e: "外の人と話すときは、自分の会社の人の動作に尊敬語を使いません。「外出しております」と言います。" },
    { w: "先生", m: "生徒", s: ["先生は", "この本を", "もう", "拝読しましたか。"], x: 3, c: ["お読みになりましたか", "拝読なさいましたか", "読まさせましたか"], e: "「拝読する」は自分が読むときの謙譲語です。先生が読むときは「お読みになる」を使います。" },
    { w: "先生", m: "生徒", s: ["先生、", "私の作文を", "お見になってください。"], x: 2, c: ["ご覧になってください", "お見しください", "拝見なさってください"], e: "「見る」の尊敬語は「ご覧になる」です。「お見になる」という言い方はしません。" },
    { w: "先生", m: "生徒", s: ["先生は", "コーヒーを", "お飲みになられますか。"], x: 2, c: ["お飲みになりますか", "お飲みしますか", "飲まれになりますか"], e: "「お〜になる」と「れる・られる」を重ねた二重敬語です。「お飲みになりますか」だけで十分ていねいです。" },
    { w: "お客様", m: "店の人", s: ["こちらが", "ご注文の", "コーヒーに", "なります。"], x: 3, c: ["でございます", "になられます", "でいらっしゃいます"], e: "「〜になります」は、何かが別のものに変わるときの言い方です。品物を出すときは「〜でございます」と言います。" },
    { w: "近所の人", m: "子ども", s: ["母は", "今", "出かけて", "いらっしゃいます。"], x: 3, c: ["おります", "ございます", "おいでです"], e: "外の人に話すときは、自分の家族に尊敬語を使いません。「出かけております」と言います。" },
    { w: "先生", m: "生徒", s: ["先生、", "お荷物を", "お持ちになりましょうか。"], x: 2, c: ["お持ちしましょうか", "お持ちになられましょうか", "持たれましょうか"], e: "荷物を持つのは自分なので、謙譲語の「お持ちする」を使います。" },
    { w: "先生", m: "生徒", s: ["先生から", "いただいた", "お手紙を", "拝見なさいました。"], x: 3, c: ["拝読しました", "お読みになりました", "読まれました"], e: "手紙を読んだのは自分です。謙譲語の「拝読する」に、尊敬語の「なさる」をまぜてはいけません。" },
    { w: "先生", m: "生徒", s: ["先生は", "日曜日に", "何を", "いたしますか。"], x: 3, c: ["なさいますか", "申しますか", "おしますか"], e: "「いたす」は自分がするときの謙譲語です。先生がするときは、尊敬語の「なさる」を使います。" },
    { w: "先生", m: "生徒", s: ["私は", "毎朝", "ジョギングを", "なさっています。"], x: 3, c: ["しております", "なさられています", "されています"], e: "自分の動作に、尊敬語の「なさる」や「される」は使いません。「しております」と言います。" },
    { w: "お客様", m: "店の人", s: ["お客様、", "こちらに", "お名前を", "書いてもらえますか。"], x: 3, c: ["お書きいただけますか", "お書きしてもらえますか", "書かれてもらえますか"], e: "お客様にたのむときは「お〜いただけますか」とていねいに言います。「〜してもらえますか」は友だちへの言い方です。" },
    { w: "先生", m: "生徒", s: ["先生、", "ぼくの", "お父さんが", "よろしくと言っていました。"], x: 2, c: ["父が", "お父様が", "父上が"], e: "外の人に自分の家族のことを話すときは、「お父さん」ではなく「父」と言います。" },
    { w: "先生", m: "生徒", s: ["先生の", "お母さんは", "お元気ですか。"], x: 1, c: ["お母様は", "母は", "おふくろは"], e: "先生の家族のことは、「お母様」とていねいに言います。" },
    { w: "先生", m: "生徒", s: ["その件は", "私も", "ご存じです。"], x: 2, c: ["存じております", "ご存じでいらっしゃいます", "知っておられます"], e: "「ご存じ」は相手が知っているときの尊敬語です。自分が知っているときは、謙譲語の「存じる」を使います。" },
    { w: "お客様", m: "旅館の人", s: ["お客様が", "お着きしたら", "お知らせします。"], x: 1, c: ["お着きになったら", "お着きいたしたら", "着かれになったら"], e: "着くのはお客様なので、「お〜する」（謙譲語）ではなく「お〜になる」（尊敬語）を使います。" },
    { w: "先生", m: "生徒", s: ["私が", "先生を", "駅まで", "お送りになります。"], x: 3, c: ["お送りします", "お送りになられます", "送られます"], e: "送るのは自分なので、謙譲語の「お送りする」を使います。" },
    { w: "先生", m: "生徒", s: ["先生は", "そのニュースを", "お聞きしましたか。"], x: 2, c: ["お聞きになりましたか", "うかがいましたか", "お聞きいたしましたか"], e: "ニュースを聞いたのは先生です。相手の動作には「お〜になる」を使います。" },
    { w: "先生", m: "生徒", s: ["先生、", "どうぞ", "拝借してください。"], x: 2, c: ["お使いください", "拝借なさってください", "お借りしてください"], e: "「拝借する」は自分が借りるときの謙譲語です。相手には「お使いください」とすすめます。" },
    { w: "先生", m: "生徒", s: ["先生から", "お土産を", "さしあげました。"], x: 2, c: ["いただきました", "くださいました", "もらわれました"], e: "お土産をもらったのは自分なので、謙譲語の「いただく」を使います。「さしあげる」は自分があげるときの言葉です。" },
    { w: "友だち", m: "生徒", s: ["先生が", "私に", "辞書を", "いただきました。"], x: 3, c: ["くださいました", "さしあげました", "くれました"], e: "先生が自分にくれたときは、尊敬語の「くださる」を使います。「いただく」は自分がもらうときの謙譲語です。" },
    { w: "社長", m: "社員", s: ["社長、", "会議の資料は", "ご覧になられましたか。"], x: 2, c: ["ご覧になりましたか", "拝見しましたか", "ご覧しましたか"], e: "「ご覧になる」に「られる」を重ねた二重敬語です。「ご覧になりましたか」で十分です。" },
    { w: "お客様", m: "店の人", s: ["ご注文は", "以上で", "よろしかったでしょうか。"], x: 2, c: ["よろしいでしょうか", "よろしゅうございましたか", "よろしかったですか"], e: "今たしかめていることなので、過去の形の「よろしかった」ではなく「よろしいでしょうか」と言います。" },
    { w: "お客様", m: "店の人", s: ["お客様が", "ご利用できる", "部屋は", "こちらです。"], x: 1, c: ["ご利用になれる", "ご利用される", "ご利用いたせる"], e: "「ご〜できる」は、謙譲語の「ご〜する」からできた形なので、お客様には使いません。「ご利用になれる」と言います。" },
    { w: "先生", m: "生徒", s: ["先生、", "このプリントを", "拝見になりますか。"], x: 2, c: ["ご覧になりますか", "拝見しますか", "お見しになりますか"], e: "謙譲語の「拝見する」と、尊敬語の「〜になる」がまざっています。先生が見るときは「ご覧になる」です。" },
    { w: "先生（手紙）", m: "生徒", s: ["先生には", "お変わりなく", "お過ごしいたしていますか。"], x: 2, c: ["お過ごしでしょうか", "お過ごしされていますか", "過ごしておりますか"], e: "過ごしているのは先生なので、謙譲語の「いたす」は使いません。「お過ごしでしょうか」と言います。" },
    { w: "お客様", m: "店の人", s: ["お客様、", "こちらの席に", "おかけしてください。"], x: 2, c: ["おかけください", "おかけいたしてください", "かけられてください"], e: "「おかけする」は謙譲語の形です。お客様に座ってもらうときは「おかけください」と言います。" },
    { w: "家に来たお客様", m: "子ども", s: ["どうぞ", "お上がりしてください。"], x: 1, c: ["お上がりください", "お上がりいたしてください", "上がられてください"], e: "「お〜する」は自分がするときの謙譲語の形です。お客様には「お上がりください」と言います。" },
    { w: "先生", m: "生徒", s: ["先生が", "ご説明した", "内容を", "ノートに書きました。"], x: 1, c: ["ご説明になった", "ご説明いたした", "ご説明申し上げた"], e: "説明したのは先生なので、「ご〜する」ではなく「ご〜になる」を使います。" },
    { w: "先生", m: "生徒", s: ["先生は", "いつ", "ご出発いたしますか。"], x: 2, c: ["ご出発になりますか", "出発いたしますか", "ご出発申し上げますか"], e: "「いたす」は自分の動作に使う謙譲語です。先生が出発するときは「ご出発になる」を使います。" },
    { w: "お客様", m: "店の人", s: ["お客様、", "傘を", "お忘れしないように", "ご注意ください。"], x: 2, c: ["お忘れにならないように", "お忘れいたさないように", "忘れさせないように"], e: "忘れるかもしれないのはお客様です。相手の動作なので、「お〜になる」を使います。" },
    { w: "先生", m: "生徒", s: ["私の祖父は", "去年", "お亡くなりになりました。"], x: 2, c: ["亡くなりました", "お亡くなりになられました", "逝去されました"], e: "外の人に自分の家族のことを話すときは尊敬語を使わず、「亡くなりました」と言います。" },
    { w: "お客様", m: "駅員", s: ["お客様、", "危ないので", "白線の内側に", "下がってもらえますか。"], x: 3, c: ["お下がりください", "お下がりしてください", "下がられてください"], e: "お客様に何かをしてほしいときは「お〜ください」とていねいに言います。「〜てもらえますか」は友だちへの言い方です。" },
    { w: "先生", m: "生徒", s: ["先生は", "どちらに", "お住まいしていますか。"], x: 2, c: ["お住まいですか", "お住みしていますか", "お住まいいたしていますか"], e: "住んでいるのは先生です。「お住まいですか」と、尊敬の形でたずねます。" },
    { w: "先生", m: "生徒", s: ["先生の", "お考えを", "お聞かせしてください。"], x: 2, c: ["お聞かせください", "お聞かせいたしてください", "聞かされてください"], e: "話すのは先生です。「お〜する」は使わず、「お聞かせください」とたのみます。" },
    { w: "校長先生", m: "生徒", s: ["お客様が", "お見えになりましたので", "私が", "ご案内なさいます。"], x: 3, c: ["ご案内します", "ご案内になります", "案内されます"], e: "案内するのは自分です。自分の動作には、謙譲語の「ご案内する」を使います。" },
    { w: "部活のコーチ", m: "部員", s: ["コーチ、", "このフォームを", "見てもらっても", "いいですか。"], x: 2, c: ["見ていただいても", "拝見していただいても", "ご覧していただいても"], e: "目上の人にたのむときは、「〜てもらう」ではなく「〜ていただく」を使います。" },
    { w: "クラスのみんな", m: "生徒", s: ["担任の先生が", "教室に", "参りました。"], x: 2, c: ["いらっしゃいました", "うかがいました", "参られました"], e: "クラスのみんなに話すときも、先生の動作には尊敬語を使います。先生が来るのは「いらっしゃる」です。" },
    { w: "保護者", m: "先生", s: ["わからないことがあれば、", "何でも", "お聞きしてください。"], x: 2, c: ["お聞きください", "お聞きいたしてください", "聞かれてください"], e: "聞くのは保護者の方です。「お〜する」は謙譲語なので使わず、「お聞きください」と言います。" },
    { w: "先生", m: "生徒", s: ["先生は", "毎晩", "何時に", "お休みしますか。"], x: 3, c: ["お休みになりますか", "お休みいたしますか", "休まさせますか"], e: "休むのは先生なので、尊敬語の「お休みになる」を使います。" },
    { w: "先生", m: "生徒", s: ["私が", "先生に", "お茶を", "お入れになります。"], x: 3, c: ["お入れします", "お入れになられます", "入れさせます"], e: "お茶を入れるのは自分なので、謙譲語の「お入れする」を使います。" },
    { w: "友だちのお父さん", m: "子ども", s: ["お母さんに", "よろしく", "お伝えしてください。"], x: 2, c: ["お伝えください", "お伝えいたしてください", "伝えられてください"], e: "伝えるのは相手です。相手にたのむときは「お伝えください」と言います。" },
    { w: "先生", m: "生徒", s: ["先生の", "ご意見を", "参考に", "させてもらいます。"], x: 3, c: ["させていただきます", "させてくださいます", "していただかれます"], e: "目上の人に対して自分がするときは、「〜させていただきます」とへりくだって言います。" },
    { w: "お客様", m: "店の人", s: ["お客様、", "お飲み物は", "何に", "いたしますか。"], x: 3, c: ["なさいますか", "申しますか", "いたされますか"], e: "選ぶのはお客様です。「いたす」は謙譲語なので、尊敬語の「なさる」を使います。" },
    { w: "教頭先生", m: "生徒", s: ["担任の先生が", "そう", "申していました。"], x: 2, c: ["おっしゃっていました", "申されていました", "お言いしていました"], e: "学校の中では、担任の先生も目上の人です。先生の「言う」は尊敬語の「おっしゃる」を使います。" },
    { w: "お客様", m: "店の人", s: ["お客様、", "おつりを", "お返しになります。"], x: 2, c: ["お返しします", "お返しになられます", "返されます"], e: "おつりを返すのは店の人（自分）です。謙譲語の「お返しする」を使います。" },
    { w: "先生", m: "生徒", s: ["先生、", "体育館に", "お越ししてください。"], x: 2, c: ["お越しください", "お越しいたしてください", "越されてください"], e: "来てもらうのは先生なので、「お越しください」とたのみます。「お〜する」は使いません。" },
    { w: "お客様", m: "店の人", s: ["順番に", "お客様の", "お名前を", "お呼びになります。"], x: 3, c: ["お呼びします", "お呼びになられます", "呼ばれます"], e: "名前を呼ぶのは店の人（自分）です。謙譲語の「お呼びする」を使います。" }
  ];
  const KG_N = 10;
  let Q = null;
  function keigoIntro() {
    const g = G2();
    return `<div class="gm kg-intro">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="もどる">${BACK}</button><div><div class="k en sub gm-kick">KEIGO</div><div class="gm-ttl">敬語のまちがい探し</div></div></div>
      ${IMG.hakase ? '<div class="kg-hero"><img class="kg-hk" src="img/games/hakase.webp" alt="" width="512" height="512"></div>' : ""}
      <div class="card gm-rules"><div class="gm-rules-h">遊び方</div>
        <div>だれに向かって話しているか（場面）と、1つの文が出ます。文の中に、まちがった敬語が<b>1つだけ</b>まざっています。</div>
        <div>まちがっている部分を<b>タップして見つけます</b>。見つけたら、正しい言い方を3つの中から選んで直します。</div>
        <div>見つけまちがい・直しまちがいをすると、上の<b class="gold">品位</b>の灯が1つ消えます。5つ全部消えたら終わりです。</div>
        <div>${KG_N}問。答えたあとに、なぜまちがいかの説明が出ます。自己ベスト ${g.keigo.best ? `<b class="gold">${g.keigo.best} / ${KG_N}</b>` : "まだなし"}</div></div>
      <button class="btn" id="qStart"><span class="sheen"></span>はじめる</button>
    </div>`;
  }
  function keigoPlayHTML() {
    return `<div class="gm kg">
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="やめる">${X}</button><div class="kg-lamps" id="qL" aria-label="品位"></div><span class="kg-prog" id="qP"></span></div>
      <div class="kg-scene" id="qS"></div>
      <div class="kg-sent" id="qT"></div>
      <div class="kg-step" id="qStep"></div>
      <div class="kg-cs" id="qC"></div>
      <div class="kg-ex" id="qE"></div>
      <div class="kg-foot" id="qF"></div>
      ${IMG.hakase ? '<img class="kg-hk-s" id="qH" src="img/games/hakase.webp" alt="" width="512" height="512">' : ""}
      <div class="kg-bub" id="qB">無礼であるぞ</div>
    </div>`;
  }
  function kgLamps() { $("#qL", Q.root).innerHTML = `<span>品位</span>` + Array.from({ length: 5 }, (_, i) => `<i class="${i < Q.life ? "" : "off"}"></i>`).join(""); }
  function kgNext() {
    if (Q.i >= Q.list.length || Q.life <= 0) return kgOver();
    const it = Q.list[Q.i]; Q.cur = it; Q.phase = "find"; Q.bad = false;
    $("#qP", Q.root).textContent = `${Q.i + 1} / ${Q.list.length}`;
    $("#qS", Q.root).innerHTML = `<div><span>相手</span><b>${esc(it.w)}</b></div><div><span>あなた</span><b>${esc(it.m)}</b></div>`;
    $("#qT", Q.root).innerHTML = it.s.map((t, i) => `<button class="kg-tk" data-i="${i}">${esc(t)}</button>`).join("");
    $("#qStep", Q.root).innerHTML = "まちがった敬語はどこ？　<b>タップして見つける</b>";
    $("#qC", Q.root).innerHTML = ""; $("#qE", Q.root).innerHTML = ""; $("#qF", Q.root).innerHTML = "";
    const tt = $("#qT", Q.root); tt.classList.remove("in"); void tt.offsetWidth; tt.classList.add("in");
    $$(".kg-tk", Q.root).forEach(b => b.onclick = () => kgFind(+b.dataset.i, b));
    kgHakase("");
  }
  function kgHakase(mood) { const h = $("#qH", Q.root); if (!h) return; h.src = `img/games/${mood === "frown" ? "hakase_angry" : "hakase"}.webp`; h.classList.remove("pop", "frown"); void h.offsetWidth; if (mood) h.classList.add(mood === "frown" ? "frown" : "pop"); const b = $("#qB", Q.root); if (b) { b.classList.toggle("on", mood === "frown"); clearTimeout(Q.bubT); if (mood === "frown") Q.bubT = setTimeout(() => b.classList.remove("on"), 1400); } }
  function kgLose(el) {
    Q.life--; Q.bad = true; kgLamps(); SFX.play("ng"); kgHakase("frown");
    if (el) { el.classList.add("shake"); setTimeout(() => el.classList.remove("shake"), 300); }
  }
  function kgFind(i, btn) {
    if (Q.phase !== "find") return;
    const it = Q.cur;
    if (i !== it.x) { btn.classList.add("miss"); kgLose(btn); if (Q.life <= 0) return kgShow(false); return; }
    Q.phase = "fix"; SFX.play("pick"); btn.classList.add("hit");
    $$(".kg-tk", Q.root).forEach(b => b.disabled = true);
    $("#qStep", Q.root).innerHTML = `見つけた。「<b>${esc(it.s[it.x])}</b>」を正しく直すと？`;
    const order = shuffle([0, 1, 2]);
    $("#qC", Q.root).innerHTML = order.map((k, j) => `<button class="kg-c" data-k="${k}"><span class="lt">${"ABC"[j]}</span>${esc(it.c[k])}</button>`).join("");
    $$(".kg-c", Q.root).forEach(b => { b.addEventListener("pointerdown", () => SFX.play("tap"), { passive: true }); b.onclick = () => kgFix(+b.dataset.k, b); });
  }
  function kgFix(k, btn) {
    if (Q.phase !== "fix") return;
    if (k !== 0) { btn.classList.add("ng"); kgLose(btn); }
    kgShow(k === 0, btn);
  }
  function kgShow(ok) {
    Q.phase = "done";
    const it = Q.cur, clean = ok && !Q.bad;
    $$(".kg-c", Q.root).forEach(b => { b.disabled = true; if (b.dataset.k === "0") b.classList.add("ok"); });
    const hit = $(`.kg-tk[data-i="${it.x}"]`, Q.root); if (hit) { hit.classList.add("hit", "fixed"); hit.innerHTML = `<s>${esc(it.s[it.x])}</s><b>${esc(it.c[0])}</b>`; }
    if (clean) { Q.score++; SFX.play("combo", 1); kgHakase("pop"); } else { Q.wrong.push(it); G2().keigo.miss[it.s.join("")] = (G2().keigo.miss[it.s.join("")] || 0) + 1; }
    $("#qE", Q.root).innerHTML = `<div class="kg-ex-h ${clean ? "ok" : "ng"}">${clean ? "正しい" : "正しくは"}　${esc(it.c[0])}</div><div>${esc(it.e)}</div>`;
    Q.i++;
    const last = Q.i >= Q.list.length || Q.life <= 0;
    $("#qF", Q.root).innerHTML = `<button class="btn" id="qN"><span class="sheen"></span>${last ? "結果を見る" : "つぎの問題"}</button>`;
    $("#qN", Q.root).onclick = kgNext; BR.bindPress && BR.bindPress(Q.root);
    // 説明が暦博士の絵にかくれないよう、絵より上に来るまでスクロール
    const f = $("#qF", Q.root).getBoundingClientRect(), lim = innerHeight - 235;
    if (f.bottom > lim) scrollBy({ top: f.bottom - lim, behavior: "smooth" });
  }
  function kgOver() {
    const g = G2(), b = g.keigo.best, newBest = Q.score > b;
    g.keigo.plays++; if (newBest) g.keigo.best = Q.score;
    Store.save(); Store.log("game", { g: "keigo", score: Q.score, n: Q.list.length, life: Q.life });
    SFX.play(newBest ? "fanfare" : "chord");
    Q.root.classList.add("over");
    const res = document.createElement("div"); res.className = "gm-res";
    res.innerHTML = `<div class="gm-res-in"><div class="k en gm-kick">${Q.life > 0 ? "CLEAR" : "GAME OVER"}</div>
      <div class="gm-res-score num">${Q.score}<small>/${Q.list.length}</small></div>
      ${newBest && Q.score ? '<div class="gm-newbest">自己ベスト更新</div>' : `<div class="gm-res-sub">自己ベスト ${Math.max(b, Q.score)} / ${Q.list.length}</div>`}
      ${Q.wrong.length ? `<div class="gm-res-list"><div class="k">まちがえた敬語</div>${Q.wrong.map(it => `<div><span><s>${esc(it.s[it.x])}</s></span><small class="ok">${esc(it.c[0])}</small></div>`).join("")}</div>` : ""}
      <div class="gm-res-btns"><button class="btn dark" id="qBack">ゲーム一覧</button><button class="btn" id="qAgain"><span class="sheen"></span>もう一度</button></div></div>`;
    Q.root.appendChild(res);
    $("#qBack", res).onclick = () => BR.go("games");
    $("#qAgain", res).onclick = () => kgStart(Q.root.parentElement);
    BR.bindPress && BR.bindPress(res);
  }
  function kgStart(screen) {
    const miss = G2().keigo.miss, all = shuffle(KG.slice()), weak = all.filter(it => miss[it.s.join("")]).slice(0, 4);
    Q = { list: shuffle(weak.concat(all.filter(it => !weak.includes(it)).slice(0, KG_N - weak.length))), i: 0, life: 5, score: 0, wrong: [] };
    screen.innerHTML = keigoPlayHTML(); window.scrollTo(0, 0); Q.root = screen.firstElementChild; // v1.48.4 始めたら一番上へ
    $("#gx", Q.root).onclick = () => BR.go("games");
    kgLamps(); kgNext();
  }

  /* ---------- 画面の登録 ---------- */
  function register() {
    if (!window.BR || !BR.SCREENS) return;
    if (!$("#gmBg")) { const bg = document.createElement("div"); bg.id = "gmBg"; bg.setAttribute("aria-hidden", "true"); bg.innerHTML = "<i></i>"; document.body.insertBefore(bg, document.body.firstChild); }
    BR.SCREENS.games = {
      html: () => `<div class="gm-hub">${hubHTML()}</div>`,
      bind(r) {
        $("#gVerb", r).onclick = () => { SFX.play("pick"); BR.go("verb"); };
        $("#gEmaki", r).onclick = () => { SFX.play("pick"); BR.go("emaki"); };
        $("#gPagoda", r).onclick = () => { SFX.play("pick"); BR.go("pagoda"); };
        $("#gKakita", r).onclick = () => { SFX.play("pick"); BR.go("kakita"); };
        $("#gKeigo", r).onclick = () => { SFX.play("pick"); BR.go("keigo"); };
        window.Games2 && Games2.bindHub(r); window.Games3 && Games3.bindHub(r);
      }
    };
    BR.SCREENS.verb = {
      html: () => verbIntro(),
      bind(r) {
        $("#gx", r).onclick = () => BR.go("games", null, { back: true });
        $("#vStart", r).onclick = () => { SFX.unlock && SFX.unlock(); verbStart(r); };
      }
    };
    BR.SCREENS.pagoda = {
      html: () => pagodaIntro(),
      bind(r) { $("#gx", r).onclick = () => BR.go("games", null, { back: true }); $$("[data-pg]", r).forEach(b => b.onclick = () => { SFX.play("pick"); pgStart(r, b.dataset.pg); }); }
    };
    BR.SCREENS.kakita = {
      html: () => kakitaIntro(),
      bind(r) { $("#gx", r).onclick = () => BR.go("games", null, { back: true }); $$("[data-kt]", r).forEach(b => b.onclick = () => { SFX.play("pick"); ktStart(r, b.dataset.kt); }); }
    };
    BR.SCREENS.keigo = {
      html: () => keigoIntro(),
      bind(r) { $("#gx", r).onclick = () => BR.go("games", null, { back: true }); $("#qStart", r).onclick = () => { SFX.play("pick"); kgStart(r); }; }
    };
    BR.SCREENS.emaki = {
      html: () => emakiPick(),
      bind(r) {
        $("#gx", r).onclick = () => BR.go("games", null, { back: true });
        $$("[data-era]", r).forEach(b => b.onclick = () => { SFX.play("pick"); emStart(r, b.dataset.era); });
      }
    };
  }
  register();
  window.Games = { VERBS, EV, ERAS, KG, vType, pgPool, ktPool, get P() { return P; }, get K() { return K; }, get Q() { return Q; }, pgAnswer: i => pgAnswer(i, document.querySelector(`.pg-c[data-i="${i}"]`)), ktOk: () => ktOk(), kgFind: i => kgFind(i, document.querySelector(`.kg-tk[data-i="${i}"]`)), kgFix: k => kgFix(k, document.querySelector(`.kg-c[data-k="${k}"]`)), kgNext: () => kgNext(), get V() { return V; }, get E() { return E; }, key: ch => vKey(ch), hint: () => vHint(), pass: () => vPass(), end: () => V && !V.over && vOver(), reveal: () => emReveal(), order: idx => { E.cards = idx.map(i => E.cards[i]); emPlace(); } };
})();
