/* ================= V6 · revisão geral (01/12/2026) =================
   busca em tudo, cobrar cachê no WhatsApp com Pix, compartilhar gig, gig no calendário (.ics),
   checklist do equipamento por gig, planilha de cachês, iniciais certas, volta que já passou,
   radar some sem gig, dica do mapa no PC, teclado nos cartões, contagem vira na hora */
var V6={};
function v6g(id){return S.gigs.filter(function(x){return x.id==id})[0]}
function v6p(id){return S.pay.filter(function(x){return x.id==id})[0]}
function v6fine(){try{return matchMedia("(pointer:fine)").matches}catch(e){return false}}

/* ---------- iniciais: "Marcos (D-Edge)" vira "M", "Ana Paula" vira "AP" ---------- */
function v6ini(n){var w=String(n||"").replace(/\(.*?\)/g," ").replace(/[^\p{L}\p{N}\s]/gu," ").trim().split(/\s+/).filter(Boolean);return w.length?(w[0].charAt(0)+(w[1]?w[1].charAt(0):"")).toUpperCase():"?"}
var v6_cRow=cRow;cRow=function(c){var h=v6_cRow(c);return h.replace(/<div class="av">[^<]*<\/div>/,'<div class="av">'+esc(v6ini(c.name))+"</div>").replace(" Falei hoje</button>",'<span class="v6t"> Falei hoje</span></button>')};

/* ---------- volta aos palcos que já passou ---------- */
function v6voltaPast(){return!!(S.cfg.gig&&S.cfg.gig.slice(0,16)<lt(new Date()).slice(0,16))}
var v6_tk=ticker;ticker=function(){if(!v6voltaPast())return v6_tk();var g=S.cfg.gig;S.cfg.gig="";try{return v6_tk()}finally{S.cfg.gig=g}};
var v6_an=announce;announce=function(){if(!v6voltaPast())return v6_an();var g=new Date(S.cfg.gig),dd=Math.max(1,Math.round((new Date(today()+"T12:00")-new Date(S.cfg.gig.slice(0,10)+"T12:00"))/864e5)),pl=S.cfg.place||"",nx=nextGigT();
 V6.tx=["Obrigado a todo mundo que colou"+(pl?" em "+pl.split(",")[0].trim():"")+". Voltar pra cabine foi do jeito que eu sonhava. E isso é só o começo 🎧",nx&&!nx.volta?"Próxima parada: "+nx.t+", "+fd(nx.at.slice(0,10))+". Bora junto? 🔥":"Já tô preparando o próximo set. Onde vocês querem me ver tocar? Comenta aí 👇"];
 return'<div class="grp note">'+ic("check")+'<div class="grow"><b>Você voltou aos palcos há '+dd+(dd==1?" dia":" dias")+'</b><div class="s">Foi '+fd(S.cfg.gig.slice(0,10))+(pl?" · "+esc(pl):"")+'. Os textos de contagem saíram daqui. Se tiver uma nova data marcante, troque em Ajustes.</div></div><button class="btn g sm" onclick="goVolta()">Ajustes</button></div>'+
  V6.tx.map(function(t,i){return'<div class="grp pad v6tx"><div class="s" style="white-space:pre-line;color:var(--tx)">'+esc(t)+'</div><button class="btn g sm" style="margin-top:12px" onclick="v5copy(V6.tx['+i+'])">'+ic("copy")+" Copiar</button></div>"}).join("")};

/* ---------- Painel: sem gig, sem radar vazio (o aviso "Nenhuma gig marcada" já fala isso) ---------- */
var v6_rc=radarCard;radarCard=function(){try{var r=radarData();if(!r.ls.length&&!nextGigT())return""}catch(e){}return v6_rc()};

/* ---------- mapa: dica certa no PC ---------- */
var v6_gc=gCard;gCard=function(){var r=v6_gc.apply(this,arguments);try{if(v6fine()){var g=$("gcard");if(g&&g.innerHTML.indexOf("dois dedos")>0)g.innerHTML=g.innerHTML.replace("Toque num pin · arraste de lado para girar · dois dedos para zoom","Clique num pin · arraste para girar")}}catch(e){}return r};

/* ---------- passagem: "Marcar como feita" só depois da data ---------- */
var v6_tv=v5tview;v5tview=function(id){var r=v6_tv.apply(this,arguments);try{var t=S.trips.filter(function(x){return x.id==id})[0];if(t&&t.at&&t.at.slice(0,10)>today()){var b=document.querySelector('#shc .v5tva button[onclick^="v5done"]');if(b)b.remove()}}catch(e){}return r};

/* ---------- cobrar cachê no WhatsApp (com a chave Pix de Ajustes) ---------- */
function v6phone(name){var n=nz(String(name||"").replace(/\(.*?\)/g,"")).trim();if(!n)return"";var c=S.contacts.filter(function(c){var z=nz(String(c.name||"").replace(/\(.*?\)/g,"")).trim();return z&&(z==n||z.indexOf(n)==0||n.indexOf(z)==0)})[0];return c?String(c.phone||"").replace(/\D/g,""):""}
function v6cobrar(id){var p=v6p(id);if(!p)return;var v=Math.max(0,+p.val||0),s=Math.min(v,Math.max(0,+p.sinal||0)),f=v-s,who=String(p.who||"").replace(/\(.*?\)/g,"").trim().split(/\s+/)[0],nm=(S.cfg.name||"").trim();
 var t="Oi"+(who?", "+who:"")+"! Tudo certo? Passando pra lembrar do cachê de "+(p.title||"gig")+(p.date?" ("+fd(p.date)+")":"")+(f?": "+brl(f)+(s?" (o sinal de "+brl(s)+" já descontei)":""):"")+"."+(S.cfg.pix?"\nPix: "+S.cfg.pix:"")+"\nValeu demais!"+(nm?" "+nm:"");
 var ph=v6phone(p.who),wa=ph?(ph.length<=11?"55"+ph:ph):"";window.open("https://wa.me/"+wa+"?text="+encodeURIComponent(t),"_blank","noopener");if(!S.cfg.pix)toast("Dica: cadastre sua chave Pix em Ajustes e ela entra na mensagem")}
var v6_pr=pRow;pRow=function(p){var h=v6_pr(p);if(p.st=="Recebido"||!(+p.val>0)||(p.date&&p.date>today()))return h;return h.replace(/<\/div><\/div>$/,'<button class="v6cb" aria-label="Cobrar no WhatsApp: '+esc(p.title)+'" onclick="event.stopPropagation();v6cobrar(\''+p.id+'\')">'+ic("chat")+"Cobrar</button></div></div>")};

