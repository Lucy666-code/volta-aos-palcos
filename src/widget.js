// Volta aos Palcos · widget do iPhone (app Scriptable, grátis na App Store)
// Mostra o MESMO Radar de festas do Painel do app: o app desenha o radar em 4 momentos da animação
// e guarda no seu Google Drive; aqui cada atualização mostra um quadro diferente (o globo balança,
// a varredura gira e os cometas andam pelas rotas). Por cima: contagem, próxima parada, tarefas e cachê.
// 1ª vez: rode este script dentro do Scriptable e cole o código do app (Ajustes › Widget do iPhone › Copiar código).
// Versão __VER__

const APP = "https://lucy666-code.github.io/volta-aos-palcos/";
const WORKER = "https://volta-aos-palcos-login.whosazzura666.workers.dev";
const ORIGIN = "https://lucy666-code.github.io";
const KC = "vp-widget-code";
const FM = FileManager.local();
const DIR = FM.documentsDirectory();
const CACHE = FM.joinPath(DIR, "vp-widget-cache.json");
const IMGMETA = FM.joinPath(DIR, "vp-w-meta.json");
const imgPath = k => FM.joinPath(DIR, "vp-g-" + k + ".png");
const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const CITIES_S = "__CITIES__";
const RINGS_S = "__RINGS__";
const RAD = Math.PI / 180;

/* ================= configuração (1ª vez) ================= */
async function aviso(t, m) { const a = new Alert(); a.title = t; a.message = m; a.addAction("OK"); await a.presentAlert(); }
function readCode(v) { try { const o = JSON.parse(Data.fromBase64String(String(v).slice(4)).toRawString()); return o && o.rt ? o : null; } catch (e) { return null; } }
async function setup(force) {
  if (!force && Keychain.contains(KC)) return true;
  const a = new Alert();
  a.title = "Widget do Volta aos Palcos";
  a.message = "No app: Ajustes › Google, sincronização e widget › Copiar código. Depois cole aqui.";
  const pb = Pasteboard.paste() || "";
  a.addTextField("Cole o código aqui", pb.indexOf("VP1:") === 0 ? pb : "");
  a.addAction("Salvar");
  a.addCancelAction("Cancelar");
  if ((await a.presentAlert()) < 0) return false;
  const v = (a.textFieldValue(0) || "").trim();
  if (v.indexOf("VP1:") !== 0 || !readCode(v)) { await aviso("Código inválido", "Copie de novo no app e cole aqui."); return false; }
  Keychain.set(KC, v);
  [CACHE, IMGMETA].forEach(f => { if (FM.fileExists(f)) FM.remove(f); });
  return true;
}

/* ================= dados ================= */
async function token(c) {
  const r = new Request(WORKER + "/refresh");
  r.method = "POST"; r.timeoutInterval = 8;
  r.headers = { "Content-Type": "text/plain", "Origin": ORIGIN };
  r.body = JSON.stringify({ rt: c.rt });
  const j = await r.loadJSON();
  if (!j || !j.access_token) throw new Error(j && j.error === "invalid_grant" ? "login" : j && j.error === "forbidden" ? "origem" : "rede");
  return j.access_token;
}
async function api(url, tk) {
  const r = new Request(url); r.timeoutInterval = 10;
  r.headers = { Authorization: "Bearer " + tk };
  const j = await r.loadJSON();
  if (j && j.error && j.error.code) throw new Error(j.error.code == 401 ? "login" : "rede");
  return j;
}
function readJ(f) { try { return FM.fileExists(f) ? JSON.parse(FM.readString(f)) : null; } catch (e) { return null; } }
/* resumo pequeno dos dados (o widget tem pouca memória) */
function slim(S, G) {
  const td = today(), cfg = S.cfg || {};
  return {
    cfg: { gig: cfg.gig || "", place: cfg.place || "", ac: cfg.ac || "" },
    gigs: (S.gigs || []).filter(g => g.at).map(g => ({ title: g.title, at: g.at, loc: g.loc })),
    tasks: (S.tasks || []).filter(t => !t.done && t.due && t.due <= td).map(t => ({ title: t.title, due: t.due, tm: t.tm })),
    pay: (S.pay || []).filter(p => p.st !== "Recebido").map(p => ({ val: p.val, sinal: p.sinal, st: p.st, date: p.date })),
    ct: (S.contacts || []).filter(x => x.next && x.next <= td).length,
    po: (S.posts || []).filter(x => x.date === td && x.st !== "Postado").length,
    G: G
  };
}
let TK = null, FILES = [];
async function load() {
  if (!Keychain.contains(KC)) throw new Error("setup");
  const c = readCode(Keychain.get(KC)); if (!c) throw new Error("setup");
  TK = await token(c);
  const L = await api("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&pageSize=100&fields=files(id,name,modifiedTime)&q=" + encodeURIComponent("name='volta-aos-palcos-dados.json' or name contains 'volta-aos-palcos-g-'"), TK);
  FILES = L.files || [];
  const fd = FILES.filter(f => f.name === "volta-aos-palcos-dados.json")[0];
  if (!fd) throw new Error("sync");
  let d = await api("https://www.googleapis.com/drive/v3/files/" + fd.id + "?alt=media", TK);
  let G = (readJ(CACHE) || {}).G || [];
  if (Date.now() - T0 < 7000) try {
    const a = new Date(), b = new Date(Date.now() + 200 * 864e5);
    const E = await api("https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&maxResults=40&fields=items(summary,start,location)&q=GIG&timeMin=" + encodeURIComponent(a.toISOString()) + "&timeMax=" + encodeURIComponent(b.toISOString()), TK);
    G = (E.items || []).filter(e => /\bgig\b/i.test(e.summary || "") && e.start && e.start.dateTime)
      .map(e => ({ t: (e.summary || "").replace(/\bgig\b/ig, "").replace(/\s+/g, " ").trim() || "Gig", at: loc(new Date(e.start.dateTime)), loc: e.location || "" }));
  } catch (e) { }
  const sm = slim(d, G); d = null;
  sm.t = Date.now();
  try { FM.writeString(CACHE, JSON.stringify(sm)); } catch (e) { }
  return sm;
}
/* globo do radar (desenhado pelo app): só o quadro de agora; guarda cópia e só baixa de novo se o app gerou outro */
async function getImg() {
  const k = Math.floor(Date.now() / (15 * 60e3)) % 4, nm = "volta-aos-palcos-g-" + k + ".png", p = imgPath(k), meta = readJ(IMGMETA) || {};
  const f = FILES.filter(x => x.name === nm)[0];
  if (f && TK && meta[nm] !== f.modifiedTime && Date.now() - T0 < 13000) {
    try { const r = new Request("https://www.googleapis.com/drive/v3/files/" + f.id + "?alt=media"); r.headers = { Authorization: "Bearer " + TK }; r.timeoutInterval = 8; const im = await r.loadImage(); FM.writeImage(p, im); meta[nm] = f.modifiedTime; FM.writeString(IMGMETA, JSON.stringify(meta)); return im; } catch (e) { }
  }
  if (FM.fileExists(p)) return FM.readImage(p);
  for (let j = 0; j < 4; j++) { const q = imgPath(j); if (FM.fileExists(q)) return FM.readImage(q); }
  return null;
}

