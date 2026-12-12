/* v20 (12/12/2026) · ESFERA DO JARVIS no cartão "Jarvis no Mac": a mesma bola de pontinhos do Jarvis do Mac
   (espiral de Fibonacci girando, mais clara na frente, bolinhas acendendo e apagando). Azul = online, cinza = desligado,
   âmbar pulsando = tarefa rodando. Fica no lugar da bolinha de status. */
var JVO = { pts: null, raf: 0, last: 0 };
function jvoPts(n) { var p = [], g = Math.PI * (3 - Math.sqrt(5)); for (var i = 0; i < n; i++) { var y = 1 - i / (n - 1) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)), t = g * i; p.push([Math.cos(t) * r, y, Math.sin(t) * r, Math.random() * 6.283, .4 + Math.random() * 1.2]); } return p; }
function jvoDraw(cv, t, lv) {
  lv = lv || 0;
  var dpr = Math.min(3, window.devicePixelRatio || 2), S = cv.clientWidth || 44; if (!S) return;
  if (cv.width != Math.round(S * dpr)) { cv.width = cv.height = Math.round(S * dpr); }
  var x = cv.getContext("2d"), H = S / 2, R = H * (.78 + lv * .14), on = cv.classList.contains("on"), busy = cv.getAttribute("data-busy") == "1";
  var C = cv.getAttribute("data-rec") == "1" ? [90, 255, 190] : busy ? [255, 186, 72] : on ? [65, 227, 255] : [150, 150, 160], dim = on || busy || lv ? 1 : .55;
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, S, S);
  var hal = x.createRadialGradient(H, H, R * .2, H, H, R * 1.25); hal.addColorStop(0, "rgba(" + C + "," + (on || busy ? .14 + (busy ? .08 * Math.sin(t * 4) : 0) : .05) + ")"); hal.addColorStop(1, "rgba(" + C + ",0)");
  x.fillStyle = hal; x.beginPath(); x.arc(H, H, R * 1.25, 0, 6.283); x.fill();
  var rot = t * (busy ? .9 : .35), cR = Math.cos(rot), sR = Math.sin(rot), tl = -.36, cT = Math.cos(tl), sT = Math.sin(tl), k = S / 100, cam = 3.2;
  x.globalCompositeOperation = "lighter"; x.fillStyle = "rgb(" + C + ")";
  var n = S < 50 ? 160 : S < 80 ? 300 : 560, P = JVO.pts[n] || (JVO.pts[n] = jvoPts(n));
  for (var i = 0; i < P.length; i++) { var p = P[i], X1 = p[0] * cR - p[2] * sR, Z1 = p[0] * sR + p[2] * cR, Y2 = p[1] * cT - Z1 * sT, Z2 = p[1] * sT + Z1 * cT, pr = cam / (cam - Z2), d = (Z2 + 1) / 2;
    var tw = Math.sin(t * p[4] + p[3]), sp = tw > .93 ? (tw - .93) / .07 : 0;   /* bolinhas acendendo */
    var a = (.08 + d * d * .95) * dim * (.8 + .2 * tw) + sp * .55, r = (.3 + d * 1.05) * k * (S < 50 ? 1.45 : 1) * (1 + sp * 1.1);
    x.globalAlpha = Math.min(1, a); x.beginPath(); x.arc(H + X1 * R * pr / 1.18, H + Y2 * R * pr / 1.18, Math.max(.3, r), 0, 6.283); x.fill(); }
  x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
}
function jvoLoop(now) {
  JVO.raf = 0; var L = document.querySelectorAll("#jvc canvas.jvo"); if (!L.length || document.hidden) return;
  if (now - JVO.last > 33) { JVO.last = now; var busy = typeof jvRod == "function" && jvRod() > 0; for (var i = 0; i < L.length; i++) { L[i].setAttribute("data-busy", busy ? "1" : "0"); jvoDraw(L[i], now / 1000); } }
  JVO.raf = requestAnimationFrame(jvoLoop);
}
function jvoStart() { if (!JVO.pts) JVO.pts = {}; if (!JVO.raf) JVO.raf = requestAnimationFrame(jvoLoop); }
var _jc20 = jvCard; jvCard = function () { var h = _jc20.apply(this, arguments); if (!h) return h; h = h.replace(/<span class="jvo([^"]*)"><\/span>/, '<canvas class="jvo$1" aria-hidden="true"></canvas>'); setTimeout(jvoStart, 0); return h; };
var _jpt20 = jvPaint; jvPaint = function () { _jpt20.apply(this, arguments); jvoStart(); };
document.addEventListener("visibilitychange", function () { if (!document.hidden) jvoStart(); });
setTimeout(jvoStart, 1500);

