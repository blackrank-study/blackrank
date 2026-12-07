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
    ["set", "set", "set", "置く・決める"], ["shut", "shut", "shut", "閉める"], ["cost", "cost", "cost", "（お金が）かかる"]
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
    { y: 1973, n: "石油危機", h: "トイレットペーパー騒動", w: ["中東戦争から"], d: "石油の値段が上がり、高度経済成長が終わる", e: "kn" }
  ];
  const ERAS = [
    { id: "ko", nm: "古代", ds: "奴国の金印〜壇ノ浦", img: "era_ko" },
    { id: "chu", nm: "中世", ds: "鎌倉〜戦国・関ヶ原", img: "era_chu" },
    { id: "kin", nm: "近世", ds: "江戸幕府〜大政奉還", img: "era_kin" },
    { id: "kn", nm: "近代・現代", ds: "明治維新〜石油危機", img: "era_kn" },
    { id: "all", nm: "全時代", ds: "時代をまたいで並べる", img: "heijo" }
  ];
  const ROUNDS = 5, PER = 4;
  const KN = ["〇", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

  /* ---------- ハブ ---------- */
  function hubHTML() {
    const g = G(), eb = Math.max(0, ...Object.values(g.emaki.best));
    const lock = (nm, ds) => `<div class="gm-item lock"><div class="gm-ico">${LK}</div><div class="grow"><div class="nm">${nm}</div><div class="ds">${ds}</div></div><span class="gm-soon">つぎのアップデート</span></div>`;
    return `<div class="gm-banner"><div class="k en">GAMES ・ 遊んで覚える</div><div class="gm-banner-t">勉強ゲーム</div><div class="gm-banner-s">真夜中の平城京で、遊びながら覚える</div></div>
      <button class="gm-item" id="gVerb"><div class="gm-ico eng">${SW}</div><div class="grow"><div class="nm">不規則動詞の活用練習</div><div class="ds">go → went → gone のような、不規則に変わる動詞の過去形と過去分詞を覚えるゲーム。中学で習う${VERBS.length}語</div></div><div class="gm-best"><span>最高</span><b class="num">${fmt(g.verb.best)}</b></div></button>
      <button class="gm-item" id="gEmaki"><div class="gm-ico soc">${SC}</div><div class="grow"><div class="nm">年表ならべ</div><div class="ds">歴史の出来事を古い順に並べて、時代の流れを覚えるゲーム。カードの裏に年号と、だれの出来事かが書いてある</div></div><div class="gm-best"><span>最高</span><b class="num">${eb}<small>/${ROUNDS * PER}</small></b></div></button>
      <div class="sec-title"><b>SOON</b><span>準備中</span></div>
      ${lock("五重塔のぼり", "全教科の問題で塔をのぼる")}${lock("書き取りタイムアタック", "漢検4級の字を時間内に")}${lock("無礼者を探せ", "まちがった敬語を見つけて直す")}`;
  }
  const SW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20L18 6"/><path d="M14 4l6 6"/><path d="M6 14l4 4"/></svg>';
  const SC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="3" width="12" height="18" rx="1.5"/><path d="M3 5v14M21 5v14M9 8h6M9 12h6M9 16h4"/></svg>';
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
      <div class="gm-top"><button class="gm-x" id="gx" aria-label="やめる">${X}</button><div class="vb-bar" aria-hidden="true"><i><b class="vb-ember"></b></i></div><span class="vb-sec">60</span></div>
      <div class="vb-head"><div><div class="k en gm-kick">SCORE</div><div class="num vb-score">0</div></div><img class="vb-mm" src="img/games/tsukimaru_ken.webp" alt="" width="560" height="512"><div class="vb-combo"><div class="n">0</div><div class="k">連</div></div></div>
      <div class="vb-card" id="vCard"></div>
      <div class="vb-hints"><button class="vb-hb" id="vHint">もう1文字<small>連が半分</small></button><button class="vb-hb" id="vType">変わり方を見る<small id="vTypeS">A-B-C など</small></button></div>
      <div class="vb-log" id="vLog"></div>
      <div class="vb-kb" id="vKb">${["qwertyuiop", "asdfghjkl", "_zxcvbnm<"].map(r => `<div class="vb-kr">${[...r].map(c => c === "_" ? '<button class="vb-k w" data-k="pass">パス</button>' : c === "<" ? '<button class="vb-k w" data-k="bs" aria-label="1文字もどす">もどす</button>' : `<button class="vb-k" data-k="${c}">${c}</button>`).join("")}</div>`).join("")}</div>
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
    screen.innerHTML = verbPlayHTML();
    const root = screen.firstElementChild;
    V = { root, list: verbOrder(), idx: 0, score: 0, combo: 0, cleared: 0, hints: 0, wrongKeys: 0, done: [], missed: new Set(), good: new Set(), log: [], dur: 60000, over: false, lockT: 0 };
    $("#gx", root).onclick = () => { vStop(); BR.go("games"); };
    $$(".vb-k", root).forEach(b => {
      b.addEventListener("pointerdown", e => { e.preventDefault(); b.classList.add("press"); vKey(b.dataset.k); });
      ["pointerup", "pointerleave", "pointercancel"].forEach(ev => b.addEventListener(ev, () => b.classList.remove("press")));
    });
    $("#vHint", root).onclick = vHint;
    $("#vType", root).onclick = vShowType;
    V.onKey = e => { if (!alive(root)) return vStop(); const k = e.key.toLowerCase(); if (/^[a-z]$/.test(k)) { e.preventDefault(); vKey(k); } else if (k === "enter") vPass(); };
    // はじめる前に 3・2・1
    const cnt = $("#vCount", root); let n = 3;
    V.lockT = 1;
    const step = () => {
      if (!alive(root)) return;
      if (n === 0) { cnt.remove(); V.lockT = 0; V.end = performance.now() + V.dur; document.addEventListener("keydown", V.onKey); vNext(); V.raf = requestAnimationFrame(vTick); return; }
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
      <div class="em-how"><div class="gm-rules-h">遊び方</div><div>歴史の出来事が書かれたカードが4枚出ます。古い出来事が上になるように、カードを指で動かして並べかえます。</div><div>並べたら「確定して裏返す」を押します。カードの裏には年号と、だれの出来事か（だれとだれの戦いか）が書いてあります。合っていれば緑の「正」、位置がちがえば朱の「逆」が押され、正しい順に並びなおします。</div><div>これを${ROUNDS}回くり返して1回の遊びです（全部で${ROUNDS * PER}枚）。まず時代を選んでください。</div></div>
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
      setTimeout(() => {
        if (!alive(E.root)) return;
        c.el.classList.add("flip", c.ok ? "ok" : "ng");
        $(".em-mk", c.el).textContent = c.ok ? "正" : "逆";
        SFX.play(c.ok ? "ord" : "tap", i + 2);
      }, 150 + i * 300);
    });
    const tEnd = 150 + E.cards.length * 300 + 350;
    setTimeout(() => {
      if (!alive(E.root)) return;
      const perfect = ok === E.cards.length;
      if (!perfect) { E.cards = right; emPlace(); SFX.play("whoosh"); }
      setTimeout(() => {
        if (!alive(E.root)) return;
        emGaps();
        E.score += ok; E.log.push({ cards: right, ok });
        right.forEach(c => { const m = G().emaki.miss; if (!c.ok) m[c.n] = (m[c.n] || 0) + 1; else if (m[c.n]) { m[c.n]--; if (!m[c.n]) delete m[c.n]; } });
        if (perfect) { SFX.play("ordDone"); const r = $("#eStage", E.root).getBoundingClientRect(); BR.sparks && BR.sparks(r.left + r.width / 2, r.top + 40, "var(--gold)", 22); }
        $("#eInst", E.root).innerHTML = perfect ? '<b class="gold">4枚とも正しい</b>　年と「だれの」を読んでおこう' : `<b>${ok} / ${E.cards.length}</b>　朱色のカードが正しい場所へ動いた`;
        const last = E.round + 1 >= ROUNDS;
        $("#eFoot", E.root).innerHTML = `<button class="btn" id="eNext"><span class="sheen"></span>${last ? "結果を見る" : "つぎの4枚"}</button>`;
        $("#eNext", E.root).onclick = () => { if (last) emOver(); else { E.round++; emRound(); } };
        BR.bindPress && BR.bindPress(E.root);
      }, perfect ? 100 : 520);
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
    screen.innerHTML = emakiPlayHTML();
    E.root = screen.firstElementChild;
    $("#gx", E.root).onclick = () => BR.go("emaki");
    emRound();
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
        $$(".gm-item.lock", r).forEach(b => b.onclick = () => { SFX.play("glitch"); BR.toast && BR.toast("つぎのアップデートで遊べます"); });
      }
    };
    BR.SCREENS.verb = {
      html: () => verbIntro(),
      bind(r) {
        $("#gx", r).onclick = () => BR.go("games", null, { back: true });
        $("#vStart", r).onclick = () => { SFX.unlock && SFX.unlock(); verbStart(r); };
      }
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
  window.Games = { VERBS, EV, ERAS, vType, get V() { return V; }, get E() { return E; }, key: ch => vKey(ch), hint: () => vHint(), pass: () => vPass(), end: () => V && !V.over && vOver(), reveal: () => emReveal(), order: idx => { E.cards = idx.map(i => E.cards[i]); emPlace(); } };
})();