/* ================= contas (mesmas regras do app) ================= */
const pad = n => String(n).padStart(2, "0");
function loc(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes()); }
function today() { return loc(new Date()).slice(0, 10); }
function dleft(at) { return Math.max(0, Math.round((new Date(at.slice(0, 10) + "T12:00") - new Date(today() + "T12:00")) / 864e5)); }
function brl(v) { return "R$ " + Math.round(+v || 0).toLocaleString("pt-BR"); }
function dia(at) { const d = new Date(at); return d.getDate() + " " + MES[d.getMonth()]; }
function limpa(t, ge) {
  let s = String(t || "").trim();
  if (ge) { const k = ge.k || [nz(ge.n)]; const m = s.match(/^(.*?)\s*[\/\-–·,|]\s*([^\/\-–·,|]+)$/); if (m && k.indexOf(nz(m[2]).trim()) >= 0) s = m[1].trim(); }
  return s || String(t || "");
}
function nz(t) { return String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
let CT = null;
function look(t) {
  t = nz(t); if (!t) return null;
  if (!CT) CT = CITIES_S.split("|").map(x => { const p = x.split(";"), n = p[0].split("/"); return { n: n[0], k: n.map(nz), la: +p[1], lo: +p[2], co: p[3] || "" }; });
  let b = null, bl = 0;
  CT.forEach(c => c.k.forEach(k => { const i = t.indexOf(k); if (i < 0 || k.length <= bl) return; const a = i === 0 || !/[a-z]/.test(t.charAt(i - 1)), z = i + k.length >= t.length || !/[a-z]/.test(t.charAt(i + k.length)); if (a && z) { b = c; bl = k.length; } }));
  return b;
}
function compute(D) {
  const S = D || {}, now = loc(new Date()), td = today(), seen = {}, cfg = S.cfg || {};
  let all = (S.gigs || []).filter(g => g.at).map(g => ({ t: g.title || "Gig", at: g.at.slice(0, 16), loc: g.loc || "" }));
  all.forEach(g => seen[g.at] = 1);
  (D.G || []).forEach(g => { if (!seen[g.at]) all.push(g); });
  if (cfg.gig && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(cfg.gig)) all.push({ t: cfg.place || "Volta aos palcos", at: cfg.gig.slice(0, 16), loc: cfg.place || "" });
  all.forEach(g => { g.ge = look(g.loc) || look(g.t); g.t = limpa(g.t, g.ge); });
  all.sort((a, b) => a.at < b.at ? -1 : 1);
  const gigs = all.filter(g => g.at >= now), co = {};
  gigs.forEach(g => { if (g.ge) co[g.ge.co] = 1; });
  const tasks = (S.tasks || []).filter(t => !t.done && t.due && t.due <= td).sort((a, b) => (a.due + (a.tm || "")) < (b.due + (b.tm || "")) ? -1 : 1);
  let pend = 0, lateP = 0;
  (S.pay || []).forEach(p => { if (p.st === "Recebido") return; const v = Math.max(0, +p.val || 0), s = Math.min(v, Math.max(0, +p.sinal || 0)); pend += v - s; if (p.date && p.date < td) lateP += v - s; });
  return { ct: S.ct || 0, po: S.po || 0, gigs, next: gigs[0] || null, nf: gigs.filter(g => g.ge).length, np: Object.keys(co).length, tasks, late: tasks.filter(t => t.due < td).length, pend, lateP, ac: /^#[0-9a-f]{6}$/i.test(cfg.ac || "") ? cfg.ac : "#3dff8f" };
}

/* ================= texto (mesmo estilo do card do Painel) ================= */
const WH = new Color("#ffffff"), MU = new Color("#ffffff", 0.58), MU2 = new Color("#ffffff", 0.38), RED = new Color("#ff6b6b");
function T(st, s, size, color, kind) {
  const t = st.addText(String(s));
  t.font = kind === "mono" ? Font.boldMonospacedSystemFont(size) : kind === "h" ? Font.heavySystemFont(size) : kind === "b" ? Font.boldSystemFont(size) : Font.mediumSystemFont(size);
  t.textColor = color;
  return t;
}
function hora(at) { const d = new Date(at); return pad(d.getHours()) + "h" + (d.getMinutes() ? pad(d.getMinutes()) : ""); }
function semana(at) { const d = new Date(at); return DIAS[d.getDay()]; }
/* contagem grande: "103 DIAS", "AMANHÃ", "HOJE" com relógio */
function big(st, c, size) {
  const A = new Color(c.ac);
  if (!c.next) { T(st, "SEM GIG", size * 0.7, WH, "h"); return; }
  const n = dleft(c.next.at), r = st.addStack(); r.bottomAlignContent();
  if (n === 0) {
    T(r, "HOJE", size, WH, "h");
    if (new Date(c.next.at) > new Date()) { r.addSpacer(6); const d = r.addDate(new Date(c.next.at)); d.applyTimerStyle(); d.font = Font.boldMonospacedSystemFont(size * 0.42); d.textColor = A; }
  } else if (n === 1) T(r, "AMANHÃ", size * 0.82, WH, "h");
  else { const a = T(r, String(n), size, WH, "h"); a.lineLimit = 1; r.addSpacer(5); const b = T(r, "DIAS", size * 0.36, MU, "mono"); }
}
/* linha com nome da gig e quando/onde */
function gigLines(st, c, nameSize, maxLines) {
  if (!c.next) { T(st, "Crie a próxima no app", nameSize * 0.85, MU); return; }
  const a = T(st, c.next.t, nameSize, WH, "b"); a.lineLimit = maxLines; a.minimumScaleFactor = 0.75;
  st.addSpacer(2);
  const b = T(st, semana(c.next.at) + ", " + dia(c.next.at) + " · " + hora(c.next.at) + (c.next.ge ? " · " + c.next.ge.n : ""), nameSize * 0.74, MU); b.lineLimit = 1; b.minimumScaleFactor = 0.75;
}
/* resumo do dia em chips */
function chips(st, c, max) {
  const L = [];
  if (c.tasks.length) L.push([(c.late ? "⚠ " : "✓ ") + c.tasks.length + " tarefa" + (c.tasks.length > 1 ? "s" : ""), c.late ? RED : WH]);
  if (c.lateP) L.push([brl(c.lateP) + " atrasado", RED]); else if (c.pend) L.push([brl(c.pend) + " a receber", WH]);
  if (c.ct) L.push([c.ct + " contato" + (c.ct > 1 ? "s" : ""), WH]);
  if (c.po) L.push([c.po + " post" + (c.po > 1 ? "s" : "") + " hoje", WH]);
  if (!L.length) L.push(["✓ dia livre", MU]);
  const r = st.addStack(); r.centerAlignContent(); r.spacing = 5;
  L.slice(0, max).forEach(x => { const b = r.addStack(); b.setPadding(3, 7, 3, 7); b.cornerRadius = 8; b.backgroundColor = new Color("#ffffff", 0.1); const t = T(b, x[0], 10, x[1], "b"); t.lineLimit = 1; t.minimumScaleFactor = 0.8; });
}
function parada(st, c, big_) { gigLines(st, c, big_ ? 16 : 14, 2); }
function famH(f) { const w = Device.screenSize().width, T_ = w >= 430 ? [170, 382] : w >= 414 ? [169, 379] : w >= 390 ? [158, 354] : w >= 375 ? [148, 324] : [141, 311]; return f === "large" ? T_[1] : T_[0]; }
function bgCard(w) { const g = new LinearGradient(); g.colors = [new Color("#1c1c20"), new Color("#0c0c0e")]; g.locations = [0, 1]; w.backgroundGradient = g; }
function header(st) { T(st, "◉ RADAR DE FESTAS", 9, MU, "mono"); }

function ring(n) {
  const S = 128, ctx = new DrawContext(); ctx.size = new Size(S, S); ctx.opaque = false; ctx.respectScreenScale = false;
  const cx = S / 2, r = S / 2 - 9, lw = 9, p = n == null ? 0 : Math.max(0.04, 1 - Math.min(n, 120) / 120);
  ctx.setStrokeColor(new Color("#ffffff", 0.28)); ctx.setLineWidth(lw); ctx.strokeEllipse(new Rect(cx - r, cx - r, r * 2, r * 2));
  const path = new Path(), N = Math.max(2, Math.round(80 * p));
  for (let i = 0; i <= N; i++) { const a = -Math.PI / 2 + (Math.PI * 2 * p) * i / N, pt = new Point(cx + r * Math.cos(a), cx + r * Math.sin(a)); if (i) path.addLine(pt); else path.move(pt); }
  ctx.addPath(path); ctx.setStrokeColor(new Color("#ffffff", 1)); ctx.setLineWidth(lw); ctx.strokePath();
  const big = n == null ? "--" : n === 0 ? "HOJE" : String(n), fs = big.length >= 4 ? 30 : big.length === 3 ? 38 : 46;
  ctx.setTextAlignedCenter(); ctx.setTextColor(new Color("#ffffff", 1)); ctx.setFont(Font.heavySystemFont(fs)); ctx.drawTextInRect(big, new Rect(0, cx - fs * 0.62 - 6, S, fs + 8));
  if (n !== 0) { ctx.setFont(Font.boldMonospacedSystemFont(15)); ctx.setTextColor(new Color("#ffffff", 0.8)); ctx.drawTextInRect(n === 1 ? "DIA" : "DIAS", new Rect(0, cx + fs * 0.38, S, 20)); }
  return ctx.getImage();
}
/* ===== mapa com zoom na cidade da gig (Tela Bloqueada): desenhado aqui mesmo, linhas e pontos brancos ===== */
let RG = null;
function rings() {
  if (RG) return RG;
  RG = RINGS_S.split("|").map(l => { const a = l.split(","); let x = +a[0], y = +a[1]; const o = []; for (let i = 0; ;) { o.push(y / 4 * RAD, x / 4 * RAD); i += 2; if (i >= a.length) break; x += +a[i]; y += +a[i + 1]; } return o; });
  return RG;
}
function zoomMap(S, c, label, deg) {
  const ctx = new DrawContext(); ctx.size = new Size(S, S); ctx.opaque = false; ctx.respectScreenScale = false;
  const g0 = c && c.next && c.next.ge ? c.next.ge : { la: -23.55, lo: -46.63, n: "" };
  const la0 = g0.la * RAD, lo0 = g0.lo * RAD, sa = Math.sin(la0), ca = Math.cos(la0), H = S / 2, Rc = H - 2, span = (deg || 15) * RAD, R = Rc / Math.sin(Math.min(span, Math.PI / 2)), W = S / 144, full = span >= 80 * RAD;
  const P = (la, lo) => { const cl = Math.cos(la), dl = lo - lo0, cd = Math.cos(dl); return { x: H + R * cl * Math.sin(dl), y: H - R * (ca * Math.sin(la) - sa * cl * cd), z: sa * Math.sin(la) + ca * cl * cd }; };
  const inC = (p, m) => p.z > 0 && Math.hypot(p.x - H, p.y - H) < Rc - (m || 0);
  const stroke = (pts, col, lw) => { const path = new Path(); let pen = false, any = false; pts.forEach(p => { if (inC(p, 0.5)) { if (pen) path.addLine(new Point(p.x, p.y)); else path.move(new Point(p.x, p.y)); pen = true; any = true; } else pen = false; }); if (any) { ctx.addPath(path); ctx.setStrokeColor(col); ctx.setLineWidth(lw); ctx.strokePath(); } };
  // grade a cada 5°
  const gs = full ? 30 : deg > 25 ? 10 : 5, ext = full ? 180 : deg * 1.8, L0 = Math.round(g0.lo / gs) * gs, A0 = Math.round(g0.la / gs) * gs, gc = new Color("#ffffff", 0.16), ls = full ? 3 : 1;
  for (let lo = L0 - ext; lo <= L0 + ext; lo += gs) { const pts = []; for (let la = Math.max(-88, A0 - ext); la <= Math.min(88, A0 + ext); la += ls) pts.push(P(la * RAD, lo * RAD)); stroke(pts, gc, 1 * W); }
  for (let la = Math.max(-80, A0 - ext); la <= Math.min(80, A0 + ext); la += gs) { const pts = []; for (let lo = L0 - ext; lo <= L0 + ext; lo += ls) pts.push(P(la * RAD, lo * RAD)); stroke(pts, gc, 1 * W); }
  // continentes perto: contorno + pontinhos por dentro
  const polys = [];
  rings().forEach(A => {
    let near = false; for (let j = 0; j < A.length; j += 2) { const cosd = sa * Math.sin(A[j]) + ca * Math.cos(A[j]) * Math.cos(A[j + 1] - lo0); if (cosd > Math.cos(span * 1.8)) { near = true; break; } }
    if (!near) return;
    const all_ = [], pts = []; for (let j = 0; j < A.length; j += 2) { const p = P(A[j], A[j + 1]); all_.push(p); if (p.z > 0) pts.push(p); }
    if (pts.length < 3) return;
    if (full) { stroke(all_.concat([all_[0]]), new Color("#ffffff", 0.9), 1.2 * W); return; }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; pts.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
    polys.push({ pts, x0, x1, y0, y1 });
  });
  const inside = (x, y, q) => { if (x < q.x0 || x > q.x1 || y < q.y0 || y > q.y1) return false; let o = false; const P_ = q.pts; for (let i = 0, j = P_.length - 1; i < P_.length; j = i++) { const a = P_[i], b = P_[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) o = !o; } return o; };
  const st = S / (deg > 25 ? 42 : 30), dc = new Color("#ffffff", 0.62);
  for (let y = st / 2; y < S; y += st) for (let x = st / 2; x < S; x += st) {
    if (Math.hypot(x - H, y - H) > Rc - st * 0.6) continue;
    if (polys.some(q => inside(x, y, q))) { ctx.setFillColor(dc); ctx.fillEllipse(new Rect(x - 1.15 * W, y - 1.15 * W, 2.3 * W, 2.3 * W)); }
  }
  polys.forEach(q => stroke(q.pts.concat([q.pts[0]]), new Color("#ffffff", 0.85), 1.3 * W));
  // outras gigs perto: rota e pontos
  if (c && c.gigs) {
    const vis = c.gigs.filter(g => g.ge).slice(0, 5).map(g => P(g.ge.la * RAD, g.ge.lo * RAD));
    for (let i = 0; i + 1 < vis.length; i++) { const a = vis[i], b = vis[i + 1], seg = []; for (let k = 0; k <= 20; k++) seg.push({ x: a.x + (b.x - a.x) * k / 20, y: a.y + (b.y - a.y) * k / 20, z: 1 }); for (let k = 0; k < 20; k += 2) stroke([seg[k], seg[k + 1]], new Color("#ffffff", 0.7), 1.2 * W); }
    vis.slice(1).forEach(p => { if (inC(p, 4)) { ctx.setFillColor(new Color("#ffffff", 1)); ctx.fillEllipse(new Rect(p.x - 2.6 * W, p.y - 2.6 * W, 5.2 * W, 5.2 * W)); } });
  }
  // a cidade da próxima gig no centro, com ondas de radar
  [[20, 0.22], [14, 0.45], [8.5, 0.85]].forEach(r => { ctx.setStrokeColor(new Color("#ffffff", r[1])); ctx.setLineWidth(1.4 * W); ctx.strokeEllipse(new Rect(H - r[0] * W, H - r[0] * W, r[0] * 2 * W, r[0] * 2 * W)); });
  ctx.setFillColor(new Color("#ffffff", 1)); ctx.fillEllipse(new Rect(H - 4.2 * W, H - 4.2 * W, 8.4 * W, 8.4 * W));
  // borda
  ctx.setStrokeColor(new Color("#ffffff", 0.55)); ctx.setLineWidth(1.6 * W); ctx.strokeEllipse(new Rect(H - Rc, H - Rc, Rc * 2, Rc * 2));
  if (label === "@city" && g0.n) { const fs = 15 * W; ctx.setTextAlignedCenter(); ctx.setFont(Font.boldMonospacedSystemFont(fs)); ctx.setTextColor(new Color("#ffffff", 1)); ctx.drawTextInRect(g0.n.toUpperCase(), new Rect(0, H + 22 * W, S, fs + 6)); label = ""; }
  if (label) { ctx.setTextAlignedCenter(); ctx.setFont(Font.heavySystemFont(19 * W)); ctx.setTextColor(new Color("#ffffff", 1)); ctx.drawTextInRect(label, new Rect(0, S * 0.70, S, 24 * W)); }
  return ctx.getImage();
}
/* ================= WIDGET MÉDIO · painel HUD desenhado inteiro (funciona em todos os modos de cor) ================= */
function famWH(f) {
  const w = Device.screenSize().width;
  const T_ = w >= 430 ? [170, 364, 382] : w >= 414 ? [169, 360, 379] : w >= 390 ? [158, 338, 354] : w >= 375 ? [148, 321, 324] : [141, 292, 311];
  return f === "small" ? [T_[0], T_[0]] : f === "large" ? [T_[1], T_[2]] : [T_[1], T_[0]];
}
function fit(t, maxW, fs, k) { t = String(t || ""); const n = Math.max(3, Math.floor(maxW / (fs * (k || 0.56)))); return t.length > n ? t.slice(0, n - 1).trim() + "…" : t; }
function coord(ge) { if (!ge) return ""; const a = Math.abs(ge.la).toFixed(2) + "°" + (ge.la < 0 ? "S" : "N"), b = Math.abs(ge.lo).toFixed(2) + "°" + (ge.lo < 0 ? "W" : "E"); return a + "  " + b; }
function drawMedium(c, img, W, H) {
  const s = Math.min(3, Device.screenScale ? Device.screenScale() : 3), X = v => v * s;
  const ctx = new DrawContext(); ctx.size = new Size(X(W), X(H)); ctx.opaque = false; ctx.respectScreenScale = false;
  const AC = c.ac || "#3dff8f", wc = a => new Color("#ffffff", a), ac = a => new Color(AC, a);
  const line = (x1, y1, x2, y2, col, lw) => { const p = new Path(); p.move(new Point(X(x1), X(y1))); p.addLine(new Point(X(x2), X(y2))); ctx.addPath(p); ctx.setStrokeColor(col); ctx.setLineWidth(X(lw)); ctx.strokePath(); };
  const circ = (x, y, r, col, fill, lw) => { const R_ = new Rect(X(x - r), X(y - r), X(r * 2), X(r * 2)); if (fill) { ctx.setFillColor(col); ctx.fillEllipse(R_); } else { ctx.setStrokeColor(col); ctx.setLineWidth(X(lw || 1)); ctx.strokeEllipse(R_); } };
  const rrect = (x, y, w, h, r, col, fill, lw) => { const p = new Path(); p.addRoundedRect(new Rect(X(x), X(y), X(w), X(h)), X(r), X(r)); ctx.addPath(p); if (fill) { ctx.setFillColor(col); ctx.fillPath(); } else { ctx.setStrokeColor(col); ctx.setLineWidth(X(lw || 1)); ctx.strokePath(); } };
  const text = (t, x, y, w, fs, font, col, al) => { ctx.setFont(font(X(fs))); ctx.setTextColor(col); if (al === "r") ctx.setTextAlignedRight(); else if (al === "c") ctx.setTextAlignedCenter(); else ctx.setTextAlignedLeft(); ctx.drawTextInRect(String(t), new Rect(X(x), X(y), X(w), X(fs * 1.35))); };
  const MONO = Font.boldMonospacedSystemFont, BOLD = Font.boldSystemFont, HEAVY = Font.heavySystemFont, MED = Font.mediumSystemFont;
  /* ícones desenhados (linha fina, estilo do app) */
  const ICON = {
    cal: (x, y, z, col) => { rrect(x, y + z * 0.15, z, z * 0.85, z * 0.18, col, false, 1.1); line(x, y + z * 0.42, x + z, y + z * 0.42, col, 1.1); line(x + z * 0.3, y, x + z * 0.3, y + z * 0.25, col, 1.1); line(x + z * 0.7, y, x + z * 0.7, y + z * 0.25, col, 1.1); },
    clock: (x, y, z, col) => { circ(x + z / 2, y + z / 2, z / 2, col, false, 1.1); line(x + z / 2, y + z / 2, x + z / 2, y + z * 0.22, col, 1.1); line(x + z / 2, y + z / 2, x + z * 0.72, y + z * 0.6, col, 1.1); },
    pin: (x, y, z, col) => { circ(x + z / 2, y + z * 0.38, z * 0.34, col, false, 1.1); circ(x + z / 2, y + z * 0.38, z * 0.1, col, true); line(x + z * 0.26, y + z * 0.62, x + z / 2, y + z, col, 1.1); line(x + z * 0.74, y + z * 0.62, x + z / 2, y + z, col, 1.1); },
    check: (x, y, z, col) => { rrect(x, y, z, z, z * 0.25, col, false, 1.1); const p = new Path(); p.move(new Point(X(x + z * 0.25), X(y + z * 0.52))); p.addLine(new Point(X(x + z * 0.43), X(y + z * 0.7))); p.addLine(new Point(X(x + z * 0.76), X(y + z * 0.32))); ctx.addPath(p); ctx.setStrokeColor(col); ctx.setLineWidth(X(1.3)); ctx.strokePath(); },
    cash: (x, y, z, col) => { rrect(x, y + z * 0.18, z, z * 0.64, z * 0.12, col, false, 1.1); circ(x + z / 2, y + z / 2, z * 0.15, col, false, 1); },
    radar: (x, y, z, col) => { circ(x + z / 2, y + z / 2, z / 2, col, false, 1); circ(x + z / 2, y + z / 2, z * 0.25, col, false, 1); circ(x + z / 2, y + z / 2, z * 0.08, col, true); line(x + z / 2, y + z / 2, x + z * 0.92, y + z * 0.2, col, 1); }
  };
  /* textura: grade de pontos e cantoneiras do HUD */
  for (let yy = 7; yy < H; yy += 9) for (let xx = 7; xx < W; xx += 9) { ctx.setFillColor(wc(0.06)); ctx.fillEllipse(new Rect(X(xx - 0.45), X(yy - 0.45), X(0.9), X(0.9))); }
  [[7, 7, 1, 1], [W - 7, 7, -1, 1], [7, H - 7, 1, -1], [W - 7, H - 7, -1, -1]].forEach(k => { line(k[0], k[1], k[0] + 10 * k[2], k[1], wc(0.45), 1.1); line(k[0], k[1], k[0], k[1] + 10 * k[3], wc(0.45), 1.1); });
  /* ===== globo instrumentado (lado direito) ===== */
  const gr = H * 0.335, gx = W - gr - 27, gy = H / 2 + 1;
  for (let i = 8; i >= 1; i--) circ(gx, gy, gr * (1 + i * 0.04), ac(0.011), true);
  circ(gx, gy, gr, wc(0.035), true);
  // órbita: metade de trás
  const orb = (front) => { const p = new Path(); let first = true; for (let i = 0; i <= 60; i++) { const a = (front ? 0 : Math.PI) + Math.PI * i / 60, ox = gx + Math.cos(a) * gr * 1.32, oy = gy + Math.sin(a) * gr * 0.34 - Math.cos(a) * gr * 0.1; if (!front && Math.hypot(ox - gx, oy - gy) < gr + 0.5) { first = true; continue; } const pt = new Point(X(ox), X(oy)); if (first) { p.move(pt); first = false; } else p.addLine(pt); } ctx.addPath(p); ctx.setStrokeColor(front ? wc(0.42) : wc(0.14)); ctx.setLineWidth(X(front ? 1.1 : 0.8)); ctx.strokePath(); };
  orb(false);
  if (img) { const k = gr * 2.75; ctx.drawImageInRect(img, new Rect(X(gx - k / 2), X(gy - k / 2), X(k), X(k))); }
  else { const z = zoomMap(300, c, "", 90), k = gr * 2; ctx.drawImageInRect(z, new Rect(X(gx - k / 2), X(gy - k / 2), X(k), X(k))); }
  circ(gx, gy, gr, wc(0.55), false, 1);
  // anel de graduação
  for (let d = 0; d < 360; d += 6) { const a = d * RAD, r1 = gr + 6, r2 = gr + (d % 30 === 0 ? 11 : 8.5); line(gx + Math.cos(a) * r1, gy + Math.sin(a) * r1, gx + Math.cos(a) * r2, gy + Math.sin(a) * r2, wc(d % 30 === 0 ? 0.55 : 0.22), d % 30 === 0 ? 1.1 : 0.8); }
  // mira
  [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(v => line(gx + v[0] * (gr + 14), gy + v[1] * (gr + 14), gx + v[0] * (gr + 19), gy + v[1] * (gr + 19), ac(0.9), 1.4));
  // órbita: metade da frente, com um satélite
  orb(true);
  { const a = 0.35 * Math.PI, ox = gx + Math.cos(a) * gr * 1.32, oy = gy + Math.sin(a) * gr * 0.34 - Math.cos(a) * gr * 0.1; circ(ox, oy, 4, ac(0.25), true); circ(ox, oy, 1.8, wc(1), true); }
  // leituras nos cantos da área do globo
  const RX = W - 12;
  if (c.next && c.next.ge) { const k = coord(c.next.ge).split("  "); text(k[0], RX - 52, H - 27, 52, 6.6, MONO, wc(0.55), "r"); text(k[1], RX - 52, H - 18, 52, 6.6, MONO, wc(0.55), "r"); }
  text(c.gigs.length + (c.gigs.length === 1 ? " GIG" : " GIGS"), RX - 46, 11, 46, 6.8, MONO, wc(0.6), "r"); text("NO RADAR", RX - 46, 20, 46, 6.2, MONO, wc(0.4), "r");
  /* ===== lado esquerdo ===== */
  const x0 = 17, LW = gx - gr - 30 - x0;
  ICON.radar(x0, 13, 9, ac(0.95)); text("RADAR DE FESTAS", x0 + 13, 13.2, LW, 7.8, MONO, wc(0.6));
  const n = c.next ? dleft(c.next.at) : null;
  if (n == null) { text("SEM GIG", x0, 31, LW, 26, HEAVY, wc(1)); }
  else if (n <= 1) { text(n === 0 ? "HOJE" : "AMANHÃ", x0 - 1, 28, LW + 20, n === 0 ? 38 : 30, HEAVY, wc(1)); }
  else {
    const fs = n > 99 ? 40 : 44, nw = String(n).length * fs * 0.6;
    text(String(n), x0 - 1, 24, nw + 10, fs, HEAVY, wc(1));
    text("FALTAM", x0 + nw + 4, 36, 60, 7, MONO, wc(0.5)); text("DIAS", x0 + nw + 3, 45, 60, 12, MONO, ac(1));
  }
  // medidor de LEDs (VU) da contagem: acende conforme a gig chega (120 dias = vazio)
  const segs = 20, gap = 1.6, sw = (LW - gap * (segs - 1)) / segs, lit = n == null ? 0 : Math.max(1, Math.round(segs * (1 - Math.min(n, 120) / 120)));
  for (let i = 0; i < segs; i++) rrect(x0 + i * (sw + gap), 78, sw, 5, 1.2, i < lit ? ac(0.45 + 0.55 * i / segs) : wc(0.13), true);
  // nome da gig + quando + onde
  if (c.next) {
    text(fit(c.next.t, LW + 14, 14, 0.5), x0, 89, LW + 40, 14, BOLD, wc(1));
    ICON.cal(x0, 110, 8.5, wc(0.75)); text(semana(c.next.at) + ", " + dia(c.next.at), x0 + 12, 109.2, 80, 9.5, MED, wc(0.75));
    const tx = x0 + 12 + (semana(c.next.at) + ", " + dia(c.next.at)).length * 5.2 + 8;
    ICON.clock(tx, 110, 8.5, wc(0.75)); text(hora(c.next.at), tx + 12, 109.2, 40, 9.5, MED, wc(0.75));
    ICON.pin(x0, 124, 8.5, wc(0.75)); text(fit(c.next.ge ? c.next.ge.n : c.next.loc || "", LW - 10, 9.5, 0.55), x0 + 12, 123.2, LW, 9.5, MED, wc(0.75));
  } else text("Crie a próxima gig no app", x0, 92, LW + 30, 11, MED, wc(0.7));
  // chips do dia (embaixo): tarefas e cachê
  let cx_ = x0; const chip = (ic, t, warn) => { const w_ = t.length * 4.7 + 22; rrect(cx_, H - 21, w_, 14, 7, warn ? ac(0.0) : wc(0.08), true); rrect(cx_, H - 21, w_, 14, 7, warn ? new Color("#ff6b6b", 0.9) : wc(0.22), false, 0.8); ICON[ic](cx_ + 5, H - 18, 8, warn ? new Color("#ff6b6b", 1) : wc(0.85)); text(t, cx_ + 16, H - 19.6, w_, 8.4, BOLD, warn ? new Color("#ff6b6b", 1) : wc(0.9)); cx_ += w_ + 5; };
  if (c.tasks.length) chip("check", c.tasks.length + " tarefa" + (c.tasks.length > 1 ? "s" : ""), c.late > 0);
  if (c.lateP) chip("cash", brl(c.lateP), true); else if (c.pend) chip("cash", brl(c.pend), false);
  return ctx.getImage();
}
function calUrl(c) { return c && c.next ? "calshow:" + Math.floor((new Date(c.next.at) - Date.UTC(2001, 0, 1)) / 1000) : "calshow:"; }
function build(c, fam, stale, img) {
  const w = new ListWidget();
  w.refreshAfterDate = new Date(Date.now() + 15 * 60e3);
  w.url = calUrl(c);
  if (fam === "accessoryInline") {
    const n = c && c.next ? dleft(c.next.at) : null;
    w.addText(c && c.next ? "◉ " + (n === 0 ? "gig hoje" : n === 1 ? "amanhã" : n + " dias") + " · " + c.next.t + " · " + dia(c.next.at) : "◉ sem gig marcada");
    return w;
  }
  if (fam === "accessoryCircular") {
    w.addAccessoryWidgetBackground = true;
    const n = c && c.next ? dleft(c.next.at) : null, s = w.addStack(); s.addSpacer();
    const v = s.addStack(); v.layoutVertically(); v.addSpacer(); v.addImage(zoomMap(144, c, n == null ? "" : n === 0 ? "HOJE" : n + "d", 90)).imageSize = new Size(70, 70); v.addSpacer(); s.addSpacer();
    return w;
  }
  if (fam === "accessoryRectangular") {
    const n = c && c.next ? dleft(c.next.at) : null, row = w.addStack(); row.centerAlignContent(); row.spacing = 7;
    { const g = row.addImage(zoomMap(150, c, "@city", 32)); g.imageSize = new Size(62, 62); }
    const s = row.addStack(); s.layoutVertically();
    const top = s.addStack(); top.bottomAlignContent();
    if (n == null) { const a = top.addText("SEM GIG"); a.font = Font.heavySystemFont(16); }
    else if (n === 0) { const a = top.addText("HOJE"); a.font = Font.heavySystemFont(18); if (new Date(c.next.at) > new Date()) { top.addSpacer(5); const d = top.addDate(new Date(c.next.at)); d.applyTimerStyle(); d.font = Font.boldMonospacedSystemFont(12); } }
    else if (n === 1) { const a = top.addText("AMANHÃ"); a.font = Font.heavySystemFont(18); }
    else { const a = top.addText(String(n)); a.font = Font.heavySystemFont(20); top.addSpacer(3); const b = top.addText("DIAS"); b.font = Font.boldMonospacedSystemFont(10); b.textOpacity = 0.75; }
    const nm = s.addText(c && c.next ? c.next.t : "Crie a próxima no app"); nm.font = Font.boldSystemFont(12); nm.lineLimit = 1; nm.minimumScaleFactor = 0.8;
    if (c && c.next) { const d = s.addText(semana(c.next.at) + ", " + dia(c.next.at) + " · " + hora(c.next.at) + (c.next.ge ? " · " + c.next.ge.n : "")); d.font = Font.systemFont(11); d.lineLimit = 1; d.minimumScaleFactor = 0.8; d.textOpacity = 0.8; }
    return w;
  }
  const f = fam === "small" || fam === "large" ? fam : "medium", H = famH(f);
  bgCard(w);
  if (!c) return w;
  const globe = (st, size) => { if (img) { const g = st.addImage(img); g.imageSize = new Size(size, size); } else { const e = st.addStack(); e.size = new Size(size, size); } };
  if (f === "small") {
    w.setPadding(12, 13, 12, 13);
    const top = w.addStack(); top.topAlignContent();
    const L = top.addStack(); L.layoutVertically(); T(L, "◉ RADAR", 8, MU, "mono"); L.addSpacer(2); big(L, c, 26);
    top.addSpacer(); globe(top, H - 84);
    w.addSpacer();
    gigLines(w, c, 13, 2);
  } else if (f === "medium" && c) {
    const wh = famWH("medium"); w.setPadding(0, 0, 0, 0);
    const im = w.addImage(drawMedium(c, img, wh[0], wh[1])); im.imageSize = new Size(wh[0], wh[1]);
    return w;
  } else if (f === "medium") {
    w.setPadding(13, 15, 12, 8);
    const row = w.addStack();
    const L = row.addStack(); L.layoutVertically(); L.size = new Size(0, H - 25);
    T(L, "◉ RADAR DE FESTAS", 9, MU, "mono"); L.addSpacer(3);
    big(L, c, 34); L.addSpacer(1);
    gigLines(L, c, 13, 1);
    L.addSpacer();
    chips(L, c, 2);
    row.addSpacer(4); const G = row.addStack(); G.layoutVertically(); G.addSpacer(); globe(G, H - 22); G.addSpacer();
  } else {
    w.setPadding(15, 16, 14, 14);
    const top = w.addStack();
    const L = top.addStack(); L.layoutVertically(); L.size = new Size(0, 158);
    T(L, "◉ RADAR DE FESTAS", 9, MU, "mono"); L.addSpacer(4);
    big(L, c, 40); L.addSpacer(2);
    gigLines(L, c, 15, 2);
    L.addSpacer();
    top.addSpacer(4); globe(top, 158);
    w.addSpacer(10);
    const more = c.gigs.slice(1, 4);
    if (more.length) {
      T(w, "DEPOIS", 9, MU, "mono"); w.addSpacer(4);
      more.forEach(g => { const r = w.addStack(); r.centerAlignContent(); r.spacing = 8; const n = T(r, String(dleft(g.at)), 12, WH, "h"); const a = T(r, g.t, 12, WH, "b"); a.lineLimit = 1; r.addSpacer(); T(r, dia(g.at) + (g.ge ? " · " + g.ge.n : ""), 10, MU); w.addSpacer(3); });
      w.addSpacer(6);
    }
    const h = w.addStack(); h.centerAlignContent(); T(h, "HOJE", 9, MU, "mono"); if (c.late) { h.addSpacer(6); T(h, c.late + " ATRASADA" + (c.late > 1 ? "S" : ""), 9, RED, "mono"); }
    w.addSpacer(4);
    if (!c.tasks.length) T(w, "Nada pendente ✓", 12, MU);
    c.tasks.slice(0, more.length ? 2 : 4).forEach(t => { const r = w.addStack(); r.centerAlignContent(); r.spacing = 6; T(r, "○", 11, t.due < today() ? RED : MU, "b"); const x = T(r, t.title + (t.tm ? " · " + t.tm : ""), 12, WH); x.lineLimit = 1; w.addSpacer(3); });
    w.addSpacer();
    const fin = w.addStack(); fin.centerAlignContent(); T(fin, "A RECEBER", 9, MU, "mono"); fin.addSpacer(5); T(fin, brl(c.pend), 12, c.lateP ? RED : WH, "b");
    const ex = []; if (c.ct) ex.push(c.ct + " contato" + (c.ct > 1 ? "s" : "") + " pra retornar"); if (c.po) ex.push(c.po + " post" + (c.po > 1 ? "s" : "") + " hoje");
    if (ex.length) { fin.addSpacer(); const e = T(fin, ex.join(" · "), 10, MU); e.lineLimit = 1; e.minimumScaleFactor = 0.8; }
  }
  if (!img) { w.addSpacer(2); T(w, "Globo ainda não chegou: no app, Ajustes › Globo do widget › Atualizar agora", 8, MU2); }
  else if (stale) { w.addSpacer(2); T(w, "sem internet · dados das " + new Date(stale).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }), 8, MU2); }
  return w;
}
function msg(fam, t, s, img) {
  const w = new ListWidget();
  if (String(fam).indexOf("accessory") === 0) { const a = w.addText("◉ " + t); a.font = Font.mediumSystemFont(12); return w; }
  bgCard(w);
  w.setPadding(14, 16, 13, 16);
  T(w, "◉ VOLTA AOS PALCOS", 9, MU, "mono"); w.addSpacer(6);
  const a = T(w, t, 14, WH, "b"); a.lineLimit = 2; w.addSpacer(3);
  const b = T(w, s, 11, MU); b.lineLimit = 4; w.addSpacer();
  return w;
}

/* ================= roda ================= */
async function main() {
  const fam = config.widgetFamily || "medium";
  if (config.runsInApp && !(await setup(false))) return;
  let D = null, stale = 0, err = "";
  try { D = await Promise.race([load(), new Promise((_, no) => Timer.schedule(11000, false, () => no(new Error("rede"))))]); }
  catch (e) { err = String(e && e.message || e); D = readJ(CACHE); if (D) stale = D.t; }
  let img = null;
  if (fam.indexOf("accessory") !== 0) try { img = await getImg(); } catch (e) { }
  let w;
  if (D) w = build(compute(D), fam, stale, img);
  else if (err === "setup") w = msg(fam, "Falta configurar", "Abra o Scriptable e toque no script Volta aos Palcos uma vez.", img);
  else if (err === "login") w = msg(fam, "Login do Google venceu", "Abra o app, entre de novo e copie um código novo em Ajustes.", img);
  else if (err === "sync") w = msg(fam, "Ligue a sincronização", "No app: Ajustes › Google, sincronização e widget › Mesmos dados no PC e no celular.", img);
  else if (err === "origem") w = msg(fam, "O servidor de login recusou o widget", "Mande um print disso pro Claude ajustar.", img);
  else w = msg(fam, "Sem conexão agora", "Tento de novo em alguns minutos.", img);
  if (config.runsInWidget) { Script.setWidget(w); return; }
  const a = new Alert(); a.title = "Volta aos Palcos";
  a.message = D ? (img ? "Tudo certo" : "Dados ok, mas o globo ainda não foi desenhado: no app, Ajustes › Globo do widget › Atualizar agora") + (stale ? " (sem internet, mostrando a última cópia)" : "") + "." : "Não consegui ler os dados: " + (err || "?") + ".";
  a.addAction("Ver pequeno"); a.addAction("Ver médio"); a.addAction("Ver grande"); a.addAction("Trocar código"); a.addCancelAction("Fechar");
  const i = await a.presentAlert();
  if (i === 3) { if (await setup(true)) await aviso("Pronto", "Código trocado. Toque no script de novo pra ver o widget."); return; }
  if (i < 0) return;
  const f = ["small", "medium", "large"][i], im = await getImg(), ww = D ? build(compute(D), f, stale, im) : msg(f, "Sem dados", err, im);
  if (f === "small") await ww.presentSmall(); else if (f === "medium") await ww.presentMedium(); else await ww.presentLarge();
}
const T0 = Date.now();
try { await main(); }
catch (e) {
  const f = config.widgetFamily || "medium";
  const w = new ListWidget(); w.backgroundColor = new Color("#141417"); w.setPadding(14, 16, 13, 16);
  const a = w.addText("◉ VOLTA AOS PALCOS"); a.font = Font.boldMonospacedSystemFont(9); a.textColor = new Color("#ffffff", 0.6); w.addSpacer(6);
  const b = w.addText("Erro no widget"); b.font = Font.boldSystemFont(14); b.textColor = Color.white(); w.addSpacer(3);
  const c = w.addText(String(e && (e.message || e)).slice(0, 160)); c.font = Font.systemFont(10); c.textColor = new Color("#ff8a8a"); c.lineLimit = 5;
  if (config.runsInWidget) Script.setWidget(w); else await aviso("Erro", String(e && (e.message || e)));
}
Script.complete();
