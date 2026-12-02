var V="vp-v59",IMG="vp-img-1",F=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png"],FI=["cdj-sheet0.jpg","cdj-sheet1.jpg","cdj-exploded.jpg"];
/* imagens grandes da CDJ ficam num cache fixo (IMG): não são baixadas de novo a cada versão nova do app. Se trocar alguma imagem, suba IMG pra vp-img-2 */
self.addEventListener("install",function(e){e.waitUntil(Promise.all([
 caches.open(V).then(function(c){return c.addAll(F.map(function(u){return new Request(u,{cache:"reload"})}))}),
 caches.open(IMG).then(function(c){return Promise.all(FI.map(function(u){return c.match(u).then(function(r){return r||c.add(new Request(u,{cache:"reload"}))})}))})
]).then(function(){return self.skipWaiting()}))});
/* versão nova ativada: recarrega as telas abertas do app (quem estava na cópia antiga já pula pra nova) */
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(k){var old=k.some(function(x){return x!==V&&x!==IMG&&/^vp-v/.test(x)});return Promise.all(k.filter(function(x){return x!==V&&x!==IMG}).map(function(x){return caches.delete(x)})).then(function(){return old})}).then(function(old){return self.clients.claim().then(function(){if(!old)return;return self.clients.matchAll({type:"window"}).then(function(cs){cs.forEach(function(c){try{c.navigate(c.url)}catch(x){}})})})}))});
function put(req,res){if(res&&res.ok){var cp=res.clone();caches.open(V).then(function(c){c.put(req,cp)})}return res}
/* página: rede primeiro; se a rede demorar mais de 6 s, cair ou responder erro (ex.: GitHub publicando), usa a cópia salva.
   Se abriu a cópia e a versão da rede chegar diferente, recarrega a tela sozinho (assim ninguém fica numa versão atrasada). */
function page(e,u){var nav=e.request.mode==="navigate";return new Promise(function(ok){var done=false,t=null,cached=null;
 function fb(){return caches.match(e.request,{ignoreSearch:true}).then(function(r){return r||(nav?caches.match("index.html"):null)})}
 function end(r){if(done||!r)return false;done=true;clearTimeout(t);ok(r);return true}
 function fresh(res){if(!nav||!cached)return;var a=cached.headers.get("last-modified")||"",b=res.headers.get("last-modified")||"";if(a&&b&&a===b)return;setTimeout(function(){self.clients.get(e.resultingClientId||e.clientId).then(function(c){if(c)c.navigate(c.url)}).catch(function(){})},400)}
 t=setTimeout(function(){fb().then(function(r){if(end(r))cached=r})},6000);
 fetch(e.request,{cache:"no-cache"}).then(function(res){if(res.ok){var r2=put(new Request(u.pathname),res);if(!end(r2))fresh(res);return}fb().then(function(r){if(!end(r))end(res)})}).catch(function(){fb().then(function(r){if(!end(r)&&!done){done=true;clearTimeout(t);ok(Response.error())}})})})}
self.addEventListener("fetch",function(e){if(e.request.method!=="GET")return;var u=new URL(e.request.url);if(u.origin!==location.origin||/widget-(iphone|loader)\.js$|\/widgets(\.html|\/)/.test(u.pathname))return;
 if(e.request.mode==="navigate"||/\/(index\.html)?$/.test(u.pathname)){e.respondWith(page(e,u));return}
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(function(r){return r||fetch(e.request).then(function(res){return put(e.request,res)})}))});
