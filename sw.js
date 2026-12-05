/* Service worker: الشبكة أولاً لملفات الموقع (تحديثات فورية)، مع تخزين المكتبات الكبيرة للعمل بدونها.
   طلبات Firebase وأي نطاق خارجي لا تمرّ من هنا. */
const V='sindbad-v1',CORE=['./','index.html','manifest.json','css/style.css','css/shell.css','css/login.css'],BIG=/\/js\/vendor\/|\/fonts\/|\/icons\//;
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).catch(()=>{}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin)return;
 if(BIG.test(u.pathname)){e.respondWith(caches.match(r).then(h=>h||fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(V).then(c=>c.put(r,y))}return x})));return}
 e.respondWith(fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(V).then(c=>c.put(r,y))}return x}).catch(()=>caches.match(r).then(h=>h||(r.mode==='navigate'?caches.match('index.html'):Response.error()))))});
