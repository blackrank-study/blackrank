/* BLACK RANK service worker — 電波がなくても動くように保存する */
const VERSION = "br-1.10.0";
const FILES = [
  "./", "index.html", "manifest.webmanifest", "css/app.css",
  "js/config.js", "js/sfx.js", "js/figs.js", "js/gems.js", "js/store.js", "js/engine.js", "js/app.js",
  "data/questions.json",
  "fonts/zkg-medium.woff2", "fonts/zkg-bold.woff2", "fonts/zkg-black.woff2",
  "fonts/chakra-medium.woff2", "fonts/chakra-semibold.woff2", "fonts/chakra-bold.woff2",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/maskable-512.png"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))));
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
  if (url.pathname.endsWith("/data/questions.json")) {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put("data/questions.json", cp)); return r; }).catch(() => caches.match("data/questions.json")));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).catch(() => caches.match("index.html"))));
});
