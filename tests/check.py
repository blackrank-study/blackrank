#!/usr/bin/env python3
"""
BLACK RANK 公開前チェック（v1.10.0〜）
------------------------------------------------
使い方：  python3 tests/check.py
  ・ぜんぶ合格 → 最後に「ALL PASS」。終了コード 0
  ・1つでも不合格 → 「FAIL」と理由。終了コード 1（このときはアップロードしない）
必要なもの： python3 と playwright（pip install playwright && playwright install chromium）

チェックの中身
  1. 版番号     js/config.js の APP_VERSION と sw.js の VERSION がそろっているか／sw.js のファイルが全部あるか
  2. 問題データ  問題IDの重複なし／単元・教科がそろっている／全問「正解を入れたら正解」「まちがいを入れたらまちがい」
               リスニングの音声（ふつう・ゆっくり）が全部あり、sw.js に入っている
  3. 出題ルール  娘さんの使い方を30日分まねして自動で解く（教科×正解率×使い方）
               ・教科まざり 0 ・単元まざり 0 ・同じレッスン内の重複 0
               ・出し直しは1レッスン最大40%（5問なら2問）・出し直しには「前にまちがえた」印
               ・出し直し待ちの問題が「新しい問題」として出ない
               ・同じ日に同じ問題が新しい問題として2回出ない（その単元の問題が足りないときを除く）
  4. ポイント    まちがいは0pt／完了ボーナスは正解率80%以上のときだけ
  5. 画面        ホーム・マップ・ニガテ・ショップ・ランク・レッスン を開いてエラーが出ないか／出し直しのお知らせが出るか
               リスニング（v1.12.0）：音声ボタンが出る／「文字で見る」はヒント2あつかい
  6. 新しい形（v1.13.0）
               返事を選ぶ：選択肢4つ・英語の返事
               1語あまる：使わない語がちょうど1つ／使わない語を入れるとまちがい／1語残してチェックできる
               聞き分け：5つから2つ／正解の2語は英文にあり、ほかの3語は英文にない／2つ選ぶまでチェックできない
  7. v1.14.0
               会話：男女の会話＋質問／英語の選択肢4つと日本語訳／ヒント1で日本語が画面の順に出る
               1回だけモード：🐢と「文字で見る」が消える／1回再生したらもう押せない／ヒントは1まで／答えたら聞き直せる
               本番チャレンジ：リスニングだけ10問・いろいろな形・同じ問題なし・ヒントなし／6問で合格・ポイントは1日1回
  8. v1.17.0 社会「江戸時代」40問・思い出しカード
  9. v1.18.0 地理「日本のすがた」40問（Lv1〜4が10問ずつ・6テーマ・雨温図）・カード40枚・島からカードが開ける
 10. v1.19.0 暗記道場：漢字の見破り20問（4つともちがう字）／もう一回のカードは3枚あとに出る／全部おぼえたら漢字3問→クリア
               ／カードの「次に出す日」は変えない／ptは思い出しカードと同じ1日10枚まで／クリアで島に「皆伝」のハンコ
 11. v1.20.0 社会「開国・明治維新」48問（Lv1〜4が12問ずつ・6テーマ・グラフと表）・カード48枚・漢字の見破り10問
               ／江戸時代のすぐ後ろの島・島からカードと道場が開ける・グラフの問題が画面に出る
 13. v1.33.0 地理の入口「真夜中の地球儀」（世界6州→日本7地方へズーム・地図の外の単元・歴史は島の道）
 14. v1.39.0 国語「古文・漢文」40問（読む順タップ5問：返り点から作った順と一致・画面で正解／不正解）
 12. v1.36.0 地理「日本の諸地域」7地方（九州〜北海道・各40問・Lv1〜4が10問ずつ・4テーマ×10問・つながり4問）
               ・カード40枚・漢字の見破り10問／日本のすがたのすぐ後ろ・どの地方もカードと道場が開ける・答えだけが長い問題がない
               ・もとの西／東の80問は ID そのままで引きついで、娘さんの記録が消えない
"""
import json, os, re, sys, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8799
results = []  # (分類, 項目, ok, 詳細)


def rec(cat, name, ok, detail=""):
    results.append((cat, name, bool(ok), detail))


# ---------- 1. 版番号 ----------
cfg = open(os.path.join(ROOT, "js/config.js"), encoding="utf-8").read()
sw = open(os.path.join(ROOT, "sw.js"), encoding="utf-8").read()
av = re.search(r'APP_VERSION:\s*"([^"]+)"', cfg).group(1)
sv = re.search(r'VERSION\s*=\s*"br-([^"]+)"', sw).group(1)
rec("版番号", "APP_VERSION と sw.js がそろっている", av == sv, f"config {av} / sw {sv}")
files = re.findall(r'"([^"]+\.(?:html|css|js|json|woff2|png|webp|webmanifest|mp3))"', sw.split("];")[0])
missing = [f for f in files if not os.path.exists(os.path.join(ROOT, f))]
rec("版番号", "sw.js に書いたファイルが全部ある", not missing, ", ".join(missing))

# ---------- 2. 問題データ（ファイルだけで見る分） ----------
D = json.load(open(os.path.join(ROOT, "data/questions.json"), encoding="utf-8"))
ids = [q["id"] for q in D["questions"]]
dup = sorted({i for i in ids if ids.count(i) > 1})
rec("問題データ", "問題IDの重複なし", not dup, ", ".join(dup[:10]))
unit_ids = {u["id"] for u in D["units"]}
bad_unit = [q["id"] for q in D["questions"] if q["unit"] not in unit_ids]
rec("問題データ", "全問の単元が存在する", not bad_unit, ", ".join(bad_unit[:10]))
# v1.12.0 リスニング：音声ファイル（ふつう・ゆっくり）がそろっていて、電波なしでも使えるように sw.js に入っている
au_q = [q for q in D["questions"] if q.get("au")]
au_missing = [f"{q['id']}_{r}" for q in au_q for r in ("n", "s") if not os.path.exists(os.path.join(ROOT, f"audio/{q['au']}_{r}.mp3"))]
au_nosw = [f"{q['id']}_{r}" for q in au_q for r in ("n", "s") if f'"audio/{q["au"]}_{r}.mp3"' not in sw]
rec("問題データ", f"リスニング{len(au_q)}問：音声（ふつう・ゆっくり）が全部ある", au_q and not au_missing, ", ".join(au_missing[:10]))
rec("問題データ", "リスニングの音声が全部 sw.js に入っている（電波なしでも聞ける）", not au_nosw, ", ".join(au_nosw[:10]))
def textok(q):
    if not (q.get("say") and len(q.get("h", [])) >= 2): return False
    if q.get("conv"): return all(s in q["h"][1] for _, s in q["conv"]) and q["ask"] in q["h"][1]  # 会話は1行ずつ
    return q["say"] in q["h"][1]
au_bad = [q["id"] for q in au_q if not textok(q)]
rec("問題データ", "リスニング：全問「文字で見る」の英文がある", not au_bad, ", ".join(au_bad[:10]))
# v1.13.0 新しい形
L4 = [q for q in D["questions"] if q.get("kind") == "返事を選ぶ"]
l4_bad = [q["id"] for q in L4 if not (len(q["c"]) == 4 and q["ans"] == 0 and all(re.fullmatch(r"[A-Za-z0-9 ,.'?!]+", c) for c in q["c"]) and q.get("au"))]
rec("新しい形", f"返事を選ぶ{len(L4)}問：選択肢4つ・英語の返事・音声つき", len(L4) >= 15 and not l4_bad, ", ".join(l4_bad[:10]))
G1 = [q for q in D["questions"] if q.get("x")]
def g1ok(q):
    xs = [w for w, n in q["ord"] if n < 0]; used = [w.lower() for w, n in q["ord"] if n >= 0]
    said = [w.strip(".?,!").lower() for w in q["say"].split()]
    return q["x"] == 1 and len(xs) == 1 and xs[0].lower() not in said and used == said
g1_bad = [q["id"] for q in G1 if not g1ok(q)]
rec("新しい形", f"1語あまる{len(G1)}問：使わない語がちょうど1つで、英文とならべる語が合っている", len(G1) >= 15 and not g1_bad, ", ".join(g1_bad[:10]))
L3 = [q for q in D["questions"] if q.get("pk")]
def l3ok(q):
    said = [w.strip(".?,!").lower() for w in q["say"].split()]
    gaps = [said[n] for n, w in enumerate(q["gap"].split(" ")) if w.startswith("（")]
    right = [q["pk"][i].lower() for i in q["ans"]]; other = [w.lower() for i, w in enumerate(q["pk"]) if i not in q["ans"]]
    return len(q["pk"]) == 5 and len(q["ans"]) == 2 and sorted(gaps) == sorted(right) and not any(w in said for w in other) and len(q["gap"].split(" ")) == len(said)
l3_bad = [q["id"] for q in L3 if not l3ok(q)]
rec("新しい形", f"聞き分け{len(L3)}問：5つから2つ・正解は空らんの語・ほかの3語は英文にない", len(L3) >= 15 and not l3_bad, ", ".join(l3_bad[:10]))
# v1.14.0 会話
CV = [q for q in D["questions"] if q.get("kind") == "会話"]
def cvok(q):
    sp = {p for p, _ in q["conv"]}
    return (len(q["conv"]) >= 4 and sp == {"W", "M"} and q.get("ask", "").endswith("?") and len(q["c"]) == 4 and len(q.get("cj", [])) == 4
            and q["ans"] == 0 and all(re.fullmatch(r"[A-Za-z0-9 ,.'?!]+", c) for c in q["c"]) and all(re.search(r"[ぁ-んァ-ン一-龥]", j) for j in q["cj"])
            and len(set(q["c"])) == 4 and q.get("au") and q["h"][0].startswith("質問の意味"))
cv_bad = [q["id"] for q in CV if not cvok(q)]
rec("v1.14.0", f"会話{len(CV)}問：男女の会話＋質問・英語の選択肢4つ・日本語訳4つ", len(CV) >= 15 and not cv_bad, ", ".join(cv_bad[:10]))
import subprocess
def dur(f):
    try: return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], capture_output=True, text=True).stdout.strip())
    except Exception: return -1
cv_short = [f"{q['id']}_{r}" for q in CV for r in ("n", "s") if 0 <= dur(os.path.join(ROOT, f"audio/{q['au']}_{r}.mp3")) < 8]
rec("v1.14.0", "会話の音声は会話＋質問の長さがある（8秒以上）", not cv_short, ", ".join(cv_short[:10]))
# v1.17.0 社会：江戸時代40問と思い出しカード
SOC = [q for q in D["questions"] if (next((u for u in D["units"] if u["id"] == q["unit"]), {}) or {}).get("subject") == "soc"]
def socok(q):
    if q.get("inp"): return len(q["inp"]) >= 1 and len(q["ans"]) == len(q["inp"])  # v1.34.0 地形図の計算は数を入れる
    if q.get("ord"): return len(q["ord"]) >= 3 and [r for _, r in q["ord"]] == sorted(r for _, r in q["ord"])
    return len(q.get("c", [])) == 4 and len(set(q["c"])) == 4 and q["ans"] in range(4)
soc_bad = [q["id"] for q in SOC if not (socok(q) and len(q.get("h", [])) == 2 and "いまでいうと" in q["e"])]
rec("v1.17.0", f"社会{len(SOC)}問：選択肢4つ（ならべかえは3つ以上）・ヒント2つ・解説に「いまでいうと」", len(SOC) >= 40 and not soc_bad, ", ".join(soc_bad[:10]))
soc_lv = {lv: sum(1 for q in SOC if q["unit"] == "h2-edo" and q["lv"] == lv) for lv in (1, 2, 3, 4)}
rec("v1.17.0", "江戸時代：Lv1〜4がそれぞれ10問", all(v == 10 for v in soc_lv.values()), str(soc_lv))
# v1.18.0 地理「日本のすがた」40問
geo_lv = {lv: sum(1 for q in SOC if q["unit"] == "g2-japan" and q["lv"] == lv) for lv in (1, 2, 3, 4)}
rec("v1.18.0", "日本のすがた：Lv1〜4がそれぞれ10問", all(v == 10 for v in geo_lv.values()), str(geo_lv))
geo_q = [q for q in SOC if q["unit"] == "g2-japan"]
geo_th = {q["k"] for q in geo_q}
geo_fig = [q["id"] for q in geo_q if q.get("kind") == "雨温図" and not (q.get("fig", {}).get("svg", "").startswith("<svg") and "polyline" in q["fig"]["svg"])]
rec("v1.18.0", f"日本のすがた：6テーマ（{len(geo_th)}）・雨温図{sum(1 for q in geo_q if q.get('kind') == '雨温図')}問に気温の線と降水量の棒がある", len(geo_th) == 6 and not geo_fig and sum(1 for q in geo_q if q.get("kind") == "雨温図") >= 4, ", ".join(geo_fig))
geo_cd = [c for c in D.get("cards", []) if c.get("unit") == "g2-japan"]
rec("v1.18.0", f"日本のすがたのカード{len(geo_cd)}枚：テーマが問題と同じ", len(geo_cd) >= 40 and all(c["k"] in geo_th for c in geo_cd), "")
# v1.20.0 社会「開国・明治維新」48問
mj_q = [q for q in SOC if q["unit"] == "h2-meiji"]
mj_lv = {lv: sum(1 for q in mj_q if q["lv"] == lv) for lv in (1, 2, 3, 4)}
rec("v1.20.0", "開国・明治維新：Lv1〜4がそれぞれ12問（48問）", all(v == 12 for v in mj_lv.values()), str(mj_lv))
mj_th = {q["k"] for q in mj_q}
mj_fig = [q["id"] for q in mj_q if q.get("kind") in ("グラフ", "表") and not (q.get("fig", {}).get("svg", "").startswith("<svg") or q.get("fig", {}).get("table"))]
rec("v1.20.0", f"開国・明治維新：6テーマ（{len(mj_th)}）・グラフと表{sum(1 for q in mj_q if q.get('kind') in ('グラフ', '表'))}問に図がある・つながり/年代ならべかえがある", len(mj_th) == 6 and not mj_fig and sum(1 for q in mj_q if q.get("kind") in ("グラフ", "表")) >= 4 and sum(1 for q in mj_q if q.get("ord")) >= 4, ", ".join(mj_fig))
mj_cd = [c for c in D.get("cards", []) if c.get("unit") == "h2-meiji"]
rec("v1.20.0", f"開国・明治維新のカード{len(mj_cd)}枚：テーマが問題と同じ／漢字の見破り{sum(1 for k in D.get('kanji', []) if k['unit'] == 'h2-meiji')}問", len(mj_cd) == 48 and all(c["k"] in mj_th for c in mj_cd) and sum(1 for k in D.get("kanji", []) if k["unit"] == "h2-meiji") == 10, "")
su = [u["id"] for u in D["units"] if u.get("subject") == "soc"]
rec("v1.20.0", "開国・明治維新の島は、江戸時代のすぐ後ろ", su.index("h2-meiji") == su.index("h2-edo") + 1, str(su))
# v1.36.0 地理「日本の諸地域」を7地方の単元に（九州→北海道・各40問・Lv1〜4が10問ずつ・4テーマ×10問・カード40枚・漢字10問）
J7 = [("g2-kyushu", "九州地方"), ("g2-chushi", "中国・四国地方"), ("g2-kinki", "近畿地方"), ("g2-chubu", "中部地方"),
      ("g2-kanto", "関東地方"), ("g2-tohoku", "東北地方"), ("g2-hokkaido", "北海道地方")]
rec("v1.36.0", "もとの「日本の諸地域・西／東」の単元・問題・カード・漢字は残っていない",
    not ({"g2-west", "g2-east"} & {u["id"] for u in D["units"]}) and not [x for k in ("questions", "cards", "kanji") for x in D.get(k, []) if x.get("unit") in ("g2-west", "g2-east")], "")
rec("v1.36.0", "7地方の単元は、日本のすがたのすぐ後ろに九州→中国四国→近畿→中部→関東→東北→北海道の順", su[su.index("g2-japan") + 1: su.index("g2-japan") + 8] == [u for u, _ in J7], str(su))
for uid, nm in J7:
    jq = [q for q in SOC if q["unit"] == uid]
    jlv = {lv: sum(1 for q in jq if q["lv"] == lv) for lv in (1, 2, 3, 4)}
    jth = {}
    for q in jq: jth[q["k"]] = jth.get(q["k"], 0) + 1
    jcd = [c for c in D.get("cards", []) if c.get("unit") == uid]
    jkj = [k for k in D.get("kanji", []) if k["unit"] == uid]
    jun = next((u for u in D["units"] if u["id"] == uid), {})
    jlong = [q["id"] for q in jq if q.get("c") and max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"]) >= 6 and len(q["c"][q["ans"]]) > 1.15 * max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"])]
    jfig = [q["id"] for q in jq if q.get("kind") in ("表", "雨温図", "グラフ") and not (q.get("fig", {}).get("svg", "").startswith("<svg") or q.get("fig", {}).get("table"))]
    rec("v1.36.0", f"{nm}：40問・Lv1〜4が10問ずつ・4テーマが10問ずつ {jth}", len(jq) == 40 and all(v == 10 for v in jlv.values()) and len(jth) == 4 and all(v == 10 for v in jth.values()) and jun.get("name") == nm, str(jlv))
    rec("v1.36.0", f"{nm}：ならべかえ（つながり）4問・図の問題に図がある・答えだけが長い問題がない", sum(1 for q in jq if q.get("ord")) == 4 and not jfig and not jlong, ", ".join(jfig + jlong))
    rec("v1.36.0", f"{nm}：カード{len(jcd)}枚（テーマが問題と同じ）・漢字の見破り{len(jkj)}問", len(jcd) == 40 and all(c["k"] in jth for c in jcd) and len(jkj) == 10, "")
