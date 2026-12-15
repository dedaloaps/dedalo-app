// Service worker: l'app si apre anche senza rete (i dati restano nella cache di Firestore).
const VERSION = "dedalo-v1.5.6";
const SHELL = [
  "./", "./index.html", "./app.js", "./config.js", "./manifest.webmanifest",
  "./sigillo-180.png", "./sigillo-192.png", "./sigillo-512.png", "./sigillo-96.png", "./favicon.ico", "./moneta.webp", "./fonts/lora.woff", "./enti.json", "./rilievi.json", "./lavori.json",

];
const SDK_HOSTS = ["www.gstatic.com"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  const sdk = SDK_HOSTS.includes(url.hostname) && (url.hostname !== "www.gstatic.com" || url.pathname.startsWith("/firebasejs/"));
  if (!same && !sdk) return; // Firestore, Auth, Drive: sempre in rete
  if (same && url.pathname.endsWith(".mp4")) return; // video: direttamente dal server (serve lo streaming a pezzi)
  if (same && (req.mode === "navigate" || url.pathname.endsWith(".js") || url.pathname.endsWith(".json"))) {
    // rete prima, cache se offline: gli aggiornamenti arrivano subito
    // no-cache: chiede sempre al server la versione aggiornata (GitHub Pages altrimenti la tiene 10 minuti)
    e.respondWith((req.mode === "navigate" ? fetch(req) : fetch(req.url, { cache: "no-cache" })).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); return r; })
      .catch(() => caches.match(req).then(r => r || caches.match("./index.html"))));
    return;
  }
  // cache prima (icone, SDK, font)
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === "opaque") { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); }
    return r;
  })));
});

// Notifiche di allarme (inviate dal controllo automatico su GitHub)
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: "Dedalo", body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Dedalo", {
    body: d.body || "", tag: d.tag || "dedalo", renotify: true, requireInteraction: true,
    vibrate: [500, 200, 500, 200, 500], icon: "sigillo-192.png", badge: "sigillo-96.png", data: { url: d.url || "./", open: d.open || "" }
  }));
});
// tocco sulla notifica: porta in primo piano l'app (sulla chat se è un messaggio)
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const data = e.notification.data || {};
  const url = new URL(data.url || "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const c of list) if ("focus" in c) { if (data.open) c.postMessage({ open: data.open }); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
