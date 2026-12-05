/* ================= V14 · MAPA DA ABA GIGS e ABERTURA no traço dos widgets (05/12/2026, pedido do Nickolas) =================
   Sai o globo brilhante (estrelas, raios, órbitas, varredura). Entra o desenho dos widgets: globo preto em linhas, terra em pontinhos,
   litoral firme, divisas fracas, tudo dentro do jog da CDJ-3000 (SLIP · VINYL · SYNC · MASTER). Pins = alvo branco com o número de gigs. */
var V14 = { L: null, P: {}, A: 0 };

/* terra em pontinhos: pinta a terra numa camada e troca o preenchimento por uma grade de pontinhos (grade fixa na tela, como no widget) */
function v14pat(x, d, st, r) { var k = Math.round(st * d * 10) + ":" + r; if (V14.P[k]) return V14.P[k]; var s = st * d, c = document.createElement("canvas"); c.width = c.height = Math.max(2, Math.round(s * 2)); var q = c.getContext("2d"), S2 = c.width / 2; q.fillStyle = "#fff";
  [[S2 / 2, S2 / 2], [S2 * 1.5, S2 * 1.5]].forEach(function (p) { q.beginPath(); q.arc(p[0], p[1], r * d, 0, 6.2832); q.fill(); }); return V14.P[k] = x.createPattern(c, "repeat"); }
function v14land(x, W, H, R, cx, cy, V, RS, d, al, st) { var L = V14.L; if (!L) L = V14.L = document.createElement("canvas"); if (L.width != W || L.height != H) { L.width = W; L.height = H; } var q = L.getContext("2d"); q.globalCompositeOperation = "source-over"; q.clearRect(0, 0, W, H);
  fillLand(q, R, cx, cy, V, "#fff", RS); q.globalCompositeOperation = "source-in"; q.fillStyle = v14pat(q, d, st || 4.2, .62); q.fillRect(0, 0, W, H); x.save(); x.globalAlpha = al; x.drawImage(L, 0, 0); x.restore(); }

/* texto curvo no anel (igual ao jog do widget) */
function v14cur(x, tx, ang, RR, fs, a) { x.save(); x.font = "700 " + fs + "px -apple-system,Helvetica,sans-serif"; x.fillStyle = "rgba(255,255,255," + a + ")"; x.textAlign = "center"; x.textBaseline = "middle"; var wd = x.measureText(tx).width, up = Math.sin(ang) < .15, A_ = ang - wd / RR / 2;
  for (var ch of tx) { var cw = x.measureText(ch).width / RR; A_ += cw / 2; var aa = up ? A_ : ang * 2 - A_; x.save(); x.translate(Math.cos(aa) * RR, Math.sin(aa) * RR); x.rotate(up ? aa + Math.PI / 2 : aa - Math.PI / 2); x.fillText(ch, 0, 0); x.restore(); A_ += cw / 2; } x.restore(); }