# もとの問題（GW-／GE-）は ID をそのまま使い、娘さんの記録（習得・出し直し）が引きつがれる
j7ids = {q["id"] for q in SOC if q["unit"] in [u for u, _ in J7]}
rec("v1.36.0", "もとの日本の諸地域80問（GW-01〜40・GE-01〜40）が、IDそのままで7地方の単元に入っている", all(f"G{x}-{n:02d}" in j7ids for x in "WE" for n in range(1, 41)), "")
# v1.26.0 地理「世界のすがた」40問（世界の地理の1単元目・中1復習）
gs_q = [q for q in SOC if q["unit"] == "g1-world"]
gs_lv = {lv: sum(1 for q in gs_q if q["lv"] == lv) for lv in (1, 2, 3, 4)}
gs_k = {k: sum(1 for q in gs_q if q["k"] == k) for k in ("大陸と海洋・国", "緯度・経度と時差", "世界の気候", "人々の生活と宗教")}
rec("v1.26.0", f"世界のすがた：Lv1〜4がそれぞれ10問（40問）・4テーマが10問ずつ {gs_k}", all(v == 10 for v in gs_lv.values()) and all(v == 10 for v in gs_k.values()) and len(gs_q) == 40, str(gs_lv))
gs_fig = [q["id"] for q in gs_q if q.get("kind") in ("表", "雨温図", "グラフ") and not (q.get("fig", {}).get("svg", "").startswith("<svg") or q.get("fig", {}).get("table"))]
rec("v1.26.0", "世界のすがた：表・雨温図の問題に図がある／ならべかえ（つながり）が4問／地政学が2問以上", not gs_fig and sum(1 for q in gs_q if q.get("kind") == "表") >= 2 and sum(1 for q in gs_q if q.get("kind") == "雨温図") >= 2 and sum(1 for q in gs_q if q.get("ord")) == 4 and sum(1 for q in gs_q if q.get("kind") == "地政学") >= 2, ", ".join(gs_fig))
gs_cd = [c for c in D.get("cards", []) if c.get("unit") == "g1-world"]
gs_kj = [k for k in D.get("kanji", []) if k["unit"] == "g1-world"]
rec("v1.26.0", f"世界のすがたのカード{len(gs_cd)}枚：テーマが問題と同じ／漢字の見破り{len(gs_kj)}問", len(gs_cd) == 40 and all(c["k"] in gs_k for c in gs_cd) and len(gs_kj) == 10, "")
gs_u = next((u for u in D["units"] if u["id"] == "g1-world"), {})
rec("v1.26.0", "世界のすがたの島は、社会のいちばん前（中1復習の帯）", su and su[0] == "g1-world" and gs_u.get("stage") == "中1復習", str(su))
gs_long = [q["id"] for q in gs_q if q.get("c") and max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"]) >= 6 and len(q["c"][q["ans"]]) > 1.15 * max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"])]
rec("v1.26.0", "世界のすがた：答えだけが長い問題がない（用語問題をのぞく）", not gs_long, ", ".join(gs_long))
# v1.27.0 地理「アジア州」40問（世界の地理の2単元目・中1復習）
ga_q = [q for q in SOC if q["unit"] == "g1-asia"]
ga_lv = {lv: sum(1 for q in ga_q if q["lv"] == lv) for lv in (1, 2, 3, 4)}
ga_k = {k: sum(1 for q in ga_q if q["k"] == k) for k in ("東アジア", "東南アジア", "南アジア", "西アジア・中央アジア")}
rec("v1.27.0", f"アジア州：Lv1〜4がそれぞれ10問（40問）・4地域が10問ずつ {ga_k}", all(v == 10 for v in ga_lv.values()) and all(v == 10 for v in ga_k.values()) and len(ga_q) == 40, str(ga_lv))
ga_fig = [q["id"] for q in ga_q if q.get("kind") in ("表", "雨温図", "グラフ") and not (q.get("fig", {}).get("svg", "").startswith("<svg") or q.get("fig", {}).get("table"))]
rec("v1.27.0", "アジア州：表・雨温図・グラフの問題に図がある／ならべかえ（つながり）が4問／地政学が3問以上", not ga_fig and sum(1 for q in ga_q if q.get("kind") == "表") >= 2 and sum(1 for q in ga_q if q.get("kind") == "雨温図") >= 2 and sum(1 for q in ga_q if q.get("ord")) == 4 and sum(1 for q in ga_q if q.get("kind") == "地政学") >= 3, ", ".join(ga_fig))
ga_cd = [c for c in D.get("cards", []) if c.get("unit") == "g1-asia"]
ga_kj = [k for k in D.get("kanji", []) if k["unit"] == "g1-asia"]
rec("v1.27.0", f"アジア州のカード{len(ga_cd)}枚：地域が問題と同じ／漢字の見破り{len(ga_kj)}問", len(ga_cd) == 40 and all(c["k"] in ga_k for c in ga_cd) and len(ga_kj) == 10, "")
ga_u = next((u for u in D["units"] if u["id"] == "g1-asia"), {})
rec("v1.27.0", "アジア州の島は、世界のすがたのすぐ後ろ（中1復習の帯）", "g1-asia" in su and su.index("g1-asia") == su.index("g1-world") + 1 and ga_u.get("stage") == "中1復習", str(su))
ga_long = [q["id"] for q in ga_q if q.get("c") and max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"]) >= 6 and len(q["c"][q["ans"]]) > 1.15 * max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"])]
rec("v1.27.0", "アジア州：答えだけが長い問題がない（用語問題をのぞく）", not ga_long, ", ".join(ga_long))
# v1.28.0 地理「ヨーロッパ州」40問（世界の地理の3単元目・中1復習）
gu_q = [q for q in SOC if q["unit"] == "g1-europe"]
gu_lv = {lv: sum(1 for q in gu_q if q["lv"] == lv) for lv in (1, 2, 3, 4)}
gu_k = {k: sum(1 for q in gu_q if q["k"] == k) for k in ("自然と農業", "EUとくらし", "工業とエネルギー", "ロシアと東ヨーロッパ")}
rec("v1.28.0", f"ヨーロッパ州：Lv1〜4がそれぞれ10問（40問）・4テーマが10問ずつ {gu_k}", all(v == 10 for v in gu_lv.values()) and all(v == 10 for v in gu_k.values()) and len(gu_q) == 40, str(gu_lv))
gu_fig = [q["id"] for q in gu_q if q.get("kind") in ("表", "雨温図", "グラフ") and not (q.get("fig", {}).get("svg", "").startswith("<svg") or q.get("fig", {}).get("table"))]
rec("v1.28.0", "ヨーロッパ州：表・雨温図・グラフの問題に図がある／ならべかえ（つながり）が4問／地政学が3問以上", not gu_fig and sum(1 for q in gu_q if q.get("kind") == "表") >= 2 and sum(1 for q in gu_q if q.get("kind") == "雨温図") >= 2 and sum(1 for q in gu_q if q.get("ord")) == 4 and sum(1 for q in gu_q if q.get("kind") == "地政学") >= 3, ", ".join(gu_fig))
gu_cd = [c for c in D.get("cards", []) if c.get("unit") == "g1-europe"]
gu_kj = [k for k in D.get("kanji", []) if k["unit"] == "g1-europe"]
rec("v1.28.0", f"ヨーロッパ州のカード{len(gu_cd)}枚：テーマが問題と同じ／漢字の見破り{len(gu_kj)}問", len(gu_cd) == 40 and all(c["k"] in gu_k for c in gu_cd) and len(gu_kj) == 10, "")
gu_u = next((u for u in D["units"] if u["id"] == "g1-europe"), {})
rec("v1.28.0", "ヨーロッパ州の島は、アジア州のすぐ後ろ（中1復習の帯）", "g1-europe" in su and su.index("g1-europe") == su.index("g1-asia") + 1 and gu_u.get("stage") == "中1復習", str(su))
gu_long = [q["id"] for q in gu_q if q.get("c") and max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"]) >= 6 and len(q["c"][q["ans"]]) > 1.15 * max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"])]
rec("v1.28.0", "ヨーロッパ州：答えだけが長い問題がない（用語問題をのぞく）", not gu_long, ", ".join(gu_long))
# v1.29.0 地理「アフリカ州」40問（世界の地理の4単元目・中1復習）
gf_q = [q for q in SOC if q["unit"] == "g1-africa"]
gf_lv = {lv: sum(1 for q in gf_q if q["lv"] == lv) for lv in (1, 2, 3, 4)}
gf_k = {k: sum(1 for q in gf_q if q["k"] == k) for k in ("自然と歴史", "農業と資源", "人口とくらし", "世界とのつながり")}
rec("v1.29.0", f"アフリカ州：Lv1〜4がそれぞれ10問（40問）・4テーマが10問ずつ {gf_k}", all(v == 10 for v in gf_lv.values()) and all(v == 10 for v in gf_k.values()) and len(gf_q) == 40, str(gf_lv))
gf_fig = [q["id"] for q in gf_q if q.get("kind") in ("表", "雨温図", "グラフ") and not (q.get("fig", {}).get("svg", "").startswith("<svg") or q.get("fig", {}).get("table"))]
rec("v1.29.0", "アフリカ州：表・雨温図・グラフの問題に図がある／ならべかえ（つながり）が4問／地政学が3問以上", not gf_fig and sum(1 for q in gf_q if q.get("kind") == "表") >= 2 and sum(1 for q in gf_q if q.get("kind") == "雨温図") >= 2 and sum(1 for q in gf_q if q.get("ord")) == 4 and sum(1 for q in gf_q if q.get("kind") == "地政学") >= 3, ", ".join(gf_fig))
gf_cd = [c for c in D.get("cards", []) if c.get("unit") == "g1-africa"]
gf_kj = [k for k in D.get("kanji", []) if k["unit"] == "g1-africa"]
rec("v1.29.0", f"アフリカ州のカード{len(gf_cd)}枚：テーマが問題と同じ／漢字の見破り{len(gf_kj)}問", len(gf_cd) == 40 and all(c["k"] in gf_k for c in gf_cd) and len(gf_kj) == 10, "")
gf_u = next((u for u in D["units"] if u["id"] == "g1-africa"), {})
rec("v1.29.0", "アフリカ州の島は、ヨーロッパ州のすぐ後ろ（中1復習の帯）", "g1-africa" in su and su.index("g1-africa") == su.index("g1-europe") + 1 and gf_u.get("stage") == "中1復習", str(su))
gf_long = [q["id"] for q in gf_q if q.get("c") and max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"]) >= 6 and len(q["c"][q["ans"]]) > 1.15 * max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"])]
rec("v1.29.0", "アフリカ州：答えだけが長い問題がない（用語問題をのぞく）", not gf_long, ", ".join(gf_long))
# v1.30.0 地理「北アメリカ州」40問（世界の地理の5単元目・中1復習）
gn_q = [q for q in SOC if q["unit"] == "g1-namerica"]
gn_lv = {lv: sum(1 for q in gn_q if q["lv"] == lv) for lv in (1, 2, 3, 4)}
gn_k = {k: sum(1 for q in gn_q if q["k"] == k) for k in ("自然と気候", "農業", "工業とエネルギー", "人々とつながり")}
rec("v1.30.0", f"北アメリカ州：Lv1〜4がそれぞれ10問（40問）・4テーマが10問ずつ {gn_k}", all(v == 10 for v in gn_lv.values()) and all(v == 10 for v in gn_k.values()) and len(gn_q) == 40, str(gn_lv))
gn_fig = [q["id"] for q in gn_q if q.get("kind") in ("表", "雨温図", "グラフ") and not (q.get("fig", {}).get("svg", "").startswith("<svg") or q.get("fig", {}).get("table"))]
rec("v1.30.0", "北アメリカ州：表・雨温図・グラフの問題に図がある／ならべかえ（つながり）が4問／地政学が3問以上", not gn_fig and sum(1 for q in gn_q if q.get("kind") == "表") >= 2 and sum(1 for q in gn_q if q.get("kind") == "雨温図") >= 2 and sum(1 for q in gn_q if q.get("ord")) == 4 and sum(1 for q in gn_q if q.get("kind") == "地政学") >= 3, ", ".join(gn_fig))
gn_cd = [c for c in D.get("cards", []) if c.get("unit") == "g1-namerica"]
gn_kj = [k for k in D.get("kanji", []) if k["unit"] == "g1-namerica"]
rec("v1.30.0", f"北アメリカ州のカード{len(gn_cd)}枚：テーマが問題と同じ／漢字の見破り{len(gn_kj)}問", len(gn_cd) == 40 and all(c["k"] in gn_k for c in gn_cd) and len(gn_kj) == 10, "")
gn_u = next((u for u in D["units"] if u["id"] == "g1-namerica"), {})
rec("v1.30.0", "北アメリカ州の島は、アフリカ州のすぐ後ろ（中1復習の帯）", "g1-namerica" in su and su.index("g1-namerica") == su.index("g1-africa") + 1 and gn_u.get("stage") == "中1復習", str(su))
gn_long = [q["id"] for q in gn_q if q.get("c") and max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"]) >= 6 and len(q["c"][q["ans"]]) > 1.15 * max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"])]
rec("v1.30.0", "北アメリカ州：答えだけが長い問題がない（用語問題をのぞく）", not gn_long, ", ".join(gn_long))
# v1.31.0 地理「南アメリカ州」40問（世界の地理の6単元目・中1復習）
gm_q = [q for q in SOC if q["unit"] == "g1-samerica"]
gm_lv = {lv: sum(1 for q in gm_q if q["lv"] == lv) for lv in (1, 2, 3, 4)}
gm_k = {k: sum(1 for q in gm_q if q["k"] == k) for k in ("自然と気候", "農業と森林", "鉱産資源と工業", "人々とつながり")}
rec("v1.31.0", f"南アメリカ州：Lv1〜4がそれぞれ10問（40問）・4テーマが10問ずつ {gm_k}", all(v == 10 for v in gm_lv.values()) and all(v == 10 for v in gm_k.values()) and len(gm_q) == 40, str(gm_lv))
gm_fig = [q["id"] for q in gm_q if q.get("kind") in ("表", "雨温図", "グラフ") and not (q.get("fig", {}).get("svg", "").startswith("<svg") or q.get("fig", {}).get("table"))]
rec("v1.31.0", "南アメリカ州：表・雨温図・グラフの問題に図がある／ならべかえ（つながり）が4問／地政学が3問以上", not gm_fig and sum(1 for q in gm_q if q.get("kind") == "表") >= 2 and sum(1 for q in gm_q if q.get("kind") == "雨温図") >= 2 and sum(1 for q in gm_q if q.get("ord")) == 4 and sum(1 for q in gm_q if q.get("kind") == "地政学") >= 3, ", ".join(gm_fig))
gm_cd = [c for c in D.get("cards", []) if c.get("unit") == "g1-samerica"]
gm_kj = [k for k in D.get("kanji", []) if k["unit"] == "g1-samerica"]
rec("v1.31.0", f"南アメリカ州のカード{len(gm_cd)}枚：テーマが問題と同じ／漢字の見破り{len(gm_kj)}問", len(gm_cd) == 40 and all(c["k"] in gm_k for c in gm_cd) and len(gm_kj) == 10, "")
gm_u = next((u for u in D["units"] if u["id"] == "g1-samerica"), {})
rec("v1.31.0", "南アメリカ州の島は、北アメリカ州のすぐ後ろ（中1復習の帯）", "g1-samerica" in su and su.index("g1-samerica") == su.index("g1-namerica") + 1 and gm_u.get("stage") == "中1復習", str(su))
gm_long = [q["id"] for q in gm_q if q.get("c") and max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"]) >= 6 and len(q["c"][q["ans"]]) > 1.15 * max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"])]
rec("v1.31.0", "南アメリカ州：答えだけが長い問題がない（用語問題をのぞく）", not gm_long, ", ".join(gm_long))
# v1.33.0 地球儀の地図データ（js/globe.js）が sw.js と index.html に入っている
idx = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
rec("v1.33.0", "地球儀の地図データ js/globe.js が index.html と sw.js に入っている（app.js より前）", "js/globe.js" in files and idx.find("js/globe.js") != -1 and idx.find("js/globe.js") < idx.find("js/app.js"), "")
# v1.32.0 地理「オセアニア州」40問（世界の地理の7単元目・中1復習）
go_q = [q for q in SOC if q["unit"] == "g1-oceania"]
go_lv = {lv: sum(1 for q in go_q if q["lv"] == lv) for lv in (1, 2, 3, 4)}
go_k = {k: sum(1 for q in go_q if q["k"] == k) for k in ("自然と気候", "農業と資源", "人々と多文化社会", "太平洋とつながり")}
rec("v1.32.0", f"オセアニア州：Lv1〜4がそれぞれ10問（40問）・4テーマが10問ずつ {go_k}", all(v == 10 for v in go_lv.values()) and all(v == 10 for v in go_k.values()) and len(go_q) == 40, str(go_lv))
go_fig = [q["id"] for q in go_q if q.get("kind") in ("表", "雨温図", "グラフ") and not (q.get("fig", {}).get("svg", "").startswith("<svg") or q.get("fig", {}).get("table"))]
rec("v1.32.0", "オセアニア州：表・雨温図・グラフの問題に図がある／ならべかえ（つながり）が4問／地政学が3問以上", not go_fig and sum(1 for q in go_q if q.get("kind") == "表") >= 2 and sum(1 for q in go_q if q.get("kind") == "雨温図") >= 2 and sum(1 for q in go_q if q.get("ord")) == 4 and sum(1 for q in go_q if q.get("kind") == "地政学") >= 3, ", ".join(go_fig))
go_cd = [c for c in D.get("cards", []) if c.get("unit") == "g1-oceania"]
go_kj = [k for k in D.get("kanji", []) if k["unit"] == "g1-oceania"]
rec("v1.32.0", f"オセアニア州のカード{len(go_cd)}枚：テーマが問題と同じ／漢字の見破り{len(go_kj)}問", len(go_cd) == 40 and all(c["k"] in go_k for c in go_cd) and len(go_kj) == 10, "")
go_u = next((u for u in D["units"] if u["id"] == "g1-oceania"), {})
rec("v1.32.0", "オセアニア州の島は、南アメリカ州のすぐ後ろ（中1復習の帯）", "g1-oceania" in su and su.index("g1-oceania") == su.index("g1-samerica") + 1 and go_u.get("stage") == "中1復習", str(su))
go_long = [q["id"] for q in go_q if q.get("c") and max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"]) >= 6 and len(q["c"][q["ans"]]) > 1.15 * max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"])]
rec("v1.32.0", "オセアニア州：答えだけが長い問題がない（用語問題をのぞく）", not go_long, ", ".join(go_long))
# v1.34.0 地理「地形図」40問（日本の地理・地図の外の単元）
gt_q = [q for q in SOC if q["unit"] == "g2-topo"]
gt_lv = {lv: sum(1 for q in gt_q if q["lv"] == lv) for lv in (1, 2, 3, 4)}
gt_k = {k: sum(1 for q in gt_q if q["k"] == k) for k in ("縮尺と距離", "等高線と土地の高さ", "地図記号と方位", "地形と新旧の地形図")}
rec("v1.34.0", f"地形図：Lv1〜4がそれぞれ10問（40問）・4テーマが10問ずつ {gt_k}", all(v == 10 for v in gt_lv.values()) and all(v == 10 for v in gt_k.values()) and len(gt_q) == 40, str(gt_lv))
gt_calc = [q for q in gt_q if q.get("kind") == "計算"]
gt_fig = [q["id"] for q in gt_q if q.get("kind") == "図" and not q.get("fig", {}).get("svg", "").startswith("<svg")]
rec("v1.34.0", f"地形図：計算{len(gt_calc)}問（数を入れる{sum(1 for q in gt_q if q.get('inp'))}問）・図の問題{sum(1 for q in gt_q if q.get('fig'))}問に図がある・ならべかえ1問", len(gt_calc) >= 8 and sum(1 for q in gt_q if q.get("inp")) >= 6 and not gt_fig and sum(1 for q in gt_q if q.get("fig")) >= 8 and sum(1 for q in gt_q if q.get("ord")) >= 1, ", ".join(gt_fig))
gt_cd = [c for c in D.get("cards", []) if c.get("unit") == "g2-topo"]
gt_kj = [k for k in D.get("kanji", []) if k["unit"] == "g2-topo"]
rec("v1.34.0", f"地形図のカード{len(gt_cd)}枚：テーマが問題と同じ／漢字の見破り{len(gt_kj)}問", len(gt_cd) == 40 and all(c["k"] in gt_k for c in gt_cd) and len(gt_kj) == 10, "")
rec("v1.34.0", "地形図の単元は、日本の諸地域（北海道地方）のすぐ後ろ（g で始まるので地球儀の「地図の外の単元」に出る）", "g2-topo" in su and su.index("g2-topo") == su.index("g2-hokkaido") + 1, str(su))
gt_long = [q["id"] for q in gt_q if q.get("c") and max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"]) >= 6 and len(q["c"][q["ans"]]) > 1.15 * max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"])]
rec("v1.34.0", "地形図：答えだけが長い問題がない", not gt_long, ", ".join(gt_long))
# v1.35.0 地理「日本の地域構成」40問（中1復習・地図の外の単元）
gr_q = [q for q in SOC if q["unit"] == "g1-region"]
gr_lv = {lv: sum(1 for q in gr_q if q["lv"] == lv) for lv in (1, 2, 3, 4)}
gr_k = {k: sum(1 for q in gr_q if q["k"] == k) for k in ("日本の位置と時差", "領域と海", "都道府県と県庁所在地", "7地方区分")}
rec("v1.35.0", f"日本の地域構成：Lv1〜4がそれぞれ10問（40問）・4テーマが10問ずつ {gr_k}", all(v == 10 for v in gr_lv.values()) and all(v == 10 for v in gr_k.values()) and len(gr_q) == 40, str(gr_lv))
gr_fig = [q["id"] for q in gr_q if q.get("kind") in ("図", "資料の読み取り") and not q.get("fig", {}).get("svg", "").startswith("<svg")]
rec("v1.35.0", f"日本の地域構成：図・資料{sum(1 for q in gr_q if q.get('fig'))}問に図がある／計算{sum(1 for q in gr_q if q.get('kind') == '計算')}問（数を入れる{sum(1 for q in gr_q if q.get('inp'))}問）／ならべかえ・時事がある", not gr_fig and sum(1 for q in gr_q if q.get("fig")) >= 4 and sum(1 for q in gr_q if q.get("inp")) >= 3 and any(q.get("ord") for q in gr_q) and any(q.get("kind") == "時事" for q in gr_q), ", ".join(gr_fig))
gr_cd = [c for c in D.get("cards", []) if c.get("unit") == "g1-region"]
gr_kj = [k for k in D.get("kanji", []) if k["unit"] == "g1-region"]
rec("v1.35.0", f"日本の地域構成のカード{len(gr_cd)}枚：テーマが問題と同じ／漢字の見破り{len(gr_kj)}問", len(gr_cd) == 40 and all(c["k"] in gr_k for c in gr_cd) and len(gr_kj) == 10, "")
gr_u = next((u for u in D["units"] if u["id"] == "g1-region"), {})
rec("v1.35.0", "日本の地域構成の単元は、オセアニア州のすぐ後ろ（中1復習の帯・地図の外の単元）", "g1-region" in su and su.index("g1-region") == su.index("g1-oceania") + 1 and gr_u.get("stage") == "中1復習", str(su))
gr_long = [q["id"] for q in gr_q if q.get("c") and max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"]) >= 6 and len(q["c"][q["ans"]]) > 1.15 * max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"])]
rec("v1.35.0", "日本の地域構成：答えだけが長い問題がない", not gr_long, ", ".join(gr_long))
# v1.40.0 国語「漢字特訓」：書き3単元（手書き・自動採点）・読み2単元、各40問（Lv1〜4が10問ずつ）
SK = json.load(open(os.path.join(ROOT, "data", "strokes.json"), encoding="utf-8"))
JT = ["jt-w1", "jt-w2", "jt-w3", "jt-r1", "jt-r2"]
jt_cnt = {u: {lv: sum(1 for q in D["questions"] if q["unit"] == u and q["lv"] == lv) for lv in (1, 2, 3, 4)} for u in JT}
rec("v1.40.0", "漢字特訓：5単元ともLv1〜4が10問ずつ（200問）・ステージ「漢字特訓」", all(all(v == 10 for v in c.values()) for c in jt_cnt.values()) and all(next(u for u in D["units"] if u["id"] == x)["stage"] == "漢字特訓" for x in JT), str(jt_cnt))
jt_w = [q for q in D["questions"] if q["unit"] in JT[:3]]
jt_w_bad = [q["id"] for q in jt_w if not (q.get("wr") and 1 <= len(q["wr"]) <= 3 and re.fullmatch(r"[一-龥々]+", q["wr"]) and re.search(r"<u>[ァ-ヶー]+</u>", q["t"]) and not q.get("c") and len(q.get("h", [])) == 2 and q["wr"] in q["e"])]
rec("v1.40.0", f"漢字特訓の書き{len(jt_w)}問：答えは漢字1〜3字・――線部はカタカナ・選択肢なし・ヒント2つ・解説に答え", len(jt_w) == 120 and not jt_w_bad, ", ".join(jt_w_bad))
wr_all = [q for q in D["questions"] if q.get("wr")]
sk_miss = sorted({ch for q in wr_all for ch in q["wr"] if ch not in SK["k"] or not SK["k"][ch]})
rec("v1.40.0", f"書き順データ：書き問題{len(wr_all)}問の字が全部ある（{len(SK['k'])}字）・KanjiVGの表示あり", not sk_miss and "KanjiVG" in SK.get("src", ""), "".join(sk_miss))
jt_dup = [q["id"] for u in JT[:3] for q in D["questions"] if q["unit"] == u and sum(1 for x in D["questions"] if x["unit"] == u and x.get("wr") == q["wr"]) > 1]
jt_old = [q["id"] for q in jt_w if q["wr"] in {x.get("wr") for x in D["questions"] if x["unit"] == "j2-kanji"}]
rec("v1.40.0", "漢字特訓の書き：同じ単元に同じ答えがない／「漢字・語句」の書きと重ならない", not jt_dup and not jt_old, ", ".join(jt_dup + jt_old))
jt_r = [q for q in D["questions"] if q["unit"] in JT[3:]]
jt_r_bad = [q["id"] for q in jt_r if not (q.get("c") and len(q["c"]) == 4 and len(set(q["c"])) == 4 and 0 <= q["ans"] < 4 and all(re.fullmatch(r"[ぁ-ゖー]+", x) for x in q["c"]) and re.search(r"<u>.+?</u>", q["t"]) and len(q.get("h", [])) == 2 and q["c"][q["ans"]] in q["e"])]
jt_r_long = [q["id"] for q in jt_r if len(q["c"][q["ans"]]) > max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"]) + 1]
rec("v1.40.0", f"漢字特訓の読み{len(jt_r)}問：ひらがなの選択肢4つ（全部ちがう）・解説に正解の読み／答えだけが長くない／正解の位置がかたよらない", len(jt_r) == 80 and not jt_r_bad and not jt_r_long and min(sum(1 for q in jt_r if q["ans"] == k) for k in range(4)) >= 10, ", ".join(jt_r_bad + jt_r_long))
SW = open(os.path.join(ROOT, "sw.js"), encoding="utf-8").read(); IX = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
rec("v1.58.0", "勉強ゲーム（js/play.js・css/play.css・問題データ5つ・フォント）が sw.js と index.html に入っている（app.js のあと）。前のゲームのファイルは残っていない", all(f'"{f}"' in SW for f in ["js/play.js", "css/play.css", "data/play-tower.json", "data/play-kaki.json", "data/play-strokes.json", "data/play-mapgame.json", "data/play-chiri.json", "fonts/p-mincho.woff2", "fonts/g-brush.woff2", "fonts/g-mincho.woff2", "fonts/g-serif.woff2"]) and IX.find("js/play.js") > IX.find("js/app.js") > 0 and 'id="cssPlay" media="not all"' in IX and "js/games" not in SW + IX)
rec("v1.58.0", "地図の出典（Natural Earth）がデータに入っている", "Natural Earth" in open(os.path.join(ROOT, "data/play-mapgame.json"), encoding="utf-8").read(300))
rec("v1.40.0", "書き取りパッド（js/kaki.js）と書き順データ（data/strokes.json）が sw.js と index.html に入っている", '"js/kaki.js"' in SW and '"data/strokes.json"' in SW and "js/kaki.js" in IX, "")
CD = D.get("cards", []); uids = {u["id"] for u in D["units"]}
cd_bad = [c.get("id") for c in CD if not (c.get("f") and c.get("b") and c.get("k") and c.get("unit") in uids)]
rec("v1.17.0", f"思い出しカード{len(CD)}枚：表・裏・テーマ・単元がそろっていて、IDが重ならない", len(CD) >= 40 and not cd_bad and len({c["id"] for c in CD}) == len(CD), ", ".join(map(str, cd_bad[:10])))
# v1.37.0 国語「漢字・語句」40問（Lv1〜4が10問ずつ・4テーマ×10問・書きは手書き10問・カード40枚・漢字10問）
jk_q = [q for q in D["questions"] if q["unit"] == "j2-kanji"]
jk_lv = {lv: sum(1 for q in jk_q if q["lv"] == lv) for lv in (1, 2, 3, 4)}
jk_k = {k: sum(1 for q in jk_q if q["k"] == k) for k in ("漢字の読み", "漢字の書き", "同音異義語・同訓異字", "慣用句・ことわざ・四字熟語")}
rec("v1.37.0", f"国語 漢字・語句：Lv1〜4がそれぞれ10問（40問）・4テーマが10問ずつ {jk_k}", len(jk_q) == 40 and all(v == 10 for v in jk_lv.values()) and all(v == 10 for v in jk_k.values()), str(jk_lv))
jk_wr = [q for q in jk_q if q.get("wr")]
jk_wr_bad = [q["id"] for q in jk_wr if not (q["k"] == "漢字の書き" and 1 <= len(q["wr"]) <= 3 and re.fullmatch(r"[一-龥々]+", q["wr"]) and "<u>" in q["t"] and re.search(r"<u>[ァ-ヶー]+</u>", q["t"]) and not q.get("c"))]
rec("v1.37.0", f"国語 漢字の書き{len(jk_wr)}問：答えは漢字1〜3字・――線部はカタカナ・選択肢なし（手書き）", len(jk_wr) == 10 and not jk_wr_bad, ", ".join(jk_wr_bad))
jk_c = [q for q in jk_q if q.get("c")]
jk_c_bad = [q["id"] for q in jk_c if not (len(q["c"]) == 4 and len(set(q["c"])) == 4 and 0 <= q["ans"] < 4 and len(q.get("h", [])) == 2 and q.get("e"))]
jk_long = [q["id"] for q in jk_c if max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"]) >= 6 and len(q["c"][q["ans"]]) > 1.15 * max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"])]
rec("v1.37.0", f"国語 選択問題{len(jk_c)}問：選択肢4つ（全部ちがう）・ヒント2つ・解説あり／答えだけが長い問題がない", not jk_c_bad and not jk_long, ", ".join(jk_c_bad + jk_long))
jk_pos = {q["ans"] for q in jk_c}
rec("v1.37.0", f"国語 選択問題：正解の位置が1か所にかたよらない {sorted(jk_pos)}", len(jk_pos) == 4, "")
jk_cd = [c for c in D.get("cards", []) if c.get("unit") == "j2-kanji"]
jk_kj = [k for k in D.get("kanji", []) if k["unit"] == "j2-kanji"]
rec("v1.37.0", f"国語 漢字・語句のカード{len(jk_cd)}枚：テーマが問題と同じ／漢字の見破り{len(jk_kj)}問", len(jk_cd) == 40 and all(c["k"] in jk_k for c in jk_cd) and len(jk_kj) == 10, "")
jpn_u = [u for u in D["units"] if u.get("subject") == "jpn"]
rec("v1.40.0", "国語の単元：漢字・語句 → 漢字特訓5つ → 文法・古文漢文が使える／読解は準備中", [u["id"] for u in jpn_u if u["status"] == "open"] == ["j2-kanji", "jt-w1", "jt-w2", "jt-w3", "jt-r1", "jt-r2", "j2-grammar", "j2-kobun"] and len(jpn_u) == 9, str([(u["id"], u["status"]) for u in jpn_u]))
# v1.38.0 国語「文法」40問（Lv1〜4が10問ずつ・4テーマ×10問・区切り7問・カード40枚・用語の見破り10問）
jg_q = [q for q in D["questions"] if q["unit"] == "j2-grammar"]
jg_lv = {lv: sum(1 for q in jg_q if q["lv"] == lv) for lv in (1, 2, 3, 4)}
jg_k = {k: sum(1 for q in jg_q if q["k"] == k) for k in ("文節・単語・文の組み立て", "品詞", "用言の活用", "助詞・助動詞")}
rec("v1.38.0", f"国語 文法：Lv1〜4がそれぞれ10問（40問）・4テーマが10問ずつ {jg_k}", len(jg_q) == 40 and all(v == 10 for v in jg_lv.values()) and all(v == 10 for v in jg_k.values()), str(jg_lv))
jg_cut = [q for q in jg_q if q.get("cut")]
jg_cut_bad = [q["id"] for q in jg_cut if not (len(q["cut"]) >= 3 and all(q["cut"]) and q["kind"] in ("文節", "単語") and not q.get("c") and len(q.get("h", [])) == 2 and q.get("e") and not re.search(r"[、。]", "".join(q["cut"])[:-1]))]
rec("v1.38.0", f"国語 文法の区切り{len(jg_cut)}問：3かたまり以上・文節か単語・ヒント2つと解説・句読点は文の最後だけ", len(jg_cut) == 7 and not jg_cut_bad, ", ".join(jg_cut_bad))
jg_c = [q for q in jg_q if q.get("c")]
jg_c_bad = [q["id"] for q in jg_c if not (len(q["c"]) == 4 and len(set(q["c"])) == 4 and 0 <= q["ans"] < 4 and len(q.get("h", [])) == 2 and q.get("e"))]
jg_long = [q["id"] for q in jg_c if max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"]) >= 6 and len(q["c"][q["ans"]]) > 1.15 * max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"])]
rec("v1.38.0", f"国語 文法の選択問題{len(jg_c)}問：選択肢4つ（全部ちがう）・ヒント2つ・解説あり／答えだけが長い問題がない／正解の位置がかたよらない", len(jg_c) == 33 and not jg_c_bad and not jg_long and len({q["ans"] for q in jg_c}) == 4, ", ".join(jg_c_bad + jg_long))
jg_cd = [c for c in D.get("cards", []) if c.get("unit") == "j2-grammar"]
jg_kj = [k for k in D.get("kanji", []) if k["unit"] == "j2-grammar"]
rec("v1.38.0", f"国語 文法のカード{len(jg_cd)}枚：テーマが問題と同じ／用語の見破り{len(jg_kj)}問", len(jg_cd) == 40 and all(c["k"] in jg_k for c in jg_cd) and len(jg_kj) == 10, "")
# v1.39.0 国語「古文・漢文」40問（Lv1〜4が10問ずつ・4テーマ×10問・読む順タップ5問・カード40枚・用語の見破り10問）
jb_q = [q for q in D["questions"] if q["unit"] == "j2-kobun"]
jb_lv = {lv: sum(1 for q in jb_q if q["lv"] == lv) for lv in (1, 2, 3, 4)}
jb_k = {k: sum(1 for q in jb_q if q["k"] == k) for k in ("古文の入口", "平家物語", "徒然草", "漢文・漢詩")}
rec("v1.39.0", f"国語 古文・漢文：Lv1〜4がそれぞれ10問（40問）・4テーマが10問ずつ {jb_k}", len(jb_q) == 40 and all(v == 10 for v in jb_lv.values()) and all(v == 10 for v in jb_k.values()), str(jb_lv))
def kd_order(kd):  # 返り点から読む順を、アプリとは別に作って確かめる（レ・一二三・上中下）
    ms = [m for _, _, m in kd]; out = []; wait = {}
    def rd(i):
        out.append(i); c = ms[i].replace("レ", "")
        nx = {"一": "二", "二": "三", "三": "四", "上": "中" if "中" in wait else "下", "中": "下"}.get(c)
        if nx and nx in wait: rd(wait.pop(nx))
        if i and "レ" in ms[i - 1] and i - 1 not in out: rd(i - 1)
    for i, m in enumerate(ms):
        if "レ" in m: continue
        if m in ("二", "三", "四", "中", "下"): wait[m] = i; continue
        rd(i)
    return out