/* ---------- gig: compartilhar e salvar no calendário ---------- */
function v6gtxt(g){var d=new Date(g.at);return"🎧 "+g.title+"\n📅 "+DIAS[d.getDay()]+", "+d.getDate()+" de "+NM[d.getMonth()].toLowerCase()+" · "+pad(d.getHours())+"h"+(d.getMinutes()?pad(d.getMinutes()):"")+(g.end?" até "+g.end:"")+(g.loc?"\n📍 "+g.loc:"")+"\nBora? Te vejo na pista 🔥"}
function v6share(id){var g=v6g(id);if(!g||!g.at)return;var t=v6gtxt(g);if(navigator.share){navigator.share({text:t}).catch(function(){})}else v5copy(t)}
function v6ical(d){return d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+"T"+pad(d.getHours())+pad(d.getMinutes())+"00"}
function v6ics(id){var g=v6g(id);if(!g||!g.at)return;var a=new Date(g.at),b=new Date(a.getTime()+3*36e5);if(g.end&&/^\d{1,2}:\d{2}$/.test(g.end)){var q=g.end.split(":");b=new Date(a);b.setHours(+q[0],+q[1],0,0);if(b<=a)b.setDate(b.getDate()+1)}
 var tz=(window.GTZ||Intl.DateTimeFormat().resolvedOptions().timeZone||"America/Sao_Paulo"),L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Volta aos Palcos//PT-BR","BEGIN:VEVENT","UID:gig-"+g.id+"@volta-aos-palcos","DTSTAMP:"+icu(new Date().toISOString()),"DTSTART;TZID="+tz+":"+v6ical(a),"DTEND;TZID="+tz+":"+v6ical(b),"SUMMARY:"+ie("GIG "+g.title)];
 if(g.loc)L.push("LOCATION:"+ie(g.loc));L.push("DESCRIPTION:"+ie((g.who?"Contratante: "+g.who+"\n":"")+(g.notes||"")));
 [["-P1D","Amanhã tem gig"],["-PT3H","Gig em 3 horas"]].forEach(function(x){L.push("BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+ie(x[1]+": "+g.title),"TRIGGER:"+x[0],"END:VALARM")});
 L.push("END:VEVENT","END:VCALENDAR");dlf("gig-"+nz(g.title).replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40)+".ics",L.map(icf).join("\r\n")+"\r\n","text/calendar")}

/* ---------- checklist do equipamento (modelo em Ajustes) ---------- */
var V6KIT="Pen drives com o set (e um de backup)\nFones de ouvido\nCabo e adaptador RCA\nCarregador e bateria do celular\nHorário e rider confirmados com a casa\nRoupa do set";
function v6kitL(){return String(S.cfg.kit==null?V6KIT:S.cfg.kit).split(/\n/).map(function(x){return x.trim()}).filter(Boolean)}
function v6kit(id){var g=v6g(id);if(!g||!g.at)return;var tt="Equipamento · "+g.title,ex=S.tasks.filter(function(t){return t.gigId==id&&t.title==tt})[0];if(ex){openForm("tarefa",ex.id);return}
 var L=v6kitL();if(!L.length){toast("Monte a lista do equipamento em Ajustes","err");return}var d=new Date(g.at.slice(0,10)+"T12:00");d.setDate(d.getDate()-1);var due=iso(d)<today()?g.at.slice(0,10):iso(d);
 if(due<today())due=today();var t={id:uid(),title:tt,due:due,tm:"",pri:"alta",gigId:id,goal:"",cat:"Equipamento",rec:"",done:false,sub:L.map(function(x){return{id:uid(),t:x,d:0}})};S.tasks.push(t);save();closeSheet(1);render();toast("Checklist criado pra "+fd(due)+" · "+L.length+" itens")}

/* ---------- ações extras nas folhas + foco no 1º campo no PC ---------- */
var v6_of=openForm;openForm=function(k,id,pre){var r=v6_of.apply(this,arguments);try{v6fx(k,id)}catch(e){}return r};
function v6fx(k,id){var a=document.querySelector("#shc .fact"),add=[];
 if(a&&id&&k=="gig"&&v6g(id)){add.push(["v6share('"+id+"')","share","Compartilhar"],["v6ics('"+id+"')","cal","No calendário"],["v6kit('"+id+"')","list","Equipamento"])}
 if(a&&id&&k=="cache"){var p=v6p(id);if(p&&p.st!="Recebido"&&+p.val>0)add.push(["v6cobrar('"+id+"')","chat","Cobrar no WhatsApp"])}
 add.reverse().forEach(function(x){a.insertAdjacentHTML("afterbegin",'<button type="button" class="fa" onclick="'+x[0]+'">'+ic(x[1])+"<span>"+x[2]+"</span></button>")});if(a&&add.length){a.style.setProperty("--n",a.children.length);a.classList.add("v6fa")}
 if(!id&&v6fine())setTimeout(function(){var c=$("shc"),i=c&&c.querySelector('.shb input[type=text]:not([readonly]),.shb textarea');if(i&&$("sh").classList.contains("on")&&!c.contains(document.activeElement)||(i&&document.activeElement&&document.activeElement.classList.contains("shx")))try{i.focus({preventScroll:true})}catch(e){}},480)}

/* ---------- planilha de cachês (abre no Excel, Numbers, Google Planilhas) ---------- */
function v6csv(){if(!S.pay.length){toast("Nenhum cachê pra exportar ainda","err");return}var c=function(v){v=String(v==null?"":v).replace(/\r?\n/g," ");if(/^[=+\-@]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'},n=function(v){return(+v||0).toFixed(2).replace(".",",")};
 var L=[["Data","Evento","Contratante","Valor (R$)","Sinal (R$)","Situação","Pago em","Notas"]];S.pay.slice().sort(function(a,b){return(a.date||"")<(b.date||"")?-1:1}).forEach(function(p){L.push([p.date?fd(p.date):"",p.title,p.who,n(p.val),n(p.sinal),p.st||"Pendente",p.pg?fd(p.pg):"",p.notes])});
 dlf("caches-volta-aos-palcos.csv","﻿"+L.map(function(r){return r.map(c).join(";")}).join("\r\n")+"\r\n","text/csv")}

/* ---------- Ajustes: Pix, equipamento, planilha ---------- */
var v6_cfg=pCfg;pCfg=function(){var h=v6_cfg(),k="<h2>Integrações</h2>",i=h.indexOf(k);
 var b='<h2>Gigs e cachês</h2><div class="grp pad"><label for="v6pix">Sua chave Pix</label><input id="v6pix" autocomplete="off" placeholder="E-mail, celular, CPF ou chave aleatória" value="'+esc(S.cfg.pix||"")+'" onchange="S.cfg.pix=this.value.trim();save();toast(\'Chave Pix salva\')"><div class="s" style="margin:6px 4px 14px">Entra na mensagem do botão Cobrar, nos cachês pendentes.</div>'+
  '<label for="v6kit">Checklist do equipamento</label><textarea id="v6kit" rows="6" placeholder="Um item por linha" onchange="S.cfg.kit=this.value;save();toast(\'Checklist salvo\')">'+esc(v6kitL().join("\n"))+'</textarea><div class="s" style="margin:6px 4px 0">Um item por linha. Na gig, toque em Equipamento e vira tarefa com checklist pro dia anterior.</div></div>'+
  '<div class="grp"><div class="row"><div class="grow"><div class="t">Planilha de cachês</div><div class="s">Todos os cachês em .csv, pro imposto ou pro contador</div></div><button class="btn g sm" onclick="v6csv()">Exportar</button></div></div>';
 return i<0?h+b:h.slice(0,i)+b+h.slice(i)};

/* ---------- busca em tudo (lupa no topo, ⌘K / Ctrl+K ou "/") ---------- */
var v6_hd=head;head=function(t,s,g){return v6_hd(t,s,(g||"")+'<button class="ib v6sb" aria-label="Buscar em tudo" data-tip="Buscar (⌘K)" onclick="v6search()">'+ic("search")+"</button>")};
function v6search(){SK="";$("shc").innerHTML='<div class="grab"></div><button class="shx" aria-label="Fechar" onclick="closeSheet()">'+ic("x")+'</button><h3>Buscar</h3><div class="v6sq">'+ic("search")+'<input id="v6q" type="search" autocomplete="off" enterkeyhint="search" placeholder="Gig, contato, tarefa, post, cachê, viagem…" oninput="v6sr()"></div><div id="v6r" aria-live="polite"></div>';shOpen();v6sr();setTimeout(function(){var i=$("v6q");if(i)try{i.focus()}catch(e){}},60)}
function v6sr(){var el=$("v6r");if(!el)return;var q=nz((($("v6q")||{}).value||"")).trim(),o=[],J=function(a){return a.filter(Boolean).join(" · ")};
 function add(k,id,i,t,s,x,d){if(q&&nz(x).indexOf(q)<0)return;o.push({k:k,id:id,i:i,t:t,s:s,d:d||""})}
 S.gigs.forEach(function(g){add("gig",g.id,"disc",g.title,J([g.at?fd(g.at.slice(0,10)):"",g.loc,g.who]),J([g.title,g.loc,g.who,g.notes]),g.at)});
 S.contacts.forEach(function(c){add("contato",c.id,"user",c.name,J([c.role,c.ig?"@"+c.ig:"",c.phone]),J([c.name,c.role,c.ig,c.phone,c.notes]))});
 S.pay.forEach(function(p){add("cache",p.id,"dollar",p.title,J([brl(p.val),p.st||"Pendente",p.who]),J([p.title,p.who,p.notes,p.st]),p.date)});
 S.tasks.forEach(function(t){add("tarefa",t.id,"list",t.title,J([t.due?fd(t.due):"sem prazo",t.done?"feita":"",t.cat]),J([t.title,t.cat,(t.sub||[]).map(function(x){return x.t}).join(" ")]),t.due)});
 S.posts.forEach(function(p){add("post",p.id,"play",p.title,J([p.plat,p.st,p.date?fd(p.date):""]),J([p.title,p.plat,p.notes,p.st]),p.date)});
 (S.trips||[]).forEach(function(t){add("viagem",t.id,"plane",(t.from?t.from+" → ":"")+(t.to||"Viagem"),J([t.at?fd(t.at.slice(0,10)):"",t.air,t.flight,t.code]),J([t.from,t.to,t.air,t.flight,t.code,t.hotel]),t.at)});
 S.goals.forEach(function(g){add("objetivo",g.id,"target",g.title,"Objetivo",g.title)});
 if(!q){el.innerHTML='<div class="s" style="margin:14px 6px">Digite pra procurar em gigs, contatos, cachês, tarefas, posts e viagens.</div>';return}
 var td=today();o.sort(function(a,b){var x=a.d&&a.d.slice(0,10)>=td?0:1,y=b.d&&b.d.slice(0,10)>=td?0:1;return x-y});
 el.innerHTML=o.length?'<div class="grp">'+o.slice(0,40).map(function(r){return'<button class="row mnb" onclick="openForm(\''+r.k+"','"+r.id+'\')"><span class="ic">'+ic(r.i)+'</span><span class="grow"><span class="t" style="display:block">'+esc(r.t||"(sem nome)")+'</span><span class="s">'+esc(r.s)+"</span></span></button>"}).join("")+"</div>"+(o.length>40?'<div class="s" style="margin:8px 6px">Mostrando 40 de '+o.length+". Escreva mais pra filtrar.</div>":""):'<div class="grp empty">'+ic("search")+"Nada encontrado pra “"+esc((($("v6q")||{}).value||"").trim())+"”.</div>"}
document.addEventListener("keydown",function(e){var a=document.activeElement,typing=a&&(a.tagName=="INPUT"||a.tagName=="TEXTAREA"||a.isContentEditable);
 if((e.metaKey||e.ctrlKey)&&(e.key=="k"||e.key=="K")){e.preventDefault();v6search();return}
 if(e.key=="/"&&!typing&&!$("sh").classList.contains("on")){e.preventDefault();v6search();return}
 /* cartões clicáveis também abrem com Enter/espaço */
 if((e.key=="Enter"||e.key==" ")&&!typing&&e.target&&e.target.matches&&e.target.matches("[data-v6k]")){e.preventDefault();e.target.click()}});

/* ---------- depois de cada tela: teclado nos cartões ---------- */
var v6_rn=render;render=function(){var r=v6_rn.apply(this,arguments);try{[].forEach.call(document.querySelectorAll("#app .v5bp,#app .kp,#app .cds,#app .rdr,#app [role=button]:not(button)"),function(x){if(!x.hasAttribute("tabindex"))x.setAttribute("tabindex","0");if(!x.hasAttribute("role"))x.setAttribute("role","button");x.setAttribute("data-v6k","")})}catch(e){}return r};

/* ---------- contagem chegou no zero: passa pra próxima gig sozinha ---------- */
setInterval(function(){try{if(tab=="painel"&&CDT&&V6.cdz!=CDT&&new Date(CDT)<=new Date()&&!busyUI()){V6.cdz=CDT;AEV=null;render()}}catch(e){}},5000);


/* ================= V6.2 · visual e uso ================= */
/* assistente minimizado: o número é "quantas sugestões além desta" */
var v6_as=v5asst;v5asst=function(){return v6_as().replace(/<span class="aib( hot)?">(\d+)<\/span>/,function(m,h,n){n=+n;return n>1?'<span class="aib'+(h||"")+'" aria-label="mais '+(n-1)+' sugestões">+'+(n-1)+"</span>":""})};

/* Conteúdos no celular: uma coluna por vez, com abas */
V6.kc="Ideia";
function v6kc(c){V6.kc=c;var k=document.querySelector(".v6kb");if(k)k.setAttribute("data-c",c);[].forEach.call(document.querySelectorAll(".v6kt button"),function(b){var on=b.getAttribute("data-c")==c;b.classList.toggle("on",on);b.setAttribute("aria-selected",on)})}
var v6_pc=pConteudos;pConteudos=function(){var h=v6_pc(),n={Ideia:0,Pronto:0,Postado:0};S.posts.forEach(function(p){n[n[p.st]!=null?p.st:"Ideia"]++});
 var t='<div class="apseg v6kt" role="tablist">'+[["Ideia","Ideias"],["Pronto","Prontos"],["Postado","Postados"]].map(function(x){var on=V6.kc==x[0];return'<button role="tab" data-c="'+x[0]+'" aria-selected="'+on+'" class="'+(on?"on":"")+'" onclick="v6kc(\''+x[0]+'\')">'+x[1]+" <b>"+n[x[0]]+"</b></button>"}).join("")+"</div>";
 return h.replace('<div class="v5kb">',t+'<div class="v5kb v6kb" data-c="'+V6.kc+'">')};

/* gig: seção "Depois da gig" pra anotar setlist e o que funcionou */
(function(){var f=FM.gig.f,i=-1;f.forEach(function(x,k){if(x[0]=="#"&&x[1]=="Preparação")i=k});if(i<0)i=f.length;if(!f.some(function(x){return x[0]=="post"}))f.splice(i,0,["#","Depois da gig","music","fold"],["post","Como foi","ta",0,{ph:"Setlist, tracks que funcionaram, como estava a pista, o que repetir..."}])})();

/* contato: atalhos e histórico de gigs e cachês com ele */
function v6match(a,b){var x=nz(String(a||"").replace(/\(.*?\)/g,"")).trim(),y=nz(String(b||"").replace(/\(.*?\)/g,"")).trim();return!!(x&&y&&(x==y||x.indexOf(y)==0||y.indexOf(x)==0))}
function v6ctx(id){var c=S.contacts.filter(function(x){return x.id==id})[0];if(!c)return;var sh=document.querySelector("#shc .shb");if(!sh)return;
 var ph=String(c.phone||"").replace(/\D/g,""),wa=ph.length<=11?"55"+ph:ph,ig=String(c.ig||"").replace(/^@/,"").trim(),Q=[];
 if(ph)Q.push('<a class="chip" href="https://wa.me/'+wa+'" target="_blank" rel="noopener">'+ic("chat")+"WhatsApp</a>",'<a class="chip" href="tel:'+ph+'">'+ic("phone")+"Ligar</a>");
 if(ig)Q.push('<a class="chip" href="https://instagram.com/'+encodeURIComponent(ig)+'" target="_blank" rel="noopener">'+ic("user")+"@"+esc(ig)+"</a>");
 Q.push('<button type="button" class="chip" onclick="closeSheet(1);talked(\''+id+'\')">'+ic("talk")+"Falei hoje</button>");
 sh.insertAdjacentHTML("afterbegin",'<div class="v6qa">'+Q.join("")+"</div>");
 var G_=S.gigs.filter(function(g){return g.at&&v6match(g.who,c.name)}).sort(function(a,b){return a.at<b.at?1:-1}),P_=S.pay.filter(function(p){return v6match(p.who,c.name)}),tot=0,rec=0;
 P_.forEach(function(p){var v=Math.max(0,+p.val||0);tot+=v;rec+=p.st=="Recebido"?v:Math.min(v,Math.max(0,+p.sinal||0))});
 if(!G_.length&&!P_.length)return;var a=document.querySelector("#shc .fact"),at=a?a.closest("section"):null;
 var h='<section class="fc v6hist"><div class="fch">'+ic("disc")+"<span>Histórico</span></div>"+(P_.length?'<div class="v6hk"><div><span class="mono">Cachês</span><b>'+brl(tot)+'</b></div><div><span class="mono">Recebido</span><b>'+brl(rec)+'</b></div><div><span class="mono">Gigs</span><b>'+G_.length+"</b></div></div>":"")+
  G_.slice(0,6).map(function(g){var d=new Date(g.at);return'<button type="button" class="row mnb" onclick="openForm(\'gig\',\''+g.id+'\')"><div class="date"><small>'+MES[d.getMonth()]+"</small><b>"+d.getDate()+'</b></div><span class="grow"><span class="t" style="display:block">'+esc(g.title)+'</span><span class="s">'+d.getFullYear()+(g.loc?" · "+esc(g.loc):"")+(+g.val?" · "+brl(g.val):"")+"</span></span></button>"}).join("")+"</section>";
 if(at)at.insertAdjacentHTML("beforebegin",h);else sh.insertAdjacentHTML("beforeend",h)}
var v6_fx1=v6fx;v6fx=function(k,id){v6_fx1(k,id);if(k=="contato"&&id)try{v6ctx(id)}catch(e){}};

/* passagem em tela cheia: o X não fica em cima do cartão */
var v6_tv2=v5tview;v5tview=function(id){var r=v6_tv2.apply(this,arguments);$("sh").classList.add("v6tv");return r};
var v6_cs=closeSheet;closeSheet=function(f){var s=$("sh");var r=v6_cs.apply(this,arguments);if(s&&!s.classList.contains("on"))s.classList.remove("v6tv");return r};
var v6_so=shOpen;shOpen=function(){var s=$("sh");if(s)s.classList.remove("v6tv");return v6_so.apply(this,arguments)};

/* Ajustes: seções que abrem e fecham, na ordem do que mais se usa */
function v6secO(){try{return JSON.parse(localStorage.getItem("vp-cfg-open")||'{"perfil":1}')}catch(e){return{perfil:1}}}
function v6secT(d){var o=v6secO();if(d.open)o[d.dataset.k]=1;else delete o[d.dataset.k];try{localStorage.setItem("vp-cfg-open",JSON.stringify(o))}catch(e){}}
var V6SEC=[["perfil","Perfil","user","Nome e data da volta",["Perfil"]],["gc","Gigs e cachês","dollar","Pix, equipamento, planilha",["Gigs e cachês"]],["ap","Aparência","spark","Cores, fundo, texto, animações",["Aparência","Tamanho do texto","Estilo dos botões","Desempenho"]],["lb","Lembretes","bell","Horário e criação automática",["Lembretes"]],["ig","Google, sincronização e widget","sync","Agenda, PC ↔ celular, widget do iPhone",["Integrações","Widget do iPhone"]],["dd","Dados e backup","cloud","Exportar, importar, cópias",["Dados e offline","Cópias automáticas"]]];
var v6_cfg2=pCfg;pCfg=function(){var h=v6wadd(v6_cfg2()),re=/<h2[^>]*>([\s\S]*?)<\/h2>/g,m,P=[],i0=-1,top="";while(m=re.exec(h)){P.push({t:m[1].replace(/<[^>]+>/g,"").trim(),a:m.index,b:re.lastIndex})}if(P.length<3)return h;top=h.slice(0,P[0].a);
 var B={};P.forEach(function(x,i){B[x.t]=h.slice(x.b,i+1<P.length?P[i+1].a:h.length)});var used={},O=v6secO(),out=top;
 V6SEC.forEach(function(s){var c="";s[4].forEach(function(t,j){if(B[t]==null)return;used[t]=1;c+=(j&&s[4].length>1?'<div class="v6sub mono">'+t+"</div>":"")+B[t]});if(!c)return;
  out+='<details class="v6sec" data-k="'+s[0]+'"'+(O[s[0]]?" open":"")+' ontoggle="v6secT(this)"><summary><span class="v6si">'+ic(s[2])+'</span><span class="grow"><b>'+s[1]+'</b><span class="s">'+s[3]+"</span></span>"+ic("chevR")+'</summary><div class="v6sb2">'+c+"</div></details>"});
 P.forEach(function(x){if(!used[x.t])out+="<h2>"+x.t+"</h2>"+B[x.t]});return out};

/* telas vazias sem números zerados */
var v6_rn2=render;render=function(){try{var ng=!S.gigs.length&&!S.pay.length&&!S.cfg.gig&&!allEv().some(isGig);document.body.classList.toggle("v6nogig",ng);document.body.classList.toggle("v6notrip",!(S.trips||[]).length)}catch(e){}return v6_rn2.apply(this,arguments)};


/* ================= V6.3 · widget do iPhone (app Scriptable) ================= */
function v6wcode(){var rt=gRt();if(!rt){toast("Conecte o Google aqui primeiro (Ajustes › Google)","err");return}try{localStorage.setItem("vp-widget-on","1")}catch(e){}if(!S.cfg.wdg){S.cfg.wdg=1;save()}setTimeout(function(){v6wpush(true)},400);if(!lsg("vp-sync-on"))toast("Ligue também “Mesmos dados no PC e no celular”, o widget lê de lá");
 var t="VP1:"+btoa(unescape(encodeURIComponent(JSON.stringify({rt:rt,v:1}))));try{navigator.clipboard.writeText(t).then(function(){toast("Código copiado. Cole no Scriptable")},function(){prompt("Copie o código:",t)})}catch(e){prompt("Copie o código:",t)}}
function v6wscript(){var u="widget-loader.js?v="+Date.now(),ok=function(){toast("Script copiado. Cole num script novo no Scriptable")},bad=function(){toast("Não consegui copiar. Abrindo o script pra você copiar","err");window.open(u,"_blank")};
 try{if(window.ClipboardItem&&navigator.clipboard.write){navigator.clipboard.write([new ClipboardItem({"text/plain":fetch(u,{cache:"no-store"}).then(function(r){return r.blob()}).then(function(b){return new Blob([b],{type:"text/plain"})})})]).then(ok,function(){fetch(u).then(function(r){return r.text()}).then(function(t){return navigator.clipboard.writeText(t)}).then(ok,bad)})}else fetch(u).then(function(r){return r.text()}).then(function(t){return navigator.clipboard.writeText(t)}).then(ok,bad)}catch(e){bad()}}
function v6wguide(){v5sheet("Widget no iPhone","O iPhone só deixa app nativo ter widget, então usamos o Scriptable (grátis). É 1 vez só.",'<ol class="v6steps"><li>Instale o <b>Scriptable</b> na App Store.</li><li>Aqui no app, toque em <b>Copiar script</b>. No Scriptable, toque em <b>+</b>, cole e dê o nome <b>Volta aos Palcos</b>.</li><li>Volte aqui e toque em <b>Copiar código</b>.</li><li>No Scriptable, toque no script. Ele pede o código: cole e salve.</li><li>Na Tela de Início, segure num espaço vazio › <b>Editar</b> › <b>Adicionar widget</b> › <b>Scriptable</b>. Escolha o tamanho, toque no widget e em <b>Script</b> escolha <b>Volta aos Palcos</b>.</li><li>Pra Tela Bloqueada: segure a tela bloqueada › <b>Personalizar</b> › widgets › Scriptable, e escolha o mesmo script.</li></ol>',"Entendi",function(){})}
function v6wadd(h){var k="<h2>Integrações</h2>",i=h.indexOf(k);
 var b='<h2>Widget do iPhone</h2><div class="grp"><div class="row"><div class="grow"><div class="t">Widget na Tela de Início</div><div class="s">Globo com a cidade da próxima gig, contagem, tarefas de hoje e o que falta receber. Usa o app grátis Scriptable.</div></div><button class="btn g sm" onclick="v6wguide()">Como fazer</button></div><div class="row"><div class="grow"><div class="t">Catálogo dos widgets</div><div class="s">Todos os widgets com a palavra do Parameter de cada um</div></div><a class="btn sm" style="text-decoration:none" href="widgets.html" target="_blank" rel="noopener">Abrir</a></div><div class="row"><div class="grow"><div class="t">1. Script do widget</div><div class="s">Cole num script novo no Scriptable</div></div><button class="btn g sm" onclick="v6wscript()">Copiar script</button></div><div class="row"><div class="grow"><div class="t">2. Código de acesso</div><div class="s">Liga o widget aos seus dados. Não mande pra ninguém</div></div><button class="btn sm" onclick="v6wcode()">Copiar código</button></div><div class="row"><div class="grow"><div class="t">Globo do widget</div><div class="s" id="v6wst">'+v6wst()+'</div></div><button class="btn g sm" onclick="v6wpush(true)">Atualizar agora</button></div></div>';
 if(i<0)return h+b;var j=h.indexOf("<h2>",i+k.length);return j<0?h+b:h.slice(0,j)+b+h.slice(j)};

/* ================= V6.4 · widget com o MESMO Radar de festas do app =================
   o app desenha o radar dele (rdraw) em 4 momentos da animação e nos 3 tamanhos de widget,
   e guarda as imagens no Drive (appDataFolder). O widget mostra um quadro por atualização. */
var V6W={N:4,SZ:{small:[158,158],medium:[338,158],large:[338,354]},RS:{small:[175,175],medium:[338,158],large:[338,232]}},DFW="volta-aos-palcos-widget.json";
function v6wst(){var l={};try{l=JSON.parse(lsg("vp-wlast")||"{}")}catch(e){}if(lsg("vp-werr")&&!(l.v==8&&l.t>0))return lsg("vp-werr");return l.t&&l.v==8?"Atualizado "+ago(l.t)+". Atualiza sozinho quando suas gigs mudam":"Ainda não gerado. Toque em Atualizar agora"}
function v6wbg(x,W,H,d){var g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,"#1c1c20");g.addColorStop(1,"#0c0c0e");x.fillStyle=g;x.fillRect(0,0,W,H);
 x.fillStyle="rgba(255,255,255,.04)";for(var yy=7*d;yy<H;yy+=14*d)for(var xx=7*d;xx<W;xx+=14*d)x.fillRect(xx,yy,d,d)}
function v6wcorners(x,W,H,d){x.strokeStyle="rgba(255,255,255,.5)";x.lineWidth=1.2*d;x.lineCap="butt";var m=8*d,l=12*d;[[m,m,1,1],[W-m,m,-1,1],[m,H-m,1,-1],[W-m,H-m,-1,-1]].forEach(function(c){x.beginPath();x.moveTo(c[0],c[1]+l*c[3]);x.lineTo(c[0],c[1]);x.lineTo(c[0]+l*c[2],c[1]);x.stroke()})}
function v6wradar(w,h,t,tx,ty,still){var old=$("rdc"),cv=document.createElement("canvas"),dp=Object.getOwnPropertyDescriptor(window,"devicePixelRatio"),rd0={pins:RD.pins,arcs:RD.arcs},rm0=RM;
 cv.style.cssText="position:fixed;left:-99999px;top:0;width:"+w+"px;height:"+h+"px;pointer-events:none";document.body.appendChild(cv);if(old)old.id="rdc_v6";cv.id="rdc";var Q_=window.__rdq||2;cv.width=Math.round(w*Q_);cv.height=Math.round(h*Q_);if(tx||ty)cv.getContext("2d").setTransform(1,0,0,1,-(tx||0)*Q_,-(ty||0)*Q_);
 try{Object.defineProperty(window,"devicePixelRatio",{configurable:true,get:function(){return Q_}})}catch(e){}window.__rdmax=Q_;
 var RG0=RINGS;try{var r=radarData();RD.pins=r.pins;RD.arcs=r.arcs;RM=!!still;if(still)RINGS=RG0.filter(function(A){for(var i=0;i<A.length;i+=4)if(A[i]<-1.15)return false;return true});rdraw(t)}finally{RINGS=RG0;RM=rm0;RD.pins=rd0.pins;RD.arcs=rd0.arcs;cv.id="";if(old)old.id="rdc";cv.remove();window.__rdmax=0;try{if(dp)Object.defineProperty(window,"devicePixelRatio",dp);else delete window.devicePixelRatio}catch(e){}}
 return cv}
function v6wframe(f,k){var s=V6W.SZ[f],rs=V6W.RS[f],d=2,W=s[0]*d,H=s[1]*d,c=document.createElement("canvas");c.width=W;c.height=H;var x=c.getContext("2d");v6wbg(x,W,H,d);
 var t=1500+k*(7000*Math.PI*2/V6W.N),rc=v6wradar(rs[0],rs[1],t),ox=0,oy=0;
 if(f=="small"){var R=Math.min(rs[0]*.36,rs[1]*.44),gx=rs[0]-R*1.12,gy=rs[1]*.53;ox=s[0]*.5-gx;oy=s[1]*.6-gy}
 else if(f=="large")oy=4;
 x.drawImage(rc,ox*d,oy*d,rs[0]*d,rs[1]*d);if(f=="small"){var vg=x.createLinearGradient(0,H*.62,0,H);vg.addColorStop(0,"rgba(12,12,14,0)");vg.addColorStop(1,"rgba(12,12,14,.92)");x.fillStyle=vg;x.fillRect(0,H*.62,W,H*.38)}v6wcorners(x,W,H,d);
 return c.toDataURL("image/jpeg",.88).split(",")[1]}
function v6wsig(){var r=radarData();return JSON.stringify([r.ls.map(function(x){return[x[0].at,x[1].n]}),FZ])}
/* globo sozinho, fundo transparente (aparece até no modo Tingido do iPhone) */
function v6wglobe(k){var t=7000*Math.asin([-.36,-.12,.12,.36][k%4]),w=320,h=300,R=Math.min(w*.36,h*.44),tx=(w-R*1.12)-w/2,ty=h*.53-h/2,rc=(window.__rdq=3,v6wradar(w,h,t,tx,ty,1)),Q3=(window.__rdq=0,3),
  cx=w/2,cy=h/2,C=2.7*R,O=960,c=document.createElement("canvas");c.width=c.height=O;var x=c.getContext("2d"),sx=(cx-C/2)*Q3,sy=(cy-C/2)*Q3,sw=C*Q3,
  ix0=Math.max(0,sx),iy0=Math.max(0,sy),ix1=Math.min(rc.width,sx+sw),iy1=Math.min(rc.height,sy+sw),k_=O/sw;
 x.drawImage(rc,ix0,iy0,ix1-ix0,iy1-iy0,(ix0-sx)*k_,(iy0-sy)*k_,(ix1-ix0)*k_,(iy1-iy0)*k_);
 /* mais claro e nítido no widget: no modo Tingido do iPhone o brilho vira a forma, e os continentes escuros sumiam */
 /* "só luz": oceano transparente, continente e linhas claros. No modo Tingido do iPhone o fundo escuro do widget aparece no lugar do oceano, igual ao app */
 try{var im=x.getImageData(0,0,O,O),D_=im.data;for(var p=0;p<D_.length;p+=4){var a=D_[p+3];if(!a)continue;var L=.3*D_[p]+.59*D_[p+1]+.11*D_[p+2],al=L<=30?0:L<45?(L-30)/15*.5:Math.min(1,.5+.5*(L-45)/210);D_[p]=D_[p+1]=D_[p+2]=Math.round(150+105*al);D_[p+3]=Math.round(a*al)}x.putImageData(im,0,0)}catch(e){}
 /* borda redonda e suave */
 var Z=O/2,r=R*2*k_;x.globalCompositeOperation="destination-in";var m=x.createRadialGradient(Z,Z,r*1.2,Z,Z,r*1.35);m.addColorStop(0,"rgba(0,0,0,1)");m.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=m;x.fillRect(0,0,O,O);x.globalCompositeOperation="source-over";
 return c.toDataURL("image/png").split(",")[1]}
async function v6wpush(force){if(V6W.busy)return;var sig=v6wsig(),l={};try{l=JSON.parse(lsg("vp-wlast")||"{}")}catch(e){}
 if(!force&&l.s==sig&&l.v==8&&Date.now()-(l.t||0)<12*36e5)return;
 if(!force&&Date.now()-(+lsg("vp-werr-t")||0)<20*6e4)return; /* falhou há pouco: espera 20 min antes de redesenhar os globos de novo */
 if(!navigator.onLine){if(force)toast("Sem internet agora","err");return}
 V6W.busy=1;var st=$("v6wst"),step="login";if(st)st.textContent="Desenhando o globo…";
 try{var tk=await gTokA();if(!tk||!gDrv())throw{code:"auth"};step="lista";
  var j=await (await dApi("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&pageSize=100&fields=files(id,name)&q="+encodeURIComponent("name contains 'volta-aos-palcos-g-'"))).json(),ids={};(j.files||[]).forEach(function(f){ids[f.name]=f.id});
  for(var k=0;k<V6W.N;k++){step="desenho";var nm="volta-aos-palcos-g-"+k+".png",b64=v6wglobe(k),bin=atob(b64),u8=new Uint8Array(bin.length);for(var q=0;q<bin.length;q++)u8[q]=bin.charCodeAt(q);
   step="arquivo";var id=ids[nm];if(!id){var c=await (await dApi("https://www.googleapis.com/drive/v3/files?fields=id",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:nm,parents:["appDataFolder"],mimeType:"image/png"})})).json();id=c.id;if(!id)throw{code:"semid"}}
   step="envio";await dApi("https://www.googleapis.com/upload/drive/v3/files/"+id+"?uploadType=media",{method:"PATCH",headers:{"Content-Type":"image/png"},body:new Blob([u8],{type:"image/png"})});
   if(st)st.textContent="Enviando o globo… "+(k+1)+"/"+V6W.N;await new Promise(function(r){setTimeout(r,0)})}
  try{localStorage.setItem("vp-wlast",JSON.stringify({s:sig,t:Date.now(),v:8}));localStorage.removeItem("vp-werr");localStorage.removeItem("vp-werr-t")}catch(e){}
  if(force)toast("Globo do widget atualizado")}
 catch(e){var m=e&&e.code=="auth"?"Conecte o Google e ligue a sincronização primeiro":"Não consegui enviar o globo ("+step+(e&&e.s?" "+e.s:e&&e.code?" "+e.code:e&&e.message?" "+e.message:"")+")";if(force)toast(m,"err");try{localStorage.setItem("vp-werr",m);localStorage.setItem("vp-werr-t",String(Date.now()))}catch(x){}}
 finally{V6W.busy=0;var s2=$("v6wst");if(s2)s2.textContent=v6wst()}}
