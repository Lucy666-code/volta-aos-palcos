/* V12 · PÔSTER DO SET: cada gig vira um quadro.
   Relevo real da cidade (altitude da AWS + ruas do OpenStreetMap) ou a sua foto em ondas,
   tinta em degradê sobre papel escuro, halo do som, sulcos prensados e assinatura a lápis. */
var V12 = { mode: "cidade", pal: "madrugada", pk: null, foto: null, fr: null, gid: null, cache: {}, busy: 0 };

/* ---------- motor de desenho (unidades: 1000 de largura × 1400 de altura) ---------- */
var V12A = (function () {
  var hash = function (x, y) { var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
  var sm = function (t) { return t * t * (3 - 2 * t); };
  function vn(x, y) { var xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi), a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf; }
  function fbm(x, y) { return vn(x, y) * .55 + vn(x * 2.1, y * 2.1) * .3 + vn(x * 4.3, y * 4.3) * .15; }
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function energy(t, pk) { var base = .42 + .38 * Math.pow(t, 1.15) + .25 * Math.exp(-Math.pow((t - pk) / .07, 2)), brk = .32 * Math.exp(-Math.pow((t - .45) / .025, 2)) + .22 * Math.exp(-Math.pow((t - .69) / .018, 2)), fade = t > .93 ? (1 - (t - .93) / .07) * .6 + .4 : 1; return Math.max(.08, Math.min(1, (base - brk) * fade)); }
  function mix(st, t) { for (var i = 1; i < st.length; i++) if (t <= st[i][0]) { var a = st[i - 1], b = st[i], k = (t - a[0]) / (b[0] - a[0]); return [0, 1, 2].map(function (j) { return a[1][j] + (b[1][j] - a[1][j]) * k; }); } return st[st.length - 1][1]; }
  /* mapa de ruído em baixa resolução, amostrado com interpolação (economiza memória no iPhone) */
  function lowNoise(W, H, step, sd) { var bw = Math.ceil(W / step) + 2, bh = Math.ceil(H / step) + 2, a = new Float32Array(bw * bh); for (var y = 0; y < bh; y++) for (var x = 0; x < bw; x++) a[y * bw + x] = fbm(x * .18 + sd, y * .18 + sd * 2);
    return function (px, py) { var fx = px / step, fy = py / step, x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0, i = y0 * bw + x0; return (a[i] * (1 - tx) + a[i + 1] * tx) * (1 - ty) + (a[i + bw] * (1 - tx) + a[i + bw + 1] * tx) * ty; }; }
  /* camada de tinta: desenha em preto, ganha falhas e manchas e é impressa por cima */
  function ink(ctx, s, color, o, draw) {
    var W = ctx.canvas.width, H = ctx.canvas.height, L = document.createElement("canvas"); L.width = W; L.height = H;
    var lc = L.getContext("2d"); lc.setTransform(s, 0, 0, s, 0, 0);
    if (o.dx || o.dy || o.rot) { lc.translate(500 + (o.dx || 0), 700 + (o.dy || 0)); lc.rotate((o.rot || 0) * Math.PI / 180); lc.translate(-500, -700); }
    lc.fillStyle = lc.strokeStyle = "#000"; draw(lc);
    var bl = lowNoise(W, H, 24, o.sd), img = lc.getImageData(0, 0, W, H), d = img.data, den = o.den || .8, sp = o.sp || .05, q = 12345 + o.sd * 999, r = color[0], g = color[1], b = color[2];
    var GR = o.grad ? (function () { var a = new Uint8Array(H * 3); for (var y = 0; y < H; y++) { var c = o.grad(y / H); a[y * 3] = c[0]; a[y * 3 + 1] = c[1]; a[y * 3 + 2] = c[2]; } return a; })() : null;
    for (var y = 0; y < H; y++) { if (GR) { r = GR[y * 3]; g = GR[y * 3 + 1]; b = GR[y * 3 + 2]; } var row = y * W * 4;
      for (var x = 0; x < W; x++) { var i = row + x * 4, a = d[i + 3]; if (!a) continue; q = (q * 1103515245 + 12345) & 0x7fffffff; var rn = q / 0x7fffffff;
        a *= den + (1 - den) * bl(x, y) * 1.25; if (rn < sp) a *= .25 + rn / sp * .4; else a *= .9 + rn * .1; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a > 255 ? 255 : a; } }
    lc.putImageData(img, 0, 0); img = null;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = o.mode || "multiply"; ctx.globalAlpha = o.alpha || 1; ctx.drawImage(L, 0, 0); ctx.restore(); L.width = L.height = 1;
  }
  function paper(ctx, s, base) {
    var W = ctx.canvas.width, H = ctx.canvas.height; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);
    var img = ctx.getImageData(0, 0, W, H), d = img.data, q = 777, bl = lowNoise(W, H, 12 * s, 3.3);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var i = (y * W + x) * 4; q = (q * 1103515245 + 12345) & 0x7fffffff; var n = (q / 0x7fffffff - .5) * 9 + (bl(x, y) - .5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    ctx.putImageData(img, 0, 0); img = null; ctx.setTransform(s, 0, 0, s, 0, 0); seed = 99;
    for (var k = 0; k < 700; k++) { var x0 = rnd() * 1000, y0 = rnd() * 1400, an = rnd() * 6.28, l = 3 + rnd() * 9; ctx.strokeStyle = rnd() > .5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.18)"; ctx.lineWidth = .35; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + Math.cos(an) * l, y0 + Math.sin(an) * l); ctx.stroke(); }
    var gr = ctx.createRadialGradient(500, 640, 200, 500, 700, 1090); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,.28)"); ctx.fillStyle = gr; ctx.fillRect(0, 0, 1000, 1400); ctx.restore();
  }
  function halftone(c, ang, sp, fn, box) { var ca = Math.cos(ang), sa = Math.sin(ang), cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2, R = Math.hypot(box[2] - box[0], box[3] - box[1]) / 2;
    for (var v = -R; v < R; v += sp) for (var u = -R; u < R; u += sp) { var x = cx + u * ca - v * sa, y = cy + u * sa + v * ca; if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) continue; var k = fn(x, y); if (k <= .02) continue; c.beginPath(); c.arc(x, y, sp * .56 * Math.sqrt(Math.min(1, k)), 0, 6.283); c.fill(); } }
  function spaced(c, txt, x, y, tr, al) { var ch = Array.from(txt), w = ch.reduce(function (a, k) { return a + c.measureText(k).width + tr; }, 0) - tr, px = al == "center" ? x - w / 2 : al == "right" ? x - w : x; c.textAlign = "left"; ch.forEach(function (k) { c.fillText(k, px, y); px += c.measureText(k).width + tr; }); return w; }
  function handCircle(c, x, y, r, turns, w) { c.lineWidth = w; c.lineCap = "round"; c.beginPath(); var N = 90 * turns; for (var i = 0; i <= N; i++) { var t = i / N, a = -2.2 + t * turns * 6.283, rr = r * (1 + .07 * Math.sin(t * 9) + .05 * (vn(t * 6, 3) - .5) + t * .06), px = x + rr * Math.cos(a) * 1.08, py = y + rr * Math.sin(a) * .94; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
  function cap(t) { return String(t || "").split(" ").map(function (w) { return w.length == 1 || /^(DJ|B2B|MC)$/.test(w) ? w : w.charAt(0) + w.slice(1).toLowerCase(); }).join(" "); }
  function poly(c, pts) { c.beginPath(); pts.forEach(function (p, k) { k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); }
  /* relevo: cada linha é um minuto; a altura vem de fn(u,v) */
  function ridges(cx, cy, R, N, A, pk, fn) {
    var y0 = cy - R + 22, y1 = cy + R - 6, rowY = function (i) { return y0 + (y1 - y0) * i / (N - 1); };
    var line = function (i) { var y = rowY(i), hw = Math.sqrt(Math.max(0, R * R - (y - cy) * (y - cy))) - 3, t = i / (N - 1), e = energy(t, pk), pts = [];
      for (var x = cx - hw; x <= cx + hw; x += 1.5) { var dd = Math.pow(fn((x - cx) / (2 * R) + .5, (y - cy) / (2 * R) + .5), .85), fall = Math.pow(Math.max(0, 1 - Math.pow((x - cx) / hw, 2)), .35), beat = Math.pow(e, 3) * 5 * (vn(x * .17, i * 1.3) - .5) * dd; pts.push([x, y - (A * dd * (.38 + .95 * e) + beat) * fall]); }
      return pts; };
    return { line: line, rowY: rowY, y0: y0, y1: y1, N: N, pkI: Math.round(pk * (N - 1)),
      draw: function (c, lw) { c.lineJoin = "round"; c.lineCap = "round"; for (var i = 0; i < N; i++) { var pts = line(i), y = rowY(i); c.save(); c.globalCompositeOperation = "destination-out"; poly(c, pts); c.lineTo(pts[pts.length - 1][0], y + 3); c.lineTo(pts[0][0], y + 3); c.closePath(); c.fill(); c.restore(); if (i == this.pkI) continue; c.lineWidth = lw; poly(c, pts); c.stroke(); } } };
  }
  /* foto em ondas: cada linha vibra mais (e mais rápido) onde a foto é clara */
  function squig(cx, cy, R, N, pk, fn) {
    var y0 = cy - R + 6, y1 = cy + R - 6, gap = (y1 - y0) / (N - 1);
    var line = function (i) { var y = y0 + gap * i, hw = Math.sqrt(Math.max(0, R * R - (y - cy) * (y - cy))) - 2, e = energy(i / (N - 1), pk), pts = [], ph = i * 1.7;
      for (var x = cx - hw; x <= cx + hw; x += .7) { var b = fn((x - cx) / (2 * R) + .5, (y - cy) / (2 * R) + .5); ph += .18 + b * (1.05 + .5 * e); pts.push([x, y + Math.sin(ph) * gap * .5 * Math.min(1, b * 1.15)]); }
      return pts; };
    return { line: line, N: N, pkI: Math.round(pk * (N - 1)), draw: function (c, lw) { c.lineWidth = lw; c.lineJoin = "round"; for (var i = 0; i < N; i++) { if (i == this.pkI) continue; poly(c, line(i)); c.stroke(); } } };
  }
  function density(ruas) {
    var N = 420, A = document.createElement("canvas"); A.width = A.height = N; var a = A.getContext("2d"), k = N / 4900; a.fillStyle = "#000"; a.fillRect(0, 0, N, N); a.strokeStyle = "#fff"; a.lineCap = "round"; a.globalAlpha = .55;
    ruas.forEach(function (r) { a.lineWidth = [0, 1.2, 1.8, 2.6, 3.6, 1.4][r[0]]; a.beginPath(); var p = r[1]; for (var i = 0; i < p.length; i += 2) { var x = (p[i] + 2450) * k, y = (p[i + 1] + 2450) * k; i ? a.lineTo(x, y) : a.moveTo(x, y); } a.stroke(); });
    var B = document.createElement("canvas"); B.width = B.height = N; var b = B.getContext("2d"); b.filter = "blur(4px)"; b.drawImage(A, 0, 0); var d = b.getImageData(0, 0, N, N).data, mx = 1; for (var i = 0; i < d.length; i += 4) mx = Math.max(mx, d[i]);
    return function (u, v) { var x = Math.max(0, Math.min(N - 1, u * N | 0)), y = Math.max(0, Math.min(N - 1, v * N | 0)); return d[(y * N + x) * 4] / mx; };
  }
  function elevFn(E) { var G = E.g, m = Math.max(1, E.max); return function (u, v) { var x = Math.max(0, Math.min(G - 1, u * G | 0)), y = Math.max(0, Math.min(G - 1, v * G | 0)); return E.d[y * G + x] / m; }; }
  function photoFn(src) {
    var N = 300, c = document.createElement("canvas"); c.width = c.height = N; var x = c.getContext("2d"); x.drawImage(src, 0, 0, N, N); var d = x.getImageData(0, 0, N, N).data, L = new Float32Array(N * N), i;
    for (i = 0; i < N * N; i++) L[i] = (.3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2]) / 255;
    var B = document.createElement("canvas"); B.width = B.height = N; var bx = B.getContext("2d"); bx.filter = "blur(8px)"; bx.drawImage(c, 0, 0); var bd = bx.getImageData(0, 0, N, N).data;
    for (i = 0; i < N * N; i++) { var blr = (.3 * bd[i * 4] + .59 * bd[i * 4 + 1] + .11 * bd[i * 4 + 2]) / 255; L[i] = .55 * L[i] + 1.7 * (L[i] - blr) + .1; }
    var so = Array.from(L).sort(function (a, b) { return a - b; }), lo = so[(N * N * .03) | 0], hi = so[(N * N * .985) | 0];
    return function (u, v) { var X = Math.max(0, Math.min(N - 1, u * N | 0)), Y = Math.max(0, Math.min(N - 1, v * N | 0)); return Math.pow(Math.max(0, Math.min(1, (L[Y * N + X] - lo) / (hi - lo || 1))), 1.15); };
  }
  var FC = "\"Futura-CondensedExtraBold\", \"Futura\", \"Avenir Next Condensed\", sans-serif", FU = "Futura, \"Avenir Next\", sans-serif", TW = "\"American Typewriter\", Courier, serif", HD = "\"Bradley Hand\", \"Noteworthy\", cursive";
  var PALS = {
    madrugada: { nome: "Madrugada", paper: "#151413", stops: [[0, [255, 72, 160]], [.45, [255, 108, 47]], [1, [255, 214, 74]]] },
    mar: { nome: "Mar", paper: "#10161e", stops: [[0, [90, 190, 255]], [.5, [61, 255, 143]], [1, [236, 255, 128]]] },
    neon: { nome: "Neon", paper: "#0c0d0c", stops: [[0, [61, 255, 143]], [.6, [180, 255, 200]], [1, [246, 246, 236]]] },
    brasa: { nome: "Brasa", paper: "#170f0d", stops: [[0, [255, 59, 48]], [.5, [255, 140, 40]], [1, [255, 236, 190]]] }
  };
  /* D = { g: {city, ev, venue, dshort, n, me (assinatura), title, a, b, peak, bpm, agua}, fn, foto, max } */
  function render(cv, D, palK) {
    var ctx = cv.getContext("2d"), s = cv.width / 1000, P = PALS[palK] || PALS.madrugada, g = D.g, foto = !!D.foto, pk = D.pk;
    var cx = 500, cy = 538, R = 292, RG = foto ? squig(cx, cy, R, 118, pk, D.fn) : ridges(cx, cy, R, 86, 76, pk, D.fn);
    var grad = function (t) { return mix(P.stops, Math.min(1, Math.max(0, (t - .05) / .85))); }, chalk = [246, 242, 232];
    paper(ctx, s, P.paper);
    ctx.save(); ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.strokeStyle = "rgba(255,255,255,.07)"; ctx.lineWidth = 1.4; ctx.strokeRect(47, 47, 906, 1306); ctx.strokeStyle = "rgba(0,0,0,.55)"; ctx.strokeRect(49, 49, 906, 1306);
    var groove = function (k, dx, dy) { var r0 = R + 9 + k * 3.1; ctx.beginPath(); for (var i = 0; i <= 1440; i++) { var t = i / 1440, a = -Math.PI / 2 + t * 6.283, e = energy(t, pk), w = Math.pow(e, 2.2) * 3.4 * ((vn(t * 300 + k * .22, k * .09) - .5) * 2 + .35 * Math.sin(t * 2600 + k)), rr = r0 + w, x = cx + rr * Math.cos(a) + dx, y = cy + rr * Math.sin(a) + dy; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); };
    ctx.lineWidth = 1; ctx.strokeStyle = "rgba(255,255,255,.13)"; for (var k = 0; k < 9; k++) groove(k, -.6, -.6); ctx.strokeStyle = "rgba(0,0,0,.6)"; for (k = 0; k < 9; k++) groove(k, .6, .6); ctx.restore();
    var rad = function (th) { var t = ((th + Math.PI / 2) / 6.283 + 1) % 1; return R + 56 + 92 * energy(t, pk) * (.8 + .2 * hash(Math.floor(t * 160), 3)); };
    ink(ctx, s, [255, 255, 255], { dx: 2.4, dy: -1.6, rot: .15, sd: 17, den: .75, sp: .08, mode: "source-over", alpha: .8, grad: grad }, function (c) {
      halftone(c, .26, 5, function (x, y) { var dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy); if (d < R + 54) return 0; var Rr = rad(Math.atan2(dy, dx)) + (vn(x * .04, y * .04) - .5) * 10; if (d > Rr + 12) return 0; var u = (Math.min(d, Rr) - R - 54) / (Rr - R - 54), edge = d > Rr ? 1 - (d - Rr) / 12 : 1; return (.18 + .7 * Math.pow(Math.max(0, 1 - u), .9)) * edge * .85; }, [cx - 460, cy - 460, cx + 460, cy + 460]);
    });
    ink(ctx, s, [255, 255, 255], { sd: 13, den: .8, sp: .06, mode: "source-over", grad: grad }, function (c) {
      RG.draw(c, foto ? 1.05 : 1.45);
      for (var k = 0; k < 180; k++) { var a = k / 180 * 6.283, big = k % 15 == 0, r1 = R + 40, r2 = R + (big ? 54 : 47); c.lineWidth = big ? 2 : 1; c.beginPath(); c.moveTo(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)); c.lineTo(cx + r2 * Math.cos(a), cy + r2 * Math.sin(a)); c.stroke(); }
      c.font = "22px " + FC; spaced(c, ("Nº " + g.n + " · " + g.ev).toUpperCase().slice(0, 46), 76, 92, 2.4); spaced(c, g.dshort, 924, 92, 2.4, "right");
      c.font = "19px " + FC; spaced(c, g.a, 88, cy + 6, 2); spaced(c, g.b, 912, cy + 6, 2, "right");
      var T = (g.title || g.city).toUpperCase(); c.font = "800 72px " + FU; var tw = Array.from(T).reduce(function (a, ch) { return a + c.measureText(ch).width + 16; }, 0), fs = Math.min(72, 72 * 840 / tw); c.font = "800 " + fs + "px " + FU; spaced(c, T, 500, 1078, 16 * fs / 72, "center");
      var sub = (g.title && g.title.toUpperCase() != g.city.toUpperCase() ? g.city + " · " : "") + g.ev + " · " + g.a + " → " + g.b + (g.bpm ? " · " + g.bpm : "");
      c.font = "600 15px " + FU; var subU = sub.toUpperCase(); while (c.measureText(subU).width + subU.length * 3 > 860 && subU.length > 20) subU = subU.slice(0, -2); spaced(c, subU, 500, 1116, 3, "center");
      c.font = "15px " + TW; c.textAlign = "center";
      c.fillText(foto ? "a foto desenhada com ondas · cada linha é um trecho do set · a linha branca é o pico" : "cada linha é um minuto do set · a altura é o chão de verdade" + (D.max ? ", até " + Math.round(D.max) + " m" : "") + " · o liso é " + (g.agua || "a água"), 500, 1150); c.textAlign = "left";
    });
    ink(ctx, s, chalk, { sd: 41, den: .7, sp: .12, mode: "source-over" }, function (c) {
      c.lineWidth = foto ? 1.8 : 2.4; c.lineJoin = "round"; var pts = RG.line(RG.pkI); poly(c, pts); c.stroke(); var ex = pts[pts.length - 1];
      var lx = 806, ly = Math.min(ex[1] + 120, 940); c.lineWidth = 1.4; c.beginPath(); c.moveTo(ex[0] + 6, ex[1] + 2); c.bezierCurveTo(ex[0] + 60, ex[1] + 20, lx - 30, ly - 60, lx - 6, ly - 12); c.stroke();
      c.font = "28px " + HD; c.fillText("o pico", lx, ly); c.fillText(g.peak, lx, ly + 28);
      if (!foto) { var mi = Math.round((cy - RG.y0) / (RG.y1 - RG.y0) * (RG.N - 1)), q = RG.line(mi).reduce(function (b, p) { return Math.abs(p[0] - cx) < Math.abs(b[0] - cx) ? p : b; });
        handCircle(c, q[0], q[1] - 3, 12, 1.15, 1.9); c.lineWidth = 1.4; c.beginPath(); c.moveTo(q[0] - 14, q[1] - 12); c.quadraticCurveTo(q[0] - 60, q[1] - 70, q[0] - 118, q[1] - 82); c.stroke();
        var vt = cap(g.venue) + " · " + g.a.slice(0, 2) + "h", vf = 30; c.font = vf + "px " + HD; var room = q[0] - 124 - 70; while (c.measureText(vt).width > room && vf > 19) { vf--; c.font = vf + "px " + HD; } if (c.measureText(vt).width > room) vt = cap(g.venue).split(" ").slice(0, 2).join(" ") + " · " + g.a.slice(0, 2) + "h"; c.textAlign = "right"; c.fillText(vt, q[0] - 124, q[1] - 76); c.textAlign = "left"; }
      c.globalAlpha = .72; c.font = "24px " + HD; c.fillText("nº " + g.n, 76, 1300);
      c.textAlign = "center"; c.font = "22px " + HD; c.fillText("“" + cap(g.venue).slice(0, 28) + ", " + g.dshort.replace(/ · /g, ".") + "”", 500, 1300);
      c.textAlign = "right"; c.font = "40px " + HD; c.save(); c.translate(924, 1304); c.rotate(-.05); c.fillText(cap(g.me), 0, 0); c.restore(); c.textAlign = "left";
    });
  }
  return { render: render, density: density, elevFn: elevFn, photoFn: photoFn, PALS: PALS, energy: energy };
})();