jb_kd = [q for q in jb_q if q.get("kd")]
jb_kd_bad = [q["id"] for q in jb_kd if not (2 <= len(q["kd"]) <= 8 and all(len(t) == 3 and len(t[0]) == 1 and re.fullmatch(r"[ァ-ヶー]*", t[1]) and t[2] in ("", "レ", "一", "二", "三", "上", "下", "一レ", "上レ") for t in q["kd"])
    and q["kdo"] == kd_order(q["kd"]) and sorted(q["kdo"]) == list(range(len(q["kd"]))) and q["kdo"] != list(range(len(q["kd"]))) and q.get("yomi") and q["k"] == "漢文・漢詩" and not q.get("c") and len(q.get("h", [])) == 2 and q.get("e"))]
rec("v1.39.0", f"国語 漢文の読む順{len(jb_kd)}問：返り点から作った順と一致・上から順に読むと不正解・書き下し文とヒント2つ・解説あり", len(jb_kd) == 5 and not jb_kd_bad, ", ".join(jb_kd_bad))
jb_c = [q for q in jb_q if q.get("c")]
jb_c_bad = [q["id"] for q in jb_c if not (len(q["c"]) == 4 and len(set(q["c"])) == 4 and 0 <= q["ans"] < 4 and len(q.get("h", [])) == 2 and q.get("e"))]
jb_long = [q["id"] for q in jb_c if max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"]) >= 6 and len(q["c"][q["ans"]]) > 1.15 * max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"])]
rec("v1.39.0", f"国語 古文・漢文の選択問題{len(jb_c)}問：選択肢4つ（全部ちがう）・ヒント2つ・解説あり／答えだけが長い問題がない／正解の位置がかたよらない", len(jb_c) == 35 and not jb_c_bad and not jb_long and len({q["ans"] for q in jb_c}) == 4, ", ".join(jb_c_bad + jb_long))
jb_cd = [c for c in D.get("cards", []) if c.get("unit") == "j2-kobun"]
jb_kj = [k for k in D.get("kanji", []) if k["unit"] == "j2-kobun"]
rec("v1.39.0", f"国語 古文・漢文のカード{len(jb_cd)}枚：テーマが問題と同じ／用語の見破り{len(jb_kj)}問", len(jb_cd) == 40 and all(c["k"] in jb_k for c in jb_cd) and len(jb_kj) == 10, "")
# v1.19.0 暗記道場：漢字の見破り
KJ = D.get("kanji", [])
kj_bad = [k.get("id") for k in KJ if not (k.get("f") and k.get("a") and len(k.get("w", [])) == 3 and len({k["a"], *k["w"]}) == 4 and k.get("unit") in uids)]
kj_units = {u: sum(1 for k in KJ if k["unit"] == u) for u in {c["unit"] for c in CD}}
rec("v1.19.0", f"漢字の見破り{len(KJ)}問：説明・正しい字・まちがい3つ（4つともちがう）・IDが重ならない", len(KJ) >= 20 and not kj_bad and len({k["id"] for k in KJ}) == len(KJ), ", ".join(map(str, kj_bad[:10])))
rec("v1.19.0", "カードのある島には、漢字の見破りが3問以上ある", all(v >= 3 for v in kj_units.values()), str(kj_units))
no_subj = [u["id"] for u in D["units"] if u.get("subject") not in ("math", "eng", "sci", "jpn", "soc", "kanken")]
rec("問題データ", "全単元に教科がついている", not no_subj, ", ".join(no_subj))
# v1.43.0 漢検4級：313字（漢検協会の級別漢字表・2020年度〜）を8つの条に。1字につき読み1問・書き取り1問
KK4 = "丈与丘丹乾互介仰伺依侵俗倒偉傍傾僧儀兼冒凡凶刈到刺剣剤劣勧匹占即却及叫召吐含吹咲唐嘆噴圏坊執堅堤塔壁壊壱奇奥奴妙姓威娘婚寂寝尋尽尾屈峠峰巡巨帽幅幾床弐弾彩影彼征御微徴忙怒怖恋恐恒恥恵悩惑惨慎慢慮憶戒戯扇払扱抗抜抱抵押拍拓拠振捕掘描握援搬摘撃攻敏敷斜旨旬是普暇暦曇更替朱朽杯枯柄柔桃欄歓歳殖殿汗汚沈沢沼況泊浜浮浸涙淡添渡溶滴漫澄濁濃為烈煙煮燥爆狂狩狭猛獣獲玄珍環甘畳疲療皆盆盗監盤盾眠瞬矛砲祈秀称稲稿突端箇範粒紋紫紹絡継維網緯縁繁繰罰翼耐肩肪胴脂脚脱腐腕腰膚致舗舞舟般芋芝茂荒菓蓄薄薪被襲触訴詰詳誇誉謡豪販賦贈越趣距跡跳踊踏躍軒較載輝輩込迎迫逃透途遅違遣避郎釈鈍鉛鋭鎖鑑闘陣陰隠隣隷雄雅雌離雷需震霧露響項頼飾駆騒驚髪鬼鮮麗黙鼓齢"
kk_u = [u for u in D["units"] if u.get("subject") == "kanken"]
kk_q = [q for q in D["questions"] if q["unit"] in {u["id"] for u in kk_u}]
kk_chars = "".join(u.get("kk", "") for u in kk_u)
rec("v1.43.0", f"漢検4級：8つの条・ステージ「漢検4級」・字は{len(set(kk_chars))}字（級別漢字表の313字とぴったり同じ・重なりなし）",
    len(kk_u) == 8 and all(u["stage"] == "漢検4級" and u["status"] == "open" for u in kk_u) and len(KK4) == 313 and sorted(kk_chars) == sorted(KK4), f"{len(kk_u)}条・{len(kk_chars)}字")
kk_bad = [u["id"] + ":" + k for u in kk_u for k in u["kk"]
          if sorted(q["k"] for q in kk_q if q["unit"] == u["id"] and q.get("kj") == k) != ["書き取り", "読み"]]
rec("v1.43.0", f"漢検4級{len(kk_q)}問：どの字も、その条に「読み」1問と「書き取り」1問", len(kk_q) == 626 and not kk_bad, ", ".join(kk_bad[:10]))
kk_r = [q for q in kk_q if q["k"] == "読み"]; kk_w = [q for q in kk_q if q["k"] == "書き取り"]
kk_rbad = [q["id"] for q in kk_r if not (len(q.get("c", [])) == 4 and len(set(q["c"])) == 4 and all(re.fullmatch(r"[ぁ-ゖー]+", c) for c in q["c"]) and q["c"][q["ans"]] in q["e"] and q["kj"] in q["t"] and "<u>" in q["t"] and len(q["h"]) == 2)]
kk_rlong = [q["id"] for q in kk_r if len(q["c"][q["ans"]]) > max(len(c) for i, c in enumerate(q["c"]) if i != q["ans"])]
rec("v1.43.0", "漢検4級の読み：ひらがなの選択肢4つ（全部ちがう）・――線部に字がある・解説に正解・答えだけが長くない・正解の位置がかたよらない",
    not kk_rbad and not kk_rlong and min(sum(1 for q in kk_r if q["ans"] == k) for k in range(4)) >= 50, ", ".join(kk_rbad[:10] + kk_rlong[:10]))
kk_wbad = [q["id"] for q in kk_w if not (q.get("wr") and q["kj"] in q["wr"] and not q.get("c") and re.search(r"<u>[ァ-ヶー]+</u>", q["t"]) and q["wr"] in q["e"] and len(q["h"]) == 2)]
rec("v1.43.0", "漢検4級の書き取り：答えにその字がある・――線部はカタカナ・選択肢なし・ヒント2つ・解説に答え", not kk_wbad, ", ".join(kk_wbad[:10]))

# v1.44.0 英検の門：準2級の筆記（大問1〜4）と英作文（Eメール・意見）
EKU = ["eiken-p2-vocab", "ek2-conv", "ek2-cloze", "ek2-read", "ek2-mail", "ek2-op"]
ek_u = [u for u in D["units"] if u["id"] in EKU]
ek_q = [q for q in D["questions"] if q["unit"] in EKU]
rec("v1.44.0", f"英検の門：6つの条の単元がある（英語・ステージ「英検準2級」）・{len(ek_q)}問", len(ek_u) == 6 and all(u["subject"] == "eng" and u["stage"] == "英検準2級" and u["status"] == "open" for u in ek_u) and len(ek_q) >= 160, str(len(ek_u)))
ek_lv = {u: {lv: sum(1 for q in ek_q if q["unit"] == u and q["lv"] == lv) for lv in (1, 2, 3, 4)} for u in EKU}
rec("v1.44.0", "英検の門：どの条もLv1〜4に問題がある", all(all(v.values()) for v in ek_lv.values()), str(ek_lv))
ek_cbad = [q["id"] for q in ek_q if q.get("c") and not (len(q["c"]) == 4 and len(set(q["c"])) == 4 and q["ans"] in range(4) and len(q.get("h", [])) == 2 and q.get("e"))]
rec("v1.44.0", "英検の門：選択問題は選択肢4つ（全部ちがう）・ヒント2つ・解説あり", not ek_cbad, ", ".join(ek_cbad[:10]))
ek_pbad = [q["id"] for q in ek_q if q["unit"] in ("ek2-cloze", "ek2-read") and not q.get("ps")] + [q["id"] for q in ek_q if q["unit"] == "ek2-cloze" and 'class="ps-on"' not in q["ps"]]
rec("v1.44.0", "英検の門：長文の問題には本文がある／空所の問題は、いま答える空所に印がある", not ek_pbad, ", ".join(ek_pbad[:10]))
ek_wd = [q["id"] for q in ek_q if q["unit"] == "eiken-p2-vocab" and not q.get("wd")]
rec("v1.44.0", "英検の門：一条の全問に「でる語」がある（でる語の一覧）", not ek_wd, ", ".join(ek_wd[:10]))
WR = D.get("writing", [])
def wn(w): return len(" ".join(t for _, t in w["model"]).split())
wr_bad = [w["id"] for w in WR if not ((w["kind"] == "mail" and 40 <= wn(w) <= 50 and "<u>" in "".join(w["body"]) and w["ask"] in "".join(w["body"]) and [r for r, _ in w["model"]] == ["反応", "質問1", "質問2", "答え", "理由"])
    or (w["kind"] == "op" and 50 <= wn(w) <= 60 and w["q"].endswith("?") and [r for r, _ in w["model"]] == ["意見", "合図", "理由1", "理由2", "まとめ"])) or not w.get("ja")]
