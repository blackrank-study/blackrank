"""勉強ゲーム10本を、公開版（平城まなび帖）の元ファイルからブラックランク用に組み立てる。

  python3 tools/build_play.py <平城まなび帖のアプリのフォルダ>

作るもの: js/play.js / css/play.css / data/play-*.json / fonts/p-mincho.woff2 / img/games/*.webp
公開版を直したら、これをもう一度動かすだけで同じ直しが入る（js/play.js を手で直さない）。
ブラックランクだけのちがいは tools/play/ と、下の書きかえの表にまとめてある。
"""
import os, re, shutil, sys

SRC = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda *p: open(os.path.join(*p), encoding="utf-8").read()


def wr(rel, s):
    with open(os.path.join(ROOT, rel), "w", encoding="utf-8") as f:
        f.write(s)


def sub(s, a, b, n=1):
    """元の文が見つからない（公開版が変わった）ときは止まる"""
    if s.count(a) != n: sys.exit(f"書きかえる場所が見つからない（{s.count(a)}か所）: {a[:80]}")
    return s.replace(a, b)


def cut(s, a, b):
    """a から b の前までを消す"""
    i = s.find(a); j = s.find(b, i)
    if i < 0 or j < 0: sys.exit("消す場所が見つからない: " + a[:80])
    return s[:i] + s[j:]


js = {n: rd(SRC, "js", n + ".js") for n in ["mondai", "data", "kaki", "app", "dan", "cho", "games", "oboe", "games2", "games3", "home", "start"]}

# 読みこみ：このアプリの置き場所から（版はサービスワーカーが見る）
js["data"] = sub(js["data"], '  const V = document.documentElement.dataset.v || "";\n', "")
js["data"] = sub(js["data"], "fetch(`data/${name}.json?v=${V}`)", "fetch(`data/play-${name}.json`)")
js["data"] = sub(js["data"], "const Data = window.Data = {", "window.Data = {")

# 画面の切りかえはブラックランクのものを使う
a = js["app"]
a = cut(a, "  // opt.keep：同じ画面を描きなおすだけ", "  function toast(msg, ms)")
a = sub(a, 'let route = "", toastT = 0;', "let toastT = 0;")
a = sub(a, "  function toast(msg, ms)", "  // opt.keep：同じ画面を描きなおすだけ（位置を動かさない）\n  function go(r, arg, opt) { const y = scrollY; Host.go(r, arg, opt); if (opt && opt.keep) window.scrollTo(0, y); }\n  const leave = () => { askClose(); holdOff(); };\n  function toast(msg, ms)")
i = a.index(", start() { const s = Store.s.set;"); a = a[:i] + ", leave };\n})();\n"
js["app"] = a

# 地図：形のデータがない国（バチカン市国）は、まん中の点からの近さで採点する（外したときに止まっていた）
g2 = js["games2"]
if "q.R.length ?" not in g2:
    g2 = sub(g2, "let best = { km: 1e9, at: null };", 'let best = q.R.length ? { km: 1e9, at: null } : { km: Z.mode !== "w" ? Math.hypot(q.l[0] - pt[0], q.l[1] - pt[1]) : hav(wLL(pt), wLL(q.l)), at: q.l };')
    g2 = sub(g2, "const bb = el.getBBox(),", "const bb = q.R.length ? el.getBBox() : { x: q.l[0], y: q.l[1], width: 0, height: 0 },")
js["games2"] = g2

# 都の地図：表紙と公開版の案内はのせず、左上にホームへもどるボタン
h = js["home"]
h = cut(h, "  BR.SCREENS.cover = {", "  // 地図の段。")
h = h[:h.index("  BR.SCREENS.about = {")] + "})();\n"
h = sub(h, '<header class="mp-h"><h1>都の地図</h1>', '<header class="mp-h"><button class="gm-x" id="mHome" aria-label="ホームへもどる"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width="22" height="22"><path d="M15 5l-7 7 7 7"/></svg><span>ホーム</span></button><h1>都の地図</h1>')
h = sub(h, '$("#mAbout", r).onclick = () => BR.go("about");', '$("#mAbout", r).onclick = () => BR.go("gabout"); $("#mHome", r).onclick = () => BR.go("home", null, { back: true });')
js["home"] = h

js["start"] = sub(js["start"], "BR.start();\n", "")
js["start"] = sub(js["start"], '  const b = e.target.closest(".btn");\n', '  if (!document.body.classList.contains("gmw")) return;\n  const b = e.target.closest(".btn");\n')

body = "".join(f"\n/* ===== {n} ===== */\n{js[n]}" for n in js)
body = re.sub(r"\bwindow\.(BR|Engine|Kaki|Data|MON|Dan|Cho|Games2|Games3|Games|Oboe|SFX|Store)\b", r"\1", body)
if re.search(r"location\.hash|localStorage|heijo-manabi", body): sys.exit("公開版だけのしくみが残っている")
wr("js/play.js", "/* 勉強ゲーム10本。tools/build_play.py が作る（手で直さない） */\n(function () {\n" + rd(ROOT, "tools/play/host.js") + body + "\n" + rd(ROOT, "tools/play/about.js") + "})();\n")

# 見た目：遊びの画面の間だけ、この1枚に切りかわる（js/app.js の go）
css = "".join(f"/* ===== {n} ===== */\n" + rd(SRC, "css", n + ".css") + "\n" for n in ["base", "games", "home", "play"])
css = css.replace("g-mincho.woff2", "p-mincho.woff2").replace("BRMincho", "PLMincho")
css += rd(ROOT, "tools/play/host.css")
wr("css/play.css", css)

for n in ["tower", "kaki", "strokes", "mapgame", "chiri"]: shutil.copyfile(os.path.join(SRC, f"data/{n}.json"), os.path.join(ROOT, f"data/play-{n}.json"))
shutil.copyfile(os.path.join(SRC, "fonts/g-mincho.woff2"), os.path.join(ROOT, "fonts/p-mincho.woff2"))
used = sorted(set(re.findall(r"img/games/([a-z0-9_]+)\.webp", body + css)))
new = []
for f in sorted(os.listdir(os.path.join(SRC, "img/games"))):
    s, d = os.path.join(SRC, "img/games", f), os.path.join(ROOT, "img/games", f)
    if os.path.exists(d) and open(d, "rb").read() == open(s, "rb").read(): continue
    if os.path.exists(d): print("絵の中身が変わった（sw.js の ASSET_REV を上げる）:", f)
    shutil.copyfile(s, d); new.append(f)
print("足した絵:", len(new), " ".join(new))
