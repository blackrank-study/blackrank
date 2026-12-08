#!/usr/bin/env python3
"""v1.45.0 勉強ゲームのフォント（js/games.js・games2.js に出てくる字だけ）を作り直す。
v1.54.0 ホームなどの見出しも明朝にしたので js/app.js と単元名の字も入れる。ランク名の Cinzel（r-cinzel.woff2）もここで作る。
games.js に新しい字を足したら実行： python3 tools/game_fonts.py
必要：pip install fonttools brotli ／ ネット（Google Fonts）"""
import os, subprocess, urllib.parse, urllib.request, re, tempfile
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"
def get(fam, text):
    css = urllib.request.urlopen(urllib.request.Request("https://fonts.googleapis.com/css2?family=" + fam + "&text=" + urllib.parse.quote(text), headers={"User-Agent": UA})).read().decode()
    url = re.search(r"url\((https://[^)]+)\)", css).group(1)
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA})).read()
src = "".join(open(os.path.join(ROOT, f), encoding="utf-8").read() for f in ("js/games.js", "js/games2.js", "js/games3.js", "data/mapgame.json"))
import json
src += "".join(u["name"] for u in json.load(open(os.path.join(ROOT, "data/questions.json"), encoding="utf-8"))["units"])
src += open(os.path.join(ROOT, "js/app.js"), encoding="utf-8").read()
asc = "".join(chr(c) for c in range(32, 127))
kana = "".join(chr(c) for c in range(0x3041, 0x3097)) + "".join(chr(c) for c in range(0x30A1, 0x30FB)) + "ー・、。「」『』（）〜／"
mincho = "".join(sorted(set(ch for ch in src if ord(ch) > 127) | set(kana))) + asc
tmp = tempfile.mkdtemp(); parts = []
for i in range(0, len(mincho), 250):   # 長いと text= が効かないので分けて取り、1つにまとめる
    f = os.path.join(tmp, f"m{i}.ttf"); t = TTFont(__import__("io").BytesIO(get("Shippori+Mincho+B1:wght@800", mincho[i:i + 250]))); t.flavor = None; t.save(f); parts.append(f)
m = Merger().merge(parts); m.flavor = "woff2"; m.save(os.path.join(ROOT, "fonts/g-mincho.woff2"))
open(os.path.join(ROOT, "fonts/g-brush.woff2"), "wb").write(get("Yuji+Syuku", "活用一閃連勉強ゲーム時代絵巻0123456789"))
open(os.path.join(ROOT, "fonts/r-cinzel.woff2"), "wb").write(get("Cinzel:wght@700", "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ・-"))
open(os.path.join(ROOT, "fonts/g-serif.woff2"), "wb").write(get("Cormorant+Garamond:wght@700", asc + "·"))
c = TTFont(os.path.join(ROOT, "fonts/g-mincho.woff2")).getBestCmap()
miss = [x for x in mincho if ord(x) not in c and x != " "]
print("できた", "足りない字：" + "".join(miss) if miss else "全部あり")