rec("v1.44.0", f"英作文のお題{len(WR)}題：Eメール6・意見8／お手本は語数の目安どおり・型の順・日本語訳あり", sum(w["kind"] == "mail" for w in WR) >= 6 and sum(w["kind"] == "op" for w in WR) >= 8 and not wr_bad, ", ".join(wr_bad))


# v1.59.0 理科の追加：細胞と植物・人体・感覚と神経・天気の続き（各40問・カード40枚・漢字の見破り10問）
SCN = {"s2-plant": 5, "s2-body": 4, "s2-nerve": 5, "s2-weather2": 5}
def sciok(q):
    if q.get("inp"): return len(q["ans"]) == len(q["inp"]) and all(re.fullmatch(r"[0-9.|]+", a) for a in q["ans"])
    if q.get("ord"): return len(q["ord"]) >= 4 and [r for _, r in q["ord"]] == list(range(len(q["ord"]))) and len({t for t, _ in q["ord"]}) == len(q["ord"])
    if q.get("sp"): return q["ans"] in range(len(q["sp"])) and bool(q.get("fix")) and q["fix"] != q["sp"][q["ans"]]
    c = q.get("c", []); return len(c) >= 3 and len(set(c)) == len(c) and q["ans"] in range(len(c))
for su, tn in SCN.items():
    sq = [q for q in D["questions"] if q["unit"] == su]; sc = [c for c in D["cards"] if c["unit"] == su]; sth = {q["k"] for q in sq}
    sb = [q["id"] for q in sq if not (sciok(q) and len(q.get("h", [])) == 2 and q.get("e"))]
    slong = [q["id"] for q in sq if q.get("c") and len(q["c"][q["ans"]]) > 1.25 * max(len(x) for i, x in enumerate(q["c"]) if i != q["ans"]) + 2]
    sfig = [q["id"] for q in sq if re.search("下の(図|グラフ|表|天気)", q["t"]) and not q.get("fig")]
    rec("v1.59.0", f"理科 {su}：40問（Lv1〜4が10問ずつ）・{tn}テーマ・カード40枚・漢字の見破り10問", len(sq) == 40 and all(sum(q["lv"] == l for q in sq) == 10 for l in (1, 2, 3, 4)) and len(sth) == tn and len(sc) == 40 and {c["k"] for c in sc} == sth and sum(k["unit"] == su for k in D["kanji"]) == 10, f"{len(sq)} {len(sth)} {len(sc)}")
    rec("v1.59.0", f"理科 {su}：答えの形・ヒント2つ・解説あり／答えだけが長い問題がない／図のいる問題に図がある", not sb and not slong and not sfig, f"{sb} {slong} {sfig}")

# ---------- サーバー ----------
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{httpd.server_address[1]}/index.html"

# ブラウザの中で使う関数（正解・まちがいの答えを作る）
HELPERS = r"""
window.__inMap = U => !!document.querySelector('[data-unit="' + U + '"],[data-uref="' + U + '"]');
window.__right = q => q.wr ? true : q.kd ? q.kdo.slice() : q.cut ? Engine.cutAns(q) : q.pk ? q.ans.slice() : q.sp ? [].concat(q.ans)[0] : q.c ? q.ans : q.ord ? q.ord.map((x, i) => x[1] >= 0 ? i : -1).filter(i => i >= 0)
  : q.inp.map((_, k) => String(q.ans[k]).split("|")[0]);
window.__wrong = q => {
  if (q.wr) return false;
  if (q.kd) return q.kd.map((_, i) => i);
  if (q.cut) return Engine.cutAns(q).slice(1);
  if (q.pk) { for (let i = 0; i < q.pk.length; i++) if (!q.ans.includes(i)) return [q.ans[0], i]; return []; }
  if (q.sp) { for (let i = 0; i < q.sp.length; i++) if (![].concat(q.ans).includes(i)) return i; return -1; }
  if (q.c) return (q.ans + 1) % q.c.length;
  if (q.ord) return q.ord.map((_, i) => i).reverse();
  return q.inp.map(() => "__x__");
};
"""

SIM = r"""
async ({ subj, acc, days, seed }) => {
  // くり返しても同じ結果になる乱数
  let h = seed; const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const S = Store.s, D = Engine.data;
  const SUBS = [...new Set(D.units.filter(u => u.status === "open").map(u => u.subject || "math"))];
  S.startDate = Engine.today(); Store.save(true);
  const unitOf = id => D.questions.find(q => q.id === id).unit;
  const subjOfUnit = u => (D.units.find(x => x.id === u) || {}).subject || "math";
  const st = { lessons: 0, qs: 0, subjMix: [], unitMix: [], dupInLesson: [], reviewOver: [], reviewNoMark: [], dueAsNew: [], sameDayNew: [], sameDayNewExhausted: 0,
               wrongPts: [], bonusBad: [], capOver: [], shortLesson: [], reviewsShown: 0, err: [] };
  for (let day = 0; day < days; day++) {
    const t = Engine.today(); const newToday = {};
    const kinds = ["auto", "auto", rnd() < 0.5 ? "unit" : "auto", rnd() < 0.3 ? "review" : null, rnd() < 0.25 ? "theme" : null].filter(Boolean);
    for (const kind of kinds) {
      // subj が "all" のときは、レッスンごとに教科を切りかえる（実際の使い方に近い）
      const cs = subj === "all" ? SUBS[Math.floor(rnd() * SUBS.length)] : subj;
      S.settings.subj = cs;
      const openIn = D.units.filter(u => u.status === "open" && (u.subject || "math") === cs).map(u => u.id);
      try {
        let sess;
        if (kind === "auto") sess = Engine.newSession();
        else if (kind === "unit") sess = Engine.newSession(openIn[Math.floor(rnd() * openIn.length)]);
        else if (kind === "review") { sess = Engine.newSession(null, { reviewOnly: true }); if (!sess.reviews.length) continue; }
        else { const u = openIn[Math.floor(rnd() * openIn.length)]; const ks = [...new Set(Engine.unitQs(u).map(q => q.k))]; sess = Engine.newSession(u, { theme: ks[Math.floor(rnd() * ks.length)] }); }
        const cap = sess.reviewOnly ? 10 : Math.floor(sess.size * BR_CONFIG.REVIEW_RATE);
        if (sess.reviews.length > cap) st.reviewOver.push(`${t} ${sess.unit} ${sess.reviews.length}/${sess.size}`);
        const seen = new Set(); let it, nRev = 0;
        while ((it = Engine.pick(sess))) {
          const q = it.q, s0 = JSON.parse(JSON.stringify(S.qs[q.id] || {}));
          if (subjOfUnit(q.unit) !== cs) st.subjMix.push(`${t} ${kind} ${sess.unit}: ${q.id}`);
          if (subjOfUnit(sess.unit) !== cs) st.subjMix.push(`${t} ${kind} 教科${cs}なのに単元${sess.unit}`);
          if (q.unit !== sess.unit) st.unitMix.push(`${t} ${kind} ${sess.unit}: ${q.id}`);
          if (seen.has(q.id)) st.dupInLesson.push(`${t} ${sess.unit}: ${q.id}`);
          seen.add(q.id);
          const wasDue = !!(s0.due && !s0.mastered && s0.due <= t);
          if (it.review) { nRev++; st.reviewsShown++; if (!wasDue) st.reviewNoMark.push(`${t} ${q.id}（出し直しの日でないのに出し直し）`); }
          else {
            const pool = Engine.unitQs(sess.unit).filter(x => (!sess.theme || x.k === sess.theme));
            const freshLeft = pool.filter(x => !seen.has(x.id) && x.id !== q.id).concat([q]).filter(x => { const s = S.qs[x.id]; return !(s && !s.mastered && s.due && s.due <= t) && (!s || s.last !== t); });
            const exhausted = !freshLeft.some(x => x.id === q.id);
            if (wasDue && !exhausted) st.dueAsNew.push(`${t} ${q.id}`);
            if (newToday[q.id]) { if (exhausted) st.sameDayNewExhausted++; else st.sameDayNew.push(`${t} ${q.id}`); }
            newToday[q.id] = 1;
          }
          const ok = rnd() < acc;
          const r = Engine.answer(sess, it, ok ? __right(q) : __wrong(q), 0);
          const last = sess.results[sess.results.length - 1];
          if (!last.ok && last.pts !== 0) st.wrongPts.push(`${q.id} ${last.pts}pt`);
          st.qs++;
        }
        const capLeft = Engine.dayLeft();
        Engine.finish(sess);
        st.lessons++;
        if (!sess.reviewOnly && !sess.theme && sess.results.length < sess.size) st.shortLesson.push(`${t} ${sess.unit} ${sess.results.length}/${sess.size}`);
        if (!sess.reviewOnly && sess.award && sess.results.length >= sess.size) {
          const okN = sess.results.filter(r => r.ok).length, need = Math.ceil(sess.size * BR_CONFIG.POINTS.bonusPass);
          const shouldBonus = okN >= need && capLeft > 0; // v1.48.0 1日の上限に届いていたらボーナスなし
          if (shouldBonus !== (sess.bonus > 0)) st.bonusBad.push(`${t} ok${okN}/${sess.size} bonus${sess.bonus}`);
        }
      } catch (e) { st.err.push(String(e && e.stack || e).slice(0, 300)); }
    }
    { const dd = S.days[t] || {}; if ((dd.capPts || 0) > BR_CONFIG.POINTS.dayMax) st.capOver.push(`${t} ${dd.capPts}pt`); }
    Engine._shift(1);
  }
  st.earned = S.points.earned;
  return st;
}
"""


