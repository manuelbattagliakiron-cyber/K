/* K - funzionamento offline. Cambia VERSIONE a ogni aggiornamento. */
var VERSIONE = "k-v56";
var BASE = ["./", "./index.html", "./manifest.webmanifest", "./firebase-config.js", "./icon-180.png", "./icon-192.png", "./icon-512.png"];
var SDK = ["app", "auth", "firestore"].map(function (n) { return "https://www.gstatic.com/firebasejs/10.12.2/firebase-" + n + ".js"; });
var PDF = ["pdf.min.js", "pdf.worker.min.js"].map(function (n) { return "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/" + n; });
/* Librerie esterne: se c'e' gia' una copia salvata la riuso, cosi' un aggiornamento con poca rete non toglie nulla */
function libreria(c, u) {
  return caches.match(u).then(function (r) { return r && r.type !== "opaque" ? c.put(u, r) : c.add(u); }).catch(function () {});
}
/* Font gia' scaricati: li porto nella nuova versione */
function font(c) {
  return caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSIONE; }).map(function (k) {
    return caches.open(k).then(function (o) { return o.keys().then(function (rs) { return Promise.all(rs.filter(function (r) { return r.url.indexOf("https://cdn.jsdelivr.net/") === 0; }).map(function (r) { return o.match(r).then(function (x) { return x && c.put(r, x); }); })); }); });
  })); }).catch(function () {});
}
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSIONE).then(function (c) {
    return c.addAll(BASE.map(function (u) { return new Request(u, { cache: "reload" }); })).then(function () {
      return Promise.all(SDK.concat(PDF).map(function (u) { return libreria(c, u); }).concat([font(c)]));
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
  var pdf = h.hostname === "cdnjs.cloudflare.com" && h.pathname.indexOf("/ajax/libs/pdf.js/") === 0;
  var car = h.hostname === "cdn.jsdelivr.net";
  if (!mio && !lib && !pdf && !car) return;
  e.respondWith(caches.open(VERSIONE).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
      if (hit && (lib || pdf)) return hit;   /* versione fissa: non serve riscaricarla */
      var rete = fetch(e.request).then(function (r) { if (r && (r.ok || r.type === "opaque")) c.put(e.request, r.clone()); return r; }).catch(function () { return hit; });
      return hit || rete;
    });
  }));
});