/* o jog da CDJ-3000 em volta do globo. o: {al: força, rot: giro do prato, draw: 0..1 (anéis se desenhando), lab: força das palavras, pr: arco de dias (0..1 ou null), led: anel de LED} */
function v14jog(x, cx, cy, Rg, d, o) { var al = o.al == null ? 1 : o.al; if (al <= 0) return; var dr = o.draw == null ? 1 : o.draw, W = function (a) { return "rgba(255,255,255," + Math.max(0, a * al) + ")"; };
  x.save(); x.translate(cx, cy); x.lineCap = "round";
  var ring = function (rr, a, lw, k) { var e = Math.max(0, Math.min(1, dr * 1.25 - (k || 0) * .08)); if (e <= 0) return; x.beginPath(); x.arc(0, 0, rr, -Math.PI / 2, -Math.PI / 2 + e * 6.2832); x.strokeStyle = W(a); x.lineWidth = lw; x.stroke(); };
  /* display do jog: anel do ponteiro + CUE no topo */
  var R1 = Rg * 1.045; ring(R1, .3, 1.2 * d, 0);
  if (o.pr != null && o.pr > 0) { x.beginPath(); x.arc(0, 0, R1, -Math.PI / 2, -Math.PI / 2 + o.pr * 6.2832); x.strokeStyle = W(.85); x.lineWidth = 3.2 * d; x.stroke(); var B1 = -Math.PI / 2 + o.pr * 6.2832; x.save(); x.rotate(B1); x.translate(R1, 0); x.rotate(Math.PI / 2); x.fillStyle = "#000"; x.fillRect(-5 * d, -2.5 * d, 10 * d, 5 * d); x.strokeStyle = W(.95); x.lineWidth = 1.4 * d; x.strokeRect(-5 * d, -2.5 * d, 10 * d, 5 * d); x.restore(); }
  /* marcações do display (fixas) */
  var tA = Math.min(1, dr * 1.4); if (tA > 0) for (var i = 0; i < 120; i++) { if (i / 120 > tA) break; var a = i / 120 * 6.2832 - Math.PI / 2, big = i % 10 == 0, r0 = Rg * 1.075, r1 = Rg * (big ? 1.115 : 1.095); x.beginPath(); x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); x.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); x.strokeStyle = W(big ? .7 : .28); x.lineWidth = (big ? 1.4 : .8) * d; x.stroke(); }
  /* faixa das palavras + barras do VINYL dos lados */
  var RR = Rg * 1.2; ring(RR, .06, Rg * .11, 1);
  if (dr >= .8) { var bA = (dr - .8) / .2; x.globalAlpha = bA; x.beginPath(); x.arc(0, 0, RR, Math.PI * .86, Math.PI * 1.14); x.strokeStyle = W(.32); x.lineWidth = Rg * .075; x.stroke(); x.beginPath(); x.arc(0, 0, RR, -Math.PI * .14, Math.PI * .14); x.stroke(); x.globalAlpha = 1; }
  var lab = o.lab == null ? 1 : o.lab; if (lab > 0) { var fs = Math.max(9 * d, Rg * .072); v14cur(x, "SLIP", -Math.PI * .75, RR, fs, .75 * al * lab); v14cur(x, "VINYL", -Math.PI * .25, RR, fs, .75 * al * lab); v14cur(x, "SYNC", Math.PI * .75, RR, fs, .75 * al * lab); v14cur(x, "MASTER", Math.PI * .25, RR, fs, .75 * al * lab); }
  ring(Rg * 1.275, .5, 1.3 * d, 2);
  /* prato (gira): serrilha da borda e anel de fora */
  x.save(); x.rotate(o.rot || 0); var sA = Math.min(1, dr * 1.2); for (var k2 = 0; k2 < 180; k2++) { if (k2 / 180 > sA) break; var ak = k2 / 180 * 6.2832 - Math.PI / 2; x.beginPath(); x.moveTo(Math.cos(ak) * Rg * 1.3, Math.sin(ak) * Rg * 1.3); x.lineTo(Math.cos(ak) * Rg * 1.335, Math.sin(ak) * Rg * 1.335); x.strokeStyle = W(.22); x.lineWidth = .9 * d; x.stroke(); }
  x.restore(); ring(Rg * 1.36, .38, d, 3);
  /* anel de LED do jog (só na abertura): pontinhos acendendo em volta, como a CDJ tocando */
  if (o.led != null) for (var l = 0; l < 48; l++) { var la = l / 48 * 6.2832 - Math.PI / 2, on = ((o.led - l) % 48 + 48) % 48, lv = on < 10 ? 1 - on / 10 : 0; x.beginPath(); x.arc(Math.cos(la) * Rg * 1.01, Math.sin(la) * Rg * 1.01, 1.3 * d, 0, 6.2832); x.fillStyle = W(.12 + .78 * lv); x.fill(); }
  /* CUE: quadradinho branco no topo */
  if (dr > .15) { x.fillStyle = W(1); x.fillRect(-4 * d, -R1 - 4 * d, 8 * d, 8 * d); }
  x.restore(); }

