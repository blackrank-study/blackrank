/* BLACK RANK 設定 — アップデートのたびに APP_VERSION を上げる */
window.BR_CONFIG = {
  APP_VERSION: "1.48.2",
  // スプレッドシート（Apps Script）のURLとあいことば。親の設定画面からも入れられる
  SYNC_URL: "",
  SYNC_KEY: "",
  RANKS: [
    { id: "QUARTZ",   dev: "〜50" },
    { id: "GARNET",   dev: "55" },
    { id: "TOPAZ",    dev: "58" },
    { id: "EMERALD",  dev: "61" },
    { id: "SAPPHIRE", dev: "64" },
    { id: "DIAMOND",  dev: "67" },
    { id: "KASUGA",   dev: "合格圏" }
  ],
  // v1.10.0 出し直しは1回のレッスンの何割まで（5問なら2問）
  REVIEW_RATE: 0.4,
  START_RANK: 1,                 // GARNET
  // v1.48.0 ポイントを約1/5に（毎日30分〜1時間を1か月で やっと3000pt）。完了ボーナスは正解率80%以上から
  // focus: 英検・漢検の単元は ×1.5 ／ dayMax: 1日にもらえる上限（連続日数ボーナスは別）
  POINTS: { lv: [0, 1, 2, 3, 5], wrong: 0, lessonBonus: 5, reviewBonus: 1, bonusPass: 0.8, focus: 1.5, dayMax: 150 },
  GIFT_MONTHLY_CAP: 3000,        // 円
  GIFTS: [
    { id: "GRL",   name: "GRL",   amounts: [500, 1000, 1500, 3000] },
    { id: "SHEIN", name: "SHEIN", amounts: [500, 1000, 1500, 3000] }
  ],
  // サボり：勉強しなかった日数（おやすみチケットの日は数えない）
  DECAY: { crack: 1, glitch: 3, down: 7 },
  // おやすみチケット：値段（pt）と持てる枚数
  TICKET: { price: 100, max: 2 },
  // デイリークエスト：全部できたらもらえるpt／その月のバッジに必要な日数
  QUEST: { bonus: 10, badgeDays: 20 },
  // 連続記録の節目のボーナス（日数: pt）
  // エナジー：正解でたまる。満タンで次のポイントつきレッスンが ×boost
  ENERGY: { max: 100, ok: 10, combo: 5, boost: 1.5 },
  // 英検ボス戦：問題数／ミスしてよい回数／1問の秒数／勝ったときのpt（1日1回）／出題する単元
  BOSS: { unit: "eiken-p2-vocab", size: 15, miss: 4, sec: 30, pts: 15 },
  // v1.17.0 思い出しカード：1回の枚数／1枚のpt／1日にptがつく枚数（同じカードは1日1回だけ）
  CARDS: { size: 10, pt: 1, ptMax: 3 },
  // v1.19.0 暗記道場：「もう一回」のカードを何枚あとに出すか／最後の漢字の見破りの問題数（ポイントは CARDS と同じ上限）
  DOJO: { again: 3, kanji: 3 },
  // v1.14.0 リスニング本番チャレンジ：問題数／合格ライン（正解数）／合格したときのpt（1日1回）
  LISTEN_EXAM: { unit: "e2-listen", size: 10, pass: 6, pts: 10 },
  MILESTONES: { 3: 10, 7: 20, 14: 40, 30: 100, 50: 150, 100: 300 }
};
