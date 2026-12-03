#!/usr/bin/env python3
"""
BLACK RANK リスニング問題をつくる（v1.12.0〜）
  python3 tools/listening.py         → data/questions.json に e2-listen の問題を書きこむ
  python3 tools/listening.py audio   → さらに audio/ に音声（ふつう・ゆっくり）を作る
声：Kokoro（af_heart＝アメリカ・女性）。ふつう 1.0倍／ゆっくり 0.75倍
音声を作るには： pip install kokoro-onnx soundfile ＋ ffmpeg ＋ モデル2つ
  https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.int8.onnx
  https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
  （このリポジトリには入れない。MODEL_DIR に置く）
"""
import json, os, sys, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UNIT = {"id": "e2-listen", "subject": "eng", "stage": "中2いまの学年", "name": "リスニング",
        "sub": "聞いて選ぶ・聞いてならべる", "weak": False, "status": "open", "focus": "2027-01-31"}
TA = "🔊 英文を聞いて、合う意味を選ぼう。"
TB = "🔊 聞こえた英文になるように、単語をならべよう。"
TXT = lambda s: f'英文：<span class="e">{s}</span>'

# 聞いて選ぶ：(id, lv, 角度, テーマ, 英文, [正解, まちがい×3], ヒント1, 解説)
A = [
 ("EL-01",1,"b","不定詞","I want to buy a new bag.",["新しいかばんを買いたい。","新しいかばんを買った。","新しいかばんを買うのが好きだ。","新しいかばんを買わなければならない。"],"want to が聞こえたら「〜したい」。","want to 〜＝「〜したい」。buy のあとに過去の形（bought）は聞こえない。"),
 ("EL-02",1,"b","動名詞","I enjoyed playing tennis with my friends.",["友だちとテニスをして楽しんだ。","友だちとテニスをしたかった。","友だちにテニスを教えた。","友だちとテニスをするつもりだ。"],"enjoyed のあとの 〜ing に注目。","enjoy 〜ing＝「〜して楽しむ」。enjoyed で過去のこと。"),
 ("EL-03",2,"o","不定詞（目的）","She went to the library to borrow books.",["本を借りるために図書館へ行った。","図書館で本を読むのが好きだ。","本を返しに図書館へ行く予定だ。","図書館で本を借りたかった。"],"went（行った）のあとの to 〜 は「何のために」？","to borrow books＝「本を借りるために」。行動の目的を表す to。"),
 ("EL-04",2,"o","不定詞（〜するための）","I have a lot of homework to do today.",["今日はやるべき宿題がたくさんある。","今日は宿題をたくさん終えた。","今日は宿題をするのが好きではない。","今日は宿題がまったくない。"],"homework のすぐあとの to do が、homework を説明している。","homework to do＝「やるべき宿題」。名詞のうしろから説明する to。"),
 ("EL-05",3,"h","動名詞（主語）","Getting up early is hard for me.",["早起きするのは、わたしにはつらい。","わたしは早起きするのが得意だ。","わたしは明日早く起きたい。","早く寝るのは、わたしには難しい。"],"文の最初の Getting up early が主語。get up と go to bed を聞き分けよう。","Getting up early＝「早起きすること」。〜ing が主語になると「〜することは」。"),
 ("EL-06",1,"b","比較級","Ken is taller than his father.",["ケンはお父さんより背が高い。","ケンはお父さんと同じくらいの背だ。","お父さんはケンより背が高い。","ケンは家族でいちばん背が高い。"],"taller than が聞こえた。だれがだれより高い？","A is taller than B＝「AはBより背が高い」。主語の Ken のほうが高い。"),
 ("EL-07",1,"b","最上級","This is the oldest temple in this city.",["これはこの町でいちばん古いお寺だ。","これはこの町で2番目に古いお寺だ。","このお寺はあのお寺より古い。","これはこの町でいちばん大きいお寺だ。"],"the 〜est が聞こえたら「いちばん」。old か big か？","the oldest 〜 in …＝「…でいちばん古い〜」。"),
 ("EL-08",2,"o","as 〜 as","My bag is as heavy as yours.",["わたしのかばんは、あなたのと同じくらい重い。","わたしのかばんは、あなたのより重い。","わたしのかばんは、あなたのほど重くない。","あなたのかばんは、いちばん重い。"],"as 〜 as は「同じくらい」。not は聞こえた？","as heavy as yours＝「あなたのと同じくらい重い」。not がないので「同じくらい」。"),
 ("EL-09",2,"h","not as 〜 as","This movie is not as interesting as that one.",["この映画は、あの映画ほどおもしろくない。","この映画は、あの映画よりおもしろい。","この映画は、あの映画と同じくらいおもしろい。","この映画は、いちばんおもしろい。"],"is のあとの not を聞きのがさないで。","not as 〜 as …＝「…ほど〜ではない」。"),
 ("EL-10",3,"h","like 〜 better","I like summer better than winter.",["わたしは冬より夏のほうが好きだ。","わたしは夏より冬のほうが好きだ。","わたしは夏がいちばん好きだ。","わたしは夏も冬も好きではない。"],"like A better than B は「BよりAが好き」。先に聞こえた季節が好き。","like A better than B＝「BよりAのほうが好き」。the best なら「いちばん好き」。"),
 ("EL-11",1,"b","受け身","English is spoken in many countries.",["英語は多くの国で話されている。","英語を話す国は少ない。","多くの国の人が英語を勉強したがっている。","英語は多くの国で教えられていた。"],"is spoken＝「話されている」。","be動詞＋過去分詞で「〜される」。is なので今のこと。"),
 ("EL-12",1,"b","過去の受け身","This bridge was built ten years ago.",["この橋は10年前に建てられた。","この橋は10年後に建てられる。","この橋は10年間使われている。","この橋を10年前に見た。"],"was built と ago が聞こえた。","was built＝「建てられた」。ten years ago＝「10年前」。"),
 ("EL-13",2,"o","by 〜","This song was written by a high school student.",["この歌は高校生によって書かれた。","この歌は高校生のために書かれた。","高校生がこの歌を歌った。","この歌は高校生に人気がある。"],"by と for を聞き分けよう。","by 〜＝「〜によって」。for なら「〜のために」。"),
 ("EL-14",2,"o","受け身の否定文","These cookies were not made by my mother.",["このクッキーは母が作ったものではない。","このクッキーは母が作った。","母はクッキーを作るのが好きではない。","このクッキーは母のために作られた。"],"were のあとに not が入っている。","were not made＝「作られなかった」。by my mother＝「母によって」。"),
 ("EL-15",3,"h","受け身の疑問文","Is this room cleaned every day?",["この部屋は毎日そうじされていますか。","この部屋を毎日そうじしましたか。","この部屋は毎日使われていますか。","この部屋はきのうそうじされましたか。"],"Is で始まる質問。cleaned と every day に注目。","Is ＋主語＋過去分詞 〜?＝「〜されますか」。every day なので毎日のこと。"),
]
# 聞いてならべる：(id, lv, 角度, テーマ, 英文, 日本語, 解説, 別の正解)
B = [
 ("EL-16",1,"b","不定詞","I like to read books.","「わたしは本を読むのが好きです。」","like to 〜＝「〜するのが好き」。",[]),
 ("EL-17",1,"b","動名詞","We finished cleaning the room.","「わたしたちは部屋のそうじを終えました。」","finish 〜ing＝「〜し終える」。finish のあとは to ではなく 〜ing。",[]),
 ("EL-18",2,"o","不定詞（目的）","He went to the park to play soccer.","「彼はサッカーをするために公園へ行きました。」","to play soccer＝「サッカーをするために」。",[]),
 ("EL-19",2,"o","不定詞（〜するための）","Do you have anything to drink?","「何か飲み物（飲むためのもの）を持っていますか。」","anything to drink＝「何か飲むもの」。",[]),
 ("EL-20",3,"h","不定詞（〜すること）","My dream is to be a teacher.","「わたしの夢は先生になることです。」","is to be 〜＝「〜になること（です）」。",[]),
 ("EL-21",1,"b","比較級","This box is bigger than that one.","「この箱はあの箱より大きいです。」","bigger than 〜＝「〜より大きい」。one は box のこと。",[]),
 ("EL-22",1,"b","最上級","Tom runs the fastest in his class.","「トムはクラスでいちばん速く走ります。」","the fastest in 〜＝「〜でいちばん速く」。",[]),
 ("EL-23",2,"o","as 〜 as","Math is as difficult as science.","「数学は理科と同じくらい難しいです。」","as difficult as 〜＝「〜と同じくらい難しい」。",[]),
 ("EL-24",2,"o","most 〜","This is the most beautiful picture of all.","「これは全部の中でいちばん美しい絵です。」","長い語の最上級は the most 〜。of all＝「全部の中で」。",[]),
 ("EL-25",3,"h","比較級","She can swim faster than her brother.","「彼女はお兄さんより速く泳げます。」","can swim faster than 〜＝「〜より速く泳げる」。",[]),
 ("EL-26",1,"b","受け身","This car is made in Japan.","「この車は日本で作られています。」","is made in 〜＝「〜で作られている」。",[]),
 ("EL-27",1,"b","過去の受け身","The window was broken yesterday.","「その窓はきのうわられました。」","was broken＝「わられた」。break − broke − broken。",["yesterday the window was broken"]),
 ("EL-28",2,"o","by 〜","This book is read by many students.","「この本はたくさんの生徒に読まれています。」","is read by 〜＝「〜に読まれている」。read の過去分詞は read（発音は red）。",[]),
 ("EL-29",2,"o","受け身の否定文","The letter was not written in English.","「その手紙は英語で書かれていませんでした。」","was not written＝「書かれていなかった」。",[]),
 ("EL-30",3,"h","受け身の疑問文","When was this house built?","「この家はいつ建てられましたか。」","When ＋ was ＋主語＋過去分詞?＝「いつ〜されましたか」。",[]),
]

