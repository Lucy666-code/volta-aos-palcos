/* ================= V11 · Hora de sair · Minha estrada · Line-up da noite · Ouvido de BPM (04/12/2026) =================
   Tudo que o widget precisa vai em S.cfg (sincroniza com o Drive): sairP (trajetos), estr (números da estrada), bpm/bpmH (última leitura).
   O mapa da estrada é desenhado aqui (mesmo traço do voo e do continente) e sobe como volta-aos-palcos-z-estr-*.png. */
var V11 = { v: 1, pb: 0, eb: 0 };
function v11g(e) { return e && e.gig ? (S.gigs || []).filter(function (g) { return g.id == e.gig; })[0] || e : e; }
function v11hm(d) { return pad(d.getHours()) + ":" + pad(d.getMinutes()); }
function v11min(a, b) { return Math.round((new Date(b) - new Date(a)) / 6e4); }
function v11dur(m) { m = Math.max(0, Math.round(m)); var h = Math.floor(m / 60), r = m % 60; return h ? h + "h" + (r ? pad(r) : "") : r + " min"; }

/* ---------- LINE-UP: lê o texto do produtor ("23h DJ A · 01h Fulano · 03h eu") e organiza pela noite ---------- */
function v11luParse(txt, g, me) {
  var segs = [], out = []; String(txt || "").replace(/\r/g, "").split(/\n|;|•/).forEach(function (l) { l.split(/\s*[·|]\s*(?=\d{1,2}\s*(?:[:hH.]|\s|$))/).forEach(function (s) { s = s.trim(); if (s) segs.push(s); }); });
  var T = "(\\d{1,2})\\s*(?:[:hH.]\\s*(\\d{2}))?\\s*(?:hs|hrs|h)?", SEP = "\\s*(?:-|–|—|às|as|a|até|ate|to)\\s*";
  var A = new RegExp("^" + T + "(?:" + SEP + T + ")?\\s*[-–—:|·>]*\\s*(.+)$", "i"), B = new RegExp("^(.+?)\\s*[-–—:|·]*\\s*" + T + "(?:" + SEP + T + ")?\\s*$", "i");
  segs.forEach(function (s) { var m = s.match(A), r = null; if (m && +m[1] < 24 && !/^\d+$/.test(m[5].trim())) r = { h: +m[1], m: +(m[2] || 0), h2: m[3] != null ? +m[3] : null, m2: +(m[4] || 0), n: m[5] }; else if ((m = s.match(B)) && +m[2] < 24) r = { h: +m[2], m: +(m[3] || 0), h2: m[4] != null ? +m[4] : null, m2: +(m[5] || 0), n: m[1] };
    if (!r || r.m > 59) return; var n = r.n.replace(/^[\s\-–—:]+|[\s\-–—:]+$/g, "").trim(); if (!n) return; out.push({ n: n, a: pad(r.h) + ":" + pad(r.m), b: r.h2 != null && r.h2 < 24 ? pad(r.h2) + ":" + pad(r.m2) : "" }); });
  var night = function (hm) { var p = hm.split(":"), h = +p[0]; return (h < 12 ? h + 24 : h) * 60 + +p[1]; }, mz = nz(me || "").trim();
  out.forEach(function (q) { var z = nz(q.n).trim(); q.me = /^(eu|voce|vc|mim|me|euzinho|meu set|voce \(eu\))$/.test(z) || (mz.length >= 3 && (z == mz || z.indexOf(mz) >= 0)); if (q.me) q.n = "VOCÊ"; });
  out.sort(function (a, b) { return night(a.a) - night(b.a); });
  var gat = g && g.at && g.at.length >= 16 ? g.at.slice(11, 16) : "";
  if (out.length && gat && !out.some(function (q) { return q.me; })) { out.push({ n: "VOCÊ", a: gat, b: g.end || "", me: true }); out.sort(function (a, b) { return night(a.a) - night(b.a); }); }
  out.forEach(function (q, i) { if (!q.b) { var nx = out[i + 1]; if (nx && night(nx.a) > night(q.a)) q.b = nx.a; else if (q.me && g && g.end) q.b = g.end; else { var t = night(q.a) + 90; q.b = pad(Math.floor(t / 60) % 24) + ":" + pad(t % 60); } } });
  return out;
}
/* leitura de print/flyer: Tesseract (grátis, roda no aparelho) e depois só as linhas com horário */
function v11luFix(s) { /* letra no lugar de número perto de horário (O1h → 01h, 2l:00 → 21:00) e pontinhos de "NOME ...... 23h" */
  return String(s || "").replace(/(^|[^A-Za-z])([0-2OolI|]?[0-9OolI|])(?=\s*(?:[hH]\b|[hH]\s*\d|[:.]\s*[0-5OolI][0-9OolI]))/g, function (a, p, t) { return p + t.replace(/[Oo]/g, "0").replace(/[lI|]/g, "1"); })
    .replace(/([:.]\s*)([0-5OolI][0-9OolI])/g, function (a, p, t) { return p + t.replace(/[Oo]/g, "0").replace(/[lI|]/g, "1"); })
    .replace(/[.·•…_]{3,}(?:[\d.·•…_]*[.·•…_])?\s*/g, " · ").replace(/^[^A-Za-zÀ-ú0-9]+|[^A-Za-zÀ-ú0-9)]+$/g, "");
}
/* nome em MAIÚSCULAS seguido de lixo da leitura ("MARINA · 111[11", "LUCAS M seccesrcios"): fica só a parte em maiúsculas */
function v11luTidy(n) { var w = String(n || "").split(" "); if (w.length > 1 && /[A-ZÀ-Ú]{2}/.test(w[0]) && w[0] == w[0].toUpperCase()) { var k = -1; w.some(function (x, i) { if (i && (x != x.toUpperCase() || !/[A-ZÀ-Ú0-9]/.test(x))) { k = i; return true; } }); if (k > 0) w = w.slice(0, k); } return w.join(" ").replace(/[^A-Za-zÀ-ú0-9)]+$/, ""); }
function v11luClean(t) {
  var L = String(t || "").split(/\n/).map(function (s) { return v11luFix(s.replace(/[|_~*»«"“”]+/g, " ").replace(/\s+/g, " ").trim()); }).filter(Boolean), out = [], pend = null;
  var TM = /\b(\d{1,2})\s*(?:[hH]\s*(\d{2})?|:(\d{2})|\.(\d{2})(?=\s*h))(?:\s*(?:hs|hrs|h))?/, DIA = /(segunda|terca|terça|quarta|quinta|sexta|sabado|sábado|domingo|\bsab\b|\bdom\b|\bseg\b|\bqui\b|\bsex\b|ingresso|lote|r\$)/i;
  L.forEach(function (s) { var m = DIA.test(s) ? null : s.match(TM); if (!m || +m[1] > 23) { if (pend && /[a-z]{2}/i.test(s) && s.length < 40 && !DIA.test(s)) { out.push(pend + " " + s); pend = null; } return; }
    var mi = m[2] || m[3] || m[4] || "00", hh = pad(+m[1]) + ":" + pad(+mi), bef = s.slice(0, m.index).trim(), raw = s.slice(m.index + m[0].length).trim();
    var m2 = raw.match(/^[\s\-–—]*(?:-|–|—|às|as|a|até|ate)\s*(\d{1,2})\s*(?:[hH:.]\s*(\d{2})?)?\s*h?\b/i); if (m2 && +m2[1] < 24) { hh += "-" + pad(+m2[1]) + ":" + pad(+(m2[2] || 0)); raw = raw.slice(m2[0].length); }
    var cl = function (x) { return x.replace(/^[^A-Za-zÀ-ú0-9]+|[^A-Za-zÀ-ú0-9)]+$/g, "").replace(/\s+/g, " ").trim(); }, rest = cl(raw); if (!/[a-z]{2}/i.test(rest) || (/^palco\b/i.test(rest) && /[a-z]{2}/i.test(bef))) rest = cl(bef) || rest; rest = v11luTidy(rest); if (rest.replace(/[^A-Za-zÀ-ú]/g, "").length >= 3) out.push(hh + " " + rest); else pend = hh; });
  return out.join("\n");
}
/* flyer só com os nomes (sem horário): fica com as linhas que parecem nome de artista */
function v11luNames(t) {
  var NO = /(line ?-?up|timetable|ingresso|lote|r\$|link|bio|www|\.com|@|instagram|apresenta|presents|convida|local|endere[cç]o|rua |av\.|avenida|open ?bar|lista|vip|info|reservas?|whats|classifica|anos|realiza|apoio|patroc|segunda|ter[cç]a|quarta|quinta|sexta|s[aá]bado|domingo|janeiro|fevereiro|mar[cç]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|\bjan\b|\bfev\b|\bmar\b|\babr\b|\bmai\b|\bjun\b|\bjul\b|\bago\b|\bset\b|\bout\b|\bnov\b|\bdez\b)/i, seen = {};
  return String(t || "").split(/\n/).map(function (s) { return s.replace(/[|_~*»«"“”]+/g, " ").replace(/\s+/g, " ").replace(/^[^A-Za-zÀ-ú0-9]+|[^A-Za-zÀ-ú0-9)]+$/g, "").trim(); })
    .filter(function (s) { var l = s.replace(/[^A-Za-zÀ-ú]/g, ""); if (s.length < 3 || s.length > 34 || l.length < 3 || l.length / s.length < .6 || NO.test(s) || /\d{3,}/.test(s)) return false; var w = s.split(" "); if (w.some(function (x) { return x.length == 1 && !/^[a-z&x]$/i.test(x); }) && w.length > 2) return false; var k = s.toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; });
}
async function v11luScript() { if (window.Tesseract) return; await new Promise(function (ok, no) { var s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js"; s.onload = ok; s.onerror = function () { s.remove(); no({ code: "rede" }); }; document.head.appendChild(s); }); }
/* prepara a imagem: modo 0 = cinza com contraste (inverte flyer escuro); 1/2 = preto e branco pela vizinhança (foto torta, fundo degradê): 1 letra escura, 2 letra clara */
function v11luPrep(file, mode) { return new Promise(function (ok, no) { var u = URL.createObjectURL(file), im = new Image(); im.onload = function () { var k = Math.min(2.2, 2000 / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k), c = document.createElement("canvas"); c.width = w; c.height = h; var x = c.getContext("2d"); x.drawImage(im, 0, 0, w, h); URL.revokeObjectURL(u); var d = x.getImageData(0, 0, w, h), p = d.data, n = w * h, g = new Float32Array(n), s = 0, i;
    for (i = 0; i < n; i++) { var r = p[i * 4], gg = p[i * 4 + 1], b = p[i * 4 + 2]; g[i] = .3 * r + .59 * gg + .11 * b; s += g[i]; }
    if (!mode) { var inv = s / n < 120; /* flyer escuro com letra clara: inverte */ for (i = 0; i < n; i++) { var v = g[i]; if (inv) v = 255 - v; v = Math.max(0, Math.min(255, (v - 128) * 1.6 + 128)); p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = v; p[i * 4 + 3] = 255; } }
    else { var I = new Float64Array((w + 1) * (h + 1)), R = Math.max(12, Math.round(Math.min(w, h) / 40)), yy, xx; for (yy = 0; yy < h; yy++) { var row = 0; for (xx = 0; xx < w; xx++) { row += g[yy * w + xx]; I[(yy + 1) * (w + 1) + xx + 1] = I[yy * (w + 1) + xx + 1] + row; } }
      for (yy = 0; yy < h; yy++) for (xx = 0; xx < w; xx++) { var x0 = Math.max(0, xx - R), x1 = Math.min(w, xx + R + 1), y0 = Math.max(0, yy - R), y1 = Math.min(h, yy + R + 1), m = (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0)), q = g[yy * w + xx], on = mode == 1 ? q < m - 12 : q > m + 12, o = (yy * w + xx) * 4; p[o] = p[o + 1] = p[o + 2] = on ? 0 : 255; p[o + 3] = 255; } }
    x.putImageData(d, 0, 0); ok(c); }; im.onerror = function () { URL.revokeObjectURL(u); no({ code: "img" }); }; im.src = u; }); }
/* lê o print em até 3 passadas e fica com a que achou mais horários; sem horário nenhum, devolve os nomes */
async function v11luRead(file, say) {
  say("Baixando o leitor de imagem… (só na primeira vez)"); await v11luScript();
  var stage = { "loading tesseract core": "Baixando o leitor de imagem…", "initializing tesseract": "Ligando o leitor…", "loading language traineddata": "Baixando o português…", "initializing api": "Ligando o leitor…" }, pass = 0, NP = 3;
  var W = await Tesseract.createWorker("por", 1, { logger: function (m) { if (m.status == "recognizing text") say("Lendo o print… " + Math.round(((pass - 1) + m.progress) / NP * 100) + "%"); else if (stage[m.status]) say(stage[m.status] + (m.progress > 0 && m.progress < 1 ? " " + Math.round(m.progress * 100) + "%" : "")); } });
  try { var best = { n: -1, txt: "" }, raws = [], all = [];
    for (var md = 0; md < 3; md++) { pass = md + 1; var c = await v11luPrep(file, md); await W.setParameters({ tessedit_pageseg_mode: "6" }); var r = await W.recognize(c), raw = (r.data && r.data.text) || "", txt = v11luClean(raw), ls = txt ? txt.split("\n") : [], n = ls.length + ls.reduce(function (a, l) { return a + Math.min(20, l.replace(/[^A-Za-zÀ-ú]/g, "").length); }, 0) / 100; raws.push(raw); all.push(ls);
      if (n > best.n) best = { n: n, txt: txt }; if (ls.length >= 3 && md == 0) break; }
    if (best.txt) { /* completa com horários que só outra passada achou */ var B = best.txt.split("\n"), has = {}; B.forEach(function (l) { has[l.slice(0, 5)] = 1; }); var add = {};
      all.forEach(function (ls) { ls.forEach(function (l) { var k = l.slice(0, 5); if (!has[k] && (!add[k] || l.length > add[k].length)) add[k] = l; }); });
      var night = function (l) { var h = +l.slice(0, 2); return (h < 12 ? h + 24 : h) * 60 + +l.slice(3, 5); }; B = B.concat(Object.keys(add).map(function (k) { return add[k]; })).sort(function (a, b) { return night(a) - night(b); });
      return { txt: B.join("\n"), n: B.length, raw: raws.join("\n---\n") }; }
    var nm = []; raws.forEach(function (t) { var a = v11luNames(t); if (a.length > nm.length) nm = a; }); return { txt: "", names: nm, raw: raws.join("\n---\n") };
  } finally { try { await W.terminate(); } catch (e) { } }
}
function v11luOcr(inp) { var f = inp.files && inp.files[0]; inp.value = ""; if (f) v11luGo(f); }
/* exemplos de flyer que vêm com o app: testa a leitura sem precisar de print */
var V11LUEX = ["exemplos/lineup-1.jpg", "exemplos/lineup-2.jpg", "exemplos/lineup-3.jpg"];
async function v11luEx(i) { var st = $("v11lust"); if (st) st.textContent = "Abrindo o exemplo " + (i + 1) + "…"; try { var r = await fetch(V11LUEX[i]); if (!r.ok) throw 0; var b = await r.blob(); v11luGo(new File([b], "exemplo.jpg", { type: b.type || "image/jpeg" }), true); } catch (e) { if (st) st.textContent = "Sem internet pra abrir o exemplo agora."; } }
async function v11luGo(f, ex) {
  var st = $("v11lust"), ta = $("g_lu"), lb = $("v11lub") && $("v11lub").querySelector("label"), rw = $("v11luraw"); if (!ta) return; if (rw) rw.hidden = true;
  var last = Date.now(), done = false, say = function (t) { last = Date.now(); if (st) st.textContent = t; }, wd = setInterval(function () { if (!done && Date.now() - last > 9e4) { done = true; clearInterval(wd); say("O leitor travou (internet fraca?). Tente de novo ou escreva o line-up."); if (lb) lb.classList.remove("dis"); } }, 5e3);
  if (lb) lb.classList.add("dis");
  try { var r = await v11luRead(f, function (t) { if (!done) say(t); }); if (done) return; done = true;
    if (rw && r.raw) { rw.hidden = false; rw.querySelector("pre").textContent = r.raw.trim() || "(nada)"; }
    if (ex) ta.value = ""; /* exemplo: troca o que estava no campo */
    if (r.txt) { ta.value = (ta.value.trim() ? ta.value.trim() + "\n" : "") + r.txt; ta.dispatchEvent(new Event("input", { bubbles: true })); say("Pronto, achei " + r.n + (r.n == 1 ? " horário" : " horários") + ". Confira abaixo: dá pra corrigir no texto."); }
    else if (r.names && r.names.length) { ta.value = (ta.value.trim() ? ta.value.trim() + "\n" : "") + r.names.join("\n"); ta.dispatchEvent(new Event("input", { bubbles: true })); say("Esse flyer não tem horário. Achei " + r.names.length + (r.names.length == 1 ? " nome" : " nomes") + ": coloque o horário na frente de cada um (ex: 23h " + r.names[0] + ")."); }
    else say("Não consegui achar o line-up nesse print. Tente um recorte só da parte dos nomes, ou escreva.");
  } catch (e) { if (!done) say(e && e.code == "rede" ? "Sem internet pra baixar o leitor de imagem agora." : e && e.code == "img" ? "Não consegui abrir essa imagem. Tente um print (captura de tela) em vez da foto." : "Não consegui ler esse print. Tente outro ou escreva."); done = true; }
  finally { clearInterval(wd); if (lb) lb.classList.remove("dis"); }
}
function v11luPrev() { var ta = $("g_lu"), b = $("v11lupv"); if (!ta || !b) return; var at = ($("g_at") || {}).value || "", en = ($("g_end") || {}).value || "", L = v11luParse(ta.value, { at: at.replace(" ", "T"), end: en }, S.cfg.name);
  var sem = ta.value.split("\n").map(function (l) { return l.trim(); }).filter(function (l) { return l && /[a-z]{2}/i.test(l) && !v11luParse(l).length; });
  b.innerHTML = L.length || sem.length ? L.map(function (q) { return '<div class="v11lur' + (q.me ? " me" : "") + '"><span class="mono">' + q.a + "–" + q.b + "</span><b>" + esc(q.n) + "</b></div>"; }).join("") + sem.map(function (l) { return '<div class="v11lur" style="opacity:.55"><span class="mono">--:-- sem hora</span><b>' + esc(l) + "</b></div>"; }).join("") : '<div class="s">Cole o texto do produtor ou mande o print. Ex: 23h DJ A · 01h Fulano · 03h eu</div>'; }
document.addEventListener("input", function (e) { if (e.target && e.target.id == "g_lu") v11luPrev(); }, true);
(function () { var f = FM.gig && FM.gig.f; if (!f || f.some(function (q) { return q[0] == "lu"; })) return; var i = f.findIndex(function (q) { return q[0] == "end"; }); f.splice(i + 1, 0, ["lu", "Line-up da noite (opcional)", "ta", 0, { ph: "Cole do jeito que o produtor mandou:\n23h DJ A\n01h Fulano\n03h eu" }]); })();
var v11_of = openForm; openForm = function (k) { var r = v11_of.apply(this, arguments); if (k == "gig") setTimeout(function () { var ta = $("g_lu"); if (!ta || $("v11lub")) return; var d = document.createElement("div"); d.id = "v11lub"; d.className = "v11lub"; d.innerHTML = '<label class="btn sm g">' + ic("play") + ' Ler de um print<input type="file" accept="image/*" hidden onchange="v11luOcr(this)"></label><span class="s" id="v11lust" aria-live="polite"></span><div class="v11luex"><span class="mono">TESTAR COM UM EXEMPLO</span><div>' + V11LUEX.map(function (u, i) { return '<button type="button" onclick="v11luEx(' + i + ')" aria-label="Exemplo ' + (i + 1) + '"><img src="' + u + '" alt=""></button>'; }).join("") + '</div></div><details id="v11luraw" class="v11luraw" hidden><summary>Ver o que o leitor enxergou</summary><pre></pre></details><div id="v11lupv" class="v11lupv"></div>'; ta.insertAdjacentElement("afterend", d); v11luPrev(); }, 60); return r; };

/* ---------- HORA DE SAIR: casa → aeroporto, hotel → gig, casa → gig ---------- */
/* aeroporto principal de cada cidade (código da cidade → [sigla, lat, lon, nome pro Mapas]) */
var V11AP = { SAO: ["GRU", -23.4356, -46.4731, "Aeroporto Internacional de Guarulhos"], RIO: ["GIG", -22.81, -43.2506, "Aeroporto Internacional do Galeão"], POA: ["POA", -29.9939, -51.1711, "Aeroporto Salgado Filho"], CWB: ["CWB", -25.5285, -49.1758, "Aeroporto Afonso Pena"], BHZ: ["CNF", -19.6244, -43.9719, "Aeroporto de Confins"], BSB: ["BSB", -15.8697, -47.9208, "Aeroporto de Brasília"], FLN: ["FLN", -27.6703, -48.5525, "Aeroporto de Florianópolis"], SSA: ["SSA", -12.9086, -38.3225, "Aeroporto de Salvador"], REC: ["REC", -8.1265, -34.9236, "Aeroporto do Recife"], FOR: ["FOR", -3.7763, -38.5326, "Aeroporto de Fortaleza"], GYN: ["GYN", -16.632, -49.2207, "Aeroporto de Goiânia"], VCP: ["VCP", -23.0074, -47.1345, "Aeroporto de Viracopos"], MAO: ["MAO", -3.0386, -60.0497, "Aeroporto de Manaus"], BEL: ["BEL", -1.3792, -48.4763, "Aeroporto de Belém"], NAT: ["NAT", -5.7681, -35.3761, "Aeroporto de Natal"], VIX: ["VIX", -20.2581, -40.2864, "Aeroporto de Vitória"], JPA: ["JPA", -7.1458, -34.9486, "Aeroporto de João Pessoa"], MCZ: ["MCZ", -9.5108, -35.7917, "Aeroporto de Maceió"], NVT: ["NVT", -26.88, -48.6514, "Aeroporto de Navegantes"], BUE: ["EZE", -34.8222, -58.5358, "Aeropuerto de Ezeiza"], MVD: ["MVD", -34.8384, -56.0308, "Aeropuerto de Carrasco"], SCL: ["SCL", -33.393, -70.7858, "Aeropuerto de Santiago"], LIS: ["LIS", 38.7742, -9.1342, "Aeroporto de Lisboa"], LON: ["LHR", 51.47, -0.4543, "Heathrow Airport"], PAR: ["CDG", 49.0097, 2.5479, "Aéroport Charles de Gaulle"], BER: ["BER", 52.3667, 13.5033, "Flughafen BER"], AMS: ["AMS", 52.3105, 4.7683, "Schiphol"], BCN: ["BCN", 41.2974, 2.0833, "Aeropuerto de Barcelona"], MAD: ["MAD", 40.4983, -3.5676, "Aeropuerto de Madrid-Barajas"], NYC: ["JFK", 40.6413, -73.7781, "JFK Airport"], MIA: ["MIA", 25.7959, -80.287, "Miami International Airport"], IBZ: ["IBZ", 38.8729, 1.3731, "Aeropuerto de Ibiza"], MEX: ["MEX", 19.4361, -99.0719, "Aeropuerto de la Ciudad de México"], BOG: ["BOG", 4.7016, -74.1469, "Aeropuerto El Dorado"], LIM: ["LIM", -12.0219, -77.1143, "Aeropuerto Jorge Chávez"] };
function v11short(t) { var w = String(t || "Gig").replace(/\s*[-–·|,\/].*$/, "").trim().toUpperCase().split(/\s+/), o = ""; w.forEach(function (x) { if ((o + " " + x).trim().length <= 13) o = (o + " " + x).trim(); }); return o || w[0].slice(0, 13); }
function v11sc() { var c = S.cfg.sairc || {}; return { nac: +c.nac || 120, int: +c.int || 180, gig: +c.gig || 60, fol: c.fol == null || c.fol === "" ? 10 : +c.fol }; }
/* trânsito estimado: distância em linha reta × 1,35 (ruas) na velocidade típica do horário */
function v11transit(a, b, when) { var km = v8gd({ la: a[0], lo: a[1] }, { la: b[0], lo: b[1] }) * 111.2 * 1.35, d = new Date(when), h = d.getHours() + d.getMinutes() / 60, wd = d.getDay() > 0 && d.getDay() < 6, v = h < 5.5 || h >= 22 ? 46 : wd && ((h >= 6.5 && h < 10) || (h >= 16.5 && h < 20.5)) ? 26 : 34;
  return { km: Math.round(km * 10) / 10, min: Math.max(10, Math.ceil((km / v * 60 + 6) / 5) * 5) }; }
function v11br(a, b) { var dy = b[0] - a[0], dx = (b[1] - a[1]) * Math.cos(a[0] * D); return Math.round(Math.atan2(dx, dy) / D); }
async function v11plans(force) {
  if (V11.pb) return; V11.pb = 1;
  try { var c = v11sc(), now = Date.now(), n0 = lt(new Date(now - 4 * 36e5)).slice(0, 16), lim = lt(new Date(now + 4 * 864e5)).slice(0, 16), home = String(S.cfg.casa || "").trim(), hcy = home ? look(nz(home)) : null, hLL = null, out = [];
    if (home) try { hLL = await v7geo(home, hcy); } catch (e) { }
    var hotelIn = function (cy, at) { var b = null; (S.trips || []).forEach(function (t) { var tc = look(nz(t.to || "")); if (t.hotel && t.at && tc && tc.n == cy.n && t.at <= at && new Date(at) - new Date(t.at) < 6 * 864e5 && (!b || t.at > b.at)) b = t; }); return b; };
    var orig = async function (cy, at) { var t = hotelIn(cy, at); if (t) { var h = await v7geo(t.hotel + ", " + cy.n, cy); if (h) return { n: "HOTEL", ll: h, q: t.hotel + ", " + cy.n }; } if (hLL && hcy && hcy.n == cy.n) return { n: "CASA", ll: hLL, q: home }; return null; };
    for (var t of (S.trips || [])) { if (!t.at || t.done || (t.kind || "Avião") != "Avião" || t.at < n0 || t.at > lim) continue; var fc = look(nz(t.from || "")), tc = look(nz(t.to || "")); if (!fc) continue;
      var o = await orig(fc, t.at); if (!o) continue; var AP = V11AP[v5code(fc.n)], ap = AP ? [AP[1], AP[2]] : await v7geo("aeroporto " + fc.n, fc); if (!ap) continue; var it = tc && tc.co && fc.co && tc.co != fc.co, ant = it ? c.int : c.nac, arr = new Date(new Date(t.at) - ant * 6e4), tr = v11transit(o.ll, ap, arr - 45 * 6e4), sa = new Date(arr - (tr.min + c.fol) * 6e4);
      out.push({ k: "voo", from: o.n, to: "AERO " + (AP ? AP[0] : v5code(fc.n)), toL: AP ? AP[3] : "Aeroporto · " + fc.n, sair: lt(sa).slice(0, 16), chega: v11hm(arr), ev: t.at.slice(0, 16), evN: "voo" + (t.flight ? " " + String(t.flight).toUpperCase() : ""), ant: ant, tr: tr.min, km: tr.km, fol: c.fol, br: v11br(o.ll, ap), q: AP ? AP[3] : "Aeroporto " + fc.n, oq: o.q }); }
    for (var e of allEv()) { if (!isGig(e) || !e.at || e.at < n0 || e.at > lim) continue; var cy = geoOf(e); if (!cy) continue; var g = v11g(e), o2 = await orig(cy, e.at); if (!o2) continue;
      var vq = g.addr || g.loc || (gName(e) + ", " + cy.n), v = await v7geo(vq, cy); if (!v) v = [cy.la, cy.lo]; var arr2 = new Date(new Date(e.at) - c.gig * 6e4), tr2 = v11transit(o2.ll, v, arr2 - 30 * 6e4), sa2 = new Date(arr2 - (tr2.min + c.fol) * 6e4), nmG = String(gName(e) || "Gig").replace(/\s*[-–·|,\/].*$/, "").trim() || "Gig";
      out.push({ k: "gig", from: o2.n, to: v11short(nmG), toL: gName(e), sair: lt(sa2).slice(0, 16), chega: v11hm(arr2), ev: e.at.slice(0, 16), evN: "set", ant: c.gig, tr: tr2.min, km: tr2.km, fol: c.fol, br: v11br(o2.ll, v), q: vq, oq: o2.q }); }
    out.sort(function (a, b) { return a.sair < b.sair ? -1 : 1; }); out = out.slice(0, 4);
    if (JSON.stringify(out) != JSON.stringify(S.cfg.sairP || [])) { S.cfg.sairP = out; save(); }
    if (force) { var b = $("v11sairL"); if (b) b.innerHTML = v11sairList(); }
  } catch (e) { } finally { V11.pb = 0; }
}
function v11sairList() { var P = S.cfg.sairP || []; if (!S.cfg.casa) return '<div class="s">Salve o endereço de casa pra ligar os trajetos que saem de casa. O hotel vem da Logística (campo Hospedagem da viagem).</div>';
  return P.length ? P.map(function (p) { var d = new Date(p.sair); return '<div class="row"><div class="grow"><div class="t">' + fd(p.sair.slice(0, 10)) + " · sair às " + v11hm(d) + '</div><div class="s">' + esc((p.from == "CASA" ? "Casa" : "Hotel") + " → " + p.toL) + " · " + p.tr + " min de trânsito · chega " + p.chega + " · " + esc(p.evN) + " " + p.ev.slice(11, 16) + "</div></div></div>"; }).join("") : '<div class="s">Nenhuma saída nos próximos 4 dias.</div>'; }
function v11sairSave() { var g = function (i) { return ($(i) || {}).value || ""; }; S.cfg.casa = g("v11casa").trim(); S.cfg.sairc = { nac: +g("v11nac") || 120, int: +g("v11int") || 180, gig: +g("v11gig") || 60, fol: g("v11fol") === "" ? 10 : +g("v11fol") }; save(); toast("Salvo. Calculando os trajetos…"); v11plans(1); }
function v11sairUI() { var c = v11sc(), n = function (id, l, v) { return '<label class="v11n"><span class="s">' + l + '</span><span class="v11nr"><input id="' + id + '" type="number" inputmode="numeric" value="' + v + '"><span class="s">min</span></span></label>'; };
  return '<h2>Hora de sair</h2><div class="grp"><div class="row"><div class="grow"><div class="t">Endereço de casa</div><div class="s">Usado pro trajeto casa → aeroporto e casa → gig. Fica só nos seus dados.</div><input id="v11casa" class="v11in" placeholder="Ex: Rua X, 100, São Paulo" value="' + esc(S.cfg.casa || "") + '"></div></div>' +
    '<div class="row"><div class="grow"><div class="t">Chegar antes de</div><div class="s">Quanto tempo antes você quer estar no aeroporto ou na casa. A folga entra a mais, pra imprevisto.</div></div></div><div class="row v11ns">' + n("v11nac", "Voo nacional", c.nac) + n("v11int", "Voo internacional", c.int) + n("v11gig", "Set", c.gig) + n("v11fol", "Folga extra", c.fol) + '</div><div class="row"><button class="btn sm g" onclick="v11sairSave()">Salvar e calcular</button></div><div id="v11sairL">' + v11sairList() + "</div></div>"; }
var v11_wadd = v6wadd; v6wadd = function (h) { h = v11_wadd(h); var k = "<h2>Dados e offline</h2>", i = h.indexOf(k); return i >= 0 ? h.slice(0, i) + v11sairUI() + h.slice(i) : h + v11sairUI(); };
(function () { if (!V6SEC.some(function (s) { return s[0] == "sair"; })) { var i = V6SEC.findIndex(function (s) { return s[0] == "ig"; }); V6SEC.splice(i < 0 ? V6SEC.length : i, 0, ["sair", "Hora de sair", "clock", "Endereço de casa e antecedência", ["Hora de sair"]]); } })();

/* ---------- MINHA ESTRADA: números + mapa ---------- */
function v11estrData() {
  var now = lt(new Date()).slice(0, 16), since = S.cfg.gig ? String(S.cfg.gig).slice(0, 10) : "", P = [], F = [];
  allEv().forEach(function (e) { if (!isGig(e) || !e.at) return; var cy = geoOf(e); if (e.at >= now) F.push({ e: e, cy: cy }); else if (e.at.slice(0, 10) >= since) P.push({ e: e, cy: cy }); });
  if (S.cfg.gig && S.cfg.gig.slice(0, 16) < now && !P.some(function (x) { return x.e.at.slice(0, 10) == S.cfg.gig.slice(0, 10); })) { var vc = look(nz(S.cfg.place)); P.push({ e: { title: S.cfg.place || "Volta aos palcos", at: S.cfg.gig.slice(0, 16) }, cy: vc }); }
  P.sort(function (a, b) { return a.e.at < b.e.at ? -1 : 1; }); F.sort(function (a, b) { return a.e.at < b.e.at ? -1 : 1; });
  var cm = {}, casas = {}, mins = 0;
  P.forEach(function (x) { var g = v11g(x.e), n = gName(x.e) || "Gig"; casas[nz(String(n).replace(/\s*[-–·|,\/].*$/, "")).trim()] = 1; var m = 90; if (g.end && /^\d{1,2}:\d{2}$/.test(g.end)) { var a = x.e.at.slice(11, 16).split(":"), b = g.end.split(":"); m = (+b[0] * 60 + +b[1]) - (+a[0] * 60 + +a[1]); if (m <= 0) m += 1440; if (m > 600) m = 90; } mins += m;
    if (x.cy) { var o = cm[x.cy.n] = cm[x.cy.n] || { n: x.cy.n, c: v5code(x.cy.n), la: x.cy.la, lo: x.cy.lo, k: 0, last: "" }; o.k++; o.last = x.e.at; } });
  var rank = Object.keys(cm).map(function (k) { return cm[k]; }).sort(function (a, b) { return b.k - a.k || (a.last < b.last ? 1 : -1); });
  var hcy = S.cfg.casa ? look(nz(S.cfg.casa)) : null, home = hcy ? { n: hcy.n, c: v5code(hcy.n), la: hcy.la, lo: hcy.lo } : rank[0] ? { n: rank[0].n, c: rank[0].c, la: rank[0].la, lo: rank[0].lo } : null;
  var nx = F[0] || null, next = nx ? { t: gName(nx.e), at: nx.e.at.slice(0, 16), n: nx.cy ? nx.cy.n : "", c: nx.cy ? v5code(nx.cy.n) : "", la: nx.cy ? nx.cy.la : null, lo: nx.cy ? nx.cy.lo : null, k: P.length + 1 } : null;
  return { n: P.length, c: rank.length, h: Object.keys(casas).length, hs: Math.round(mins / 60), since: since, rank: rank.slice(0, 8).map(function (r) { return [r.c, r.k, r.n, +r.la.toFixed(3), +r.lo.toFixed(3)]; }), last: P.slice(-5).reverse().map(function (x) { return [gName(x.e), x.cy ? x.cy.n : "", x.e.at.slice(0, 16)]; }), next: next, home: home ? [home.c, +home.la.toFixed(3), +home.lo.toFixed(3), home.n] : null, all: P.map(function (x) { return [gName(x.e), x.cy ? x.cy.n : "", x.e.at.slice(0, 16)]; }) };
}
/* mapa: enquadra sozinho a região das gigs; rotas grossas de casa pra cada cidade, etiqueta igual à do voo e o nº de gigs no anel */
function v11estrLens(E, N, o) {
  o = o || {}; var c = document.createElement("canvas"); c.width = c.height = N; var x = c.getContext("2d"), LS = N / 216, H = 108; x.scale(LS, LS); x.lineCap = "round"; x.lineJoin = "round";
  var pts = (E.rank || []).map(function (r) { return { c: r[0], k: r[1], la: r[3], lo: r[4] }; }), hm = E.home ? { c: E.home[0], la: E.home[1], lo: E.home[2] } : null, nx = E.next && E.next.la != null ? E.next : null;
  if (hm && !pts.some(function (p) { return p.c == hm.c; })) pts.push({ c: hm.c, k: 0, la: hm.la, lo: hm.lo });
  if (nx && !pts.some(function (p) { return p.c == nx.c; })) pts.push({ c: nx.c, k: 0, la: nx.la, lo: nx.lo });
  pts.forEach(function (p) { p.home = hm && p.c == hm.c; p.next = nx && p.c == nx.c; });
  var ctr = pts.length ? v8mid(pts) : { la: -15, lo: -50 }, sp = 0; pts.forEach(function (p) { sp = Math.max(sp, v8gd(ctr, p)); });
  var deg = Math.max(2.4, Math.min(62, sp * 1.55 + 1.2)), R = H / Math.sin(deg * D), G = v8ortho(ctr.la, ctr.lo, R, H, H), W = function (a) { return "rgba(255,255,255," + a + ")"; }, inC = function (p) { return Math.hypot(p.x - H, p.y - H) < H - .5; };
  x.save(); x.beginPath(); x.arc(H, H, H, 0, 7); x.clip();
  var span = Math.min(85, deg * 1.7), RG = v8region(ctr.la, ctr.lo, span, span * 2 / 700), st = 4.6;
  for (var y = 0; y < 216; y += st) for (var xx = (Math.round(y / st) % 2 ? st / 2 : 0); xx < 216; xx += st) { var q = G.I(xx, y); if (!q || !RG.land(q[0], q[1])) continue; x.beginPath(); x.arc(xx, y, .4 * (.6 + .7 * Math.min(1, RG.din(q[0], q[1]) / (deg / 9))), 0, 7); x.fillStyle = W(.58); x.fill(); }
  var line = function (L) { x.beginPath(); var pen = false; L.forEach(function (q) { var p = G.P(q[1], q[0]); if (p.z > .02 && inC(p)) { pen ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y); pen = true; } else pen = false; }); };
  var Bd = V9.B || { est: [] }; if (deg < 20) { x.setLineDash([1.5, 2.5]); (Bd.est || []).forEach(function (l) { line(l); x.strokeStyle = W(.3); x.lineWidth = .6; x.stroke(); }); x.setLineDash([]); } (Bd.pais || []).forEach(function (l) { line(l); x.strokeStyle = W(.5); x.lineWidth = 1; x.stroke(); });
  v8polys().forEach(function (L) { line(L); x.strokeStyle = W(.95); x.lineWidth = 1.5; x.stroke(); });
  var P = pts.map(function (p) { return Object.assign({ P: G.P(p.la, p.lo) }, p); }), h0 = P.filter(function (p) { return p.home; })[0];
  if (h0) P.forEach(function (p) { if (p.home) return; var a = h0.P, e = p.P, L = Math.hypot(e.x - a.x, e.y - a.y) || 1, mx = (a.x + e.x) / 2 - (e.y - a.y) / L * L * .22, my = (a.y + e.y) / 2 + (e.x - a.x) / L * L * .22 * -1;
    [[5, .16], [2.2, 1]].forEach(function (s) { x.beginPath(); x.moveTo(a.x, a.y); x.quadraticCurveTo(mx, my, e.x, e.y); x.strokeStyle = W(s[1]); x.lineWidth = s[0] * (p.k > 1 ? 1 : .8); if (p.next && s[0] < 3) x.setLineDash([5, 4]); x.stroke(); x.setLineDash([]); }); });
  var boxes = [];
  P.forEach(function (p) { var r = p.home ? 11 : 7.5 + Math.min(4, p.k); p.r = r; boxes.push([p.P.x - r, p.P.y - r, p.P.x + r, p.P.y + r]); });
  P.forEach(function (p) { var e = p.P, r = p.r; x.beginPath(); x.arc(e.x, e.y, r, 0, 7); x.fillStyle = "#000"; x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 2; x.stroke(); if (p.next) { x.beginPath(); x.arc(e.x, e.y, r + 4.5, 0, 7); x.lineWidth = 1.3; x.stroke(); }
    x.fillStyle = "#fff"; x.font = "900 " + (p.home ? 11 : 9) + "px -apple-system,Helvetica,sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(String(p.k || (p.next ? "+" : "0")), e.x, e.y + .5); });
  P.forEach(function (p) { var e = p.P; x.font = "800 9px ui-monospace,Menlo,monospace"; var tw = x.measureText(p.c).width + 10, th = 15, gap = p.r + (p.next ? 6 : 3), C = [[gap, -th / 2], [-gap - tw, -th / 2], [-tw / 2, -gap - th], [-tw / 2, gap], [gap * .7, -gap * .7 - th], [-gap * .7 - tw, -gap * .7 - th], [gap * .7, gap * .7], [-gap * .7 - tw, gap * .7]], best = null, bs = 1e9;
    C.forEach(function (d) { var bx = [e.x + d[0], e.y + d[1], e.x + d[0] + tw, e.y + d[1] + th], s = 0; boxes.forEach(function (b) { var ox = Math.max(0, Math.min(bx[2], b[2]) - Math.max(bx[0], b[0])), oy = Math.max(0, Math.min(bx[3], b[3]) - Math.max(bx[1], b[1])); s += ox * oy; }); [[bx[0], bx[1]], [bx[2], bx[1]], [bx[0], bx[3]], [bx[2], bx[3]]].forEach(function (k) { if (Math.hypot(k[0] - H, k[1] - H) > H - 6) s += 400; }); if (s < bs) { bs = s; best = bx; } });
    boxes.push(best); x.beginPath(); x.roundRect(best[0], best[1], tw, th, 4); x.fillStyle = "#000"; x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 1.4; x.stroke(); x.fillStyle = "#fff"; x.textAlign = "left"; x.textBaseline = "middle"; x.fillText(p.c, best[0] + 5, best[1] + th / 2 + .5); });
  x.restore(); return c;
}
function v11estrHash(E) { return v10h(JSON.stringify([E.rank, E.next && [E.next.c, E.next.at], E.home, V11.v])); }
async function v11estrPush(force) {
  if (V11.eb) return; var E = v11estrData(), slim = Object.assign({}, E); delete slim.all; if (JSON.stringify(slim) != JSON.stringify(S.cfg.estr || null)) { S.cfg.estr = slim; save(); }
  if (!(E.rank.length || E.next) || typeof gDrv != "function" || !gDrv() || !navigator.onLine) return; var hh = v11estrHash(E); if (!force && lsg("vp-estr-h") == hh) return;
  V11.eb = 1; try { await v9borders(); var L = v11estrLens(E, 1040), dl = E.next ? Math.max(0, Math.round((new Date(E.next.at.slice(0, 10) + "T12:00") - new Date(lt(new Date()).slice(0, 10) + "T12:00")) / 864e5)) : 0; V10J.N.estr = "ESTRADA";
    var ar = { JMC: v10crispJog("M", L, "estr", dl), JSC: v10crispJog("S", L, "estr", dl), B: v10crisp(L), C: v10crisp(v11estrLens(E, 432)) };
    var j = await (await dApi("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&pageSize=50&fields=files(id,name)&q=" + encodeURIComponent("name contains 'volta-aos-palcos-z-estr-'"))).json(), ids = {}; (j.files || []).forEach(function (f) { ids[f.name] = f.id; });
    for (var k of Object.keys(ar)) { var blob = await new Promise(function (r) { ar[k].toBlob(r, "image/png"); }), n = "volta-aos-palcos-z-estr-" + k + ".png", id = ids[n], ap = { h: hh, v: String(V11.v) };
      if (!id) { var cr = await (await dApi("https://www.googleapis.com/drive/v3/files?fields=id", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: n, parents: ["appDataFolder"], mimeType: "image/png", appProperties: ap }) })).json(); id = cr.id; if (!id) throw { code: "semid" }; }
      await dApi("https://www.googleapis.com/upload/drive/v3/files/" + id + "?uploadType=media", { method: "PATCH", headers: { "Content-Type": "image/png" }, body: blob });
      await dApi("https://www.googleapis.com/drive/v3/files/" + id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ appProperties: ap }) }); }
    try { localStorage.setItem("vp-estr-h", hh); } catch (e) { }
  } catch (e) { } finally { V11.eb = 0; }
}
/* tela no app */
function v11estrOpen(city) {
  var E = v11estrData(); V11.E = E; var cell = function (v, l) { return '<div><b>' + v + '</b><span class="mono">' + l + "</span></div>"; }, mx = Math.max(1, E.rank[0] ? E.rank[0][1] : 1);
  var list = (city ? E.all.filter(function (q) { return q[1] == city; }) : E.all).slice().reverse();
  var h = '<div class="v11es"><div class="v11top mono"><span>' + (city ? "Tocou em " + esc(city) : "Minha estrada") + '</span><span class="ok">' + (E.since ? "desde " + fd(E.since) : "todas as gigs") + '</span></div><div class="v11map"><canvas id="v11ec" width="720" height="720" aria-label="Mapa das cidades onde você tocou"></canvas></div>' +
    (city ? "" : '<div class="v11num">' + cell(E.n, "gigs") + cell(E.c, "cidades") + cell(E.h, "casas") + cell(E.hs + "h", "de set") + "</div>") +
    (city || !E.rank.length ? "" : '<div class="mono v11cap">Onde você mais tocou</div>' + E.rank.map(function (r) { return '<button class="v11rk" onclick="v11estrOpen(\'' + esc(r[2]).replace(/'/g, "\\'") + '\')"><span class="mono">' + esc(r[0]) + '</span><i><b style="width:' + Math.round(r[1] / mx * 100) + '%"></b></i><span class="mono">' + r[1] + "</span></button>"; }).join("")) +
    '<div class="mono v11cap">' + (city ? "Gigs nessa cidade" : "Linha do tempo") + '</div><div class="v11tl">' + (!city && E.next ? '<div class="v11ti nx"><i></i><b>' + esc(E.next.t) + "</b>" + (E.next.n ? " · " + esc(E.next.n) : "") + '<span class="mono">' + fd(E.next.at.slice(0, 10)) + "</span></div>" : "") +
    (list.length ? list.map(function (q) { return '<div class="v11ti"><i></i><b>' + esc(q[0]) + "</b>" + (q[1] ? " · " + esc(q[1]) : "") + '<span class="mono">' + fd(q[2].slice(0, 10)) + "</span></div>"; }).join("") : '<div class="s">As gigs que já aconteceram aparecem aqui.</div>') + "</div>" +
    (city ? '<button class="btn sm g" style="margin-top:14px" onclick="v11estrOpen()">Ver todas as cidades</button>' : "") + "</div>";
  v11sheet(h); v9borders().then(function () { var cv = $("v11ec"); if (!cv) return; var L = v11estrLens(E, 720); cv.getContext("2d").drawImage(L, 0, 0); }).catch(function () { });
}
function v11estrCard() { var E = S.cfg.estr || v11estrData(); return '<button class="grp hud v11card" onclick="v11estrOpen()">' + crn() + '<span class="mono">◉ Minha estrada</span><b>' + E.n + " gig" + (E.n == 1 ? "" : "s") + '</b><span class="s">' + E.c + " cidade" + (E.c == 1 ? "" : "s") + " · " + E.h + " casa" + (E.h == 1 ? "" : "s") + " · " + E.hs + "h de set</span></button>"; }

/* ---------- OUVIDO DE BPM: escuta o grave da caixa e acha o pulso (procura de 60 a 210 e mostra de 88 a 200 sozinho; perto do dobro decide pelo contratempo) ---------- */
/* 05/12: antes só procurava de 100 a 150, e música em 150+ saía como 2/3 (150 → 101). */
/* puro (testável): fluxo de energia do grave por quadro → nota de cada BPM pela autocorrelação em 1 a 8 batidas */
function v11bpmEst(flux, fps, lo, hi) {
  lo = lo || 88; hi = hi || 201; var n = flux.length; if (n < fps * 4) return null; var m = 0, i; for (i = 0; i < n; i++) m += flux[i]; m /= n; var f = new Float32Array(n), K = [1, 3, 5, 3, 1]; for (i = 0; i < n; i++) { var acc = 0, ws = 0; for (var q = -2; q <= 2; q++) { var x = i + q; if (x >= 0 && x < n) { acc += (flux[x] - m) * K[q + 2]; ws += K[q + 2]; } } f[i] = acc / ws; } /* suaviza: batida que cai entre dois quadros não perde força */
  var e0 = 0; for (i = 0; i < n; i++) e0 += f[i] * f[i]; if (e0 <= 1e-9) return null;
  var AC = {}, ac = function (L) { var a = Math.floor(L), t = L - a, s0 = 0, s1 = 0; for (var j = 0; j + a + 1 < n; j++) { s0 += f[j] * f[j + a]; s1 += f[j] * f[j + a + 1]; } return (s0 * (1 - t) + s1 * t) / e0; };
  var acI = function (L) { var a = Math.floor(L), t = L - a; if (AC[a] == null) AC[a] = ac(a); if (AC[a + 1] == null) AC[a + 1] = ac(a + 1); return AC[a] * (1 - t) + AC[a + 1] * t; };
  /* nota de cada andamento: média da autocorrelação em 1..8 batidas (muitas batidas = não confunde com 2/3 ou 3/2) */
  var sc = function (b, exact) { var L = 60 / b * fps, s = 0, w = 0; for (var k = 1; k <= 8; k++) { if (L * k >= n * .75) break; s += (exact ? ac(L * k) : acI(L * k)); w++; } return w ? s / w : -1; };
  var cand = [], b; for (b = 60; b <= 210; b += .5) cand.push([b, sc(b)]);
  var vals = cand.map(function (q) { return q[1]; }), mean = vals.reduce(function (a, c) { return a + c; }, 0) / vals.length, sd = Math.sqrt(vals.reduce(function (a, c) { return a + (c - mean) * (c - mean); }, 0) / vals.length) || 1e-6;
  var best = cand.reduce(function (a, c) { return c[1] > a[1] ? c : a; });
  /* dobra pra faixa da pista: abaixo do mínimo vira o dobro, acima do máximo vira a metade, se o dobro/metade também tiver pulso */
  var B = best[0]; if (B < lo && sc(B * 2) > best[1] * .5) B *= 2; else if (B >= hi && sc(B / 2) > best[1] * .5) B /= 2;
  /* zona do dobro (88-100 ou 176-200): trabalha na metade lenta e decide depois */
  if (B >= 176) B /= 2;
  /* afina em passos de 0,02 em volta */
  var fb = B, fs = -1e9; for (b = B - .6; b <= B + .6; b += .02) { var s = sc(b, true); if (s > fs) { fs = s; fb = b; } }
  var amb = fb < 100.5, fast = false;
  if (amb) { /* batida em todo tempo do dobro (bumbo reto a 190) = força nas posições ímpares igual às pares; casa a 95 com baixo no contratempo = ímpares fracas */
    var Lf = 30 / fb * fps, O = 0, E = 0; for (var k = 1; k <= 8; k++) { if (Lf * k >= n * .75) break; if (k % 2) O += ac(Lf * k); else E += ac(Lf * k); } fast = E > 0 && O / E >= .85; }
  var base = Math.round(fb * 10) / 10;
  return { bpm: fast ? Math.round(fb * 20) / 10 : base, base: base, amb: amb, fast: fast, conf: (best[1] - mean) / sd, peak: best[1] };
}
var BPM = null;
async function v11bpmStart() {
  v11bpmStop(); BPM = { t0: Date.now(), fl: [], est: [], st: "esc", last: null };
  try { var s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); BPM.s = s;
    var A = new (window.AudioContext || window.webkitAudioContext)(); BPM.A = A; if (A.state == "suspended") await A.resume();
    var src = A.createMediaStreamSource(s), lp = A.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 160; lp.Q.value = .7; var hp = A.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 35;
    var pr = A.createScriptProcessor(1024, 1, 1), hop = 256, buf = [], prev = 0; BPM.fps = A.sampleRate / hop;
    pr.onaudioprocess = function (ev) { var d = ev.inputBuffer.getChannelData(0); for (var i = 0; i < d.length; i += hop) { var s2 = 0; for (var j = i; j < i + hop && j < d.length; j++) s2 += d[j] * d[j]; var e = Math.log(1 + 1e3 * Math.sqrt(s2 / hop)), fx = Math.max(0, e - prev); prev = e; BPM.fl.push(fx); BPM.lv = e; } var mx = Math.round(BPM.fps * 10); if (BPM.fl.length > mx) BPM.fl.splice(0, BPM.fl.length - mx); };
    src.connect(hp); hp.connect(lp); lp.connect(pr); pr.connect(A.destination);
    try { if (navigator.wakeLock) BPM.wl = await navigator.wakeLock.request("screen"); } catch (e) { }
    BPM.iv = setInterval(v11bpmTick, 500); v11bpmDraw();
  } catch (e) { BPM.st = "mic"; v11bpmDraw(); }
}
function v11bpmStop() { if (!BPM) return; clearInterval(BPM.iv); try { BPM.s && BPM.s.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { } try { BPM.A && BPM.A.close(); } catch (e) { } try { BPM.wl && BPM.wl.release(); } catch (e) { } BPM.iv = 0; }
function v11bpmTick() {
  if (!BPM) return; var el = (Date.now() - BPM.t0) / 1e3, r = v11bpmEst(BPM.fl, BPM.fps); if (r && (BPM.lv || 0) > .02) BPM.est.push({ t: Date.now(), b: r.base, f: r.fast ? 1 : 0, c: r.conf }); if (BPM.est.length > 240) BPM.est.shift();
  var w = BPM.est.filter(function (q) { return Date.now() - q.t < 15e3 && q.c > 2.2; }), bs = w.map(function (q) { return q.b; }).sort(function (a, b) { return a - b; }), md = bs.length ? bs[Math.floor(bs.length / 2)] : null, spread = bs.length ? bs[bs.length - 1] - bs[0] : 99;
  /* na zona do dobro, vale o que a maioria das leituras decidiu; o outro valor aparece pequeno */
  BPM.alt = null; if (md != null && md < 100.5) { var fv = w.filter(function (q) { return q.f; }).length * 2 > w.length; BPM.alt = fv ? md : Math.round(md * 20) / 10; if (fv) md = Math.round(md * 20) / 10; spread = fv ? spread * 2 : spread; }
  if (md != null && bs.length >= 16 && spread <= 1.2) { BPM.st = "ok"; BPM.v = md; BPM.q = spread <= .6 ? "Firme" : "Boa"; v11bpmKeep(md, spread); }
  else if (BPM.st != "ok" && el > 22) { BPM.st = "ruim"; var all = BPM.est.filter(function (q) { return Date.now() - q.t < 20e3; }).map(function (q) { return q.b; }); BPM.r = all.length ? [Math.floor(Math.min.apply(null, all)), Math.ceil(Math.max.apply(null, all))] : null; }
  else if (BPM.st == "ok" && spread > 2.5) BPM.st = "esc";
  BPM.cur = md != null ? md : (r ? r.bpm : null); v11bpmDraw();
}
/* guarda só a última leitura (o widget mostra) e as recentes pra tendência; não vai pra gig */
function v11bpmKeep(v, sp) { var now = Date.now(), H = (S.cfg.bpmH || []).filter(function (q) { return now - q[0] < 12 * 36e5; }); var l = H[H.length - 1]; if (l && now - l[0] < 45e3) H[H.length - 1] = [now, Math.round(v * 10) / 10]; else H.push([now, Math.round(v * 10) / 10]); S.cfg.bpmH = H.slice(-24);
  var old = H.filter(function (q) { return now - q[0] <= 10 * 6e4 && now - q[0] >= 60e3; })[0], tr = old ? (v - old[1] > .9 ? "sobe" : old[1] - v > .9 ? "desce" : "estavel") : "estavel";
  S.cfg.bpm = { v: Math.round(v * 10) / 10, at: lt(new Date()).slice(0, 16), ts: now, e: .5, tr: tr, de: old ? Math.round(old[1]) : null, q: sp <= .6 ? "firme" : "boa" }; if (!V11.bs || now - V11.bs > 20e3) { V11.bs = now; save(); } }
function v11ring(pct, col) { var r = 108, c = 2 * Math.PI * r; return '<svg viewBox="0 0 240 240" class="v11ring" aria-hidden="true"><circle cx="120" cy="120" r="' + r + '" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="6"/><circle cx="120" cy="120" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + (c * Math.max(.001, Math.min(1, pct))) + " " + c + '" transform="rotate(-90 120 120)"/>' + Array.from({ length: 60 }, function (_, i) { var a = i / 60 * 2 * Math.PI, r1 = 84, r2 = i % 5 ? 92 : 97; return '<line x1="' + (120 + Math.cos(a) * r1).toFixed(1) + '" y1="' + (120 + Math.sin(a) * r1).toFixed(1) + '" x2="' + (120 + Math.cos(a) * r2).toFixed(1) + '" y2="' + (120 + Math.sin(a) * r2).toFixed(1) + '" stroke="' + (i % 5 ? "rgba(255,255,255,.35)" : "#fff") + '" stroke-width="' + (i % 5 ? 1 : 2) + '"/>'; }).join("") + "</svg>"; }
function v11bpmDraw() {
  var b = $("v11bpm"); if (!b || !BPM) return; var el = Math.round((Date.now() - BPM.t0) / 1e3), st = BPM.st, top, ring, val, sub, body, btn;
  var fmt = function (v) { return String(Math.round(v)); };
  if (st == "mic") { top = '<span class="bad">● SEM MICROFONE</span><span></span>'; ring = v11ring(0, "#fff"); val = "—"; sub = "SEM ACESSO"; body = "Libere o microfone pro app nos Ajustes do iPhone (Safari › Microfone) e tente de novo."; btn = '<button class="btn" onclick="v11bpmStart()">Tentar de novo</button>'; }
  else if (st == "ok") { var H = S.cfg.bpm || {}; top = '<span class="ok">● CONFIRMADO</span><span class="mono">' + el + " S</span>"; ring = v11ring(1, "var(--ac)"); val = fmt(BPM.v); sub = "BPM · ±0,5" + (BPM.alt ? " · ou " + fmt(BPM.alt) : ""); body = '<div class="v11two"><div><div class="mono">NOS ÚLTIMOS 10 MIN</div><b>' + (H.tr == "sobe" ? "Subindo ↗" : H.tr == "desce" ? "Descendo ↘" : "Estável →") + '</b><div class="s">' + (H.de != null && H.tr != "estavel" ? "de " + H.de + " pra " + fmt(BPM.v) : "sem mudança") + '</div></div><div style="text-align:right"><div class="mono">LEITURA</div><b>' + BPM.q + '</b><div class="s">' + (BPM.q == "Firme" ? "batida reta e clara" : "dá pra confiar") + "</div></div></div>"; btn = '<button class="btn" onclick="v11bpmStart()">Ouvir de novo</button>'; }
  else if (st == "ruim") { top = '<span style="color:#ffb340">● BARULHO DEMAIS</span><span class="mono">' + el + " S</span>"; ring = v11ring(.3, "#ffb340"); val = "?"; sub = "SEM LEITURA FIRME"; body = (BPM.r ? "Entre " + BPM.r[0] + " e " + BPM.r[1] + ", não dá pra cravar.<br>" : "") + '<span class="s">Chega mais perto da caixa ou espera um trecho com o grave mais limpo.</span>'; btn = '<button class="btn" onclick="v11bpmStart()">Tentar de novo</button>'; }
  else { top = '<span class="ok">● ESCUTANDO</span><span class="mono">' + el + " S</span>"; ring = v11ring(Math.min(1, el / 15), "rgba(255,255,255,.6)"); val = BPM.cur ? "~" + fmt(BPM.cur) : "…"; sub = "AINDA ACERTANDO"; body = "Segura o celular parado,<br>virado pra caixa de som."; btn = '<button class="btn" onclick="v11bpmStop();closeSheet()">Parar</button>'; }
  b.innerHTML = '<div class="v11top mono">' + top + '</div><div class="v11dial">' + ring + '<div class="v11val"><b>' + val + '</b><span class="mono">' + sub + '</span></div></div><div class="v11body">' + body + '</div><div class="v11btn">' + btn + "</div>";
}
function v11bpmOpen() { v11sheet('<div id="v11bpm" class="v11bp"></div><div class="s v11foot">Funciona melhor em house, techno e afins. Mostra a margem de erro em vez de fingir a precisão da CDJ. A tela fica acesa enquanto escuta.</div>'); v11bpmStart(); }
function v11bpmCard() { var b = S.cfg.bpm, ago = b ? Math.round((Date.now() - (b.ts || 0)) / 6e4) : 0; return '<button class="grp hud v11card" onclick="v11bpmOpen()">' + crn() + '<span class="mono">◉ Ouvido de BPM</span><b>' + (b && ago < 720 ? Math.round(b.v) + " BPM" : "Ouvir a pista") + '</b><span class="s">' + (b && ago < 720 ? "há " + (ago < 60 ? ago + " min" : Math.round(ago / 60) + " h") + " · " + (b.tr == "sobe" ? "subindo" : b.tr == "desce" ? "descendo" : "estável") : "aponta pra caixa e descobre o BPM") + "</span></button>"; }

/* ---------- folha e atalhos ---------- */
function v11sheet(h) { SK = "v11"; $("shc").innerHTML = '<div class="grab" aria-hidden="true"></div><button class="shx" type="button" aria-label="Fechar" onclick="closeSheet()">' + ic("x") + "</button>" + h; shOpen(); }
var v11_cs = closeSheet; closeSheet = function () { if (SK == "v11") v11bpmStop(); return v11_cs.apply(this, arguments); };
var v11_pg = pGigs; pGigs = function () { var h = v11_pg.apply(this, arguments), k = '<div class="agcols">', i = h.indexOf(k); return i < 0 ? h : h.slice(0, i) + '<div class="v11cards">' + v11estrCard() + v11bpmCard() + "</div>" + h.slice(i); };
function v11hash() { var t = location.hash.slice(1); if (t == "bpm" || t == "estrada") { history.replaceState(null, "", "#gigs"); if (tab != "gigs") swapTab("gigs"); setTimeout(t == "bpm" ? v11bpmOpen : function () { v11estrOpen(); }, 400); } }
window.addEventListener("hashchange", v11hash); setTimeout(v11hash, 600);
/* recalcula trajetos e estrada: ao abrir, depois de salvar e a cada 20 min */
var v11_sv = save; save = function () { var r = v11_sv.apply(this, arguments); clearTimeout(V11.st); V11.st = setTimeout(function () { v11plans(); v11estrPush(); }, 5000); return r; };
setTimeout(function () { v11plans(); v11estrPush(); }, 9000); setInterval(function () { v11plans(); v11estrPush(); }, 20 * 6e4);
/* a tela já foi desenhada antes desta camada carregar: redesenha uma vez pra aparecerem os cartões */
setTimeout(function () { try { if (tab == "gigs" && !$("shc").closest(".on")) render(); } catch (e) { } }, 50);
