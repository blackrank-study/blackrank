/* 記録の保存（スマホの中）とスプレッドシートへの同期 */
(function () {
  // v1.22.0 1台で「自分の勉強」と「親用」を分けて保存する
  const STUDENT_KEY = "blackrank.v1", PARENT_KEY = "blackrank.parent.v1", MODE_KEY = "br.mode";
  let KEY = STUDENT_KEY, copied = false;
  const C = window.BR_CONFIG;
  const readSlot = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  function fresh() {
    return {
      schema: 1,
      created: Date.now(),
      startDate: null,
      role: "student",
      rank: C.START_RANK,
      decayDone: null,
      qs: {},
      unitCtl: {},
      days: {},
      lastStudy: null,
      points: { earned: 0 },
      redeems: [],
      pin: null,
      settings: { sound: true, haptic: true, testMode: false, subj: "math", once: false },
      sync: { url: C.SYNC_URL || "", key: C.SYNC_KEY || "", last: 0, lastOk: 0, err: "" },
      queue: [],
      acks: [],
      seenVersion: null,
      remote: null,
      // v1.1.0
      streak: { n: 0, best: 0 },
      rolled: null,
      frozen: [],
      tickets: { have: 0, spent: 0, bought: 0 },
      quests: null,
      questDays: {},
      badges: [],
      // v1.2.0
      unitLast: {},
      requests: [],
      // v1.4.1
      energy: { n: 0, boosts: 0 },
      // v1.7.0 英検ボス戦
      boss: { tries: 0, wins: 0, best: null, lastWin: null },
      // v1.14.0 リスニング本番チャレンジ
      exam: { tries: 0, passes: 0, best: null, lastPass: null },
      // v1.17.0 思い出しカード
      cards: {},
      // v1.19.0 暗記道場（島ごとのクリア回数・自己ベスト秒）
      dojo: {}
    };
  }
  let S = null, saveT = 0;
  const Store = {
    load() {
      // 前の版で「親用」にしていたスマホ：親用の置き場所へ引っこし、自分の勉強はまっさらに
      if (!localStorage.getItem(MODE_KEY)) {
        const old = readSlot(STUDENT_KEY);
        if (old && old.role === "parent") { localStorage.setItem(PARENT_KEY, JSON.stringify(old)); localStorage.removeItem(STUDENT_KEY); localStorage.setItem(MODE_KEY, "parent"); }
      }
      KEY = localStorage.getItem(MODE_KEY) === "parent" && readSlot(PARENT_KEY) ? PARENT_KEY : STUDENT_KEY;
      copied = Store.studentLooksCopied();
      S = readSlot(KEY);
      const base = fresh();
      if (!S) S = base;
      // 新しい項目が増えても壊れないように足りないものを補う
      for (const k in base) if (S[k] === undefined) S[k] = base[k];
      for (const k in base.settings) if (S.settings[k] === undefined) S.settings[k] = base.settings[k];
      for (const k in base.sync) if (S.sync[k] === undefined) S.sync[k] = base.sync[k];
      for (const k in base.streak) if (S.streak[k] === undefined) S.streak[k] = base.streak[k];
      for (const k in base.tickets) if (S.tickets[k] === undefined) S.tickets[k] = base.tickets[k];
      if (KEY === PARENT_KEY) S.role = "parent";
      if (!S.sync.url && C.SYNC_URL && KEY === STUDENT_KEY && !Store.hasParent()) { S.sync.url = C.SYNC_URL; S.sync.key = C.SYNC_KEY; }
      try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
      return S;
    },
    get s() { return S; },
    save(now) {
      clearTimeout(saveT);
      const w = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.warn(e); } };
      if (now) w(); else saveT = setTimeout(w, 120);
    },
    replace(obj) { S = Object.assign(fresh(), obj); Store.save(true); },
    reset() { S = fresh(); Store.save(true); },
    // ---- v1.22.0 親用 / 自分の勉強 の切りかえ ----
    get mode() { return KEY === PARENT_KEY ? "parent" : "student"; },
    hasParent() { const p = readSlot(PARENT_KEY); return !!(p && p.sync && p.sync.url); },
    // 自分の勉強の記録が、親用でつないでいる娘さんの記録のコピーになっていないか
    studentLooksCopied() {
      const p = readSlot(PARENT_KEY), s = readSlot(STUDENT_KEY);
      return !!(p && s && p.sync && s.sync && s.sync.url && s.sync.url === p.sync.url && s.sync.key === p.sync.key);
    },
    get copied() { return copied; },
    // 親用リンクを開いたとき：親用の置き場所にだけ書く（自分の勉強の記録にはさわらない）
    setParentLink(u, k) {
      const p = readSlot(PARENT_KEY) || fresh();
      p.role = "parent"; p.sync = Object.assign(fresh().sync, p.sync || {}, { url: u, key: k });
      localStorage.setItem(PARENT_KEY, JSON.stringify(p));
      localStorage.setItem(MODE_KEY, "parent");
    },
    switchTo(mode) { Store.save(true); localStorage.setItem(MODE_KEY, mode); location.reload(); },
    // 自分の勉強をまっさらにする（娘さんの記録のコピーを消す。スプレッドシートの記録は消えない）
    resetStudent() { localStorage.removeItem(STUDENT_KEY); localStorage.removeItem("br.welcomed"); },
    // このスマホは娘さんのスマホだった：親用をやめて、いまの記録をそのまま使う
    dropParent() { localStorage.removeItem(PARENT_KEY); },
    log(type, data) {
      S.queue.push(Object.assign({ t: type, at: Date.now() }, data));
      if (S.queue.length > 2000) S.queue = S.queue.slice(-2000);
      Store.save();
    },
    snapshot() {
      const c = JSON.parse(JSON.stringify(S));
      delete c.queue; delete c.remote; c.sync = { url: "", key: "" };
      return c;
    },
    async hash(pin) {
      const salt = "blackrank:";
      if (window.crypto && crypto.subtle) {
        const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + pin));
        return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, "0")).join("");
      }
      let h = 0; for (const ch of salt + pin) h = (h * 31 + ch.charCodeAt(0)) | 0; return "x" + h;
    }
  };

  /* ---- 同期 ---- */
  const Sync = {
    busy: false,
    // 娘さんの記録のコピーが入った「自分の勉強」は、スプレッドシートに送らない（娘さんの記録を守る）
    ready() { return !!(S.sync.url && S.sync.key) && !(S.role === "student" && copied); },
    async post(body) {
      const r = await fetch(S.sync.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ key: S.sync.key }, body)), redirect: "follow" });
      const j = await r.json();
      if (!j.ok) throw new Error(j.error || "sync error");
      return j;
    },
    async get(params) {
      const q = new URLSearchParams(Object.assign({ key: S.sync.key }, params)).toString();
      const r = await fetch(S.sync.url + (S.sync.url.includes("?") ? "&" : "?") + q, { redirect: "follow" });
      const j = await r.json();
      if (!j.ok) throw new Error(j.error || "sync error");
      return j;
    },
    // 生徒のスマホ：記録を送って、親からの指示（承認など）を受け取る
    async push() {
      if (!Sync.ready() || Sync.busy || !navigator.onLine) return null;
      Sync.busy = true;
      const events = S.queue.slice(0, 300);
      try {
        const j = await Sync.post({ a: "push", events, snapshot: Store.snapshot(), acks: S.acks });
        S.queue.splice(0, events.length);
        S.acks = [];
        S.sync.last = S.sync.lastOk = Date.now(); S.sync.err = "";
        Store.save(true);
        return j;
      } catch (e) {
        S.sync.last = Date.now(); S.sync.err = String(e.message || e);
        Store.save();
        return null;
      } finally { Sync.busy = false; }
    },
    // 親のスマホ：娘さんの記録を読む
    async pull() {
      if (!Sync.ready() || !navigator.onLine) return null;
      try {
        const j = await Sync.get({ a: "pull" });
        S.remote = { snap: j.snapshot, at: j.updated, pending: j.commands || [] };
        S.sync.lastOk = Date.now(); S.sync.err = "";
        Store.save();
        return j;
      } catch (e) { S.sync.err = String(e.message || e); return null; }
    },
    async command(type, payload) {
      const cmd = { id: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type, payload, at: Date.now() };
      await Sync.post({ a: "cmd", cmd });
      return cmd;
    },
    async test() { return Sync.get({ a: "ping" }); }
  };
  window.Store = Store;
  window.Sync = Sync;
})();
