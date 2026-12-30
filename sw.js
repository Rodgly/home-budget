/* Keeps the app on the device so it opens without internet. The version below is set by `node tools/release.mjs`. */
const V='09e4787df66e';
const FILES=["./index.html","./manifest.webmanifest","./css/app.css","./js/actions.js","./js/bank.js","./js/cloud.js","./js/config.js","./js/core.js","./js/dialogs.js","./js/excel.js","./js/icons.js","./js/mortgage.js","./js/payday.js","./js/portfolio.js","./js/split.js","./js/start.js","./js/store.js","./js/sync.js","./js/views.js","./fonts/figtree-latin-ext.woff2","./fonts/figtree-latin.woff2","./icons/icon-180.png","./icons/icon-192.png","./icons/icon-512.png"];
self.addEventListener('install',e=>e.waitUntil(caches.open('hb-'+V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('hb-')&&n!=='hb-'+V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/data/'))return;
 e.respondWith(caches.open('hb-'+V).then(async c=>await c.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'&&await c.match('./index.html'))||fetch(e.request)))});
