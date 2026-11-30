/* Kalono Service Worker: hält die App offline verfügbar. Anfragen an Claude und Open Food Facts gehen immer direkt ins Netz. */
const VERSION = "kalono-v1";
const SHELL = ["./", "index.html", "manifest.webmanifest", "vendor/anthropic-sdk.js", "vendor/zxing.min.js",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", e=>{ e.waitUntil(caches.open(VERSION).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())); });
self.addEventListener("activate", e=>{ e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==VERSION && k!=="kalono-fonts").map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener("fetch", e=>{
  const req = e.request; if (req.method!=="GET") return;
  const url = new URL(req.url);
  if (url.origin===self.location.origin){
    // Zuerst aus dem Cache (schnell, offline), im Hintergrund aktualisieren
    e.respondWith(caches.open(VERSION).then(async cache=>{
      const key = req.mode==="navigate" ? "index.html" : req;
      const hit = await cache.match(key, {ignoreSearch:req.mode==="navigate"});
      const net = fetch(req).then(res=>{ if (res.ok) cache.put(key, res.clone()); return res; }).catch(()=>null);
      return hit || (await net) || new Response("Offline", {status:503});
    }));
  } else if (url.hostname==="fonts.googleapis.com" || url.hostname==="fonts.gstatic.com"){
    e.respondWith(caches.open("kalono-fonts").then(async cache=>{
      const hit = await cache.match(req);
      if (hit) return hit;
      try{ const res = await fetch(req); cache.put(req, res.clone()); return res; }catch(err){ return new Response("", {status:503}); }
    }));
  }
});
