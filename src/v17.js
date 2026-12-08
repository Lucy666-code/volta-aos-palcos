/* ================= V17 · JARVIS NO MAC 2.0 (08/12/2026, pedido do Nickolas) =================
   - Cartão do Jarvis no Painel MINIMIZÁVEL (lembra no aparelho: vp-jv-min)
   - Equipe de conteúdo pelo celular: roteiro, melhorar/revisar, preparar gravação, capa, legenda, ideias, editar vídeo
   - Tarefas da equipe ao vivo (rodando / pronta / erro) com cancelar
   - Teleprompter com os roteiros do Obsidian (o Mac manda as falas)
   - Botão Parar (o Jarvis para de falar) */
var JV_EQ = [
  ["ROTEIRO", "Roteiro novo", "edit", "Sobre o quê? Ex.: stems na CDJ-3000, 60 segundos, pro reels"],
  ["MELHORAR", "Melhorar / revisar", "check", "Ex.: melhora o roteiro dos mods, faltou a Nexus 1 · confere se tá nas métricas"],
  ["PREPARAR", "Preparar gravação", "list", "Ex.: prepara a gravação do roteiro dos mods pra amanhã"],
  ["IMAGEM", "Capa / imagem", "spark", "Ex.: faz a capa do vídeo dos mods com título em pergunta"],
  ["LEGENDA", "Legenda / texto", "chat", "Ex.: legenda do reels dos mods com 3 hashtags"],
  ["IDEIAS", "Ideias", "target", "Ex.: 5 ideias de vídeo sobre transição"],
  ["EDITAR", "Editar vídeo", "play", "Ex.: edita o reels do roteiro dos mods com música de fundo"]
];
var JV_EQSEL = 0;
function jvMin() { return lsg("vp-jv-min") == "1"; }
function jvToggle(e) { if (e) e.stopPropagation(); try { localStorage.setItem("vp-jv-min", jvMin() ? "0" : "1"); } catch (x) { } var c = $("jvc"); if (c) c.outerHTML = jvCard(); try { navigator.vibrate && navigator.vibrate(8); } catch (x) { } }
function jvTar() { return (JV.st && JV.st.tarefas || []).filter(function (t) { return t.estado == "rodando" || Date.now() - (t.fim || t.ini) < 864e5; }); }
function jvRod() { return jvTar().filter(function (t) { return t.estado == "rodando"; }).length; }
function jvPed(p) { return String(p || "").replace(/^(ROTEIRO|PRODUZIR|MELHORAR|PREPARAR|IMAGEM):\s*/i, "").replace(/^\(texto de post\)\s*/, ""); }
function jvTarHtml() {
  var t = jvTar(); if (!t.length) return "";
  return '<div class="jvtk">' + t.slice(0, 4).map(function (x) {
    var r = x.estado == "rodando", ok = x.estado == "feito";
    return '<div class="jvt ' + (r ? "r" : ok ? "ok" : "er") + '" onclick="jvTarVer(\'' + esc(x.id) + '\')"><span class="jvts"></span><div class="grow"><b>' + esc(jvPed(x.pedido).slice(0, 70)) + '</b><div class="s">' +
      (r ? "fazendo · começou " + jvAgo(x.ini) : (ok ? "pronto · " : "não deu certo · ") + jvAgo(x.fim || x.ini)) + "</div></div>" +
      (r ? '<button class="jvcan" onclick="event.stopPropagation();jvCancela(\'' + esc(x.id) + '\')">Cancelar</button>' : "") + "</div>";
  }).join("") + "</div>";
}
function jvTarVer(id) {
  var x = jvTar().filter(function (t) { return t.id == id; })[0]; if (!x) return;
  v5sheet(x.estado == "rodando" ? "Fazendo agora" : x.estado == "feito" ? "Pronto" : "Não deu certo", jvPed(x.pedido),
    '<div class="s" style="line-height:1.55;white-space:pre-wrap">' + esc(x.estado == "rodando" ? "A equipe está trabalhando. Começou " + jvAgo(x.ini) + "." : x.resumo || "Sem resumo.") + "</div>", "", null);
}
function jvCancela(id) { jvSend("cancelar_tarefa", id); }
function jvCard() {
  var seen = lsg("vp-jv"); if (!seen && !JV.st) return "";
  var L = jvLabel(), n = jvRod(), mn = jvMin();
  var head = '<div class="jvh" onclick="jvToggle(event)"><span class="jvo ' + L[1] + '"></span><div class="grow"><div class="mono">Jarvis no Mac</div><b id="jvl">' + L[0] + "</b>" +
    (n ? ' <span class="jvbd">' + n + (n > 1 ? " tarefas" : " tarefa") + " rodando</span>" : "") + "</div>" +
    (mn ? '<button class="jvx" onclick="event.stopPropagation();jvAsk(\'pedido\',\'Pedir ao Jarvis…\')" aria-label="Pedir ao Jarvis">' + ic("talk") + "</button>" : '<button class="jvx" onclick="event.stopPropagation();jvMore()" aria-label="Mais comandos">' + ic("more") + "</button>") +
    '<button class="jvx jvmn' + (mn ? " up" : "") + '" aria-label="' + (mn ? "Abrir" : "Minimizar") + '">' + ic("chevR") + "</button></div>";
  if (mn) return '<div class="grp jvc min" id="jvc">' + head + "</div>";
  return '<div class="grp jvc" id="jvc">' + head +
    '<div class="jvq"><button class="jvbig" onclick="jvEquipe()">' + ic("spark") + '<span><b>Equipe de conteúdo</b><i>roteiro, capa, legenda, vídeo</i></span></button>' +
    '<button class="jvbig" onclick="jvTele()">' + ic("list") + '<span><b>Teleprompter</b><i>' + ((JV.st && JV.st.roteiros || []).length || "seus") + ' roteiros</i></span></button></div>' +
    '<div id="jvtk">' + jvTarHtml() + "</div>" +
    '<div class="jvg">' + [0, 1, 2, 3, 5].map(function (i) { var b = JV_BT[i]; return '<button class="jvb" onclick="jvBtn(' + i + ')">' + ic(b[2]) + "<span>" + esc(b[3]) + "</span></button>"; }).join("") +
    '<button class="jvb" onclick="jvSend(\'parar\',\'\')">' + ic("x") + "<span>Parar de falar</span></button></div>" + jvStats() + "</div>";
}
/* repinta status + tarefas sem redesenhar a página */
var _jp17 = jvPaint; jvPaint = function () {
  _jp17(); var c = $("jvc"); if (!c) return;
  var tk = $("jvtk"); if (tk) tk.innerHTML = jvTarHtml();
  var n = jvRod(), b = c.querySelector(".jvbd"), h = c.querySelector(".jvh .grow");
  if (n && !b && h) h.insertAdjacentHTML("beforeend", ' <span class="jvbd"></span>'), b = c.querySelector(".jvbd");
  if (b) { if (n) b.textContent = n + (n > 1 ? " tarefas" : " tarefa") + " rodando"; else b.remove(); }
};
/* enquanto tem tarefa rodando, confere mais vezes */
setInterval(function () { if (document.visibilityState == "visible" && jvRod()) jvRead(); }, 13e3);

