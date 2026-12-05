/* V13 · PÔSTER DO SET · 3 estilos novos com o mapa inteiro da cidade da gig
   Carta (gravura antiga), Luz (longa exposição) e Maquete (a cidade em pé, iluminada pelo seu set).
   Dados abertos do OpenStreetMap (prédios, ruas com nome, bairros, árvores, água, postes, pontos de ônibus)
   + altitude da AWS. Baixa uma vez por lugar e guarda no aparelho. Tudo desenhado aqui, sem servidor. */
var V13 = { st: null, mem: {} };
var V13ST = { relevo: "Relevo", carta: "Carta", luz: "Luz", maquete: "Maquete" };

/* ================= dados ================= */
async function v13ovp(q) {
  var M0 = "https://overpass-api.de/api/interpreter", SV = [M0, "https://overpass.private.coffee/api/interpreter", M0, "https://overpass.kumi.systems/api/interpreter", M0, "https://maps.mail.ru/osm/tools/overpass/api/interpreter", M0, M0];
  for (var t = 0; t < SV.length; t++) {
    try { var r = await fetch(SV[t], { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "Content-Type": "application/x-www-form-urlencoded" } }); if (r.ok) { var j = await r.json(); if (j && j.elements && j.elements.length) return j; } } catch (e) { }
    await new Promise(function (r) { setTimeout(r, 2000 + t * 2500); });
  }
  throw new Error("mapa");
}
function v13stitch(segs) {
  segs = segs.filter(function (s) { return s.length > 1; }).map(function (s) { return s.slice(); }); var rings = [], eq = function (a, b) { return a[0] == b[0] && a[1] == b[1]; };
  while (segs.length) { var r = segs.shift(), ch = true;
    while (ch && !eq(r[0], r[r.length - 1])) { ch = false;
      for (var i = 0; i < segs.length; i++) { var s = segs[i];
        if (eq(s[0], r[r.length - 1])) r = r.concat(s.slice(1)); else if (eq(s[s.length - 1], r[r.length - 1])) r = r.concat(s.slice().reverse().slice(1)); else if (eq(s[s.length - 1], r[0])) r = s.slice(0, -1).concat(r); else if (eq(s[0], r[0])) r = s.slice().reverse().slice(0, -1).concat(r); else continue;
        segs.splice(i, 1); ch = true; break; } }
    rings.push(r); }
  return rings;
}
function v13conv(B, E, la, lo) {
  var k = Math.cos(la * Math.PI / 180), P = function (g) { return [Math.round((g.lon - lo) * 111320 * k * 10) / 10, Math.round(-(g.lat - la) * 110540 * 10) / 10]; };
  var flat = function (pp) { var o = []; pp.forEach(function (p) { o.push(p[0], p[1]); }); return o; }, geo = function (gs) { return gs.filter(Boolean).map(P); };
  var D = { b: [], r: [], rl: [], w: [], c: [], p: [], lu: [], pi: [], tr: [], pl: [], at: [], lm: [], bs: [], cx: [] }, seen = {};
  var RC = { motorway: 4, trunk: 4, primary: 3, secondary: 3, tertiary: 2, motorway_link: 2, trunk_link: 2, primary_link: 2, secondary_link: 2, tertiary_link: 2, residential: 1, unclassified: 1, living_street: 1, road: 1, service: 0, track: 0, pedestrian: -1, footway: -1, path: -1, cycleway: -1, steps: -1, bridleway: -1 };
  (B.elements || []).forEach(function (e) { if (e.type != "way" || !e.geometry || e.geometry.length < 3) return; var t = e.tags || {}, h = parseFloat(t.height), lv = parseFloat(t["building:levels"]), hh = h > 0 && h < 400 ? h : lv > 0 && lv < 120 ? lv * 3.1 + 1 : -1; D.b.push([Math.round(hh * 10) / 10, flat(geo(e.geometry))]); });
  var rings = function (e) { if (e.type == "way") return e.geometry ? [geo(e.geometry)] : []; return v13stitch((e.members || []).filter(function (m) { return m.geometry && (m.role == "outer" || m.role == "inner" || m.role == ""); }).map(function (m) { return geo(m.geometry); })); };
  var outer = function (e) { if (e.type == "way") return e.geometry ? [geo(e.geometry)] : []; return v13stitch((e.members || []).filter(function (m) { return m.geometry && m.role != "inner"; }).map(function (m) { return geo(m.geometry); })); };
  (E.elements || []).forEach(function (e) {
    var id = e.type + e.id; if (seen[id]) return; seen[id] = 1; var t = e.tags || {};
    var c = e.lat != null ? P(e) : e.bounds ? P({ lat: (e.bounds.minlat + e.bounds.maxlat) / 2, lon: (e.bounds.minlon + e.bounds.maxlon) / 2 }) : null;
    if (t.name && c && (/^(museum|attraction|gallery)$/.test(t.tourism) || t.historic == "monument" || /^(theatre|arts_centre)$/.test(t.amenity) || t.leisure == "stadium")) D.at.push([t.name, c[0], c[1], t.leisure == "stadium" ? 3 : /^(museum|attraction)$/.test(t.tourism) ? 2 : t.historic == "monument" || t.amenity == "theatre" ? 1 : 0]);
    if (e.type == "node") {
      if (t.natural == "tree") D.tr.push(c); else if (/^(suburb|neighbourhood|quarter)$/.test(t.place) && t.name) D.pl.push([t.name, c[0], c[1], t.place == "suburb" ? 2 : 1]);
      else if (t.highway == "street_lamp") D.lm.push(c); else if (t.highway == "bus_stop") D.bs.push(c); else if (t.highway == "crossing") D.cx.push(c);
      return;
    }
    if (e.type == "way" && t.highway && RC[t.highway] != null && e.geometry) { D.r.push([RC[t.highway], t.name || "", t.bridge && t.bridge != "no" ? 1 : 0, flat(geo(e.geometry))]); return; }
    if (e.type == "way" && t.railway && e.geometry) { D.rl.push(flat(geo(e.geometry))); return; }
    if (t.natural == "coastline" && e.geometry) { D.c.push(flat(geo(e.geometry))); return; }
    if (t.natural == "water" || t.waterway == "riverbank" || t.landuse == "reservoir" || t.landuse == "basin") { var rr = rings(e).filter(function (r) { return r.length > 3; }).map(flat); if (rr.length) D.w.push(rr); return; }
    if (t.man_made == "pier") { (e.type == "way" ? [geo(e.geometry || [])] : outer(e)).forEach(function (r) { if (r.length > 1) D.pi.push(flat(r)); }); return; }
    if (/^(park|garden|playground)$/.test(t.leisure)) { outer(e).forEach(function (r) { if (r.length > 3) D.p.push(flat(r)); }); return; }
    var kd = t.landuse == "cemetery" || t.amenity == "grave_yard" ? "cemetery" : /^(forest)$/.test(t.landuse) || /^(wood|scrub)$/.test(t.natural) ? "wood" : /^(grass|meadow|recreation_ground|village_green)$/.test(t.landuse) || /^(grassland|heath)$/.test(t.natural) || t.leisure == "pitch" ? "grass" : /^(beach|sand)$/.test(t.natural) ? "sand" : null;
    if (kd) outer(e).forEach(function (r) { if (r.length > 3) D.lu.push([kd, flat(r)]); });
  });
  D.pl = D.pl.filter(function (q) { return Math.abs(q[1]) < 2600 && Math.abs(q[2]) < 2600; });
  return D;
}
async function v13osm(la, lo, say) {
  var key = "o3" + la.toFixed(3) + "," + lo.toFixed(3), hit = await v12cacheGet(key); if (hit) return hit;
  var R = 2500, A = "(around:" + R + "," + la + "," + lo + ")";
  say && say("baixando os prédios da cidade · só na primeira vez, pode levar 1 minuto…");
  var B = await v13ovp("[out:json][timeout:170];way[\"building\"]" + A + ";out geom qt;");
  say && say("baixando ruas, água, árvores e bairros…");
  var E = await v13ovp("[out:json][timeout:170];(way[\"highway\"]" + A + ";way[\"railway\"~\"^(rail|subway|light_rail|tram)$\"]" + A + ";nwr[\"natural\"=\"water\"]" + A + ";nwr[\"waterway\"=\"riverbank\"]" + A + ";way[\"landuse\"~\"^(reservoir|basin)$\"]" + A +
    ";way[\"natural\"=\"coastline\"](around:4000," + la + "," + lo + ");nwr[\"leisure\"~\"^(park|garden|playground|pitch)$\"]" + A + ";nwr[\"landuse\"~\"^(cemetery|grass|forest|meadow|recreation_ground|village_green)$\"]" + A + ";nwr[\"natural\"~\"^(wood|scrub|grassland|heath|beach|sand)$\"]" + A +
    ";nwr[\"man_made\"=\"pier\"]" + A + ";node[\"natural\"=\"tree\"]" + A + ";node[\"place\"~\"^(suburb|neighbourhood|quarter)$\"](around:3200," + la + "," + lo + ");nwr[\"name\"][\"tourism\"~\"^(museum|attraction|gallery)$\"]" + A +
    ";nwr[\"name\"][\"historic\"=\"monument\"]" + A + ";nwr[\"name\"][\"amenity\"~\"^(theatre|arts_centre)$\"]" + A + ";nwr[\"name\"][\"leisure\"=\"stadium\"]" + A + ";node[\"highway\"~\"^(street_lamp|bus_stop|crossing)$\"]" + A + ";);out geom qt;");
  say && say("montando o mapa…"); await new Promise(function (r) { setTimeout(r, 20); });
  var D = v13conv(B, E, la, lo); B = E = null; v12cachePut(key, D); return D;
}

/* ================= preparo (uma vez por lugar, fica na memória) ================= */
function v13prep(D, EL) {
  var g = EL.g, f = 4900 / g, d = EL.d;
  var elev = function (x, y) { var gx = (x + 2450) / f - .5, gy = (y + 2450) / f - .5; if (gx < 0) gx = 0; if (gy < 0) gy = 0; if (gx > g - 1.001) gx = g - 1.001; if (gy > g - 1.001) gy = g - 1.001; var i = gx | 0, j = gy | 0, u = gx - i, v = gy - j;
    return d[j * g + i] * (1 - u) * (1 - v) + d[j * g + i + 1] * u * (1 - v) + d[(j + 1) * g + i] * (1 - u) * v + d[(j + 1) * g + i + 1] * u * v; };
  /* água: máscara 1000 × 1000 (4,9 m por ponto) */
  var MG = 1000, mk = MG / 4900, wc = document.createElement("canvas"); wc.width = wc.height = MG; var w2 = wc.getContext("2d"); w2.fillStyle = "#fff";
  D.w.forEach(function (grp) { w2.beginPath(); grp.forEach(function (p) { for (var i = 0; i < p.length; i += 2) { var X = (p[i] + 2450) * mk, Y = (p[i + 1] + 2450) * mk; i ? w2.lineTo(X, Y) : w2.moveTo(X, Y); } w2.closePath(); }); w2.fill("evenodd"); });
  if (D.c.length) { for (var j = 0; j < g; j++) for (var i = 0; i < g; i++) if (d[j * g + i] <= 0) { w2.fillRect(i * f * mk - .5, j * f * mk - .5, f * mk + 1, f * mk + 1); } } /* mar: altitude zero onde a cidade tem costa */
  var raw = w2.getImageData(0, 0, MG, MG).data, wm = new Float32Array(MG * MG); for (var q = 0; q < MG * MG; q++) wm[q] = raw[q * 4 + 3] / 255; raw = null;
  var blur = function (A, N, r) { var o = new Float32Array(N * N), t = new Float32Array(N * N), x, y, s; for (y = 0; y < N; y++) { s = 0; for (x = -r; x <= r; x++) s += A[y * N + Math.min(N - 1, Math.max(0, x))]; for (x = 0; x < N; x++) { t[y * N + x] = s / (2 * r + 1); s += A[y * N + Math.min(N - 1, x + r + 1)] - A[y * N + Math.max(0, x - r)]; } }
    for (x = 0; x < N; x++) { s = 0; for (y = -r; y <= r; y++) s += t[Math.min(N - 1, Math.max(0, y)) * N + x]; for (y = 0; y < N; y++) { o[y * N + x] = s / (2 * r + 1); s += t[Math.min(N - 1, y + r + 1) * N + x] - t[Math.max(0, y - r) * N + x]; } } return o; };
  var ws = blur(wm, MG, 1), deep = blur(blur(wm, MG, 18), MG, 18);
  var water = function (x, y) { var X = Math.round((x + 2450) * mk), Y = Math.round((y + 2450) * mk); if (X < 0 || Y < 0 || X >= MG || Y >= MG) return false; return ws[Y * MG + X] > .5; };
  /* contorno da água em segmentos (marching squares) */
  var segs = []; for (var y = 0; y < MG - 1; y++) for (var x = 0; x < MG - 1; x++) { var V = [ws[y * MG + x] - .5, ws[y * MG + x + 1] - .5, ws[(y + 1) * MG + x + 1] - .5, ws[(y + 1) * MG + x] - .5]; if ((V[0] > 0) == (V[1] > 0) && (V[1] > 0) == (V[2] > 0) && (V[2] > 0) == (V[3] > 0)) continue;
    var Pp = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], e = []; [[0, 1], [1, 2], [2, 3], [3, 0]].forEach(function (uv) { var a = uv[0], b = uv[1]; if ((V[a] > 0) != (V[b] > 0)) { var t2 = V[a] / (V[a] - V[b]); e.push((Pp[a][0] + (Pp[b][0] - Pp[a][0]) * t2) / mk - 2450, (Pp[a][1] + (Pp[b][1] - Pp[a][1]) * t2) / mk - 2450); } });
    for (var z = 0; z + 3 < e.length; z += 4) segs.push(e[z], e[z + 1], e[z + 2], e[z + 3]); }
  var wImg = document.createElement("canvas"); wImg.width = wImg.height = MG; var wi = wImg.getContext("2d"), id = wi.createImageData(MG, MG); for (q = 0; q < MG * MG; q++) { id.data[q * 4] = id.data[q * 4 + 1] = id.data[q * 4 + 2] = 255; id.data[q * 4 + 3] = Math.max(0, Math.min(255, (ws[q] - .35) / .3 * 255)); } wi.putImageData(id, 0, 0); wc.width = 1;
  /* prédios: altura do mapa ou estimada pela área */
  var BL = D.b.map(function (b) { var p = b[1], mx = 0, my = 0, n = p.length / 2, ar = 0; for (var i = 0; i < p.length; i += 2) { mx += p[i]; my += p[i + 1]; var j = (i + 2) % p.length; ar += p[i] * p[j + 1] - p[j] * p[i + 1]; } mx /= n; my /= n;
    var est = Math.max(4, Math.min(36, 5 + Math.sqrt(Math.abs(ar / 2)) / 3)); return { h: b[0] > 0 ? b[0] : est, real: b[0] > 0, p: p, mx: mx, my: my, ar: Math.abs(ar / 2), sg: ar >= 0 ? 1 : -1 }; });
  var mxE = 0; for (q = 0; q < d.length; q++) if (d[q] > mxE) mxE = d[q];
  var cls = {}, bn = {}; D.r.forEach(function (r) { if (!r[1] || r[0] < 1) return; cls[r[1]] = Math.max(cls[r[1]] == null ? -9 : cls[r[1]], r[0]); var pp = []; for (var i = 0; i < r[3].length; i += 2) pp.push([r[3][i], r[3][i + 1]]); (bn[r[1]] = bn[r[1]] || []).push(pp); });
  var named = Object.keys(bn).map(function (n) { var ls = v13stitch(bn[n]).map(function (pp) { var L = 0; for (var i = 1; i < pp.length; i++) L += Math.hypot(pp[i][0] - pp[i - 1][0], pp[i][1] - pp[i - 1][1]); return [L, pp]; }).sort(function (a, b) { return b[0] - a[0]; }); return [n, ls, cls[n]]; }).sort(function (a, b) { return b[2] - a[2] || b[1][0][0] - a[1][0][0]; });
  return { D: D, BL: BL, elev: elev, water: water, segs: segs, wImg: wImg, deep: deep, MG: MG, mk: mk, max: Math.max(5, Math.round(mxE)), cls: cls, named: named };
}

