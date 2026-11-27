// Escritório Macena — funciona sem internet.
// Guarda o app e as bibliotecas no aparelho; os dados do Supabase nunca são guardados aqui
// (eles ficam na cópia local do próprio app e na fila de envio).
const VERSAO = "escritorio-macena-v10";
const ARQUIVOS = [
  "./", "./index.html", "./manifest.json", "./icone-192.png", "./icone-512.png",
  "https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.min.js",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2",
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSAO).then(c => Promise.all(ARQUIVOS.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.hostname.endsWith("supabase.co")) return;        // dados: sempre pela rede
  if (req.mode === "navigate" || url.pathname.endsWith("index.html")) {             // a página: rede primeiro (pega atualizações)
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(VERSAO).then(x => x.put("./index.html", c)); return r; })
      .catch(() => caches.match("./index.html")));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {          // bibliotecas e fontes: cópia salva primeiro
    if (r.ok || r.type === "opaque") { const c = r.clone(); caches.open(VERSAO).then(x => x.put(req, c)); }
    return r;
  })));
});

// Avisos da Sofia: chegam mesmo com o app em segundo plano ou fechado
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { corpo: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.titulo || "Sofia · Recepção", {
    body: d.corpo || "Você tem um recado no escritório.", icon: "icone-192.png", badge: "icone-192.png",
    tag: d.tag || "sofia", renotify: true, data: { url: d.url || "./#sofia" }
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "./#sofia", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if (c.url.startsWith(self.registration.scope)) { c.navigate(url); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