/* depois de cada sincronização, se o widget está em uso e as gigs mudaram, gera de novo */
var v6_cls=cloudSync;cloudSync=async function(){var r=await v6_cls.apply(this,arguments);try{if((lsg("vp-widget-on")||S.cfg.wdg)&&document.visibilityState=="visible")setTimeout(function(){v6wpush(false)},2500)}catch(e){}return r};

/* ================= V7 · endereço exato da gig + mapa da cidade (ruas e água reais do OpenStreetMap) pro widget =================
   O endereço vira coordenada pelo Nominatim (grátis, 1 consulta por endereço, guardada no aparelho).
   O mapa da cidade da próxima gig é baixado do Overpass (1 vez por local), desenhado aqui em alta resolução
   e guardado no Drive como volta-aos-palcos-c.png; o widget só lê a imagem pronta. */
(function(){var f=FM.gig&&FM.gig.f;if(!f||f.some(function(x){return x[0]=="addr"}))return;var i=f.findIndex(function(x){return x[0]=="loc"});f.splice(i+1,0,["addr","Endereço exato (opcional)","addr"])})();
var v7_ff=fField;fField=function(m,k,it,f){if(f[2]!="addr")return v7_ff.apply(this,arguments);var v=it&&it.addr?String(it.addr):"";
 return'<div class="ff" id="ff_addr"><label for="g_addr" id="lb_addr">'+f[1]+'</label><input id="g_addr" type="text" enterkeyhint="next" autocomplete="street-address" placeholder="Ex: Rua da Festa, 123, Porto Alegre" oninput="v7addrIn(this)" onblur="v7addrHint(this)" value="'+esc(v)+'"><div class="loch" id="lh_g_addr" aria-live="polite">'+(v?"":"Serve pro mapa da cidade no widget mostrar o lugar certo. Sem ele, uso o centro da cidade.")+'</div><div class="fer" id="fe_addr"></div></div>'};