/* ================= ferramentas de desenho ================= */
var V13K = (function () {
  var seed = 7; function rnd() { seed = seed * 16807 % 2147483647; return seed / 2147483647; } function sd(v) { seed = v; }
  function poly(x, p, T, close) { x.beginPath(); for (var i = 0; i < p.length; i += 2) { var q = T(p[i], p[i + 1]); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); } if (close) x.closePath(); }
  /* prédios em lotes de 250 (um caminho com 30 mil formas trava o navegador) */
  function bldDo(x, M, T, f, paint) { var n = 0; x.beginPath(); M.BL.forEach(function (b) { if (f && !f(b)) return; var p = b.p; for (var i = 0; i < p.length; i += 2) { var q = T(p[i], p[i + 1]); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); } x.closePath(); if (++n % 250 == 0) { paint(); x.beginPath(); } }); if (n % 250) paint(); }
  function shorePath(x, M, T) { x.beginPath(); var s = M.segs; for (var i = 0; i < s.length; i += 4) { var a = T(s[i], s[i + 1]), b = T(s[i + 2], s[i + 3]); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); } }
  function layer(x) { var c = document.createElement("canvas"); c.width = x.canvas.width; c.height = x.canvas.height; var l = c.getContext("2d"); l.setTransform(x.getTransform()); return l; }
  function put(x, l, op, a) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); if (op) x.globalCompositeOperation = op; if (a != null) x.globalAlpha = a; x.drawImage(l.canvas, 0, 0); x.restore(); l.canvas.width = 1; }
  function maskWater(l, M, s, ox, oy, out) { l.save(); l.globalCompositeOperation = out ? "destination-out" : "destination-in"; l.imageSmoothingEnabled = true; l.drawImage(M.wImg, ox - 2450 * s, oy - 2450 * s, 4900 * s, 4900 * s); l.restore(); }
  /* brilho: reduz pela metade várias vezes e amplia de volta (funciona em qualquer navegador) */
  function glow(x, src, r, a, op) { var c = src, w = src.width, h = src.height, k = x.canvas.width / 2480, tgt = Math.max(1, r * k / 2.5); while (w / 2 >= src.width / tgt && w > 4) { w = Math.round(w / 2); h = Math.round(h / 2); var n = document.createElement("canvas"); n.width = w; n.height = h; var nx = n.getContext("2d"); nx.imageSmoothingQuality = "high"; nx.drawImage(c, 0, 0, w, h); if (c != src) c.width = 1; c = n; }
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = op || "lighter"; x.globalAlpha = a; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, x.canvas.width, x.canvas.height); x.restore(); if (c != src) c.width = 1; }
  function pixels(x, fn) { var c = x.canvas, id = x.getImageData(0, 0, c.width, c.height); fn(id.data); x.putImageData(id, 0, 0); }
  function paper(x, base, fib, warm) { x.fillStyle = base; x.fillRect(0, 0, 2480, 3472); pixels(x, function (p) { for (var i = 0; i < p.length; i += 4) { var n = (rnd() - .5) * fib; p[i] += n; p[i + 1] += n; p[i + 2] += n * (warm || 1); } });
    for (var k = 0; k < 2600; k++) { var X = rnd() * 2480, Y = rnd() * 3472, L = 8 + rnd() * 34, a = rnd() * 6.28; x.strokeStyle = "rgba(" + (warm ? "120,90,50" : "255,255,255") + "," + (.025 + rnd() * .05) + ")"; x.lineWidth = .5; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(a) * L / 2 + rnd() * 5, Y + Math.sin(a) * L / 2, X + Math.cos(a) * L, Y + Math.sin(a) * L); x.stroke(); } }
  function grain(x, amt) { pixels(x, function (p) { for (var i = 0; i < p.length; i += 4) { var n = (rnd() - .5) * amt; p[i] += n; p[i + 1] += n; p[i + 2] += n; } }); }
  function spaced(x, t, X, Y, sp, stroke) { var ch = Array.from(t), ws = ch.map(function (c) { return x.measureText(c).width; }), tot = ws.reduce(function (a, b) { return a + b; }, 0) + sp * (ch.length - 1), cx = X - tot / 2, al = x.textAlign; x.textAlign = "left"; ch.forEach(function (c, i) { if (stroke) x.strokeText(c, cx, Y); x.fillText(c, cx, Y); cx += ws[i] + sp; }); x.textAlign = al; return tot; }
  function spacedW(x, t, sp) { return Array.from(t).reduce(function (a, c) { return a + x.measureText(c).width + sp; }, -sp); }
  function fit(x, t, font, size, maxW, sp) { var s = size; do { x.font = font.replace("#", s); if (spacedW(x, t, sp * s / size) <= maxW) break; s -= 2; } while (s > 20); return s; }
  /* rótulos sem encavalar */
  function placer() { var B = [], G = {}, C = 120; var cells = function (b, f) { for (var i = Math.floor(b[0] / C); i <= Math.floor(b[2] / C); i++) for (var j = Math.floor(b[1] / C); j <= Math.floor(b[3] / C); j++) f(i + "_" + j); };
    return { hit: function (b) { var h = false; cells(b, function (k) { if (h || !G[k]) return; for (var i = 0; i < G[k].length; i++) { var q = G[k][i]; if (b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]) { h = true; return; } } }); return h; }, add: function (b) { cells(b, function (k) { (G[k] = G[k] || []).push(b); }); } }; }
  function boxAt(x, t, X, Y, al, fs, pad) { var w = x.measureText(t).width, a = al == "center" ? X - w / 2 : al == "right" ? X - w : X; pad = pad || 4; return [a - pad, Y - fs - pad * .5, a + w + pad, Y + fs * .3 + pad * .5]; }
  /* texto seguindo um caminho */
  function onPath(x, txt, pts, fs, PL, halo, hw) { var L = 0, seg = [], i; for (i = 0; i + 1 < pts.length; i++) { var dd = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); seg.push(dd); L += dd; } var tw = x.measureText(txt).width; if (tw > L * .92 || !L) return false;
    if (pts[pts.length - 1][0] < pts[0][0]) { pts = pts.slice().reverse(); seg.reverse(); } var pos = (L - tw) / 2, out = [], bx = [];
    var at = function (s) { var a = 0; for (var i = 0; i < seg.length; i++) { if (a + seg[i] >= s) { var u = (s - a) / (seg[i] || 1); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u, Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0])]; } a += seg[i]; } return null; };
    var prevA = null; for (var c of txt) { var w = x.measureText(c).width, q = at(pos + w / 2); if (!q) return false; if (prevA != null) { var da = Math.abs(((q[2] - prevA + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); if (da > .5) return false; } prevA = q[2]; out.push([c, q, w]); bx.push([q[0] - fs * .55, q[1] - fs * .7, q[0] + fs * .55, q[1] + fs * .35]); pos += w; }
    if (PL) { for (i = 0; i < bx.length; i++) if (PL.hit(bx[i])) return false; bx.forEach(PL.add); }
    [halo ? 0 : 1, 1].forEach(function (pass, pi) { if (pi == 0 && !halo) return; out.forEach(function (o) { x.save(); x.translate(o[1][0], o[1][1]); x.rotate(o[1][2]); if (pi == 0) { x.strokeStyle = halo; x.lineWidth = hw || 4; x.lineJoin = "round"; x.strokeText(o[0], -o[2] / 2, 0); } else x.fillText(o[0], -o[2] / 2, 0); x.restore(); }); }); return true; }
  function contours(x, M, T, step, style, G) { var cell = 4900 / G, N = G + 1, E = new Float32Array(N * N), i, j; for (j = 0; j < N; j++) for (i = 0; i < N; i++) E[j * N + i] = M.elev(-2450 + i * cell, -2450 + j * cell);
    for (var lv = step; lv < M.max; lv += step) { style(lv); x.beginPath(); for (j = 0; j < G; j++) for (i = 0; i < G; i++) { var X0 = -2450 + i * cell, Y0 = -2450 + j * cell, V = [E[j * N + i] - lv, E[j * N + i + 1] - lv, E[(j + 1) * N + i + 1] - lv, E[(j + 1) * N + i] - lv];
        if ((V[0] > 0) == (V[1] > 0) && (V[1] > 0) == (V[2] > 0) && (V[2] > 0) == (V[3] > 0)) continue; var P = [[X0, Y0], [X0 + cell, Y0], [X0 + cell, Y0 + cell], [X0, Y0 + cell]], e = [];
        [[0, 1], [1, 2], [2, 3], [3, 0]].forEach(function (uv) { var a = uv[0], b = uv[1]; if ((V[a] > 0) != (V[b] > 0)) { var t = V[a] / (V[a] - V[b]); e.push(T(P[a][0] + (P[b][0] - P[a][0]) * t, P[a][1] + (P[b][1] - P[a][1]) * t)); } });
        for (var q = 0; q + 1 < e.length; q += 2) { x.moveTo(e[q][0], e[q][1]); x.lineTo(e[q + 1][0], e[q + 1][1]); } } x.stroke(); } }
  function shade(M, x, y, ex) { var e = 18, dx = (M.elev(x + e, y) - M.elev(x - e, y)) / (2 * e) * ex, dy = (M.elev(x, y + e) - M.elev(x, y - e)) / (2 * e) * ex, sl = Math.atan(Math.hypot(dx, dy)), as = Math.atan2(dy, -dx), zen = .785;
    return Math.max(0, Math.cos(zen) * Math.cos(sl) + Math.sin(zen) * Math.sin(sl) * Math.cos(5.5 - as - Math.PI / 2)); }
  /* onde a água é mais larga dentro da área: lugar pro nome dela */
  function waterSpot(M, inside) { var best = 0, bx = 0, by = 0, N = M.MG; for (var y = 0; y < N; y += 4) for (var x = 0; x < N; x += 4) { var v = M.deep[y * N + x]; if (v <= best) continue; var mx = x / M.mk - 2450, my = y / M.mk - 2450; if (!inside(mx, my)) continue; best = v; bx = mx; by = my; } return best > .55 ? [bx, by] : null; }
  return { rnd: rnd, sd: sd, poly: poly, bldDo: bldDo, shorePath: shorePath, layer: layer, put: put, maskWater: maskWater, glow: glow, paper: paper, grain: grain, spaced: spaced, spacedW: spacedW, fit: fit, placer: placer, boxAt: boxAt, onPath: onPath, contours: contours, shade: shade, waterSpot: waterSpot };
})();

