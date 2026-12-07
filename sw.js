// Suara Terakhir service worker: after one visit the game opens without a connection.
// Same-origin files are fetched network-first, so a new deploy shows up on the next visit and the cache is
// only the fallback. Audio is left alone: it is about 120 MB and the game plays fine without it offline.
const VER = "st-1";
const CORE = ["./", "index.html", "adegan.css", "adegan.js", "cerita.js", "cerita.en.js", "manifest.webmanifest", "ikon-192.png", "ikon-512.png"];
const FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  // fonts: cached copy right away, refreshed in the background
  if (FONTS.test(req.url)){
    e.respondWith(caches.open(VER).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin || url.pathname.includes("/audio/") || /\/dasbor(\.html)?$/.test(url.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(VER);
    try {
      const r = await fetch(req);
      if (r.ok) c.put(req, r.clone());
      return r;
    } catch (err){
      const hit = await c.match(req, { ignoreSearch: true }) || (req.mode === "navigate" && await c.match("index.html"));
      if (hit) return hit;
      throw err;
    }
  })());
});
