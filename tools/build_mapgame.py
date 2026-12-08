#!/usr/bin/env python3
"""v1.47.0 地図ピン打ちの地図データ（data/mapgame.json）を作る。
地図の形：Natural Earth（パブリックドメイン・https://www.naturalearthdata.com/about/terms-of-use/）
必要：pip install shapely ／ ネット（GitHub の natural-earth-vector）
使い方：python3 tools/build_mapgame.py"""
import os, json, math, urllib.request
from shapely.geometry import shape, box, Polygon, MultiPolygon
from shapely.affinity import translate  # 沖縄は枠の中で1.6倍（距離はその分ずれる）
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = "/tmp/mapdl"; os.makedirs(CACHE, exist_ok=True)
B = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"
def load(name):
    p = os.path.join(CACHE, name)
    if not os.path.exists(p): urllib.request.urlretrieve(B + name, p)
    return json.load(open(p, encoding="utf-8"))

# 都道府県：[名前, 県庁所在地, 一言]
PREF = {"北海道": "札幌市", "青森県": "青森市", "岩手県": "盛岡市", "宮城県": "仙台市", "秋田県": "秋田市", "山形県": "山形市", "福島県": "福島市",
 "茨城県": "水戸市", "栃木県": "宇都宮市", "群馬県": "前橋市", "埼玉県": "さいたま市", "千葉県": "千葉市", "東京都": "東京（新宿区）", "神奈川県": "横浜市",
 "新潟県": "新潟市", "富山県": "富山市", "石川県": "金沢市", "福井県": "福井市", "山梨県": "甲府市", "長野県": "長野市", "岐阜県": "岐阜市", "静岡県": "静岡市", "愛知県": "名古屋市",
 "三重県": "津市", "滋賀県": "大津市", "京都府": "京都市", "大阪府": "大阪市", "兵庫県": "神戸市", "奈良県": "奈良市", "和歌山県": "和歌山市",
 "鳥取県": "鳥取市", "島根県": "松江市", "岡山県": "岡山市", "広島県": "広島市", "山口県": "山口市", "徳島県": "徳島市", "香川県": "高松市", "愛媛県": "松山市", "高知県": "高知市",
 "福岡県": "福岡市", "佐賀県": "佐賀市", "長崎県": "長崎市", "熊本県": "熊本市", "大分県": "大分市", "宮崎県": "宮崎市", "鹿児島県": "鹿児島市", "沖縄県": "那覇市"}
REGION = {"北海道": "北海道", "東北": "青森県 岩手県 宮城県 秋田県 山形県 福島県", "関東": "茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県",
 "中部": "新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県", "近畿": "三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県",
 "中国・四国": "鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県", "九州・沖縄": "福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県"}
REG_OF = {p: r for r, ps in REGION.items() for p in ps.split()}