/* ================= a noite (line-up, energia) ================= */
function v13night(G) {
  var m = function (hm) { var p = String(hm).split(":"), h = +p[0]; return (h < 12 ? h + 24 : h) * 60 + (+p[1] || 0); };
  var lu = G.lu, NA = Math.min.apply(null, lu.map(function (q) { return m(q.a); })), NB = Math.max.apply(null, lu.map(function (q) { var b = m(q.b); return b <= m(q.a) ? m(q.a) + 60 : b; }));
  if (lu.length < 2) { NA -= 60; NB += 60; } var N = Math.max(60, NB - NA), tmin = function (hm) { return Math.max(0, Math.min(N, m(hm) - NA)); };
  var me = lu.filter(function (q) { return q.me; })[0] || lu[0], s = tmin(me.a), e = tmin(me.b) || Math.min(N, s + 90), pk = tmin(G.peak); if (pk < s || pk > e) pk = s + (e - s) * .8;
  V13K.sd(3); var EN = []; for (var t = 0; t < N; t++) { var b = .28 + .25 * Math.min(1, t / (N * .48)) + .08 * Math.sin(t / 11) + .05 * Math.sin(t / 3.7); if (t >= s && t <= e) b += .35 * Math.exp(-Math.pow((t - pk) / Math.max(12, (e - s) * .29), 2)) + .12; if (t > e) b -= (t - e) / 400; EN.push(Math.max(.08, Math.min(1, b + (V13K.rnd() - .5) * .06))); }
  return { N: N, NA: NA, tmin: tmin, EN: EN, me: me, s: s, e: e, pk: pk };
}
function v13h(hm) { var p = String(hm).split(":"); return p[0] + "h" + (p[1] && p[1] != "00" ? p[1] : ""); }
function v13cap(t) { return String(t || "").toLowerCase().replace(/(^|[\s(\-·])(\S)/g, function (a, b, c) { return b + c.toUpperCase(); }).replace(/\b(De|Da|Do|Das|Dos|E)\b/g, function (w) { return w.toLowerCase(); }).replace(/\bDj\b/g, "DJ"); }
function v13luName(q, G) { return q.me ? G.me.toUpperCase() : String(q.n).toUpperCase(); }

/* ================= A · CARTA GRAVADA ================= */
function v13A(x, M, G, NT) {
  var K = V13K, D = M.D, INK = "#2b2117", RED = "#b3261e", PAP = "#efe5cf", HALO = "rgba(239,229,207,.88)", cx = 1240, cy = 1400, R = 850, s = R / 2350, T = function (a, b) { return [cx + a * s, cy + b * s]; }, Z = x.canvas.width / 2480, Q = Z < .5 ? 2 : 1;
  K.sd(11); K.paper(x, PAP, 14, 1.6); var rnd = K.rnd, PL = K.placer();
  for (var k = 0; k < 18; k++) { var X = rnd() * 2480, Y = rnd() * 3472, r = 80 + rnd() * 260, g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, "rgba(150,110,60,.06)"); g.addColorStop(1, "rgba(150,110,60,0)"); x.fillStyle = g; x.fillRect(X - r, Y - r, 2 * r, 2 * r); }
  var vg = x.createRadialGradient(1240, 1736, 1040, 1240, 1736, 2600); vg.addColorStop(0, "rgba(90,60,30,0)"); vg.addColorStop(1, "rgba(90,60,30,.3)"); x.fillStyle = vg; x.fillRect(0, 0, 2480, 3472);
  /* moldura com barra quadriculada */
  x.strokeStyle = INK; x.fillStyle = INK; x.lineWidth = 5; x.strokeRect(80, 80, 2320, 3312); x.lineWidth = 1.4; x.strokeRect(100, 100, 2280, 3272); x.strokeRect(116, 116, 2248, 3240);
  var u = 2248 / 80; for (k = 0; k < 80; k += 2) { x.fillRect(116 + k * u, 100, u, 16); x.fillRect(116 + k * u, 3356, u, 16); } u = 3240 / 112; for (k = 0; k < 112; k += 2) { x.fillRect(100, 116 + k * u, 16, u); x.fillRect(2364, 116 + k * u, 16, u); }
  x.lineWidth = 1.2; x.strokeRect(132, 132, 2216, 3208);
  x.font = "italic 44px Didot, 'Bodoni 72', serif"; x.textAlign = "left"; x.fillText("Carta do set nº " + G.n, 190, 215); x.textAlign = "right"; x.fillText(G.dshort, 2290, 215);
  x.font = "24px Didot, serif"; x.textAlign = "center"; K.spaced(x, "LEVANTAMENTO DA NOITE EM QUE SE TOCOU NESTA CIDADE", 1240, 212, 6);
  x.beginPath(); x.moveTo(190, 245); x.lineTo(2290, 245); x.moveTo(190, 253); x.lineTo(2290, 253); x.stroke();

  /* ---- dentro do círculo ---- */
  x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip();
  /* relevo em hachura, duas direções */
  x.lineCap = "round"; [[1, 6, .78], [-1, 8, .52]].forEach(function (cfg) { var dir = cfg[0], sp = cfg[1] * Q, th = cfg[2], HB = []; for (var hb = 0; hb < 10; hb++) HB.push([]);
    for (var k = -3472; k < 2480 + 3472; k += sp) { var prev = null; for (var t = 0; t < 5200; t += 3 * Q) { var X = dir > 0 ? k + t * .7071 : k - t * .7071 + 3472, Y = t * .7071; if (X < cx - R || X > cx + R || Y < cy - R || Y > cy + R) { prev = null; continue; } var m1 = (X - cx) / s, m2 = (Y - cy) / s; if (M.water(m1, m2)) { prev = null; continue; }
        var sh = K.shade(M, m1, m2, 6), e = M.elev(m1, m2), dark = dir > 0 ? Math.max(0, th - sh) * 1.5 + e / (M.max * 12) : Math.max(0, th - sh) * 2; if (dark < .1) { prev = null; continue; }
        if (prev) { var bi = Math.min(9, Math.floor(dark * 6)); HB[bi].push(prev[0], prev[1], X, Y); } prev = [X, Y]; } }
    HB.forEach(function (L, bi) { if (!L.length) return; var dk = (bi + .5) / 6; x.strokeStyle = "rgba(43,33,23," + Math.min(.75, .18 + dk * .8) + ")"; x.lineWidth = .35 + Math.min(2, dk * 2); x.beginPath(); for (var i = 0; i < L.length; i += 4) { x.moveTo(L[i], L[i + 1]); x.lineTo(L[i + 2], L[i + 3]); } x.stroke(); }); });
  /* curvas de nível: finas a cada 2,5 m, mestras a cada 10 m */
  var st = M.max > 150 ? 10 : M.max > 60 ? 5 : 2.5; K.contours(x, M, T, st, function (lv) { var big = Math.abs(lv / (st * 4) - Math.round(lv / (st * 4))) < .01; x.strokeStyle = big ? "rgba(130,80,35,.85)" : "rgba(130,80,35,.38)"; x.lineWidth = big ? 1.6 : .7; }, Q > 1 ? 200 : 320);
  /* usos do solo */
  D.lu.forEach(function (q) { var kd = q[0], p = q[1]; x.save(); K.poly(x, p, T, 1); x.clip(); var a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (var i = 0; i < p.length; i += 2) { var v = T(p[i], p[i + 1]); a = Math.min(a, v[0]); c = Math.max(c, v[0]); b = Math.min(b, v[1]); d = Math.max(d, v[1]); }
    a = Math.max(a, cx - R); c = Math.min(c, cx + R); b = Math.max(b, cy - R); d = Math.min(d, cy + R); if (c <= a || d <= b) { x.restore(); return; } x.strokeStyle = INK; x.fillStyle = INK; x.lineWidth = .9; var X, Y, n;
    if (kd == "cemetery") { for (X = a; X < c; X += 11) for (Y = b; Y < d; Y += 13) { x.beginPath(); x.moveTo(X, Y - 4); x.lineTo(X, Y + 4); x.moveTo(X - 3, Y - 1); x.lineTo(X + 3, Y - 1); x.stroke(); } }
    else if (kd == "wood") { for (n = 0; n < (c - a) * (d - b) / 160; n++) { X = a + rnd() * (c - a); Y = b + rnd() * (d - b); x.beginPath(); x.arc(X, Y, 3.2, 0, 7); x.stroke(); x.beginPath(); x.arc(X + 1.2, Y + 1.2, 1.4, 0, 7); x.fill(); } }
    else if (kd == "sand") { for (n = 0; n < (c - a) * (d - b) / 40; n++) { x.fillRect(a + rnd() * (c - a), b + rnd() * (d - b), .9, .9); } }
    else { for (n = 0; n < (c - a) * (d - b) / 120; n++) { X = a + rnd() * (c - a); Y = b + rnd() * (d - b); x.beginPath(); x.moveTo(X - 2.5, Y); x.lineTo(X - 1, Y - 3.5); x.moveTo(X, Y); x.lineTo(X, Y - 4.5); x.moveTo(X + 2.5, Y); x.lineTo(X + 1, Y - 3.5); x.stroke(); } } x.restore(); });
  D.p.forEach(function (p) { x.save(); K.poly(x, p, T, 1); x.clip(); var a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (var i = 0; i < p.length; i += 2) { var v = T(p[i], p[i + 1]); a = Math.min(a, v[0]); c = Math.max(c, v[0]); b = Math.min(b, v[1]); d = Math.max(d, v[1]); }
    a = Math.max(a, cx - R); c = Math.min(c, cx + R); b = Math.max(b, cy - R); d = Math.min(d, cy + R); x.fillStyle = "rgba(43,33,23,.55)"; if (c > a && d > b) for (var n = 0; n < (c - a) * (d - b) / 70; n++) { x.beginPath(); x.arc(a + rnd() * (c - a), b + rnd() * (d - b), .5 + rnd() * .9, 0, 7); x.fill(); } x.restore();
    K.poly(x, p, T, 1); x.strokeStyle = "rgba(43,33,23,.7)"; x.lineWidth = 1; x.setLineDash([5, 3]); x.stroke(); x.setLineDash([]); });
  D.tr.forEach(function (q) { var v = T(q[0], q[1]); x.strokeStyle = "rgba(43,33,23,.8)"; x.lineWidth = .8; x.beginPath(); x.arc(v[0], v[1], 3, 0, 7); x.stroke(); x.fillStyle = "rgba(43,33,23,.5)"; x.beginPath(); x.arc(v[0] + .9, v[1] + .9, 1.6, 0, 7); x.fill(); });
  /* água: linhas gravadas e a margem repetida */
  var L = K.layer(x); L.fillStyle = "rgba(165,188,190,.22)"; L.fillRect(0, 0, 2480, 3472); L.lineCap = "round";
  for (Y = cy - R; Y < cy + R; Y += 4.5) { L.strokeStyle = "rgba(43,33,23,.36)"; L.lineWidth = .7; L.beginPath(); for (X = cx - R; X < cx + R; X += 8) { var yy = Y + Math.sin(X / 37 + Y / 19) * 1.2; X == cx - R ? L.moveTo(X, yy) : L.lineTo(X, yy); } L.stroke(); }
  for (var dd = 84; dd >= 10; dd -= 9.5) { K.shorePath(L, M, T); L.strokeStyle = INK; L.lineWidth = 2 * dd + 1.4; L.globalAlpha = .5 + (84 - dd) / 170; L.stroke(); L.globalAlpha = 1; L.strokeStyle = "#e8e3d1"; L.lineWidth = 2 * dd - 1.4; L.stroke(); }
  K.maskWater(L, M, s, cx, cy); K.put(x, L);
  K.shorePath(x, M, T); x.strokeStyle = INK; x.lineWidth = 3; x.stroke();
  D.pi.forEach(function (p) { K.poly(x, p, T); x.strokeStyle = INK; x.lineWidth = 6; x.stroke(); x.strokeStyle = PAP; x.lineWidth = 3; x.stroke(); });
  /* prédios: sombra gravada dos altos, hachura em todos, sólidos os altos */
  x.fillStyle = "rgba(43,33,23,.22)"; K.bldDo(x, M, function (a, b) { return T(a + 2.2 / s, b + 2.2 / s); }, function (b) { return b.h >= 18; }, function () { x.fill(); });
  /* hachura dos prédios por padrão (uma pintura só, rápido até no celular) */
  var pt = document.createElement("canvas"), ps = Math.max(4, Math.round(16 * Z)); pt.width = pt.height = ps; var pc = pt.getContext("2d"); pc.fillStyle = PAP; pc.fillRect(0, 0, ps, ps); pc.strokeStyle = "rgba(43,33,23,.62)"; pc.lineWidth = Math.max(.5, .7 * Z); pc.beginPath(); for (var hk = -ps; hk <= ps; hk += ps / 5) { pc.moveTo(hk, 0); pc.lineTo(hk + ps, ps); } pc.stroke();
  var pat = x.createPattern(pt, "repeat"); if (pat.setTransform) pat.setTransform(new DOMMatrix([1 / Z, 0, 0, 1 / Z, 0, 0]));
  x.fillStyle = pat; x.strokeStyle = "rgba(43,33,23,.75)"; x.lineWidth = .5; K.bldDo(x, M, T, function (b) { return b.h < 28; }, function () { x.fill(); x.stroke(); });
  x.fillStyle = "rgba(43,33,23,.92)"; K.bldDo(x, M, T, function (b) { return b.h >= 28; }, function () { x.fill(); });
  /* ruas */
  var CAS = { 4: [10, 6.4], 3: [8, 4.8], 2: [5.2, 2.6] }, RR = D.r, by = function (c) { return RR.filter(function (r) { return r[0] == c; }); };
  x.lineJoin = "round"; by(-1).forEach(function (r) { K.poly(x, r[3], T); x.strokeStyle = "rgba(43,33,23,.7)"; x.lineWidth = .9; x.setLineDash([2, 3]); x.stroke(); }); x.setLineDash([]);
  by(0).forEach(function (r) { K.poly(x, r[3], T); x.strokeStyle = "rgba(43,33,23,.55)"; x.lineWidth = .7; x.stroke(); });
  by(1).forEach(function (r) { K.poly(x, r[3], T); x.strokeStyle = INK; x.lineWidth = 1.5; x.stroke(); });
  [2, 3, 4].forEach(function (c) { by(c).forEach(function (r) { K.poly(x, r[3], T); x.strokeStyle = INK; x.lineWidth = CAS[c][0]; x.stroke(); }); by(c).forEach(function (r) { K.poly(x, r[3], T); x.strokeStyle = r[2] ? "#f6efdd" : PAP; x.lineWidth = CAS[c][1]; x.stroke(); }); });
  by(4).forEach(function (r) { K.poly(x, r[3], T); x.strokeStyle = "rgba(179,38,30,.35)"; x.lineWidth = 2; x.stroke(); });
  D.rl.forEach(function (p) { K.poly(x, p, T); x.strokeStyle = INK; x.lineWidth = 4; x.stroke(); x.strokeStyle = PAP; x.lineWidth = 2; x.setLineDash([12, 12]); x.stroke(); x.setLineDash([]); });
  /* faixas de pedestre e pontos de ônibus */
  x.strokeStyle = INK; x.lineWidth = .7; D.cx.forEach(function (q) { var v = T(q[0], q[1]); x.beginPath(); for (var i = -2; i <= 2; i += 2) { x.moveTo(v[0] + i, v[1] - 2.2); x.lineTo(v[0] + i, v[1] + 2.2); } x.stroke(); });
  D.bs.forEach(function (q) { var v = T(q[0], q[1]); x.fillStyle = INK; x.fillRect(v[0] - 3.5, v[1] - 3.5, 7, 7); x.fillStyle = PAP; x.fillRect(v[0] - 1.5, v[1] - 1.5, 3, 3); });
  /* a casa (reserva o espaço antes dos nomes) */
  var V = T(0, 0); PL.add([V[0] - 40, V[1] - 40, V[0] + 40, V[1] + 40]);
  x.font = "italic 54px Didot, serif"; var vn = v13cap(G.venue), sub = "aqui você tocou, das " + v13h(NT.me.a) + " às " + v13h(NT.me.b); var bw = Math.max(x.measureText(vn).width, (x.font = "italic 30px Didot, serif", x.measureText(sub).width)) + 60, bx0 = V[0] + 300, by0 = V[1] - 270; if (bx0 + bw > cx + R + 60) bx0 = cx + R + 60 - bw; PL.add([bx0 - 10, by0 - 10, bx0 + bw + 10, by0 + 146]);
  /* nomes: bairros, pontos conhecidos, avenidas, ruas */
  var inC = function (v, m) { return Math.hypot(v[0] - cx, v[1] - cy) < R - (m || 0); };
  D.pl.slice().sort(function (a, b) { return b[3] - a[3]; }).forEach(function (q) { var v = T(q[1], q[2]); if (!inC(v, 120)) return; var t = q[0].toUpperCase(), fs = q[3] == 2 ? 25 : 19; x.font = fs + "px Didot, serif"; var w = K.spacedW(x, t, fs * .28), b = [v[0] - w / 2 - 6, v[1] - fs - 4, v[0] + w / 2 + 6, v[1] + 8]; if (PL.hit(b)) return; PL.add(b);
    x.fillStyle = INK; x.strokeStyle = HALO; x.lineWidth = 6; x.lineJoin = "round"; K.spaced(x, t, v[0], v[1], fs * .28, true); });
  D.at.filter(function (q) { return (q[3] || 0) >= 1; }).sort(function (a, b) { return b[3] - a[3]; }).forEach(function (q) { var v = T(q[1], q[2]); if (!inC(v, 60)) return; var n = q[0].replace(/ \(.*\)/, ""); if (n.length > 34) return; x.font = "italic 19px Didot, serif"; var b = [v[0] - 10, v[1] - 12, v[0] + 18 + x.measureText(n).width, v[1] + 12]; if (PL.hit(b)) return; PL.add(b);
    x.fillStyle = INK; x.beginPath(); x.arc(v[0], v[1], 5, 0, 7); x.fill(); x.strokeStyle = INK; x.lineWidth = 1; x.beginPath(); x.arc(v[0], v[1], 9, 0, 7); x.stroke(); x.textAlign = "left"; x.lineWidth = 4; x.strokeStyle = HALO; x.strokeText(n, v[0] + 13, v[1] + 6); x.fillText(n, v[0] + 13, v[1] + 6); });
  /* nome de rua: tenta vários trechos ao longo do caminho, até achar onde cabe sem encavalar */
  var label = function (txt, pp, fs, halo, want) { var done = 0, cand = [], i, v; for (i = 0; i < pp.length; i++) { v = T(pp[i][0], pp[i][1]); cand.push(inC(v, 24) ? [v[0], v[1] + fs * .36] : null); }
    var tw = x.measureText(txt).width * 1.15, runs = [], cur = []; cand.forEach(function (q) { if (q) cur.push(q); else { if (cur.length > 1) runs.push(cur); cur = []; } }); if (cur.length > 1) runs.push(cur);
    runs.forEach(function (run) { var acc = [0]; for (var j = 1; j < run.length; j++) acc.push(acc[j - 1] + Math.hypot(run[j][0] - run[j - 1][0], run[j][1] - run[j - 1][1])); var Lr = acc[acc.length - 1], gap = Math.max(tw * 3.2, 420);
      for (var st0 = Lr / 2 - Math.floor((Lr / 2) / gap) * gap; st0 + tw <= Lr && done < want; st0 += gap * .5) { var a0 = st0, a1 = st0 + tw, sub = []; for (j = 0; j < run.length; j++) { if (acc[j] >= a0 && acc[j] <= a1) sub.push(run[j]); }
        var pi = function (s) { for (var k = 1; k < run.length; k++) if (acc[k] >= s) { var u = (s - acc[k - 1]) / ((acc[k] - acc[k - 1]) || 1); return [run[k - 1][0] + (run[k][0] - run[k - 1][0]) * u, run[k - 1][1] + (run[k][1] - run[k - 1][1]) * u]; } return run[run.length - 1]; };
        sub.unshift(pi(a0)); sub.push(pi(a1)); if (K.onPath(x, txt, sub, fs, PL, halo, fs > 18 ? 6 : 4)) { done++; st0 += gap * .5; } } }); return done; };
  x.fillStyle = INK; M.named.forEach(function (o) { var c = o[2], fs = c >= 3 ? 21 : c == 2 ? 16 : 12, want = c >= 3 ? 3 : c == 2 ? 2 : 1, done = 0; x.font = (c >= 3 ? "italic 600 " : "italic ") + fs + "px Didot, serif";
    for (var i = 0; i < o[1].length && done < want; i++) { if (o[1][i][0] * s < 60) break; done += label(o[0], o[1][i][1], fs, HALO, want - done); } });
  var ag = String(G.agua || "").replace(/^(o|a|os|as)\s+/i, "").trim().toUpperCase(); if (ag) { var sp = K.waterSpot(M, function (a, b) { return Math.hypot(a, b) < 2100; }); if (sp) { var v = T(sp[0], sp[1]); x.font = "italic 60px Didot, serif"; var w = K.spacedW(x, ag, 16); if (w < 900) { x.fillStyle = "rgba(232,227,209,.92)"; x.fillRect(v[0] - w / 2 - 24, v[1] - 56, w + 48, 76); x.fillStyle = INK; K.spaced(x, ag, v[0], v[1], 16); } } }
  x.restore();
  /* ---- bússola + a noite gravada em volta ---- */
  x.strokeStyle = INK; x.fillStyle = INK; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke(); x.lineWidth = 1.4; x.beginPath(); x.arc(cx, cy, R + 14, 0, 7); x.stroke(); x.beginPath(); x.arc(cx, cy, R + 72, 0, 7); x.stroke();
  for (k = 0; k < 72; k += 2) { x.lineWidth = 8; x.beginPath(); x.arc(cx, cy, R + 82, k / 72 * Math.PI * 2, (k + 1) / 72 * Math.PI * 2); x.stroke(); } x.lineWidth = 1.2; x.beginPath(); x.arc(cx, cy, R + 78, 0, 7); x.stroke(); x.beginPath(); x.arc(cx, cy, R + 86, 0, 7); x.stroke();
  for (var dg = 0; dg < 720; dg++) { var a = dg / 2 * Math.PI / 180 - Math.PI / 2, Lg = dg % 20 == 0 ? 34 : dg % 10 == 0 ? 22 : dg % 2 == 0 ? 13 : 7; x.lineWidth = dg % 20 == 0 ? 2.2 : .8; x.beginPath(); x.moveTo(cx + Math.cos(a) * (R + 14), cy + Math.sin(a) * (R + 14)); x.lineTo(cx + Math.cos(a) * (R + 14 + Lg), cy + Math.sin(a) * (R + 14 + Lg)); x.stroke();
    if (dg % 60 == 0) { x.save(); x.translate(cx + Math.cos(a) * (R + 60), cy + Math.sin(a) * (R + 60)); x.rotate(a + Math.PI / 2); x.font = "19px Didot, serif"; x.textAlign = "center"; x.fillText(dg / 2 + "°", 0, 6); x.restore(); } }
  var N = NT.N, ang = function (t) { return t / N * Math.PI * 2 - Math.PI / 2; }, r0 = R + 112;
  for (var t = 0; t < N; t++) { a = ang(t); var me = t >= NT.s && t < NT.e; x.strokeStyle = me ? RED : INK; x.lineWidth = me ? 3 : 1.9; x.globalAlpha = me ? .95 : .78; var Ln2 = 10 + NT.EN[t] * 100; x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a) * (r0 + Ln2), cy + Math.sin(a) * (r0 + Ln2)); x.stroke(); } x.globalAlpha = 1;
  var rr = r0 + 132; G.lu.forEach(function (q) { var a0 = ang(NT.tmin(q.a)), a1 = ang(NT.tmin(q.b) || N), me = !!q.me; if (a1 - a0 < .05) return; x.strokeStyle = me ? RED : INK; x.lineWidth = 1.3; x.beginPath(); x.arc(cx, cy, rr - 26, a0 + .01, a1 - .01); x.stroke();
    [a0 + .01, a1 - .01].forEach(function (a) { x.beginPath(); x.moveTo(cx + Math.cos(a) * (rr - 34), cy + Math.sin(a) * (rr - 34)); x.lineTo(cx + Math.cos(a) * (rr - 18), cy + Math.sin(a) * (rr - 18)); x.stroke(); });
    var txt = v13luName(q, G) + (me ? " · VOCÊ" : "") + "  " + q.a + "–" + q.b, mid = (a0 + a1) / 2, bottom = Math.sin(mid) > .2; x.fillStyle = me ? RED : INK;
    for (var fs = 26; fs >= 16; fs -= 3) { x.font = (me ? "italic bold " : "italic ") + fs + "px Didot, serif"; var pts = []; for (var k = 0; k <= 60; k++) { var aa = bottom ? a1 - .01 - (a1 - a0 - .02) * k / 60 : a0 + .01 + (a1 - a0 - .02) * k / 60, r = bottom ? rr + 8 : rr; pts.push([cx + Math.cos(aa) * r, cy + Math.sin(aa) * r]); } if (K.onPath(x, txt, pts, fs, null)) break; if (fs <= 19) { txt = v13luName(q, G); } } });
  (function () { var a = ang(NT.pk), X = cx + Math.cos(a) * (r0 + 118), Y = cy + Math.sin(a) * (r0 + 118); x.fillStyle = RED; x.save(); x.translate(X, Y); x.rotate(a + Math.PI / 2); x.beginPath(); x.moveTo(0, 0); x.lineTo(12, -22); x.lineTo(-12, -22); x.fill(); x.restore();
    x.font = "italic 34px Didot, serif"; var tx = "o pico, " + G.peak, tw = x.measureText(tx).width, lx = Math.cos(a) > 0 ? X - tw - 40 : X + 26; lx = Math.max(150, Math.min(2330 - tw, lx)); x.textAlign = "left"; x.fillStyle = "rgba(239,229,207,.95)"; x.fillRect(lx - 8, Y - 66, tw + 16, 44); x.fillStyle = RED; x.fillText(tx, lx, Y - 34); })();
  /* rosa dos ventos */
  (function () { var X = 2090, Y = 470, r = 96; x.strokeStyle = INK; x.fillStyle = INK; x.lineWidth = 1.5; [r, r * .78, r * .6].forEach(function (q) { x.beginPath(); x.arc(X, Y, q, 0, 7); x.stroke(); }); for (var i = 0; i < 64; i++) { var a = i * Math.PI / 32; x.beginPath(); x.moveTo(X + Math.cos(a) * r * .78, Y + Math.sin(a) * r * .78); x.lineTo(X + Math.cos(a) * r * (i % 4 ? .84 : .92), Y + Math.sin(a) * r * (i % 4 ? .84 : .92)); x.stroke(); }
    for (i = 0; i < 16; i++) { var a2 = i * Math.PI / 8 - Math.PI / 2, Lr = i % 4 == 0 ? r * 1.3 : i % 2 ? r * .55 : r * .85, w = i % 4 == 0 ? .2 : .12; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a2 + w) * r * .18, Y + Math.sin(a2 + w) * r * .18); x.lineTo(X + Math.cos(a2) * Lr, Y + Math.sin(a2) * Lr); x.closePath(); i % 2 ? x.stroke() : x.fill(); x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a2 - w) * r * .18, Y + Math.sin(a2 - w) * r * .18); x.lineTo(X + Math.cos(a2) * Lr, Y + Math.sin(a2) * Lr); x.closePath(); x.stroke(); }
    x.font = "italic 30px Didot, serif"; x.textAlign = "center"; x.fillText("N", X, Y - r * 1.42); })();
  /* a casa */
  x.strokeStyle = RED; x.fillStyle = RED; x.lineWidth = 3; [26, 36].forEach(function (q) { x.beginPath(); x.arc(V[0], V[1], q, 0, 7); x.stroke(); }); x.beginPath(); for (k = 0; k < 10; k++) { a = k * Math.PI / 5 - Math.PI / 2; var rs = k % 2 ? 7 : 18; x.lineTo(V[0] + Math.cos(a) * rs, V[1] + Math.sin(a) * rs); } x.fill();
  x.lineWidth = 2; x.beginPath(); x.moveTo(V[0] + 30, V[1] - 22); x.bezierCurveTo(V[0] + 120, V[1] - 130, bx0 - 60, by0 + 130, bx0, by0 + 85); x.stroke(); x.fillStyle = "rgba(239,229,207,.96)"; x.fillRect(bx0, by0, bw, 136); x.strokeStyle = INK; x.lineWidth = 1.5; x.strokeRect(bx0, by0, bw, 136); x.strokeRect(bx0 + 7, by0 + 7, bw - 14, 122);
  x.fillStyle = RED; x.font = "italic 54px Didot, serif"; x.textAlign = "left"; x.fillText(vn, bx0 + 28, by0 + 62); x.fillStyle = INK; x.font = "italic 30px Didot, serif"; x.fillText(sub, bx0 + 28, by0 + 106);
  /* cartela */
  var byy = 2690, CT = G.city.toUpperCase(); x.fillStyle = INK; x.textAlign = "center"; var fsC = K.fit(x, CT, "#px Didot, serif", 200, 2050, 30); K.spaced(x, CT, 1240, byy, 30 * fsC / 200);
  var evl = v13cap(G.ev) + " · " + G.dlong; fsC = K.fit(x, evl, "italic #px Didot, serif", 48, 2000, 0); x.fillText(evl, 1240, byy + 88);
  x.strokeStyle = INK; x.lineWidth = 1.6; [-1, 1].forEach(function (sg) { x.beginPath(); x.moveTo(1240 + sg * 30, byy + 140); x.bezierCurveTo(1240 + sg * 200, byy + 110, 1240 + sg * 380, byy + 170, 1240 + sg * 560, byy + 140); x.bezierCurveTo(1240 + sg * 640, byy + 128, 1240 + sg * 660, byy + 160, 1240 + sg * 620, byy + 166); x.stroke(); x.beginPath(); x.arc(1240 + sg * 560, byy + 140, 5, 0, 7); x.fill(); });
  x.beginPath(); x.moveTo(1240, byy + 126); x.lineTo(1252, byy + 140); x.lineTo(1240, byy + 154); x.lineTo(1228, byy + 140); x.fill();
  /* convenções */
  var lx = 210, ly = byy + 225; x.lineWidth = 1.2; x.strokeRect(lx, ly - 40, 760, 300); x.font = "22px Didot, serif"; x.textAlign = "left"; K.spaced(x, "CONVENÇÕES", lx + 380, ly - 8, 8);
  [["av", "avenida"], ["rua", "rua"], ["pe", "calçadão, trilha"], ["pr", "prédio · prédio alto"], ["pq", "parque, praça"], ["cv", "curva de nível (" + String(st).replace(".", ",") + " m)"], ["ar", "árvore de rua"], ["ag", "água"], ["on", "ponto de ônibus"], ["fx", "faixa de pedestre"]].forEach(function (it, i) {
    var X = lx + 30 + (i % 2) * 370, Y = ly + 26 + Math.floor(i / 2) * 50, kk = it[0]; x.save(); x.translate(X, Y); x.strokeStyle = INK; x.fillStyle = INK;
    if (kk == "av") { x.lineWidth = 9; x.beginPath(); x.moveTo(0, 0); x.lineTo(70, 0); x.stroke(); x.lineWidth = 5; x.strokeStyle = PAP; x.stroke(); } if (kk == "rua") { x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, 0); x.lineTo(70, 0); x.stroke(); } if (kk == "pe") { x.lineWidth = .9; x.setLineDash([2, 3]); x.beginPath(); x.moveTo(0, 0); x.lineTo(70, 0); x.stroke(); x.setLineDash([]); }
    if (kk == "pr") { x.lineWidth = 1; x.strokeRect(0, -12, 28, 24); x.save(); x.beginPath(); x.rect(0, -12, 28, 24); x.clip(); x.lineWidth = .7; for (var q = -30; q < 40; q += 3.2) { x.beginPath(); x.moveTo(q, -12); x.lineTo(q + 24, 12); x.stroke(); } x.restore(); x.fillRect(40, -12, 28, 24); }
    if (kk == "pq") { x.lineWidth = 1; x.setLineDash([5, 3]); x.strokeRect(0, -12, 70, 24); x.setLineDash([]); for (q = 0; q < 40; q++) { x.beginPath(); x.arc(4 + rnd() * 62, -8 + rnd() * 16, .9, 0, 7); x.fill(); } } if (kk == "cv") { x.strokeStyle = "rgba(130,80,35,.85)"; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, 4); x.bezierCurveTo(20, -10, 45, 12, 70, -4); x.stroke(); }
    if (kk == "ar") [10, 35, 60].forEach(function (q) { x.lineWidth = .8; x.beginPath(); x.arc(q, 0, 4, 0, 7); x.stroke(); }); if (kk == "ag") for (q = -9; q <= 9; q += 4.5) { x.lineWidth = .7; x.beginPath(); x.moveTo(0, q); x.lineTo(70, q); x.stroke(); }
    if (kk == "on") { x.fillRect(28, -7, 14, 14); x.fillStyle = PAP; x.fillRect(32, -3, 6, 6); } if (kk == "fx") { x.lineWidth = 1.4; for (q = 20; q <= 50; q += 6) { x.beginPath(); x.moveTo(q, -9); x.lineTo(q, 9); x.stroke(); } }
    x.restore(); x.font = "italic 26px Didot, serif"; x.fillStyle = INK; x.textAlign = "left"; x.fillText(it[1], X + 90, Y + 8); });
  /* a noite */
  var rx = 1090, rows = G.lu.slice(0, 8), rh = Math.min(48, 200 / rows.length); x.font = "22px Didot, serif"; x.fillStyle = INK; K.spaced(x, "A NOITE", rx + 590, ly - 8, 8); x.strokeRect(rx, ly - 40, 1180, 300);
  rows.forEach(function (l, i) { var Y = ly + 34 + i * rh, me = !!l.me, f2 = Math.round(Math.min(30, rh * .62)); x.fillStyle = me ? RED : INK; x.textAlign = "left"; x.font = "italic " + f2 + "px Didot, serif"; x.fillText(l.a + " – " + l.b, rx + 40, Y); var nm = me ? G.me.toUpperCase() + " (você)" : String(l.n).toUpperCase(); x.font = (me ? "bold " : "") + f2 + "px Didot, serif"; while (x.measureText(nm).width > 760 && nm.length > 8) nm = nm.slice(0, -2); x.fillText(nm, rx + 300, Y);
    x.setLineDash([2, 6]); x.strokeStyle = "rgba(43,33,23,.4)"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(rx + 300 + x.measureText(nm).width + 14, Y - 8); x.lineTo(rx + 1140, Y - 8); x.stroke(); x.setLineDash([]); });
  x.fillStyle = INK; x.font = "italic 26px Didot, serif"; x.textAlign = "left"; x.fillText("pico às " + G.peak + (G.bpm ? " · " + G.bpm : "") + " · " + G.lat + "  " + G.lon, rx + 40, ly + 242);
  /* escala */
  var sx = 210, sy = ly + 292, m500 = 500 * s; for (k = 0; k < 8; k++) { x.fillStyle = k % 2 ? PAP : INK; x.fillRect(sx + k * m500 / 4, sy, m500 / 4, 12); } x.strokeStyle = INK; x.lineWidth = 1.4; x.strokeRect(sx, sy, m500 * 2, 12);
  x.fillStyle = INK; x.font = "22px Didot, serif"; ["0", "250", "500", "750", "1 km"].forEach(function (t, i) { x.fillText(t, sx + i * m500 / 2 - 6, sy + 42); });
  x.font = "italic 22px Didot, serif"; x.fillText(M.BL.length.toLocaleString("pt-BR") + " prédios, " + D.r.length.toLocaleString("pt-BR") + " ruas, " + D.tr.length.toLocaleString("pt-BR") + " árvores, relevo até " + M.max + " m · dados abertos do OpenStreetMap", 720, sy + 12); x.fillText("o traço em volta é a noite inteira, um risco por minuto; o vermelho é o seu set", 720, sy + 44);
  x.textAlign = "right"; x.font = "84px 'Snell Roundhand', 'Brush Script MT', cursive"; x.fillText(v13cap(G.me), 2280, 3312); x.textAlign = "left"; x.font = "italic 26px Didot, serif"; x.fillText("nº " + G.n + " · gravado pelo Volta aos Palcos", 210, 3304);
}

