// V is also in index.html (?v=): a new address per version, so GitHub's cache can't hand out an older file next to newer ones.
// Opens from the phone first, so it works without signal; refreshes in the background when there is one.
var PRE=/\/trail-thu\//.test(self.registration.scope)?'thu-trail-':'trail-',V='22',NAME=PRE+V,FILES=['./','index.html','style.css','race.js','route.js','core.js','info.js','art.js','app.js','manifest.webmanifest','icon-192.png','apple-touch-icon.png','font/latin-600.woff2','font/latin-700.woff2','font/latin-ext-600.woff2','font/latin-ext-700.woff2','font/vietnamese-600.woff2','font/vietnamese-700.woff2'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(NAME).then(function(c){return Promise.all(FILES.map(function(f){return fetch(f+'?v='+V,{cache:'reload'}).then(function(r){if(!r.ok)throw new Error(f);return c.put(f,r);});}));}).then(function(){return self.skipWaiting();}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n.indexOf(PRE)===0&&n!==NAME;}).map(function(n){return caches.delete(n);}));}).then(function(){return self.clients.claim();}));});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET'||e.request.url.indexOf(self.registration.scope)!==0)return;
  e.respondWith(caches.open(NAME).then(function(c){return c.match(e.request,{ignoreSearch:true}).then(function(hit){return hit||fetch(e.request);});}));
});