var V7G={c:null,last:0,tm:0};
function v7gc(){if(!V7G.c){try{V7G.c=JSON.parse(lsg("vp-geo")||"{}")}catch(e){V7G.c={}}}return V7G.c}
function v7gk(q){return nz(String(q||"")).replace(/\s+/g," ").trim()}
async function v7geo(q,cy){var k=v7gk(q);if(k.length<4)return null;if(cy)k+="@"+cy.la+","+cy.lo;var c=v7gc();if(c[k]!==undefined&&(c[k]||Date.now()-(c["t:"+k]||0)<864e5))return c[k];
 var w=1100-(Date.now()-V7G.last);if(w>0)await new Promise(function(r){setTimeout(r,w)});V7G.last=Date.now();
 var r=await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=pt-BR"+(cy?"&bounded=1&viewbox="+[cy.lo-.6,cy.la+.6,cy.lo+.6,cy.la-.6].map(function(v){return v.toFixed(3)}).join(","):"")+"&q="+encodeURIComponent(q)),j=await r.json(),x=j&&j[0];
 var v=x?[+(+x.lat).toFixed(5),+(+x.lon).toFixed(5),String(x.display_name||"").split(",").slice(0,3).join(",").trim()]:null;
 c[k]=v;c["t:"+k]=Date.now();try{localStorage.setItem("vp-geo",JSON.stringify(c))}catch(e){}return v}
