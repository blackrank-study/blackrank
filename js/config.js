/* BLACK RANK 設定 — アップデートのたびに APP_VERSION を上げる */
window.BR_CONFIG = {
  APP_VERSION: "1.0.0",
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
  START_RANK: 1,                 // GARNET（第4回進研Sテスト 偏差値57）
  POINTS: { lv: [0, 5, 10, 15, 25], wrong: 2, lessonBonus: 20, reviewBonus: 5 },
  GIFT_MONTHLY_CAP: 3000,        // 円
  GIFTS: [
    { id: "GRL",   name: "GRL",   amounts: [500, 1000, 1500, 3000] },
    { id: "SHEIN", name: "SHEIN", amounts: [500, 1000, 1500, 3000] }
  ],
  DECAY: { crack: 3, glitch: 7, down: 14 }
};
