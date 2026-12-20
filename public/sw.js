// 화면 껍데기만 캐시. 작업 데이터와 API 응답은 캐시하지 않는다.
const C = "shell-v1";
self.addEventListener("install", (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(["/", "/talk", "/result", "/station"]))));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== C).map((k) => caches.delete(k))))));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.pathname.startsWith("/api/")) return;
  e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(C).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
