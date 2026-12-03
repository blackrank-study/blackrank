#!/usr/bin/env python3
"""
BLACK RANK リスニング問題をつくる（v1.12.0〜／v1.13.0で 返事・1語あまる・聞き分け を追加）
  python3 tools/listening.py         → data/questions.json に e2-listen の問題を書きこむ
  python3 tools/listening.py audio   → さらに audio/ に音声（ふつう・ゆっくり）を作る（ある音声はそのまま。全部作り直すなら audio redo）
声：Kokoro（af_heart＝アメリカ・女性）。ふつう 1.0倍／ゆっくり 0.75倍
音声を作るには： pip install kokoro-onnx soundfile ＋ ffmpeg ＋ モデル2つ
  https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.int8.onnx
  https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
  （このリポジトリには入れない。MODEL_DIR に置く）
"""
import json, os, sys, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UNIT = {"id": "e2-listen", "subject": "eng", "stage": "中2いまの学年", "name": "リスニング",
        "sub": "聞いて選ぶ・ならべる・返事・聞き分け", "weak": False, "status": "open", "focus": "2027-01-31"}
TA = "🔊 英文を聞いて、合う意味を選ぼう。"
TB = "🔊 聞こえた英文になるように、単語をならべよう。"
TC = "🔊 セリフを聞いて、いちばん合う返事を選ぼう。"
TD = "🔊 聞こえた英文になるように、単語をならべよう。<b>使わない語が1つ</b>あるよ。"
TE = "🔊 英文を聞いて、（　）に入る語を<b>2つ</b>選ぼう。"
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