# 世界の国：コード → [学校での呼び方, 州, 一言]
CTRY = {
 "CHN": ["中国", "アジア", "首都ペキン。人口は世界有数で、沿岸部に経済特区がある"],
 "KOR": ["韓国", "アジア", "首都ソウル。日本にいちばん近い国の一つ。ハングルを使う"],
 "MNG": ["モンゴル", "アジア", "首都ウランバートル。草原で遊牧が行われてきた"],
 "IND": ["インド", "アジア", "首都デリー。ヒンドゥー教の信者が多く、IT産業がさかん"],
 "THA": ["タイ", "アジア", "首都バンコク。仏教の国で、米の輸出が多い"],
 "VNM": ["ベトナム", "アジア", "首都ハノイ。南北に細長く、米づくりがさかん"],
 "PHL": ["フィリピン", "アジア", "首都マニラ。7000をこえる島からなり、キリスト教徒が多い"],
 "IDN": ["インドネシア", "アジア", "首都ジャカルタ。イスラム教徒が世界でいちばん多い国"],
 "MYS": ["マレーシア", "アジア", "首都クアラルンプール。天然ゴムや油やしの栽培"],
 "MMR": ["ミャンマー", "アジア", "首都ネーピードー。仏教の国"],
 "SAU": ["サウジアラビア", "アジア", "首都リヤド。石油の産出・輸出が世界有数。イスラム教の聖地メッカがある"],
 "IRN": ["イラン", "アジア", "首都テヘラン。石油が多くとれる"],
 "TUR": ["トルコ", "アジア", "首都アンカラ。アジアとヨーロッパにまたがる"],
 "KAZ": ["カザフスタン", "アジア", "首都アスタナ。海に面していない国で世界一広い"],
 "PAK": ["パキスタン", "アジア", "首都イスラマバード。インダス川が流れる"],
 "GBR": ["イギリス", "ヨーロッパ", "首都ロンドン。本初子午線が通る。産業革命が始まった国"],
 "FRA": ["フランス", "ヨーロッパ", "首都パリ。EU最大の農業国で、小麦の輸出が多い"],
 "DEU": ["ドイツ", "ヨーロッパ", "首都ベルリン。EUでいちばん工業がさかん"],
 "ITA": ["イタリア", "ヨーロッパ", "首都ローマ。長靴の形の半島。地中海式農業"],
 "ESP": ["スペイン", "ヨーロッパ", "首都マドリード。オリーブやぶどうの生産が多い"],
 "RUS": ["ロシア", "ヨーロッパ", "首都モスクワ。面積が世界一。ウラル山脈の西がヨーロッパ"],
 "NOR": ["ノルウェー", "ヨーロッパ", "首都オスロ。氷河がけずったフィヨルドの海岸"],
 "SWE": ["スウェーデン", "ヨーロッパ", "首都ストックホルム。森林が多く、福祉が進んでいる"],
 "FIN": ["フィンランド", "ヨーロッパ", "首都ヘルシンキ。湖と森の国"],
 "POL": ["ポーランド", "ヨーロッパ", "首都ワルシャワ。EUの東の工業国"],
 "UKR": ["ウクライナ", "ヨーロッパ", "首都キーウ。黒土が広がり小麦の産地"],
 "GRC": ["ギリシャ", "ヨーロッパ", "首都アテネ。古代ギリシャ文明が栄えた"],
 "EGY": ["エジプト", "アフリカ", "首都カイロ。ナイル川とピラミッド"],
 "ZAF": ["南アフリカ共和国", "アフリカ", "首都プレトリア。金やレアメタルがとれる"],
 "NGA": ["ナイジェリア", "アフリカ", "首都アブジャ。アフリカで人口がいちばん多い。石油の輸出"],
 "KEN": ["ケニア", "アフリカ", "首都ナイロビ。赤道が通り、茶や花の栽培"],
 "ETH": ["エチオピア", "アフリカ", "首都アディスアベバ。コーヒーの原産地"],
 "DZA": ["アルジェリア", "アフリカ", "首都アルジェ。アフリカでいちばん広い国。サハラ砂漠"],
 "GHA": ["ガーナ", "アフリカ", "首都アクラ。カカオの生産が多い"],
 "COD": ["コンゴ民主共和国", "アフリカ", "首都キンシャサ。赤道が通り、熱帯林が広がる"],
 "MAR": ["モロッコ", "アフリカ", "首都ラバト。アフリカの北西のはし"],
 "USA": ["アメリカ合衆国", "北アメリカ", "首都ワシントンD.C.。適地適作の大規模な農業。シリコンバレー"],
 "CAN": ["カナダ", "北アメリカ", "首都オタワ。面積が世界2位。英語とフランス語"],
 "MEX": ["メキシコ", "北アメリカ", "首都メキシコシティ。スペイン語を話す"],
 "CUB": ["キューバ", "北アメリカ", "首都ハバナ。カリブ海の島国"],
 "BRA": ["ブラジル", "南アメリカ", "首都ブラジリア。アマゾン川。ポルトガル語を話す。日系人が多い"],
 "ARG": ["アルゼンチン", "南アメリカ", "首都ブエノスアイレス。パンパで小麦と牛"],
 "CHL": ["チリ", "南アメリカ", "首都サンティアゴ。南北に細長い。銅の産出が多い"],
 "PER": ["ペルー", "南アメリカ", "首都リマ。アンデス山脈とインカ帝国の遺跡"],
 "COL": ["コロンビア", "南アメリカ", "首都ボゴタ。コーヒーの生産が多い"],
 "VEN": ["ベネズエラ", "南アメリカ", "首都カラカス。石油の埋蔵量が多い"],
 "AUS": ["オーストラリア", "オセアニア", "首都キャンベラ。鉄鉱石・石炭の輸出。内陸は乾燥"],
 "NZL": ["ニュージーランド", "オセアニア", "首都ウェリントン。羊の放牧。先住民マオリ"],
 "PNG": ["パプアニューギニア", "オセアニア", "首都ポートモレスビー。ニューギニア島の東半分"]}

def rings_of(g):
    ps = [g] if isinstance(g, Polygon) else list(g.geoms) if isinstance(g, MultiPolygon) else []
    return [list(p.exterior.coords) for p in ps if not p.is_empty]