/* o globo em linhas (mesma receita do widget). V = vista {sa,ca,lo}; o: {hq, Z, al} */
function v14globe(x, W, H, R, cx, cy, V, d, o) { o = o || {}; var Z = o.Z || 1, al = o.al == null ? 1 : o.al, FD = o.hq ? fine() : null, k;
  x.save(); x.globalAlpha = al; x.fillStyle = "#000"; x.beginPath(); x.arc(cx, cy, R, 0, 6.2832); x.fill(); x.restore();
  x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 6.2832); x.clip(); x.globalAlpha = al;
  /* grade leve + equador */ var gs = Z > 3 ? 10 : Z > 1.8 ? 15 : 30, gp = function (mer, v) { var pen = false; x.beginPath(); for (var s = mer ? -90 : -180, e = mer ? 90 : 180; s <= e; s += 4) { var la = mer ? s * D : v * D, lo = mer ? v * D : s * D, dl = lo - V.lo, cd = Math.cos(dl), z = V.sa * Math.sin(la) + V.ca * Math.cos(la) * cd; if (z > 0) { var X = cx + R * Math.cos(la) * Math.sin(dl), Y = cy - R * (V.ca * Math.sin(la) - V.sa * Math.cos(la) * cd); pen ? x.lineTo(X, Y) : x.moveTo(X, Y); pen = true; } else pen = false; } x.stroke(); };
  x.strokeStyle = "rgba(255,255,255,0.13)"; x.lineWidth = .9 * d; for (k = -180; k < 180; k += gs) gp(1, k); for (k = -60; k <= 60; k += gs) gp(0, k);
  x.setLineDash([3 * d, 3 * d]); x.strokeStyle = "rgba(255,255,255,0.26)"; gp(0, 0); x.strokeStyle = "rgba(255,255,255,0.14)"; gp(0, 23.44); gp(0, -23.44); x.setLineDash([]);
  /* terra em pontinhos */ v14land(x, W, H, R, cx, cy, V, o.hq ? FD.r : null, d, .62 * (o.dots == null ? 1 : o.dots), Z > 3 ? 3.4 : 4.2);
  x.restore(); x.save(); x.globalAlpha = al;
  /* divisas fracas e litoral firme */ var cw = o.coast == null ? 1 : o.coast;
  gpoly(x, R, cx, cy, o.hq ? FD.b : BORD, Math.min(.45, .3 + Math.max(0, Z - 1.6) * .08) * cw, .7 * d, V);
  if (Z > 3.2 && FD) { x.setLineDash([2 * d, 3 * d]); gpoly(x, R, cx, cy, FD.s, Math.min(.35, (Z - 3.2) * .15) * cw, .6 * d, V); x.setLineDash([]); }
  gpoly(x, R, cx, cy, o.hq ? FD.r : RINGS, .95 * cw, (1.15 + Math.min(.6, Z * .06)) * d, V);
  x.restore();
  /* borda do globo */ x.save(); x.globalAlpha = al; x.strokeStyle = "rgba(255,255,255,0.6)"; x.lineWidth = 1.3 * d; x.beginPath(); x.arc(cx, cy, R, 0, 6.2832); x.stroke(); x.restore(); }