# v1.13.0 L4 返事を選ぶ：(id, lv, 角度, テーマ, セリフ, [正解, まちがい×3], ヒント1（セリフの意味）, 解説)
C = [
 ("EL-31",1,"b","不定詞","What do you want to do this weekend?",["I want to go fishing.","I went fishing last weekend.","Yes, I do.","It's on Saturday."],"「この週末、何をしたい？」と聞いている。","What do you want to do? には want to 〜 で答える。went は「行った（過去）」なので合わない。"),
 ("EL-32",1,"b","動名詞","Do you enjoy cooking?",["Yes, I often cook dinner.","Yes, it was delicious.","It's in the kitchen.","At six o'clock."],"「料理するのは楽しい？」と聞いている。","Do you 〜? には Yes / No で答えて、そのあとに説明。enjoy 〜ing＝「〜して楽しむ」。"),
 ("EL-33",2,"o","不定詞（目的）","Why did you go to the station?",["To meet my aunt.","By bus.","At three o'clock.","Yes, I did."],"Why（なぜ）で始まる質問。","Why 〜? に To 〜.（〜するために）で答えられる。By bus は「どうやって」、At three は「いつ」の答え。"),
 ("EL-34",2,"o","不定詞（〜するための）","Would you like something to drink?",["Yes, some tea, please.","I like eating sushi.","It's my bag.","Yes, I drank it."],"something to drink＝「何か飲むもの」。","Would you like 〜?＝「〜はいかが？」。Yes, 〜, please. で受け取る。"),
 ("EL-35",3,"h","動名詞","When did you finish doing your homework?",["Just before dinner.","Math homework.","Because it was easy.","At my desk."],"When（いつ）で始まる質問。","When 〜? には「いつ」を答える。Because は Why、At my desk は Where への答え。"),
 ("EL-36",1,"b","比較級","Which is bigger, the sun or the moon?",["The sun is.","Yes, it is.","It's beautiful tonight.","I like the moon."],"Which（どちら）で始まる質問。","Which is 〜er, A or B? には「A is.」の形で答える。Yes / No では答えない。"),
 ("EL-37",1,"b","最上級","Who is the tallest in your family?",["My brother is.","He is twenty.","Yes, he is tall.","In Osaka."],"Who（だれ）＋ the tallest。","Who is the 〜est? には「人＋is.」で答える。"),
 ("EL-38",2,"o","as 〜 as","Is your bag as heavy as mine?",["No, mine is lighter.","Yes, I have a bag.","It's under the desk.","I bought it yesterday."],"as heavy as mine＝「わたしのと同じくらい重い」。","「同じくらい重い？」に「いいえ、わたしのほうが軽い」。lighter は light（軽い）の比較級。"),
 ("EL-39",2,"o","最上級","Which season do you like the best?",["I like spring the best.","It's very hot.","Yes, I like it.","Last summer."],"Which season（どの季節）が いちばん好き？","like 〜 the best＝「〜がいちばん好き」。同じ形で答える。"),
 ("EL-40",3,"h","比較級","Is math more difficult than English for you?",["Yes, it's harder for me.","English is spoken in Canada.","No, I'm not a student.","It's at ten."],"more difficult than＝「〜より難しい」。","Is 〜? に Yes で答えて、harder（より難しい）で言いかえている。"),
 ("EL-41",1,"b","過去の受け身","When was this temple built?",["About 500 years ago.","By a famous man.","In Kyoto.","Yes, it was."],"When（いつ）＋ was built（建てられた）。","「いつ建てられた？」には時を答える。By 〜 は「だれによって」の答え。"),
 ("EL-42",1,"b","受け身","What language is spoken in Brazil?",["Portuguese.","Yes, it is.","It's a big country.","I went there last year."],"What language（何語）が話されている？","What 〜? には Yes / No で答えない。言葉の名前を答える。"),
 ("EL-43",2,"o","by 〜","Who was this picture painted by?",["By my grandfather.","Last year.","It's beautiful.","In his room."],"最後の by に注目。だれによって？","Who 〜 by? ＝「だれによって〜された？」。By 〜. で答える。"),
 ("EL-44",2,"o","受け身の疑問文","Is this computer used by your sister?",["Yes, she uses it every day.","No, I don't.","It's on the desk.","It was very expensive."],"Is 〜 used by your sister?＝「お姉さんに使われている？」","Is で聞かれているので「No, I don't.」は合わない。Yes のあと、she uses it と言いかえている。"),
 ("EL-45",3,"h","受け身の疑問文","Were you invited to Ken's party?",["Yes, and I'm going to go.","Yes, he did.","It's Ken's birthday.","At his house."],"Were you invited＝「あなたは招待された？」","Were you 〜? には Yes, I was. の形。he did は合わない。招待された → 行くつもり、とつながる。"),
]
# v1.13.0 G1 1語あまるならべかえ：(id, lv, 角度, テーマ, 英文, 日本語, 使わない語, 解説)
G = [
 ("EL-46",1,"b","不定詞","I want to play the guitar.","「わたしはギターをひきたいです。」","playing","want のあとは to ＋動詞の元の形。playing は使わない。"),
 ("EL-47",1,"b","動名詞","We enjoyed swimming in the sea.","「わたしたちは海で泳いで楽しみました。」","to","enjoy のあとは 〜ing。enjoy to 〜 とは言わない。"),
 ("EL-48",2,"o","動名詞","He finished reading the book.","「彼はその本を読み終えました。」","to","finish のあとも 〜ing。to は使わない。"),
 ("EL-49",2,"o","不定詞","I hope to see you again.","「また会えるといいな。」","seeing","hope のあとは to ＋動詞。hope 〜ing とは言わない。"),
 ("EL-50",3,"h","動名詞（主語）","Playing soccer is fun.","「サッカーをするのは楽しいです。」","to","〜ing が主語。聞こえたのは Playing。to を入れると play の形が必要になる。"),
 ("EL-51",1,"b","比較級","This bag is smaller than that one.","「このかばんはあのかばんより小さいです。」","then","比べるときは than。then（そのとき）と音がにているので注意。"),
 ("EL-52",1,"b","最上級","She is the youngest of the four.","「彼女は4人の中でいちばん年下です。」","in","the four（4人）のように数・仲間のときは of。in は場所やグループ（in my class）。"),
 ("EL-53",2,"o","比較級","This question is more difficult than that one.","「この問題はあの問題より難しいです。」","most","than があるので比較級の more。most は「いちばん」。"),
 ("EL-54",2,"o","as 〜 as","I can run as fast as Ken.","「わたしはケンと同じくらい速く走れます。」","than","as 〜 as で「同じくらい」。than は使わない。"),
 ("EL-55",3,"h","like 〜 better","I like cats better than dogs.","「わたしは犬よりねこのほうが好きです。」","best","than があるので better。best は「いちばん」。"),
 ("EL-56",1,"b","受け身","This room is cleaned every day.","「この部屋は毎日そうじされます。」","cleaning","受け身は be動詞＋過去分詞（cleaned）。"),
 ("EL-57",1,"b","by 〜","The cake was made by my sister.","「そのケーキは姉によって作られました。」","for","聞こえたのは by（〜によって）。for だと「〜のために」になる。"),
 ("EL-58",2,"o","過去の受け身","These pictures were taken in Kyoto.","「これらの写真は京都でとられました。」","took","受け身なので過去分詞 taken。took は過去形。"),
 ("EL-59",2,"o","受け身の疑問文","Was this letter written by Mary?","「この手紙はメアリーによって書かれましたか。」","wrote","受け身の疑問文は Was ＋主語＋過去分詞。wrote は過去形。"),
 ("EL-60",3,"h","助動詞＋受け身","Many stars can be seen from here.","「ここからたくさんの星が見えます（見られます）。」","see","can be ＋過去分詞（seen）＝「〜されることができる」。"),
]
# v1.13.0 L3 聞き分け：(id, lv, 角度, テーマ, 英文, 空らんにする語（文の何語目、0から）, [正解2つ＋まちがい3つ], ヒント1, 解説)
E = [
 ("EL-61",1,"b","than / then","Ken is taller than his father.",[3,5],["than","father","then","mother","brother"],"「ケンはお父さんより背が高い」","比べる than は「ザン」と弱く聞こえる。then（ゼン）と聞き分けよう。"),
 ("EL-62",1,"b","by / for","This cake was made by my mother.",[3,4],["made","by","make","for","from"],"「このケーキは母が作った」","was のあとは過去分詞 made。「〜によって」の by。"),
 ("EL-63",1,"b","play / pray","I went to the park to play tennis.",[1,6],["went","play","want","pray","played"],"「テニスをしに公園へ行った」","went（行った）と want（ほしい）、play（L）と pray（R）を聞き分ける。"),
 ("EL-64",2,"o","read / lead","She enjoyed reading comics last night.",[1,2],["enjoyed","reading","enjoys","leading","read"],"「昨夜マンガを読んで楽しんだ」","enjoyed の最後の「ド」と、reading の R の音に注目。"),
 ("EL-65",2,"o","heavy / heavier","My bag is as heavy as yours.",[4,6],["heavy","yours","heavier","your","ours"],"「わたしのかばんはあなたのと同じくらい重い」","as 〜 as のあいだは元の形（heavy）。最後は yours（あなたのもの）。"),
 ("EL-66",2,"o","most / more","This is the most popular game in Japan.",[3,6],["most","in","more","of","on"],"「これは日本でいちばん人気のゲームだ」","the most 〜＝いちばん。場所（Japan）の前は in。"),
 ("EL-67",1,"b","many / money","English is spoken in many countries.",[2,4],["spoken","many","speaking","much","money"],"「英語は多くの国で話されている」","is spoken＝受け身。many（メニ）と money（マニ）を聞き分ける。"),
 ("EL-68",3,"h","were / was","We were invited to the party.",[1,2],["were","invited","are","was","inviting"],"「わたしたちはパーティーに招待された」","We のあとは were。受け身なので invited。"),
 ("EL-69",3,"h","then / than","Then I started to study English.",[0,4],["then","study","than","stay","studied"],"「それから英語を勉強し始めた」","文の最初の Then（それから）。to のあとは元の形 study。"),
 ("EL-70",1,"b","walk / work","He walked to school this morning.",[1,4],["walked","this","worked","walk","these"],"「彼は今朝、学校まで歩いた」","walk（ウォーク）と work（ワーク）。this morning＝今朝。"),
 ("EL-71",2,"o","cold / called","I want something cold to drink.",[3,5],["cold","drink","called","drank","think"],"「何か冷たい飲み物がほしい」","cold（コウルド）と called（コールド）はにている。to のあとは元の形 drink。"),
 ("EL-72",2,"o","than / that","This bridge is longer than that one.",[3,4],["longer","than","longest","then","these"],"「この橋はあの橋より長い」","longer than＝「〜より長い」。than（ザン）と then（ゼン）を聞き分けよう。"),
 ("EL-73",3,"h","sent / send","The letters were sent from Canada.",[3,4],["sent","from","send","for","by"],"「その手紙はカナダから送られた」","were のあとは過去分詞 sent。「〜から」は from。"),
 ("EL-74",3,"h","word / world","Can you read this word?",[2,4],["read","word","lead","world","walk"],"「この単語が読める？」","word（ワード）と world（ワールド）。world には L の音が入る。"),
 ("EL-75",3,"h","every / very","Is this room cleaned every day?",[3,4],["cleaned","every","clean","very","each"],"「この部屋は毎日そうじされる？」","Is ＋主語のあとは過去分詞 cleaned。every day＝毎日。"),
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
    for i, lv, a, k, s, c, h1, e in C:
        qs.append({"id": i, "lv": lv, "a": a, "k": k, "kind": "返事を選ぶ", "t": TC, "au": i.lower(), "say": s,
                   "c": list(c), "ans": 0, "h": [h1, TXT(s)], "e": f"{TXT(s)}<br>正解：<span class=\"e\">{c[0]}</span><br>{e}", "unit": UNIT["id"]})
    for i, lv, a, k, s, ja, x, e in G:
        end = s[-1]; words = s[:-1].split(" ")
        ws = [words[0] if words[0] in ("I",) else words[0][0].lower() + words[0][1:]] + words[1:]
        qs.append({"id": i, "lv": lv, "a": a, "k": k, "kind": "1語あまる", "t": TD, "au": i.lower(), "say": s,
                   "ord": [[w, n] for n, w in enumerate(ws)] + [[x, -1]], "w": 1, "x": 1, "end": end, "ans": list(range(len(ws))),
                   "alt": [], "h": [ja, TXT(s)], "e": f"{TXT(s)}<br>{ja}<br>使わない語：<b>{x}</b>　{e}", "unit": UNIT["id"]})
    for i, lv, a, k, s, gap, pk, h1, e in E:
        words = s.split(" ")
        gs = " ".join("（　　）" + (w[-1] if w[-1] in ".?," else "") if n in gap else w for n, w in enumerate(words))
        qs.append({"id": i, "lv": lv, "a": a, "k": k, "kind": "聞き分け", "t": TE, "au": i.lower(), "say": s,
                   "gap": gs, "pk": pk, "ans": [0, 1], "h": [h1, TXT(s)], "e": f"{TXT(s)}<br>{e}", "unit": UNIT["id"]})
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
            if os.path.exists(os.path.join(out, f"{q['au']}_{tag}.mp3")) and "redo" not in sys.argv: continue  # v1.13.0 あるものは作り直さない
            a, sr = k.create(q["say"], voice="af_heart", speed=sp, lang="en-us")
            pad = np.zeros(int(.15 * sr), dtype=a.dtype)
            sf.write("/tmp/_br.wav", np.concatenate([pad, a]), sr)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "/tmp/_br.wav", "-ac", "1", "-b:a", "48k",
                            os.path.join(out, f"{q['au']}_{tag}.mp3")], check=True)
    print("audio:", len(os.listdir(out)))

if __name__ == "__main__":
    write_json()
    if "audio" in sys.argv: audio()