def build():
    qs = []
    for i, lv, a, k, s, c, h1, e in A:
        qs.append({"id": i, "lv": lv, "a": a, "k": k, "kind": "聞いて選ぶ", "t": TA, "au": i.lower(), "say": s,
                   "c": c, "ans": 0, "h": [h1, TXT(s)], "e": f"{TXT(s)}<br>{e}", "unit": UNIT["id"]})
    for i, lv, a, k, s, ja, e, alt in B:
        end = s[-1]; body = s[:-1]
        words = body.split(" ")
        ws = [words[0] if words[0] in ("I", "Tom") else words[0][0].lower() + words[0][1:]] + words[1:]
        qs.append({"id": i, "lv": lv, "a": a, "k": k, "kind": "聞いてならべる", "t": TB, "au": i.lower(), "say": s,
                   "ord": [[w, n] for n, w in enumerate(ws)], "w": 1, "end": end, "ans": list(range(len(ws))),
                   "alt": alt, "h": [ja, TXT(s)], "e": f"{TXT(s)}<br>{ja}<br>{e}", "unit": UNIT["id"]})
    # c は正解を先頭に書いたので、そのままでよい（画面で毎回シャッフルされる）
    return qs

def write_json():
    p = os.path.join(ROOT, "data/questions.json")
    D = json.load(open(p, encoding="utf-8"))
    D["units"] = [u for u in D["units"] if u["id"] != UNIT["id"]]
    # 英語の単元のあと（英検の前）に入れる
    at = next((k for k, u in enumerate(D["units"]) if u["id"] == "eiken-p2-vocab"), len(D["units"]))
    D["units"].insert(at, UNIT)
    D["questions"] = [q for q in D["questions"] if q["unit"] != UNIT["id"]] + build()
    json.dump(D, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("questions:", len(D["questions"]))

def audio():
    import soundfile as sf, numpy as np
    from kokoro_onnx import Kokoro
    md = os.environ.get("MODEL_DIR", "/home/claude/tts")
    k = Kokoro(os.path.join(md, "kokoro.onnx"), os.path.join(md, "voices-v1.0.bin"))
    out = os.path.join(ROOT, "audio"); os.makedirs(out, exist_ok=True)
    for q in build():
        for tag, sp in (("n", 1.0), ("s", 0.75)):
            a, sr = k.create(q["say"], voice="af_heart", speed=sp, lang="en-us")
            pad = np.zeros(int(.15 * sr), dtype=a.dtype)
            sf.write("/tmp/_br.wav", np.concatenate([pad, a]), sr)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "/tmp/_br.wav", "-ac", "1", "-b:a", "48k",
                            os.path.join(out, f"{q['au']}_{tag}.mp3")], check=True)
    print("audio:", len(os.listdir(out)))

if __name__ == "__main__":
    write_json()
    if "audio" in sys.argv: audio()
