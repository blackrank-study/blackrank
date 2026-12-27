/* 元素パズル。玉の「手」を全部つなぐと分子ができる。はじめにチュートリアル、そのあとレッスン4つ（UNITS）
   前半は問題のデータ（ATOMS 玉、SUBS 物質、UNITS 単元と問題）、後半は画面と判定。見た目は css/g-genso.css（.gz の中だけに効く） */
(function () {
  const ATOMS = {
    // name 名前・ball 玉の絵の番号・hands 手の数・r 玉の半径・dark 文字を黒くする
    H: { name: "水素", ball: 0, hands: 1, r: 25, dark: 1 },
    O: { name: "酸素", ball: 3, hands: 2, r: 36 },
    C: { name: "炭素", ball: 1, hands: 4, r: 37 },
    N: { name: "窒素", ball: 2, hands: 3, r: 36 },
    Cl: { name: "塩素", ball: 7, hands: 1, r: 37 },
    // ここから下は、分子をつくらない物質の玉（反応式とカードだけで使う）
    Mg: { name: "マグネシウム", ball: 5, r: 37, dark: 1 },
    Cu: { name: "銅", ball: 9, r: 36 },
    Ag: { name: "銀", ball: 10, r: 37, dark: 1 },
    Fe: { name: "鉄", ball: 8, r: 36 },
    S: { name: "硫黄", ball: 6, r: 36, dark: 1 }
  };

  /* shape は絵に使う形。pos は [元素, x, y]（結合の長さを1とする）、bonds は [玉, 玉, 線の数] */
  const deg = d => [Math.cos(d * Math.PI / 180), Math.sin(d * Math.PI / 180)];
  const WATER = [37.75, 142.25]; // 水の形：あいだの角が 104.5°
  /* 立体の形。v は中心から見た水素の向き（y は下が＋、z は手前が＋）。絵には、少しななめから見た向きで使う */
  const tilt = (v, yaw, pit) => v.map(([x, y, z]) => { const c = Math.cos(yaw), s = Math.sin(yaw), X = x * c + z * s, Z = -x * s + z * c, p = Math.cos(pit), q = Math.sin(pit); return [X, y * p - Z * q, y * q + Z * p]; });
  const around = (y, n) => [0, 1, 2].map(k => { const a = k * 2 * Math.PI / 3, r = Math.sqrt(1 - y * y); return [r * Math.cos(a), y, r * Math.sin(a)]; });
  const V3 = { CH4: [[0, -1, 0], ...around(1 / 3)], NH3: around(.373) };   // メタン 109.5°、アンモニア 約107°
  const YAW = -1.31, PIT = -.24;
  const pos3 = (el, id) => [[el, 0, 0, 0], ...tilt(V3[id], YAW, PIT).map(v => ["H", ...v])];
  const SUBS = {
    H2: {
      name: "水素", f: "H2", pos: [["H", -.5, 0], ["H", .5, 0]], bonds: [[0, 1, 1]],
      elems: "水素原子 2個",
      use: "燃料電池で動く車の燃料。",
      nature: "色もにおいもない。気体の中でいちばん軽い。",
      point: "亜鉛などの金属に、うすい塩酸を加えると発生する。水にとけにくいので、水上置換法で集める。火を近づけると音を立てて燃え、水ができる。"
    },
    O2: {
      name: "酸素", f: "O2", pos: [["O", -.5, 0], ["O", .5, 0]], bonds: [[0, 1, 2]],
      elems: "酸素原子 2個",
      use: "病院の酸素吸入。",
      nature: "色もにおいもない。ものを燃やすはたらきがある。空気のおよそ2割をしめる。",
      point: "二酸化マンガンに、うすい過酸化水素水を加えると発生する。水上置換法で集める。火のついた線香を入れると、炎を上げて燃える。",
      more: "光の線が2本あるのは、手を2本ずつつないでいるしるし。くわしくは高校で学びます。"
    },
    H2O: {
      name: "水", f: "H2O", pos: [["O", 0, 0], ["H", ...deg(WATER[0])], ["H", ...deg(WATER[1])]], bonds: [[0, 1, 1], [0, 2, 1]],
      elems: "水素原子 2個、酸素原子 1個",
      use: "飲み水、料理、発電など。",
      nature: "ふつうの気圧では、0℃で氷に、100℃で水蒸気に変わる。",
      point: "電気分解すると、陰極に水素、陽極に酸素が集まる。体積の比は、水素2に対して酸素1になる。",
      more: "まっすぐではなく、折れ線の形をしている。あいだの角は約104.5°。"
    },
    CO2: {
      name: "二酸化炭素", f: "CO2", pos: [["C", 0, 0], ["O", -1, 0], ["O", 1, 0]], bonds: [[0, 1, 2], [0, 2, 2]],
      elems: "炭素原子 1個、酸素原子 2個",
      use: "炭酸飲料のあわ、ドライアイス。",
      nature: "色もにおいもない。空気より密度が大きい。水に少しとけ、その水溶液は酸性になる。",
      point: "石灰石に、うすい塩酸を加えると発生する。下方置換法か水上置換法で集める。石灰水を白くにごらせる。",
      more: "炭素をまん中にした、まっすぐな形。水の折れ線とくらべてみよう。"
    },
    NH3: {
      name: "アンモニア", f: "NH3", pos: pos3("N", "NH3"), bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]],
      elems: "窒素原子 1個、水素原子 3個",
      use: "肥料の原料。",
      nature: "鼻をさすにおいがあり、有毒。空気より密度が小さい。水にとてもよくとけ、その水溶液はアルカリ性になる。",
      point: "塩化アンモニウムと水酸化カルシウムを混ぜて熱すると発生する。水にとけやすいので、上方置換法で集める。",
      more: "窒素を頂点にした、三角錐の形。あいだの角は約107°。"
    },
    CH4: {
      name: "メタン", f: "CH4", pos: pos3("C", "CH4"), bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]],
      elems: "炭素原子 1個、水素原子 4個",
      use: "家庭で使う都市ガスの、おもな成分。",
      nature: "色もにおいもない。空気より密度が小さい。よく燃える。",
      point: "燃えると、二酸化炭素と水ができる。炭素をふくむので、有機物のなかま。",
      more: "正四面体の形。4つの水素が、おたがいにいちばんはなれる向きに広がっている。あいだの角は約109.5°。"
    },
    N2: {
      name: "窒素", f: "N2", pos: [["N", -.5, 0], ["N", .5, 0]], bonds: [[0, 1, 3]],
      elems: "窒素原子 2個",
      use: "食品のふくろに入れて、いたみにくくする。",
      nature: "色もにおいもない。空気のおよそ8割をしめる。",
      point: "ふつうの温度では、ほかの物質と反応しにくい。",
      more: "光の線が3本あるのは、手を3本ずつつないでいるしるし。くわしくは高校で学びます。"
    },
    Cl2: {
      name: "塩素", f: "Cl2", pos: [["Cl", -.5, 0], ["Cl", .5, 0]], bonds: [[0, 1, 1]],
      elems: "塩素原子 2個",
      use: "水道水やプールの消毒。",
      nature: "黄緑色で、鼻をさすにおいがあり、有毒。空気より密度が大きい。",
      point: "うすい塩酸を電気分解すると、陽極に発生する。水にとけ、色を消すはたらき（漂白作用）がある。"
    },
    HCl: {
      name: "塩化水素", f: "HCl", pos: [["Cl", -.5, 0], ["H", .5, 0]], bonds: [[0, 1, 1]],
      elems: "水素原子 1個、塩素原子 1個",
      use: "水にとかすと、塩酸になる。",
      nature: "色はない。鼻をさすにおいがあり、有毒。水にとてもよくとける。",
      point: "塩化水素が水にとけたものが、塩酸。塩酸は酸性で、青色リトマス紙を赤色に変える。"
    },
    H2O2: {
      name: "過酸化水素", f: "H2O2", secret: 1, pos: [["O", -.5, 0], ["O", .5, 0], ["H", -.5 + deg(118)[0], deg(118)[1]], ["H", .5 + deg(-62)[0], deg(-62)[1]]], bonds: [[0, 1, 1], [0, 2, 1], [1, 3, 1]],
      elems: "水素原子 2個、酸素原子 2個",
      use: "うすい水溶液は、傷の消毒に使う「オキシドール」。",
      nature: "分かれると、水と酸素になる。",
      point: "酸素を発生させる実験で使う「うすい過酸化水素水」は、これが水にとけたもの。",
      more: "本当の形は、ねじれた立体です。この絵は平らに直してあります。"
    },
    /* solid は、分子をつくらない物質。玉は式の1組ぶんだけを並べて見せる */
    C: {
      name: "炭素", f: "C", solid: 1, pos: [["C", 0, 0]], bonds: [],
      elems: "炭素原子が集まってできている",
      use: "木炭、えんぴつのしんの材料。",
      nature: "黒い固体。燃えると二酸化炭素になる。",
      point: "酸化銅などから酸素をうばう。"
    },
    Mg: {
      name: "マグネシウム", f: "Mg", solid: 1, pos: [["Mg", 0, 0]], bonds: [],
      elems: "マグネシウム原子が集まってできている",
      use: "軽くてじょうぶな金属の材料。",
      nature: "銀色の金属。",
      point: "強い光を出して燃え、白い酸化マグネシウムになる。"
    },
    Fe: {
      name: "鉄", f: "Fe", solid: 1, pos: [["Fe", 0, 0]], bonds: [],
      elems: "鉄原子が集まってできている",
      use: "建物、車、フライパン。",
      nature: "磁石につく金属。",
      point: "硫黄と混ぜて熱すると、硫化鉄ができる。"
    },
    Cu: {
      name: "銅", f: "Cu", solid: 1, pos: [["Cu", 0, 0]], bonds: [],
      elems: "銅原子が集まってできている",
      use: "電線、10円玉。",
      nature: "赤っぽい金属。電気をよく通す。",
      point: "空気中で熱すると、黒い酸化銅になる。"
    },
    Ag: {
      name: "銀", f: "Ag", solid: 1, pos: [["Ag", 0, 0]], bonds: [],
      elems: "銀原子が集まってできている",
      use: "食器、かざり。",
      nature: "白くかがやく金属。金属の中でいちばん電気を通しやすい。",
      point: "酸化銀を熱すると、酸素が出て銀が残る。"
    },
    S: {
      name: "硫黄", f: "S", solid: 1, pos: [["S", 0, 0]], bonds: [],
      elems: "硫黄原子が集まってできている",
      use: "ゴムをじょうぶにする材料。",
      nature: "黄色い固体。",
      point: "鉄と結びつくと、硫化鉄ができる。"
    },
    MgO: {
      name: "酸化マグネシウム", f: "MgO", solid: 1, pos: [["Mg", -.5, 0], ["O", .5, 0]], bonds: [],
      elems: "マグネシウム原子と酸素原子が 1対1",
      use: "胃の薬、便秘の薬。",
      nature: "白い固体。",
      point: "マグネシウムが燃えるとできる。質量の比は、マグネシウム3に対して酸素2。"
    },
    CuO: {
      name: "酸化銅", f: "CuO", solid: 1, pos: [["Cu", -.5, 0], ["O", .5, 0]], bonds: [],
      elems: "銅原子と酸素原子が 1対1",
      use: "焼き物の色をつける材料。",
      nature: "黒い固体。",
      point: "銅を熱するとできる。質量の比は、銅4に対して酸素1。炭素と混ぜて熱すると、銅にもどる。"
    },
    Ag2O: {
      name: "酸化銀", f: "Ag2O", solid: 1, pos: [["Ag", -1, 0], ["O", 0, 0], ["Ag", 1, 0]], bonds: [],
      elems: "銀原子と酸素原子が 2対1",
      use: "ボタン形の電池。",
      nature: "黒い固体。",
      point: "熱すると、銀と酸素に分かれる（熱分解）。"
    },
    FeS: {
      name: "硫化鉄", f: "FeS", solid: 1, pos: [["Fe", -.5, 0], ["S", .5, 0]], bonds: [],
      elems: "鉄原子と硫黄原子が 1対1",
      use: "身近ではあまり見かけない。",
      nature: "黒っぽい固体。磁石につきにくい。",
      point: "うすい塩酸を加えると、くさった卵のようなにおいの硫化水素が出る。"
    }
  };

  /* 最初の1つがチュートリアル（tut。parts は見出しを入れる場所）、残りがレッスン。操作や読み方の説明はチュートリアルだけに置く
     q は上から順にとく問題。id は記録に使うので変えない
     build 組み立て／puz 使い切り（set の玉か、from の分子から始める。make 作る物質／n 分子の数／kinds 種類の数／ban 作ってはいけない物質／ways 見つける組み方の数）
     react 組みかえ／quiz 読み方の問題／eq 反応式（guide は、押す所を順に教える） */
  const UNITS = [
  { t: "チュートリアル", d: "玉の動かし方と、反応式の読み方", tut: 1, parts: { q1: "玉のつなぎ方", a1: "反応式の読み方" }, q: [
    { id: "q1", t: "水素を作ろう", s: "玉をもう1つの玉に近づけてみよう", play: "build", goal: { H2: 1 }, model: 1, start: ["H", "H"],
      tip: "玉を指で動かして、となりの玉に近づける",
      end: "水素の気体は、玉が2つで1組です。右下の小さな2は、「2個ある」という意味です。" },
    { id: "q2", t: "酸素を作ろう", s: "下の棚から、玉を出して使う", play: "build", goal: { O2: 1 }, model: 1, tray: ["O"],
      tip: "棚の玉を押すと、上に出てくる",
      end: "酸素の玉からは、手が2本出ています。2本ともつなぐと、完成です。" },
    { id: "q3", t: "水を作ろう", s: "見本と同じ形に、玉をつなぐ", play: "build", goal: { H2O: 1 }, model: 1, tray: ["H", "O"],
      tip: "棚の玉を出して、手と手をつなぐ",
      end: "水は、酸素1つに水素が2つついた形です。" },
    { id: "d1", t: "いらない玉を消そう", s: "水だけを残す", play: "build", goal: { H2O: 1 }, only: 1, start: ["H2O", "O", "O"], tray: ["H", "O"], z: .9,
      tip: "余っている玉を、2回続けて押すと消える", h3: "酸素の玉が2つ余っています。2回続けて押すか、「玉を消す」を使います",
      end: "玉を消すには、2回続けて押すか、「玉を消す」を押します。まちがえて消しても、「1つもどす」でもどせます。" },
    { id: "q4", t: "玉を残さず、水を2つ", s: "水素の玉が4つ、酸素の玉が2つ", play: "build", goal: { H2O: 2 }, stock: { H: 4, O: 2 }, z: .82,
      tip: "玉を1つも残さずに、水を2つ作る",
      end: "水の分子が2つ。これを「2H₂O」と書きます。大きい2は分子の数、小さい2は玉の数です。" },
    { id: "a1", t: "まず、手で組みかえよう", s: "水素2つと酸素1つを、水に変える", play: "puz", from: ["H2", "H2", "O2"], make: { H2O: 2 }, tip: "光の線を押すと、玉がはなれる",
      end: "玉は同じまま、つなぐ相手だけが変わりました。これが化学反応です。反応式は、この変化を短く書いたものです。" },
    { id: "a2", t: "2H₂O の「2」って何？", s: "大きい数字と、小さい数字", play: "quiz", steps: [
        { a: "H₂O は、どの絵のこと？", show: "f:H2O", o: ["p:H2O", "p:H2", "p:H2O*2"], ok: 0, yes: "小さい2は、すぐ左の H が2つという意味。水素が2つと、酸素が1つです", no: "小さい2は、すぐ左の H が2つという意味です" },
        { a: "2H₂O は、どの絵のこと？", show: "f:2H2O", o: ["p:H2O2", "p:H2O*2", "p:H2O"], ok: 1, yes: "前の大きい2は、分子が2つという意味です", no: "前の大きい2は、水の分子がまるごと2つ、という意味です" },
        { a: "この絵を、式で書くと？", show: "p:O2*2", o: ["f:O4", "f:O2", "f:2O2"], ok: 2, yes: "O₂ の分子が2つなので、2O₂ です", no: "玉2つで1つの分子です。その分子が、いくつありますか" },
        { a: "この中に、水素の玉はいくつ？", show: "f:2H2O", o: ["t:2つ", "t:3つ", "t:4つ"], ok: 2, pic: "p:H2O*2", yes: "1つの分子に2つずつ。分子が2つなので、2×2で4つです", no: "水の分子が2つあります。それぞれに、水素は2つずつです" }],
      end: "小さい数字は、分子の中の玉の数。前の大きい数字は、分子の数です。" },
    { id: "a3", t: "「→」の左と右", s: "反応式は、前と後の絵", play: "quiz", steps: [
        { a: "矢印の左にあるのは、何？", show: "t:水素 ＋ 酸素 → 水", o: ["t:はじめにある物", "t:できあがる物"], ok: 0, yes: "左がはじめ、右ができあがり。矢印は「変わる」と読みます", no: "矢印は「変わる」と読みます。水素と酸素が、水に変わります" },
        { a: "水を分けると、水素と酸素になります。正しいのは？", show: "p:H2O", o: ["t:水 → 水素 ＋ 酸素", "t:水素 ＋ 酸素 → 水"], ok: 0, yes: "はじめにあるのは水なので、水が左です", no: "はじめにある物を、左に書きます。はじめにあるのは、どちらでしょう" },
        { a: "右の絵には、何が足りない？", show: "p:H2+O2>H2O", o: ["t:水素の玉が1つ", "t:酸素の玉が1つ"], ok: 1, yes: "左の酸素は2つ、右は1つ。反応しても、玉は消えないので、このままでは変です", no: "色ごとに数えてみよう。赤い酸素の玉は、左に2つあります" },
        { a: "足りないとき、どうする？", show: "p:H2O", o: ["t:H₂O を H₂O₂ に変える", "t:H₂O の分子をふやす"], ok: 1, yes: "分子の形はそのままで、数をふやします。前に書く大きい数字を変えるということです", no: "小さい数字を変えると、水ではない別の物質になってしまいます" }],
      end: "反応の前と後で、玉の数は同じ。だから、分子の数をふやして、左右をそろえます。" },
    { id: "a4", t: "玉の数をそろえよう", s: "光っている所を、順に押していく", play: "eq", L: ["H2", "O2"], R: ["H2O"],
      guide: [
        { t: "左は、はじめの分子。右は、できあがる水です", go: 1 },
        { t: "まず、酸素の玉を見ます。左は2つ、右は1つ", el: "O", go: 1 },
        { t: "右に1つ足りません。水の＋を押して、水を2つにしよう", el: "O", p: 2 },
        { t: "酸素がそろいました。次は水素。左は2つ、右は4つ", el: "H", go: 1 },
        { t: "左に2つ足りません。水素の＋を押そう", el: "H", p: 0 },
        { t: "水素も酸素も、左右が同じになりました。これで完成です", ok: 1 }],
      end: "水素の分子2つと、酸素の分子1つから、水の分子が2つ。さっき手で組みかえたことが、そのまま式になりました。1つのときは、数字の1を書きません。" },
    { id: "q5", t: "水を、元の気体にもどす", s: "水素の気体と、酸素の気体に組みかえる", play: "react", goal: { H2: 1, O2: 1 }, start: ["H2O"], shelf: { H2O: 1 }, z: .82,
      tip: "光の線を押すと、玉がはなれる",
      end: "水2つから、水素の分子が2つと、酸素の分子が1つできました。玉は、増えも減りもしていません。",
      note: "これは原子の組みかえを見るためのモデルです。本当に水を分けるには、電流を流し続ける必要があります。" },
    { id: "a5", t: "今度は、自分でそろえよう", s: "左と右の玉を、同じ数にする", play: "eq", L: ["H2O"], R: ["H2", "O2"],
      end: "いま手で組みかえたとおりの式です。水が2つ、水素が2つ、酸素が1つ。水の電気分解の式です。" }
  ] },
  { t: "分子を作る", d: "水、二酸化炭素、アンモニアなど", q: [
    { id: "q3b", t: "水を作る", s: "見本はありません。形も思い出して", play: "build", goal: { H2O: 1 }, tray: ["H", "O"],
      tip: "棚の玉を使って作る",
      end: "まっすぐではなく、折れ線の形。これが水です。" },
    { id: "b1", t: "窒素を作る", s: "空気のおよそ8割をしめる気体", play: "build", goal: { N2: 1 }, tray: ["N"],
      tip: "棚の玉を使って作る", h3: "窒素の玉どうしをつなぎます",
      end: "窒素の気体は、手を3本ずつつないだ、とてもはなれにくい分子です。" },
    { id: "b2", t: "塩化水素を作る", s: "水にとかすと、塩酸になる", play: "build", goal: { HCl: 1 }, tray: ["H", "Cl"],
      tip: "棚の玉を使って作る", h3: "水素と塩素を1つずつつなぎます",
      end: "塩化水素が水にとけたものを、塩酸といいます。理科の実験でよく使います。" },
    { id: "m1", t: "二酸化炭素を作る", s: "炭素と酸素からできる気体", play: "build", goal: { CO2: 1 }, tray: ["C", "O"],
      tip: "棚の玉を使って作る", h3: "炭素をまん中に置き、その両側に酸素をつなぎます",
      end: "二酸化炭素は、まっすぐな形です。水は折れ線でした。物質によって、形が決まっています。" },
    { id: "m2", t: "メタンを作る", s: "都市ガスのおもな成分", play: "build", goal: { CH4: 1 }, tray: ["C", "H"], form: "CH4",
      tip: "棚の玉を使って作る", h3: "炭素をまん中に置き、水素を4つつなぎます",
      no: "平らだと、水素どうしが近くなります。本当は、もっとはなれる向きに広がります",
      end: "メタンは、家庭で使う都市ガスのおもな成分です。4つの水素が、いちばんはなれる向きに広がっています。" },
    { id: "m3", t: "アンモニアを作る", s: "鼻をさすにおいの気体", play: "build", goal: { NH3: 1 }, tray: ["N", "H"], form: "NH3",
      tip: "棚の玉を使って作る", h3: "窒素をまん中に置き、水素を3つつなぎます",
      no: "平らではありません。窒素の玉が、水素より少し上に出た形です",
      end: "アンモニアは、鼻をさすにおいの気体です。三角錐の形をしています。" },
    { id: "b3", t: "二酸化炭素を2つ", s: "炭素の玉が2つ、酸素の玉が4つ", play: "build", goal: { CO2: 2 }, stock: { C: 2, O: 4 }, z: 0.72,
      tip: "玉を残さずに、二酸化炭素を2つ作る",
      end: "二酸化炭素が2つ。「2CO₂」と書きます。酸素の玉は、2×2で4つです。" },
    { id: "b4", t: "アンモニアを2つ", s: "窒素の玉が2つ、水素の玉が6つ", play: "build", goal: { NH3: 2 }, stock: { N: 2, H: 6 }, z: 0.72,
      tip: "玉を残さずに、アンモニアを2つ作る",
      end: "アンモニアが2つ。「2NH₃」と書きます。水素の玉は、3×2で6つです。" }
  ] },
  { t: "玉を使い切る", d: "決まった玉を、1つも残さずに組む", q: [
    { id: "p1", t: "二酸化炭素と水を作る", s: "玉を1つも残さずに", play: "puz", h1: "炭素は、酸素2つと手をつなぎます", set: "CHHOOO", make: { CO2: 1, H2O: 1 },
      end: "炭酸水は、水に二酸化炭素がとけたものです。" },
    { id: "s1", t: "全部の玉で、分子を2つ", s: "水素、酸素、塩素の玉がある", play: "puz", set: "HHHOCl", n: 2,
      end: "水と塩化水素。塩化水素が水にとけると、塩酸になります。" },
    { id: "p2", t: "全部の玉で、分子を2つ", s: "窒素の玉が1つ、入っている", play: "puz", set: "NOHHHHH", n: 2,
      end: "アンモニアと水。アンモニアは、水にとてもよくとけます。" },
    { id: "s2", t: "分子を2つ、白いけむりのもと", s: "窒素と塩素の玉がある", play: "puz", set: "NHHHHCl", n: 2,
      end: "アンモニアと塩化水素。この2つの気体がふれると、白いけむりができます。" },
    { id: "p4", t: "水素の気体を作らずに", s: "H₂ を作らずに、全部の玉を使い切る", play: "puz", set: "CHHHHOO", ban: "H2", h1: "水素をたくさんつかまえられる玉は、どれでしょう",
      end: "メタンと酸素。火がつくと、一気に組みかわる組み合わせです。" },
    { id: "s3", t: "全部の玉で、分子を3つ", s: "炭素の玉が2つある", play: "puz", set: "CCHHHHOOOO", n: 3,
      end: "酸素と二酸化炭素とメタン。炭素の1つは酸素と、もう1つは水素とつながりました。" },
    { id: "s4", t: "窒素が2つ、分子を3つ", s: "水素の玉が6つもある", play: "puz", set: "NNHHHHHHOO", n: 3,
      end: "アンモニアが2つと、酸素が1つ。窒素1つが、水素を3つつかまえます。" },
    { id: "p6", t: "全部の玉で、分子を3つ", s: "4つでは多すぎる", play: "puz", set: "CHHHHHHOOO", n: 3,
      end: "酸素と水とメタン。分子の数をへらすには、手の多い炭素に水素を集めるのがこつです。" },
    { id: "p7", t: "物質を2種類だけにする", s: "分子の数は、いくつでもよい", play: "puz", set: "NNHHHHHHOOO", kinds: 2,
      end: "窒素が1つと、水が3つ。水素と酸素が、ちょうど2対1でした。" },
    { id: "s5", t: "分子を2つだけにする", s: "分子の数をへらすには、大きな分子を作る", play: "puz", set: "CHHHHHHOO", n: 2,
      end: "メタンと過酸化水素。酸素どうしが手を1本ずつつなぐ、めずらしい形です。" }
  ] },
  { t: "組み方をさがす", d: "同じ玉から、ちがう物質を作る", q: [
    { id: "w1", t: "同じ玉で、2とおり", s: "水素が2つと、塩素が2つ", play: "puz", set: "HHClCl", ways: 2,
      end: "塩化水素が2つと、水素と塩素が1つずつ。同じ玉から、ちがう物質ができました。" },
    { id: "p5", t: "窒素と水素で、2とおり", s: "全部使い切る組み方を、2つ見つける", play: "puz", set: "NNHHHHHH", ways: 2,
      end: "窒素1つと水素3つから、アンモニアが2つ。工場でも、この組みかえで肥料の原料を作っています。",
      note: "本当の反応には、高い温度と圧力、そして反応を助ける物質が必要です。" },
    { id: "w2", t: "炭素と水素と酸素で、2とおり", s: "全部使い切る組み方を、2つ見つける", play: "puz", set: "CHHHHOO", ways: 2,
      end: "「メタンと酸素」と、「二酸化炭素と水素」。炭素がだれと手をつなぐかで、全部変わります。" },
    { id: "p3", t: "同じ玉で、3とおり", s: "全部使い切る組み方を、3つ見つける", play: "puz", set: "HHHHOO", ways: 3,
      end: "玉はまったく同じなのに、組み方で別の物質になります。これが、化学変化の正体です。" },
    { id: "w3", t: "塩素入りで、3とおり", s: "全部使い切る組み方を、3つ見つける", play: "puz", set: "HHClClOO", ways: 3,
      end: "塩素の玉は、手が1本。水素か、塩素どうしとしかつながりませんでした。" },
    { id: "w4", t: "炭素が2つ、2とおり", s: "全部使い切る組み方を、2つ見つける", play: "puz", set: "CCHHHHOOOO", ways: 2,
      end: "炭素の玉が2つとも酸素とつながると、水素の気体が余ります。" },
    { id: "p8", t: "分子を3つにする、2とおり", s: "どちらも、分子はちょうど3つ", play: "puz", set: "CNNHHHHHHOO", n: 3, ways: 2,
      end: "かなりの難問でした。片方は、すぐには思いつかない組み方です。" },
    { id: "p9", t: "メタンのなぞ、4とおり", s: "全部使い切る組み方を、4つ見つける", play: "puz", set: "CHHHHOOOO", ways: 4,
      end: "「メタン1つと酸素2つ」と、「二酸化炭素1つと水2つ」。使う玉は、まったく同じです。メタンが燃えるとは、この組みかえのことです。",
      note: "本当のメタンは、火をつけないと燃えません。家ではためさないでください。" }
  ] },
  { t: "反応式を作る", d: "手で組みかえてから、式にする", q: [
    { id: "r1", t: "メタンを燃やす：組みかえ", s: "メタン1つと酸素2つから始める", play: "puz", from: ["CH4", "O2", "O2"], make: { CO2: 1, H2O: 2 }, tip: "玉をつなぎかえて、別の物質にする",
      end: "二酸化炭素が1つと、水が2つ。都市ガスを燃やすと、この組みかえが起きています。",
      note: "本当のメタンは、火をつけないと燃えません。家ではためさないでください。" },
    { id: "r2", t: "メタンを燃やす：式にする", s: "左と右の玉を、同じ数にする", play: "eq", L: ["CH4", "O2"], R: ["CO2", "H2O"],
      end: "メタンのような有機物が燃えると、二酸化炭素と水ができます。" },
    { id: "r3", t: "アンモニアを作る：組みかえ", s: "窒素1つと水素3つから始める", play: "puz", from: ["N2", "H2", "H2", "H2"], make: { NH3: 2 }, tip: "玉をつなぎかえて、別の物質にする",
      end: "アンモニアが2つできました。肥料の原料になります。",
      note: "本当の反応には、高い温度と圧力、そして反応を助ける物質が必要です。" },
    { id: "r4", t: "アンモニアを作る：式にする", s: "左と右の玉を、同じ数にする", play: "eq", L: ["N2", "H2"], R: ["NH3"],
      end: "窒素1つに、水素が3つ。アンモニアが2つできます。" },
    { id: "r5", t: "塩酸を分ける：組みかえ", s: "塩化水素2つから始める", play: "puz", from: ["HCl", "HCl"], make: { H2: 1, Cl2: 1 }, tip: "玉をつなぎかえて、別の物質にする",
      end: "水素と塩素が1つずつ。塩酸に電流を流すと、この組みかえが起きます。" },
    { id: "r6", t: "塩酸を分ける：式にする", s: "左と右の玉を、同じ数にする", play: "eq", L: ["HCl"], R: ["H2", "Cl2"],
      end: "塩酸の電気分解です。陰極に水素、陽極に塩素が発生します。" },
    { id: "r7", t: "酸素を作る：組みかえ", s: "過酸化水素2つから始める", play: "puz", from: ["H2O2", "H2O2"], make: { H2O: 2, O2: 1 }, tip: "玉をつなぎかえて、別の物質にする",
      end: "水が2つと、酸素が1つ。理科の実験で酸素を作る方法です。" },
    { id: "r8", t: "酸素を作る：式にする", s: "左と右の玉を、同じ数にする", play: "eq", L: ["H2O2"], R: ["H2O", "O2"],
      end: "オキシドールに二酸化マンガンを入れると、酸素が出ます。二酸化マンガンは反応を助けるだけで、式には書きません。" },
    { id: "r9", t: "炭素が燃える", s: "左と右の玉を、同じ数にする", play: "eq", L: ["C", "O2"], R: ["CO2"],
      end: "はじめから、左右がそろっている式もあります。",
      note: "金属などは、分子をつくりません。式では、いちばん小さい組を1つとして書きます。" },
    { id: "r10", t: "鉄と硫黄を熱する", s: "左と右の玉を、同じ数にする", play: "eq", L: ["Fe", "S"], R: ["FeS"],
      end: "鉄と硫黄が結びついて、硫化鉄ができます。これも1つずつでそろいます。",
      note: "金属などは、分子をつくりません。式では、いちばん小さい組を1つとして書きます。" },
    { id: "r11", t: "マグネシウムが燃える", s: "左と右の玉を、同じ数にする", play: "eq", L: ["Mg", "O2"], R: ["MgO"],
      end: "マグネシウムが2つ、酸素が1つ。白い酸化マグネシウムになります。",
      note: "金属などは、分子をつくりません。式では、いちばん小さい組を1つとして書きます。" },
    { id: "r12", t: "銅を熱する", s: "左と右の玉を、同じ数にする", play: "eq", L: ["Cu", "O2"], R: ["CuO"],
      end: "赤い銅が、黒い酸化銅になります。マグネシウムの式と同じ数です。",
      note: "金属などは、分子をつくりません。式では、いちばん小さい組を1つとして書きます。" },
    { id: "r13", t: "酸化銀を熱する", s: "左と右の玉を、同じ数にする", play: "eq", L: ["Ag2O"], R: ["Ag", "O2"],
      end: "黒い酸化銀が、銀と酸素に分かれます。銀は4つになりました。",
      note: "金属などは、分子をつくりません。式では、いちばん小さい組を1つとして書きます。" },
    { id: "r14", t: "酸化銅を銅にもどす", s: "左と右の玉を、同じ数にする", play: "eq", L: ["CuO", "C"], R: ["Cu", "CO2"],
      end: "炭素が酸化銅から酸素をうばって、二酸化炭素になります。銅だけが残ります。",
      note: "金属などは、分子をつくりません。式では、いちばん小さい組を1つとして書きます。" }
  ] }
  ];
  const QUESTS = UNITS.flatMap((u, i) => u.q.map((q, k) => Object.assign(q, { ch: i + 1, num: k + 1 })));

  const $ = (s, r) => (r || document).querySelector(s);
  let app = null;                                                      // この遊びの入れ物（開くたびに作り直す）
  const SUBN = "₀₁₂₃₄₅₆₇₈₉";
  const fm = f => f.replace(/\d/g, "<sub>$&</sub>");               // H2O → H<sub>2</sub>O
  const ft = f => f.replace(/\d/g, d => SUBN[d]);                    // H2O → H₂O
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;

  /* ---- 記録：Store の games.genso.v3 に置く。前の元素パズルの記録（top・plays・miss）と、ともした灯はそのまま残す ---- */
  let sv = {};
  function load() {
    const g = Store.s.games.genso = Object.assign({ best: {}, plays: 0, miss: {}, top: {} }, Store.s.games.genso), o = v => v && typeof v === "object" && !Array.isArray(v) ? v : {}, v = o(g.v3);
    sv = g.v3 = { done: o(v.done), found: o(v.found), seen: o(v.seen), pure: o(v.pure), om: v.om > 0 ? Math.floor(v.om) : 0, last: String(v.last || "") };
  }
  const save = () => Store.save();
  // 1問とき終わった。hint はヒントを使ったか。灯は、終わったチュートリアルとレッスンの数でともる
  function mark(q, hint) {
    sv.seen[q.id] = 1; if (q.om) sv.om++;
    if (!q.free) { sv.done[q.id] = 1; if (!hint) sv.pure[q.id] = 1; }
    Store.s.games.genso.plays++; save(); Store.log("game", { g: "genso", u: UNITS.filter((_, i) => nDone(i + 1) === mine(i + 1).length).length });
  }
  const snd = (n, a) => { if (app.isConnected) SFX.play(n, a); };       // 画面を出たあとには鳴らさない

  /* ---- 玉と分子の絵 ---- */
  const ballCss = (el, r) => { const a = ATOMS[el]; return `width:${2 * r}px;height:${2 * r}px;font-size:${Math.round(r * .9)}px;background-position:${a.ball % 4 * 100 / 3}% ${Math.floor(a.ball / 4) * 50}%`; };
  const ball = (el, r, css) => `<i class="b${ATOMS[el].dark ? " dk" : ""}" style="${ballCss(el, r)};${css || ""}">${el}</i>`;
  const LEN = 86;                                                      // O と H の間の長さ
  const len = (a, b) => ATOMS[a].r + ATOMS[b].r + (LEN - 61);
  // 物質の玉の位置（中心を0に）
  function layout(id, z, pos) {
    const s = SUBS[id];
    const pp = pos || s.pos, p = pp.map(([el, x, y, zz], i) => { const bd = s.bonds.find(v => v[0] === i || v[1] === i), L = bd ? len(pp[bd[0]][0], pp[bd[1]][0]) : 73; return { el, x, y, L, d: zz || 0 }; });
    let q;
    if (id === "H2O2") {                                               // O–O を先に置き、H を O につける
      const o = len("O", "O") / 2, h = len("O", "H");
      q = p.map((v, i) => i < 2 ? { el: v.el, x: i ? o : -o, y: 0 } : { el: v.el, x: (i === 2 ? -o : o) + (s.pos[i][1] - s.pos[i - 2][1]) * h, y: s.pos[i][2] * h });
    } else q = p.map(v => ({ el: v.el, x: v.x * v.L, y: v.y * v.L, d: v.d }));
    const xs = q.flatMap(v => [v.x - ATOMS[v.el].r, v.x + ATOMS[v.el].r]), ys = q.flatMap(v => [v.y - ATOMS[v.el].r, v.y + ATOMS[v.el].r]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    q.forEach(v => { v.x = (v.x - cx) * z; v.y = (v.y - cy) * z; });
    return { at: q, w: (Math.max(...xs) - Math.min(...xs)) * z, h: (Math.max(...ys) - Math.min(...ys)) * z };
  }
  // 手前の玉は大きく明るく、奥の玉は小さく暗く
  const deep = d => d ? `transform:scale(${(1 + d * .16).toFixed(3)});filter:brightness(${(d < 0 ? 1 + d * .42 : 1).toFixed(2)});z-index:${d > .05 ? 3 : 1}` : "z-index:2";
  // 立体の絵。ゆっくり回り、指でも回せる
  const spin = (id, z) => V3[id] ? `<div class="v3" data-v="${id}" data-z="${z}" style="width:${230 * z}px;height:${215 * z}px"></div>` : fig(id, z);
  function spinGo(root) {
    root.querySelectorAll(".v3").forEach(e => {
      const id = e.dataset.v, z = +e.dataset.z, W = 230 * z, H = 215 * z, el = SUBS[id].pos[0][0], l = len(el, "H") * z, cy = H / 2 + (id === "CH4" ? 6 : -12) * z;
      e.innerHTML = `<svg width="${W}" height="${H}"></svg>${ball(el, ATOMS[el].r * z, "z-index:2")}${V3[id].map(() => ball("H", ATOMS.H.r * z)).join("")}`;
      const g = $("svg", e), bs = [...e.querySelectorAll(".b")]; let yaw = YAW, pit = PIT, hold = null, last = performance.now();
      e.onpointerdown = v => { hold = [v.clientX, v.clientY, yaw, pit]; try { e.setPointerCapture(v.pointerId); } catch (x) {} v.preventDefault(); };
      e.onpointermove = v => { if (hold) { yaw = hold[2] + (v.clientX - hold[0]) / 70; pit = hold[3] - (v.clientY - hold[1]) / 70; } };
      e.onpointerup = e.onpointercancel = () => hold = null;
      const f = t => {
        if (!e.isConnected) return; if (!hold && !calm) yaw += (t - last) / 1900; last = t; let ln = "";
        const put = (b, r, x, y, d) => { b.style.transform = `translate(${W / 2 + x - r}px,${cy + y - r}px) scale(${1 + d * .16})`; b.style.filter = d < 0 ? `brightness(${1 + d * .42})` : ""; b.style.zIndex = d > .05 ? 3 : d < -.05 ? 1 : 2; };
        put(bs[0], ATOMS[el].r * z, 0, 0, 0);
        tilt(V3[id], yaw, pit).forEach(([x, y, d], i) => { put(bs[i + 1], ATOMS.H.r * z, x * l, y * l, d); const c = `x1="${W / 2}" y1="${cy}" x2="${W / 2 + x * l}" y2="${cy + y * l}"`; ln += `<line ${c} stroke="#ffb84a" stroke-opacity=".35" stroke-width="${11 * z}"/><line ${c} stroke="#ffe9b0" stroke-width="${3.6 * z}"/>`; });
        g.innerHTML = ln; requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    });
  }
  function fig(id, z, pos) {
    const l = layout(id, z, pos), W = l.w, H = l.h, ln = [];
    SUBS[id].bonds.forEach(([a, b, n]) => {
      const A = l.at[a], B = l.at[b], L = Math.hypot(B.x - A.x, B.y - A.y), nx = -(B.y - A.y) / L, ny = (B.x - A.x) / L;
      for (let k = 0; k < n; k++) { const d = (k - (n - 1) / 2) * 12 * z; const c = `x1="${A.x + nx * d + W / 2}" y1="${A.y + ny * d + H / 2}" x2="${B.x + nx * d + W / 2}" y2="${B.y + ny * d + H / 2}"`; ln.push(`<line ${c} stroke="#ffb84a" stroke-opacity=".35" stroke-width="${11 * z}"/><line ${c} stroke="#ffe9b0" stroke-width="${Math.max(1.6, 3.6 * z)}"/>`); }
    });
    return `<div class="fig" style="width:${W}px;height:${H}px"><svg width="${W}" height="${H}">${ln.join("")}</svg>${l.at.map(v => { const r = ATOMS[v.el].r * z; return ball(v.el, r, `left:${v.x + W / 2 - r}px;top:${v.y + H / 2 - r}px;${deep(v.d || 0)}`); }).join("")}</div>`;
  }

  /* =====================================================================
     入口・単元・カード
     ===================================================================== */
  const CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><path d="M15 5l-7 7 7 7"/></svg>';
  const mains = QUESTS, unit = q => UNITS[q.ch - 1], mine = c => mains.filter(q => q.ch === c), nDone = c => mine(c).filter(isDone).length;
  const isDone = q => !!sv.done[q.id], byId = id => QUESTS.find(q => q.id === id);
  const tut = q => !!(q.ch && unit(q).tut), nameU = c => UNITS[c - 1].tut ? "チュートリアル" : `レッスン${c - 1}`;
  const tag = c => `<i class="tag${UNITS[c - 1].tut ? " tu" : ""}">${nameU(c)}</i>`;              // 緑がチュートリアル、朱がレッスン
  mains.forEach(q => q.lv = `${tag(q.ch)}${q.num}/${mine(q.ch).length}`);
  const seal = q => isDone(q) ? `<i class="seal${sv.pure[q.id] ? " au" : ""}">${sv.pure[q.id] ? "極" : "済"}</i>` : "";
  let view = () => hub();                                              // 「もどる」で帰る画面
  const back = () => view();
  const go = (sel, f) => app.querySelectorAll(sel).forEach(b => b.onclick = () => { snd("tap"); f(b); });

  function hub() {
    G = null; view = () => hub(); const nx = mains.find(q => !isDone(q)), u = nx && unit(nx);
    const row = c => { const v = UNITS[c - 1], n = nDone(c), m = v.q.length; return `<button class="un${v.tut ? " tu" : ""}${u === v ? " nx" : ""}" data-u="${c}"><i>${v.tut ? "初" : c - 1}</i><span><b>${v.tut ? "遊び方と読み方" : v.t}</b><small>${v.d}</small></span><em>${n === m ? "済" : `${n}/${m}`}</em><u style="width:${n / m * 100}%"></u></button>`; };
    app.innerHTML = `<main class="hub"><header><button class="gm-x" id="gx" aria-label="地図へもどる">${CHEV}<span>地図</span></button><h1>元素パズル</h1></header>
      ${nx ? `<button class="nxt" data-q="${nx.id}"><small>${tag(nx.ch)}${tut(nx) ? "" : u.t + "　"}${nx.num}/${u.q.length}</small><b>${nx.t}</b><span class="go r">${mains.some(isDone) ? "続きから始める" : "始める"}</span></button>`
        : `<div class="nxt"><small>レッスンは、全部終わりました</small><b>「おまかせ」は、何度でも遊べます</b></div>`}
      <div class="two"><button data-om><b>おまかせで1問</b><span>${sv.om ? `これまで ${sv.om}問` : "とりあえず始める"}</span></button><button data-cd><b>カードで覚える</b><span>玉・物質・反応式</span></button></div>
      <h2 class="hd">チュートリアル<small>はじめての人は、ここから</small></h2>
      <div class="us">${row(1)}</div>
      <h2 class="hd">レッスン<small>どれから始めてもよい</small></h2>
      <div class="us">${[2, 3, 4, 5].map(row).join("")}</div></main>`;
    scrollTo(0, 0);
    go("[data-q]", b => start(byId(b.dataset.q))); go("[data-om]", () => start(random())); go("[data-cd]", () => cards("m", 0)); go("[data-u]", b => list(+b.dataset.u));
    $("#gx").onclick = () => BR.go("games", null, { back: true });
  }
  function list(c) {                                                   // 単元の中の問題
    G = null; view = () => list(c); const u = UNITS[c - 1], nx = u.q.find(q => !isDone(q));
    app.innerHTML = `<main class="hub inner"><div class="top"><button class="gm-x" data-b aria-label="研究室へもどる">${CHEV}<span>研究室</span></button><b>${tag(c)}</b><span></span></div><h1>${u.t}</h1><p class="ld">${u.d}。${u.tut ? "<br>わかっている所は、とばしてもかまいません。" : ""}</p>
      ${c === 5 && !isDone(byId("a5")) ? `<button class="pre" data-q="${UNITS[0].q.find(q => q.num > 5 && !isDone(q)).id}">反応式がはじめての人は、先に<b>チュートリアル「反応式の読み方」へ</b></button>` : ""}
      <div class="reqs${u.tut ? " tu" : ""}">${u.q.map(q => `${u.parts && u.parts[q.id] ? `<h2 class="pt">${u.parts[q.id]}</h2>` : ""}<button class="rq${q === nx ? " nx" : ""}" data-q="${q.id}"><small>${q.num}${q === nx ? "　次はこれ" : ""}</small><b>${q.t}</b><span>${q.s}</span>${seal(q)}</button>`).join("")}</div>
      <p class="ld">ヒントを使わずに解くと、金の「極」の印がつきます。</p></main>`;
    scrollTo(0, 0); go("[data-b]", hub); go("[data-q]", b => start(byId(b.dataset.q)));
    const e = $(".rq.nx"); if (e && e.offsetTop + e.offsetHeight > innerHeight) scrollTo(0, e.offsetTop - innerHeight / 2);
  }

  /* カード：見て覚える。式か名前をかくして、たしかめる */
  const side = l => l.map(k => fm(SUBS[k].f)), best0 = {};
  const eqTex = q => { const k = sol(q), w = (id, i) => (k[i] > 1 ? k[i] : "") + fm(SUBS[id].f), n = q.L.length; return q.L.map(w).join(" + ") + " → " + q.R.map((id, i) => w(id, i + n)).join(" + "); };
  const small = (id, W, H) => { const l = layout(id, 1); return fig(id, Math.min(.5, W / l.w, H / l.h)); };
  function cards(kind, hide, mix) {
    G = null; view = () => cards(kind, hide); const T = { a: "玉", m: "物質", r: "反応式" };
    let L = kind === "a" ? Object.keys(ATOMS).map(e => ({ k: e, p: ball(e, 27, "position:relative"), f: e, n: ATOMS[e].name, s: ATOMS[e].hands ? `手が${ATOMS[e].hands}本` : e === "S" ? "固体" : "金属" }))
      : kind === "m" ? Object.keys(SUBS).map(k => ({ k, p: small(k, 118, 62), f: fm(SUBS[k].f), n: SUBS[k].name, s: sv.found[k] ? "作った" : SUBS[k].solid ? "分子をつくらない" : "" }))
      : QUESTS.filter(q => q.play === "eq" && q.id !== "a4").concat(byId("a4")).map(q => ({ k: q.id, p: "", f: eqTex(q), n: q.L.map(k => SUBS[k].name).join(" ＋ ") + " → " + q.R.map(k => SUBS[k].name).join(" ＋ "), s: "" }));
    if (mix) for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    app.innerHTML = `<main class="hub inner"><div class="top"><button class="gm-x" data-b aria-label="研究室へもどる">${CHEV}<span>研究室</span></button><b>カード</b><button data-mix>まぜる</button></div>
      <div class="tabs" role="tablist">${Object.keys(T).map(k => `<button role="tab" aria-selected="${k === kind}" data-k="${k}">${T[k]}</button>`).join("")}</div>
      <div class="hid">${["全部見る", kind === "a" ? "記号をかくす" : "式をかくす", "名前をかくす"].map((t, i) => `<button aria-pressed="${i === hide}" data-i="${i}">${t}</button>`).join("")}</div>
      <p class="ld">${hide ? "思い出してから、カードを押すと答えが見えます。" : kind === "m" ? "カードを押すと、くわしい説明が出ます。" : kind === "r" ? "大きい数字は、分子の数です。" : "玉の「手」を全部つなぐと、分子ができます。"}</p>
      <div class="cds c${kind}">${L.map(c => `<button class="cd${hide ? " h" + hide : ""}" data-x="${c.k}">${c.p ? `<span class="pc">${c.p}</span>` : ""}<b><span>${c.f}</span></b><em><span>${c.n}</span></em>${c.s ? `<small>${c.s}</small>` : ""}</button>`).join("")}</div></main>`;
    if (!mix) scrollTo(0, 0);
    go("[data-b]", hub); go("[data-mix]", () => cards(kind, hide, 1)); go("[data-k]", b => cards(b.dataset.k, hide)); go("[data-i]", b => cards(kind, +b.dataset.i));
    go("[data-x]", b => hide ? b.classList.toggle("op") : kind === "m" && page(b.dataset.x));
  }
  function sheet(html, bind) {
    const o = document.createElement("div"); o.className = "ov"; o.innerHTML = `<div class="st" role="dialog" aria-modal="true">${html}</div>`;
    app.appendChild(o); spinGo(o); const shut = () => o.remove();
    bind(o, shut); const f = o.querySelector(".r"); f && f.focus({ preventScroll: true }); return o;
  }
  function page(id) {
    const s = SUBS[id];
    sheet(`${spin(id, .95)}<h2 style="margin-top:12px">${s.name}</h2><div class="f">${fm(s.f)}</div>
      <dl><div><dt>できている玉</dt><dd>${s.elems}</dd></div><div><dt>身近な使い道</dt><dd>${s.use}</dd></div><div><dt>性質</dt><dd>${s.nature}</dd></div><div><dt>中学理科で覚えること</dt><dd>${s.point}</dd></div>${s.more ? `<div><dt>もっと知る</dt><dd>${s.more}</dd></div>` : ""}</dl>
      <p class="nt">絵は、${s.solid ? "式の1組ぶんだけを並べたもの" : "つながり方を見るためのモデル"}です。玉の色と大きさは、見分けるためにつけています。</p>
      <div class="sb"><button class="go g" data-x>閉じる</button>${s.solid ? "" : '<button class="go r" data-m>作ってみる</button>'}</div>`, (o, shut) => {
      $("[data-x]", o).onclick = () => { snd("tap"); shut(); };
      o.onclick = e => { if (e.target === o) shut(); };
      if (!s.solid) $("[data-m]", o).onclick = () => { snd("tap"); shut(); start({ id: "z-" + id, free: 1, lv: "カードから", t: `${s.name}を作ろう`, s: s.elems, play: "build", goal: { [id]: 1 }, tray: [...new Set(s.pos.map(p => p[0]))], z: id === "H2O2" ? .9 : 1, form: V3[id] ? id : 0, no: "平らではありません。玉は、手前と奥にも広がっています", tip: "棚の玉を使って作る", end: s.nature }); };
    });
  }

  /* =====================================================================
     組み立て・組みかえ
     A 玉 {i,el,x,y 今の場所, tx,ty 行き先}・B 結合 {a,b,n}
     ===================================================================== */
  let G = null;
  const X = CHEV + "<span>もどる</span>", XB = `<button class="gm-x" id="bk" aria-label="もどる">${X}</button>`;
  const quit = on => { const e = $("#bk"); if (e) e.toggleAttribute("data-quit", !!on); };
  const R = a => ATOMS[a.el].r * G.z, L = (a, b) => len(a.el, b.el) * G.z;
  const used = a => G.B.reduce((s, b) => s + (b.a === a.i || b.b === a.i ? b.n : 0), 0);
  const free = a => ATOMS[a.el].hands - used(a);
  const at = i => G.A.find(a => a.i === i);
  const nbr = a => G.B.filter(b => b.a === a.i || b.b === a.i).map(b => at(b.a === a.i ? b.b : b.a));
  function frag(a) { const s = [a]; for (const x of s) nbr(x).forEach(y => { if (!s.includes(y)) s.push(y); }); return s; }
  function frags() { const o = [], seen = new Set(); G.A.forEach(a => { if (!seen.has(a)) { const f = frag(a); f.forEach(x => seen.add(x)); o.push(f); } }); return o; }
  const ang = (a, b) => Math.atan2(b.ty - a.ty, b.tx - a.tx);
  const gap = (p, q) => { const d = Math.abs(p - q) % (2 * Math.PI); return d > Math.PI ? 2 * Math.PI - d : d; };
  const rad = d => d * Math.PI / 180;

  const KEYS = {}; Object.keys(SUBS).filter(k => !SUBS[k].solid).forEach(k => KEYS[SUBS[k].pos.map(p => p[0]).sort().join("")] = k);
  // 手が全部つながった組が、何の物質か（カードにない組は "?"）
  const what = f => f.some(a => free(a) > 0) ? null : KEYS[f.map(a => a.el).sort().join("")] || "?";
  const hub0 = f => f.slice().sort((a, b) => nbr(b).length - nbr(a).length)[0];   // まん中の玉
  const bend = f => { const o = hub0(f), [p, q] = nbr(o); return gap(ang(o, p), ang(o, q)); };
  // 形がちがう：水がまっすぐ、二酸化炭素が曲がっている、立体の形をまだ選んでいない
  const wrong = f => { const w = what(f); return w === "H2O" ? bend(f) > rad(150) : w === "CO2" ? bend(f) < rad(150) : V3[w] ? !hub0(f).v3 : false; };

  function start(q) {
    if (q.play === "eq") return eqStart(q);
    if (q.play === "quiz") return quiz(q);
    G = { q, wait: 0, A: [], B: [], n: 0, z: q.z || 1, sel: null, drag: null, hot: null, past: [], hint: 0, made: {}, lock: false, t0: performance.now() };
    if (q.play === "puz") return puz(q);
    const tray = q.stock ? Object.keys(q.stock) : q.tray;
    app.innerHTML = `<main class="pl wall"><div class="top">${XB}<b>${q.lv}</b><button id="re">はじめから</button></div>
      <div class="q"><h1>${q.t}</h1><p>${q.s}</p></div>
      <div class="stage" id="sg"><canvas id="cv"></canvas></div>
      <div class="tip" id="tip" aria-live="polite"><span></span></div>
      <div class="tray" id="tr">${tray ? tray.map(e => `<button class="dr" data-e="${e}" aria-label="${ATOMS[e].name}の玉を出す">${ball(e, 27)}<span>${ATOMS[e].name}</span>${q.stock ? "<em></em>" : ""}</button>`).join("") : q.shelf ? Object.keys(q.shelf).map(s => `<div class="sh"><span>棚から<br>分子を出す</span><button data-s="${s}"><span>${fm(SUBS[s].f)}</span><small>${SUBS[s].name}</small></button></div>`).join("") : ""}</div>
      <div class="bt"><button class="g" id="un">1つもどす</button>${erasable(q) ? '<button class="g" id="er" aria-pressed="false">玉を消す</button>' : ""}<button class="r" id="hi">ヒント</button></div></main>`;
    scrollTo(0, 0);
    G.sg = $("#sg"); G.cv = $("#cv"); size();
    G.stock = q.stock ? { ...q.stock } : null; G.shelf = q.shelf ? { ...q.shelf } : null;
    (q.start || []).forEach((s, i, l) => SUBS[s] ? putMol(s, G.w / 2, G.h / 2) : add(s, G.w * (i + .5) / l.length + (l.length === 2 ? (i ? -10 : 10) : 0), G.h * .56));
    if (q.model) model();
    G.made = state().c; if ($("#er")) $("#er").onclick = eraser;
    settle(); G.A.forEach(a => { a.x = a.tx; a.y = a.ty; }); paintTray(); tip(q.tip);
    $("#bk").onclick = () => { snd("tap"); back(); };
    $("#re").onclick = () => { snd("tap"); start(q); };
    $("#un").onclick = undo; $("#hi").onclick = hint;
    G.sg.onpointerdown = down;
    bindTray();
    app.querySelectorAll("[data-s]").forEach(b => b.onclick = () => shelf(b.dataset.s));
    loop(G);
  }
  function bindTray() {
    app.querySelectorAll("[data-e]").forEach(b => { b.onpointerdown = e => trayDown(e, b.dataset.e); b.onclick = e => { if (e.detail === 0) spawn(b.dataset.e); }; });
  }
  function size() {
    const r = G.sg.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1);
    G.w = r.width; G.h = r.height; G.cv.width = r.width * d; G.cv.height = r.height * d; G.c = G.cv.getContext("2d"); G.c.setTransform(d, 0, 0, d, 0, 0);
  }
  addEventListener("resize", () => { if (!G || G.quiz || !app || !app.isConnected) return; size(); G.eq ? eqPlace() : settle(); });

  function add(el, x, y) {
    const a = { i: G.n++, el, x, y, tx: x, ty: y, ph: Math.random() * 6 }; G.A.push(a); body(a); return a;
  }
  function body(a) {
    a.d = document.createElement("i"); a.d.className = "b" + (ATOMS[a.el].dark ? " dk" : ""); a.d.style.cssText = ballCss(a.el, R(a)); a.d.textContent = a.el; G.sg.appendChild(a.d);
  }
  function putMol(id, x, y) {
    const l = layout(id, G.z), as = l.at.map(v => add(v.el, x + v.x, y + v.y));
    SUBS[id].bonds.forEach(([a, b, n]) => G.B.push({ a: as[a].i, b: as[b].i, n })); if (V3[id]) as.forEach((a, i) => { if (i) { a.zz = l.at[i].d; a.vi = i - 1; } else a.v3 = 1; }); return as;
  }
  function model() {
    const id = Object.keys(G.q.goal)[0]; $(".model")?.remove();
    const d = document.createElement("div"); d.className = "model"; d.innerHTML = `<small>見本</small><div style="position:absolute;inset:16px 0 0;display:grid;place-items:center">${fig(id, id === "O2" ? .44 : .5)}</div>`; G.sg.appendChild(d); G.model = 1;
  }

  /* 空いている所をさがして置く */
  function spot(r) {
    let best = null, bs = -1e9;
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
      const x = r + 14 + (G.w - 2 * r - 28) * i / 8, y = r + 10 + (G.h - 2 * r - 20) * j / 8;
      let m = 1e9; G.A.forEach(a => m = Math.min(m, Math.hypot(a.tx - x, a.ty - y) - R(a) - r));
      if ($(".model") && x > G.w - 104 - r && y < 92 + r) continue;
      const s = Math.min(m, 66 * G.z) - .22 * Math.hypot(x - G.w / 2, y - G.h / 2);
      if (s > bs) { bs = s; best = [x, y]; }
    }
    return best;
  }
  function spawn(el) {
    if (G.lock || !can(el)) return; past(); if (G.stock) G.stock[el]--;
    const [x, y] = spot(ATOMS[el].r * G.z), a = add(el, x, y); a.y = G.h + 40; pick(G.A.length > 1 ? a : null); snd("pick"); settle(a); paintTray(); talk();
  }
  const can = el => { if (G.stock ? G.stock[el] > 0 : G.A.length < 9) return true; if (!G.stock) { snd("ng"); tip("玉がいっぱいです。いらない玉は、2回続けて押すと消えます"); } return false; };
  function shelf(id) {
    if (G.lock || !G.shelf[id]) return; past(); G.shelf[id]--;
    const l = layout(id, G.z), [x, y] = spot(l.w / 2), as = putMol(id, x, y); as.forEach(a => a.y += G.h); pick(null); snd("pick"); settle(); paintTray(); check();
  }
  function paintTray() {
    app.querySelectorAll("[data-e]").forEach(b => { if (G.stock) { const n = G.stock[b.dataset.e]; $("em", b).textContent = n; b.disabled = !n; } });
    app.querySelectorAll("[data-s]").forEach(b => { b.disabled = !G.shelf[b.dataset.s]; if (b.disabled) b.classList.remove("pu"); });
    const u = $("#un"); if (u) u.disabled = !G.past.length;
  }

  /* 玉を消す：2回続けて押す・「玉を消す」を押してから玉を押す・下へ引き出す */
  const erasable = q => q.play === "build" && !!(q.tray || q.stock);
  function rub(l) {
    l.forEach(a => { nbr(a).forEach(n => frag(n).forEach(f => { f.v3 = 0; f.zz = 0; })); G.B = G.B.filter(b => b.a !== a.i && b.b !== a.i); a.d.remove(); G.A = G.A.filter(x => x !== a); if (G.stock) G.stock[a.el]++; });
    G.made = state().c; pick(null); snd("key"); check(1); if (!G.lock) tip("消しました。「1つもどす」で、もどせます");
  }
  function eraser() {
    if (G.lock) return; if (G.sel) { past(); return rub([G.sel]); }
    G.er = !G.er; $("#er").setAttribute("aria-pressed", G.er); snd("tap"); G.er ? tip("消したい玉を押してください。終わったら、もう一度「玉を消す」") : talk();
  }

  /* 1つもどす */
  const shot = () => JSON.stringify({ A: G.A.map(a => [a.i, a.el, a.tx, a.ty, a.v3 ? 1 : 0, a.zz || 0, a.vi || 0]), B: G.B, s: G.stock, h: G.shelf, n: G.n });
  function past() { quit(1); G.past.push(shot()); if (G.past.length > 60) G.past.shift(); }
  function undo() {
    if (G.lock || !G.past.length) return; const p = JSON.parse(G.past.pop()), old = G.A;
    G.A = p.A.map(([i, el, x, y, v3, zz, vi]) => { const o = old.find(a => a.i === i) || {}; const a = { i, el, x: o.x ?? x, y: o.y ?? y, tx: x, ty: y, ph: o.ph || 0, d: o.d, v3, zz, vi }; if (!a.d) body(a); return a; });
    old.forEach(a => { if (!G.A.some(b => b.i === a.i)) a.d.remove(); });
    G.B = p.B; G.stock = p.s; G.shelf = p.h; G.n = p.n; G.made = state().c; pick(null); snd("key"); paintTray(); quit(G.past.length); talk();
  }

  /* 重なりをほどき、画面の中に入れる */
  function settle(keep) {
    const F = frags(), mv = (f, x, y) => f.forEach(a => { a.tx += x; a.ty += y; });
    for (let k = 0; k < 60; k++) {
      let moved = 0;
      for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
        let wx = 0, wy = 0, wm = 0;
        F[i].forEach(a => F[j].forEach(b => { const d = Math.hypot(b.tx - a.tx, b.ty - a.ty) || .01, m = R(a) + R(b) + 16 * G.z - d; if (m > wm) { wm = m; wx = (b.tx - a.tx) / d || 1; wy = (b.ty - a.ty) / d; } }));
        if (wm > .3) { moved = 1; const s = wm * .5; mv(F[i], -wx * s, -wy * s); mv(F[j], wx * s, wy * s); }
      }
      F.forEach(f => {
        const g = 7, l = Math.min(...f.map(a => a.tx - R(a))) - g, r = Math.max(...f.map(a => a.tx + R(a))) + g - G.w, t = Math.min(...f.map(a => a.ty - R(a))) - g, b = Math.max(...f.map(a => a.ty + R(a))) + g - G.h;
        const x = l < 0 ? -l : r > 0 ? -r : 0, y = t < 0 ? -t : b > 0 ? -b : 0; if (x || y) mv(f, x, y);
      });
      if (!moved) break;
    }
  }

  /* つなげる場所。a を（つながった仲間ごと）動かして、相手 h の手につける */
  function slots(a) {
    if (!a || !free(a)) return [];
    const F = frag(a), out = [], m = G.model && G.q.goal.H2O ? WATER.map(rad) : null, fan = [0, 1, 2, 3, 4, 5].map(k => k * Math.PI / 3), auto = G.q.play === "puz";
    G.A.forEach(h => {
      if (F.includes(h) || !free(h)) return;
      const H = frag(h), d = L(a, h), cur = ang(h, a); let dirs, one = true;
      const taken = nbr(h).map(n => ang(h, n));
      if (auto) dirs = best(h, a, taken, cur);
      else if (h.el === "O" && a.el === "H") { dirs = m || fan; one = false; dirs = dirs.filter(v => taken.every(t => gap(t, v) > .6)); }
      else if (h.el === "C" && F.length === 1 || h.el === "N" && a.el === "H") { one = false; dirs = fan.map(v => v + (taken[0] || 0)).filter(v => taken.every(t => gap(t, v) > .6)); }
      else if (h.el === "H" || h.el === "Cl") dirs = [cur, ...fan];
      else if (h.el === "H" && a.el === "O" && m) { dirs = m.map(v => v + Math.PI); if (nbr(a).length) dirs = [cur, ...dirs]; }
      else if (F.length > 1 || H.length > 1 || a.el !== h.el) dirs = [cur, ...fan];
      else dirs = [0, Math.PI];
      let c = dirs.map(v => ({ h, a, x: h.tx + Math.cos(v) * d, y: h.ty + Math.sin(v) * d }));
      c = c.filter(s => F.every(f => H.every(g => f === a && g === h || Math.hypot(f.tx - a.tx + s.x - g.tx, f.ty - a.ty + s.y - g.ty) > R(f) + R(g) - 2)));
      if (!one) c = c.filter(s => s.x > 12 && s.x < G.w - 12 && s.y > 12 && s.y < G.h - 12);
      c.forEach(s => s.o = Math.hypot(s.x - a.tx, s.y - a.ty));
      if (one) c = c.sort((p, q) => p.o - q.o).slice(0, 1);
      out.push(...c);
    });
    // ほかの玉の上に重なる所は出さない
    return auto ? out : out.filter(s => G.A.every(b => F.includes(b) || b === s.h || Math.hypot(b.tx - s.x, b.ty - s.y) > R(b) + 6));
  }
  // 使い切りの問題では、つなぐ向きは自動で決める（形はもう知っている）
  function best(h, a, taken, cur) {
    if (!taken.length) return [cur, cur + .5, cur - .5, cur + 1, cur - 1, cur + 2, cur - 2, cur + 3];
    if (h.el === "C" && nbr(h)[0].el === "O") return [taken[0] + Math.PI];
    if (h.el === "O") return [taken[0] + rad(104.5), taken[0] - rad(104.5)];
    return Array.from({ length: 24 }, (_, k) => k * Math.PI / 12).map(v => [Math.min(...taken.map(t => gap(t, v))), v]).sort((p, q) => q[0] - p[0]).slice(0, 6).map(v => v[1]);
  }
  function join(s) {
    const { a, h } = s, n = Math.min(3, free(a), free(h)), dx = s.x - a.tx, dy = s.y - a.ty; if (!n) return;
    frag(a).forEach(f => { f.tx += dx; f.ty += dy; });
    G.B.push({ a: h.i, b: a.i, n, t: performance.now() }); G.step = (G.step || 0) + 1;
    pick(null); snd("ord", Math.min(8, G.step)); settle(); check();
  }
  function cut(b) {
    past(); G.B = G.B.filter(x => x !== b); const p = at(b.a), q = at(b.b); frag(p).concat(frag(q)).forEach(a => { a.v3 = 0; a.zz = 0; });
    const fp = frag(p), fq = frag(q), v = ang(p, q);
    (fp.length < fq.length ? fp : fq).forEach(f => { const s = fp.length < fq.length ? -1 : 1; f.tx += s * Math.cos(v) * 26; f.ty += s * Math.sin(v) * 26; });
    G.step = 0; snd("whoosh"); pick(null); settle(); check(true);
  }
  function pick(a) { G.sel = a; G.A.forEach(x => x.d.classList.toggle("sel", x === a)); }

  /* ---- 指の動き ---- */
  const pos = e => { const r = G.sg.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const mid = b => { const p = at(b.a), q = at(b.b), d = Math.hypot(q.tx - p.tx, q.ty - p.ty), t = (R(p) + (d - R(p) - R(q)) / 2) / d; return { x: p.tx + (q.tx - p.tx) * t, y: p.ty + (q.ty - p.ty) * t }; };
  const far = (p, x, y) => Math.hypot(p.x - x, p.y - y);
  const near = (l, f) => l.map(v => [f(v), v]).sort((p, q) => p[0] - q[0])[0];
  function track(mv, up) {
    const g = G, m = e => { if (G === g) mv(e); }, u = e => { removeEventListener("pointermove", m); removeEventListener("pointerup", u); removeEventListener("pointercancel", u); if (G === g) up(e); };
    addEventListener("pointermove", m); addEventListener("pointerup", u); addEventListener("pointercancel", u);
  }
  function down(e) {
    if (G.lock || G.drag || G.busy) return; e.preventDefault(); const p = pos(e); let hit = null;
    if (G.sel && G.q.play !== "puz") { const s = near(slots(G.sel), v => far(p, v.x, v.y)); if (s && s[0] < 26) hit = { s: s[1] }; }
    const b = near(G.B, v => { const m = mid(v); return far(p, m.x, m.y); }), a = near(G.A, v => far(p, v.tx, v.ty) - R(v));
    if (!hit && b && b[0] < 13) hit = { b: b[1] };
    if (!hit && a && a[0] < 6) hit = { a: a[1] };
    if (!hit && b && b[0] < 25) hit = { b: b[1] };
    if (!hit && a && a[0] < 14) hit = { a: a[1] };
    G.busy = 1; let moved = false;
    track(ev => { const c = pos(ev); if (!moved && far(c, p.x, p.y) > 7) { moved = true; if (hit && hit.a) grab(hit.a, p); } if (G.drag) drag(c); },
      ev => { G.busy = 0; if (moved) return G.drag && drop(ev.type === "pointercancel"); if (ev.type === "pointercancel") return; if (!hit) return pick(null); if (hit.s) { past(); join(hit.s); } else if (hit.b) cut(hit.b); else tap(hit.a); });
  }
  function tap(a) {
    const now = performance.now(), twice = G.la === a && now - G.lt < 420; G.la = a; G.lt = now;
    if (erasable(G.q) && (G.er || twice)) { past(); return rub([a]); }
    if (twice && G.q.play !== "build" && nbr(a).length) { past(); nbr(a).forEach(n => frag(n).forEach(f => { f.v3 = 0; f.zz = 0; })); G.B = G.B.filter(b => b.a !== a.i && b.b !== a.i); snd("key"); settle(); G.made = state().c; pick(null); order(); paintTray(); return talk(null, 1); }
    if (!free(a)) { snd("key"); pick(null); return tip(erasable(G.q) ? "手は、全部つながっています。いらない玉は、2回続けて押すと消えます" : "手は、全部つながっています。光の線を押すと、はなせます"); }
    if (G.sel && G.sel !== a) { const s = near(slots(G.sel).filter(v => v.h === a), v => v.o); if (s) { past(); G.la = null; return join(s[1]); } }
    pick(G.sel === a ? null : a); snd("key");
    if (G.sel) tip(slots(a).length ? G.q.play === "puz" ? "光っている玉を押すと、つながる" : "光っている所を押すと、つながる" : "つなぐ相手の玉がありません");
  }
  function grab(a, p) {
    past(); pick(null); const n = nbr(a), leaf = n.length === 1 && nbr(n[0]).length > 1;
    G.drag = leaf && !free(a) && !n[0].v3 && G.q.play !== "puz" ? { a, turn: n[0] } : { a, f: frag(a), ox: p.x, oy: p.y, s: frag(a).map(f => [f.tx, f.ty]) };
  }
  function drag(c) {
    const D = G.drag;
    if (D.turn) {                                                      // つながった端の玉は、まわりを回せる
      const o = D.turn, v = Math.atan2(c.y - o.ty, c.x - o.tx), d = L(D.a, o);
      if (nbr(o).every(n => n === D.a || gap(ang(o, n), v) > rad(46))) { D.a.tx = o.tx + Math.cos(v) * d; D.a.ty = o.ty + Math.sin(v) * d; D.a.x = D.a.tx; D.a.y = D.a.ty; }
      return;
    }
    D.f.forEach((f, i) => { f.tx = f.x = D.s[i][0] + c.x - D.ox; f.ty = f.y = D.s[i][1] + c.y - D.oy; });
    const all = D.f.filter(free).flatMap(slots), h = near(all, v => v.o); D.sl = all;
    const was = G.hot; G.hot = h && h[0] < 46 * G.z + 8 ? h[1] : null; if (G.hot && !was) snd("key");
  }
  function drop(cancel) {
    const D = G.drag, h = G.hot; G.drag = G.hot = null;
    if (cancel) return undo();
    if (h) return join(h);
    if (D.fresh && D.a.ty > G.h + 4) { G.drag = null; return undo(); }   // 棚へもどした
    if (erasable(G.q) && !D.turn && D.a.ty > G.h + 4) return rub(D.f);          // 下へ引き出して消す
    settle(); check();
  }
  function trayDown(e, el) {
    if (G.lock || G.busy) return; e.preventDefault(); G.busy = 1; const p = pos(e); let on = false;
    track(ev => {
      const c = pos(ev);
      if (!on && far(c, p.x, p.y) > 9) { if (!can(el)) { on = null; return; } if (on === null) return; on = true; past(); if (G.stock) G.stock[el]--; const a = add(el, c.x, c.y); snd("pick"); paintTray(); pick(null); G.drag = { a, f: [a], ox: c.x, oy: c.y, s: [[c.x, c.y]], fresh: 1 }; }
      if (G.drag) drag(c);
    }, ev => { G.busy = 0; if (G.drag) drop(ev.type === "pointercancel"); else if (on === false && ev.type !== "pointercancel") spawn(el); });
  }

  /* ---- 判定 ---- */
  function tidy(f) {                                                   // 正しい角度にそろえる
    const w = what(f), o = hub0(f);
    if (V3[w]) { const l = L(o, nbr(o)[0]), P = SUBS[w].pos; nbr(o).sort((a, b) => a.ty - b.ty || a.tx - b.tx).forEach((h, i) => { const v = P[i + 1]; h.tx = o.tx + v[1] * l; h.ty = o.ty + v[2] * l; h.zz = v[3]; h.vi = i; }); return; }
    if (w === "H2O2" && G.q.play === "puz") {                          // 水素は、酸素どうしの線の反対側に1つずつ
      const O = f.filter(a => a.el === "O"); O.forEach((a, i) => { const h = nbr(a).find(n => n.el === "H"), v = ang(a, O[1 - i]) + rad(100), l = L(a, h); h.tx = a.tx + Math.cos(v) * l; h.ty = a.ty + Math.sin(v) * l; }); return;
    }
    if (w !== "H2O" && w !== "CO2") return;
    const [p, q] = nbr(o); let u = ang(o, p), v = ang(o, q), d = v - u; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    const c = u + d / 2, h = rad(w === "CO2" ? 90 : 52.25) * Math.sign(d || 1), l = L(o, p);
    p.tx = o.tx + Math.cos(c - h) * l; p.ty = o.ty + Math.sin(c - h) * l; q.tx = o.tx + Math.cos(c + h) * l; q.ty = o.ty + Math.sin(c + h) * l;
  }
  function state() {
    const F = frags(), c = {}, bad = []; let open = 0, odd = 0;
    F.forEach(f => { const w = what(f); if (!w) open++; else if (wrong(f)) bad.push(f); else { c[w] = (c[w] || 0) + 1; if (w === "?") odd++; } });
    return { F, c, bad, open, odd };
  }
  function check(cutting) {
    let s = state();
    s.F.forEach(f => { const w = what(f); if (V3[w] && G.q.form !== w) hub0(f).v3 = 1; if (w && w !== "?" && (!wrong(f) || G.q.play === "puz")) tidy(f); }); settle(); s = state();
    if (G.q.form) ask(s.bad.find(f => V3[what(f)]));
    let nw = null;
    for (const k in s.c) if (s.c[k] > (G.made[k] || 0) && k !== "?") nw = k;
    G.made = s.c;
    if (G.q.play === "puz") return puzCheck(s, nw);
    if (nw) { s.F.filter(f => what(f) === nw).forEach(flash); if (!sv.found[nw]) { sv.found[nw] = 1; save(); G.fresh = (G.fresh || []).concat(nw); } }
    const q = G.q, ok = q.play === "react" ? !s.open && !s.bad.length && s.F.every(f => q.goal[what(f)]) && Object.keys(q.goal).every(k => s.c[k])
      : Object.keys(q.goal).every(k => (s.c[k] || 0) >= q.goal[k]) && (!q.stock || !Object.values(G.stock).some(Boolean) && !s.open) && (!q.only || !s.open && s.F.every(f => q.goal[what(f)]));
    if (ok) return win();
    if (nw) snd("combo", 1);
    paintTray(); talk(nw, cutting);
  }
  function flash(f) { f.forEach(a => { a.d.classList.remove("lit"); void a.d.offsetWidth; a.d.classList.add("lit"); }); }
  const nameOf = k => `${SUBS[k].name} ${ft(SUBS[k].f)}`;

  /* 今のようすに合わせた、ひとこと */
  function talk(nw, cutting) {
    const q = G.q, s = state();
    if (s.bad.length && G.q.form) return tip("数は合っています。本当の形は、どちらでしょう");
    if (s.bad.length) { snd("hint"); return tip("数は合っています。形がちがいます。端の玉は、指で回せます"); }
    if (q.play === "puz") return puzTalk(nw, s);
    if (s.odd) return tip("つながりました。でも、この研究室では使わない組み合わせです");
    if (nw === "H2O2") return tip("過酸化水素 H₂O₂ を見つけた！ 問題は「" + q.t + "」です");
    if (q.play === "react") {
      const o = s.F.filter(f => f.length === 1 && f[0].el === "O").length, h = G.A.filter(a => a.el === "H" && free(a)).length;
      if (o === 1 && !h && s.open === 1) { if (G.shelf.H2O) $("[data-s]").classList.add("pu"); return tip(s.c.H2O ? "酸素の玉が1つ余っています。もう1つの水も分けてみよう" : "酸素の玉が1つ余りました。酸素の気体は、玉2つで1組です"); }
      if (nw && nw !== "H2O") return tip(`${nameOf(nw)} ができた！ 残りの玉も組にしよう`);
      if (s.open) return tip("はなれた玉を、べつの組み合わせでつなぐ");
      return tip(q.tip);
    }
    if (nw && !q.goal[nw]) return tip(`${nameOf(nw)} ができました。問題は「${q.t}」です。光の線を押すと、はなせます`);
    if (nw) return tip(`${SUBS[nw].name}が1つできた！ あと${q.goal[nw] - s.c[nw]}つ`);
    if (G.sel && slots(G.sel).length) return tip("光っている所を押すと、つながる");
    const half = G.A.find(a => ATOMS[a.el].hands > 1 && nbr(a).length && free(a)); if (half) return tip(`${ATOMS[half.el].name}の手が、あと${free(half)}本 空いています`);
    if (cutting) return tip("玉がはなれました");
    if (G.A.length === 1 && free(G.A[0])) return tip("もう1つ、玉を出してみよう");
    tip(q.tip);
  }
  function tip(t) { const e = $("#tip"); if (!e || e.dataset.t === t) return; e.dataset.t = t; e.classList.remove("in"); void e.offsetWidth;
    $("span", e).innerHTML = (t.match(/[^。、！？]+[。、！？]?/g) || []).map(p => `<span class="ph">${p.trim()}</span>`).join("");   // 文の切れ目で折り返す
     e.classList.add("in"); }

  /* ヒント：押すたびに、ようす → 何が → どこ → 見本 */
  function hint() {
    if (G.lock) return; snd("hint"); const q = G.q, s = state(), lv = Math.min(4, ++G.hint); G.helped = 1;
    if (q.play === "puz") return puzHint(lv);
    if (q.form && s.bad.length) return tip(lv > 1 ? "立体の方です。ゆっくり回して見てください" : "玉は、平らな紙の上ではなく、空間の中にあります");
    if (s.bad.length) { if (lv > 1 && !G.model) model(); return tip(lv > 1 ? "右上の見本を見てください。端の玉は、指で回せます" : q.goal.CO2 ? "二酸化炭素は、まっすぐな形です。端の玉を回してみよう" : "水は、まっすぐな形ではありません。端の玉を回してみよう"); }
    if (q.play === "react") {
      const T = ["まず、光の線を押して、水を玉に分けます", "同じ色の玉どうしをつなぎます。水素は2つで1組、酸素も2つで1組です", G.shelf.H2O ? "水1つでは、酸素の玉が1つしかありません。棚から、もう1つ水を出します" : "水を2つとも分けると、酸素の玉が2つになります", "できあがりは、水素の分子が2つと、酸素の分子が1つです"];
      if (lv === 3 && G.shelf.H2O) $("[data-s]").classList.add("pu"); return tip(T[lv - 1]);
    }
    const need = {}, have = {}; Object.keys(ATOMS).forEach(e => have[e] = 0); for (const k in q.goal) SUBS[k].pos.forEach(([e]) => need[e] = (need[e] || 0) + q.goal[k]);
    G.A.forEach(a => have[a.el]++);
    const lack = Object.keys(need).filter(e => have[e] < need[e]).map(e => `${ATOMS[e].name}の玉が、あと${need[e] - have[e]}つ`), over = Object.keys(have).filter(e => have[e] > (need[e] || 0)).map(e => ATOMS[e].name);
    if (lv === 1) return tip(s.open ? "まだ空いている手があります。玉から出ている短い線が「手」です" : G.A.length ? "できた物が、問題とちがいます。光の線を押すと、はなせます" : "まず、棚の玉を押して出します");
    if (lv === 2) return tip(lack.length ? lack.join("、") + "必要です" : over.length ? over.join("と") + "の玉が多いです。2回続けて押すと消えます" : "玉はそろっています。あとは、つなぎ方です");
    if (lv === 3) { const a = G.A.find(v => free(v) && slots(v).length); if (a) { pick(a); return tip("光っている所を押すと、つながる"); } return tip(q.h3 || q.goal.H2O2 && "先に、酸素に水素を1つずつつけます。そのあと酸素どうしをつなぎます" || q.goal.H2O ? "水は、酸素の玉がまん中です。その両側に、水素をつなぎます" : "同じ玉どうしをつなぎます"); }
    if (!G.model) model(); tip("右上に見本を出しました。同じ形に作ってみよう");
  }

  /* ---- 完成 ---- */
  function win() {
    const g = G, q = g.q, first = !sv.seen[q.id]; g.lock = true; pick(null); g.A.forEach(a => a.d.classList.remove("lit")); paintTray();
    mark(q, g.helped); tip("");
    setTimeout(() => { if (G !== g) return; flash(g.A); snd("fanfare"); }, first ? 330 : 120);
    let gone = false; const show = () => { if (gone || G !== g) return; gone = true; winSheet(q, g); };
    setTimeout(show, calm ? 200 : first ? 1250 : 620); setTimeout(() => { if (G === g) g.sg.onpointerdown = show; }, 200);
  }
  const nextOf = q => { const m = q.om || q.free ? -1 : mains.findIndex(x => x.id === q.id); return m >= 0 && mains[m + 1] ? mains[m + 1].id : null; };
  function winSheet(q, g) {
    const ks = Object.keys(q.goal), nx = nextOf(q);
    const k = ks[0];
    const picts = q.play === "react" ? `<div style="display:flex;justify-content:center;align-items:center;gap:20px">${fig("H2", .55)}${fig("H2", .55)}${fig("O2", .55)}</div>` : ks.map(i => q.goal[i] > 1 ? `<div style="display:flex;justify-content:center;gap:26px">${fig(i, .66).repeat(q.goal[i])}</div>` : spin(i, .84)).join("");
    const nm = q.play === "react" ? "水素と酸素" : SUBS[k].name + (q.goal[k] > 1 ? `が${q.goal[k]}つ` : ""), f = q.play === "react" ? `${fm("H2")} と ${fm("O2")}` : (q.goal[k] > 1 ? q.goal[k] : "") + fm(SUBS[k].f);
    done(`${picts}<h2 style="margin-top:12px">${nm}</h2><div class="f">${f}</div>`, q, nx, (g.fresh || []).length);
  }
  function done(head, q, nx, fresh) {
    quit(0);
    const N = nx && byId(nx), over = N ? N.ch !== q.ch : q.ch === UNITS.length && !q.om && !q.free;
    if (q.om) nx = null; else if (N && over) view = () => list(N.ch);
    sheet(`${head}${fresh ? '<span class="nw">カードに「作った」の印</span>' : ""}<p>${q.end}</p>${over ? `<p class="un1">${tut(q) ? "チュートリアルが終わりました。ここからレッスンです。" : `レッスン${q.ch - 1}「${unit(q).t}」が終わりました。${N ? `次は「${unit(N).t}」です。` : "これで全部です。"}`}</p>` : q.id === "q4" && !q.om ? '<p class="un1">玉のつなぎ方は、ここまでです。次は、反応式の読み方です。</p>' : ""}${q.note ? `<p class="nt">${q.note}</p>` : q.free || q.play === "puz" || q.play === "quiz" ? "" : '<p class="nt">絵は、つながり方を見るためのモデルです。</p>'}
      <div class="sb"><button class="go g" data-h>もどる</button><button class="go r" data-n>${q.om ? "次のおまかせ" : over && !N ? "おまかせへ" : over ? tut(q) ? "レッスンへ" : "次のレッスンへ" : nx ? "次の問題" : "もう一度"}</button></div>`, (o, shut) => {
      $("[data-h]", o).onclick = () => { snd("tap"); shut(); back(); };
      $("[data-n]", o).onclick = () => { snd("tap"); shut(); start(q.om || over && !N ? random() : N || q); };
    });
  }

  /* 平らな形と、立体の形から選ぶ */
  const FLAT = { CH4: [["C", 0, 0], ["H", 0, -1], ["H", 1, 0], ["H", 0, 1], ["H", -1, 0]], NH3: [["N", 0, 0], ["H", 0, -1], ["H", .87, .5], ["H", -.87, .5]] };
  function ask(f) {
    const e = $("#tr"); if (!f) { if (G.asking) { G.asking = 0; e.innerHTML = G.trHTML; bindTray(); } return; }
    if (G.asking) return; G.asking = 1; G.trHTML = e.innerHTML; const id = what(f); snd("hint");
    const o = [`<button class="fm" data-f="0">${fig(id, .32, FLAT[id])}<span>平らな形</span></button>`, `<button class="fm" data-f="1">${spin(id, .3)}<span>立体の形</span></button>`]; if (Math.random() < .5) o.reverse();
    e.innerHTML = o.join(""); spinGo(e);
    e.querySelectorAll(".fm").forEach(b => b.onclick = () => {
      if (G.lock) return; const c = state().bad.find(x => V3[what(x)]); if (!c) return;
      if (b.dataset.f === "0") { snd("ng"); G.helped = 1; b.disabled = true; return tip(G.q.no); }
      hub0(c).v3 = 1; snd("chord"); check();
    });
  }

  /* =====================================================================
     使い切り：最初から出ている玉を、カードの物質だけに組む
     ===================================================================== */
  const IDS = Object.keys(SUBS).filter(k => !SUBS[k].solid), CNT = {}; IDS.forEach(k => { CNT[k] = {}; SUBS[k].pos.forEach(([e]) => CNT[k][e] = (CNT[k][e] || 0) + 1); });
  const atoms = t => Array.isArray(t) ? t : t.match(/[A-Z][a-z]?/g);
  const tally = t => { const c = {}; atoms(t).forEach(e => c[e] = (c[e] || 0) + 1); return c; };
  function solve(st) {                                                 // 使い切る組み方を全部出す
    const out = [], go = (i, r, c) => {
      if (Object.values(r).every(v => !v)) { out.push(c); return; } if (i >= IDS.length) return;
      for (let k = 0; ; k++) { const q = { ...r }; let ok = true; for (const e in CNT[IDS[i]]) { q[e] = (q[e] || 0) - k * CNT[IDS[i]][e]; if (q[e] < 0) ok = false; } if (!ok) break; go(i + 1, q, k ? { ...c, [IDS[i]]: k } : c); }
    }; go(0, st, {}); return out;
  }
  const tally0 = l => l.reduce((c, k) => (c[k] = (c[k] || 0) + 1, c), {});
  const size0 = c => Object.values(c).reduce((a, b) => a + b, 0), same = (a, b) => IDS.every(k => (a[k] || 0) === (b[k] || 0));
  const fits = (q, c) => (!q.make || same(q.make, c)) && (!q.n || size0(c) === q.n) && (!q.kinds || Object.keys(c).length === q.kinds) && (!q.ban || !c[q.ban]);
  const eqTx = (c, o) => (o ? Object.keys(o) : IDS).filter(k => c[k]).map(k => (c[k] > 1 ? c[k] : "") + fm(SUBS[k].f)).join(" ＋ ");
  const nmTx = c => IDS.filter(k => c[k]).map(k => SUBS[k].name + (c[k] > 1 ? `が${c[k]}つ` : "が1つ")).join("、");
  function random() {                                                  // おまかせ：進みぐあいに合わせて、答えのある問題を作る
    if (nDone(1) >= UNITS[0].q.length && Math.random() < .35) { const l = QUESTS.filter(q => q.play === "eq" && !q.guide && q.id !== sv.last), q = l[Math.floor(Math.random() * l.length)]; sv.last = q.id; save(); return { ...q, om: 1, lv: "おまかせ" }; }
    const hard = nDone(3) >= 5 || sv.om >= 5, P = ["H2", "O2", "N2", "H2O", "H2O", "CO2", "CO2", "NH3", "NH3", "CH4", "CH4", "HCl", "Cl2"];
    for (let i = 0; i < 6000; i++) {
      const n = hard ? 3 + (Math.random() < .35 ? 1 : 0) : 2, pk = Array.from({ length: n }, () => P[Math.floor(Math.random() * P.length)]), l = pk.flatMap(k => SUBS[k].pos.map(p => p[0])).sort(), set = l.join("");
      if (l.length < (hard ? 7 : 5) || l.length > 11 || set === sv.last || new Set(l).size < (hard ? 3 : 2)) continue;
      const all = solve(tally(l)), hit = all.filter(c => size0(c) === n); if (hard && all.length < 2 || hit.length > 2) continue;
      sv.last = set; save(); return { id: "om", om: 1, free: 1, lv: "おまかせ", t: `全部の玉で、分子を${n}つ`, s: "玉を1つも残さずに組む", play: "puz", set, n, end: "" };
    }
    return byId("p6");
  }
  function puz(q) {
    const T = q.from ? q.from.flatMap(k => SUBS[k].pos.map(p => p[0])) : atoms(q.set);
    G = { q, A: [], B: [], n: 0, z: 1, sel: null, drag: null, hot: null, past: [], hint: 0, made: {}, lock: false, goal: {}, ways: [], ans: solve(tally(T)).filter(c => fits(q, c)) };
    app.innerHTML = `<main class="pl wall"><div class="top">${XB}<b>${q.lv}</b><button id="re">全部ばらす</button></div>
      <div class="q"><h1>${q.t}</h1><p>${q.s}</p></div><div class="stage" id="sg"><canvas id="cv"></canvas></div>
      <div class="tip" id="tip" aria-live="polite"><span></span></div><div class="tray" id="tr"><div class="od" id="od"></div></div>
      <div class="bt"><button class="g" id="un">1つもどす</button><button class="r" id="hi">ヒント</button></div></main>`;
    scrollTo(0, 0); G.sg = $("#sg"); G.cv = $("#cv"); size();
    const N = T.length; G.z = Math.max(.54, Math.min(.86, Math.sqrt(G.w * G.h / (N * 21500))));
    spread(q.from ? q.from.slice() : T).forEach(([e, x, y]) => q.from ? putMol(e, x, y) : add(e, x, y)); settle(); G.made = state().c; G.A.forEach(a => { a.x = a.tx; a.y = a.ty; });
    $("#bk").onclick = () => { snd("tap"); back(); }; $("#un").onclick = undo; $("#hi").onclick = hint; G.sg.onpointerdown = down;
    $("#re").onclick = () => { if (G.lock || !G.B.length) return; past(); snd("whoosh"); scatter(); };
    order(); paintTray(); tip(q.tip || "玉を押して、つなぐ相手を押す"); loop(G);
  }
  function spread(l) {                                                 // 玉をちらして置く
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    const c = Math.max(3, Math.min(5, Math.round(Math.sqrt(l.length * G.w / G.h)))), n = Math.ceil(l.length / c);
    return l.map((e, i) => { const r = Math.floor(i / c), m = r === n - 1 ? l.length - r * c : c; return [e, G.w * (i % c + .5) / m + (Math.random() - .5) * 14, G.h * (r + .5) / n + (Math.random() - .5) * 14]; });
  }
  function scatter() {
    G.B = []; G.made = {}; G.step = 0; pick(null); const p = spread(G.A.slice()); p.forEach(([a, x, y]) => { a.tx = x; a.ty = y; a.v3 = 0; a.zz = 0; }); settle(); order(); paintTray(); talk();
  }
  // 下の札：作る物、分子の数、見つけた組み方
  function order() {
    const q = G.q, c = state().c, e = $("#od"); if (!e) return; let h = "";
    if (q.make) h = `<p>作る物</p><div>${Object.keys(q.make).map(k => `<span class="cp${(c[k] || 0) >= q.make[k] ? " on" : ""}"><span>${fm(SUBS[k].f)}</span><small>${SUBS[k].name}${q.make[k] > 1 ? ` ${Math.min(c[k] || 0, q.make[k])}/${q.make[k]}` : ""}</small></span>`).join("")}</div>`;
    else if (q.ways) h = `<p>見つけた組み方　<b>${G.ways.length} / ${q.ways}</b></p><div class="wy">${Array.from({ length: q.ways }, (_, i) => `<span class="cp${G.ways[i] ? " on" : ""}"><span>${G.ways[i] ? eqTx(G.ways[i]) : "？"}</span></span>`).join("")}</div>`;
    else { delete c["?"]; h = `<p>いまの分子　<b>${size0(c)}${q.n ? " / " + q.n : ""}</b>${q.kinds ? `　種類　<b>${Object.keys(c).length} / ${q.kinds}</b>` : ""}</p><div>${size0(c) ? `<span class="cp on"><span>${eqTx(c)}</span></span>` : '<span class="cp">まだありません</span>'}</div>`; }
    e.innerHTML = h;
  }
  function puzCheck(s, nw) {
    if (nw) { s.F.filter(f => what(f) === nw).forEach(flash); }
    Object.keys(s.c).forEach(k => { if (k !== "?" && !sv.found[k]) { sv.found[k] = 1; save(); G.fresh = (G.fresh || []).concat(k); } });
    order(); paintTray();
    if (!s.open && !s.odd && !s.bad.length && fits(G.q, s.c)) {
      if (!G.q.ways) { G.last = s.c; return puzWin(); }
      if (G.ways.some(w => same(w, s.c))) { snd("hint"); return tip("その組み方は、もう見つけています。ほかの組み方をさがそう"); }
      G.ways.push({ ...s.c }); order(); if (G.ways.length >= G.q.ways) { G.last = s.c; return puzWin(); }
      G.hint = 0; snd("lvup"); const g = G; g.lock = true; tip("1つ見つけた！ 玉をばらして、ほかの組み方をさがそう");
      return void setTimeout(() => { if (G !== g) return; g.lock = false; g.past = []; const t = $("#tip").dataset.t; scatter(); tip(t); }, calm ? 400 : 1500);
    }
    if (nw) snd("combo", Math.min(3, size0(s.c))); talk(nw);
  }
  function puzTalk(nw, s) {
    const q = G.q, c = { ...s.c }; delete c["?"];
    if (s.odd) return tip("つながりました。でも、この研究室では使わない組み合わせです");
    if (q.from && same(c, tally0(q.from))) return tip(q.tip);
    if (!s.open) {
      if (q.ban && c[q.ban]) return tip(`使い切りました。でも、${SUBS[q.ban].name}の気体ができています`);
      if (q.n && size0(c) !== q.n) return tip(`使い切りました。でも、分子が${size0(c)}つです。${q.n}つにしてみよう`);
      if (q.kinds) return tip(`使い切りました。でも、${Object.keys(c).length}種類あります`);
      return tip("使い切りました。でも、めあての物とちがいます");
    }
    if (G.sel) return tip("光っている玉を押すと、つながる");
    const lone = s.F.filter(f => !what(f)); if (nw && lone.length === 1 && lone[0].length === 1) return tip(`${nameOf(nw)} ができた！ でも、${ATOMS[lone[0][0].el].name}の玉が1つ余ります`);
    if (nw) return tip(`${nameOf(nw)} ができた！`);
    tip(G.B.length ? "光の線を押すと、はなせます" : "玉を押して、つなぐ相手を押す");
  }
  function puzHint(lv) {
    const a = G.ans.filter(c => !G.ways.some(w => same(w, c))), c = a.sort((p, q) => (p.H2O2 || 0) - (q.H2O2 || 0))[0]; if (!c) return;
    const big = ["CH4", "CO2", "NH3", "N2", "H2O2", "H2O", "O2", "H2"].find(k => c[k]);
    if (lv === 1) return tip(G.q.h1 || (G.q.from ? "光の線を押して、玉をはなします。右上の「全部ばらす」も使えます" : 0) || (G.q.n || G.q.kinds) && "手の多い玉から、相手を決めていきます" || "いちばん手の多い玉の相手を、かえてみよう");
    if (lv === 2) return tip(`${SUBS[big].name}が入ります`);
    if (lv === 3 && c.H2O2) return tip("酸素に水素を1つずつつけてから、その酸素どうしをつなぎます");
    tip("できる分子は、" + nmTx(c));
  }
  function puzWin() {
    const g = G, q = g.q, first = !sv.seen[q.id]; g.lock = true; pick(null); mark(q, g.helped); tip(q.from ? "組みかえが、できました" : "全部、使い切りました");
    setTimeout(() => { if (G === g) { g.A.forEach(a => a.d.classList.remove("lit")); flash(g.A); snd("fanfare"); } }, 200);
    let gone = false; const show = () => {
      if (gone || G !== g) return; gone = true; const c = g.last, n = size0(c), z = n > 3 ? .4 : .5, L0 = q.ways ? g.ways : [c];
      const mol = q.ways ? "" : `<div class="ms">${IDS.flatMap(k => Array(c[k] || 0).fill(k)).map(k => fig(k, z)).join("")}</div>`;
      done(`${mol}<h2${mol ? ' style="margin-top:10px"' : ""}>${q.ways ? `${q.ways}とおり、全部見つけた` : q.from ? "組みかえ 成功" : "使い切り 成功"}</h2>${L0.map(w => `<div class="f${L0.length > 1 || n > 2 || q.from ? " lg" : ""}${L0.length > 2 || q.from ? " sm" : ""}">${q.from ? eqTx(tally0(q.from), tally0(q.from)) + " → " : ""}${eqTx(w, q.make)}</div>`).join("")}`, q.om ? { ...q, end: nmTx(c) + `。これで${sv.om}問目です。` } : q, nextOf(q), (g.fresh || []).length);
    };
    setTimeout(show, calm ? 200 : first ? 1250 : 800); setTimeout(() => { if (G === g) g.sg.onpointerdown = show; }, 250);
  }

  /* =====================================================================
     描く（線・手・つなげる所は canvas、玉は絵）
     ===================================================================== */
  function loop(g) {
    let last = performance.now();
    const f = t => {
      if (G !== g || !g.sg.isConnected) return; const k = calm ? 1 : 1 - Math.pow(.000004, Math.min(.05, (t - last) / 1000) ); last = t;
      g.A.forEach(a => { a.x += (a.tx - a.x) * k; a.y += (a.ty - a.y) * k; const r = R(a), up = g.drag && (g.drag.f || [g.drag.a]).includes(a) ? 4 : 0; a.px = a.x; a.py = a.y; let z = a.v3 ? 0 : a.zz || 0;
        if (!g.eq && z && !calm) { const o = nbr(a)[0], w = o && V3[what(frag(o))]; if (w) { const l = R(a) + R(o) + 25 * g.z, v = tilt(w, YAW + Math.sin(t / 1300) * .24, PIT)[a.vi || 0]; a.px += v[0] * l - (a.tx - o.tx); a.py += v[1] * l - (a.ty - o.ty); z = v[2]; } }
        a.d.style.transform = `translate(${a.px - r}px,${a.py - r}px)${z ? ` scale(${1 + z * .16})` : ""}`; a.d.style.filter = z < 0 ? `brightness(${1 + z * .42})` : ""; a.d.style.zIndex = up + (z > .05 ? 4 : z < -.05 ? 2 : 3); });
      draw(g, t); requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }
  function line(c, x1, y1, x2, y2, z, glow) {
    c.lineCap = "round"; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
    c.strokeStyle = `rgba(255,184,74,${.3 + glow * .5})`; c.lineWidth = (12 + glow * 12) * z; c.stroke(); c.strokeStyle = "#ffe9b0"; c.lineWidth = 3.6 * z + 1; c.stroke();
  }
  function draw(g, t) {
    const c = g.c, z = g.z; c.clearRect(0, 0, g.w, g.h);
    g.B.forEach(b => {
      const P = at(b.a), Q = at(b.b), p = { x: P.px, y: P.py }, q = { x: Q.px, y: Q.py }, l = Math.hypot(q.x - p.x, q.y - p.y) || 1, nx = -(q.y - p.y) / l, ny = (q.x - p.x) / l, w = b.t ? Math.max(0, 1 - (t - b.t) / 600) : 0;
      for (let k = 0; k < b.n; k++) { const d = (k - (b.n - 1) / 2) * 12 * z; line(c, p.x + nx * d, p.y + ny * d, q.x + nx * d, q.y + ny * d, z, w); }
      if ((g.q.play === "react" || g.q.play === "puz") && !g.lock) { const m = mid(b), s = 5.5 + Math.sin(t / 380) * 1.2; c.beginPath(); c.arc(m.x + (P.v3 ? q.x - Q.tx : p.x - P.tx), m.y + (P.v3 ? q.y - Q.ty : p.y - P.ty), s, 0, 7); c.fillStyle = "#fff6dd"; c.shadowColor = "#ffc35a"; c.shadowBlur = 12; c.fill(); c.shadowBlur = 0; }
    });
    if (g.eq) return arrow(g);
    g.A.forEach(a => {                                                 // 空いている手
      const n = free(a); if (!n) return; const r = R(a), ns = nbr(a);
      for (let k = 0; k < n; k++) {
        let v;
        if (a.el === "H" || a.el === "Cl") { const o = near(g.A.filter(b => b !== a && free(b) && !nbr(a).includes(b)), b => far(a, b.x, b.y)); v = o ? Math.atan2(o[1].y - a.y, o[1].x - a.x) : a.ph + t / 1600; }
        else if (g.model && g.q.goal.H2O) { const ds = WATER.map(rad).filter(d => ns.every(m => gap(Math.atan2(m.y - a.y, m.x - a.x), d) > .6)); v = ds[k] ?? 0; }
        else if (ns.length) {                                          // 空いた側に、すきまをあけて出す
          const b = ns.map(m => Math.atan2(m.y - a.y, m.x - a.x)).sort((p, q) => p - q); let w = 0, at0 = 0; b.forEach((p, i) => { const q = (b[i + 1] ?? b[0] + 2 * Math.PI) - p; if (q > w) { w = q; at0 = p; } });
          v = n === 1 && ns.length === 1 ? at0 + Math.PI + Math.sin(t / 900 + a.ph) * 1.7 : at0 + w * (k + 1) / (n + 1) + Math.sin(t / 700 + a.ph) * .12;
        }
        else v = a.ph + t / 1700 + k * Math.PI * 2 / n;
        const x = Math.cos(v), y = Math.sin(v), e = r + 13 * z + Math.sin(t / 300 + a.ph) * 1.5; line(c, a.x + x * (r - 2), a.y + y * (r - 2), a.x + x * e, a.y + y * e, z * .7, 0);
        c.beginPath(); c.arc(a.x + x * (e + 3), a.y + y * (e + 3), 5 * z + 1, 0, 7); c.fillStyle = "#ffe9b0"; c.fill();
      }
    });
    let S = g.drag ? g.drag.sl || [] : g.sel ? slots(g.sel) : [];
    if (S.some(s => s.h.el !== s.a.el)) S = S.filter(s => s.h.el !== s.a.el || s === g.hot);   // 水素どうしは、近づけたときだけ光る
    if (g.q.play === "puz") {                                          // つなげる相手を、玉ごと光らせる
      S.forEach(s => { const on = g.hot && g.hot.h === s.h, r = R(s.h) + 7 + Math.sin(t / 220) * 2; c.beginPath(); c.arc(s.h.x, s.h.y, r, 0, 7); c.strokeStyle = on ? "#fff6dd" : "#ffd58a"; c.lineWidth = on ? 6 : 3; c.shadowColor = "#ffc35a"; c.shadowBlur = 16; c.stroke(); c.shadowBlur = 0; });
      return;
    }
    S.forEach(s => {
      const on = g.hot && g.hot.h === s.h && Math.hypot(g.hot.x - s.x, g.hot.y - s.y) < 2, r = on ? R(s.a) : 13 + Math.sin(t / 220) * 1.6;
      c.beginPath(); c.arc(s.x, s.y, r, 0, 7); c.fillStyle = on ? "rgba(255,214,130,.35)" : "rgba(20,44,40,.75)"; c.fill(); c.strokeStyle = "#ffe0a0"; c.lineWidth = on ? 3 : 2; c.setLineDash(on ? [] : [4, 4]); c.stroke(); c.setLineDash([]);
    });
  }

  /* =====================================================================
     式の読み方：絵と式を結びつける問題
     ===================================================================== */
  // "f:2H2O" 式、"p:H2O*2" 絵、"t:…" 文
  function part(v, z) {
    const k = v[0], t = v.slice(2);
    if (k === "t") return `<span class="tx">${t}</span>`; if (k === "f") return `<span class="fxt">${t.replace(/([A-Za-z])(\d)/g, "$1<sub>$2</sub>")}</span>`;
    return `<span class="px">${t.split(">").map(h => `<span>${h.split("+").flatMap(m => { const [id, n] = m.split("*"); return Array(+n || 1).fill(fig(id, z)); }).join("")}</span>`).join('<i class="ar">→</i>')}</span>`;
  }
  function quiz(q) {
    G = { q, quiz: 1, i: 0 }; const g = G;
    const step = () => {
      const s = q.steps[g.i], last = g.i === q.steps.length - 1, pic = s.o[0][0] === "p"; g.ok = 0;
      app.innerHTML = `<main class="pl wall"><div class="top">${XB}<b>${q.lv}</b><span class="dots">${q.steps.map((_, i) => `<i class="${i < g.i ? "on" : i === g.i ? "now" : ""}"></i>`).join("")}</span></div>
        <div class="qz"><h1>${s.a}</h1><div class="show" id="sw">${part(s.show, .55)}</div><div class="os${s.o[0][0] === "t" && s.o.some(o => o.length > 8) ? " col" : ""}">${s.o.map((o, i) => `<button data-o="${i}">${part(o, .36)}</button>`).join("")}</div></div>
        <div class="tip tall" id="tip" aria-live="polite"><span></span></div>
        <div class="bt"><button class="r" id="ok" disabled>${last ? "終わる" : "次へ"}</button></div></main>`;
      scrollTo(0, 0); quit(g.i); tip("正しいと思うものを押す"); $("#bk").onclick = () => { snd("tap"); back(); };
      app.querySelectorAll("[data-o]").forEach(b => b.onclick = () => {
        if (g.ok) return; if (+b.dataset.o !== s.ok) { snd("ng"); g.helped = 1; b.disabled = true; return tip(s.no); }
        g.ok = 1; b.classList.add("yes"); app.querySelectorAll("[data-o]").forEach(x => { if (x !== b) x.disabled = true; }); if (s.pic) $("#sw").innerHTML = part(s.pic, .5); snd("chord"); tip(s.yes); $("#ok").disabled = false;
      });
      $("#ok").onclick = () => {
        if (!last) { snd("tap"); g.i++; return step(); }
        mark(q, g.helped); snd("fanfare"); done(`<h2>${q.t}</h2>`, q, nextOf(q), 0);
      };
    };
    step();
  }

  /* =====================================================================
     反応式：分子の数を変えて、左と右の玉を同じ数にする
     ===================================================================== */
  const MAX = 4;
  function sol(q) {                                                    // いちばん小さい答え
    if (best0[q.id]) return best0[q.id]; const l = q.L.concat(q.R); let b = null;
    const go = k => {
      if (k.length < l.length) { for (let i = 1; i <= MAX; i++) go(k.concat(i)); return; }
      const c = {}; l.forEach((s, i) => SUBS[s].pos.forEach(([e]) => c[e] = (c[e] || 0) + (i < q.L.length ? 1 : -1) * k[i]));
      if (Object.values(c).every(v => !v) && (!b || k.reduce((x, y) => x + y) < b.reduce((x, y) => x + y))) b = k;
    }; go([]); return best0[q.id] = b;
  }
  function eqStart(q) {
    const S = q.L.concat(q.R), nL = q.L.length;
    G = { q, eq: 1, A: [], B: [], n: 0, z: .55, k: S.map(() => 1), S, nL, m: S.map(() => []), hint: 0, lock: false, st: 0 };
    const term = i => `<span class="tm" data-t="${i}"><button data-p="${i}" aria-label="${SUBS[S[i]].name}を1つふやす">＋</button><span class="ln"><b>1</b><span>${fm(SUBS[S[i]].f)}</span></span><button data-d="${i}" aria-label="${SUBS[S[i]].name}を1つへらす">−</button></span>`;
    app.innerHTML = `<main class="pl wall"><div class="top">${XB}<b>${q.lv}</b><button id="re">はじめから</button></div>
      <div class="q"><h1>${q.t}</h1><p>${q.s}</p></div><div class="stage" id="sg"><canvas id="cv"></canvas><small class="sd">はじめ</small><small class="sd sr">できた物</small></div>
      <div class="eq${S.length > 3 ? " w4" : ""}">${q.L.map((_, i) => term(i)).join("<i>+</i>")}<i>→</i>${q.R.map((_, i) => term(i + nL)).join("<i>+</i>")}</div>
      <div class="tl" id="tl"></div><div class="tip" id="tip" aria-live="polite"><span></span></div>
      <div class="bt">${q.guide ? "" : '<button class="g" id="hi">ヒント</button>'}<button class="r" id="ok">これで完成</button></div></main>`;
    scrollTo(0, 0); G.sg = $("#sg"); G.cv = $("#cv"); size(); eqSync(); size(); eqPlace(); G.A.forEach(a => { a.x = a.tx; a.y = a.ty; });
    $("#bk").onclick = () => { snd("tap"); back(); }; $("#re").onclick = () => { snd("tap"); eqStart(q); };
    app.querySelectorAll("[data-p]").forEach(b => b.onclick = () => bump(+b.dataset.p, 1)); app.querySelectorAll("[data-d]").forEach(b => b.onclick = () => bump(+b.dataset.d, -1));
    if (q.guide) guide(); else { $("#hi").onclick = eqHint; tut(q) ? eqTalk(1) : tip("＋と−で、分子の数を変える"); }
    $("#ok").onclick = () => { if (G.lock) return; if (q.guide && !q.guide[G.st].ok) { snd("tap"); G.st++; return guide(); } eqOk(); }; loop(G);
  }
  // 順に教える：押す所だけを光らせ、ほかは押せないようにする
  function guide() {
    const s = G.q.guide[G.st]; tip(s.t); $("#ok").textContent = s.ok ? "これで完成" : "次へ"; $("#ok").disabled = s.p !== undefined;
    app.querySelectorAll(".tm button").forEach(b => { b.disabled = b.dataset.p !== String(s.p); b.classList.toggle("pu", !b.disabled); });
    app.querySelectorAll("#tl [data-e2]").forEach(d => d.classList.toggle("dim", !!s.el && d.dataset.e2 !== s.el));
    G.mark = s.el; G.A.forEach(a => a.d.classList.toggle("mk", !!s.el && a.el === s.el));
  }
  function bump(i, d) {
    if (G.lock) return; const v = G.k[i] + d; if (v < 1 || v > MAX) return; quit(1); G.k[i] = v; snd(d > 0 ? "pick" : "key"); app.querySelectorAll(".tm .pu").forEach(b => b.classList.remove("pu")); eqSync();
    if (G.q.guide) { G.st++; guide(); } else eqTalk();
  }
  function count() { const c = {}; G.S.forEach((s, i) => SUBS[s].pos.forEach(([e]) => { c[e] = c[e] || [0, 0]; c[e][i < G.nL ? 0 : 1] += G.k[i]; })); return c; }
  const even = c => Object.values(c).every(([l, r]) => l === r);
  function eqSync() {
    G.S.forEach((s, i) => {
      while (G.m[i].length < G.k[i]) { const as = putMol(s, 0, 0); as.new = 1; G.m[i].push(as); }
      while (G.m[i].length > G.k[i]) { const as = G.m[i].pop(), id = as.map(a => a.i); as.forEach(a => a.d.remove()); G.A = G.A.filter(a => !as.includes(a)); G.B = G.B.filter(b => !id.includes(b.a)); }
    });
    eqPlace();
    app.querySelectorAll(".tm").forEach((e, i) => { $("b", e).textContent = G.k[i]; $("[data-d]", e).disabled = G.k[i] <= 1; $("[data-p]", e).disabled = G.k[i] >= MAX; });
    $("#tl").innerHTML = Object.entries(count()).map(([e, [l, r]]) => `<div class="${l === r ? "eqq" : ""}" data-e2="${e}" aria-label="${ATOMS[e].name} 左${l} 右${r}">${ball(e, 14)}<span>左<b>${l}</b></span><span>右<b>${r}</b></span></div>`).join("");
  }
  // 横の位置：物の幅に合わせて分ける。矢印の所は広くあける
  const wide = () => G.S.map(s => Math.max(56, layout(s, 1).w)), ARR = 34;
  const cols = () => { const W = wide(), n = W.length, gp = (G.w - ARR - W.reduce((a, b) => a + b, 0) * G.z) / (n + 1); let x = gp; return W.map((w, i) => { if (i === G.nL) x += ARR; const c = x + w * G.z / 2; x += w * G.z + gp; return c; }); };
  function eqPlace() {
    const top = 20, H = G.h - top, rows = Math.max(3, ...G.k), st = Math.min(70, (H - 6) / rows), W = wide();
    G.z = Math.min(.62, (G.w - ARR - 9 * (W.length + 1)) / W.reduce((a, b) => a + b, 0)); G.S.forEach(s => G.z = Math.min(G.z, st * .96 / layout(s, 1).h)); const X0 = cols();
    G.m.forEach((l, i) => l.forEach((as, j) => { const y = top + H / 2 + (j - (l.length - 1) / 2) * st, p = layout(G.S[i], G.z).at; as.forEach((a, k) => { a.tx = X0[i] + p[k].x; a.ty = y + p[k].y; if (as.new) { a.x = a.tx; a.y = a.ty + 26; } a.d.style.cssText = ballCss(a.el, R(a)); }); as.new = 0; }));
  }
  function arrow(g) {
    if (g.fly) return; const c = g.c, X0 = cols(), y = 20 + (g.h - 20) / 2; c.strokeStyle = "#e9c47e"; c.lineWidth = 2.6;
    const W = wide(), x = (X0[g.nL - 1] + W[g.nL - 1] * g.z / 2 + X0[g.nL] - W[g.nL] * g.z / 2) / 2; c.beginPath(); c.moveTo(x - 11, y); c.lineTo(x + 11, y); c.moveTo(x + 4, y - 7); c.lineTo(x + 11, y); c.lineTo(x + 4, y + 7); c.stroke();
  }
  function eqTalk(first) {
    const c = count(); if (even(c)) return tip("左右が、全部同じ数です。「これで完成」を押そう");
    const e = Object.keys(c).sort((a, b) => (a === "O" || a === "H") - (b === "O" || b === "H") || (a === "H") - (b === "H")).find(x => c[x][0] !== c[x][1]), [l, r] = c[e];
    tip(`${ATOMS[e].name}の玉が、${l > r ? "右" : "左"}に${Math.abs(l - r)}つ足りません${first ? "。＋で、分子をふやそう" : ""}`);
  }
  function eqHint() {
    if (G.lock) return; snd("hint"); G.helped = 1; const lv = ++G.hint, c = count(), k = sol(G.q);
    if (even(c)) return G.k.every((v, i) => v === k[i]) ? eqTalk() : tip("もっと小さい数で、そろえられます。−でへらしてみよう");
    if (lv === 1) return tip("小さい数字は変えられません。＋で、分子をまるごとふやします");
    let i = G.k.findIndex((v, j) => v > k[j]), up = 0; if (i < 0) { i = G.k.findIndex((v, j) => v < k[j]); up = 1; }
    $(`.tm [data-${up ? "p" : "d"}="${i}"]`).classList.add("pu"); tip(`${SUBS[G.S[i]].name}を、1つ${up ? "ふやして" : "へらして"}みよう`);
  }
  function eqOk() {
    const c = count(), gcd = (a, b) => b ? gcd(b, a % b) : a;
    if (!even(c)) { snd("ng"); return eqTalk(1); }
    if (G.k.reduce(gcd) > 1) { snd("hint"); return tip("数は合っています。もっと小さい数でも書けます"); }
    // 左の玉が飛んで、右の物に組みかわる
    const g = G, q = g.q, first = !sv.seen[q.id]; g.lock = true; mark(q, g.helped); tip("左の玉を組みかえると、ちょうど右になる");
    G.A.forEach(a => a.d.classList.remove("mk")); const L0 = g.m.slice(0, g.nL).flat(2), R0 = g.m.slice(g.nL).flat(2), ids = L0.map(a => a.i), rest = R0.slice();
    snd("whoosh"); g.fly = 1; R0.forEach(a => a.d.style.opacity = .28); g.B = g.B.filter(b => !ids.includes(b.a));
    L0.forEach(a => { const i = rest.findIndex(b => b.el === a.el), b = rest.splice(i, 1)[0]; a.tx = b.tx; a.ty = b.ty; });
    setTimeout(() => { if (G !== g) return; R0.forEach(a => a.d.style.opacity = 1); L0.forEach(a => a.d.remove()); g.A = g.A.filter(a => !L0.includes(a)); flash(R0); snd("fanfare"); }, calm ? 50 : 720);
    setTimeout(() => { if (G !== g) return; done(`<h2 style="font-size:24px">${q.t}</h2><div class="f lg${g.S.length > 3 ? " sm" : ""}">${eqTex(q)}</div>`, q, nextOf(q), 0); }, calm ? 200 : first ? 1700 : 1250);
  }

  /* 都の地図から入る所。画面が入れかわったら、動いているものを止める */
  BR.SCREENS.genso = { html: () => '<div class="gz"></div>', bind(r) { app = $(".gz", r); load(); hub(); } };
  window.Genso = { get g() { return G; }, get sv() { return sv; }, slots, solve, random, fits, tally, hub, list, cards, start, sol, QUESTS, UNITS, SUBS, ATOMS };   // 確かめ用
})();
