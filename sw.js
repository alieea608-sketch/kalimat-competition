var C = "kalimat-v3";
var A = ["./", "index.html", "style.css", "script.js", "config.js", "manifest.webmanifest", "logo.png", "icon-192.png", "icon-512.png"];
self.addEventListener("install", function (e) {
  /* تخزين كل ملف على حدة حتى لا يفشل التثبيت كله بسبب ملف ناقص */
  e.waitUntil(caches.open(C).then(function (c) {
    return Promise.all(A.map(function (f) { return c.add(f).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (k) {
    return Promise.all(k.filter(function (x) { return x !== C; }).map(function (x) { return caches.delete(x); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var u = new URL(r.url);
  if (u.origin !== location.origin && !/cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com|www\.gstatic\.com/.test(u.host)) return;
  var mine = u.origin === location.origin; /* ملفات الموقع: الشبكة أولاً ثم الكاش عند انقطاع الإنترنت */
  e.respondWith(caches.open(C).then(function (c) {
    return c.match(r, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(r, mine ? { cache: "no-cache" } : undefined).then(function (res) {
        if (res && (res.ok || res.type === "opaque")) c.put(r, res.clone());
        return res;
      }).catch(function () { return hit; });
      return mine ? net : (hit || net);
    });
  }));
});