/* ---------- Equipe de conteúdo ---------- */
function jvEquipe(sel) {
  if (sel != null) JV_EQSEL = sel;
  var m = JV_EQ[JV_EQSEL], rots = (JV.st && JV.st.roteiros || []).slice(0, 4);
  var chips = JV_EQ.map(function (x, i) { return '<button class="jvchip' + (i == JV_EQSEL ? " on" : "") + '" onclick="jvEqSel(' + i + ')">' + ic(x[2]) + esc(x[1]) + "</button>"; }).join("");
  var usa = /MELHORAR|PREPARAR|EDITAR|IMAGEM/.test(m[0]) && rots.length ? '<div class="s" style="margin:10px 0 6px">Sobre qual roteiro?</div><div class="jvrl">' + rots.map(function (r) { return '<button class="jvchip" onclick="jvEqRot(this)" data-n="' + esc(r.nome.replace(/^\d{4}-\d\d-\d\d\s*/, "")) + '">' + esc(r.nome.replace(/^\d{4}-\d\d-\d\d\s*/, "")) + "</button>"; }).join("") + "</div>" : "";
  v5sheet("Equipe de conteúdo", "Escreva como se falasse com o Jarvis. A equipe faz, revisa e te avisa. Nada é publicado, apagado ou pago.",
    '<div class="jvchips">' + chips + "</div>" + usa +
    '<textarea id="jveq" class="inp" rows="3" placeholder="' + esc(m[3]) + '" style="width:100%;margin-top:10px;resize:vertical;min-height:84px"></textarea>' +
    (!jvOn() ? '<div class="s" style="margin-top:8px">O Mac está offline: a equipe começa assim que ele ligar (até 15 min).</div>' : ""),
    "Mandar pra equipe", function () { var v = (($("jveq") || {}).value || "").trim(); if (v.length < 3) { toast("Escreva o pedido", "err"); return; } jvSend("conteudo", jvEqPedido(JV_EQ[JV_EQSEL][0], v)); });
  setTimeout(function () { var i = $("jveq"); if (i) i.focus(); }, 300);
}
function jvEqSel(i) { var v = ($("jveq") || {}).value || ""; jvEquipe(i); setTimeout(function () { var t = $("jveq"); if (t) t.value = v; }, 0); }
function jvEqRot(b) { var t = $("jveq"); if (!t) return; var n = b.getAttribute("data-n"); var pre = { MELHORAR: "melhora o roteiro ", PREPARAR: "prepara a gravação do roteiro ", EDITAR: "edita o vídeo do roteiro ", IMAGEM: "faz a capa do vídeo " }[JV_EQ[JV_EQSEL][0]] || ""; if (!t.value.trim()) t.value = pre + '"' + n + '", '; else t.value += ' (roteiro "' + n + '")'; t.focus(); }
function jvEqPedido(m, v) {
  if (m == "LEGENDA") return "PRODUZIR: (texto de post) " + v;
  if (m == "IDEIAS") return "PRODUZIR: ideias de conteúdo: " + v;
  if (m == "ROTEIRO" && !/roteiro/i.test(v)) v = "cria um roteiro sobre " + v;
  return m + ": " + v;
}

