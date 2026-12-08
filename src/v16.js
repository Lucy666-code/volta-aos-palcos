/* ================= V16 · JARVIS NO MAC (07/12/2026, pedido do Nickolas) =================
   O app conversa com o assistente Jarvis do Mac pela pasta privada do app no Google Drive:
     app    -> volta-aos-palcos-jarvis-pedidos.json  { q:[{id,a,arg,t}] }   (últimos 20 pedidos)
     Jarvis -> volta-aos-palcos-jarvis.json          { on, acoes, feitos:{id:{ok,txt,t}}, resumo }
   O Jarvis confere a cada 15 s, só executa ações da lista dele e pedidos com menos de 15 min.
   No Mac: copie o código do widget (Ajustes › Google › Copiar código) e diga "Jarvis, conecta o Volta aos Palcos". */
var JV = { st: null, t: 0, fp: null, fj: null, busy: 0, wait: {} };
var JV_P = "volta-aos-palcos-jarvis-pedidos.json", JV_J = "volta-aos-palcos-jarvis.json";
var JV_BT = [
  ["pedido", "?", "talk", "Pedir ao Jarvis…"],
  ["musica", "playpause", "play", "Tocar / pausar"], ["musica", "next", "arrow", "Próxima"],
  ["modo_show", "", "disc", "Modo show"], ["rekordbox", "", "music", "rekordbox"],
  ["resumo", "", "talk", "Resumo do dia"], ["falar", "?", "chat", "Falar…"],
  ["abrir_app", "?", "spark", "Abrir app…"], ["lembrete", "?", "bell", "Lembrete no Mac…"],
  ["print", "", "copy", "Print da tela"], ["volume", "?", "music", "Volume…"],
  ["sexta", "", "spark", "Modo Sexta-Feira"], ["jarvis", "", "spark", "Modo Jarvis"]
];
function jvOk() { try { return !!(gTok() || gRt()) && gDrv(); } catch (e) { return false; } }
function jvAgo(ms) { var s = Math.round((Date.now() - ms) / 1000); if (s < 60) return "agora"; if (s < 3600) return "há " + Math.round(s / 60) + " min"; if (s < 86400) return "há " + Math.round(s / 3600) + " h"; return "há " + Math.round(s / 86400) + " dias"; }
function jvOn() { return JV.st && JV.st.on && Date.now() - JV.st.on < 75e3; }
function jvLabel() { if (!JV.st || !JV.st.on) return ["Não conectado", ""]; return jvOn() ? ["Online", "on"] : ["Visto " + jvAgo(JV.st.on), "off"]; }
async function jvIds() {
  if (JV.fp && JV.fj) return;
  var j = await (await dApi("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&pageSize=20&orderBy=modifiedTime%20desc&fields=files(id,name)&q=" + encodeURIComponent("name='" + JV_P + "' or name='" + JV_J + "'"))).json();
  (j.files || []).forEach(function (f) { if (f.name == JV_P && !JV.fp) JV.fp = f.id; if (f.name == JV_J && !JV.fj) JV.fj = f.id; });
}
async function jvRead(force) {
  if (!jvOk() || !navigator.onLine || JV.busy) return;
  if (!force && Date.now() - JV.t < 12e3) return;
  JV.busy = 1; JV.t = Date.now();
  try {
    await jvIds();
    if (JV.fj) { var r = await dApi("https://www.googleapis.com/drive/v3/files/" + JV.fj + "?alt=media"); JV.st = await r.json(); try { localStorage.setItem("vp-jv", JSON.stringify({ on: JV.st.on })); } catch (e) { } }
    Object.keys(JV.wait).forEach(function (id) { var f = JV.st && JV.st.feitos && JV.st.feitos[id]; if (f && f.ok !== null && f.ok !== undefined) { toast(f.ok ? "Jarvis: " + jvTxt(f.txt) : "Jarvis não conseguiu: " + jvTxt(f.txt), f.ok ? "" : "err"); delete JV.wait[id]; } else if (Date.now() - JV.wait[id] > 90e3) { toast("O Jarvis não respondeu. O Mac está ligado?", "err"); delete JV.wait[id]; } });
  } catch (e) { }
  JV.busy = 0; jvPaint();
}
function jvTxt(t) { t = String(t || "feito"); return t.length > 70 ? t.slice(0, 70) + "…" : t; }
async function jvSend(a, arg) {
  if (!jvOk()) { toast("Conecte o Google aqui primeiro (Ajustes › Google)", "err"); return; }
  if (!navigator.onLine) { toast("Sem internet agora", "err"); return; }
  var id = "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  try {
    await jvIds(); var cur = { q: [] };
    if (JV.fp) { try { cur = await (await dApi("https://www.googleapis.com/drive/v3/files/" + JV.fp + "?alt=media")).json(); } catch (e) { cur = { q: [] }; } }
    else { var c = await (await dApi("https://www.googleapis.com/drive/v3/files?fields=id", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: JV_P, parents: ["appDataFolder"], mimeType: "application/json" }) })).json(); JV.fp = c.id; if (!JV.fp) throw 0; }
    var q = (cur.q || []).filter(function (x) { return x && Date.now() - x.t < 864e5; }); q.push({ id: id, a: a, arg: String(arg || "").slice(0, 300), t: Date.now() });
    await dApi("https://www.googleapis.com/upload/drive/v3/files/" + JV.fp + "?uploadType=media", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q: q.slice(-20) }) });
    JV.wait[id] = Date.now(); try { navigator.vibrate && navigator.vibrate(12); } catch (e) { }
    toast(jvOn() ? "Mandei pro Jarvis" : "Mandei. O Jarvis faz assim que o Mac estiver ligado (até 15 min)");
    [6e3, 14e3, 22e3, 35e3, 60e3, 92e3].forEach(function (ms) { setTimeout(function () { jvRead(true); }, ms); });
  } catch (e) { toast("Não consegui mandar pro Jarvis", "err"); }
}
function jvAsk(a, nm) {
  var ph = { pedido: "Ex.: toca a playlist techno · modo edição · organiza meus downloads · pesquisa sobre a CDJ-3000X", falar: "O que ele deve falar no Mac", abrir_app: "Nome do app (ex.: CapCut, rekordbox, Spotify)", lembrete: "Ex.: ligar pro produtor amanhã", volume: "0 a 100" }[a] || "";
  v5sheet(nm.replace("…", ""), a == "pedido" ? "Escreva como se falasse com ele. Por segurança, de longe ele não apaga, não envia nem clica." : "O Jarvis faz isso no seu Mac.", '<input id="jvin" class="inp" ' + (a == "volume" ? 'type="number" min="0" max="100" inputmode="numeric"' : 'type="text"') + ' placeholder="' + esc(ph) + '" style="width:100%;margin:6px 0 4px" onkeydown="if(event.key==\'Enter\'){var f=V5.ok;closeSheet();f&&f()}">', "Mandar", function () { var v = ($("jvin") || {}).value || ""; if (v.trim()) jvSend(a, v.trim()); });
  setTimeout(function () { var i = $("jvin"); if (i) i.focus(); }, 280);
}
function jvBtn(i) { var b = JV_BT[i]; if (b[1] == "?") jvAsk(b[0], b[3]); else jvSend(b[0], b[1]); }
function jvButtons(n) { return JV_BT.slice(0, n || JV_BT.length).map(function (b, i) { return '<button class="jvb" onclick="jvBtn(' + i + ')">' + ic(b[2]) + "<span>" + esc(b[3]) + "</span></button>"; }).join(""); }
function jvStats() { var r = JV.st && JV.st.resumo; if (!r) return ""; return '<div class="jvst mono">O Jarvis já sabe: ' + (r.gigs_feitas || 0) + " gigs feitas · " + (r.gigs_ano || 0) + " este ano" + (r.a_receber ? " · " + fBRL(r.a_receber) + " a receber" : "") + "</div>"; }
function jvCard() {
  var seen = lsg("vp-jv"); if (!seen && !JV.st) return "";
  var L = jvLabel();
  return '<div class="grp jvc" id="jvc"><div class="jvh"><span class="jvo ' + L[1] + '"></span><div class="grow"><div class="mono">Jarvis no Mac</div><b id="jvl">' + L[0] + '</b></div><button class="jvx" onclick="jvMore()" aria-label="Mais comandos">' + ic("more") + '</button></div><div class="jvg">' + jvButtons(6) + "</div>" + jvStats() + "</div>";
}
function jvMore() { v5sheet("Jarvis no Mac", (jvOn() ? "Online agora." : "Ele faz assim que o Mac estiver ligado.") + " Toque pra mandar.", '<div class="jvg jvg2">' + jvButtons() + "</div>", "", null); }
function jvPaint() { var L = jvLabel(), l = $("jvl"); if (l) l.textContent = L[0]; var o = document.querySelector("#jvc .jvo"); if (o) o.className = "jvo " + L[1]; var c = $("jvcfg"); if (c) c.innerHTML = jvCfgIn(); }
function jvCfgIn() {
  var L = jvLabel();
  return '<div class="row"><span class="jvo ' + L[1] + '"></span><div class="grow"><b>' + L[0] + "</b><div class=\"s\">" + (JV.st && JV.st.on ? "O Jarvis lê suas gigs, cachês, tarefas e viagens e conta no resumo da manhã." : "Ainda não conectado.") + "</div></div></div>" +
    '<div class="s" style="margin:8px 0 10px;line-height:1.5">Como ligar: 1) aqui em Ajustes › Google, sincronização e widget, toque em <b>Copiar código</b> (no app do PC). 2) No Mac, diga <b>"Jarvis, conecta o Volta aos Palcos"</b>. Pronto: ele passa a saber quantos shows você fez, próximas gigs e cachês, e você manda comandos daqui.</div>' +
    '<div class="jvg jvg2">' + jvButtons() + "</div>" + jvStats();
}
/* Painel: cartão logo depois do assistente */
var _pp16 = pPainel; pPainel = function () { var h = _pp16(), c = jvCard(); if (!c) return h; var i = h.indexOf('<div class="strip">'); return i < 0 ? c + h : h.slice(0, i) + c + h.slice(i); };
/* Ajustes: seção própria */
V6SEC.splice(4, 0, ["jv", "Jarvis no Mac", "spark", "Comandos pro Mac e estatísticas", ["Jarvis no Mac"]]);
var _c16 = v6_cfg2; v6_cfg2 = function () { return _c16() + '<h2>Jarvis no Mac</h2><div class="grp" id="jvcfg">' + jvCfgIn() + "</div>"; };
/* atualiza o status enquanto o app está aberto */
document.addEventListener("visibilitychange", function () { if (document.visibilityState == "visible") jvRead(true); });
setInterval(function () { if (document.visibilityState == "visible" && ($("jvc") || $("jvcfg") || Object.keys(JV.wait).length)) jvRead(); }, 20e3);
setTimeout(function () { jvRead(true).then(function () { if (JV.st && !$("jvc")) try { render(); } catch (e) { } }); }, 2500);
/* widget "jarvis" (Parameter jarvis): cada botão abre o app com #jv=acao:arg → manda o pedido pro Jarvis */
function jvHash() {
  var m = /^#jv=(.+)$/.exec(location.hash); if (!m) return;
  var v = decodeURIComponent(m[1]), i = v.indexOf(":"), a = i < 0 ? v : v.slice(0, i), arg = i < 0 ? "" : v.slice(i + 1);
  history.replaceState(null, "", location.pathname + location.search);
  var ok = ["pedido", "musica", "modo_show", "rekordbox", "resumo", "print", "sexta", "jarvis"]; if (ok.indexOf(a) < 0) return;
  setTimeout(function () { if (a == "pedido") jvAsk("pedido", "Pedir ao Jarvis…"); else jvSend(a, arg); }, 900);
}
window.addEventListener("hashchange", jvHash); setTimeout(jvHash, 800);