function v7addrIn(el){clearTimeout(V7G.tm);V7G.tm=setTimeout(function(){v7addrHint(el)},1200)}
async function v7addrHint(el){var h=$("lh_g_addr");if(!h)return;var v=el.value.trim();if(!v){h.className="loch";h.textContent="Serve pro mapa da cidade no widget mostrar o lugar certo. Sem ele, uso o centro da cidade.";return}
 if(!navigator.onLine){h.className="loch";h.textContent="Sem internet: confiro o endereço quando voltar.";return}
 var lc=$("g_loc"),q=v+(lc&&lc.value&&nz(v).indexOf(nz(lc.value.split(",").pop().trim()))<0?", "+lc.value:"");h.className="loch";h.textContent="Procurando no mapa…";
 try{var g=await v7geo(q)||await v7geo(v);if(el.value.trim()!=v)return;if(g){h.className="loch ok";h.innerHTML=ic("pin")+" Achei: "+esc(g[2])}else{h.className="loch no";h.innerHTML=ic("warn")+" Não achei esse endereço. O widget usa o centro da cidade."}}
 catch(e){h.className="loch";h.textContent="Não consegui conferir agora. Tento de novo depois."}}
/* local da próxima gig: endereço exato > endereço do evento do Google > centro da cidade */
async function v7place(){var now=lt(new Date()).slice(0,16),b=null;allEv().forEach(function(e){if(isGig(e)&&e.at>=now&&(!b||e.at<b.at))b=e});
 var vt=S.cfg.gig&&S.cfg.gig.slice(0,16)>=now&&(!b||S.cfg.gig<b.at);if(vt){var c0=look(nz(S.cfg.place));return c0?{at:S.cfg.gig.slice(0,16),la:c0.la,lo:c0.lo,src:"cidade"}:null}
 if(!b)return null;var g=b.gig?S.gigs.filter(function(x){return x.id==b.gig})[0]:null,cy=geoOf(b),q=g&&g.addr?g.addr+(cy&&nz(g.addr).indexOf(nz(cy.n))<0?", "+cy.n:""):(!b.gig&&b.loc&&/\d/.test(b.loc)?b.loc:"");
 if(q){try{var p=await v7geo(q,cy);if(p&&(!cy||Math.abs(p[0]-cy.la)<.6&&Math.abs(p[1]-cy.lo)<.6))return{at:b.at.slice(0,16),la:p[0],lo:p[1],src:"endereço"}}catch(e){}}
 return cy?{at:b.at.slice(0,16),la:cy.la,lo:cy.lo,src:"cidade"}:null}