/* ================= B · LONGA EXPOSIÇÃO ================= */
function v13B(x, M, G, NT) {
  var K = V13K, D = M.D, rnd = K.rnd, cx = 1240, cy = 1330, s = .66, T = function (a, b) { return [cx + a * s, cy + b * s]; }, W = 2480, H = 3472, PL = K.placer(); K.sd(23);
  var bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#04060f"); bg.addColorStop(.55, "#080c1c"); bg.addColorStop(1, "#020203"); x.fillStyle = bg; x.fillRect(0, 0, W, H);
  /* brilho da cidade pela densidade de prédios */
  (function () { var d = document.createElement("canvas"); d.width = W * x.canvas.width / W; d.height = H * x.canvas.width / W; var dc = d.getContext("2d"); dc.setTransform(x.getTransform()); dc.fillStyle = "rgba(255,150,60,.06)"; M.BL.forEach(function (b) { var v = T(b.mx, b.my); dc.fillRect(v[0] - 8, v[1] - 8, 16, 16); }); K.glow(x, d, 90, .9); d.width = 1; })();
  var L = K.layer(x); L.globalCompositeOperation = "lighter"; L.lineCap = "round"; L.lineJoin = "round";
  K.contours(L, M, T, M.max > 60 ? 5 : 2.5, function (lv) { L.strokeStyle = "rgba(70,110,255," + (lv % 10 ? .045 : .1) + ")"; L.lineWidth = 1.1; }, 240);
  L.strokeStyle = "rgba(120,140,220,.14)"; L.lineWidth = .7; K.bldDo(L, M, T, null, function () { L.stroke(); });
  M.BL.forEach(function (b) { var n = Math.min(60, Math.round(b.ar / 60 * (b.h / 10))); for (var k = 0; k < n; k++) { if (rnd() > .42) continue; var i = Math.floor(rnd() * (b.p.length / 2)) * 2, j = (i + 2) % b.p.length, u = rnd(), v = rnd() * .8, px = b.p[i] + (b.p[j] - b.p[i]) * u, py = b.p[i + 1] + (b.p[j + 1] - b.p[i + 1]) * u, q = T(px + (b.mx - px) * v, py + (b.my - py) * v), c = rnd();
      L.fillStyle = c < .72 ? "rgba(255,196,120,.5)" : c < .9 ? "rgba(255,240,210,.6)" : "rgba(150,210,255,.6)"; L.fillRect(q[0], q[1], 1.4, 1.4); } });
  D.r.filter(function (r) { return r[0] == -1; }).forEach(function (r) { K.poly(L, r[3], T); L.strokeStyle = "rgba(80,200,255,.2)"; L.lineWidth = .9; L.setLineDash([1, 4]); L.stroke(); }); L.setLineDash([]);
  var ST = { 0: ["rgba(90,140,255,.14)", .9], 1: ["rgba(100,165,255,.26)", 1.4], 2: ["rgba(255,170,70,.34)", 2.4], 3: ["rgba(255,190,110,.5)", 3.6], 4: ["rgba(255,225,180,.75)", 5.2] };
  [0, 1, 2, 3, 4].forEach(function (c) { D.r.forEach(function (r) { if (r[0] != c) return; K.poly(L, r[3], T); L.strokeStyle = ST[c][0]; L.lineWidth = ST[c][1]; L.stroke(); if (c >= 3) { L.strokeStyle = "rgba(255,255,255,.45)"; L.lineWidth = ST[c][1] * .3; L.stroke(); } }); });
  /* rastros de carro: branco indo, vermelho voltando */
  D.r.forEach(function (r) { if (r[0] < 2) return; var p = r[3]; for (var side = -1; side <= 1; side += 2) { L.beginPath(); for (var i = 0; i < p.length; i += 2) { var j = Math.min(p.length - 2, i + 2), k = Math.max(0, i - 2), dx = p[j] - p[k], dy = p[j + 1] - p[k + 1], n = Math.hypot(dx, dy) || 1, o = side * (r[0] >= 3 ? 6 : 3.5) / s, q = T(p[i] - dy / n * o, p[i + 1] + dx / n * o); i ? L.lineTo(q[0], q[1]) : L.moveTo(q[0], q[1]); }
      L.strokeStyle = side < 0 ? "rgba(255,250,235," + (r[0] >= 3 ? .35 : .18) + ")" : "rgba(255,40,30," + (r[0] >= 3 ? .38 : .2) + ")"; L.lineWidth = r[0] >= 3 ? 1.4 : .9; L.setLineDash([20 + rnd() * 60, 10 + rnd() * 40]); L.stroke(); } }); L.setLineDash([]);
  D.rl.forEach(function (p) { K.poly(L, p, T); L.strokeStyle = "rgba(255,70,170,.55)"; L.lineWidth = 2.2; L.stroke(); });
  D.tr.forEach(function (q) { var v = T(q[0], q[1]); L.fillStyle = "rgba(60,255,150,.2)"; L.beginPath(); L.arc(v[0], v[1], 2.4, 0, 7); L.fill(); });
  D.lm.forEach(function (q) { var v = T(q[0], q[1]); L.fillStyle = "rgba(255,214,150,.75)"; L.beginPath(); L.arc(v[0], v[1], 1.8, 0, 7); L.fill(); });
  D.bs.forEach(function (q) { var v = T(q[0], q[1]); L.fillStyle = "rgba(90,230,255,.8)"; L.fillRect(v[0] - 1.6, v[1] - 1.6, 3.2, 3.2); });
  K.maskWater(L, M, s, cx, cy, true);
  K.glow(x, L.canvas, 60, .85); K.glow(x, L.canvas, 18, .75); K.glow(x, L.canvas, 4, .6); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "lighter"; x.drawImage(L.canvas, 0, 0); x.restore();
  /* água escura com os reflexos da margem */
  var Wt = K.layer(x); Wt.fillStyle = "rgba(2,3,8,.95)"; Wt.fillRect(0, 0, W, H); var lc = L.canvas, ld = L.getImageData(0, 0, lc.width, lc.height).data, zz = lc.width / W; Wt.globalCompositeOperation = "lighter";
  for (var k = 0; k < 26000; k++) { var X = rnd() * W, Y = rnd() * H, i = (Math.floor(Y * zz) * lc.width + Math.floor(X * zz)) * 4; if (ld[i + 3] < 40) continue; var len = 40 + rnd() * 170, an = 1.5708 + (rnd() - .5) * .06, g = Wt.createLinearGradient(X, Y, X + Math.cos(an) * len, Y + Math.sin(an) * len); g.addColorStop(0, "rgba(" + ld[i] + "," + ld[i + 1] + "," + ld[i + 2] + ",.2)"); g.addColorStop(1, "rgba(0,0,0,0)"); Wt.strokeStyle = g; Wt.lineWidth = 1.1; Wt.beginPath(); Wt.moveTo(X, Y); Wt.lineTo(X + Math.cos(an) * len, Y + Math.sin(an) * len); Wt.stroke(); }
  ld = null; for (k = 0; k < 5000; k++) { Wt.fillStyle = "rgba(110,140,255," + rnd() * .06 + ")"; Wt.fillRect(rnd() * W, rnd() * H, 16 + rnd() * 60, 1); } L.canvas.width = 1;
  K.maskWater(Wt, M, s, cx, cy); K.put(x, Wt);
  K.shorePath(x, M, T); x.strokeStyle = "rgba(140,170,255,.3)"; x.lineWidth = 1.6; x.stroke(); D.pi.forEach(function (p) { K.poly(x, p, T); x.strokeStyle = "rgba(255,220,170,.6)"; x.lineWidth = 2; x.stroke(); });
  /* vinheta: o mapa some nas bordas como foto de lente */
  var vg = x.createRadialGradient(cx, cy, 2050 * s, cx, cy, 2480 * s); vg.addColorStop(0, "rgba(3,4,10,0)"); vg.addColorStop(1, "rgba(3,4,10,1)"); x.fillStyle = vg; x.fillRect(0, 0, W, H);
  var fd = x.createLinearGradient(0, 2150, 0, 2620); fd.addColorStop(0, "rgba(2,2,3,0)"); fd.addColorStop(1, "rgba(2,2,3,1)"); x.fillStyle = fd; x.fillRect(0, 2150, W, H - 2150);
  /* o set: anel de luz em volta da casa (com um véu escuro atrás pra destacar) */
  var vx = cx, vy = cy, N = NT.N, ang = function (t) { return t / N * Math.PI * 2 - Math.PI / 2; }, RI = 540; PL.add([vx - 40, vy - 40, vx + 140, vy + 70]);
  (function () { var d = K.layer(x); d.strokeStyle = "rgba(2,3,10,.8)"; d.lineWidth = 260; d.beginPath(); d.arc(vx, vy, 600, 0, 7); d.stroke(); K.glow(x, d.canvas, 50, 1, "source-over"); d.canvas.width = 1; })();
  var gr = function () { var g = x.createConicGradient(-Math.PI / 2, vx, vy), f = function (t) { return Math.max(0, Math.min(1, t / N)); }; g.addColorStop(0, "rgba(90,140,255,.45)"); g.addColorStop(f(NT.s), "rgba(130,100,255,.5)"); g.addColorStop(f(NT.s + 8), "rgba(255,40,170,.9)"); g.addColorStop(f(NT.pk), "rgba(255,240,255,1)"); g.addColorStop(f(NT.e), "rgba(255,60,120,.9)"); g.addColorStop(Math.min(1, f(NT.e + 8)), "rgba(90,140,255,.45)"); g.addColorStop(1, "rgba(90,140,255,.45)"); return g; };
  var RL = K.layer(x); RL.globalCompositeOperation = "lighter"; for (var pass = 0; pass < 12; pass++) { RL.beginPath(); for (var t = 0; t <= N; t++) { var a = ang(t), e = NT.EN[Math.min(N - 1, t)], r = RI + e * 110 + (pass - 6) * (2 + e * 7); t ? RL.lineTo(vx + Math.cos(a) * r, vy + Math.sin(a) * r) : RL.moveTo(vx + Math.cos(a) * r, vy + Math.sin(a) * r); } RL.strokeStyle = (function () { var g = RL.createConicGradient(-Math.PI / 2, vx, vy), f = function (t) { return Math.max(0, Math.min(1, t / N)); }; g.addColorStop(0, "rgba(90,140,255,.45)"); g.addColorStop(f(NT.s), "rgba(130,100,255,.5)"); g.addColorStop(f(NT.s + 8), "rgba(255,40,170,.9)"); g.addColorStop(f(NT.pk), "rgba(255,240,255,1)"); g.addColorStop(f(NT.e), "rgba(255,60,120,.9)"); g.addColorStop(Math.min(1, f(NT.e + 8)), "rgba(90,140,255,.45)"); g.addColorStop(1, "rgba(90,140,255,.45)"); return g; })(); RL.lineWidth = 1.2; RL.stroke(); }
  K.glow(x, RL.canvas, 30, 1); K.glow(x, RL.canvas, 8, .8); K.put(x, RL, "lighter");
  /* horas e nomes do line-up */
  for (var hm = Math.ceil(NT.NA / 60) * 60; hm <= NT.NA + N; hm += 60) { a = ang(hm - NT.NA); x.strokeStyle = "rgba(255,255,255,.55)"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(vx + Math.cos(a) * 690, vy + Math.sin(a) * 690); x.lineTo(vx + Math.cos(a) * 730, vy + Math.sin(a) * 730); x.stroke(); if (hm < NT.NA + N - 5) { x.font = "400 22px Menlo, monospace"; x.fillStyle = "rgba(255,255,255,.6)"; x.textAlign = "center"; x.fillText(String(Math.floor(hm / 60) % 24).padStart(2, "0") + "h", vx + Math.cos(a) * 762, vy + Math.sin(a) * 762 + 8); PL.add([vx + Math.cos(a) * 762 - 30, vy + Math.sin(a) * 762 - 20, vx + Math.cos(a) * 762 + 30, vy + Math.sin(a) * 762 + 14]); } }
  G.lu.forEach(function (q) { var a0 = ang(NT.tmin(q.a)), a1 = ang(NT.tmin(q.b) || N), me = !!q.me, bottom = Math.sin((a0 + a1) / 2) > .2; if (a1 - a0 < .08) return; x.fillStyle = me ? "#ff7ad0" : "rgba(210,225,255,.85)"; var nm = v13luName(q, G);
    for (var fs = 24; fs >= 15; fs -= 3) { x.font = (me ? "700 " : "500 ") + fs + "px Menlo, monospace"; var pts = []; for (var k = 0; k <= 60; k++) { var aa = bottom ? a1 - (a1 - a0) * k / 60 : a0 + (a1 - a0) * k / 60, r = bottom ? 452 : 470; pts.push([vx + Math.cos(aa) * r, vy + Math.sin(aa) * r]); } if (K.onPath(x, nm, pts, fs, PL, "rgba(4,6,15,.8)", 4)) break; } });
  /* pico */
  (function () { var a = ang(NT.pk), r = RI + NT.EN[Math.min(N - 1, Math.round(NT.pk))] * 110, X = vx + Math.cos(a) * r, Y = vy + Math.sin(a) * r, g = x.createRadialGradient(X, Y, 0, X, Y, 180); x.globalCompositeOperation = "lighter"; g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(.12, "rgba(255,120,220,.5)"); g.addColorStop(1, "rgba(255,0,120,0)"); x.fillStyle = g; x.fillRect(X - 180, Y - 180, 360, 360);
    x.strokeStyle = "rgba(255,255,255,.45)"; x.lineWidth = 1.6; x.beginPath(); x.moveTo(X - 260, Y); x.lineTo(X + 260, Y); x.moveTo(X, Y - 140); x.lineTo(X, Y + 140); x.stroke(); x.globalCompositeOperation = "source-over";
    var tx = "PICO · " + G.peak + (G.bpm ? " · " + G.bpm.replace(" BPM", "") + " BPM" : ""); x.font = "500 32px Menlo, monospace"; var tw = x.measureText(tx).width, left = Math.cos(a) > 0 ? X + 70 : X - 70 - tw; left = Math.max(130, Math.min(W - 130 - tw, left)); x.fillStyle = "#fff"; x.textAlign = "left"; x.fillText(tx, left, Y - 40); PL.add([left - 6, Y - 76, left + tw + 6, Y - 26]); })();
  (function () { var g = x.createRadialGradient(vx, vy, 0, vx, vy, 100); x.globalCompositeOperation = "lighter"; g.addColorStop(0, "#fff"); g.addColorStop(.2, "rgba(255,80,200,.6)"); g.addColorStop(1, "rgba(255,0,150,0)"); x.fillStyle = g; x.fillRect(vx - 100, vy - 100, 200, 200); x.globalCompositeOperation = "source-over"; })();
  x.font = "500 22px Menlo, monospace"; x.fillStyle = "#fff"; x.textAlign = "left"; x.fillText(G.venue.toUpperCase().slice(0, 24), vx + 28, vy + 50);
  /* nomes: avenidas e bairros */
  x.fillStyle = "rgba(200,220,255,.78)"; D.pl.slice().sort(function (a, b) { return b[3] - a[3]; }).forEach(function (q) { var v = T(q[1], q[2]); if (v[0] < 160 || v[0] > W - 160 || v[1] < 320 || v[1] > 2150 || Math.hypot(q[1], q[2]) > 2100) return; var t = q[0].toUpperCase(), fs = q[3] == 2 ? 26 : 20; x.font = "300 " + fs + "px Menlo, monospace"; var w = K.spacedW(x, t, 6), b = [v[0] - w / 2 - 8, v[1] - fs - 6, v[0] + w / 2 + 8, v[1] + 10]; if (PL.hit(b)) return; PL.add(b);
    x.shadowColor = "rgba(120,160,255,.9)"; x.shadowBlur = 14 * x.canvas.width / W; x.textAlign = "center"; K.spaced(x, t, v[0], v[1], 6); x.shadowBlur = 0; });
  x.fillStyle = "rgba(255,235,210,.6)"; x.font = "500 15px Menlo, monospace"; M.named.forEach(function (o) { if (o[2] < 2) return; var pp = o[1][0][1], pts = [], best = []; for (var i = 0; i < pp.length; i++) { var v = T(pp[i][0], pp[i][1]); if (v[1] < 2150 && Math.hypot(pp[i][0], pp[i][1]) < 2150) pts.push([v[0], v[1] - 7]); else { if (pts.length > best.length) best = pts; pts = []; } } if (pts.length > best.length) best = pts;
    if (best.length > 1) { var tw = x.measureText(o[0]).width * 1.1, acc = 0, mid = [], tot = 0; for (i = 1; i < best.length; i++) tot += Math.hypot(best[i][0] - best[i - 1][0], best[i][1] - best[i - 1][1]); for (i = 0; i < best.length; i++) { if (i) acc += Math.hypot(best[i][0] - best[i - 1][0], best[i][1] - best[i - 1][1]); if (Math.abs(acc - tot / 2) < tw * .7) mid.push(best[i]); } K.onPath(x, o[0].toUpperCase(), mid.length > 1 ? mid : best, 15, PL, null); } });
  /* título */
  var words = G.city.toUpperCase().split(" "), l1 = G.city.toUpperCase(), l2 = ""; if (words.length > 1) { var best = 1e9; for (var i2 = 1; i2 < words.length; i2++) { var a1 = words.slice(0, i2).join(" "), b1 = words.slice(i2).join(" "), dif = Math.abs(a1.length - b1.length); if (dif < best) { best = dif; l1 = a1; l2 = b1; } } }
  x.font = "800 330px Futura, 'Avenir Next', sans-serif"; var fsT = Math.min(330, 330 * 2000 / Math.max(K.spacedW(x, l1, 8), K.spacedW(x, l2 || "A", 8))), ty = l2 ? 2930 : 2800; x.font = "800 " + fsT + "px Futura, 'Avenir Next', sans-serif"; x.textAlign = "center";
  var TL = K.layer(x); TL.font = x.font; TL.textAlign = "center"; TL.globalCompositeOperation = "lighter"; [["rgba(255,0,90,.8)", -7], ["rgba(0,180,255,.8)", 7], ["rgba(255,255,255,.92)", 0]].forEach(function (cd) { TL.fillStyle = cd[0]; if (l2) { K.spaced(TL, l1, W / 2 + cd[1], ty - fsT * .91, 8); K.spaced(TL, l2, W / 2 + cd[1], ty, 8); } else K.spaced(TL, l1, W / 2 + cd[1], ty, 8); });
  K.glow(x, TL.canvas, 30, .5); K.put(x, TL, "lighter");
  /* faixa da noite em barrinhas */
  var lx = 240, lw = W - 480, ly = ty + 130; for (t = 0; t < N; t += 2) { var me = t >= NT.s && t < NT.e, hg = 6 + NT.EN[t] * 60; x.fillStyle = me ? "#ff5ac4" : "rgba(255,255,255,.28)"; x.fillRect(lx + t / N * lw, ly - hg, lw / N * 1.3, hg); }
  var lastX = -999; G.lu.forEach(function (q) { var a = NT.tmin(q.a) / N, me = !!q.me, X = lx + a * lw; if (X - lastX < 150 && !me) return; lastX = X; x.fillStyle = me ? "#fff" : "rgba(255,255,255,.55)"; x.font = (me ? "700 " : "400 ") + "28px Menlo, monospace"; x.textAlign = "left"; x.fillText(q.a, X, ly + 48); x.font = (me ? "700 " : "400 ") + "22px Menlo, monospace"; x.fillText(v13luName(q, G).replace(/^.*· /, "").slice(0, 14), X, ly + 84); x.fillStyle = "rgba(255,255,255,.25)"; x.fillRect(X, ly + 8, 1.5, 90); });
  x.fillStyle = "rgba(255,255,255,.62)"; x.font = "400 28px Menlo, monospace"; x.textAlign = "left"; x.fillText((G.ev.toUpperCase().slice(0, 34)) + "  ·  " + G.dshort.replace(/ · /g, "."), 240, 250); x.textAlign = "right"; x.fillText(G.lat + "  " + G.lon, W - 240, 250);
  x.font = "400 21px Menlo, monospace"; x.fillStyle = "rgba(255,255,255,.4)"; x.textAlign = "center"; x.fillText(D.r.length.toLocaleString("pt-BR") + " ruas viram luz · " + M.BL.length.toLocaleString("pt-BR") + " prédios com janela acesa · o anel é a noite inteira, mais largo quando a pista subiu", W / 2, H - 150);
  x.font = "400 70px 'Snell Roundhand', 'Brush Script MT', cursive"; x.fillStyle = "rgba(255,255,255,.78)"; x.textAlign = "right"; x.fillText(v13cap(G.me), W - 240, 380);
  K.grain(x, 14);
}

