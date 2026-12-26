# BLACK RANK 公開のルール（v1.10.0〜）

1. 直す・問題を足す
2. `python3 tests/check.py` を実行する → **ALL PASS でなければアップロードしない**
3. APP_VERSION（js/config.js）と sw.js の VERSION を上げる（チェックがそろっているか見る）
4. PCのフォルダに入れて、GitHubにアップロード
5. 公開後：GitHubのファイルが、チェックに合格したものと同じかを確かめる／公開版の sw.js の版番号を確かめる
6. 娘さんのスマホの版は、スプレッドシート「できごと」の lesson の "v" で確かめられる

## 出題のルール（tests/check.py で毎回確かめる）
- レッスンの問題は、出し直しもふくめて、その単元だけ（教科・単元がまざらない）
- 同じレッスンで同じ問題は出ない。同じ日に、新しい問題として同じ問題は出ない（その単元の問題が足りないときだけ例外）
- 出し直しは1レッスン最大40%（5問なら2問）。出し直しには「前にまちがえた問題（日付）」を出す
- 出し直し待ちの問題は「出し直し」としてだけ出る
- まちがえた問題は0pt。完了ボーナスは正解率60%以上

## 勉強ゲーム（v1.58.0〜）
- 10本は公開版（平城まなび帖）が元。`js/play.js`・`css/play.css`・`data/play-*.json`・`fonts/p-mincho.woff2` は `python3 tools/build_play.py <公開版のアプリのフォルダ>` で作る（手で直さない）
- ブラックランクだけのちがいは `tools/play/`（記録のつなぎ・設定の画面・見た目の調整）
- 記録は今までと同じ `S.games`。灯の数は `S.games.lamp`
- 見た目のファイルの切りかえは link の media・disabled でなく `link.sheet.media.mediaText` で行う（Safari は link 側を変えるとファイルを読みなおし、その間は大きさをはかれない）
- iPhone に近い確認：Ubuntu の `webkit2gtk-driver` と selenium で WebKit を動かせる
