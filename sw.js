/* K - funzionamento offline. Cambia VERSIONE a ogni aggiornamento. */
var VERSIONE = "k-v31";
var BASE = ["./", "./index.html", "./manifest.webmanifest", "./firebase-config.js", "./icon-180.png", "./icon-192.png", "./icon-512.png"];
var SDK = ["app", "auth", "firestore"].map(function (n) { return "https://www.gstatic.com/firebasejs/10.12.2/firebase-" + n + ".js"; });
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSIONE).then(function (c) {
    return c.addAll(BASE.map(function (u) { return new Request(u, { cache: "reload" }); })).then(function () {
      return Promise.all(SDK.map(function (u) { return c.add(u).catch(function () {}); }));
    });
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSIONE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
/* Gestisce solo i file dell'app, i font e la libreria di sincronizzazione.
   Le richieste ai server di sincronizzazione passano sempre dalla rete. */
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var h = new URL(e.request.url);
  var mio = h.origin === self.location.origin;
  var lib = h.hostname === "www.gstatic.com" && h.pathname.indexOf("/firebasejs/") === 0;
  var font = h.hostname === "cdn.jsdelivr.net";
  if (!mio && !lib && !font) return;
  e.respondWith(caches.open(VERSIONE).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
      var rete = fetch(e.request).then(function (r) { if (r && (r.ok || r.type === "opaque")) c.put(e.request, r.clone()); return r; }).catch(function () { return hit; });
      return hit || rete;
    });
  }));
});