/* ================= C · MAQUETE (a cidade em pé, iluminada pelo seu set) ================= */
function v13C(x, M, G, NT) {
  var K = V13K, D = M.D, rnd = K.rnd, W = 2480, H = 3472, BG = "#0d0c0b"; K.sd(31); K.paper(x, BG, 9, 1);
  var ROT = -.62, CR = Math.cos(ROT), SR = Math.sin(ROT), HALF = 1750, SC = 1650 / 4900 * 1.25 * 2300 / HALF, EX = 6, OX = 1240, OY = 1930, TILT = .5, Z = x.canvas.width / W;
  var P3 = function (mx, my, z) { var rx = mx * CR - my * SR, ry = mx * SR + my * CR; return [OX + rx * SC, OY + ry * SC * TILT - z * SC * EX * .9]; };
  var inBlk = function (mx, my) { return Math.abs(mx) <= HALF && Math.abs(my) <= HALF; }, depth = function (mx, my) { return mx * SR + my * CR; }, ZE = function (mx, my) { return M.water(mx, my) ? -1.5 : M.elev(mx, my); };
  /* sombras: a luz sai da casa, lá em cima; cada prédio joga sombra pra longe dela */
  var SG = 700, sk = SG / (2 * HALF), HL = 120, Sh = document.createElement("canvas"); Sh.width = Sh.height = SG; var sx = Sh.getContext("2d"); sx.fillStyle = "#000";
  var gp = function (a, b) { return [(a + HALF) * sk, (b + HALF) * sk]; };
  M.BL.forEach(function (b) { if (!inBlk(b.mx, b.my) || b.h < 3) return; var hh = Math.min(b.h, HL * .8), f = hh / (HL - hh), p = b.p; sx.beginPath(); for (var i = 0; i + 3 < p.length; i += 2) { var A = [p[i], p[i + 1]], C = [p[i + 2], p[i + 3]], A2 = [A[0] * (1 + f), A[1] * (1 + f)], C2 = [C[0] * (1 + f), C[1] * (1 + f)], q = [gp(A[0], A[1]), gp(C[0], C[1]), gp(C2[0], C2[1]), gp(A2[0], A2[1])];
      var ar = 0; for (var k = 0; k < 4; k++) { var n2 = q[(k + 1) % 4]; ar += q[k][0] * n2[1] - n2[0] * q[k][1]; } if (ar < 0) q.reverse(); sx.moveTo(q[0][0], q[0][1]); sx.lineTo(q[1][0], q[1][1]); sx.lineTo(q[2][0], q[2][1]); sx.lineTo(q[3][0], q[3][1]); sx.closePath(); } sx.fill("nonzero"); });
  var sd = sx.getImageData(0, 0, SG, SG).data; Sh.width = 1;
  var light = function (mx, my) { var X = Math.round((mx + HALF) * sk), Y = Math.round((my + HALF) * sk), s = X >= 0 && Y >= 0 && X < SG && Y < SG ? sd[(Y * SG + X) * 4 + 3] / 255 : 0, d = Math.hypot(mx, my); return (.34 + .66 / (1 + Math.pow(d / 950, 2))) * (1 - .6 * s); };
  var SF = x.createLinearGradient(0, 900, 0, 2700); SF.addColorStop(0, "#ff3d8b"); SF.addColorStop(.5, "#ff7a2f"); SF.addColorStop(1, "#ffd23a");
  var N = 230, vmin = -HALF * 1.42, vmax = HALF * 1.42, rowOf = function (v) { return Math.max(0, Math.min(N - 1, Math.round((v - vmin) / (vmax - vmin) * (N - 1)))); };
  var bR = {}, rR = {}, tR = {}, push = function (o, k, v) { (o[k] = o[k] || []).push(v); };
  M.BL.forEach(function (b) { if (inBlk(b.mx, b.my)) push(bR, rowOf(depth(b.mx, b.my)), b); });
  D.r.forEach(function (r) { if (r[0] < 0) return; var p = r[3]; for (var i = 0; i + 3 < p.length; i += 2) { if (!inBlk(p[i], p[i + 1]) || !inBlk(p[i + 2], p[i + 3])) continue; push(rR, rowOf(depth((p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2)), [r[0], p[i], p[i + 1], p[i + 2], p[i + 3]]); } });
  D.tr.forEach(function (q) { if (inBlk(q[0], q[1])) push(tR, rowOf(depth(q[0], q[1])), q); });
  x.lineJoin = "round"; x.lineCap = "round"; var BKT = 7;
  for (var k = 0; k < N; k++) { var fog = .5 + .5 * k / (N - 1), v = vmin + k / (N - 1) * (vmax - vmin), pts = [];
    for (var u = vmin; u <= vmax; u += 9) { var mx = u * CR + v * SR, my = -u * SR + v * CR; if (!inBlk(mx, my)) { if (pts.length && pts[pts.length - 1]) pts.push(null); continue; } var wat = M.water(mx, my), q = P3(mx, my, wat ? -1.5 : M.elev(mx, my)); pts.push([q[0], q[1], wat, light(mx, my)]); }
    var seg = [], flush = function () { if (seg.length > 1) { x.beginPath(); x.moveTo(seg[0][0], seg[0][1]); seg.forEach(function (p) { x.lineTo(p[0], p[1]); }); x.lineTo(seg[seg.length - 1][0], H); x.lineTo(seg[0][0], H); x.closePath(); x.fillStyle = BG; x.fill();
        var bk = []; for (var b = 0; b < BKT; b++) bk.push([]); var wt = [];
        for (var i = 1; i < seg.length; i++) { var p0 = seg[i - 1], p1 = seg[i]; if (p0[2] && p1[2]) wt.push(p0, p1); else bk[Math.min(BKT - 1, Math.floor((p0[3] + p1[3]) / 2 * BKT))].push(p0, p1); }
        x.strokeStyle = SF; x.lineWidth = 1.5; bk.forEach(function (L, b) { if (!L.length) return; x.globalAlpha = (.12 + .88 * Math.pow((b + .5) / BKT, .8)) * fog; x.beginPath(); for (var i = 0; i < L.length; i += 2) { x.moveTo(L[i][0], L[i][1]); x.lineTo(L[i + 1][0], L[i + 1][1]); } x.stroke(); }); x.globalAlpha = 1;
        for (i = 0; i < wt.length; i += 2) { var l2 = (wt[i][3] + wt[i + 1][3]) / 2; x.strokeStyle = "rgba(120,170,255," + ((.18 + .55 * l2) * (.5 + .5 * Math.abs(Math.sin(i * .37 + k))) * fog) + ")"; x.lineWidth = .9; x.beginPath(); x.moveTo(wt[i][0], wt[i][1]); x.lineTo(wt[i + 1][0], wt[i + 1][1]); x.stroke(); } } seg = []; };
    pts.forEach(function (p) { if (!p) flush(); else seg.push(p); }); flush();
    (rR[k] || []).forEach(function (r) { var l = light((r[1] + r[3]) / 2, (r[2] + r[4]) / 2), c = r[0], a = P3(r[1], r[2], ZE(r[1], r[2]) + .3), b = P3(r[3], r[4], ZE(r[3], r[4]) + .3); x.strokeStyle = "rgba(255,240,215," + ((c >= 3 ? .45 : c == 2 ? .3 : .16) + (c >= 3 ? .5 : .5) * l) * fog + ")"; x.lineWidth = c >= 3 ? 2.2 : c == 2 ? 1.4 : .8; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); });
    (tR[k] || []).forEach(function (q) { var p = P3(q[0], q[1], M.elev(q[0], q[1])), l = light(q[0], q[1]); x.strokeStyle = "rgba(120,255,170," + (.25 + .5 * l) * fog + ")"; x.lineWidth = 1; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[0], p[1] - 7); x.stroke(); x.fillStyle = "rgba(90,230,150," + (.3 + .5 * l) * fog + ")"; x.beginPath(); x.arc(p[0], p[1] - 9, 3, 0, 7); x.fill(); });
    (bR[k] || []).sort(function (p, q) { return depth(p.mx, p.my) - depth(q.mx, q.my); }).forEach(function (b) { var ps = []; for (var i = 0; i < b.p.length; i += 2) ps.push([b.p[i], b.p[i + 1]]); var zb = M.elev(b.mx, b.my), hz = b.h / EX * 1.2, base = ps.map(function (q) { return P3(q[0], q[1], zb); }), top = ps.map(function (q) { return P3(q[0], q[1], zb + hz); }), tall = b.h >= 22, lb = light(b.mx, b.my), dv = Math.hypot(b.mx, b.my) || 1;
      for (i = 0; i < ps.length - 1; i++) { var fx = ps[i + 1][0] - ps[i][0], fy = ps[i + 1][1] - ps[i][1], fl = Math.hypot(fx, fy) || 1, nx = b.sg * fy / fl, ny = -b.sg * fx / fl; if (depth(nx, ny) <= 0) continue; /* só as faces viradas pra frente */
        var lam = Math.max(0, -(nx * b.mx + ny * b.my) / dv), li = lam * lb; x.beginPath(); x.moveTo(base[i][0], base[i][1]); x.lineTo(base[i + 1][0], base[i + 1][1]); x.lineTo(top[i + 1][0], top[i + 1][1]); x.lineTo(top[i][0], top[i][1]); x.closePath();
        x.fillStyle = "rgb(" + Math.round(16 + 120 * li) + "," + Math.round(13 + 62 * li) + "," + Math.round(11 + 30 * li) + ")"; x.fill(); x.strokeStyle = "rgba(255,240,225," + ((tall ? .35 : .18) + .6 * lb) * fog + ")"; x.lineWidth = tall ? .9 : .6; x.stroke();
        if (tall) { var fls = Math.floor(b.h / 3.1), cols = Math.max(1, Math.floor(fl / 4)); for (var f = 1; f < fls; f++) for (var cI = 0; cI < cols; cI++) { if (rnd() > .16) continue; var tt = (f + .3) / fls, uu = (cI + .5) / cols, X0 = base[i][0] + (base[i + 1][0] - base[i][0]) * uu, Y0 = base[i][1] + (base[i + 1][1] - base[i][1]) * uu, X1 = top[i][0] + (top[i + 1][0] - top[i][0]) * uu, Y1 = top[i][1] + (top[i + 1][1] - top[i][1]) * uu, cc = rnd();
            x.fillStyle = cc < .7 ? "rgba(255,206,120,.85)" : cc < .9 ? "rgba(255,244,220,.85)" : "rgba(150,210,255,.85)"; x.fillRect(X0 + (X1 - X0) * tt - .8, Y0 + (Y1 - Y0) * tt - .8, 1.6, 1.4); } } }
      x.beginPath(); top.forEach(function (p, i) { i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }); x.closePath(); x.fillStyle = "rgb(" + Math.round(14 + 40 * lb) + "," + Math.round(12 + 24 * lb) + "," + Math.round(11 + 12 * lb) + ")"; x.fill(); x.strokeStyle = "rgba(255,244,230," + ((tall ? .5 : .25) + .5 * lb) * fog + ")"; x.lineWidth = tall ? 1.2 : .7; x.stroke(); });
  }
  /* paredes do recorte com estratos e régua de km */
  var C4 = [[-HALF, -HALF], [HALF, -HALF], [HALF, HALF], [-HALF, HALF]], pr = C4.map(function (c) { return P3(c[0], c[1], 0); }), lo = 0; pr.forEach(function (p, i) { if (p[1] > pr[lo][1]) lo = i; });
  [[(lo + 3) % 4, lo], [lo, (lo + 1) % 4]].forEach(function (ab) { var A = C4[ab[0]], B = C4[ab[1]], top = []; for (var t = 0; t <= 1.0001; t += .005) { var mx = A[0] + (B[0] - A[0]) * t, my = A[1] + (B[1] - A[1]) * t; top.push(P3(mx, my, ZE(mx, my))); }
    var DP = 170; x.beginPath(); top.forEach(function (p, i) { i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }); for (var i = top.length - 1; i >= 0; i--) x.lineTo(top[i][0], top[i][1] + DP); x.closePath(); x.fillStyle = "#15110e"; x.fill();
    for (var d = 6; d < DP; d += 6) { x.beginPath(); top.forEach(function (p, i) { var yy = p[1] + d + Math.sin(i * .21 + d * .7) * 1.6 + Math.sin(i * .05 + d) * 2.5; i ? x.lineTo(p[0], yy) : x.moveTo(p[0], yy); }); x.strokeStyle = "rgba(255," + (140 + d / 2 | 0) + ",60," + (.38 - d / DP * .32) + ")"; x.lineWidth = d % 30 == 0 ? 1.4 : .7; x.stroke(); }
    for (var q = 0; q < 500; q++) { var ii = Math.floor(rnd() * top.length); x.fillStyle = "rgba(255,180,90," + rnd() * .3 + ")"; x.beginPath(); x.arc(top[ii][0], top[ii][1] + 10 + rnd() * (DP - 20), rnd() * 2.2, 0, 7); x.fill(); }
    x.beginPath(); top.forEach(function (p, i) { i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }); x.strokeStyle = "#ffd23a"; x.lineWidth = 3; x.stroke(); x.strokeStyle = "rgba(255,210,58,.6)"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(top[0][0], top[0][1]); x.lineTo(top[0][0], top[0][1] + DP); x.lineTo(top[top.length - 1][0], top[top.length - 1][1] + DP); x.lineTo(top[top.length - 1][0], top[top.length - 1][1]); x.stroke();
    var km = HALF * 2 / 1000; for (var kk = 0; kk <= km + .001; kk += .5) { var t2 = kk / km, X = top[0][0] + (top[top.length - 1][0] - top[0][0]) * t2, Y = top[0][1] + DP + (top[top.length - 1][1] - top[0][1]) * t2; x.strokeStyle = "rgba(255,210,58,.7)"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(X, Y); x.lineTo(X, Y + (kk % 1 ? 10 : 20)); x.stroke(); if (kk % 1 == 0) { x.fillStyle = "rgba(255,210,58,.8)"; x.font = "500 20px Menlo, monospace"; x.textAlign = "center"; x.fillText(kk + " km", X, Y + 44); } } });
  /* o set: coroa de luz em volta da casa · dentro é o seu set, fora a noite inteira */
  var PL = K.placer(), zb = M.elev(0, 0), B0 = P3(0, 0, zb), bx = B0[0], by = B0[1], NN = NT.N;
  (function () { var GL = K.layer(x); GL.globalCompositeOperation = "lighter"; var pool = GL.createRadialGradient(bx, by, 0, bx, by, 520); pool.addColorStop(0, "rgba(255,120,190,.5)"); pool.addColorStop(.4, "rgba(255,90,60,.16)"); pool.addColorStop(1, "rgba(255,60,40,0)"); GL.save(); GL.translate(bx, by); GL.scale(1, TILT); GL.translate(-bx, -by); GL.fillStyle = pool; GL.fillRect(bx - 520, by - 520, 1040, 1040); GL.restore();
    var g = GL.createLinearGradient(0, by, 0, by - 640); g.addColorStop(0, "#ff3d8b"); g.addColorStop(1, "#fff1a8");
    var ring = function (t0, t1, r, col, w, hm, front) { for (var t = t0; t < t1; t += 2) { var e = NT.EN[Math.min(NN - 1, t)], a = (t - t0) / (t1 - t0) * Math.PI * 2 - Math.PI / 2; if ((Math.sin(a) > 0) != front) continue; var X = bx + Math.cos(a) * r, Y = by + Math.sin(a) * r * TILT, hg = 20 + e * e * hm; GL.strokeStyle = col; GL.globalAlpha = front ? .95 : .55; GL.lineWidth = w; GL.beginPath(); GL.moveTo(X, Y); GL.lineTo(X, Y - hg); GL.stroke(); } GL.globalAlpha = 1; };
    GL.strokeStyle = "rgba(255,255,255,.5)"; GL.lineWidth = 1; [330, 230].forEach(function (r) { GL.beginPath(); GL.ellipse(bx, by, r, r * TILT, 0, 0, 7); GL.stroke(); });
    ring(0, NN, 330, "rgba(255,200,150,.6)", 2, 120, false); ring(NT.s, Math.max(NT.s + 10, NT.e), 230, g, 8, 380, false); ring(0, NN, 330, "rgba(255,200,150,.6)", 2, 120, true); ring(NT.s, Math.max(NT.s + 10, NT.e), 230, g, 8, 380, true);
    GL.fillStyle = "#fff"; GL.beginPath(); GL.arc(bx, by, 9, 0, 7); GL.fill(); K.glow(x, GL.canvas, 40, .9); K.glow(x, GL.canvas, 10, .6); K.put(x, GL, "lighter"); })();
  PL.add([bx - 340, by - 430, bx + 340, by + 180]);
  x.strokeStyle = "#fff"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(bx + 600, by - 700); x.lineTo(bx + 260, by - 340); x.stroke(); var lx0 = Math.min(bx + 610, W - 760);
  x.fillStyle = "#fff"; x.font = "italic 44px 'Bradley Hand', 'Noteworthy', cursive"; x.textAlign = "left"; x.fillText("a luz do seu set em volta da casa,", lx0, by - 760); x.fillText("um risco a cada 2 minutos", lx0, by - 710); x.font = "500 28px Menlo, monospace"; x.fillText(NT.me.a + " → " + NT.me.b + " · pico " + G.peak + (G.bpm ? " · " + G.bpm : ""), lx0, by - 660);
  x.fillStyle = "rgba(255,220,180,.75)"; x.font = "400 22px Menlo, monospace"; x.fillText("anel de fora: a noite inteira · as sombras saem da casa", lx0, by - 620); PL.add([lx0 - 10, by - 800, lx0 + 760, by - 600]);
  /* etiquetas flutuando, sem encavalar */
  var tag = function (txt, mx, my, hs, big) { if (!inBlk(mx, my)) return; var p = P3(mx, my, ZE(mx, my)); x.font = big ? "600 22px Menlo, monospace" : "400 17px Menlo, monospace"; var w = x.measureText(txt).width;
    for (var hi = 0; hi < hs.length; hi++) { var Y2 = p[1] - hs[hi], b = [p[0] - 6, Y2 - (big ? 28 : 23), p[0] + w + 12, Y2 + 8]; if (PL.hit(b)) continue; PL.add(b); x.strokeStyle = "rgba(255,240,220,.55)"; x.lineWidth = 1; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[0], Y2); x.stroke(); x.fillStyle = "#fff"; x.beginPath(); x.arc(p[0], p[1], 3, 0, 7); x.fill();
      x.fillStyle = "rgba(13,12,11,.85)"; x.fillRect(p[0] - 4, Y2 - (big ? 26 : 21), w + 14, big ? 34 : 28); x.fillStyle = big ? "#ffd23a" : "rgba(255,240,220,.85)"; x.textAlign = "left"; x.fillText(txt, p[0] + 3, Y2 - 2); return; } };
  D.pl.slice().sort(function (a, b) { return b[3] - a[3]; }).forEach(function (q) { tag(q[0].toUpperCase(), q[1], q[2], [110, 150, 190, 230, 70], 1); }); D.at.filter(function (q) { return (q[3] || 0) >= 1 && q[0].length < 34; }).sort(function (a, b) { return b[3] - a[3] || Math.hypot(a[1], a[2]) - Math.hypot(b[1], b[2]); }).slice(0, 10).forEach(function (q) { tag(q[0].replace(/ \(.*\)/, ""), q[1], q[2], [70, 110, 150, 190], 0); });
  /* título */
  var words = G.city.toUpperCase(), sp = words.split(" "), l1 = words, l2 = ""; if (sp.length > 1) { l1 = sp[0]; l2 = sp.slice(1).join(" "); if (l1.length < 4 && sp.length > 2) { l1 = sp.slice(0, 2).join(" "); l2 = sp.slice(2).join(" "); } }
  var TG = x.createLinearGradient(0, 260, 0, 700); TG.addColorStop(0, "#ff3d8b"); TG.addColorStop(.5, "#ff7a2f"); TG.addColorStop(1, "#ffd23a"); x.fillStyle = TG; x.textAlign = "center";
  var f1 = K.fit(x, l1, "bold #px Futura, 'Avenir Next', sans-serif", 300, 2000, 22); K.spaced(x, l1, W / 2, 500, 22 * f1 / 300); if (l2) { var f2 = K.fit(x, l2, "bold #px Futura, 'Avenir Next', sans-serif", 150, 2000, 60); K.spaced(x, l2, W / 2, 670, 60 * f2 / 150); }
  x.fillStyle = "rgba(255,240,220,.75)"; x.font = "500 30px Menlo, monospace"; var ev = (G.ev.toUpperCase() + "  ·  " + G.dlong.toUpperCase()); while (x.measureText(ev).width > 2000 && ev.length > 20) ev = ev.slice(0, -2); x.fillText(ev, W / 2, 770);
  x.textAlign = "left"; x.font = "500 25px Menlo, monospace"; x.fillStyle = "rgba(255,240,220,.6)"; var fy = 3010, nB = M.BL.filter(function (b) { return inBlk(b.mx, b.my); }).length, km2 = (HALF * 2 / 1000).toFixed(1).replace(".", ",");
  ["RECORTE  " + km2 + " × " + km2 + " KM DO CHÃO REAL", "RELEVO   0 A " + M.max + " M · EXAGERADO " + EX + "×", "PRÉDIOS  " + nB.toLocaleString("pt-BR") + " · ALTURA DO MAPA OU ESTIMADA", "RUAS     " + D.r.length.toLocaleString("pt-BR") + " · ÁRVORES " + D.tr.length.toLocaleString("pt-BR"), "LUZ      SAI DA CASA, DO SEU SET"].forEach(function (t, i) { x.fillText(t, 220, fy + i * 42); });
  x.textAlign = "right"; G.lu.slice(0, 6).forEach(function (q, i) { var me = !!q.me; x.fillStyle = me ? "#ffd23a" : "rgba(255,240,220,.6)"; x.font = (me ? "700 " : "500 ") + "25px Menlo, monospace"; x.fillText(q.a + "–" + q.b + "  " + v13luName(q, G).slice(0, 22), W - 220, fy + i * 42); });
  x.fillStyle = "rgba(255,240,220,.85)"; x.font = "80px 'Bradley Hand', 'Noteworthy', cursive"; x.textAlign = "right"; x.fillText(v13cap(G.me), W - 220, H - 150); x.textAlign = "left"; x.font = "500 24px Menlo, monospace"; x.fillStyle = "rgba(255,240,220,.5)"; x.fillText("Nº " + G.n + " · VOLTA AOS PALCOS", 220, H - 160);
  K.grain(x, 9);
}

