/* ================= V18 · EQUIPE QUE APRENDE (08/12/2026, pedido do Nickolas) =================
   - Tarefa pronta: Aprovar / Não gostei (vira lição da equipe no Mac) + próxima etapa (roteiro → gravação → editor)
   - Calendário de conteúdo da semana (vem do Mac): aprovar, pedir mudança, gerar outro
   - Equipe ganha o chip "Calendário" */
JV_EQ.push(["CALENDARIO", "Calendário", "cal", "Ex.: semana de posts a partir de amanhã, com a gig de sábado"]);
function jvPedLimpo(p) { return jvPed(p).replace(/^Tarefa de arquivo.*$/, "arquivo de vídeo/áudio").slice(0, 140); }
async function jvSeq(lista) { for (var i = 0; i < lista.length; i++) await jvSend(lista[i][0], lista[i][1]); }
jvTarVer = function (id) {
  var x = jvTar().filter(function (t) { return t.id == id; })[0]; if (!x) return;
  var ped = jvPedLimpo(x.pedido), m = (String(x.pedido).match(/^(ROTEIRO|MELHORAR|PREPARAR|IMAGEM|PRODUZIR|CALENDARIO):/) || [, ""])[1];
  var acoes = "";
  if (x.estado == "feito") {
    acoes += '<div class="jvfb"><button class="jvchip" onclick="jvAprova(\'' + esc(id) + '\')">👍 Aprovar</button><button class="jvchip" onclick="jvReprova(\'' + esc(id) + '\')">👎 Não gostei</button></div>';
    var prox = [];
    if (m == "ROTEIRO" || m == "MELHORAR") prox.push(["Preparar gravação", "PREPARAR: prepara a gravação do roteiro (" + ped + ")"], ["Teleprompter", "tele"]);
    if (m == "PREPARAR") prox.push(["Mandar pro editor", "EDITAR: edita o vídeo do roteiro preparado (" + ped + ") com os brutos mais recentes"]);
    if (m == "IMAGEM") prox.push(["Fazer outra versão", "IMAGEM: faz outra versão diferente (" + ped + ")"]);
    if (m == "CALENDARIO") prox.push(["Ver calendário", "cal"]);
    if (prox.length) acoes += '<div class="s" style="margin:14px 0 6px">Próxima etapa</div><div class="jvfb">' + prox.map(function (p) {
      var on = p[1] == "tele" ? "closeSheet();setTimeout(jvTele,260)" : p[1] == "cal" ? "closeSheet();setTimeout(jvCal,260)" : "closeSheet();jvSend('conteudo'," + esc(JSON.stringify(p[1])).replace(/&quot;/g, "&quot;") + ")";
      return '<button class="jvchip on" onclick="' + on + '">' + esc(p[0]) + "</button>"; }).join("") + "</div>";
  }
  v5sheet(x.estado == "rodando" ? "Fazendo agora" : x.estado == "feito" ? "Pronto" : "Não deu certo", ped,
    '<div class="s" style="line-height:1.55;white-space:pre-wrap">' + esc(x.estado == "rodando" ? "A equipe está trabalhando. Começou " + jvAgo(x.ini) + ". Dá pra acompanhar ao vivo na tela do Mac." : String(x.resumo || "Sem resumo.").replace(/\n?ARQUIVO:.*$|\n?ABRIR:.*$/m, "")) + "</div>" + acoes, "", null);
};
function jvAprova(id) { var x = jvTar().filter(function (t) { return t.id == id; })[0]; if (!x) return; closeSheet(); jvSend("aprender", "Aprovado: " + jvPedLimpo(x.pedido)); }
function jvReprova(id) {
  var x = jvTar().filter(function (t) { return t.id == id; })[0]; if (!x) return; var ped = jvPedLimpo(x.pedido);
  v5sheet("O que não ficou bom?", "A equipe anota pra não repetir. Seja direto: o gancho, o tom, a capa…",
    '<textarea id="jvrp" class="inp" rows="3" style="width:100%;min-height:80px" placeholder="Ex.: gancho genérico, quero pergunta com número"></textarea><label class="s" style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="jvrpm" checked> Já pedir pra equipe melhorar</label>',
    "Mandar", function () {
      var v = (($("jvrp") || {}).value || "").trim(); if (v.length < 3) { toast("Escreva o que não gostou", "err"); return; }
      var l = [["aprender", 'Reprovado em "' + ped + '": ' + v]];
      if (($("jvrpm") || {}).checked) l.push(["conteudo", (/IMAGEM:/.test(x.pedido) ? "IMAGEM: " : "MELHORAR: ") + v + " (sobre: " + ped + ")"]);
      jvSeq(l);
    });
}
/* ---------- calendário da semana ---------- */
function jvCal() {
  var c = JV.st && JV.st.calendario;
  if (!c || !c.itens || !c.itens.length) {
    v5sheet("Calendário de conteúdo", "Ainda não tem calendário. A equipe monta a semana a partir das suas gigs e roteiros.", "", "Montar a semana", function () { jvSend("conteudo", "CALENDARIO: monta o calendário de conteúdo dos próximos 7 dias"); }); return;
  }
  v5sheet("Calendário de conteúdo", c.nome.replace(/^Calendário de conteúdo\s*/, "Semana de ").replace(/(\d{4})-(\d\d)-(\d\d)/, "$3/$2") + " · " + jvAgo(c.m),
    '<div class="jvcal">' + c.itens.map(function (i) { return '<div class="jvci"><div class="jvcd mono">' + esc(i.dia) + '</div><div class="grow"><b>' + esc(i.tema) + '</b><div class="s">' + esc(i.formato) + (i.gancho ? " · " + esc(i.gancho) : "") + "</div></div></div>"; }).join("") + "</div>" +
    '<div class="jvfb" style="margin-top:12px"><button class="jvchip" onclick="closeSheet();jvMudaCal()">Pedir mudança</button><button class="jvchip" onclick="closeSheet();jvSend(\'conteudo\',\'CALENDARIO: monta outro calendário de conteúdo pra próxima semana, diferente do atual\')">Gerar outro</button></div>',
    "Aprovar semana", function () { jvSend("aprender", "Calendário aprovado (" + c.nome + "): " + c.itens.map(function (i) { return i.formato; }).join(", ")); });
}
function jvMudaCal() { var c = JV.st && JV.st.calendario || {}; jvEquipe(1); setTimeout(function () { var t = $("jveq"); if (t) t.value = 'melhora o calendário "' + (c.nome || "") + '": '; }, 320); }
/* botão do calendário no cartão */
var _jc18 = jvCard; jvCard = function () {
  var h = _jc18(); var n = (JV.st && JV.st.calendario && JV.st.calendario.itens || []).length;
  return h.replace('</button></div><div id="jvtk">', '</button><button class="jvbig jvcalb" onclick="jvCal()">' + ic("cal") + '<span><b>Calendário</b><i>' + (n ? n + " posts na semana" : "montar a semana") + '</i></span></button></div><div id="jvtk">');
};
var _jh18 = jvHash; jvHash = function () { if (location.hash == "#jv=cal") { history.replaceState(null, "", location.pathname + location.search); setTimeout(jvCal, 900); return; } _jh18(); };
