/* Memoria de la app: todo se guarda en este dispositivo (IndexedDB). Nada se envía a internet. */
const almacen=(()=>{
  const urls=new Map();
  const espera=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const abierta=new Promise((ok,no)=>{
    const r=indexedDB.open('diario-gimnasio',1);
    r.onupgradeneeded=()=>{r.result.createObjectStore('datos');r.result.createObjectStore('fotos')};
    r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);
  });
  abierta.catch(()=>{});
  const leer=async(almacen,f)=>espera(f((await abierta).transaction(almacen).objectStore(almacen)));
  /* se da por guardado cuando termina la transacción, no antes */
  const escribir=async(almacen,f)=>{
    const t=(await abierta).transaction(almacen,'readwrite');
    return new Promise((ok,no)=>{t.oncomplete=()=>ok();t.onabort=t.onerror=()=>no(t.error);f(t.objectStore(almacen))});
  };
  const recordar=(id,blob)=>{if(urls.has(id))URL.revokeObjectURL(urls.get(id));urls.set(id,URL.createObjectURL(blob))};
  const lista=(async()=>{
    const[ids,blobs]=await Promise.all([leer('fotos',s=>s.getAllKeys()),leer('fotos',s=>s.getAll())]);
    ids.forEach((id,i)=>recordar(id,blobs[i]));
  })();
  lista.catch(()=>{});
  const guardarFoto=async(id,blob)=>{await escribir('fotos',s=>s.put(blob,id));recordar(id,blob)};

  const db={
    doc:p=>({set:d=>escribir('datos',s=>s.put(d,p)),delete:()=>escribir('datos',s=>s.delete(p))}),
    collection:c=>({onSnapshot(cb,fallo){
      const rango=IDBKeyRange.bound(c+'/',c+'/\uffff');
      Promise.all([leer('datos',s=>s.getAllKeys(rango)),leer('datos',s=>s.getAll(rango))])
        .then(([k,v])=>cb({metadata:{fromCache:false},docs:k.map((x,i)=>({id:x.slice(c.length+1),data:()=>v[i]}))}))
        .catch(fallo);
    }})
  };
  const assets={
    async upload(blob){const id=crypto.randomUUID();await guardarFoto(id,blob);return{id}},
    async delete(id){await escribir('fotos',s=>s.delete(id));if(urls.has(id)){URL.revokeObjectURL(urls.get(id));urls.delete(id)}}
  };
  const downloads={async save({filename,data}){
    const f=new File([data],filename,{type:data.type||(filename.endsWith('.csv')?'text/csv':'application/json')});
    /* en el móvil, el menú Compartir permite guardarlo en Archivos o enviarlo */
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){
      try{return await navigator.share({files:[f]})}
      catch(e){if(e.name==='AbortError')throw{code:'declined'}}
    }
    const a=document.createElement('a'),u=URL.createObjectURL(f);
    a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);
  }};
  const texto=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(b)});

  navigator.storage?.persist?.().catch(()=>{});
  return{
    url:id=>urls.get(id)||'',
    async use(n){await abierta;await lista;return{db,assets,downloads}[n]},
    async exportar(){
      const ids=await leer('fotos',s=>s.getAllKeys()),o={};
      for(const id of ids)o[id]=await texto(await leer('fotos',s=>s.get(id)));
      return o;
    },
    async importar(fotos){
      for(const[id,t]of Object.entries(fotos||{}))
        if(/^[\w-]{1,80}$/.test(id)&&/^data:image\/(jpeg|png|webp);base64,/.test(t))await guardarFoto(id,await(await fetch(t)).blob());
    }
  };
})();