/* ================= entrada única ================= */
function v13render(cv, P) { var x = cv.getContext("2d", { willReadFrequently: true }), Z = cv.width / 2480; x.setTransform(Z, 0, 0, Z, 0, 0); var NT = v13night(P.G);
  ({ carta: v13A, luz: v13B, maquete: v13C })[P.st](x, P.M, P.G, NT); x.setTransform(1, 0, 0, 1, 0, 0); }

/* ================= ligação com o Pôster do set ================= */
function v13dms(v, pos, neg) { var a = Math.abs(v), d = Math.floor(a), m = Math.floor((a - d) * 60), s = Math.round(((a - d) * 60 - m) * 60); return d + "°" + String(m).padStart(2, "0") + "′" + String(s).padStart(2, "0") + "″" + (v < 0 ? neg : pos); }
function v13gig(g, inf, w) {
  var lu = []; try { lu = g.lu ? v11luParse(g.lu, g, S.cfg.name) : []; } catch (e) { lu = []; } lu = lu.filter(function (q) { return q.a && q.b; });
  if (!lu.some(function (q) { return q.me; })) lu.push({ n: "VOCÊ", a: inf.a, b: inf.b, me: true }); lu.sort(function (a, b) { return v12min(a.a) - v12min(b.a); });
  var dt = new Date(g.at.slice(0, 10) + "T12:00:00"), DW = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"], MO = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  return { city: inf.city, ev: inf.ev, venue: inf.venue, dshort: inf.dshort, dlong: DW[dt.getDay()] + ", " + dt.getDate() + " de " + MO[dt.getMonth()] + " de " + dt.getFullYear(), n: inf.n, me: inf.me || "Eu", peak: inf.peak, bpm: inf.bpm, agua: inf.agua, lu: lu, lat: v13dms(w[0], "N", "S"), lon: v13dms(w[1], "L", "O") };
}
async function v13data(g) {
  var inf = v12info(g), w = await v12where(g, inf); if (!w) throw new Error("lugar"); var key = w[0].toFixed(3) + "," + w[1].toFixed(3), M = V13.mem[key];
  if (!M) { v12st("baixando a altitude…"); var el = await v12elev(w[0], w[1]), D = await v13osm(w[0], w[1], v12st); v12st("montando o mapa…"); await new Promise(function (r) { setTimeout(r, 20); }); M = v13prep(D, el); V13.mem = {}; V13.mem[key] = M; }
  v12st("desenhando o quadro…"); return { v13: 1, st: V13.st, M: M, G: v13gig(g, inf, w), g: inf };
}
(function () {
  if (typeof V12A == "undefined") return;
  var r0 = V12A.render; V12A.render = function (cv, D, pal) { if (D && D.v13) { D.G.agua = V12.agua || ""; D.G.me = V12.sign || S.cfg.name || D.G.me; return v13render(cv, D); } return r0(cv, D, pal); };
  var d0 = v12data; v12data = async function (g) { if (V12.mode != "foto" && V13.st && V13.st != "relevo") return v13data(g); return d0(g); };
  var u0 = v12ui; v12ui = function () { u0.apply(this, arguments); v13patch(); };
})();
var V13HINT = { relevo: "A altura de cada linha vem do chão de verdade da cidade da gig. Precisa de internet só na primeira vez.",
  carta: "Gravura de carta antiga: cada prédio, rua com nome, árvore, praça e curva de nível da cidade da gig, com o line-up escrito em volta.",
  luz: "Foto de longa exposição: a cidade acesa, rastros de carro nas avenidas e o anel de luz do set em volta da casa.",
  maquete: "Maquete da cidade em pé com o relevo real, iluminada pelo seu set: as sombras saem da casa onde você tocou." };