var V7KM=10,V7O=720;
async function v7osm(la,lo){var dy=V7KM*1.25/110.57,dx=V7KM*1.25/(111.32*Math.cos(la*Math.PI/180)),bb=[la-dy,lo-dx,la+dy,lo+dx].map(function(v){return v.toFixed(4)}).join(","),
  q='[out:json][timeout:60];(way["highway"~"^(motorway|trunk|primary|secondary|tertiary|motorway_link|trunk_link|primary_link|secondary_link)$"]('+bb+');way["natural"="water"]('+bb+');relation["natural"="water"]('+bb+');way["waterway"="riverbank"]('+bb+');way["natural"="coastline"]('+bb+'););out geom;';
 var E=["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter","https://maps.mail.ru/osm/tools/overpass/api/interpreter"],er=null;
 for(var i=0;i<E.length;i++){try{var ac=new AbortController(),t=setTimeout(function(){ac.abort()},75000),r=await fetch(E[i],{method:"POST",body:"data="+encodeURIComponent(q),headers:{"Content-Type":"application/x-www-form-urlencoded"},signal:ac.signal});clearTimeout(t);if(!r.ok)throw{s:r.status};var j=await r.json();if(j&&j.elements)return j.elements}catch(e){er=e}}
 throw er||{code:"osm"}}
/* desenha só em branco com transparência (o iPhone tinge a Tela Bloqueada): água preenchida, margens, ruas com contorno escuro */
function v7draw(el,la,lo){var O=V7O,H=O/2,k=H/V7KM,cl=Math.cos(la*Math.PI/180),c=document.createElement("canvas");c.width=c.height=O;var x=c.getContext("2d"),U=O/138;
 var P=function(g){return[H+(g.lon-lo)*cl*111.32*k,H-(g.lat-la)*110.57*k]};
 x.save();x.beginPath();x.arc(H,H,H,0,Math.PI*2);x.clip();x.lineCap="round";x.lineJoin="round";
 /* água: anéis das áreas (relations juntam pedaços), ilhas recortadas por par-ímpar */
 var rings=[],shore=[],stitch=function(segs){var out=[];segs=segs.filter(function(s){return s.length>1}).map(function(s){return s.slice()});while(segs.length){var cur=segs.shift(),ch=true;while(ch&&(cur[0].lat!=cur[cur.length-1].lat||cur[0].lon!=cur[cur.length-1].lon)){ch=false;for(var i=0;i<segs.length;i++){var s=segs[i],e=cur[cur.length-1];if(s[0].lat==e.lat&&s[0].lon==e.lon){cur=cur.concat(s.slice(1));segs.splice(i,1);ch=true;break}var z=s[s.length-1];if(z.lat==e.lat&&z.lon==e.lon){cur=cur.concat(s.slice().reverse().slice(1));segs.splice(i,1);ch=true;break}}}out.push(cur)}return out};
 el.forEach(function(e){var t=e.tags||{};if(e.type=="way"&&(t.natural=="water"||t.waterway=="riverbank")&&e.geometry)rings.push(e.geometry);else if(e.type=="way"&&t.natural=="coastline"&&e.geometry)shore.push(e.geometry);else if(e.type=="relation"&&e.members){["outer","inner"].forEach(function(ro){stitch(e.members.filter(function(m){return m.role==ro&&m.geometry}).map(function(m){return m.geometry})).forEach(function(r){rings.push(r)})})}});
 if(rings.length){x.beginPath();rings.forEach(function(r){r.forEach(function(g,i){var p=P(g);i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])});x.closePath()});x.fillStyle="rgba(255,255,255,.17)";x.fill("evenodd");x.strokeStyle="rgba(255,255,255,.62)";x.lineWidth=0.9*U;x.stroke()}
 shore.forEach(function(r){x.beginPath();r.forEach(function(g,i){var p=P(g);i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])});x.strokeStyle="rgba(255,255,255,.7)";x.lineWidth=1.2*U;x.stroke()});
 /* ruas: das menores pras maiores; avenidas com contorno escuro pra ficarem nítidas */
 var cls=function(h){h=String(h||"").replace("_link","");return h=="motorway"||h=="trunk"?3:h=="primary"?2:h=="secondary"?1:h=="tertiary"?0:-1},R=[[],[],[],[]];
 el.forEach(function(e){if(e.type=="way"&&e.tags&&e.tags.highway&&e.geometry){var r=cls(e.tags.highway);if(r>=0)R[r].push(e.geometry)}});
 var road=function(L,col,w){x.beginPath();L.forEach(function(r){r.forEach(function(g,i){var p=P(g);i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])})});x.strokeStyle=col;x.lineWidth=w*U;x.stroke()};
 road(R[0],"rgba(255,255,255,.32)",.55);road(R[1],"rgba(255,255,255,.58)",.85);
 [2,3].forEach(function(r){road(R[r],"rgba(0,0,0,.75)",r==3?3.6:2.6);road(R[r],r==3?"#fff":"rgba(255,255,255,.88)",r==3?2:1.35)});
 x.restore();return{cv:c,n:R[0].length+R[1].length+R[2].length+R[3].length}}
var V7C={busy:0};
async function v7cityPush(force){if(V7C.busy)return;V7C.busy=1;var st=$("v6wst"),key="";
 try{var pl=await v7place();if(!pl)return;key=pl.at+"|"+pl.la.toFixed(4)+","+pl.lo.toFixed(4);var l={},lf={};try{lf=JSON.parse(lsg("vp-wcity-f")||"{}")}catch(e){}if(!force&&lf.k==key&&Date.now()-(lf.t||0)<45*6e4)return;try{l=JSON.parse(lsg("vp-wcity")||"{}")}catch(e){}
  if(!force&&l.k==key&&Date.now()-(l.t||0)<20*864e5)return;if(!navigator.onLine)return;
  if(st)st.textContent="Baixando as ruas da cidade… (pode levar até 1 min)";
  var mk=pl.la.toFixed(3)+","+pl.lo.toFixed(3),el;
  el=await v7osm(pl.la,pl.lo);if(st)st.textContent="Desenhando o mapa da cidade…";
  var d=v7draw(el,pl.la,pl.lo);el=null;if(d.n<3)throw{code:"semruas"};
  var blob=await new Promise(function(r){d.cv.toBlob(r,"image/png")});
  var tk=await gTokA();if(!tk||!gDrv())throw{code:"auth"};
  var j=await (await dApi("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&pageSize=10&fields=files(id,name)&q="+encodeURIComponent("name='volta-aos-palcos-c.png'"))).json(),id=j.files&&j.files[0]&&j.files[0].id,ap={at:pl.at,k:mk};
  if(!id){var c=await (await dApi("https://www.googleapis.com/drive/v3/files?fields=id",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:"volta-aos-palcos-c.png",parents:["appDataFolder"],mimeType:"image/png",appProperties:ap})})).json();id=c.id;if(!id)throw{code:"semid"}}
  else await dApi("https://www.googleapis.com/drive/v3/files/"+id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({appProperties:ap})});
  await dApi("https://www.googleapis.com/upload/drive/v3/files/"+id+"?uploadType=media",{method:"PATCH",headers:{"Content-Type":"image/png"},body:blob});
  try{localStorage.setItem("vp-wcity",JSON.stringify({k:key,t:Date.now(),src:pl.src}));localStorage.removeItem("vp-wcity-err");localStorage.removeItem("vp-wcity-f")}catch(e){}
  if(force)toast("Mapa da cidade do widget atualizado")}
 catch(e){var m=e&&e.code=="auth"?"Conecte o Google e ligue a sincronização primeiro":e&&e.name=="AbortError"?"o servidor de mapas demorou demais, tente de novo":"("+(e&&(e.code||e.s||e.message)||"rede")+")";try{localStorage.setItem("vp-wcity-err","Mapa da cidade: não consegui "+m);if(key)localStorage.setItem("vp-wcity-f",JSON.stringify({k:key,t:Date.now()}))}catch(x){}if(force)toast("Não consegui fazer o mapa da cidade: "+m,"err")}
 finally{V7C.busy=0;var s2=$("v6wst");if(s2)s2.textContent=v6wst()}}
var v7_st=v6wst;v6wst=function(){var a=v7_st(),l={};try{l=JSON.parse(lsg("vp-wcity")||"{}")}catch(e){}var er=lsg("vp-wcity-err");
 return a+" · "+(V7C.busy?"Mapa da cidade: fazendo…":er?er:l.t?"Mapa da cidade pronto ("+(l.src=="endereço"?"no endereço da gig":"centro da cidade")+") "+ago(l.t):"Mapa da cidade: ainda não feito")};
