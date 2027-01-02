/* Permite abrir la app sin conexión. Hay que subir VERSION en cada cambio para que llegue a los móviles. */
const VERSION='19',CACHE='diario-gimnasio-'+VERSION;
/* las animaciones van aparte para no descargarlas otra vez en cada versión: sube este número solo si cambia alguna ya publicada */
const ANIMACIONES='ejercicios-gimnasio-2';
const ARCHIVOS=['./','almacen.js','manifest.webmanifest','iconos/levantador-blanco-180.png','iconos/levantador-blanco-192.png','iconos/levantador-blanco-512.png',
  ...[400,500,600].map(n=>`fuentes/barlow-latin-${n}-normal.woff2`),'fuentes/unbounded-latin-700-normal.woff2'];
const EJERCICIOS=['incline-leg-press','smith-machine-calf-raise','horizontal-leg-press','military-press-mancuernas','cable-lateral-raise','cable-rear-delt-fly',
  'incline-dumbbell-press','flat-dumbbell-press','cable-triceps-pushdown-2','overhead-cable-triceps-extension',
  'lat-pulldown','cable-pullover','ez-bar-curl-2','cable-hammer-curl-2',
  'hip-thrust','lying-leg-curl','hip-adduction-machine','hip-abduction-machine',
  'seated-leg-extension','high-to-low-cable-fly','cable-fly','low-to-high-cable-fly','pec-deck','v-grip-lat-pulldown',
  'dumbbell-wrist-curl','cable-reverse-wrist-curl','machine-crunch','reverse-barbell-curl'].flatMap(n=>[`ejercicios/discos/${n}-mini.webp`,`ejercicios/discos/${n}.webp`])
  .concat(['pierna','pecho','espalda','otros'].flatMap(n=>[`ejercicios/discos/dia-${n}.webp`,`ejercicios/discos/mapa-${n==='otros'?'otros-2':n}.webp`]),'ejercicios/discos/mapa.webp');
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await c.addAll(ARCHIVOS.map(u=>new Request(u,{cache:'reload'})));
  const a=await caches.open(ANIMACIONES);
  await Promise.all(EJERCICIOS.map(async u=>{if(!await a.match(u))await a.add(u).catch(()=>{})}));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(/^(diario|ejercicios)-gimnasio-/.test(k)&&k!==CACHE&&k!==ANIMACIONES)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith((async()=>{
    const anim=u.pathname.includes('/ejercicios/'),c=await caches.open(anim?ANIMACIONES:CACHE);
    const hit=await(anim?c.match(u.origin+u.pathname):c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true}));
    if(hit)return hit;
    const r=await fetch(e.request);
    if(anim&&r.ok)await c.put(e.request,r.clone());
    return r;
  })());
});
