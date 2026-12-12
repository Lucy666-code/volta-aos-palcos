/* v20 (12/12/2026) · ESFERA DO JARVIS no cartão "Jarvis no Mac": a mesma bola de pontinhos do Jarvis do Mac
   (espiral de Fibonacci girando, mais clara na frente, bolinhas acendendo e apagando). Azul = online, cinza = desligado,
   âmbar pulsando = tarefa rodando. Fica no lugar da bolinha de status. */
var JVO = { pts: null, raf: 0, last: 0 };
function jvoPts(n) { var p = [], g = Math.PI * (3 - Math.sqrt(5)); for (var i = 0; i < n; i++) { var y = 1 - i / (n - 1) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)), t = g * i; p.push([Math.cos(t) * r, y, Math.sin(t) * r, Math.random() * 6.283, .4 + Math.random() * 1.2]); } return p; }
function jvoDraw(cv, t) {
  var dpr = Math.min(3, window.devicePixelRatio || 2), S = cv.clientWidth || 44; if (!S) return;
  if (cv.width != Math.round(S * dpr)) { cv.width = cv.height = Math.round(S * dpr); }
  var x = cv.getContext("2d"), H = S / 2, R = H * .84, on = cv.classList.contains("on"), busy = cv.getAttribute("data-busy") == "1";
  var C = busy ? [255, 186, 72] : on ? [65, 227, 255] : [150, 150, 160], dim = on || busy ? 1 : .55;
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
