/* ================= V15 · TEMA "LINHAS" no app inteiro (05/12/2026, aprovado pelo Nickolas) =================
   Ajustes › Aparência ganha "Tema": Linhas (padrão: preto, branco e o traço dos widgets) ou Clássico (o visual antigo, com cor e fundo).
   No Linhas o radar do Painel vira o globo em linhas dentro do jog (mesmo desenho do mapa de Gigs). */
V5OPT = Object.assign({ tema: ["Tema", [["linhas", "Linhas (preto e branco)"], ["classico", "Clássico (cor e fundo)"]]] }, V5OPT);
V5DEF.tema = "linhas";
function v15on() { return v5u("tema") == "linhas"; }
try { v5apply(); } catch (e) { document.body.setAttribute("data-utema", v5u("tema")); }
var _rdraw15 = rdraw;
rdraw = function (t) { if (!v15on()) return _rdraw15(t); var c = $("rdc"); if (!c || !c.isConnected) return; var d = Math.min(window.__rdmax || 2, window.devicePixelRatio || 1), W = Math.round(c.clientWidth * d), H = Math.round(c.clientHeight * d); if (!W || !H) return; if (c.width != W || c.height != H) { c.width = W; c.height = H; }
  var x = c.getContext("2d"), P = RD.pins, Rj = Math.min(W * .36, H * .44), R = Rj / 1.37, cx = W - Rj * 1.06, cy = H * .53;
  var clo = 0, cla = 0; if (P.length) { var sx = 0, sy = 0, sz = 0; P.forEach(function (p) { sx += Math.cos(p.la) * Math.cos(p.lo); sy += Math.cos(p.la) * Math.sin(p.lo); sz += Math.sin(p.la); }); clo = Math.atan2(sy, sx); cla = Math.atan2(sz, Math.hypot(sx, sy)); }
  var lo = P.length ? clo + Math.sin(t / 7000) * .75 : t / 9000, la = P.length ? Math.max(-.9, Math.min(.9, cla)) : .35, V = { sa: Math.sin(la), ca: Math.cos(la), lo: lo };
  x.clearRect(0, 0, W, H); v14jog(x, cx, cy, R, d, { rot: -lo * .5 }); v14globe(x, W, H, R, cx, cy, V, d, { Z: 1 });
  P.forEach(function (p, n) { var dl = p.lo - lo, cd = Math.cos(dl), z = V.sa * Math.sin(p.la) + V.ca * Math.cos(p.la) * cd; if (z < .05) return; var X = cx + R * Math.cos(p.la) * Math.sin(dl), Y = cy - R * (V.ca * Math.sin(p.la) - V.sa * Math.cos(p.la) * cd); v14pin(x, d, X, Y, (p.k > 1 ? 8 : 5.5) * d, p.k > 1 ? p.k : "", false, t, ((t / 1500) + n * .37) % 1); glab(x, d, p.n, X, Y + 18 * d, .85, "center"); }); };
