// Keeps the app opening without a connection. The app's own files come from the network when it answers within a few seconds
// (so an update shows up the next time the app opens online) and from the copy kept here otherwise. Fonts are kept once loaded.
const CACHE="power-note-v1";
// The dragon's films: the page itself fetches them whole and keeps them in this cache (see MOV_BOX in index.html), so nothing here answers for them.
const MOVIES="power-note-movie-v1";
const CORE=["./","./index.html","./manifest.json","./apple-touch-icon.png","./icon-192.png","./icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));});
// Only this app's own old caches are removed: other apps on the same site (github.io) keep theirs.
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==MOVIES&&k.startsWith("power-note-")).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
const within=(p,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error("slow")),ms);p.then(v=>{clearTimeout(t);res(v);},e=>{clearTimeout(t);rej(e);});});
self.addEventListener("fetch",e=>{
  const r=e.request; if(r.method!=="GET")return;
  const u=new URL(r.url);
  if(u.origin===self.location.origin&&/\/movie\/[a-z0-9]+\.mp4$/.test(u.pathname))return;
  if(u.origin===self.location.origin){
    // The whole file has to arrive within 4 seconds and be a good answer (not a 404 or 503 page); otherwise the kept copy opens.
    // A slow download still finishes in the background and is kept for next time.
    const got=fetch(r).then(res=>res&&res.ok?res.blob().then(b=>new Response(b,{status:res.status,statusText:res.statusText,headers:res.headers})):Promise.reject(new Error("bad")));
    e.waitUntil(got.then(res=>caches.open(CACHE).then(c=>c.put(r,res.clone())),()=>{}));
    e.respondWith(within(got.then(res=>res.clone()),4000)
      .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==="navigate"?caches.match("./"):null)).then(m=>m||got.then(res=>res.clone(),()=>fetch(r)))));
  }else if(u.hostname==="fonts.googleapis.com"||u.hostname==="fonts.gstatic.com"){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res&&(res.ok||res.type==="opaque")){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));}return res;})));
  }
});