/* ao abrir o app: se o Google está ligado, confere se o mapa da cidade da próxima gig já existe (só baixa se mudou) */
setTimeout(function(){try{if(navigator.onLine&&gDrv())v7cityPush(false)}catch(e){}},6000);
/* agenda do Google atualizou (gig nova, mudou de cidade ou de hora): confere o mapa da cidade na hora, sem esperar abrir o app de novo */
var v7_sy=sync;sync=async function(){var r=await v7_sy.apply(this,arguments);try{if(navigator.onLine&&gDrv())setTimeout(function(){v7cityPush(false)},1500)}catch(e){}return r};
/* gig apagada, mudada ou criada em qualquer aparelho: depois de cada sincronização confere se o mapa da cidade ainda é da próxima gig (só refaz se mudou) */
var v7_cs=cloudSync;cloudSync=async function(){var r=await v7_cs.apply(this,arguments);try{if(navigator.onLine&&gDrv()&&!V7C.busy)setTimeout(function(){v7cityPush(false)},3000)}catch(e){}return r};
var v7_wp=v6wpush;v6wpush=async function(force){await v7_wp.apply(this,arguments);try{await v7cityPush(force)}catch(e){}};
try{render()}catch(e){}

/* ================= V8 · globo novo (Mundo, Continente, Voo) =================
   O app desenha a BASE pesada de cada modelo (terra em pontinhos com relevo, linhas de profundidade no mar, grade, luz, vidro)
   em 3 resoluções e guarda no Drive (volta-aos-palcos-m-<modelo>-<L|M|G>.png) com a projeção em appProperties (la, lo, deg, rc).
   O widget desenha por cima o que muda (rota, avião, pinos, nomes, dias). Cidade: usa o mapa de ruas do V7 + hotel/aeroporto (v8pois). */
var V8={busy:0,v:3,P:null,VAR:{L:[72,0],M:[150,2],G:[322,3]}};
function v8polys(){if(V8.P)return V8.P;V8.P=RINGS.map(function(f){var pts=[],prev=null,off=0,mn=99;for(var j=0;j<f.length;j+=4){var la=f[j]/D,lo=f[j+1]/D;if(prev!==null){var d=lo+off-prev;if(d>180)off-=360;else if(d<-180)off+=360}lo+=off;prev=lo;pts.push([lo,la]);if(la<mn)mn=la}return mn>-66?pts:null}).filter(Boolean);return V8.P}
/* terra numa grade regional fina + distância até a costa (dentro e fora) */
function v8region(la0,lo0,span,res){var n=Math.round(span*2/res),c=document.createElement("canvas");c.width=c.height=n;var x=c.getContext("2d"),cl=Math.max(.2,Math.cos(la0*D)),loS=Math.min(180,span/cl),X=function(lo){return(lo-(lo0-loS))/(2*loS)*n},Y=function(la){return((la0+span)-la)/(2*span)*n};x.fillStyle="#fff";
 v8polys().forEach(function(pts){[-360,0,360].forEach(function(sh){x.beginPath();pts.forEach(function(q,i){i?x.lineTo(X(q[0]+sh),Y(q[1])):x.moveTo(X(q[0]+sh),Y(q[1]))});x.closePath();x.fill("evenodd")})});
 var d=x.getImageData(0,0,n,n).data,L=new Uint8Array(n*n),i;for(i=0;i<n*n;i++)L[i]=d[i*4]>128?1:0;
 var df=function(t){var Dd=new Float32Array(n*n),y,q,k,v;for(k=0;k<n*n;k++)Dd[k]=L[k]===t?1e9:0;for(y=0;y<n;y++)for(q=0;q<n;q++){k=y*n+q;if(!Dd[k])continue;v=Dd[k];if(q)v=Math.min(v,Dd[k-1]+1);if(y){v=Math.min(v,Dd[k-n]+1);if(q)v=Math.min(v,Dd[k-n-1]+1.414);if(q<n-1)v=Math.min(v,Dd[k-n+1]+1.414)}Dd[k]=v}for(y=n-1;y>=0;y--)for(q=n-1;q>=0;q--){k=y*n+q;if(!Dd[k])continue;v=Dd[k];if(q<n-1)v=Math.min(v,Dd[k+1]+1);if(y<n-1){v=Math.min(v,Dd[k+n]+1);if(q<n-1)v=Math.min(v,Dd[k+n+1]+1.414);if(q)v=Math.min(v,Dd[k+n-1]+1.414)}Dd[k]=v}return Dd},DI=df(1),DO=df(0);
 var at=function(la,lo){var dl=((lo-lo0+540)%360)-180,q=Math.floor((dl+loS)/(2*loS)*n),y=Math.floor(((la0+span)-la)/(2*span)*n);return q<0||y<0||q>=n||y>=n?-1:y*n+q};
 return{land:function(la,lo){var k=at(la,lo);return k>=0&&L[k]===1},din:function(la,lo){var k=at(la,lo);return k<0?0:DI[k]*res},dout:function(la,lo){var k=at(la,lo);return k<0?99:DO[k]*res}}}
function v8ortho(la0,lo0,R,cx,cy){var sa=Math.sin(la0*D),ca=Math.cos(la0*D);return{P:function(la,lo){var l=la*D,dl=(lo-lo0)*D,cl=Math.cos(l);return{x:cx+R*cl*Math.sin(dl),y:cy-R*(ca*Math.sin(l)-sa*cl*Math.cos(dl)),z:sa*Math.sin(l)+ca*cl*Math.cos(dl)}},I:function(x,y){var X=(x-cx)/R,Y=-(y-cy)/R,r2=X*X+Y*Y;if(r2>1)return null;var Z=Math.sqrt(1-r2);return[Math.asin(Y*ca+Z*sa)/D,lo0+Math.atan2(X,Z*ca-Y*sa)/D,X,Y,Z]}}}
/* base de um modelo: S em pt (desenha em 3x), lv 0 Bloqueada · 2 pequeno/médio · 3 grande */
function v8base(S,lv,o){var K=3,c=document.createElement("canvas");c.width=c.height=S*K;var x=c.getContext("2d");x.scale(K,K);x.lineCap="round";x.lineJoin="round";
 var W_=function(a){return"rgba(255,255,255,"+Math.max(0,Math.min(1,a))+")"},H=S/2,Rc=H-(lv>=2?H*.16:2),deg=o.deg,R=Rc/Math.sin(Math.min(deg,89)*D),G=v8ortho(o.la,o.lo,R,H,H),Lt=[-.55,.6,.58],span=Math.min(85,deg*1.6),RG=v8region(o.la,o.lo,span,span*2/(lv>=3?520:lv>=2?360:240));
 if(lv>=2){for(var d=0;d<360;d+=2){var t=d*D,M=d%30===0,m=d%10===0,r1=Rc+H*.05,r2=r1+(M?H*.06:m?H*.04:H*.022);x.beginPath();x.moveTo(H+Math.cos(t)*r1,H+Math.sin(t)*r1);x.lineTo(H+Math.cos(t)*r2,H+Math.sin(t)*r2);x.strokeStyle=W_(M?.7:m?.4:.2);x.lineWidth=M?.9:.5;x.stroke()}
  if(lv>=3)[["N",-90],["L",0],["S",90],["O",180]].forEach(function(q){var t=q[1]*D,r=Rc+H*.135;x.font="800 "+(H*.055)+"px ui-monospace,Menlo,monospace";x.fillStyle=W_(.85);x.textAlign="center";x.textBaseline="middle";x.fillText(q[0],H+Math.cos(t)*r,H+Math.sin(t)*r)})}
 for(var i=1;i<=7;i++){x.beginPath();x.arc(H,H,Rc+i*(lv?.9:.5),0,7);x.strokeStyle=W_(.05-i*.006);x.lineWidth=1;x.stroke()}
 x.save();x.beginPath();x.arc(H,H,Rc,0,7);x.clip();x.fillStyle="rgba(255,255,255,.035)";x.fillRect(0,0,S,S);
 var gs=deg>=60?(lv>=2?10:15):deg>=20?5:deg>=8?2:1,ext=Math.min(180,deg*2.2),la,lo,pen,p;
 for(lo=Math.round((o.lo-ext)/gs)*gs;lo<=o.lo+ext;lo+=gs){x.beginPath();pen=false;for(la=Math.max(-88,o.la-ext);la<=Math.min(88,o.la+ext);la+=gs/6){p=G.P(la,lo);if(p.z>0){pen?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y);pen=true}else pen=false}x.strokeStyle=W_(lo%30===0&&deg>=60?.13:.08);x.lineWidth=.4;x.stroke()}
 for(la=Math.round((o.la-ext)/gs)*gs;la<=o.la+ext;la+=gs){if(Math.abs(la)>88)continue;x.beginPath();pen=false;for(lo=o.lo-ext;lo<=o.lo+ext;lo+=gs/6){p=G.P(la,lo);if(p.z>0){pen?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y);pen=true}else pen=false}x.strokeStyle=W_(la===0?.3:.08);x.lineWidth=la===0?.7:.4;x.stroke()}
 var st=lv===0?1.15:lv>=3?1.45:1.35,rmax=st*(deg>=60?.42:.34),u=deg/60,bw=1.7*st*deg/Rc,bands=(lv===0?[1,3]:[.8,2.3,4.3]).map(function(b0){return[b0*u*1.2,b0*u*1.2+Math.max(.5*u*1.2,bw)]}),y,xx,q,sh,edge,di,k,cst,dd;
 for(y=H-Rc;y<H+Rc;y+=st)for(xx=H-Rc;xx<H+Rc;xx+=st){q=G.I(xx,y);if(!q)continue;sh=.3+.7*Math.max(0,q[2]*Lt[0]+q[3]*Lt[1]+q[4]*Lt[2]);edge=Math.pow(q[4],.35);
  if(RG.land(q[0],q[1])){di=RG.din(q[0],q[1]);k=Math.min(1,di/(6*u));cst=di<Math.max(1.2*u,bw*.8);var rr=deg>=60?.45+.55*Math.min(1,di/7):(cst?.9:.35+.55*k);/* mundo: cresce pro interior; zooms: litoral cheio */x.beginPath();x.arc(xx,y,rmax*rr*edge,0,7);x.fillStyle=W_((.4+.6*sh)*(cst?1:.6+.4*k));x.fill()}
  else{dd=RG.dout(q[0],q[1]);if(bands.some(function(b){return dd>=b[0]&&dd<b[1]})){x.beginPath();x.arc(xx,y,rmax*.36*edge,0,7);x.fillStyle=W_(.5*sh);x.fill()}}}
 v8polys().forEach(function(pts){x.beginPath();var pen=false;pts.forEach(function(q){var p=G.P(q[1],q[0]);if(p.z>.02){pen?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y);pen=true}else pen=false});x.strokeStyle=W_(lv?.85:.75);x.lineWidth=lv>=2?.6:.45;x.stroke()});
 for(i=0;i<10;i++){x.beginPath();x.arc(H,H,Rc-i*Rc*.012,0,7);x.strokeStyle="rgba(0,0,0,"+(.09-i*.008)+")";x.lineWidth=Rc*.014;x.stroke()}
 x.restore();
 var sx=H-Rc*.42,sy=H-Rc*.45,gr=x.createRadialGradient(sx,sy,0,sx,sy,Rc*.9);gr.addColorStop(0,W_(.1));gr.addColorStop(1,W_(0));x.save();x.beginPath();x.arc(H,H,Rc,0,7);x.clip();x.fillStyle=gr;x.fillRect(0,0,S,S);x.restore();
 x.beginPath();x.arc(H,H,Rc,0,7);x.strokeStyle=W_(lv?.7:.6);x.lineWidth=lv?.9:.7;x.stroke();x.beginPath();x.arc(H,H,Rc-1.2,Math.PI*1.08,Math.PI*1.42);x.strokeStyle=W_(.55);x.lineWidth=.8;x.stroke();
 return{cv:c,rc:Rc/S}}
