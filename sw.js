/* Permite abrir la app sin conexión. Hay que subir VERSION en cada cambio para que llegue a los móviles. */
const VERSION='3',CACHE='diario-gimnasio-'+VERSION;
const ARCHIVOS=['./','almacen.js','manifest.webmanifest','iconos/icono-180.png','iconos/icono-192.png','iconos/icono-512.png',
  ...[400,500,600].map(n=>`fuentes/barlow-latin-${n}-normal.woff2`),...[600,700].map(n=>`fuentes/saira-condensed-latin-${n}-normal.woff2`)];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await c.addAll(ARCHIVOS.map(u=>new Request(u,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('diario-gimnasio-')&&k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    return await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})||fetch(e.request);
  })());
});