IC.mic = "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3M8.5 21h7";
/* ===== COMANDO DE VOZ (12/12): grava no celular, sobe o áudio pro Drive e o Jarvis do Mac transcreve e executa ===== */
var JVZ = { rec: null, st: null, ac: null, an: null, ch: [], t0: 0, fala: 0, sil: 0, raf: 0, lv: 0, ok: false };
function jvVozOk() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder); }
function jvSemIntro() { var it = $("intro"); if (it && it.onclick && !it.classList.contains("gone")) try { it.onclick(); } catch (e) { } }
function jvVoz(auto) {
  jvSemIntro(); [200, 600, 1200].forEach(function (ms) { setTimeout(jvSemIntro, ms); });   /* aberto pelo widget: pula a abertura do globo */
  if (!jvOk()) { toast("Conecte o Google aqui primeiro (Ajustes › Google)", "err"); return; }
  if (!jvVozOk()) { toast("Este celular não deixa gravar áudio pelo app. Use o Pedir ao Jarvis escrito.", "err"); return; }
  v5sheet("Falar com o Jarvis", jvOn() ? "Fala o comando como se estivesse no Mac. Ele executa lá." : "O Mac está desligado agora: ele faz assim que ligar (até 15 min).",
    '<div class="jvz"><canvas id="jvzc" class="on" aria-hidden="true"></canvas><div id="jvzt" class="jvzt">Toque pra falar</div>' +
    '<button id="jvzb" class="jvzb" onclick="jvVozToggle()">' + ic("mic") + '<span>Falar</span></button></div>', "", null);
  JVZ.raf || (JVZ.raf = requestAnimationFrame(jvVozAnim));
  if (auto) setTimeout(jvVozToggle, 350);
}
function jvVozAnim(now) {
  JVZ.raf = 0; var c = $("jvzc"); if (!c) { jvVozPara(true); return; }
  if (!JVO.pts) JVO.pts = {};
  var lv = 0, raw = 0; if (JVZ.an) { var d = new Uint8Array(JVZ.an.fftSize); JVZ.an.getByteTimeDomainData(d); var m = 0; for (var i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i] - 128)); raw = m; lv = Math.min(1, m / 50); }
  if (JVZ.rec && raw > 0) JVZ.vivo = 1;   /* medidor funcionando */
  JVZ.lv += (lv - JVZ.lv) * .3; c.setAttribute("data-rec", JVZ.rec ? "1" : "0"); jvoDraw(c, now / 1000 * (JVZ.rec ? 2.2 : 1), JVZ.lv);
  if (JVZ.rec) {   /* para sozinho: 1,3 s de silêncio depois de falar, ou 20 s */
    var dt = (now - JVZ.t0) / 1000; if (lv > .1) { JVZ.fala = 1; JVZ.sil = now; }
    var manual = !JVZ.vivo && dt > 1.2;   /* o iPhone bloqueou o medidor de volume: grava sem ele, você toca em Parar (ou para em 15 s) */
    if (manual) { JVZ.fala = 1; JVZ.lv = .25 + .15 * Math.sin(now / 180); }
    var t = $("jvzt"); if (t) t.textContent = manual ? "Gravando… toque em Parar quando terminar (" + Math.ceil(15 - dt) + " s)" : JVZ.fala ? "Ouvindo… (" + Math.ceil(20 - dt) + " s)" : "Pode falar…";
    if (manual ? dt > 15 : ((JVZ.fala && now - JVZ.sil > 1300) || dt > 20 || (!JVZ.fala && dt > 8))) jvVozPara(false);
  }
  JVZ.raf = requestAnimationFrame(jvVozAnim);
}
async function jvVozToggle() { if (JVZ.rec) { JVZ.fala = 1; jvVozPara(false); return; }
  try {
    JVZ.st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    try { JVZ.ac = new (window.AudioContext || window.webkitAudioContext)(); await JVZ.ac.resume(); var src = JVZ.ac.createMediaStreamSource(JVZ.st); JVZ.an = JVZ.ac.createAnalyser(); JVZ.an.fftSize = 512; src.connect(JVZ.an); } catch (e) { JVZ.an = null; }
    var mt = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].filter(function (t) { return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t); })[0];
    JVZ.ch = []; JVZ.rec = new MediaRecorder(JVZ.st, mt ? { mimeType: mt } : undefined);
    JVZ.rec.ondataavailable = function (e) { if (e.data && e.data.size) JVZ.ch.push(e.data); };
    JVZ.rec.onstop = function () { var b = new Blob(JVZ.ch, { type: JVZ.rec && JVZ.rec.mimeType || mt || "audio/mp4" }); var ok = JVZ.ok; JVZ.rec = null; jvVozSolta(); if (ok && JVZ.fala) jvVozManda(b); else { var t = $("jvzt"); if (t) t.textContent = JVZ.fala ? "Cancelado" : "Não ouvi nada. Toque pra tentar de novo"; jvVozBtn(); } };
    JVZ.t0 = performance.now(); JVZ.fala = 0; JVZ.sil = 0; JVZ.vivo = 0; JVZ.ok = true; JVZ.rec.start(250);
    try { navigator.vibrate && navigator.vibrate(15); } catch (e) { } jvVozBtn();
    JVZ.raf || (JVZ.raf = requestAnimationFrame(jvVozAnim));
  } catch (e) { var t = $("jvzt"); if (t) t.textContent = "Libere o microfone pro app nos Ajustes do iPhone"; jvVozSolta(); }
}
function jvVozBtn() { var b = $("jvzb"); if (b) b.innerHTML = JVZ.rec ? ic("x") + "<span>Parar</span>" : ic("mic") + "<span>Falar de novo</span>"; if (b) b.classList.toggle("rec", !!JVZ.rec); }
function jvVozPara(cancela) { if (cancela) JVZ.ok = false; try { if (JVZ.rec && JVZ.rec.state != "inactive") JVZ.rec.stop(); else jvVozSolta(); } catch (e) { jvVozSolta(); } }
function jvVozSolta() { try { JVZ.st && JVZ.st.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { } try { JVZ.ac && JVZ.ac.close(); } catch (e) { } JVZ.st = JVZ.ac = JVZ.an = null; }
async function jvVozManda(blob) {
  var t = $("jvzt"); if (t) t.textContent = "Mandando pro Jarvis…";
  try {
    var ext = /webm/.test(blob.type) ? "webm" : "m4a", bd = "jvz" + Date.now(), meta = JSON.stringify({ name: "volta-aos-palcos-voz-" + Date.now() + "." + ext, parents: ["appDataFolder"], mimeType: blob.type || "audio/mp4" });
    var body = new Blob(["--" + bd + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" + meta + "\r\n--" + bd + "\r\nContent-Type: " + (blob.type || "audio/mp4") + "\r\n\r\n", blob, "\r\n--" + bd + "--"]);
    var r = await (await dApi("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", { method: "POST", headers: { "Content-Type": "multipart/related; boundary=" + bd }, body: body })).json();
    if (!r || !r.id) throw 0;
    await jvSend("voz", r.id);
    if (t) t.textContent = jvOn() ? "Mandei! O Jarvis já vai fazer." : "Mandei. Ele faz quando o Mac ligar."; setTimeout(function () { if ($("jvzc")) closeSheet(); }, 1600);
  } catch (e) { if (t) t.textContent = "Não consegui mandar. Confira a internet e tente de novo"; jvVozBtn(); }
}
/* widget e atalhos: #jv=voz abre já gravando */
var _jvh20 = jvHash; jvHash = function () { var m = /^#jv=voz/.exec(location.hash); if (!m) return _jvh20.apply(this, arguments); history.replaceState(null, "", location.pathname + location.search); setTimeout(function () { jvVoz(true); }, 700); };
window.removeEventListener("hashchange", _jvh20); window.addEventListener("hashchange", jvHash); jvHash();   /* já na carga: o jvHash antigo (800 ms) apagaria o #jv=voz */
/* botão de microfone no cartão (aberto: botão grande "Falar com o Jarvis"; minimizado: no lugar do balão) */
var _jc20b = jvCard; jvCard = function () { var h = _jc20b.apply(this, arguments); if (!h) return h;
  h = h.replace(/onclick="event\.stopPropagation\(\);jvAsk\('pedido','Pedir ao Jarvis…'\)" aria-label="Pedir ao Jarvis">[\s\S]*?<\/button>/, 'onclick="event.stopPropagation();jvVoz(true)" aria-label="Falar com o Jarvis">' + ic("mic") + "</button>");
  return h.replace('<div class="jvq">', '<button class="jvfala" onclick="jvVoz(true)">' + ic("mic") + '<span><b>Falar com o Jarvis</b><i>ele executa no Mac</i></span></button><div class="jvq">'); };