def path(g, dec):
    out = []
    for r in rings_of(g):
        pts = r[:-1]
        if len(pts) < 3: continue
        f = (lambda v: str(int(round(v)))) if dec == 0 else (lambda v: f"{v:.{dec}f}".rstrip("0").rstrip("."))
        out.append("M" + "L".join(f"{f(x)} {f(y)}" for x, y in pts) + "Z")
    return "".join(out)
def proj(g, fn):
    import shapely
    return shapely.transform(g, lambda a: __import__("numpy").array([fn(x, y) for x, y in a]))

# ---- 日本（1 = 1km の近似） ----
LON0, LAT0 = 137.0, 37.5
KX, KY = 111.32 * math.cos(math.radians(LAT0)), 110.57
jpj = lambda lo, la: ((lo - LON0) * KX, -(la - LAT0) * KY)
OKI = (-760, -880)   # 沖縄の左上の角をここ（日本海）へ動かす（km）
a1 = load("ne_10m_admin_1_states_provinces.geojson")
pref = []
main_box, oki_box = box(128.3, 30.9, 146.0, 45.6), box(122.5, 24.0, 131.0, 28.0)
for f in a1["features"]:
    p = f["properties"]
    if p.get("adm0_a3") != "JPN": continue
    n = p["name_ja"]; g = shape(f["geometry"]).buffer(0)
    if n == "沖縄県":
        from shapely.affinity import scale
        g = scale(proj(g.intersection(oki_box), jpj), 1.6, 1.6, origin="centroid"); b0 = g.bounds
        g = translate(g, OKI[0] - b0[0], OKI[1] - b0[1])
    else:
        g = proj(g.intersection(main_box), jpj)
    g = g.simplify(1.6, preserve_topology=True)
    if isinstance(g, MultiPolygon): g = MultiPolygon([q for q in g.geoms if q.area > 6 or n in ("東京都",)])
    lab = g.representative_point()
    pref.append({"n": n, "c": PREF[n], "r": REG_OF[n], "d": path(g, 0), "l": [round(lab.x), round(lab.y)]})
allx = [float(v) for q in pref for v in __import__("re").findall(r"(-?\d+) ", q["d"])]
xs = []; ys = []
import re
for q in pref:
    for x, y in re.findall(r"(-?\d+) (-?\d+)", q["d"]): xs.append(int(x)); ys.append(int(y))
pad = 30
jvb = [min(xs) - pad, min(ys) - pad, max(xs) - min(xs) + 2 * pad, max(ys) - min(ys) + 2 * pad]
ob = [9e9, 9e9, -9e9, -9e9]
for x, y in re.findall(r"(-?\d+) (-?\d+)", next(q["d"] for q in pref if q["n"] == "沖縄県")):
    x, y = int(x), int(y); ob = [min(ob[0], x), min(ob[1], y), max(ob[2], x), max(ob[3], y)]
inset = [ob[0] - 25, ob[1] - 25, ob[2] - ob[0] + 50, ob[3] - ob[1] + 50]

# ---- 世界（太平洋が真ん中。x = 経度-150、y = -緯度） ----
W0 = 150
c50 = load("ne_50m_admin_0_countries.geojson")
west, east = box(-180, -90, W0 - 180, 90), box(W0 - 180, -90, 180, 90)
def wproj(g):
    a = translate(g.intersection(west), 360 - W0, 0); b = translate(g.intersection(east), -W0, 0)
    u = a.union(b)
    return proj(u, lambda x, y: (x, -y))
land, q = [], []
for f in c50["features"]:
    p = f["properties"]; code = p["ADM0_A3"]
    if code == "ATA": continue
    g = wproj(shape(f["geometry"]).buffer(0)).simplify(0.18, preserve_topology=True)
    if isinstance(g, MultiPolygon): g = MultiPolygon([x for x in g.geoms if x.area > 0.08])
    if g.is_empty: continue
    if code in CTRY:
        nm, reg, fact = CTRY[code]; lab = g.representative_point()
        q.append({"n": nm, "r": reg, "f": fact, "d": path(g, 1), "l": [round(lab.x, 1), round(lab.y, 1)]})
    else:
        land.append(path(g, 1))
miss = set(CTRY) - {c for c in CTRY if any(x["n"] == CTRY[c][0] for x in q)}
assert not miss, miss
out = {"src": "Natural Earth（パブリックドメイン）", "jp": {"vb": jvb, "inset": inset, "kx": 1, "p": pref},
       "w": {"vb": [-180, -84, 360, 142], "lon0": W0, "land": "".join(land), "q": q}}
s = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
open(os.path.join(ROOT, "data/mapgame.json"), "w", encoding="utf-8").write(s)
print("できた", len(pref), "都道府県", len(q), "か国", len(s) // 1024, "KB", "jp vb", jvb, "inset", inset)