function v13patch() {
  if (!V13.st) V13.st = (S.cfg && S.cfg.v13st) || "relevo"; var box = document.querySelector(".v12"); if (!box || V12.mode == "foto") return; var seg = box.querySelector(".v12seg"); if (!seg || box.querySelector(".v13st")) return;
  seg.insertAdjacentHTML("afterend", '<div class="v11cap">Estilo do quadro</div><div class="v13st">' + Object.keys(V13ST).map(function (k) { return '<button type="button" class="v13b' + (V13.st == k ? " on" : "") + '" onclick="v13set(\'' + k + '\')"><img src="exemplos/estilo-' + k + '.jpg" alt="" loading="lazy"><span>' + V13ST[k] + "</span></button>"; }).join("") + "</div>");
  var h = box.querySelector(".v12hint"); if (h) h.textContent = V13HINT[V13.st] + (V13.st != "relevo" ? " Na primeira vez baixa o mapa inteiro do lugar (pode levar 1 minuto); depois fica guardado." : "");
  if (V13.st != "relevo") { var p = box.querySelector(".v12pals"); if (p) { p.style.display = "none"; if (p.previousElementSibling) p.previousElementSibling.style.display = "none"; } }
}
function v13set(k) { if (V13.st == k) return; V13.st = k; try { S.cfg.v13st = k; save(); } catch (e) { } V12.last = null; var b = $("v12dl"); if (b) b.disabled = true; v12ui(); v12soon(1); }
