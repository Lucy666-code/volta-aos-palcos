var V="vp-v120",IMG="vp-img-1",F=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png"],FI=["cdj-sheet0.jpg","cdj-sheet1.jpg","cdj-exploded.jpg"];
/* imagens grandes da CDJ ficam num cache fixo (IMG): não são baixadas de novo a cada versão nova do app. Se trocar alguma imagem, suba IMG pra vp-img-2 */
self.addEventListener("install",function(e){e.waitUntil(Promise.all([
 caches.open(V).then(function(c){return c.addAll(F.map(function(u){return new Request(u,{cache:"reload"})}))}),
 caches.open(IMG).then(function(c){return Promise.all(FI.map(function(u){return c.match(u).then(function(r){return r||c.add(new Request(u,{cache:"reload"}))})}))})
]).then(function(){return self.skipWaiting()}))});
/* versão nova ativada: recarrega as telas abertas do app (quem estava na cópia antiga já pula pra nova) */
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(k){var old=k.some(function(x){return x!==V&&x!==IMG&&/^vp-v/.test(x)});return Promise.all(k.filter(function(x){return x!==V&&x!==IMG}).map(function(x){return caches.delete(x)})).then(function(){return old})}).then(function(old){return self.clients.claim().then(function(){if(!old)return;return self.clients.matchAll({type:"window"}).then(function(cs){cs.forEach(function(c){try{c.navigate(c.url)}catch(x){}})})})}))});
function put(req,res){if(res&&res.ok){var cp=res.clone();caches.open(V).then(function(c){c.put(req,cp)})}return res}
/* página: abre NA HORA a cópia guardada e baixa a versão nova por trás; quando ela chega inteira e é diferente, recarrega a tela sozinho.
   (rede lenta que trava no meio não deixa mais o app preso carregando). Sem cópia guardada: vai pela rede. */
function page(e,u){var nav=e.request.mode==="navigate";
 function fb(){return caches.match(e.request,{ignoreSearch:true}).then(function(r){return r||(nav?caches.match("index.html"):null)})}
 return fb().then(function(cached){
  var net=fetch(e.request,{cache:"no-cache"}).then(function(res){if(!res||!res.ok)return null;var cp=res.clone();return caches.open(V).then(function(c){return c.put(new Request(u.pathname),cp)}).then(function(){
   if(nav&&cached){var a=cached.headers.get("last-modified")||"",b=res.headers.get("last-modified")||"";if(!(a&&b&&a===b))self.clients.get(e.resultingClientId||e.clientId).then(function(cl){if(cl)cl.navigate(cl.url)}).catch(function(){})}
   return res})}).catch(function(){return null});
  if(cached){e.waitUntil(net);return cached}
  return net.then(function(r){return r||Response.error()})})}
self.addEventListener("fetch",function(e){if(e.request.method!=="GET")return;var u=new URL(e.request.url);if(u.origin!==location.origin||/widget-(iphone|loader)\.js$|\/widgets(\.html|\/)/.test(u.pathname))return;
 if(e.request.mode==="navigate"||/\/(index\.html)?$/.test(u.pathname)){e.respondWith(page(e,u));return}
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(function(r){return r||fetch(e.request).then(function(res){return put(e.request,res)})}))});
/* avisos do Jarvis (Web Push mandado pelo Mac) */
self.addEventListener("push",function(e){var d={};try{d=e.data?e.data.json():{}}catch(x){d={body:e.data&&e.data.text()}}
 e.waitUntil(self.registration.showNotification(d.title||"Jarvis",{body:d.body||"Tarefa concluída no Mac.",icon:"icon-192.png",badge:"icon-192.png",tag:"jarvis-"+Date.now(),data:{url:d.url||"./"}}))});
self.addEventListener("notificationclick",function(e){e.notification.close();var u=(e.notification.data&&e.notification.data.url)||"./";
 e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(function(cs){for(var i=0;i<cs.length;i++){if("focus"in cs[i]){var c=cs[i];try{c.postMessage({abrir:u})}catch(x){}return c.focus()}}return self.clients.openWindow(u)}))});
/* 12/12: com o app aberto, o aviso também leva pro lugar certo (ex.: #gig=ID abre a gig que o Jarvis cadastrou) */
