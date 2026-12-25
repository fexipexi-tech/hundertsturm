// Speichert das Spiel auf dem Gerät, damit es ohne Internet läuft
const CACHE = "hundertsturm-0b382acc2d";
const FILES = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", "favicon.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(names => Promise.all(names.filter(n => n.startsWith("hundertsturm-") && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const { request } = e;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  if (request.mode !== "navigate") return e.respondWith(caches.match(request).then(hit => hit || fetch(request)));
  // Das Spiel selbst: erst die neueste Version aus dem Netz, nach 3 Sekunden oder ohne Netz die gespeicherte
  e.respondWith((async () => {
    const saved = () => caches.match("./"), stop = new AbortController(), timer = setTimeout(() => stop.abort(), 3000);
    try {
      const fresh = await fetch(request.url, { cache: "no-cache", signal: stop.signal });
      if (!fresh.ok) return (await saved()) || fresh;
      const body = await fresh.blob(); // erst ganz laden, sonst bricht ein langsames Netz mittendrin ab
      const page = () => new Response(body, { headers: { "Content-Type": "text/html; charset=utf-8" } });
      await (await caches.open(CACHE)).put("./", page()); return page();
    } catch { return (await saved()) || Response.error(); } finally { clearTimeout(timer); }
  })());
});
