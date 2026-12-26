// Madrid Ahora: funciona como app y abre aunque falle la conexión
const V="ma-45fa503";
const SHELL=["./","index.html","css/app.css","js/app.js","js/data.js","js/i18n.js","js/extra.js","js/tour.js","manifest.webmanifest","qr.svg","og.png","icons/icon-192.png","icons/icon-512.png","vendor/leaflet/leaflet.js","vendor/leaflet/leaflet.css"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==location.origin)return; // mapas y otros sitios: directo a la red
  // datos y página: primero la red (siempre lo último), si no hay conexión, lo guardado
  // si el servidor falla (404/5xx) o no hay red, se usa la última copia buena: la web nunca sale «desnuda»
  const saved=()=>caches.match(e.request,{ignoreSearch:true});
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(V).then(c=>c.put(e.request,cp));return r}return saved().then(c=>c||r)}).catch(()=>saved().then(r=>r||caches.match("index.html"))));
});