/* pin = alvo do widget: anel branco com o número dentro + anel fino de fora; sem número = anel + ponto */
function v14pin(x, d, X, Y, r, txt, on, t, ph) {
  if (ph != null) { x.strokeStyle = "rgba(255,255,255," + .6 * (1 - ph) + ")"; x.lineWidth = 1.1 * d; x.beginPath(); x.arc(X, Y, r + 4 * d + 14 * ph * d, 0, 6.2832); x.stroke(); }
  x.fillStyle = "#000"; x.beginPath(); x.arc(X, Y, r, 0, 6.2832); x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 2.2 * d; x.stroke();
  x.strokeStyle = "rgba(255,255,255,0.6)"; x.lineWidth = d; x.beginPath(); x.arc(X, Y, r + 4 * d, 0, 6.2832); x.stroke();
  if (txt !== "" && txt != null) { x.fillStyle = "#fff"; x.font = "700 " + Math.max(9 * d, r * 1.05) + "px -apple-system,Helvetica,sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(String(txt), X, Y + .5 * d); x.textAlign = "left"; }
  else { x.fillStyle = "#fff"; x.beginPath(); x.arc(X, Y, Math.max(2 * d, r * .38), 0, 6.2832); x.fill(); }
  if (on) { x.save(); x.translate(X, Y); x.rotate(t / 700); x.strokeStyle = "rgba(255,255,255,0.85)"; x.lineWidth = 1.2 * d; x.setLineDash([5 * d, 4 * d]); x.beginPath(); x.arc(0, 0, r + 10 * d, 0, 6.2832); x.stroke(); x.restore(); } }

/* rotas e visitas do app (v5) saíam na cor de destaque: aqui saem brancas, no mesmo traço */
function v14mono(x, W, H, fn) { var c = V14.M; if (!c) c = V14.M = document.createElement("canvas"); if (c.width != W || c.height != H) { c.width = W; c.height = H; } var q = c.getContext("2d"); q.globalCompositeOperation = "source-over"; q.clearRect(0, 0, W, H); try { fn(q); } catch (e) {} q.globalCompositeOperation = "source-in"; q.fillStyle = "#fff"; q.fillRect(0, 0, W, H); x.drawImage(c, 0, 0); }

/* ---------- novo laço do globo de Gigs (mesma lógica de toque/zoom/giro do original; só o desenho muda) ---------- */
gLoop = function (t) { GL.raf = 0; var c = GL.c; if (!c || !c.isConnected || document.hidden || tab != "gigs" || GL.on === false || inIntro()) return;
  if (!gWant()) { clearTimeout(GL.to); if (gSpin()) GL.to = setTimeout(gWake, Math.max(60, 2600 - (Date.now() - GL.idle))); return; }
  GL.raf = requestAnimationFrame(gLoop); GL.f = (GL.f || 0) + 1; if (!GL.dirty && !GL.drag && GL.tl == null && Math.abs(GL.zt - GL.z) < .01 && GL.f % 2) return; GL.dirty = 0; var x = GL.x, d = GL.d, W = c.width, H = c.height, i, dl;
  GL.z += (GL.zt - GL.z) * .14; if (Math.abs(GL.zt - GL.z) < .003) GL.z = GL.zt;
  var Z = GL.z, R = Math.min(W, H) * .31 * Z, cx = W / 2, cy = H / 2, lv = Z < 1.9 ? 0 : Z < 4 ? 1 : 2; GL.R = R;
  if (lv != GL.lv) { GL.lv = lv; var bb = document.querySelectorAll("#gseg button"); for (i = 0; i < bb.length; i++) bb[i].classList.toggle("on", GL.fly ? i == 3 : i == lv); }
  if (GL.tl != null) { dl = wrap(GL.tl - GL.lo); GL.lo += dl * .09; GL.la += (GL.tp - GL.la) * .09; if (Math.abs(dl) < .003 && Math.abs(GL.tp - GL.la) < .003) GL.tl = null; }
  else if (!GL.drag) { GL.lo += GL.vx; GL.vx *= .94; if (!RM && !GL.sel && !GL.selC && Z < 1.5 && Date.now() - GL.idle > 2500) GL.lo += .0022; }
  GL.la = Math.max(-1.25, Math.min(1.25, GL.la)); GL.sa = Math.sin(GL.la); GL.ca = Math.cos(GL.la);
  x.clearRect(0, 0, W, H); x.lineCap = "round"; x.setLineDash([]);
  /* o jog some quando aproxima (o globo passa a encher o quadro) e o prato acompanha o giro do globo */
  V14.A = (V14.A || 0) + (GL.vx || 0) * .6 + (gSpin() && !GL.drag ? .0011 : 0);
  v14jog(x, cx, cy, R, d, { al: Math.max(0, 1 - (Z - 1) / .55), rot: -GL.lo * .5 });
  var hq = Z >= 2.2; v14globe(x, W, H, R, cx, cy, GL, d, { hq: hq, Z: Z });
  var rt = GL.fly ? [] : lv == 0 ? GL.rc : GL.route; for (i = 1; i < rt.length; i++) garc(x, R, cx, cy, rt[i - 1], rt[i], i == 1, t, d);
  GL.hit = []; var ph0 = t / 1500; if (window.v5visDraw) v14mono(x, W, H, function (q) { v5visDraw(q, R, cx, cy, d, t, lv); });
  if (GL.fly); else if (lv == 0) GL.cts.forEach(function (o, n) { var p = pj(o.la * D, o.lo * D); if (p[2] < .04) return; var X = cx + R * p[0], Y = cy - R * p[1], r = (9 + Math.min(7, Math.sqrt(o.cnt) * 1.8)) * d; GL.hit.push({ k: "c", o: o, x: X, y: Y }); v14pin(x, d, X, Y, r, o.cnt, GL.selC == o.n, t, (ph0 + n * .37) % 1); glab(x, d, o.n, X, Y + r + 14 * d, .9, "center"); });
  else GL.pins.forEach(function (pn, n) { var p = pj(pn.la * D, pn.lo * D); if (p[2] < .04) return; var X = cx + R * p[0], Y = cy - R * p[1], on = pn.n == GL.sel, m = pn.ev.length, ph = (ph0 + n * .37) % 1; GL.hit.push({ k: "p", o: pn, x: X, y: Y });
    if (lv == 1) { var r = (m > 1 ? 8 + Math.min(5, m * .7) : 6) * d; v14pin(x, d, X, Y, r, m > 1 ? m : "", on, t, ph); if (on) gpill(x, d, W, pn.n, X, Y); else glab(x, d, pn.n, X + r + 10 * d, Y, .85, "left"); }
    else { var rad = (m > 1 ? 24 + Math.min(16, m * 1.6) : 22) * d; v14pin(x, d, X, Y, 4.5 * d, "", false, t, ph);
      pn.ev.forEach(function (e, j) { var an = m > 1 ? -Math.PI / 2 + j / m * 6.2832 : -Math.PI / 4, sx = X + Math.cos(an) * rad, sy = Y + Math.sin(an) * rad, se = e.id == GL.selE; GL.hit.push({ k: "e", o: { e: e, cn: pn.n }, x: sx, y: sy });
        x.strokeStyle = "rgba(255,255,255,0.3)"; x.lineWidth = d; x.beginPath(); x.moveTo(X + Math.cos(an) * 9 * d, Y + Math.sin(an) * 9 * d); x.lineTo(sx, sy); x.stroke(); v14pin(x, d, sx, sy, (se ? 5 : 3.6) * d, "", se, t);
        glab(x, d, String(new Date(e.at).getDate()), X + Math.cos(an) * (rad + 14 * d), Y + Math.sin(an) * (rad + 14 * d), se ? 1 : .8, "center"); });
      if (on) gpill(x, d, W, pn.n, X, Y); else glab(x, d, pn.n, X, Y + rad + 24 * d, .85, "center"); } });
  /* aproximado: régua de distância discreta e mira no centro (o jog já sumiu) */
  if (Z > 1.5) { var fa = Math.min(1, (Z - 1.5) / .5); x.globalAlpha = fa; x.font = "600 " + 9.5 * d + "px ui-monospace,Menlo,monospace"; x.fillStyle = "rgba(255,255,255,0.55)"; var kpp = 6371 / (R / d), kn = nice(kpp * 80), bw = kn / kpp * d, by_ = H - 16 * d; x.strokeStyle = "rgba(255,255,255,0.6)"; x.lineWidth = d; x.beginPath(); x.moveTo(14 * d, by_ - 4 * d); x.lineTo(14 * d, by_); x.lineTo(14 * d + bw, by_); x.lineTo(14 * d + bw, by_ - 4 * d); x.stroke(); x.textBaseline = "bottom"; x.fillText((kn >= 1 ? kn : kn.toFixed(1)) + " KM", 14 * d, by_ - 6 * d);
    x.strokeStyle = "rgba(255,255,255,0.35)"; x.beginPath(); x.moveTo(cx - 10 * d, cy); x.lineTo(cx - 4 * d, cy); x.moveTo(cx + 4 * d, cy); x.lineTo(cx + 10 * d, cy); x.moveTo(cx, cy - 10 * d); x.lineTo(cx, cy - 4 * d); x.moveTo(cx, cy + 4 * d); x.lineTo(cx, cy + 10 * d); x.stroke(); x.globalAlpha = 1; }
};

/* ---------- ABERTURA nova: o jog da CDJ liga, o prato gira e freia, o globo em linhas para na cidade da próxima gig, o arco marca os dias ----------
   mesma duração (3,45 s, toque pula) e a pílula T-x continua embaixo. Fundo preto puro, sem brilho, raios, estrelas ou chão de grade. */
introDraw = function (t) { var c = $("ic"); if (!c || !c.isConnected) return; requestAnimationFrame(introDraw); var d = Math.min(1.75, window.devicePixelRatio || 1), W = Math.round(innerWidth * d), H = Math.round(innerHeight * d); if (!W || !H) return; if (c.width != W || c.height != H) { c.width = W; c.height = H; }
  var T = Math.max(0, t - IT0), x = c.getContext("2d"), cx = W / 2, cy = H * .44, mR = Math.min(W, H), R0 = Math.min(mR * .3, H * .22);
  x.setLineDash([]); x.lineCap = "round"; x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
  var np = null; try { np = nextPlace(); } catch (e) {} var tg = np ? np.c : { lo: -46.6, la: -23.5 }, days = null; try { var ng = nextGigT(); if (ng && ng.at) days = dLeft(ng.at); } catch (e) {}
  /* entrada: o globo cresce (leve passada do ponto) e o jog se desenha em volta */
  var ap = eob(cl01((T - 150) / 1100)), R = R0 * (.55 + .45 * Math.min(1.03, ap)), ga = cl01((T - 150) / 600), dr = eo3(cl01((T - 250) / 1100)), lab = cl01((T - 1000) / 450);
  /* o prato gira rápido e freia (como dar play e o jog acompanhar); o globo gira junto e para na cidade da gig */
  var sp = eo3(cl01(T / 2700)), pr = eo3(cl01((T - 150) / 2700)), lo = tg.lo * D - (1 - pr) * 9, la = -.35 * (1 - pr) + tg.la * D * .85 * pr, V = { sa: Math.sin(la), ca: Math.cos(la), lo: lo };
  /* arco de dias até a gig (120 dias = vazio, igual ao widget) */ var pd = days == null ? 0 : Math.max(.02, Math.min(1, 1 - days / 120)), arc = pd * eo3(cl01((T - 1300) / 1100));
  /* saída: o jog afasta e some, fica só o traço */ var out = cl01((T - 2950) / 500), sc = 1 + .08 * eo3(out);
  x.save(); x.globalAlpha = 1 - out; x.translate(cx, cy); x.scale(sc, sc); x.translate(-cx, -cy);
  v14jog(x, cx, cy, R, d, { al: ga, draw: dr, lab: lab, rot: sp * 7.5, pr: arc > .002 ? arc : null, led: T / 1000 * 48 * 2.07 });
  v14globe(x, W, H, R, cx, cy, V, d, { al: ga, dots: cl01((T - 500) / 700), coast: cl01((T - 300) / 600) });
  /* alvo na cidade da gig, com ondas de radar */ var tp = cl01((T - 2050) / 350); if (tp > 0) { var dl = tg.lo * D - V.lo, cd = Math.cos(dl), z = V.sa * Math.sin(tg.la * D) + V.ca * Math.cos(tg.la * D) * cd; if (z > .05) { var X = cx + R * Math.cos(tg.la * D) * Math.sin(dl), Y = cy - R * (V.ca * Math.sin(tg.la * D) - V.sa * Math.cos(tg.la * D) * cd); x.globalAlpha = (1 - out) * tp;
    for (var w = 0; w < 2; w++) { var ph = ((T - 2050) / 1100 + w * .5) % 1; x.strokeStyle = "rgba(255,255,255," + .7 * (1 - ph) + ")"; x.lineWidth = 1.2 * d; x.beginPath(); x.arc(X, Y, (9 + 22 * ph) * d, 0, 6.2832); x.stroke(); }
    x.strokeStyle = "#fff"; x.lineWidth = 2.2 * d; x.beginPath(); x.arc(X, Y, 8 * d * (1.6 - .6 * eo3(tp)), 0, 6.2832); x.stroke(); x.fillStyle = "#fff"; x.beginPath(); x.arc(X, Y, 3 * d, 0, 6.2832); x.fill(); } }
  x.restore(); x.globalAlpha = 1;
  /* fecho: um anel fino abre a partir do jog (sem clarão) */ if (out > 0) { x.strokeStyle = "rgba(255,255,255," + (.55 * (1 - out)).toFixed(3) + ")"; x.lineWidth = 1.2 * d; x.beginPath(); x.arc(cx, cy, R * (1.36 + out * 1.6), 0, 6.2832); x.stroke(); } };