/* ---------- dados da gig ---------- */
function v12gigs() { return S.gigs.filter(function (g) { return g.at; }).slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; }); }
function v12pick() { var now = lt(new Date()).slice(0, 16), ls = v12gigs(), past = ls.filter(function (g) { return g.at <= now; }); return past[0] || ls[ls.length - 1] || null; }
function v12hm(m) { m = ((m % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ":" + pad(m % 60); }
function v12min(s) { var p = String(s).split(":"); var h = +p[0]; return (h < 12 ? h + 24 : h) * 60 + (+p[1] || 0); }
function v12info(g) {
  var me = null, lu = [];
  try { lu = g.lu ? v11luParse(g.lu, g, S.cfg.name) : []; } catch (e) { lu = []; }
  lu.forEach(function (q) { if (q.me) me = q; });
  var a = me ? me.a : g.at.slice(11, 16), b = me ? me.b : (g.end || v12hm(v12min(a) + 90));
  var dur = Math.max(30, v12min(b) - v12min(a));
  /* BPM: leituras do Ouvido de BPM feitas durante o set */
  var t0 = new Date(g.at).getTime(), rd = (S.cfg.bpmH || []).filter(function (r) { return r && r[0] >= t0 - 36e5 && r[0] <= t0 + (dur + 120) * 6e4; }).map(function (r) { return Math.round(r[1]); });
  var bpm = rd.length ? (Math.min.apply(null, rd) == Math.max.apply(null, rd) ? rd[0] + " BPM" : Math.min.apply(null, rd) + " → " + Math.max.apply(null, rd) + " BPM") : "";
  var c = look(nz(g.loc || "")) || look(nz(g.title || "")), city = c ? c.n : (String(g.loc || "").split(",").pop().trim() || "Minha cidade");
  var n = S.gigs.filter(function (x) { return x.at && x.at <= g.at; }).length || 1;
  var d = g.at.slice(0, 10).split("-"), venue = String(g.title || "Gig").split(/\s[-–·|]\s/)[0];
  var pk = V12.pk != null ? V12.pk : .8, pm = v12min(a) + Math.round(dur * pk);
  return { city: city.toUpperCase(), ev: (g.title || "Gig"), venue: venue, dshort: d[2] + " · " + d[1] + " · " + d[0].slice(2), n: n, me: V12.sign || S.cfg.name || "Nickolas", title: V12.mode == "foto" ? (V12.title || S.cfg.name || "") : "", a: a, b: b, peak: v12hm(pm), bpm: bpm, agua: V12.agua || "", dur: dur, cityObj: c };
}

/* ---------- mapa e altitude (baixados uma vez por lugar e guardados no aparelho) ---------- */
async function v12cacheGet(k) { try { var c = await caches.open("vp-poster"), r = await c.match("/poster/" + k); return r ? await r.json() : null; } catch (e) { return null; } }
async function v12cachePut(k, v) { try { var c = await caches.open("vp-poster"); await c.put("/poster/" + k, new Response(JSON.stringify(v))); } catch (e) { } }
async function v12streets(la, lo) {
  var key = "r" + la.toFixed(3) + "," + lo.toFixed(3), hit = V12.cache[key] || await v12cacheGet(key); if (hit) return V12.cache[key] = hit;
  var q = '[out:json][timeout:60];way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|living_street|pedestrian|motorway_link|trunk_link|primary_link|secondary_link)$"](around:2500,' + la + "," + lo + ");out geom;";
  var SV = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"], js = null;
  for (var i = 0; i < SV.length && !js; i++) { try { var r = await fetch(SV[i % SV.length] + "?data=" + encodeURIComponent(q)); if (r.ok) js = await r.json(); } catch (e) { } if (!js) await new Promise(function (r) { setTimeout(r, 1500); }); }
  if (!js) throw new Error("mapa");
  var W = { motorway: 4, trunk: 4, primary: 3, secondary: 3, tertiary: 2, motorway_link: 2, trunk_link: 2, primary_link: 2, secondary_link: 2 }, k = Math.cos(la * Math.PI / 180), out = [];
  js.elements.forEach(function (e) { if (!e.geometry) return; var p = []; e.geometry.forEach(function (g) { p.push(Math.round((g.lon - lo) * 111320 * k), Math.round(-(g.lat - la) * 110540)); }); out.push([W[e.tags.highway] || 1, p]); });
  V12.cache[key] = out; v12cachePut(key, out); return out;
}
async function v12elev(la, lo) {
  var key = "e" + la.toFixed(3) + "," + lo.toFixed(3), hit = V12.cache[key] || await v12cacheGet(key); if (hit) return V12.cache[key] = hit;
  var z = 13, N = Math.pow(2, z), T = function (la, lo) { return [(lo + 180) / 360 * N * 256, (1 - Math.log(Math.tan(la * Math.PI / 180) + 1 / Math.cos(la * Math.PI / 180)) / Math.PI) / 2 * N * 256]; };
  var k = Math.cos(la * Math.PI / 180), G = 160, tiles = {}, need = {};
  var pt = function (i, j) { var mx = -2450 + 4900 * (i + .5) / G, my = -2450 + 4900 * (j + .5) / G; return T(la - my / 110540, lo + mx / (111320 * k)); };
  for (var j = 0; j < G; j += 8) for (var i = 0; i < G; i += 8) { var p = pt(i, j); need[(p[0] / 256 | 0) + "_" + (p[1] / 256 | 0)] = 1; }
  [[0, 0], [G - 1, 0], [0, G - 1], [G - 1, G - 1]].forEach(function (c) { var p = pt(c[0], c[1]); need[(p[0] / 256 | 0) + "_" + (p[1] / 256 | 0)] = 1; });
  await Promise.all(Object.keys(need).map(async function (t) { var xy = t.split("_"), r = await fetch("https://s3.amazonaws.com/elevation-tiles-prod/terrarium/" + z + "/" + xy[0] + "/" + xy[1] + ".png"); if (!r.ok) throw new Error("altitude");
    var bm = await createImageBitmap(await r.blob()), c = document.createElement("canvas"); c.width = c.height = 256; var x = c.getContext("2d"); x.drawImage(bm, 0, 0); tiles[t] = x.getImageData(0, 0, 256, 256).data; }));
  var d = [], mx = 0;
  for (j = 0; j < G; j++) for (i = 0; i < G; i++) { var p2 = pt(i, j), t = (p2[0] / 256 | 0) + "_" + (p2[1] / 256 | 0), px = tiles[t], ix = ((p2[1] % 256 | 0) * 256 + (p2[0] % 256 | 0)) * 4, e = px ? Math.max(0, px[ix] * 256 + px[ix + 1] + px[ix + 2] / 256 - 32768) : 0; d.push(Math.round(e * 10) / 10); if (e > mx) mx = e; }
  var out = { g: G, max: Math.round(mx), d: d }; V12.cache[key] = out; v12cachePut(key, out); return out;
}
async function v12where(g, inf) {
  if (g.la != null && g.lo != null) return [g.la, g.lo];
  var r = null; try { r = await v7geo(g.loc || g.title, inf.cityObj ? { la: inf.cityObj.la, lo: inf.cityObj.lo } : null); } catch (e) { }
  if (!r && inf.cityObj) r = [inf.cityObj.la, inf.cityObj.lo];
  if (!r) { try { r = await v7geo(inf.city); } catch (e) { } }
  return r;
}

/* ---------- foto: enquadramento automático e ajuste com o dedo ---------- */
function v12autoFrame(img) {
  var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, N = 160, sc = N / Math.max(w, h), cw = Math.round(w * sc), ch = Math.round(h * sc), c = document.createElement("canvas"); c.width = cw; c.height = ch;
  var x = c.getContext("2d"); x.drawImage(img, 0, 0, cw, ch); var d = x.getImageData(0, 0, cw, ch).data, sx = 0, sy = 0, sw = 0;
  for (var y = 1; y < ch - 1; y++) for (var X = 1; X < cw - 1; X++) { var i = (y * cw + X) * 4, r = d[i], g = d[i + 1], b = d[i + 2], l = .3 * r + .59 * g + .11 * b, lr = .3 * d[i + 4] + .59 * d[i + 5] + .11 * d[i + 6], ld = .3 * d[i + cw * 4] + .59 * d[i + cw * 4 + 1] + .11 * d[i + cw * 4 + 2];
    var edge = Math.abs(l - lr) + Math.abs(l - ld), skin = r > 95 && g > 40 && b > 20 && r > g && r > b && r - g > 15 && Math.max(r, g, b) - Math.min(r, g, b) > 15 ? 60 : 0;
    var wgt = (edge + skin) * (1.25 - Math.abs(X / cw - .5)) * (1.2 - .5 * y / ch); sx += X * wgt; sy += y * wgt; sw += wgt; }
  var fx = sw ? sx / sw / cw : .5, fy = sw ? sy / sw / ch : .45, side = Math.min(w, h) * .86;
  return { cx: fx * w, cy: Math.max(side / 2, fy * h - side * .06), side: side };
}
function v12clampFr() { var f = V12.fr, im = V12.foto; if (!f || !im) return; var w = im.naturalWidth, h = im.naturalHeight; f.side = Math.max(Math.min(w, h) * .2, Math.min(f.side, Math.min(w, h))); f.cx = Math.max(f.side / 2, Math.min(w - f.side / 2, f.cx)); f.cy = Math.max(f.side / 2, Math.min(h - f.side / 2, f.cy)); }
function v12crop(size) { var f = V12.fr, c = document.createElement("canvas"); c.width = c.height = size; c.getContext("2d").drawImage(V12.foto, f.cx - f.side / 2, f.cy - f.side / 2, f.side, f.side, 0, 0, size, size); return c; }
function v12frDraw() {
  var cv = $("v12fr"); if (!cv || !V12.foto) return; var c = cv.getContext("2d"), S2 = cv.width; c.clearRect(0, 0, S2, S2); c.drawImage(v12crop(S2), 0, 0);
  c.fillStyle = "rgba(0,0,0,.55)"; c.beginPath(); c.rect(0, 0, S2, S2); c.arc(S2 / 2, S2 / 2, S2 * .47, 0, 6.283, true); c.fill("evenodd");
  c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 2; c.beginPath(); c.arc(S2 / 2, S2 / 2, S2 * .47, 0, 6.283); c.stroke();
}
function v12frBind() {
  var cv = $("v12fr"); if (!cv) return; var pts = {}, last = null;
  var st = function () { var k = Object.keys(pts); if (k.length == 1) return { x: pts[k[0]].x, y: pts[k[0]].y, d: 0 }; var a = pts[k[0]], b = pts[k[1]]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
  cv.onpointerdown = function (e) { cv.setPointerCapture(e.pointerId); pts[e.pointerId] = { x: e.clientX, y: e.clientY }; last = st(); };
  cv.onpointermove = function (e) { if (!pts[e.pointerId] || !V12.fr) return; pts[e.pointerId] = { x: e.clientX, y: e.clientY }; var n = st(), k = V12.fr.side / cv.getBoundingClientRect().width;
    V12.fr.cx -= (n.x - last.x) * k; V12.fr.cy -= (n.y - last.y) * k; if (n.d && last.d) V12.fr.side *= last.d / n.d; last = n; v12clampFr(); v12frDraw(); v12soon(); };
  cv.onpointerup = cv.onpointercancel = function (e) { delete pts[e.pointerId]; last = Object.keys(pts).length ? st() : null; };
  cv.onwheel = function (e) { e.preventDefault(); if (!V12.fr) return; V12.fr.side *= e.deltaY > 0 ? 1.06 : .94; v12clampFr(); v12frDraw(); v12soon(); };
}
function v12photo(inp) {
  var f = inp.files && inp.files[0]; if (!f) return; var url = URL.createObjectURL(f), im = new Image();
  im.onload = function () { V12.foto = im; V12.fr = v12autoFrame(im); v12clampFr(); V12.mode = "foto"; v12ui(); v12soon(1); };
  im.onerror = function () { toast("Não consegui abrir essa foto", "err"); }; im.src = url;
}
function v12auto() { if (!V12.foto) return; V12.fr = v12autoFrame(V12.foto); v12clampFr(); v12frDraw(); v12soon(1); }
function v12zoom(v) { if (!V12.fr || !V12.foto) return; var m = Math.min(V12.foto.naturalWidth, V12.foto.naturalHeight); V12.fr.side = m / v; v12clampFr(); v12frDraw(); v12soon(); }

/* ---------- montar e desenhar ---------- */
async function v12data(g) {
  var inf = v12info(g), D = { g: inf, pk: V12.pk != null ? V12.pk : .8 };
  if (V12.mode == "foto" && V12.foto) { D.foto = 1; D.fn = V12A.photoFn(v12crop(300)); return D; }
  var w = await v12where(g, inf); if (!w) throw new Error("lugar");
  var el = await v12elev(w[0], w[1]), ef = V12A.elevFn(el), ru = null; try { ru = await v12streets(w[0], w[1]); } catch (e) { ru = null; }
  D.max = el.max;
  if (ru && ru.length) { var de = V12A.density(ru); D.fn = function (u, v) { return Math.min(1, .78 * Math.pow(ef(u, v), .7) + .3 * de(u, v)); }; }
  else { D.noRuas = 1; D.fn = function (u, v) { return Math.min(1, Math.pow(ef(u, v), .65)); }; }
  return D;
}
function v12st(t) { var e = $("v12st"); if (e) e.textContent = t || ""; }
var V12T = null;
function v12soon(now) { clearTimeout(V12T); V12T = setTimeout(v12draw, now ? 30 : 450); }
async function v12draw() {
  var g = S.gigs.find(function (x) { return x.id == V12.gid; }), cv = $("v12cv"); if (!g || !cv) return; var my = ++V12.busy;
  v12st(V12.mode == "foto" ? "desenhando a foto com ondas…" : "baixando o mapa e a altitude de verdade…");
  try { var D = await v12data(g); if (my != V12.busy) return; v12st("imprimindo a tinta…"); await new Promise(function (r) { setTimeout(r, 30); });
    var t = document.createElement("canvas"); t.width = 700; t.height = 980; V12A.render(t, D, V12.pal); if (my != V12.busy) return;
    cv.getContext("2d").drawImage(t, 0, 0, cv.width, cv.height); V12.last = D; v12st(D.noRuas ? "saiu só o relevo (o mapa das ruas está ocupado) · toque em Cidade de novo depois" : ""); var b = $("v12dl"); if (b) b.disabled = false;
  } catch (e) { if (my == V12.busy) v12st(e.message == "lugar" ? "Não achei o lugar dessa gig. Confere o local no cadastro." : e.message == "mapa" ? "O servidor do mapa está ocupado. Tenta de novo em 1 minuto." : "Sem internet pra baixar o mapa agora."); }
}
async function v12save() {
  if (!V12.last) return; var b = $("v12dl"); b.disabled = true; v12st("preparando em alta resolução… pode levar uns 20 segundos");
  await new Promise(function (r) { setTimeout(r, 60); });
  try { var D = V12.last; if (D.foto) D.fn = V12A.photoFn(v12crop(600)); var c = document.createElement("canvas"); c.width = 2480; c.height = 3472; V12A.render(c, D, V12.pal);
    var blob = await new Promise(function (r) { c.toBlob(r, "image/jpeg", .93); }); c.width = c.height = 1;
    var name = "poster-" + D.g.city.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + D.g.dshort.replace(/ · /g, "") + ".jpg", file = new File([blob], name, { type: "image/jpeg" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: "Pôster do set" }); } catch (e) { } }
    else { var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
    v12st("pronto · arquivo em alta pra imprimir até 50×70");
  } catch (e) { v12st("Não deu pra gerar em alta neste aparelho. Tenta fechar outros apps."); }
  b.disabled = false;
}

/* ---------- tela ---------- */
function v12ui() {
  var ls = v12gigs(), g = S.gigs.find(function (x) { return x.id == V12.gid; }) || {}, inf = g.at ? v12info(g) : null, foto = V12.mode == "foto";
  var opt = ls.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id == V12.gid ? " selected" : "") + ">" + esc(x.at.slice(8, 10) + "/" + x.at.slice(5, 7) + "/" + x.at.slice(2, 4) + " · " + (x.title || "Gig")) + "</option>"; }).join("");
  var pals = Object.keys(V12A.PALS).map(function (k) { var P = V12A.PALS[k], gr = "linear-gradient(135deg," + P.stops.map(function (s) { return "rgb(" + s[1].join(",") + ") " + Math.round(s[0] * 100) + "%"; }).join(",") + ")"; return '<button type="button" class="v12pal' + (V12.pal == k ? " on" : "") + '" onclick="V12.pal=\'' + k + '\';v12ui();v12soon(1)"><i style="background:' + gr + '"></i>' + P.nome + "</button>"; }).join("");
  var zoomV = V12.fr && V12.foto ? (Math.min(V12.foto.naturalWidth, V12.foto.naturalHeight) / V12.fr.side).toFixed(2) : 1;
  var h = '<div class="v12">' +
    '<div class="v11top"><span>◉ Pôster do set</span></div>' +
    '<select class="v12sel" onchange="V12.gid=this.value;V12.pk=null;v12ui();v12soon(1)">' + opt + "</select>" +
    '<div class="v12prev"><canvas id="v12cv" width="700" height="980"></canvas><div class="v12st mono" id="v12st"></div></div>' +
    '<div class="v12seg"><button type="button" class="' + (!foto ? "on" : "") + '" onclick="V12.mode=\'cidade\';v12ui();v12soon(1)">Cidade</button><button type="button" class="' + (foto ? "on" : "") + '" onclick="' + (V12.foto ? "V12.mode=\'foto\';v12ui();v12soon(1)" : "$(\'v12in\').click()") + '">Foto</button></div>' +
    '<input type="file" id="v12in" accept="image/*" hidden onchange="v12photo(this)">' +
    (foto && V12.foto ? '<div class="v12frw"><canvas id="v12fr" width="560" height="560"></canvas><div class="s">Arraste pra mover. Pinça ou a barra pra aproximar.</div>' +
      '<input type="range" min="1" max="4" step="0.01" value="' + zoomV + '" oninput="v12zoom(+this.value)" class="v12rg">' +
      '<div class="v12row"><button type="button" class="btn" onclick="v12auto()">Enquadrar sozinho</button><button type="button" class="btn" onclick="$(\'v12in\').click()">Trocar foto</button></div></div>' : "") +
    (!foto ? '<div class="s v12hint">A altura de cada linha vem do chão de verdade da cidade da gig. Precisa de internet só na primeira vez.</div>' : "") +
    '<div class="v11cap">Cores</div><div class="v12pals">' + pals + "</div>" +
    (inf ? '<div class="v11cap">O pico do set · ' + inf.peak + '</div><input type="range" min="0.05" max="0.97" step="0.01" value="' + (V12.pk != null ? V12.pk : .8) + '" class="v12rg" oninput="V12.pk=+this.value;v12soon()">' : "") +
    '<div class="v12two">' + (foto ? '<label class="v11n"><span class="s">Nome grande</span><input id="v12tt" value="' + esc(V12.title || S.cfg.name || "") + '" oninput="V12.title=this.value;v12soon()"></label>' : '<label class="v11n"><span class="s">A água se chama</span><input id="v12ag" placeholder="o Guaíba, a baía…" value="' + esc(V12.agua || "") + '" oninput="V12.agua=this.value;v12soon()"></label>') +
    '<label class="v11n"><span class="s">Assinatura</span><input id="v12sg" value="' + esc(V12.sign || S.cfg.name || "") + '" oninput="V12.sign=this.value;v12soon()"></label></div>' +
    '<button type="button" class="btn pri v12go" id="v12dl" disabled onclick="v12save()">Salvar em alta pra imprimir</button>' +
    '<div class="s v12foot">Sai em 2480×3472, bom pra A3 e 50×70. A sua foto fica só no aparelho.</div></div>';
  var keep = $("v12cv") && SK == "v11" ? $("v12cv") : null, snapImg = null; if (keep) { snapImg = document.createElement("canvas"); snapImg.width = keep.width; snapImg.height = keep.height; snapImg.getContext("2d").drawImage(keep, 0, 0); }
  if (SK == "v11" && $("shc") && $("shc").querySelector(".v12")) { $("shc").querySelector(".v12").outerHTML = h; } else v11sheet(h);
  if (snapImg) $("v12cv").getContext("2d").drawImage(snapImg, 0, 0); if (V12.last) $("v12dl").disabled = false;
  if (foto && V12.foto) { v12frDraw(); v12frBind(); }
}
function v12open(gid) { var p = gid ? S.gigs.find(function (x) { return x.id == gid; }) : v12pick(); if (!p) { toast("Cadastre uma gig primeiro", "err"); return; } V12.gid = p.id; V12.last = null; v12ui(); v12soon(1); }
function v12card() { return '<button class="grp hud v11card v12card" onclick="v12open()">' + crn() + '<span class="mono">◉ Pôster do set</span><b>Cada gig vira quadro</b><span class="s">o chão da cidade ou a sua foto, pra imprimir</span></button>'; }
var v12_pg = pGigs; pGigs = function () { var h = v12_pg.apply(this, arguments); return h.replace('<div class="v11cards">', '<div class="v11cards">' + v12card()); };
function v12hash() { if (location.hash == "#poster") { history.replaceState(null, "", "#gigs"); if (tab != "gigs") swapTab("gigs"); setTimeout(function () { v12open(); }, 400); } }
window.addEventListener("hashchange", v12hash); setTimeout(v12hash, 700);
setTimeout(function () { try { if (tab == "gigs" && !document.querySelector(".v12card")) render(); } catch (e) { } }, 80);