/* ---------- Teleprompter ---------- */
var TP = { r: null, sp: +(lsg("vp-tp-sp") || 2), fs: +(lsg("vp-tp-fs") || 34), run: 0, y: 0, raf: 0, mir: 0, wl: null, last: 0 };
function jvTele() {
  var rs = JV.st && JV.st.roteiros || [];
  if (!rs.length) { toast(JV.st ? "Nenhum roteiro ainda. Peça um pra equipe." : "Conecte o Jarvis primeiro", "err"); return; }
  v5sheet("Teleprompter", "Escolha o roteiro. As falas vêm do seu Obsidian.", rs.map(function (r, i) {
    return '<button class="jvrow" onclick="closeSheet();setTimeout(function(){tpOpen(' + i + ')},260)"><b>' + esc(r.nome.replace(/^\d{4}-\d\d-\d\d\s*/, "")) + '</b><span class="s">' + r.falas.length + " falas · " + jvAgo(r.m) + "</span></button>";
  }).join(""), "", null);
}
function tpOpen(i) {
  var r = (JV.st.roteiros || [])[i]; if (!r) return; TP.r = r; TP.y = 0; TP.run = 0;
  var d = document.createElement("div"); d.id = "tp";
  d.innerHTML = '<div class="tpt" id="tpt"><div class="tpin" id="tpin">' + r.falas.map(function (f) { return '<p><i>' + esc(f.t) + "</i>" + esc(f.f) + "</p>"; }).join("") + '<p class="tpend">fim</p></div></div><div class="tpline"></div>' +
    '<div class="tpbar"><button onclick="tpClose()" aria-label="Fechar">' + ic("x") + '</button><button onclick="tpSp(-1)">−</button><span id="tpsp">' + TP.sp + '</span><button onclick="tpSp(1)">+</button>' +
    '<button class="tpgo" id="tpgo" onclick="tpPlay()" aria-label="Rolar / pausar">▶</button><button onclick="tpFs(-4)">A−</button><button onclick="tpFs(4)">A+</button><button onclick="tpMir()" aria-label="Espelhar">⇋</button><button onclick="tpTop()" aria-label="Voltar ao começo">↺</button></div><div class="tpfade"></div>';
  document.body.appendChild(d); tpApply();
  $("tpt").addEventListener("click", tpPlay);
  $("tpt").addEventListener("touchstart", function () { if (TP.run) tpPlay(); }, { passive: true });
  try { navigator.wakeLock && navigator.wakeLock.request("screen").then(function (w) { TP.wl = w; }); } catch (e) { }
}
function tpApply() { var i = $("tpin"); if (!i) return; i.style.fontSize = TP.fs + "px"; i.style.transform = (TP.mir ? "scaleX(-1) " : "") + "translateY(" + (-TP.y) + "px)"; var s = $("tpsp"); if (s) s.textContent = TP.sp; }
function tpLoop(t) { if (!TP.run) return; var dt = Math.min(60, t - (TP.last || t)); TP.last = t; TP.y += TP.sp * dt * 0.022 * (TP.fs / 34); var i = $("tpin"), h = i ? i.scrollHeight - innerHeight * .35 : 0; if (TP.y > h) { TP.y = h; tpPlay(); } tpApply(); TP.raf = requestAnimationFrame(tpLoop); }
function tpPlay() { TP.run = !TP.run; TP.last = 0; var g = $("tpgo"); if (g) { g.classList.toggle("on", !!TP.run); g.textContent = TP.run ? "❚❚" : "▶"; } if (TP.run) TP.raf = requestAnimationFrame(tpLoop); else cancelAnimationFrame(TP.raf); }
function tpSp(d) { TP.sp = Math.max(1, Math.min(9, TP.sp + d)); try { localStorage.setItem("vp-tp-sp", TP.sp); } catch (e) { } tpApply(); }
function tpFs(d) { TP.fs = Math.max(22, Math.min(64, TP.fs + d)); try { localStorage.setItem("vp-tp-fs", TP.fs); } catch (e) { } tpApply(); }
function tpMir() { TP.mir = !TP.mir; tpApply(); }
function tpTop() { TP.y = 0; tpApply(); }
function tpClose() { TP.run = 0; cancelAnimationFrame(TP.raf); var d = $("tp"); if (d) d.remove(); try { TP.wl && TP.wl.release(); } catch (e) { } TP.wl = null; }
document.addEventListener("keydown", function (e) { if (!$("tp")) return; if (e.key == " ") { e.preventDefault(); tpPlay(); } else if (e.key == "Escape") tpClose(); else if (e.key == "ArrowUp") tpSp(1); else if (e.key == "ArrowDown") tpSp(-1); });

/* atalho pelo widget: #jv=equipe abre a equipe, #jv=tele abre o teleprompter */
var _jh17 = jvHash; jvHash = function () { var m = /^#jv=(equipe|tele)$/.exec(location.hash); if (!m) return _jh17(); history.replaceState(null, "", location.pathname + location.search); setTimeout(function () { m[1] == "equipe" ? jvEquipe() : jvTele(); }, 900); };
