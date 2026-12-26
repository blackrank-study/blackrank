/* BLACK RANK service worker — 電波がなくても動くように保存する */
const VERSION = "br-1.58.1";
const FILES = [
  "./", "index.html", "manifest.webmanifest", "css/app.css", "css/play.css", "fonts/p-mincho.woff2", "fonts/g-brush.woff2", "fonts/g-mincho.woff2", "fonts/g-serif.woff2", "fonts/r-cinzel.woff2",
  "img/games/ken_bg.webp", "img/games/emaki_bg.webp", "img/games/heijo.webp", "img/games/era_ko.webp", "img/games/era_chu.webp", "img/games/era_kn.webp", "img/games/era_kin.webp", "img/games/pagoda_bg.webp", "img/games/kaki_bg.webp", "img/games/keigo_bg.webp", "img/games/hakase.webp", "img/games/hakase_angry.webp", "img/games/tsukimaru_jump.webp", "img/games/washi.webp", "img/games/hub_bg.webp", "img/games/bridge_bg.webp", "img/games/p24_bg.webp", "img/games/genso_bg.webp", "img/games/chizu_bg.webp", "img/games/tsukimaru_ken.webp",
  "img/games/fuda_1.webp", "img/games/fuda_2.webp", "img/games/fuda_3.webp", "img/games/fuda_4.webp", "img/games/fuda_5.webp", "img/games/gs_hikidashi.webp", "img/games/gs_tama.webp", "img/games/gs_utsuwa.webp", "img/games/hyoshi_akari.webp", "img/games/miyako.webp", "img/games/miyako_akari.webp", "img/games/mr_bridge.webp", "img/games/mr_chizu.webp", "img/games/mr_emaki.webp", "img/games/mr_genso.webp", "img/games/mr_kakita.webp", "img/games/mr_keigo.webp", "img/games/mr_p24.webp", "img/games/mr_pagoda.webp", "img/games/mr_sushiki.webp", "img/games/mr_verb.webp", "img/games/pg_to.webp", "img/games/sk_hei_ao.webp", "img/games/sk_hei_kage.webp", "img/games/sk_oni_aka.webp",
  "js/config.js", "js/sfx.js", "js/figs.js", "js/gems.js", "js/store.js", "js/engine.js", "js/globe.js", "js/kaki.js", "js/app.js", "js/play.js", "img/games/sk_hei.webp", "img/games/sk_oni.webp", "img/games/sk_boss.webp", "img/games/sk_gate.webp", "img/games/sk_far.webp", "img/games/sk_road.webp", "img/games/sk_palace.webp",
  "data/questions.json", "data/strokes.json", "data/play-tower.json", "data/play-kaki.json", "data/play-strokes.json", "data/play-mapgame.json", "data/play-chiri.json",
  "img/chara/cat_normal.webp", "img/chara/cat_happy.webp", "img/chara/cat_joy.webp", "img/chara/cat_sad.webp", "img/chara/cat_sleepy.webp", "img/chara/cat_sulk.webp", "img/chara/cat_surprised.webp", "img/chara/cat_think.webp",
  "audio/el-01_n.mp3", "audio/el-01_s.mp3", "audio/el-02_n.mp3", "audio/el-02_s.mp3",
  "audio/el-03_n.mp3", "audio/el-03_s.mp3", "audio/el-04_n.mp3", "audio/el-04_s.mp3",
  "audio/el-05_n.mp3", "audio/el-05_s.mp3", "audio/el-06_n.mp3", "audio/el-06_s.mp3",
  "audio/el-07_n.mp3", "audio/el-07_s.mp3", "audio/el-08_n.mp3", "audio/el-08_s.mp3",
  "audio/el-09_n.mp3", "audio/el-09_s.mp3", "audio/el-10_n.mp3", "audio/el-10_s.mp3",
  "audio/el-11_n.mp3", "audio/el-11_s.mp3", "audio/el-12_n.mp3", "audio/el-12_s.mp3",
  "audio/el-13_n.mp3", "audio/el-13_s.mp3", "audio/el-14_n.mp3", "audio/el-14_s.mp3",
  "audio/el-15_n.mp3", "audio/el-15_s.mp3", "audio/el-16_n.mp3", "audio/el-16_s.mp3",
  "audio/el-17_n.mp3", "audio/el-17_s.mp3", "audio/el-18_n.mp3", "audio/el-18_s.mp3",
  "audio/el-19_n.mp3", "audio/el-19_s.mp3", "audio/el-20_n.mp3", "audio/el-20_s.mp3",
  "audio/el-21_n.mp3", "audio/el-21_s.mp3", "audio/el-22_n.mp3", "audio/el-22_s.mp3",
  "audio/el-23_n.mp3", "audio/el-23_s.mp3", "audio/el-24_n.mp3", "audio/el-24_s.mp3",
  "audio/el-25_n.mp3", "audio/el-25_s.mp3", "audio/el-26_n.mp3", "audio/el-26_s.mp3",
  "audio/el-27_n.mp3", "audio/el-27_s.mp3", "audio/el-28_n.mp3", "audio/el-28_s.mp3",
  "audio/el-29_n.mp3", "audio/el-29_s.mp3", "audio/el-30_n.mp3", "audio/el-30_s.mp3",
  "audio/el-31_n.mp3", "audio/el-31_s.mp3", "audio/el-32_n.mp3", "audio/el-32_s.mp3",
  "audio/el-33_n.mp3", "audio/el-33_s.mp3", "audio/el-34_n.mp3", "audio/el-34_s.mp3",
  "audio/el-35_n.mp3", "audio/el-35_s.mp3", "audio/el-36_n.mp3", "audio/el-36_s.mp3",
  "audio/el-37_n.mp3", "audio/el-37_s.mp3", "audio/el-38_n.mp3", "audio/el-38_s.mp3",
  "audio/el-39_n.mp3", "audio/el-39_s.mp3", "audio/el-40_n.mp3", "audio/el-40_s.mp3",
  "audio/el-41_n.mp3", "audio/el-41_s.mp3", "audio/el-42_n.mp3", "audio/el-42_s.mp3",
  "audio/el-43_n.mp3", "audio/el-43_s.mp3", "audio/el-44_n.mp3", "audio/el-44_s.mp3",
  "audio/el-45_n.mp3", "audio/el-45_s.mp3", "audio/el-46_n.mp3", "audio/el-46_s.mp3",
  "audio/el-47_n.mp3", "audio/el-47_s.mp3", "audio/el-48_n.mp3", "audio/el-48_s.mp3",
  "audio/el-49_n.mp3", "audio/el-49_s.mp3", "audio/el-50_n.mp3", "audio/el-50_s.mp3",
  "audio/el-51_n.mp3", "audio/el-51_s.mp3", "audio/el-52_n.mp3", "audio/el-52_s.mp3",
  "audio/el-53_n.mp3", "audio/el-53_s.mp3", "audio/el-54_n.mp3", "audio/el-54_s.mp3",
  "audio/el-55_n.mp3", "audio/el-55_s.mp3", "audio/el-56_n.mp3", "audio/el-56_s.mp3",
  "audio/el-57_n.mp3", "audio/el-57_s.mp3", "audio/el-58_n.mp3", "audio/el-58_s.mp3",
  "audio/el-59_n.mp3", "audio/el-59_s.mp3", "audio/el-60_n.mp3", "audio/el-60_s.mp3",
  "audio/el-61_n.mp3", "audio/el-61_s.mp3", "audio/el-62_n.mp3", "audio/el-62_s.mp3",
  "audio/el-63_n.mp3", "audio/el-63_s.mp3", "audio/el-64_n.mp3", "audio/el-64_s.mp3",
  "audio/el-65_n.mp3", "audio/el-65_s.mp3", "audio/el-66_n.mp3", "audio/el-66_s.mp3",
  "audio/el-67_n.mp3", "audio/el-67_s.mp3", "audio/el-68_n.mp3", "audio/el-68_s.mp3",
  "audio/el-69_n.mp3", "audio/el-69_s.mp3", "audio/el-70_n.mp3", "audio/el-70_s.mp3",
  "audio/el-71_n.mp3", "audio/el-71_s.mp3", "audio/el-72_n.mp3", "audio/el-72_s.mp3",
  "audio/el-73_n.mp3", "audio/el-73_s.mp3", "audio/el-74_n.mp3", "audio/el-74_s.mp3",
  "audio/el-75_n.mp3", "audio/el-75_s.mp3",
  "audio/el-76_n.mp3", "audio/el-76_s.mp3", "audio/el-77_n.mp3", "audio/el-77_s.mp3",
  "audio/el-78_n.mp3", "audio/el-78_s.mp3", "audio/el-79_n.mp3", "audio/el-79_s.mp3",
  "audio/el-80_n.mp3", "audio/el-80_s.mp3", "audio/el-81_n.mp3", "audio/el-81_s.mp3",
  "audio/el-82_n.mp3", "audio/el-82_s.mp3", "audio/el-83_n.mp3", "audio/el-83_s.mp3",
  "audio/el-84_n.mp3", "audio/el-84_s.mp3", "audio/el-85_n.mp3", "audio/el-85_s.mp3",
  "audio/el-86_n.mp3", "audio/el-86_s.mp3", "audio/el-87_n.mp3", "audio/el-87_s.mp3",
  "audio/el-88_n.mp3", "audio/el-88_s.mp3", "audio/el-89_n.mp3", "audio/el-89_s.mp3",
  "audio/el-90_n.mp3", "audio/el-90_s.mp3",
  "fonts/zkg-medium.woff2", "fonts/zkg-bold.woff2", "fonts/zkg-black.woff2",
  "fonts/chakra-medium.woff2", "fonts/chakra-semibold.woff2", "fonts/chakra-bold.woff2",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/maskable-512.png"
];
// v1.48.3 アップデートを速く：絵・音・アイコン（img/ audio/ icons/）は前の版に保存ずみなら、それをそのまま使う（約15MB→約6MB）。
// 絵や音を「同じ名前のまま」差しかえたときは ASSET_REV を1つ上げる（全部取り直す）
const ASSET_REV = "1";
const KEEP = /^(img|audio|icons)\//;
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION), olds = [];
    for (const k of await caches.keys()) {
      if (k === VERSION) continue;
      const oc = await caches.open(k), mk = await oc.match("asset-rev");
      if ((mk ? await mk.text() : "1") === ASSET_REV) olds.push(oc); // 目印のない古い版（〜1.48.2）は 1 とみなす
    }
    await Promise.all(FILES.map(async f => {
      if (KEEP.test(f)) for (const oc of olds) { const hit = await oc.match(f); if (hit) return c.put(f, hit); }
      const r = await fetch(new Request(f, { cache: "reload" }));
      if (!r.ok) throw new Error(f + " " + r.status);
      return c.put(f, r);
    }));
    await c.put("asset-rev", new Response(ASSET_REV));
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("message", e => { if (e.data === "skip") self.skipWaiting(); });
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // スプレッドシートへの通信はそのまま
  // 問題データは「新しいのがあれば新しいの」、なければ保存したもの
  const dj = ["questions", "strokes"].find(n => url.pathname.endsWith("/data/" + n + ".json"));
  if (dj) {
    const key = "data/" + dj + ".json";
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put(key, cp)); return r; }).catch(() => caches.match(key)));
    return;
  }
  // v1.12.0 リスニングの音声：iPhoneは「一部だけちょうだい」（Range）で読みに来るので、保存した音声から切り出して返す
  if (url.pathname.includes("/audio/")) {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req.url).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req.url, cp)); } return r; })).then(async r => {
      const range = req.headers.get("range");
      if (!range || !r || r.status !== 200) return r;
      const buf = await r.arrayBuffer(), m = /bytes=(\d*)-(\d*)/.exec(range) || [], size = buf.byteLength;
      const start = m[1] ? +m[1] : 0, end = m[2] ? Math.min(+m[2], size - 1) : size - 1;
      return new Response(buf.slice(start, end + 1), { status: 206, headers: { "Content-Type": "audio/mpeg", "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1), "Accept-Ranges": "bytes" } });
    }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).catch(() => caches.match("index.html"))));
});