/* alvos: próxima gig (mundo), gigs perto dela (continente), próximo voo */
function v8gd(a,b){var x=Math.sin(a.la*D)*Math.sin(b.la*D)+Math.cos(a.la*D)*Math.cos(b.la*D)*Math.cos((a.lo-b.lo)*D);return Math.acos(Math.max(-1,Math.min(1,x)))/D}
function v8mid(L){var x=0,y=0,z=0;L.forEach(function(g){x+=Math.cos(g.la*D)*Math.cos(g.lo*D);y+=Math.cos(g.la*D)*Math.sin(g.lo*D);z+=Math.sin(g.la*D)});return{la:Math.atan2(z,Math.hypot(x,y))/D,lo:Math.atan2(y,x)/D}}
function v8targets(){var now=lt(new Date()).slice(0,16),gs=[];allEv().forEach(function(e){if(isGig(e)&&e.at>=now){var c=geoOf(e);if(c)gs.push({at:e.at,la:c.la,lo:c.lo})}});
 if(S.cfg.gig&&S.cfg.gig.slice(0,16)>=now){var c0=look(nz(S.cfg.place));if(c0&&!gs.some(function(g){return g.at.slice(0,10)==S.cfg.gig.slice(0,10)}))gs.push({at:S.cfg.gig.slice(0,16),la:c0.la,lo:c0.lo})}
 gs.sort(function(a,b){return a.at<b.at?-1:1});var g0=gs[0]||{la:-23.55,lo:-46.63},near=gs.filter(function(g){return v8gd(g,g0)<30}).slice(0,5),cm=near.length>1?v8mid(near):g0,out={mundo:{la:Math.max(-35,Math.min(35,g0.la*.6)),lo:g0.lo+8,deg:90},cont:{la:cm.la,lo:cm.lo,deg:32}};
 var td=lt(new Date()).slice(0,10),tr=(S.trips||[]).filter(function(t){return t.at&&!t.done&&t.at.slice(0,16)>=now}).sort(function(a,b){return a.at<b.at?-1:1}),t=tr.filter(function(x){return x.at.slice(0,10)==td})[0]||tr[0];
 if(t){var A=look(nz(t.from||"")),B=look(nz(t.to||""));if(A&&B){var dg=v8gd(A,B),m=v8mid([A,B]);out.voo={la:m.la,lo:m.lo,deg:Math.min(80,Math.max(4,dg*.9+2))}}}
 return out}
async function v8push(force){if(V8.busy)return;V8.busy=1;var st=$("v6wst"),key="";
 try{var T=v8targets();key=JSON.stringify(T)+"|"+V8.v;var l=lsg("vp-wm")||"",lf={};try{lf=JSON.parse(lsg("vp-wm-f")||"{}")}catch(e){}
  if(!force&&l==key)return;if(!force&&!(lsg("vp-widget-on")||S.cfg.wdg))return;if(!force&&lf.k==key&&Date.now()-(lf.t||0)<45*6e4)return;if(!navigator.onLine)return;
  var tk=await gTokA();if(!tk||!gDrv())throw{code:"auth"};if(st)st.textContent="Desenhando o globo novo…";
  var j=await (await dApi("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&pageSize=100&fields=files(id,name)&q="+encodeURIComponent("name contains 'volta-aos-palcos-m-'"))).json(),ids={};(j.files||[]).forEach(function(f){ids[f.name]=f.id});
  for(var md of ["mundo","cont","voo"]){var o=T[md];if(!o)continue;for(var vk of ["L","M","G"]){var vv=V8.VAR[vk],b=v8base(vv[0],vv[1],o),blob=await new Promise(function(r){b.cv.toBlob(r,"image/png")}),nm="volta-aos-palcos-m-"+md+"-"+vk+".png",ap={la:String(o.la.toFixed(4)),lo:String(o.lo.toFixed(4)),deg:String(o.deg.toFixed(3)),rc:String(b.rc.toFixed(4)),v:String(V8.v)},id=ids[nm];
   if(!id){var cr=await (await dApi("https://www.googleapis.com/drive/v3/files?fields=id",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:nm,parents:["appDataFolder"],mimeType:"image/png",appProperties:ap})})).json();id=cr.id;if(!id)throw{code:"semid"}}
   else await dApi("https://www.googleapis.com/drive/v3/files/"+id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({appProperties:ap})});
   await dApi("https://www.googleapis.com/upload/drive/v3/files/"+id+"?uploadType=media",{method:"PATCH",headers:{"Content-Type":"image/png"},body:blob});
   if(st)st.textContent="Enviando o globo novo… "+md+" "+vk;await new Promise(function(r){setTimeout(r,0)})}}
  try{localStorage.setItem("vp-wm",key);localStorage.removeItem("vp-wm-f")}catch(e){}if(force)toast("Globo novo do widget atualizado")}
 catch(e){try{if(key)localStorage.setItem("vp-wm-f",JSON.stringify({k:key,t:Date.now()}))}catch(x){}if(force)toast("Não consegui atualizar o globo novo ("+(e&&(e.code||e.s||e.message)||"rede")+")","err")}
 finally{V8.busy=0;var s2=$("v6wst");if(s2)s2.textContent=v6wst()}}
/* hotel e aeroporto da cidade da gig, gravados no mapa da cidade (o widget desenha) */
async function v8pois(){try{if(!gDrv()||!navigator.onLine)return;var pl=await v7place();if(!pl)return;var now=lt(new Date()).slice(0,16),cy=null,b=null;allEv().forEach(function(e){if(isGig(e)&&e.at>=now&&(!b||e.at<b.at))b=e});cy=b?geoOf(b):look(nz(S.cfg.place||""));if(!cy)return;
 var tr=(S.trips||[]).filter(function(t){var bb=look(nz(t.to||""));return t.at&&!t.done&&(bb&&bb.n==cy.n||(b&&t.gig&&t.gig==b.gig))&&t.at.slice(0,16)>=lt(new Date(Date.now()-3*864e5)).slice(0,16)})[0]||null,ap={};
 if(tr&&tr.hotel){var h=await v7geo(tr.hotel+", "+cy.n,cy);if(h){ap.ha=h[0]+","+h[1];ap.hn=String(tr.hotel).slice(0,40)}}
 if(tr&&(tr.kind||"Avião")=="Avião"){var a=await v7geo("aeroporto "+cy.n,cy);if(a){ap.aa=a[0]+","+a[1];ap.an=(V5IATA[nz(cy.n)]||"").slice(0,4);ap.ax=String(a[2]||"").split(",")[0].slice(0,40)}}
 var key=JSON.stringify(ap);if(lsg("vp-wpoi")==key)return;
 var j=await (await dApi("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&pageSize=10&fields=files(id)&q="+encodeURIComponent("name='volta-aos-palcos-c.png'"))).json(),id=j.files&&j.files[0]&&j.files[0].id;if(!id)return;
 ap.ha=ap.ha||"";ap.hn=ap.hn||"";ap.aa=ap.aa||"";ap.an=ap.an||"";ap.ax=ap.ax||"";
 await dApi("https://www.googleapis.com/drive/v3/files/"+id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({appProperties:ap})});try{localStorage.setItem("vp-wpoi",key)}catch(e){}}catch(e){}}
var v8_cp=v7cityPush;v7cityPush=async function(f){await v8_cp.apply(this,arguments);try{await v8pois()}catch(e){}try{await v8push(f)}catch(e){}};
var v8_st=v6wst;v6wst=function(){var a=v8_st();return a+" · "+(V8.busy?"Globo novo: desenhando…":lsg("vp-wm")?"Globo novo pronto":lsg("vp-wm-f")?"Globo novo: não consegui, tento de novo depois":"Globo novo: ainda não feito")};