def main():
    with sync_playwright() as p:
        b = p.chromium.launch()

        def page():
            ctx = b.new_context(service_workers="block")
            pg = ctx.new_page()
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
            pg.goto(URL)
            pg.wait_for_function("window.Engine && Engine.data && Engine.data.questions")
            pg.evaluate("() => {" + HELPERS + "}")
            return ctx, pg, errs

        # ---------- 2. 問題データ（採点） ----------
        ctx, pg, errs = page()
        g = pg.evaluate("""() => { const bad = [], bad2 = [];
          for (const q of Engine.data.questions) {
            if (!Engine.grade(q, __right(q)).ok) bad.push(q.id);
            const w = __wrong(q); if (!(q.ord && q.ord.every(x => x[1] === q.ord[0][1])) && Engine.grade(q, w).ok) bad2.push(q.id);
          } return { bad, bad2, n: Engine.data.questions.length }; }""")
        rec("問題データ", f"全{g['n']}問：正解を入れたら正解になる", not g["bad"], ", ".join(g["bad"][:15]))
        rec("問題データ", f"全{g['n']}問：まちがいを入れたらまちがいになる", not g["bad2"], ", ".join(g["bad2"][:15]))
        # v1.13.0 1語あまる：使わない語を1つ入れてならべたら、まちがいになる
        g2 = pg.evaluate("""() => { const bad = [];
          for (const q of Engine.data.questions.filter(q => q.x)) {
            const r = __right(q), xi = q.ord.findIndex(x => x[1] < 0);
            for (let k = 0; k < r.length; k++) { const a = r.slice(); a[k] = xi; if (Engine.grade(q, a).ok) { bad.push(q.id); break; } }
            if (Engine.grade(q, r.concat([xi])).ok) bad.push(q.id + "(全部)");
          } return bad; }""")
        rec("新しい形", "1語あまる：使わない語を入れたらまちがいになる", not g2, ", ".join(g2[:10]))
        ctx.close()

        # ---------- 3・4. 出題ルールとポイント（30日シミュレーション） ----------
        subs = sorted({u.get("subject", "math") for u in D["units"] if u["status"] == "open"}) + ["all"]
        tot = {}
        for subj in subs:
            for acc in (0.3, 0.6, 0.9):
                ctx, pg, errs = page()
                st = pg.evaluate(SIM, {"subj": subj, "acc": acc, "days": 30, "seed": hash((subj, acc)) & 0x7fffffff or 1})
                ctx.close()
                st["pageErr"] = errs
                tot[(subj, acc)] = st
        def agg(key):
            out = []
            for (s, a), st in tot.items():
                out += [f"[{s} 正解率{int(a*100)}%] {x}" for x in st[key]]
            return out
        L = sum(st["lessons"] for st in tot.values()); Q = sum(st["qs"] for st in tot.values())
        R = sum(st["reviewsShown"] for st in tot.values())
        rec("出題ルール", f"シミュレーション（{len(tot)}パターン×30日：{L}レッスン・{Q}問）がエラーなく動く", not agg("err") and not any(st["pageErr"] for st in tot.values()), " / ".join(agg("err")[:3]))
        rec("出題ルール", "教科まざり 0件", not agg("subjMix"), " / ".join(agg("subjMix")[:5]))
        rec("出題ルール", "単元まざり 0件", not agg("unitMix"), " / ".join(agg("unitMix")[:5]))
        rec("出題ルール", "同じレッスン内で同じ問題 0件", not agg("dupInLesson"), " / ".join(agg("dupInLesson")[:5]))
        rec("出題ルール", "出し直しは1レッスン最大40%（5問なら2問）", not agg("reviewOver"), " / ".join(agg("reviewOver")[:5]))
        rec("出題ルール", f"出し直し{R}問はすべて「出し直しの日」の問題", not agg("reviewNoMark"), " / ".join(agg("reviewNoMark")[:5]))
        rec("出題ルール", "出し直し待ちの問題が「新しい問題」として出ない", not agg("dueAsNew"), " / ".join(agg("dueAsNew")[:5]))
        ex = sum(st["sameDayNewExhausted"] for st in tot.values())
        rec("出題ルール", f"同じ日に同じ問題が新しい問題として2回出ない（問題が足りないときの{ex}回を除く）", not agg("sameDayNew"), " / ".join(agg("sameDayNew")[:5]))
        rec("出題ルール", "ふつうのレッスンが途中で問題切れにならない", not agg("shortLesson"), " / ".join(agg("shortLesson")[:5]))
        rec("ポイント", "まちがえた問題は 0pt", not agg("wrongPts"), " / ".join(agg("wrongPts")[:5]))
        rec("ポイント", "完了ボーナスは正解率80%以上のときだけ（1日の上限まで）", not agg("bonusBad"), " / ".join(agg("bonusBad")[:5]))
        rec("v1.48.0", "ポイントは1日の上限（POINTS.dayMax）をこえない", not agg("capOver"), " / ".join(agg("capOver")[:5]))
        print("  （参考）30日でたまるpt：" + " ".join(f"{s}{int(a*100)}%={st.get('earned')}" for (s, a), st in tot.items()))
        # v1.48.0 英検・漢検は1.5倍／上限をこえた分は入らない
        ctx, pg, errs = page()
        fx = pg.evaluate("""() => {
          const out = {}; const S = Store.s;
          out.mulE = Engine.focusMul("eiken-p2-vocab") === 1.5 && Engine.focusMul("kk4-1") === 1.5 && Engine.focusMul("e2-compare") === 1;
          const d = S.days[Engine.today()] = S.days[Engine.today()] || { q: 0, ok: 0, pts: 0, lessons: 0, sec: 0 };
          d.capPts = BR_CONFIG.POINTS.dayMax - 4; const p0 = S.points.earned;
          const sess = Engine.newSession("eiken-p2-vocab"); let it, n = 0;
          while ((it = Engine.pick(sess)) && n < 5) { Engine.answer(sess, it, __right(it.q), 0); n++; }
          out.capped = S.points.earned - p0 === 4 && Engine.dayLeft() === 0;
          return out; }""")
        ctx.close()
        rec("v1.48.0", "英検・漢検の単元は1.5倍（ほかは1倍）／1日の上限で止まる", fx.get("mulE") and fx.get("capped"), str(fx))

        # ---------- 5. 画面 ----------
        ctx, pg, errs = page()
        ui = pg.evaluate("""async () => {
          const out = {}; const S = Store.s, t = Engine.today();
          S.startDate = t; S.role = "student"; S.name = S.name || "テスト"; S.settings.subj = "math";
          // 数学・英語に出し直しを1問ずつ作る
          const qm = Engine.data.questions.find(q => q.unit === "m2-linear"), qe = Engine.data.questions.find(q => q.unit === "e2-compare");
          for (const q of [qm, qe]) S.qs[q.id] = { box: 0, seen: 1, ok: 0, ng: 1, due: t, last: Engine.addDays(t, -1), ngAt: Engine.addDays(t, -1), mastered: false };
          Store.save(true);
          const wait = ms => new Promise(r => setTimeout(r, ms));
          for (const scr of ["home", "map", "weak", "shop", "rank"]) { try { BR.go(scr); await wait(150); out[scr] = document.body.innerText.length > 20; } catch (e) { out[scr] = String(e); } }
          BR.go("home"); await wait(150);
          out.version = document.body.innerText.includes("v" + BR_CONFIG.APP_VERSION);
          document.querySelector("#review").click(); await wait(250);
          out.reviewNote = !!document.querySelector(".rv-note");
          out.reviewUnit = BR.cur && BR.cur.q.unit;
          return out; }""")
        for scr in ["home", "map", "weak", "shop", "rank"]:
            rec("画面", f"「{scr}」画面が開く", ui.get(scr) is True, str(ui.get(scr)))
        rec("画面", "ホームに版番号が出る", ui["version"])
        rec("画面", "出し直しの問題に「前にまちがえた問題」のお知らせが出る", ui["reviewNote"])
        rec("画面", "数学のホームの出し直しで英語が出ない", ui["reviewUnit"] == "m2-linear", str(ui["reviewUnit"]))
        # v1.12.0 リスニングのレッスン画面
        lu = pg.evaluate("""async () => {
          const wait = ms => new Promise(r => setTimeout(r, ms)); const out = {};
          BR.go("home"); await wait(100);
          BR.start("e2-listen"); await wait(300);
          out.unit = BR.cur && BR.cur.q.unit;
          out.btns = document.querySelectorAll(".au-b").length;
          const tb = document.querySelector("#autxt"); if (tb) tb.click(); await wait(100);
          { const b = document.body.innerText; out.text = !!BR.cur && (BR.cur.q.say.replace("Question:", "").match(/[A-Za-z']{3,}/g) || ["なし"]).every(w => b.includes(w)); } // 会話文は人ごとに行が分かれるので、語で見る
          out.hint2 = BR.ls && BR.ls.hints === 2;
          return out; }""")
        rec("画面", "リスニング：🔊ふつう・🐢ゆっくり のボタンが出る", lu.get("unit") == "e2-listen" and lu.get("btns") == 2, str(lu))
        rec("画面", "リスニング：「文字で見る」で英文が出て、ヒント2あつかいになる", lu.get("text") and lu.get("hint2"), str(lu))
        # v1.13.0 新しい形を画面で解いてみる
        nu = pg.evaluate("""async () => {
          const wait = ms => new Promise(r => setTimeout(r, ms)); const out = {}; const Q = Engine.data.questions;
          const chk = () => document.querySelector("#chk");
          BR.go("home"); await wait(100);
          // 返事を選ぶ
          let q = Q.find(x => x.kind === "返事を選ぶ"); BR.show(q.id); await wait(250);
          out.l4 = BR.cur.q.id === q.id && document.querySelectorAll(".ch").length === 4 && document.querySelectorAll(".au-b").length === 2;
          [...document.querySelectorAll(".ch")].find(b => +b.dataset.k === q.ans).click(); await wait(50); chk().click(); await wait(150);
          out.l4ok = BR.sess.results.slice(-1)[0].ok;
          // 1語あまる：使う語を順にタップ → 1語残ってチェックできる
          q = Q.find(x => x.x); BR.show(q.id); await wait(250);
          for (const i of __right(q)) { document.querySelector(`#opool .ord-item[data-k="${i}"]`).click(); await wait(20); }
          out.g1left = document.querySelectorAll("#opool .ord-item").length === 1;
          out.g1ready = !chk().disabled; chk().click(); await wait(150);
          out.g1ok = BR.sess.results.slice(-1)[0].ok;
          // 聞き分け：1つではチェックできない／2つでチェック
          q = Q.find(x => x.pk); BR.show(q.id); await wait(250);
          out.l3btn = document.querySelectorAll(".pk-w").length === 5 && !!document.querySelector(".gap");
          document.querySelector(`.pk-w[data-k="${q.ans[0]}"]`).click(); await wait(30);
          out.l3one = chk().disabled;
          document.querySelector(`.pk-w[data-k="${q.ans[1]}"]`).click(); await wait(30);
          out.l3ready = !chk().disabled; chk().click(); await wait(150);
          out.l3ok = BR.sess.results.slice(-1)[0].ok && document.querySelectorAll(".pk-w.good").length === 2;
          return out; }""")
        rec("新しい形", "画面：返事を選ぶ（4つの英語の返事＋🔊）で正解できる", nu.get("l4") and nu.get("l4ok"), str(nu))
        rec("新しい形", "画面：1語あまる は1語残してチェックでき、正解になる", nu.get("g1left") and nu.get("g1ready") and nu.get("g1ok"), str(nu))
        rec("新しい形", "画面：聞き分け は2つ選ぶまでチェックできず、2つで正解になる", nu.get("l3btn") and nu.get("l3one") and nu.get("l3ready") and nu.get("l3ok"), str(nu))
        # v1.14.0 会話・1回だけモード
        v14 = pg.evaluate("""async () => {
          const wait = ms => new Promise(r => setTimeout(r, ms)); const out = {}; const Q = Engine.data.questions; const S = Store.s;
          const chk = () => document.querySelector("#chk"), vis = el => !!el && el.offsetParent !== null;
          BR.go("home"); await wait(100);
          // 会話（ふつうモード）：質問の英文が見える／ヒント1で日本語が画面の順に出る／正解できる
          S.settings.once = false; Store.save(true);
          let q = Q.find(x => x.kind === "会話"); BR.show(q.id); await wait(250);
          out.cvAsk = vis(document.querySelector(".ask-t")) && document.querySelector(".ask-t").textContent === q.ask;
          out.cvBtns = document.querySelectorAll(".ch").length === 4 && document.querySelectorAll(".au-b").length === 2 && vis(document.querySelector(".au-b.slow"));
          document.querySelector("#hint").click(); await wait(80);
          const rows = [...document.querySelectorAll(".cj > div")].map(d => d.textContent);
          const shown = [...document.querySelectorAll(".ch")].map(b => q.c[+b.dataset.k]);
          out.cvJa = rows.length === 4 && rows.every((t, i) => t.includes(shown[i]) && t.includes(q.cj[q.c.indexOf(shown[i])]));
          [...document.querySelectorAll(".ch")].find(b => +b.dataset.k === q.ans).click(); await wait(50); chk().click(); await wait(150);
          out.cvOk = BR.sess.results.slice(-1)[0].ok;
          out.cvEx = document.querySelector(".sheet").innerText.includes(q.cj[0]);
          // 1回だけモード
          const sw = () => document.querySelector("#onceSw");
          q = Q.find(x => x.kind === "会話" && x.id !== q.id); BR.show(q.id); await wait(250);
          sw().click(); await wait(80);
          out.onSet = S.settings.once === true && document.body.classList.contains("once-on");
          out.onHide = !vis(document.querySelector(".au-b.slow")) && !vis(document.querySelector("#autxt")) && !vis(document.querySelector(".ask-t")) && vis(document.querySelector(".ask-h"));
          BR.ls.plays = 1; BR.paintOnce(); await wait(30);
          out.onUsed = document.querySelector(".au-b[data-r=n]").disabled;
          document.querySelector("#hint").click(); await wait(50); document.querySelector("#hint").click(); await wait(50);
          out.onHint = BR.ls.hints === 1 && document.querySelector("#hint").disabled;
          [...document.querySelectorAll(".ch")].find(b => +b.dataset.k !== q.ans).click(); await wait(50); chk().click(); await wait(150);
          out.onAfter = !document.body.classList.contains("once-on") && !document.querySelector(".au-b[data-r=n]").disabled && vis(document.querySelector(".au-b.slow"));
          // 次の問題もONのまま（設定が残る）
          q = Q.find(x => x.kind === "聞いて選ぶ"); BR.show(q.id); await wait(250);
          out.onKeep = sw().checked && document.body.classList.contains("once-on");
          sw().click(); await wait(80);
          out.offBack = S.settings.once === false && !document.body.classList.contains("once-on") && vis(document.querySelector(".au-b.slow"));
          return out; }""")
        rec("v1.14.0", "画面：会話は質問の英文が見えて、ヒント1で選択肢の日本語が画面の順に出る", v14.get("cvAsk") and v14.get("cvBtns") and v14.get("cvJa"), str(v14))
        rec("v1.14.0", "画面：会話で正解でき、解説に日本語訳が出る", v14.get("cvOk") and v14.get("cvEx"), str(v14))
        rec("v1.14.0", "画面：1回だけモードで🐢・文字で見る・質問の英文が消える", v14.get("onSet") and v14.get("onHide"), str(v14))
        rec("v1.14.0", "画面：1回だけモードは1回再生したら押せない・ヒントは1まで", v14.get("onUsed") and v14.get("onHint"), str(v14))
        rec("v1.14.0", "画面：答えたら聞き直せる／設定は次の問題にも残り、OFFでもどる", v14.get("onAfter") and v14.get("onKeep") and v14.get("offBack"), str(v14))
        # v1.14.0 本番チャレンジ
        ex = pg.evaluate("""async () => {
          const wait = ms => new Promise(r => setTimeout(r, ms)); const out = {}; const S = Store.s, E = BR_CONFIG.LISTEN_EXAM;
          S.unitLast = {}; Store.save(true);
          out.lockedFirst = !Engine.examOpen();
          S.unitLast[E.unit] = Date.now(); Store.save(true);
          out.open = Engine.examOpen();
          BR.go("unit", E.unit); await wait(150);
          out.card = !!document.querySelector("#exam");
          const lv0 = Engine.ctl(E.unit).lv;
          BR.start(E.unit, { exam: true }); await wait(300);
          const s = BR.sess;
          out.size = s.size === E.size && s.exam.list.length === E.size && new Set(s.exam.list).size === E.size;
          const qs = s.exam.list.map(id => Engine.data.questions.find(q => q.id === id));
          out.unitOnly = qs.every(q => q.unit === E.unit);
          out.kinds = new Set(qs.map(q => q.kind)).size;
          out.noHint = document.querySelector(".hints").classList.contains("hide") && !document.querySelector("#onceSw") && document.body.classList.contains("once-on");
          // 6問正解・4問まちがい → 合格・+pt（1日1回）・1問ごとのptなし・Lvは動かない
          const run = nOk => { const ss = Engine.newSession(E.unit, { exam: true }); let it, k = 0;
            while ((it = Engine.pick(ss))) { Engine.answer(ss, it, k++ < nOk ? __right(it.q) : __wrong(it.q), 0); }
            Engine.finish(ss); return ss; };
          const p0 = S.points.earned;
          const a = run(6); out.pass = a.pass === true && a.bonus === E.pts && a.pts === 0 && S.points.earned - p0 === E.pts;
          const b = run(10); out.once = b.pass === true && b.bonus === 0;
          const c = run(5); out.fail = c.pass === false && c.bonus === 0;
          out.lv = Engine.ctl(E.unit).lv === lv0;
          BR.go("home"); await wait(100);
          return out; }""")
        rec("v1.14.0", "本番チャレンジ：リスニングを1回終えると出てくる", ex.get("lockedFirst") and ex.get("open") and ex.get("card"), str(ex))
        rec("v1.14.0", "本番チャレンジ：リスニングだけ10問・同じ問題なし・3つ以上の形", ex.get("size") and ex.get("unitOnly") and (ex.get("kinds") or 0) >= 3, str(ex))
        rec("v1.14.0", "本番チャレンジ：ヒントなし・1回だけ再生", ex.get("noHint"), str(ex))
        rec("v1.14.0", "本番チャレンジ：6問で合格して+pt（1日1回）、5問は不合格、Lvは動かない", ex.get("pass") and ex.get("once") and ex.get("fail") and ex.get("lv"), str(ex))
        # v1.17.0 思い出しカード：単元の画面から開ける・めくる・10枚で終わる・ptは1日10枚まで・わすれた→明日、おぼえてた→1週間後
        cd = pg.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, S = Store.s, U = "h2-edo";
          S.settings.subj = "soc"; BR.go("unit", U); await wait(100);
          out.entry = !!document.querySelector("#cards"); document.querySelector("#cards").click(); await wait(100);
          out.front = !!document.querySelector("#flip:not(.open)") && !document.querySelector(".cd-rate.on");
          const p0 = S.points.earned, t = Engine.today(); let k = 0;
          while (document.querySelector("#flip")) { document.querySelector("#flip").click(); await wait(30);
            document.querySelector('[data-r="' + (k === 0 ? 0 : 2) + '"]').click(); await wait(30); k++; if (k > 20) break; }
          out.n = k; out.done = !!document.querySelector(".cd-tiles"); out.pts = S.points.earned - p0;
          const ids = Object.keys(S.cards); out.ng = S.cards[ids[0]].next === Engine.addDays(t, 1); out.ok = S.cards[ids[1]].next === Engine.addDays(t, 7);
          document.querySelector('[data-cd="again"]').click(); await wait(100);
          const p1 = S.points.earned; let j = 0;
          while (document.querySelector("#flip")) { document.querySelector("#flip").click(); await wait(30); document.querySelector('[data-r="1"]').click(); await wait(30); if (++j > 20) break; }
          out.pts2 = S.points.earned - p1; out.newCards = new Set(Object.keys(S.cards)).size;
          BR.go("home"); await wait(100); return out; }""")
        rec("v1.17.0", "思い出しカード：単元の画面から開けて、めくると答えと3つのボタンが出る", cd.get("entry") and cd.get("front") and cd.get("done") and cd.get("n") == 10, str(cd))
        rec("v1.17.0", "思い出しカード：わすれた→明日、おぼえてた→1週間後にまた出る", cd.get("ng") and cd.get("ok"), str(cd))
        rec("v1.17.0", "思い出しカード：ptは1日3枚まで（v1.48.0〜。つづけても増えない）・2回目は新しいカード", cd.get("pts") == 3 and cd.get("pts2") == 0 and cd.get("newCards") == 20, str(cd))
        # v1.18.0 地理の島：開ける・カードの入口がある・カードは地理だけ
        gj = pg.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, U = "g2-japan";
          Store.s.settings.subj = "soc"; BR.go("unit", U); await wait(100);
          out.entry = !!document.querySelector("#cards"); document.querySelector("#cards").click(); await wait(100);
          out.flip = !!document.querySelector("#flip");
          out.only = Engine.cardDeck(U).every(c => c.unit === U) && Engine.cardsOf(U).length === 40;
          out.inMap = Engine.openUnits().some(u => u.id === U);
          BR.go("home"); await wait(100); return out; }""")
        rec("v1.18.0", "日本のすがた：社会のマップに出て、島からカードを開ける（カードは地理の40枚だけ）", gj.get("entry") and gj.get("flip") and gj.get("only") and gj.get("inMap"), str(gj))
        # v1.19.0 暗記道場（思い出しカードのあとなので、今日のカードのptはもう上限）
        dj = pg.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, S = Store.s, U = "g2-japan";
          S.settings.subj = "soc"; BR.go("unit", U); await wait(100);
          out.entry = !!document.querySelector("#dojo"); document.querySelector("#dojo").click(); await wait(100);
          const before = JSON.stringify(S.cards), p0 = S.points.earned, cur = () => document.querySelector(".cd-front .cd-q").textContent;
          document.querySelector("#flip").click(); await wait(20); const first = cur();
          document.querySelector('[data-dj="0"]').click(); await wait(30);
          const seen = []; let k = 0;
          while (document.querySelector("#flip")) { seen.push(cur()); document.querySelector("#flip").click(); await wait(15); document.querySelector('[data-dj="1"]').click(); await wait(15); if (++k > 60) break; }
          out.againAt = seen.indexOf(first); out.n = k;
          out.kanji = !!document.querySelector("[data-kj]") && document.querySelectorAll("[data-kj]").length === 4;
          let m = 0;
          while (document.querySelector("[data-kj]")) { document.querySelector("[data-kj]").click(); await wait(20); document.querySelector("#kjnext").click(); await wait(30); if (++m > 5) break; }
          out.m = m; out.done = !!document.querySelector(".dj-stamp .hanko"); out.pts = S.points.earned - p0;
          out.sched = JSON.stringify(S.cards) === before; out.rec = !!(S.dojo && S.dojo[U] && S.dojo[U].clears === 1 && S.dojo[U].best >= 0);
          BR.go("map"); await wait(100); out.hanko = !!document.querySelector('[data-unit="' + U + '"] .isl-hanko, [data-uref="' + U + '"] .isl-hanko') && !document.querySelector('[data-unit="m1-solid"] .isl-hanko');
          BR.go("home"); await wait(100); return out; }""")
        rec("v1.19.0", "暗記道場：島から開ける・もう一回のカードは3枚あとに出る・40枚おぼえたら漢字の見破り（4択）が3問", dj.get("entry") and dj.get("againAt") == 3 and dj.get("n") == 40 and dj.get("kanji") and dj.get("m") == 3, str(dj))
        rec("v1.19.0", "暗記道場：クリアでハンコ・記録が残る／カードの次の日は変えない／ptは思い出しカードと同じ上限（もう上限なので0）／マップの島に皆伝", dj.get("done") and dj.get("rec") and dj.get("sched") and dj.get("pts") == 0 and dj.get("hanko"), str(dj))
        # v1.20.0 開国・明治維新の島：マップに出る・カード48枚・道場の入口・グラフの問題が出る
        mj = pg.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, U = "h2-meiji";
          Store.s.settings.subj = "soc"; BR.go("unit", U); await wait(100);
          out.entry = !!document.querySelector("#cards") && !!document.querySelector("#dojo");
          out.only = Engine.cardsOf(U).length === 48 && Engine.cardDeck(U).every(c => c.unit === U);
          out.inMap = Engine.openUnits().some(u => u.id === U);
          BR.show("M1-45"); await wait(150); out.graph = !!document.querySelector(".fig svg, svg rect") && document.body.textContent.includes("選挙権");
          BR.show("M1-21"); await wait(150); out.table = !!document.querySelector("table") && document.body.textContent.includes("地租改正");
          BR.go("home"); await wait(100); return out; }""")
        rec("v1.20.0", "開国・明治維新：社会のマップに出て、島からカード（48枚）と道場が開ける／グラフと表の問題が画面に出る", mj.get("entry") and mj.get("only") and mj.get("inMap") and mj.get("graph") and mj.get("table"), str(mj))
        # v1.36.0 日本の諸地域7地方：どの地方もマップに出て、カード40枚と道場が開ける／表・雨温図・グラフの問題が画面に出る
        j7 = pg.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {};
          const U = ["g2-kyushu","g2-chushi","g2-kinki","g2-chubu","g2-kanto","g2-tohoku","g2-hokkaido"];
          Store.s.settings.subj = "soc"; out.ok = [];
          for (const u of U) { BR.go("unit", u); await wait(80);
            if (document.querySelector("#cards") && document.querySelector("#dojo") && Engine.cardsOf(u).length === 40 && Engine.cardDeck(u).every(c => c.unit === u) && Engine.openUnits().some(x => x.id === u)) out.ok.push(u); }
          out.all = out.ok.length === 7;
          BR.show("GW-30"); await wait(150); out.table = !!document.querySelector("table") && document.body.textContent.includes("さんしょう");
          BR.show("GW-31"); await wait(150); out.rain = !!document.querySelector("svg polyline") && document.body.textContent.includes("尾鷲");
          BR.show("GW-40"); await wait(150); out.graph = !!document.querySelector(".fig svg, svg rect, svg polyline") && document.body.textContent.includes("木材自給率");
          BR.show("GE-05"); await wait(150); out.rain3 = document.querySelectorAll("svg polyline").length >= 3;
          BR.show("GE-40"); await wait(150); out.table2 = !!document.querySelector("table") && document.body.textContent.includes("213%");
          BR.show("GCS-21"); await wait(150); out.table3 = !!document.querySelector("table") && document.body.textContent.includes("児島");
          BR.go("home"); await wait(100); return out; }""")
        rec("v1.36.0", "日本の諸地域7地方：どの地方も社会のマップに出て、カード（40枚）と道場が開ける／表・雨温図・グラフの問題が画面に出る", j7.get("all") and j7.get("table") and j7.get("rain") and j7.get("graph") and j7.get("rain3") and j7.get("table2") and j7.get("table3"), str(j7))
        # v1.26.0 世界のすがたの島：マップに出る・カード40枚・道場の入口・表／雨温図が出る
        gs = pg.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, U = "g1-world";
          Store.s.settings.subj = "soc"; BR.go("unit", U); await wait(100);
          out.entry = !!document.querySelector("#cards") && !!document.querySelector("#dojo");
          out.only = Engine.cardsOf(U).length === 40 && Engine.cardDeck(U).every(c => c.unit === U);
          out.inMap = Engine.openUnits().some(u => u.id === U);
          BR.go("map"); await wait(100); out.band = __inMap(U);
          BR.show("GS-10"); await wait(150); out.table = !!document.querySelector("table") && document.body.textContent.includes("1710万");
          BR.show("GS-23"); await wait(150); out.rain = document.querySelectorAll("svg polyline").length >= 4;
          BR.show("GS-24"); await wait(150); out.rain1 = !!document.querySelector("svg polyline") && document.body.textContent.includes("南半球");
          BR.show("GS-40"); await wait(150); out.table2 = !!document.querySelector("table") && document.body.textContent.includes("ネパール");
          BR.go("home"); await wait(100); return out; }""")
        rec("v1.26.0", "世界のすがた：社会のマップ（中1復習の帯）に出て、島からカード（40枚）と道場が開ける／表・雨温図の問題が画面に出る", gs.get("entry") and gs.get("only") and gs.get("inMap") and gs.get("band") and gs.get("table") and gs.get("rain") and gs.get("rain1") and gs.get("table2"), str(gs))
        # v1.27.0 アジア州の島：マップに出る・カード40枚・道場の入口・表／雨温図／グラフが出る
        ga = pg.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, U = "g1-asia";
          Store.s.settings.subj = "soc"; BR.go("unit", U); await wait(100);
          out.entry = !!document.querySelector("#cards") && !!document.querySelector("#dojo");
          out.only = Engine.cardsOf(U).length === 40 && Engine.cardDeck(U).every(c => c.unit === U);
          out.inMap = Engine.openUnits().some(u => u.id === U);
          BR.go("map"); await wait(100); out.band = __inMap(U);
          BR.show("GA-05"); await wait(150); out.table = !!document.querySelector("table") && document.body.textContent.includes("約10億トン");
          BR.show("GA-23"); await wait(150); out.rain = document.querySelectorAll("svg polyline").length >= 3;
          BR.show("GA-30"); await wait(150); out.graph = !!document.querySelector("svg rect") && document.body.textContent.includes("15〜64歳");
          BR.show("GA-40"); await wait(150); out.table2 = !!document.querySelector("table") && document.body.textContent.includes("1090万");
          BR.go("home"); await wait(100); return out; }""")
        rec("v1.27.0", "アジア州：社会のマップに出て、島からカード（40枚）と道場が開ける／表・雨温図・グラフの問題が画面に出る", ga.get("entry") and ga.get("only") and ga.get("inMap") and ga.get("band") and ga.get("table") and ga.get("rain") and ga.get("graph") and ga.get("table2"), str(ga))
        # v1.28.0 ヨーロッパ州の島：マップに出る・カード40枚・道場の入口・表／雨温図／グラフが出る
        gu = pg.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, U = "g1-europe";
          Store.s.settings.subj = "soc"; BR.go("unit", U); await wait(100);
          out.entry = !!document.querySelector("#cards") && !!document.querySelector("#dojo");
          out.only = Engine.cardsOf(U).length === 40 && Engine.cardDeck(U).every(c => c.unit === U);
          out.inMap = Engine.openUnits().some(u => u.id === U);
          BR.go("map"); await wait(100); out.band = __inMap(U);
          BR.show("GU-14"); await wait(150); out.table = !!document.querySelector("table") && document.body.textContent.includes("スラブ系");
          BR.show("GU-04"); await wait(150); out.rain = document.querySelectorAll("svg polyline").length >= 3;
          BR.show("GU-23"); await wait(150); out.graph = !!document.querySelector("svg polyline") && document.body.textContent.includes("ロシア産");
          BR.show("GU-15"); await wait(150); out.table2 = !!document.querySelector("table") && document.body.textContent.includes("約13万ドル");
          BR.go("home"); await wait(100); return out; }""")
        rec("v1.28.0", "ヨーロッパ州：社会のマップに出て、島からカード（40枚）と道場が開ける／表・雨温図・グラフの問題が画面に出る", gu.get("entry") and gu.get("only") and gu.get("inMap") and gu.get("band") and gu.get("table") and gu.get("rain") and gu.get("graph") and gu.get("table2"), str(gu))
        # v1.29.0 アフリカ州の島：マップに出る・カード40枚・道場の入口・表／雨温図／グラフが出る
        gf = pg.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, U = "g1-africa";
          Store.s.settings.subj = "soc"; BR.go("unit", U); await wait(100);
          out.entry = !!document.querySelector("#cards") && !!document.querySelector("#dojo");
          out.only = Engine.cardsOf(U).length === 40 && Engine.cardDeck(U).every(c => c.unit === U);
          out.inMap = Engine.openUnits().some(u => u.id === U);
          BR.go("map"); await wait(100); out.band = __inMap(U);
          BR.show("GF-13"); await wait(150); out.table = !!document.querySelector("table") && document.body.textContent.includes("CFAフラン");
          BR.show("GF-04"); await wait(150); out.rain = document.querySelectorAll("svg polyline").length >= 3;
          BR.show("GF-23"); await wait(150); out.graph = !!document.querySelector("svg polyline") && document.body.textContent.includes("アフリカの割合");
          BR.show("GF-17"); await wait(150); out.table2 = !!document.querySelector("table") && document.body.textContent.includes("ダイヤモンド");
          BR.go("home"); await wait(100); return out; }""")
        rec("v1.29.0", "アフリカ州：社会のマップに出て、島からカード（40枚）と道場が開ける／表・雨温図・グラフの問題が画面に出る", gf.get("entry") and gf.get("only") and gf.get("inMap") and gf.get("band") and gf.get("table") and gf.get("rain") and gf.get("graph") and gf.get("table2"), str(gf))
        # v1.30.0 北アメリカ州の島：マップに出る・カード40枚・道場の入口・表／雨温図／グラフが出る
        gn = pg.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, U = "g1-namerica";
          Store.s.settings.subj = "soc"; BR.go("unit", U); await wait(100);
          out.entry = !!document.querySelector("#cards") && !!document.querySelector("#dojo");
          out.only = Engine.cardsOf(U).length === 40 && Engine.cardDeck(U).every(c => c.unit === U);
          out.inMap = Engine.openUnits().some(u => u.id === U);
          BR.go("map"); await wait(100); out.band = __inMap(U);
          BR.show("GN-27"); await wait(150); out.table = !!document.querySelector("table") && document.body.textContent.includes("ヒューストン");
          BR.show("GN-04"); await wait(150); out.rain = document.querySelectorAll("svg polyline").length >= 3;
          BR.show("GN-34"); await wait(150); out.graph = !!document.querySelector("svg polyline") && document.body.textContent.includes("ヒスパニックの割合");
          BR.show("GN-36"); await wait(150); out.table2 = !!document.querySelector("table") && document.body.textContent.includes("2024年");
          BR.go("home"); await wait(100); return out; }""")
        rec("v1.30.0", "北アメリカ州：社会のマップに出て、島からカード（40枚）と道場が開ける／表・雨温図・グラフの問題が画面に出る", gn.get("entry") and gn.get("only") and gn.get("inMap") and gn.get("band") and gn.get("table") and gn.get("rain") and gn.get("graph") and gn.get("table2"), str(gn))
        # v1.31.0 南アメリカ州の島：マップに出る・カード40枚・道場の入口・表／雨温図／グラフが出る
        gm = pg.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, U = "g1-samerica";
          Store.s.settings.subj = "soc"; BR.go("unit", U); await wait(100);
          out.entry = !!document.querySelector("#cards") && !!document.querySelector("#dojo");
          out.only = Engine.cardsOf(U).length === 40 && Engine.cardDeck(U).every(c => c.unit === U);
          out.inMap = Engine.openUnits().some(u => u.id === U);
          BR.go("map"); await wait(100); out.band = __inMap(U);
          BR.show("GM-27"); await wait(150); out.table = !!document.querySelector("table") && document.body.textContent.includes("エクアドル");
          BR.show("GM-04"); await wait(150); out.rain = document.querySelectorAll("svg polyline").length >= 3;
          BR.show("GM-25"); await wait(150); out.graph = !!document.querySelector("svg rect") && document.body.textContent.includes("リチウムの生産量");
          BR.show("GM-36"); await wait(150); out.table2 = !!document.querySelector("table") && document.body.textContent.includes("約21万人");
          BR.go("home"); await wait(100); return out; }""")
        rec("v1.31.0", "南アメリカ州：社会のマップに出て、島からカード（40枚）と道場が開ける／表・雨温図・グラフの問題が画面に出る", gm.get("entry") and gm.get("only") and gm.get("inMap") and gm.get("band") and gm.get("table") and gm.get("rain") and gm.get("graph") and gm.get("table2"), str(gm))
        # v1.32.0 オセアニア州の島：マップに出る・カード40枚・道場の入口・表／雨温図／グラフが出る
        go = pg.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, U = "g1-oceania";
          Store.s.settings.subj = "soc"; BR.go("unit", U); await wait(100);
          out.entry = !!document.querySelector("#cards") && !!document.querySelector("#dojo");
          out.only = Engine.cardsOf(U).length === 40 && Engine.cardDeck(U).every(c => c.unit === U);
          out.inMap = Engine.openUnits().some(u => u.id === U);
          BR.go("map"); await wait(100); out.band = __inMap(U);
          BR.show("GO-14"); await wait(150); out.table = !!document.querySelector("table") && document.body.textContent.includes("液化天然ガス");
          BR.show("GO-04"); await wait(150); out.rain = document.querySelectorAll("svg polyline").length >= 3;
          BR.show("GO-35"); await wait(150); out.graph = !!document.querySelector("svg rect") && document.body.textContent.includes("輸出相手の割合"); BR.show("GO-24"); await wait(150); out.line = document.querySelectorAll("svg polyline").length >= 1 && document.body.textContent.includes("外国生まれ");
          BR.show("GO-17"); await wait(150); out.table2 = !!document.querySelector("table") && document.body.textContent.includes("1960年");
          BR.go("home"); await wait(100); return out; }""")
        rec("v1.32.0", "オセアニア州：社会のマップに出て、島からカード（40枚）と道場が開ける／表・雨温図・グラフの問題が画面に出る", go.get("entry") and go.get("only") and go.get("inMap") and go.get("band") and go.get("table") and go.get("rain") and go.get("graph") and go.get("line") and go.get("table2"), str(go))
        # v1.33.0 地理の入口「真夜中の地球儀」
        gl = pg.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {};
          Store.s.settings.subj = "soc"; Store.s.settings.socView = "geo"; Store.s.settings.geoJp = false; BR.go("map"); await wait(150);
          const W = ["asia","europe","africa","namerica","samerica","oceania"], J = ["hokkaido","tohoku","kanto","chubu","kinki","chushikoku","kyushu"];
          out.world = W.every(k => document.querySelector('.gl-w [data-gr="' + k + '"] .gl-land'));
          out.japan = J.every(k => document.querySelector('.gl-j [data-gr="' + k + '"] .gl-land'));
          out.noIsl = !document.querySelector(".isl");
          out.off = ["g1-world","g2-japan"].every(id => document.querySelector('[data-gu="' + id + '"]'));
          out.all = Engine.data.units.filter(u => u.subject === "soc" && /^g\\d/.test(u.id)).every(u => __inMap(u.id));
          document.querySelector(".gl-jp-hit").dispatchEvent(new MouseEvent("click", { bubbles: true })); await wait(1100);
          out.zoom = document.querySelector("#glStage").classList.contains("jp") && Store.s.settings.geoJp === true;
          document.querySelector('.gl-j [data-gr="kyushu"]').dispatchEvent(new MouseEvent("click", { bubbles: true })); await wait(500);
          out.sheet = document.querySelector("#modal").classList.contains("show") && document.querySelector("#modal").textContent.includes("九州地方");
          out.j7 = J.every((k, i) => (document.querySelector('.gl-j [data-gr="' + k + '"]') || {}).dataset?.uref === ["g2-hokkaido","g2-tohoku","g2-kanto","g2-chubu","g2-kinki","g2-chushi","g2-kyushu"][i]);
          document.querySelector("[data-cancel]").click(); await wait(100);
          BR.go("map"); await wait(150); out.keep = document.querySelector("#glStage").classList.contains("jp");
          document.querySelector("#glBack").click(); await wait(1100); out.back = !document.querySelector("#glStage").classList.contains("jp");
          Store.s.settings.socView = "his"; BR.go("map"); await wait(150);
          out.his = !!document.querySelector('[data-unit="h2-edo"]') && !document.querySelector('[data-unit^="g"]') && !document.querySelector(".globe");
          Store.s.settings.socView = "geo"; Store.s.settings.geoJp = false; BR.go("home"); await wait(100); return out; }""")
        rec("v1.33.0", "真夜中の地球儀：世界6州・日本7地方が押せる／地図の外の単元のボタン／地理の単元が全部地図から入れる／島は出ない", gl.get("world") and gl.get("japan") and gl.get("off") and gl.get("all") and gl.get("noIsl"), str(gl))
        rec("v1.33.0", "真夜中の地球儀：日本を押すとズーム・九州で「九州地方」が開く（7地方がそれぞれ自分の単元へ）・もどると日本のまま・世界へもどれる／歴史は島の道", gl.get("zoom") and gl.get("sheet") and gl.get("j7") and gl.get("keep") and gl.get("back") and gl.get("his"), str(gl))
        # v1.34.0 地形図：地球儀の「地図の外の単元」に出る・カードと道場・図と数を入れる問題が動く
        gt = pg.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, U = "g2-topo";
          Store.s.settings.subj = "soc"; Store.s.settings.socView = "geo"; Store.s.settings.geoJp = false; BR.go("map"); await wait(150);
          out.off = !!document.querySelector('[data-gu="' + U + '"]');
          BR.go("unit", U); await wait(100);
          out.entry = !!document.querySelector("#cards") && !!document.querySelector("#dojo");
          out.only = Engine.cardsOf(U).length === 40 && Engine.cardDeck(U).every(c => c.unit === U) && Engine.dojoKanji(U, 3).length === 3;
          BR.show("GT-14"); await wait(150); out.fig = document.querySelectorAll(".qtext ~ * svg polyline, svg polyline").length >= 7 && document.body.textContent.includes("A地点の標高");
          BR.show("GT-18"); await wait(150); out.prof = document.querySelectorAll("svg ellipse").length === 6 && document.body.textContent.includes("断面図");
          BR.show("GT-02"); await wait(150); out.field = !!document.querySelector(".field") && document.body.textContent.includes("m");
          const q = Engine.data.questions.find(x => x.id === "GT-08");
          out.grade = Engine.grade(q, ["0.5"]).ok && Engine.grade(q, ["1/2"]).ok && !Engine.grade(q, ["8"]).ok;
          const q2 = Engine.data.questions.find(x => x.id === "GT-20");
          out.grade2 = Engine.grade(q2, ["160"]).ok && !Engine.grade(q2, ["230"]).ok;
          BR.go("home"); await wait(100); return out; }""")
        rec("v1.34.0", "地形図：地球儀の「地図の外の単元」に出る・島からカード（40枚）と道場が開ける", gt.get("off") and gt.get("entry") and gt.get("only"), str(gt))
        rec("v1.34.0", "地形図：等高線の図・断面図が画面に出る／数を入れる問題の欄が出て、0.5 と 1/2 のどちらも正解になる", gt.get("fig") and gt.get("prof") and gt.get("field") and gt.get("grade") and gt.get("grade2"), str(gt))
        # v1.35.0 日本の地域構成：地図の外の単元に出る・カードと道場・地図の図と数を入れる問題が動く
        gr = pg.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, U = "g1-region";
          Store.s.settings.subj = "soc"; Store.s.settings.socView = "geo"; Store.s.settings.geoJp = false; BR.go("map"); await wait(150);
          out.off = !!document.querySelector('[data-gu="' + U + '"]');
          BR.go("unit", U); await wait(100);
          out.entry = !!document.querySelector("#cards") && !!document.querySelector("#dojo");
          out.only = Engine.cardsOf(U).length === 40 && Engine.cardDeck(U).every(c => c.unit === U) && Engine.dojoKanji(U, 3).length === 3;
          BR.show("GR-12"); await wait(150); out.map = document.querySelectorAll("svg path").length >= 1 && document.body.textContent.includes("東経135度");
          BR.show("GR-07"); await wait(150); out.field = !!document.querySelector(".field");
          const q = Engine.data.questions.find(x => x.id === "GR-10");
          out.grade = Engine.grade(q, ["8"]).ok && !Engine.grade(q, ["5"]).ok;
          BR.go("home"); await wait(100); return out; }""")
        rec("v1.35.0", "日本の地域構成：地図の外の単元に出る・島からカード（40枚）と道場が開ける", gr.get("off") and gr.get("entry") and gr.get("only"), str(gr))
        rec("v1.35.0", "日本の地域構成：地図の図が出る／数を入れる問題の欄が出て採点できる", gr.get("map") and gr.get("field") and gr.get("grade"), str(gr))
        # v1.37.0 国語：タブが開く・マップに漢字・語句の島・手書きの問題を画面で解く
        jp = pg.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, Q = Engine.data.questions;
          BR.go("home"); await wait(100);
          const tab = document.querySelector('[data-subj="jpn"]'); out.tab = !!tab; if (tab) tab.click(); await wait(150);
          out.subj = Store.s.settings.subj === "jpn";
          BR.go("map"); await wait(120); out.inMap = __inMap("j2-kanji");
          BR.go("unit", "j2-kanji"); await wait(120); out.entry = !!document.querySelector("#cards") && !!document.querySelector("#dojo");
          // v1.41.0 書き取りパッド：紙と同じように書く → 「できた」でまとめて判定 → お手本が後ろに重なる
          const KK = () => BR.ls.kk && BR.ls.kk.pad && BR.ls.kk.pad();
          const okB = () => document.querySelector("#kkOk");
          // 書く画面になったら、お手本どおりに全部書いて「できた」→（つぎの字があれば）「つぎの字へ」
          const writeAll = async (modes) => { for (let n = 0; n < 400 && !BR.ls.done; n++) { const p = KK();
              if (modes && p && modes[modes.length - 1] !== p.mode) modes.push(p.mode);
              if (p && p.mode === "write") { while (p.ink < p.strokes) p._auto(); await wait(20); okB().click(); await wait(60); }
              else if (p && p.mode === "rev" && !okB().disabled) { okB().click(); await wait(60); }
              else await wait(100); } await wait(900); };
          let q = Q.find(x => x.unit === "j2-kanji" && x.wr && x.wr.length === 2); BR.show(q.id); await wait(300);
          out.boxes = !!document.querySelector("#kk") && !!document.querySelector("#kkPad canvas") && document.querySelectorAll(".kk-slot").length === 2;
          out.noInk = document.querySelector(".lfoot").classList.contains("hide") && !BR.ls.kk.learn;
          out.inked = KK().mode === "write" && okB().disabled && document.querySelector("#kkHint") && !document.querySelector("#kkHint").disabled;
          await writeAll();
          const r1 = BR.sess.results.slice(-1)[0]; out.ok = !!r1 && r1.id === q.id && r1.ok === true && r1.hints === 0;
          out.rev = document.querySelectorAll(".kk-slot.good").length === 2;
          // 書いた線はそのまま（きれいな線に置きかえない）・お手本が後ろに重なっている
          out.raw = document.querySelectorAll("#kkPad .kp-done path").length === 0 && document.querySelector("#kkPad").dataset.mode === "rev";
          out.sheet = document.querySelector("#sheet").classList.contains("show");
          // 書いている間は判定しない／1画もどす・全部消す／つぎの1画（ヒント1）／合わない線が多いと不正解・0pt
          q = Q.find(x => x.unit === "j2-kanji" && x.wr && x.wr.length === 1); BR.show(q.id); await wait(300);
          let p = KK(); p._wrong(); p._wrong(); p._wrong(); await wait(40);
          out.noLive = p.res.miss === 0 && !BR.ls.done && p.ink === 3 && !okB().disabled;
          document.querySelector("#kkUndo").click(); out.undo = p.ink === 2;
          document.querySelector("#kkClr").click(); out.clr = p.ink === 0 && okB().disabled;
          document.querySelector("#kkHint").click(); await wait(40); out.hint = !!document.querySelector(".kp-hp") && BR.ls.hints === 1;
          p._wrong(); p._wrong(); p._wrong(); for (let k = 0; k < p.strokes; k++) p._auto(k);
          okB().click(); await wait(60);
          out.mark = p.mode === "rev" && p.res.extra === 3 && p.res.lack === 0 && document.querySelector("#kkMsg").textContent.includes("合わない線 3本");
          out.noAuto = !BR.ls.done && okB().textContent.includes("結果へ") && !document.querySelector("#kkShow").disabled; okB().click(); await wait(300);
          const r2 = BR.sess.results.slice(-1)[0]; out.ng = !!r2 && r2.ok === false && r2.pts === 0 && document.body.textContent.includes("正しい答え") && document.querySelector("#kkMsg").textContent.includes("書きまちがい 3画");
          // 足りない画もまちがいに数える（最後の2画を書かない）
          q = Q.find(x => x.unit === "jt-w1" && x.wr && x.wr.length === 1 && Kaki._strokes(x.wr).length >= 8) || Q.find(x => x.wr && x.wr.length === 1 && Kaki._strokes(x.wr).length >= 8); BR.show(q.id); await wait(300);
          p = KK(); for (let k = 0; k < p.strokes - 2; k++) p._auto(k); okB().click(); await wait(60);
          out.lack = p.res.lack === 2 && p.res.short === 2 && document.querySelectorAll("#kkPad .kp-model path.lack").length === 2;
          okB().click(); await wait(300);
          const r2b = BR.sess.results.slice(-1)[0]; out.short = !!r2b && r2b.id === q.id && r2b.ok === false && document.querySelector("#kkMsg").textContent.includes("足りない");
          // わからない → 不正解
          q = Q.find(x => x.unit === "jt-w2" && x.wr); BR.show(q.id); await wait(300);
          document.querySelector("#kkGive").click(); await wait(150);
          const r3 = BR.sess.results.slice(-1)[0]; out.give = !!r3 && r3.id === q.id && r3.ok === false && !!document.querySelector("#kkPad .kp-done path");
          // 書く前は書き順を見られない → 「できた」のあと、書いた字は残したまま小さい枠で書き順アニメ
          q = Q.find(x => x.unit === "jt-w2" && x.wr && x.lv === 1); BR.show(q.id); await wait(300);
          p = KK(); out.showOff = document.querySelector("#kkShow").disabled && document.querySelector("#kkDemo").classList.contains("hide");
          while (p.ink < p.strokes) p._auto(); okB().click(); await wait(60);
          document.querySelector("#kkShow").click(); await wait(80);
          out.showAfter = !document.querySelector("#kkDemo").classList.contains("hide") && BR.ls.kk.demo && BR.ls.kk.demo.mode === "demo" && KK().mode === "rev" && KK().ink === KK().strokes && BR.ls.hints === 0;
          okB().click(); await wait(300);
          const r4 = BR.sess.results.slice(-1)[0]; out.h2 = !!r4 && r4.id === q.id && r4.ok === true && r4.hints === 0;
          // はじめての問題でも、書き順アニメは出さずに、すぐ何も見ずに書く
          q = Q.find(x => x.unit === "jt-w1" && x.wr.length === 2 && !(Store.s.qs[x.id] && Store.s.qs[x.id].seen)); BR.showNew(q.id); await wait(250);
          out.learn = !document.querySelector("#kkSteps") && KK().mode === "write" && !document.querySelector("#kkPad .kp-done path");
          const modes = [];
          await writeAll(modes);
          const r5 = BR.sess.results.slice(-1)[0]; out.learnFlow = modes.join(">"); out.learnOk = !!r5 && r5.id === q.id && r5.ok === true && r5.hints === 0 && /^write>rev>write>rev/.test(out.learnFlow) && !/demo|trace/.test(out.learnFlow);
          // 選択問題の文（――線部）が出る
          q = Q.find(x => x.unit === "j2-kanji" && x.c); BR.show(q.id); await wait(200);
          out.jsen = !!document.querySelector(".qtext .jsen u") && document.querySelectorAll(".ch").length === 4;
          Store.s.settings.subj = "math"; BR.go("home"); await wait(100);
          return out; }""")
        rec("v1.37.0", "国語：タブが開いて、マップに漢字・語句の島・島からカードと道場が開ける", jp.get("tab") and jp.get("subj") and jp.get("inMap") and jp.get("entry"), str(jp))
        rec("v1.41.0", "国語 漢字の書き（自動採点）：字数ぶんの枠・パッドに書く・チェックボタンなし（「できた」で判定）", jp.get("boxes") and jp.get("noInk") and jp.get("inked"), str(jp))
        rec("v1.41.0", "書き取り：お手本どおりに書くと正解／書いた線はそのまま残り、お手本が後ろに重なる", jp.get("ok") and jp.get("rev") and jp.get("sheet") and jp.get("raw"), str(jp))
        rec("v1.41.0", "書き取り：書いている間は判定しない／1画もどす・全部消す／「つぎの1画」はヒント1", jp.get("noLive") and jp.get("undo") and jp.get("clr") and jp.get("hint"), str(jp))
        rec("v1.41.0", "書き取り：合わない線は赤・足りない画はお手本がオレンジ／まちがいが多い・画数が足りないと不正解・0pt・正しい答え", jp.get("mark") and jp.get("lack") and jp.get("short") and jp.get("ng") and jp.get("noAuto"), str(jp))
        rec("v1.42.0", "書き取り：「わからない」で不正解・お手本が出る／書き順は書く前は見られず、「できた」のあとだけ見られる（書いた字は残る）", jp.get("give") and jp.get("showOff") and jp.get("showAfter") and jp.get("h2"), str(jp))
        rec("v1.42.0", "書き取り：はじめての問題でも書き順アニメは出さず、すぐ何も見ずに書く（2文字なら1字ずつ）", jp.get("learn") and jp.get("learnOk"), str(jp))
        # v1.40.0 採点のしくみ：全部の字で「お手本の線は合格」「ほかの字の線・逆向きの線は不合格」
        kj = pg.evaluate("""() => { const chs = [...new Set(Engine.data.questions.filter(q => q.wr).flatMap(q => [...q.wr]))], bad = [], loose = [];
          let pairs = 0, rej = 0, revN = 0, revRej = 0;
          chs.forEach(ch => { const ST = Kaki._strokes(ch);
            ST.forEach((s, k) => { if (!Kaki.judge(s.pts, s).ok) bad.push(ch + (k + 1)); if (s.len > 30) { revN++; if (!Kaki.judge(s.pts.slice().reverse(), s).ok) revRej++; } }); });
          // ちがう字の線：「一」の横線は、縦の画（長さ30以上）には入らない
          chs.forEach(ch => Kaki._strokes(ch).forEach(s => { const dx = Math.abs(s.pts[s.pts.length - 1][0] - s.pts[0][0]), dy = Math.abs(s.pts[s.pts.length - 1][1] - s.pts[0][1]);
            if (dy > 30 && dx < 8) { pairs++; const y = (s.pts[0][1] + s.pts[s.pts.length - 1][1]) / 2, x0 = s.pts[0][0] - 20; const h = Array.from({ length: 12 }, (_, i) => [x0 + i * 40 / 11, y]); if (!Kaki.judge(h, s).ok) rej++; else loose.push(ch); } }));
          return { n: chs.length, bad, pairs, rej, revN, revRej, loose: loose.slice(0, 8) }; }""")
        rec("v1.40.0", f"採点：{kj.get('n')}字の全部の画で、お手本どおりの線は合格（不合格 {len(kj.get('bad', []))}画）", kj.get("n", 0) >= 180 and not kj.get("bad"), str(kj.get("bad", [])[:10]))
        rec("v1.40.0", f"採点：縦の画に横線を書くと不合格（{kj.get('rej')}/{kj.get('pairs')}）／長い画を逆向きに書くと不合格（{kj.get('revRej')}/{kj.get('revN')}）", kj.get("pairs", 0) > 50 and kj.get("rej") == kj.get("pairs") and kj.get("revRej", 0) >= kj.get("revN", 1) * 0.95, str(kj))
        rec("v1.37.0", "国語：選択問題に――線部の文と選択肢4つが出る", jp.get("jsen"), str(jp))
        # v1.38.0 国語 文法：マップに文法の島・区切りの問題を画面で解く
        jg = pg.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, Q = Engine.data.questions;
          Store.s.settings.subj = "jpn"; BR.go("map"); await wait(150); out.inMap = __inMap("j2-grammar");
          BR.go("unit", "j2-grammar"); await wait(120); out.entry = !!document.querySelector("#cards") && !!document.querySelector("#dojo");
          const chk = () => document.querySelector("#chk");
          // 正しく区切る → 正解（すき間のボタンと、文字の右半分のタップの両方で）
          let q = Q.find(x => x.id === "JG-01"); BR.show(q.id); await wait(250);
          const n = [...q.cut.join("")].length;
          out.gaps = document.querySelectorAll("#cut .cut-g").length === n - 1 - [...q.cut.join("")].slice(1).filter(ch => /[。、]/.test(ch)).length && !document.querySelector(`.cut-g[data-g="${n - 2}"]`) && document.querySelectorAll("#cut .cut-c").length === n;
          out.noCut = chk().disabled;
          const R = Engine.cutAns(q);
          document.querySelector(`.cut-g[data-g="${R[0]}"]`).click(); await wait(20);
          const c = document.querySelector(`.cut-c[data-i="${R[1]}"]`), b = c.getBoundingClientRect();
          c.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: b.right - 2, clientY: b.top + b.height / 2 })); await wait(20);
          out.half = document.querySelector(`.cut-g[data-g="${R[1]}"]`).classList.contains("on");
          // まちがえて入れて、もう一度タップで消える
          const x = R.includes(0) ? 1 : 0; document.querySelector(`.cut-g[data-g="${x}"]`).click(); await wait(20); document.querySelector(`.cut-g[data-g="${x}"]`).click(); await wait(20);
          out.toggle = !document.querySelector(`.cut-g[data-g="${x}"]`).classList.contains("on");
          R.slice(2).forEach(g => document.querySelector(`.cut-g[data-g="${g}"]`).click()); await wait(20);
          out.ready = !chk().disabled; chk().click(); await wait(150);
          const r1 = BR.sess.results.slice(-1)[0]; out.ok = !!r1 && r1.id === q.id && r1.ok === true && document.querySelectorAll(".cut-g.good").length === R.length;
          // 1か所たりない → まちがい・0pt・たりない所に点線・正しい区切りが出る
          q = Q.find(x => x.id === "JG-04"); BR.show(q.id); await wait(250);
          const R2 = Engine.cutAns(q); R2.slice(0, -1).forEach(g => document.querySelector(`.cut-g[data-g="${g}"]`).click()); await wait(20);
          chk().click(); await wait(150);
          const r2 = BR.sess.results.slice(-1)[0]; out.ng = !!r2 && r2.ok === false && r2.pts === 0 && document.querySelectorAll(".cut-g.miss").length === 1 && document.body.textContent.includes("読んで／いる");
          // 選択問題
          q = Q.find(x => x.unit === "j2-grammar" && x.c); BR.show(q.id); await wait(200); out.ch = document.querySelectorAll(".ch").length === 4;
          Store.s.settings.subj = "math"; BR.go("home"); await wait(100);
          return out; }""")
        rec("v1.38.0", "国語 文法：マップに文法の島・島からカードと道場が開ける", jg.get("inMap") and jg.get("entry"), str(jg))
        rec("v1.38.0", "国語 文法の区切り：文字とすき間が出る・入れるまでチェックできない・文字の右半分のタップでも入る・もう一度タップで消える", jg.get("gaps") and jg.get("noCut") and jg.get("half") and jg.get("toggle") and jg.get("ready"), str(jg))
        rec("v1.38.0", "国語 文法の区切り：正しく区切ると正解／たりないとまちがい・0pt・たりない所に点線・正しい区切りが出る", jg.get("ok") and jg.get("ng") and jg.get("ch"), str(jg))
        # v1.39.0 国語 古文・漢文：マップに島・読む順タップを画面で解く
        jb = pg.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, Q = Engine.data.questions;
          Store.s.settings.subj = "jpn"; BR.go("map"); await wait(150); out.inMap = __inMap("j2-kobun");
          BR.go("unit", "j2-kobun"); await wait(120); out.entry = !!document.querySelector("#cards") && !!document.querySelector("#dojo");
          const chk = () => document.querySelector("#chk"), t = k => document.querySelector(`.kd-t[data-k="${k}"]`);
          // 正しい順にタップ → 正解・番号が出る
          let q = Q.find(x => x.id === "JB-38"); BR.show(q.id); await wait(250);
          out.boxes = document.querySelectorAll("#kd .kd-t").length === q.kd.length && !!document.querySelector(".kd-m") && !!document.querySelector(".kd-o");
          out.noTap = chk().disabled;
          t(q.kdo[0]).click(); t(q.kdo[1]).click(); await wait(20);
          out.num = t(q.kdo[1]).querySelector(".kd-n").textContent === "2" && document.querySelector("#kdl").textContent.includes("→");
          // タップずみをもう一度 → そこから後がもどる
          t(q.kdo[1]).click(); await wait(20);
          out.undo = !t(q.kdo[1]).classList.contains("on") && t(q.kdo[0]).classList.contains("on");
          q.kdo.slice(1, -1).forEach(k => t(k).click()); await wait(20);
          out.notYet = chk().disabled; t(q.kdo[q.kdo.length - 1]).click(); await wait(20);
          out.ready = !chk().disabled; chk().click(); await wait(150);
          const r1 = BR.sess.results.slice(-1)[0]; out.ok = !!r1 && r1.id === q.id && r1.ok === true && document.querySelectorAll(".kd-t.good").length === q.kd.length && document.body.textContent.includes(q.yomi);
          // 上から順にタップ → まちがい・0pt・正しい番号と書き下し文
          q = Q.find(x => x.id === "JB-34"); BR.show(q.id); await wait(250);
          q.kd.forEach((_, k) => t(k).click()); await wait(20); chk().click(); await wait(150);
          const r2 = BR.sess.results.slice(-1)[0]; out.ng = !!r2 && r2.ok === false && r2.pts === 0 && document.querySelectorAll(".kd-t.bad").length > 0 && t(4).querySelector(".kd-n").textContent === "3" && document.body.textContent.includes("春眠暁を覚えず");
          q = Q.find(x => x.unit === "j2-kobun" && x.c); BR.show(q.id); await wait(200); out.ch = document.querySelectorAll(".ch").length === 4;
          Store.s.settings.subj = "math"; BR.go("home"); await wait(100);
          return out; }""")
        rec("v1.39.0", "国語 古文・漢文：マップに島・島からカードと道場が開ける", jb.get("inMap") and jb.get("entry"), str(jb))
        rec("v1.39.0", "国語 漢文の読む順：漢字・返り点・送り仮名が出る／全部タップするまでチェックできない／番号が出る／もう一度タップでやり直し", jb.get("boxes") and jb.get("noTap") and jb.get("num") and jb.get("undo") and jb.get("notYet") and jb.get("ready"), str(jb))
        rec("v1.39.0", "国語 漢文の読む順：正しい順で正解／上から順だとまちがい・0pt・正しい番号と書き下し文が出る", jb.get("ok") and jb.get("ng") and jb.get("ch"), str(jb))
        # v1.43.0 漢検の門
        kk = pg.evaluate("""async () => {
          const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, S = Store.s;
          S.settings.subj = "math"; Store.save(true);
          const p0 = Engine.power();
          BR.go("home"); await wait(100);
          const b = document.querySelector("#kkGo"); out.home = !!b; b.click(); await wait(150);
          out.screen = document.querySelectorAll(".kn-jo").length === 8 && document.querySelectorAll(".kn-c").length === 313 && document.querySelectorAll(".kn-gate").length === 4;
          document.querySelector('[data-gate="3"]').click(); await wait(50); out.lock = document.querySelectorAll(".kn-jo").length === 8;
          document.querySelector('.kn-c').click(); await wait(80); out.card = !!document.querySelector(".kn-big"); document.querySelector("[data-cancel]").click();
          document.querySelector('[data-kk="kk4-1"][data-th="読み"]').click(); await wait(250);
          const qs = []; for (let i = 0; i < 12 && BR.cur; i++) { const q = BR.cur.q; qs.push(q); BR.ls.sel = q.ans; BR.check(); await wait(30); document.querySelector("#next") && document.querySelector("#next").click(); await wait(120); if (document.querySelector("#tomap")) break; }
          out.only = qs.length > 0 && qs.every(q => q.unit === "kk4-1" && q.k === "読み");
          out.subj = S.settings.subj === "math";
          const tm = document.querySelector("#tomap"); out.res = !!tm && tm.textContent.includes("漢検の門");
          if (tm) { tm.click(); await wait(150); }
          out.back = !!document.querySelector(".kn-sum") && S.settings.subj === "math";
          out.mark = document.querySelectorAll(".kn-c.r1, .kn-c.r2").length > 0;
          out.power = Math.abs(Engine.power() - p0) < 1e-9;
          document.querySelector('[data-kk="kk4-2"][data-th="書き取り"]').click(); await wait(300);
          out.wr = !!BR.cur && BR.cur.q.unit === "kk4-2" && !!BR.cur.q.wr && !!document.querySelector(".kk-pad, .kpad");
          BR.go("home"); await wait(100);
          return out; }""")
        rec("v1.43.0", "漢検の門：ホームの入口から開く・門4つ（4級だけ開く）・8つの条・313字の一覧・字をタップで例が出る", kk.get("home") and kk.get("screen") and kk.get("lock") and kk.get("card"), str(kk))
        rec("v1.43.0", "漢検の門：条の「読み」はその条の読みだけ出る／結果から漢検の門へもどる／教科の選択は変わらない／一覧に印がつく", kk.get("only") and kk.get("res") and kk.get("back") and kk.get("subj") and kk.get("mark"), str(kk))
        rec("v1.43.0", "漢検の門：書き取りは手書きパッド／漢検はランクの実力ゲージに入らない", kk.get("wr") and kk.get("power"), str(kk))
        # v1.44.0 英検の門
        ek = pg.evaluate("""async () => {
          const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, S = Store.s;
          S.settings.subj = "math"; Store.save(true);
          BR.go("home"); await wait(100);
          const b = document.querySelector("#ekGo"); out.home = !!b; b.click(); await wait(150);
          out.screen = document.querySelectorAll(".ek-jo").length === 8 && document.querySelectorAll(".ek-jo.ek-later").length === 2 && document.querySelectorAll(".kn-gate").length === 4 && document.querySelectorAll(".ek-w").length >= 70 && document.querySelectorAll(".ek-jo.rec").length === 1;
          document.querySelector(".ek-w").click(); await wait(80); out.card = !!document.querySelector(".ek-big"); document.querySelector("[data-cancel]").click();
          document.querySelector('[data-ek="ek2-cloze"]').click(); await wait(250);
          out.ps = !!document.querySelector("#ekPs .ps-on") && document.querySelector(".qtag") && document.body.textContent.includes("英検 三条");
          const qs = []; for (let i = 0; i < 12 && BR.cur; i++) { const q = BR.cur.q; qs.push(q); BR.ls.sel = q.ans; BR.check(); await wait(30); document.querySelector("#next") && document.querySelector("#next").click(); await wait(120); if (document.querySelector("#tomap")) break; }
          out.only = qs.length > 0 && qs.every(q => q.unit === "ek2-cloze");
          const tm = document.querySelector("#tomap"); out.res = !!tm && tm.textContent.includes("英検の門");
          if (tm) { tm.click(); await wait(150); }
          out.back = document.querySelectorAll(".ek-jo").length === 8 && S.settings.subj === "math";
          document.querySelector('[data-ekw="mail"]').click(); await wait(150);
          out.list = document.querySelectorAll("[data-wid]").length === 6;
          document.querySelector('[data-wid="wm1"]').click(); await wait(150);
          const tx = document.querySelector("#ekTx"); out.off = document.querySelector("#ekDone").disabled;
          tx.value = "Thank you for your e-mail. That sounds fun! What kind of bread did you bake? How long does it take to make it? As for your question, I don't think so. Most people are busy, and buying bread at stores is easier for them."; tx.dispatchEvent(new Event("input"));
          out.count = /^4[0-9]語$/.test(document.querySelector("#ekN").textContent) && document.querySelector("#ekN").classList.contains("in") && !document.querySelector("#ekDone").disabled && (S.ekw.wm1 || {}).draft === tx.value;
          document.querySelector("#ekDone").click(); await wait(150);
          out.auto = document.querySelectorAll(".ek-auto > .ok").length === 3 && document.querySelectorAll(".ek-model .ek-role").length === 5 && document.querySelectorAll(".ek-ci input").length === 12;
          ["0-0", "0-1", "1-0"].forEach(k => { const c = document.querySelector(`[data-ck="${k}"]`); c.checked = true; c.dispatchEvent(new Event("change")); });
          out.total = document.querySelector("#ekT").textContent.trim() === "3 / 12";
          document.querySelector("#ekSave").click(); await wait(150);
          out.saved = S.ekw.wm1.best === 3 && S.ekw.wm1.n === 1 && !S.ekw.wm1.draft && !!document.querySelector('[data-wid="wm1"] .badge');
          document.querySelector('[data-wid="wm2"]').click(); await wait(150); document.querySelector("#ekPaper").click(); await wait(150);
          out.paper = !document.querySelector(".ek-mine") && document.querySelectorAll(".ek-ci input").length === 12;
          BR.go("ekw", "op"); await wait(150); document.querySelector('[data-wid="wo1"]').click(); await wait(150); out.op = !!document.querySelector(".ek-q"); document.querySelector("#ekPaper").click(); await wait(150); out.op = out.op && document.querySelectorAll(".ek-ci input").length === 16;
          BR.go("home"); await wait(100);
          return out; }""")
        rec("v1.44.0", "英検の門：ホームの入口から開く・門4つ・六つの条＋準備中2つ・でる語の一覧・つぎはここ・語をタップで例", ek.get("home") and ek.get("screen") and ek.get("card"), str(ek))
        rec("v1.44.0", "英検の門：長文は本文と空所の印が出る／その条だけ出る／結果から英検の門へもどる／教科の選択は変わらない", ek.get("ps") and ek.get("only") and ek.get("res") and ek.get("back"), str(ek))
        rec("v1.44.0", "英作文：お題の一覧→書く（語数を数える・書きかけを保存）→自動チェック・お手本・観点ごとの自己採点→記録（最高点）", ek.get("list") and ek.get("off") and ek.get("count") and ek.get("auto") and ek.get("total") and ek.get("saved"), str(ek))
        rec("v1.44.0", "英作文：紙に書いたときも採点できる／意見は4観点16点", ek.get("paper") and ek.get("op"), str(ek))
        # v1.45.0 勉強ゲーム（活用一閃・時代絵巻）
        gm = pg.evaluate("""async () => {
          const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, S = Store.s;
          const V = Games.VERBS, EV = Games.EV;
          out.vdata = V.length >= 80 && V.every(v => v.length >= 4 && [0, 1, 2].every(i => /^[a-z]+$/.test(v[i]))) && new Set(V.map(v => v[0])).size === V.length;
          out.edata = EV.length >= 100 && EV.every(e => Number.isInteger(e.y) && e.n && e.h && e.d && Array.isArray(e.w) && e.w.length && ["ko", "chu", "kin", "kn"].includes(e.e) && !String(e.h).match(/[0-9]{3,4}/))
            && new Set(EV.map(e => e.n)).size === EV.length && ["ko", "chu", "kin", "kn"].every(k => new Set(EV.filter(e => e.e === k).map(e => e.y)).size >= 12);
          BR.go("home"); await wait(100);
          const b = document.querySelector("#gmGo"); out.home = !!b && b.getBoundingClientRect().height < 110 && b.querySelector(".mi").getBoundingClientRect().height <= 48; b.click(); await wait(150);
          out.hub = document.querySelectorAll(".st[data-g]").length === 10 && document.querySelector(".mp").getAttribute("viewBox").split(" ").every(v => Number.isFinite(+v)) && document.querySelector("#cssApp").sheet.media.mediaText === "not all" && document.querySelector("#cssPlay").sheet.media.mediaText === "all" && document.body.dataset.route === "games";
          BR.go("verb"); await wait(120);
          out.world = document.body.dataset.route === "verb" && document.querySelector("#nav").classList.contains("off");
          document.querySelector("#vStart").click(); await wait(2100);
          const c = Games.V.cur, v = c.v;
          out.first = c.t[0] === v[1][0] && c.t[1] === v[2][0] && !!document.querySelector(".vb-ch.h");
          const wrong = "qzxjkvw".split("").find(ch => ch !== v[1][1]); Games.key(wrong);
          out.wrong = c.t[0] === v[1][0] && Games.V.cur === c;
          for (const ch of v[1].slice(1)) Games.key(ch);
          for (const ch of v[2].slice(1)) Games.key(ch);
          out.clear = Games.V.cleared === 1 && Games.V.score > 0; await wait(450);
          out.next = Games.V.cur !== c;
          const c2 = Games.V.cur; Games.hint(); out.hint = c2.t[0].length === 2 && c2.hint;
          Games.pass(); await wait(1200);
          Games.end(); await wait(300);
          out.res = !!document.querySelector(".gm-res") && S.games.verb.plays === 1 && S.games.verb.best === Games.V.score && Object.keys(S.games.verb.miss).length >= 1 && S.queue.some(e => e.t === "game" && e.g === "verb");
          document.querySelector("#vBack").click(); await wait(150);
          out.stop = Games.V.over && document.body.dataset.route === "games";
          BR.go("emaki"); await wait(150);
          out.eras = document.querySelectorAll(".em-era[data-era]").length === 5 && document.body.dataset.route === "emaki";
          document.querySelector('[data-era="chu"]').click(); await wait(700);
          let okR = true, years = true, era = true;
          for (let r = 0; r < 5; r++) {
            const E = Games.E, ys = E.cards.map(x => x.y);
            if (E.cards.length !== 4 || new Set(ys).size !== 4) years = false;
            if (!E.cards.every(x => x.e === "chu")) era = false;
            if (!E.cards.some(x => document.querySelector(`.em-card[data-n="${x.n}"] .em-f`).textContent.includes(String(x.y)))) {} else years = false;
            const idx = E.cards.map((x, i) => i).sort((a, b2) => E.cards[a].y - E.cards[b2].y);
            if (r === 0) { const w = idx.slice(); [w[0], w[3]] = [w[3], w[0]]; Games.order(w); } else Games.order(idx);
            Games.reveal(); await wait(2600);
            if (r === 0) { out.keep = document.querySelectorAll(".em-gap").length === 0 && !!document.querySelector("#eFix"); document.querySelector("#eFix").click(); await wait(800); }
            if (r === 0) out.flip = out.keep && document.querySelectorAll(".em-card.flip").length === 4 && document.querySelectorAll(".em-card.ng").length >= 2 && document.querySelectorAll(".em-gap").length === 3
              && Games.E.cards.every((x, i, a) => !i || a[i - 1].y < x.y) && document.querySelector(".em-b .em-yr b").textContent.match(/^[0-9]+$/);
            else if (document.querySelectorAll(".em-card.ok").length !== 4) okR = false;
            document.querySelector("#eNext").click(); await wait(500);
          }
          out.rounds = okR && years && era;
          out.eres = !!document.querySelector(".gm-res") && S.games.emaki.best.chu === Games.E.score && Games.E.score >= 16 && Games.E.score <= 18 && S.queue.some(e => e.t === "game" && e.g === "emaki");
          BR.go("home"); await wait(100);
          out.back = document.querySelector("#cssApp").sheet.media.mediaText === "all" && document.querySelector("#cssPlay").sheet.media.mediaText === "not all" && document.body.dataset.route === "home" && !document.querySelector("#nav").classList.contains("off");
          return out; }""")
        rec("v1.45.0", "勉強ゲームのデータ：不規則動詞80語以上（3つの形・意味）／年表カード100枚以上（年・ひとこと・だれの・説明。表に年を書かない・各時代12年以上）", gm.get("vdata") and gm.get("edata"), str(gm))
        rec("v1.45.0", "勉強ゲーム：ホームの入口（ほかの行と同じ高さ）から開く・ゲーム5つ／ゲームに入ると世界（背景）が変わり、下のメニューが消える／ホームで元にもどる", gm.get("home") and gm.get("hub") and gm.get("world") and gm.get("back"), str(gm))
        rec("v1.45.0", "活用一閃：頭の1文字が見えている／ちがう字は入らない／正しく打つとクリアして次へ／もう1文字のヒント／パス／時間切れで結果・自己ベスト・まちがえた語を記録", gm.get("first") and gm.get("wrong") and gm.get("clear") and gm.get("next") and gm.get("hint") and gm.get("res") and gm.get("stop"), str(gm))
        rec("v1.45.0", "時代絵巻：時代5つ／1巻に同じ時代の4枚（年がちがう・表に年なし）／裏返すと年・朱の印（自分の順のまま）→「正しい順にする」で動く・何年後／5巻で結果と自己ベスト", gm.get("eras") and gm.get("rounds") and gm.get("flip") and gm.get("eres"), str(gm))
        # v1.46.0 五重塔のぼり・書き取りタイムアタック・敬語のまちがい探し
        g3 = pg.evaluate("""async () => {
          const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, S = Store.s;
          await Play.load(); BR.go("games"); await wait(120);
          out.hub = ["pagoda", "kakita", "keigo"].every(g => document.querySelector(`.st[data-g="${g}"]`));
          const pool = Games.pgPool("all");
          out.pool = pool.length >= 500 && pool.every(q => q.c.length === 4 && q.lv <= 2 && !q.au && !q.fig && !q.ps) && new Set(pool.map(q => Play.Engine().data.units.find(u => u.id === q.unit).subject)).size >= 5;
          BR.go("pagoda"); await wait(150);
          out.pmodes = document.querySelectorAll("[data-pg]").length >= 5 && document.body.dataset.route === "pagoda";
          document.querySelector('[data-pg="all"]').click(); await wait(2100);
          Games.pgAnswer(Games.P.cur.ans); await wait(450); const f1 = Games.P.f;
          Games.pgAnswer((Games.P.cur.ans + 1) % 4); await wait(1250); const f2 = Games.P.f;
          out.pmove = f1 === 1 && f2 === 0 && Games.P.miss === 1 && !!document.querySelector(".pg-q .pg-c");
          const seen = new Set(); let dup = false;
          for (let i = 0; i < 10; i++) { if (seen.has(Games.P.cur.id)) dup = true; seen.add(Games.P.cur.id); Games.pgAnswer(Games.P.cur.ans); await wait(450); }
          await wait(300);
          out.pgoal = !dup && Games.P.over && Games.P.f === 10 && !!document.querySelector(".gm-res") && S.games.pagoda.best.all > 0 && S.queue.some(e => e.t === "game" && e.g === "pagoda");
          BR.go("kakita"); await wait(150);
          out.kmodes = document.querySelectorAll("[data-gr]").length === 4 && [1, 2, 3].every(g => Games.ktPool(g).length >= 200);
          document.querySelector('[data-gr="0"]').click(); await wait(150); document.querySelector("[data-kt]").click(); await wait(2100);
          const K = Games.K; out.klist = K.list.length === 10 && new Set(K.list.map(q => q.id)).size === 10;
          let okN = 0;
          for (let i = 0; i < 10; i++) {
            const q = Games.K.cur, chs = [...q.wr];
            for (let k = 0; k < chs.length; k++) {
              const pd = Games.K.pad;
              if (i === 0 && k === 0) pd._wrong(); else for (let s = 0; s < pd.strokes; s++) pd._auto();
              Games.ktOk(); if (i === 0 && k === 0) { await wait(100); out.kng = !!document.querySelector(".jd.ng .jd-2"); document.querySelector(".jd-n").click(); await wait(100); } else await wait(860);
            }
          }
          await wait(300);
          out.kres = Games.K.over && Games.K.res.filter(Boolean).length === 9 && Games.K.pen === 5000 && !!document.querySelector(".gm-res") && S.games.kakita.best >= 5000 && S.queue.some(e => e.t === "game" && e.g === "kakita");
          out.kdata = Games.KG.length >= 30 && Games.KG.every(it => it.s[it.x] && it.c.length === 3 && new Set(it.c).size === 3 && it.e && it.w && it.m && !it.c.includes(it.s[it.x]));
          BR.go("keigo"); await wait(150); document.querySelector("#qStart").click(); await wait(200);
          const Q = Games.Q; out.qlist = Q.list.length === 10;
          const wrongTk = Q.cur.s.findIndex((t, i) => i !== Q.cur.x); Games.kgFind(wrongTk); out.qmiss = Q.life === 4 && Q.phase === "find";
          Games.kgFind(Q.cur.x); out.qfind = Q.phase === "fix" && document.querySelectorAll(".kg-c").length === 3;
          Games.kgFix(0); out.qex = Q.phase === "done" && !!document.querySelector(".kg-ex-h") && Q.score === 0;
          for (let i = 1; i < 10; i++) { Games.kgNext(); Games.kgFind(Games.Q.cur.x); Games.kgFix(0); }
          Games.kgNext(); await wait(100);
          out.qres = !!document.querySelector(".gm-res") && S.games.keigo.best === 9 && S.queue.some(e => e.t === "game" && e.g === "keigo");
          BR.go("home"); await wait(100);
          return out; }""")
        rec("v1.46.0", "勉強ゲーム：五重塔・書き取りタイムアタック・敬語の入口がある（準備中なし）", g3.get("hub"), str(g3))
        rec("v1.46.0", "五重塔のぼり：全教科の4択（基本・標準・音声や図なし）500問以上／正解で1階上がり、まちがいで1階下がる／10階でゴール・タイム記録・同じ問題なし", g3.get("pool") and g3.get("pmodes") and g3.get("pmove") and g3.get("pgoal"), str(g3))
        rec("v1.46.0", "書き取りタイムアタック：中1・中2・中3・全部から10問（重複なし・どの学年も200問以上）／手書きで判定・まちがいは+5秒でお手本を並べる／結果と自己ベスト", g3.get("kmodes") and g3.get("kng") and g3.get("klist") and g3.get("kres"), str(g3))
        rec("v1.46.0", "敬語のまちがい探し：30問以上（まちがいの語・直し方3つ・解説・場面）／見つけまちがいで品位が減る／見つけて直すと解説／10問で結果", g3.get("kdata") and g3.get("qlist") and g3.get("qmiss") and g3.get("qfind") and g3.get("qex") and g3.get("qres"), str(g3))
        # v1.47.0 熟語ブリッジ・ぴったり24・元素パズル・地図ピン打ち
        g4 = pg.evaluate("""async () => {
          const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, S = Store.s, G = Games2;
          BR.go("games"); await wait(120);
          out.hub = ["bridge", "p24", "genso", "chizu"].every(g => document.querySelector(`.st[data-g="${g}"]`));
          await Play.Kaki.load();
          out.bdata = G.BZ.length >= 150 && G.BZ.every(z => z.w.length === 4 && z.w.every(w => w[0].length === 2 && w[1]) && z.w[0][0][1] === z.c && z.w[1][0][1] === z.c && z.w[2][0][0] === z.c && z.w[3][0][0] === z.c && z.r) && G.bzPool().length === G.BZ.length;
          BR.go("bridge"); await wait(150); document.querySelector('[data-gr="0"]').click(); await wait(150); document.querySelector("#bStart").click(); await wait(300);
          const B = G.B; out.blist = B.list.length === 5 && new Set(B.list.map(z => z.c)).size === 5 && !document.querySelector("#bTime") && !document.querySelector(".vb-count");
          out.bclean = true;
          for (let i = 0; i < 5; i++) { const pd = G.B.pad; if (i === 0) pd._wrong(); else for (let s = 0; s < pd.strokes; s++) pd._auto(); G.bzOk(); if (i === 0) { await wait(100); document.querySelector(".jd-n").click(); await wait(100); if (document.querySelector("#bFlash").textContent) out.bclean = false; } else await wait(1600); }
          await wait(200);
          out.bres = G.B.over && G.B.res.filter(Boolean).length === 4 && !!document.querySelector(".gm-res") && S.games.bridge.top === 4 && /4/.test(document.querySelector(".gm-res-score").textContent) && S.queue.some(e => e.t === "game" && e.g === "bridge");
          // 24：答えの手順が本当に24になる
          let solOk = true;
          for (let t = 0; t < 40; t++) { const n = Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 9)), s = G.solve(n, true); if (s && !(s.length === 3 && s[2][3][0] === 24 && s[2][3][1] === 1)) solOk = false; }
          out.p4sol = solOk && G.solve([3, 3, 8, 8], true) && !G.solve([3, 3, 8, 8], false) && !G.solve([1, 1, 1, 1], true);
          BR.go("p24"); await wait(150); document.querySelector('[data-p4="easy"]').click(); await wait(300); out.p4notime = !document.querySelector("#fTime");
          const F = G.F; out.p4easy = !!G.solve(F.q.nums, false);
          // 解き方どおりに押す
          for (let r = 0; r < 5; r++) {
            const sol = G.solve(G.F.q.nums, false);
            for (const [a, op, b2] of sol) {
              const st = G.F.st[G.F.st.length - 1], key = f => f[0] + "/" + f[1];
              const ia = st.findIndex(c => c && key(c.v) === key(a)), ib = st.findIndex((c, k) => c && k !== ia && key(c.v) === key(b2));
              G.p4Pick(ia); G.p4Op(op); G.p4Pick(ib);
            }
            await wait(1000);
          }
          await wait(200);
          out.p4res = G.F.over && !!document.querySelector(".gm-res") && S.games.p24.top.easy === 5 && S.queue.some(e => e.t === "game" && e.g === "p24");
          out.gdata = G.GS.length >= 25 && G.GS.every(q => q.f.every(([a, n]) => G.AT[a] && n >= 1) && /。$/.test(q.e)) && G.GR.length >= 15 && G.GR.every(q => q.k.length === q.L.length + q.R.length && G.grCount(q, q.k).every(([, l, r]) => l === r) && /。$/.test(q.e));
          BR.go("genso"); await wait(150); document.querySelector('[data-gs="f"]').click(); await wait(300); out.gnotime = !document.querySelector("#mTime");
          out.glist = G.M.list.length === 10 && new Set(G.M.list.map(q => q.n)).size === 10;
          G.gsAdd(G.M.cur.f[0][0]); if (G.M.cur.f.length === 1 && G.M.cur.f[0][1] === 1) G.gsAdd(G.M.cur.f[0][0]); G.gsOk(); await wait(500); const gi0 = G.M.i; await wait(1500); out.gwait = G.M.i === gi0 && /次へ/.test(document.querySelector("#mOk").textContent); G.gsOk(); await wait(100);
          for (let i = 1; i < 10; i++) { G.M.cur.f.forEach(([a, n]) => { for (let k = 0; k < n; k++) G.gsAdd(a); }); G.gsOk(); await wait(450); G.gsOk(); await wait(100); }
          await wait(200);
          out.gres = G.M.over && G.M.res.filter(Boolean).length === 9 && S.games.genso.top.f === 9 && !!document.querySelector(".gm-res") && S.queue.some(e => e.t === "game" && e.g === "genso");
          BR.go("genso"); await wait(150); document.querySelector('[data-gs="r"]').click(); await wait(300);
          G.gsSetK(G.M.cur.k.map(k => k * 2)); G.gsOk(); await wait(450); G.gsOk(); await wait(100); const rr0 = G.M.res[0] === false;
          for (let i = 1; i < 8; i++) { G.gsSetK(G.M.cur.k); G.gsOk(); await wait(450); G.gsOk(); await wait(100); }
          await wait(200);
          out.rres = rr0 && G.M.over && G.M.res.filter(Boolean).length === 7 && S.games.genso.top.r === 7;
          const M = await G.loadMap();
          out.mdata = M.jp.p.length === 47 && M.jp.p.every(p => p.c && p.r && p.R.length) && M.w.q.filter(q => !q.x).length >= 190 && M.w.q.filter(q => !q.x).every(q => q.f && (q.R.length || q.s)) && M.w.q.filter(q => !q.x && /^首都.+?。/.test(q.f) && q.r).length >= 185 && /Natural Earth/.test(M.src);
          BR.go("chizu"); await wait(150); document.querySelector('[data-cz="jp"]').click(); await wait(600);
          const Z = G.Z; out.zlist = Z.list.length === 10 && new Set(Z.list.map(z => z.q.n)).size === 10;
          // 正解の中を打つと100点、遠いと0点
          const lab = Z.cur.R[0][0], far = [Z.vb0[0] + 1, Z.vb0[1] + 1];
          const inPt = M.jp.p.find(p => p.n === Z.cur.n).l;
          G.czJudge(inPt); out.zhit = Z.pt === 100 && !!document.querySelector(".cz-res.hit");
          G.czNext(); await wait(100);
          G.czZoom(2); await wait(300); out.zoom = G.Z.vb[2] < G.Z.vb0[2] * .6 && document.querySelector("#zGo").disabled;
          G.czPlace([Z.vb0[0] + Z.vb0[2] - 1, Z.vb0[1] + 1]); document.querySelector("#zGo").click(); out.zfar = Z.lock && Z.pt < 200;
          for (let i = 2; i < 10; i++) { G.czNext(); await wait(50); G.czJudge(M.jp.p.find(p => p.n === G.Z.cur.n).l); }
          G.czNext(); await wait(200);
          out.zres = !!document.querySelector(".gm-res") && S.games.chizu.best.jp >= 900 && S.queue.some(e => e.t === "game" && e.g === "chizu");
          BR.go("chizu"); await wait(150); document.querySelector('[data-cz="w"]').click(); await wait(600);
          const q = G.Z.cur; G.czJudge(q.l); out.whit = G.Z.pt === 100;
          // 説明から当てる：問題文が画面全体をおおわない（v1.58.1 .ask の名前がぶつかって真っ暗になった）
          BR.go("chizu"); await wait(150); document.querySelector('[data-cz="cl"]').click(); await wait(600);
          { const m = document.querySelector("#zMap").getBoundingClientRect(), e = document.elementFromPoint(m.x + m.width / 2, m.y + m.height / 2); out.cap = out.cap && !!e && !!e.closest("#zMap") && document.querySelector("#zQ b").getBoundingClientRect().height < 200; }
          // 形のデータがない国を外しても止まらない（v1.58.0）
          BR.go("chizu"); await wait(150); document.querySelector('[data-cz="wa"]').click(); await wait(600);
          G.Z.cur = M.w.q.find(k => k.n === "バチカン市国"); G.czJudge([G.Z.cur.l[0] + 40, G.Z.cur.l[1] + 20]); out.whit = out.whit && !!document.querySelector(".cz-res") && G.Z.pt < 100;
          const wsc = G.czScore(0) === 100 && G.czScore(8000) === 0 && G.czScore(1000) > 40;
          BR.go("chizu"); await wait(150); document.querySelector('[data-cz="jpc"]').click(); await wait(600);
          out.cap = G.Z.cap && document.querySelector("#zQ b").textContent === G.Z.cur.c && document.querySelectorAll("[data-cz]").length === 0;
          G.czJudge(G.Z.cur.l); out.cap = out.cap && G.Z.pt === 100;
          out.wscore = wsc;
          BR.go("home"); await wait(100);
          return out; }""")
        rec("v1.47.0", "勉強ゲーム：熟語ブリッジ・ぴったり24・元素パズル・地図ピン打ちの入口がある", g4.get("hub"), str(g4))
        rec("v1.47.0", "熟語ブリッジ：150問以上（上・左は「〇＋答え」、右・下は「答え＋〇」の2字熟語・読みつき・全部書き順データあり）／5問重複なし／手書き判定／結果", g4.get("bdata") and g4.get("blist") and g4.get("bres"), str(g4))
        rec("v1.47.0", "ぴったり24：答え探しが正しい（3388は分数でだけ解ける・1111は解けない）／ふつうは分数なしで解ける問題／解き方どおりに押すと5問でゴール", g4.get("p4sol") and g4.get("p4easy") and g4.get("p4res"), str(g4))
        rec("v1.47.0", "元素パズル：化学式25問以上・化学反応式15問以上（係数で両側がつり合う・説明は文章）／化学式10問・反応式8問（係数が2倍のままは不正解）／結果", g4.get("gdata") and g4.get("glist") and g4.get("gres") and g4.get("rres"), str(g4))
        rec("v1.48.2", "じっくり系は点数制：熟語ブリッジ5問1セット（タイム・カウントダウンなし、まちがえた字が次の問題に残らない、最高=正解数）／ぴったり24・元素パズルもタイムなしで最高=正解数／元素パズルは説明を読んでから「次へ」", g4.get("bclean") and g4.get("p4notime") and g4.get("gnotime") and g4.get("gwait"), str(g4))
        g5s = pg.evaluate("""async () => {
          const wait = ms => new Promise(r => setTimeout(r, ms)), G = Games3, out = {};
          let bad = 0; for (let c = 0; c <= 7; c++) for (let s = 1; s <= G.STAGES; s++) for (let k = 0; k < 15; k++) { const S = G.makeStage(c, s); let x = S.start; for (const g of S.gates) { const a = g.L.f(x), b = g.R.f(x); if (!Number.isInteger(a) || !Number.isInteger(b) || a === b) bad++; x = Math.max(a, b); } if (x !== S.best || S.enemy >= S.best) bad++; }
          out.gen = bad === 0;
          BR.go("games"); await wait(150); out.hub = !!document.querySelector('.st[data-g="sushiki"]');
          BR.go("sushiki"); await wait(150); out.lock = document.querySelectorAll(".sk-sb:not([disabled])").length === 48;
          document.querySelector('.sk-sb[data-c="1"][data-s="1"]').click(); await wait(200);
          const t0 = Date.now(); while (Date.now() - t0 < 30000) { const M = G.M; if (!M || M.over) break; const g = M.S.gates[M.gi]; if (g) G.pick(g.L.f(M.x) >= g.R.f(M.x) ? -1 : 1); await wait(80); }
          await wait(900);
          out.win = Store.s.games.sushiki.stars["1-1"] === 3 && !!document.querySelector(".gm-res") && Store.s.queue.some(e => e.t === "game" && e.g === "sushiki");
          BR.go("sushiki"); await wait(150); out.keep = document.querySelectorAll(".sk-sb:not([disabled])").length === 48;
          return out; }""")
        rec("v1.49.0", "数式ファイターズ：門は5巻×6陣で毎回作る（450通り：答えは整数・左右で結果がちがう・得な方を選べば必ず勝てる）／ゲーム一覧に出る／得な門を全部選ぶと星3・記録・全部の陣を最初から選べる（v1.57.0）", all(g5s.get(k) for k in ("gen", "hub", "lock", "win", "keep")), str(g5s))
        rec("v1.47.0", "地図ピン打ち：47都道府県（県庁所在地・地方）と190か国以上（州・首都・一言）／中を打つと100点・遠いと0点／県庁所在地から当てるモード／拡大してからピンを置き「決定」で確定／10問で結果と最高点", g4.get("mdata") and g4.get("zlist") and g4.get("zhit") and g4.get("zfar") and g4.get("zoom") and g4.get("zres") and g4.get("whit") and g4.get("wscore") and g4.get("cap"), str(g4))
        # v1.48.1 活用練習：最初の1問が消えない・とばすボタン・残り秒数
        g5 = pg.evaluate("""async () => {
          const wait = ms => new Promise(r => setTimeout(r, ms)), out = {};
          BR.go("verb"); await wait(150); document.querySelector("#vStart").click(); await wait(300);
          const first = Games.V.cur.v[0]; await wait(2000);
          out.first = Games.V.cur.v[0] === first && Games.V.idx === 1;
          out.ui = !!document.querySelector("#vSkip") && !!document.querySelector(".vb-secw .vb-sec");
          document.querySelector("#vSkip").click(); out.skip = Games.V.cur.passed === true && Games.V.missed.has(first);
          await wait(1300); out.next = Games.V.cur.v[0] !== first;
          Games.end(); await wait(100); BR.go("home"); await wait(100);
          return out; }""")
        rec("v1.48.1", "活用練習：カウントダウン中に見えた最初の問題がそのまま出る／「とばす」ボタンで答えを見て次へ／残り秒数が大きく出る", g5.get("first") and g5.get("ui") and g5.get("skip") and g5.get("next"), str(g5))
        rec("画面", "画面でエラーが出ていない", not errs, " / ".join(errs[:3]))
        ctx.close()
        b.close()

    # ---------- 結果 ----------
    w = max(len(r[1]) for r in results)
    order = list(dict.fromkeys(r[0] for r in results))
    results.sort(key=lambda r: order.index(r[0]))  # 分類ごとにまとめて表示
    cat = None
    for c, n, ok, d in results:
        if c != cat: print(f"\n■ {c}"); cat = c
        print(f"  {'✅' if ok else '❌'} {n}" + (f"\n       → {d}" if (d and not ok) else ""))
    bad = [r for r in results if not r[2]]
    print("\n" + ("ALL PASS（" + str(len(results)) + "項目）" if not bad else f"FAIL：{len(bad)}項目が不合格（アップロードしない）"))
    httpd.shutdown()
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
