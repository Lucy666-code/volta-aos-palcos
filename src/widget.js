// Volta aos Palcos · widget do iPhone com o globo (app Scriptable, grátis na App Store)
// Globo centrado na cidade da próxima gig, pins das festas, rota até as próximas, contagem, tarefas de hoje e cachê a receber.
// 1ª vez: rode este script dentro do Scriptable e cole o código do app (Ajustes › Widget do iPhone › Copiar código).
// Tamanhos: pequeno, médio, grande e Tela Bloqueada (linha, círculo, retângulo).
// Arquivo gerado pelo build (src/widget.js + mapa do app). Versão __VER__

const APP = "https://lucy666-code.github.io/volta-aos-palcos/";
const WORKER = "https://volta-aos-palcos-login.whosazzura666.workers.dev";
const ORIGIN = "https://lucy666-code.github.io";
const KC = "vp-widget-code";
const FM = FileManager.local();
const CACHE = FM.joinPath(FM.documentsDirectory(), "vp-widget-cache.json");
const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const RAD = Math.PI / 180;
const RINGS_S = "__RINGS__";
const CITIES_S = "__CITIES__";

/* ================= configuração (1ª vez) ================= */
async function aviso(t, m) { const a = new Alert(); a.title = t; a.message = m; a.addAction("OK"); await a.presentAlert(); }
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
  if (FM.fileExists(CACHE)) FM.remove(CACHE);
  return true;
}
function readCode(v) {
  try { const o = JSON.parse(Data.fromBase64String(v.slice(4)).toRawString()); return o && o.rt ? o : null; } catch (e) { return null; }
}

/* ================= dados: Drive (arquivo da sincronização) + Google Agenda ================= */
async function token(c) {
  const r = new Request(WORKER + "/refresh");
  r.method = "POST";
  r.headers = { "Content-Type": "text/plain", "Origin": ORIGIN };
  r.body = JSON.stringify({ rt: c.rt });
  r.timeoutInterval = 15;
  const j = await r.loadJSON();
  if (!j || !j.access_token) throw new Error(j && j.error === "invalid_grant" ? "login" : j && j.error === "forbidden" ? "origem" : "rede");
  return j.access_token;
}
async function api(url, tk) {
  const r = new Request(url);
  r.headers = { Authorization: "Bearer " + tk };
  r.timeoutInterval = 15;
  const j = await r.loadJSON();
  if (j && j.error && j.error.code) throw new Error(j.error.code == 401 ? "login" : "rede");
  return j;
}
async function load() {
  if (!Keychain.contains(KC)) throw new Error("setup");
  const c = readCode(Keychain.get(KC));
  if (!c) throw new Error("setup");
  const tk = await token(c);
  const L = await api("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&orderBy=createdTime&fields=files(id)&q=" + encodeURIComponent("name='volta-aos-palcos-dados.json'"), tk);
  if (!L.files || !L.files.length) throw new Error("sync");
  const S = await api("https://www.googleapis.com/drive/v3/files/" + L.files[0].id + "?alt=media", tk);
  let G = [];
  try {
    const a = new Date(Date.now() - 120 * 864e5), b = new Date(Date.now() + 200 * 864e5);
    const E = await api("https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&maxResults=100&q=GIG&timeMin=" + encodeURIComponent(a.toISOString()) + "&timeMax=" + encodeURIComponent(b.toISOString()), tk);
    G = (E.items || []).filter(e => /\bgig\b/i.test(e.summary || "") && e.start && e.start.dateTime)
      .map(e => ({ t: (e.summary || "").replace(/\bgig\b/ig, "").replace(/\s+/g, " ").trim() || "Gig", at: loc(new Date(e.start.dateTime)), loc: e.location || "" }));
  } catch (e) { }
  const d = { S: S, G: G, t: Date.now() };
  try { FM.writeString(CACHE, JSON.stringify(d)); } catch (e) { }
  return d;
}
function cached() { try { return FM.fileExists(CACHE) ? JSON.parse(FM.readString(CACHE)) : null; } catch (e) { return null; } }

/* ================= contas (mesmas regras do app) ================= */
const pad = n => String(n).padStart(2, "0");
function loc(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes()); }
function today() { return loc(new Date()).slice(0, 10); }
function dleft(at) { return Math.max(0, Math.round((new Date(at.slice(0, 10) + "T12:00") - new Date(today() + "T12:00")) / 864e5)); }
function brl(v) { return "R$ " + Math.round(+v || 0).toLocaleString("pt-BR"); }
function quando(at) { const d = new Date(at); return DIAS[d.getDay()] + ", " + d.getDate() + " " + MES[d.getMonth()] + " · " + pad(d.getHours()) + "h" + (d.getMinutes() ? pad(d.getMinutes()) : ""); }
function dias(n) { return n === 0 ? "HOJE" : n === 1 ? "AMANHÃ" : n + " DIAS"; }
function nz(t) { return String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
let CT = null;
function cities() {
  if (!CT) CT = CITIES_S.split("|").map(x => { const p = x.split(";"), n = p[0].split("/"); return { n: n[0], k: n.map(nz), la: +p[1], lo: +p[2], co: p[3] || "" }; });
  return CT;
}
function look(t) {
  t = nz(t); if (!t) return null; let b = null, bl = 0;
  cities().forEach(c => c.k.forEach(k => {
    const i = t.indexOf(k); if (i < 0 || k.length <= bl) return;
    const a = i === 0 || !/[a-z]/.test(t.charAt(i - 1)), z = i + k.length >= t.length || !/[a-z]/.test(t.charAt(i + k.length));
    if (a && z) { b = c; bl = k.length; }
  }));
  return b;
}
function compute(D) {
  const S = D.S || {}, now = loc(new Date()), td = today(), seen = {}, cfg = S.cfg || {};
  let all = (S.gigs || []).filter(g => g.at).map(g => ({ t: g.title || "Gig", at: g.at.slice(0, 16), loc: g.loc || "" }));
  all.forEach(g => seen[g.at] = 1);
  (D.G || []).forEach(g => { if (!seen[g.at]) all.push(g); });
  if (cfg.gig && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(cfg.gig)) all.push({ t: cfg.place || "Volta aos palcos", at: cfg.gig.slice(0, 16), loc: cfg.place || "", volta: 1 });
  all.forEach(g => g.ge = look(g.loc) || look(g.t));
  all.sort((a, b) => a.at < b.at ? -1 : 1);
  const gigs = all.filter(g => g.at >= now), past = all.filter(g => g.at < now);
  const tasks = (S.tasks || []).filter(t => !t.done && t.due && t.due <= td).sort((a, b) => (a.due + (a.tm || "")) < (b.due + (b.tm || "")) ? -1 : 1);
  let pend = 0, lateP = 0;
  (S.pay || []).forEach(p => { if (p.st === "Recebido") return; const v = Math.max(0, +p.val || 0), s = Math.min(v, Math.max(0, +p.sinal || 0)); pend += v - s; if (p.date && p.date < td) lateP += v - s; });
  const ac = /^#[0-9a-f]{6}$/i.test(cfg.ac || "") ? cfg.ac : "#3dff8f";
  return { gigs, past, next: gigs[0] || null, tasks, late: tasks.filter(t => t.due < td).length, pend, lateP, ac };
}

/* ================= globo ================= */
let RINGS = null;
function rings() {
  if (RINGS) return RINGS;
  RINGS = RINGS_S.split("|").map(l => {
    const a = l.split(","); let x = +a[0], y = +a[1]; const o = [];
    for (let i = 0; ;) { const la = y / 4 * RAD, lo = x / 4 * RAD; o.push(la, lo, Math.sin(la), Math.cos(la)); i += 2; if (i >= a.length) break; x += +a[i]; y += +a[i + 1]; }
    return o;
  });
  return RINGS;
}
function hex(c, a) { return new Color(c, a); }
function mix(a, b, t) {
  const p = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const A = p(a), B = p(b); return "#" + A.map((v, i) => pad2(Math.round(v + (B[i] - v) * t))).join("");
}
function pad2(n) { const s = n.toString(16); return s.length < 2 ? "0" + s : s; }
function circle(ctx, x, y, r, col) { ctx.setFillColor(col); ctx.fillEllipse(new Rect(x - r, y - r, r * 2, r * 2)); }
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* desenha o fundo inteiro (estrelas, brilho, globo, rotas, pins) e devolve a imagem */
function drawScene(W, H, c, L) {
  const ctx = new DrawContext();
  ctx.size = new Size(W, H); ctx.respectScreenScale = false; ctx.opaque = true;
  const AC = c ? c.ac : "#3dff8f", K = W / 340;
  // fundo
  ctx.setFillColor(hex("#07070a")); ctx.fillRect(new Rect(0, 0, W, H));
  const R = L.r * H, cx = L.x * W, cy = L.y * H;
  // brilho de fundo atrás do globo (na cor do app)
  for (let i = 14; i >= 1; i--) circle(ctx, cx, cy, R * (1 + i * 0.09), hex(AC, 0.012 + (14 - i) * 0.0016));
  // estrelas
  const rn = rng(7);
  for (let i = 0; i < 70; i++) { const x = rn() * W, y = rn() * H, s = (rn() * 1.3 + 0.4) * K, d = Math.hypot(x - cx, y - cy); if (d < R * 1.05) continue; circle(ctx, x, y, s, hex("#ffffff", 0.15 + rn() * 0.45)); }
  // centro do globo: cidade da próxima gig (um pouco acima, pro pin ficar abaixo do meio)
  const g0 = c && c.next && c.next.ge ? c.next.ge : (c && c.past.length && c.past[c.past.length - 1].ge) || { la: -15, lo: -50 };
  const V = { lo: g0.lo * RAD, la: Math.max(-60, Math.min(60, g0.la + 12)) * RAD };
  V.sa = Math.sin(V.la); V.ca = Math.cos(V.la);
  const P = (la, lo, alt) => { const sl = Math.sin(la), cl = Math.cos(la), dl = lo - V.lo, cd = Math.cos(dl), a = alt || 1; return { x: cx + R * a * cl * Math.sin(dl), y: cy - R * a * (V.ca * sl - V.sa * cl * cd), z: V.sa * sl + V.ca * cl * cd }; };
  // oceano com luz vindo de cima à esquerda (círculos sobrepostos simulam o degradê)
  for (let i = 0; i <= 26; i++) { const t = i / 26, r = R * (1 - t * 0.92); circle(ctx, cx - R * 0.28 * t, cy - R * 0.32 * t, r, hex(mix("#07070b", "#1d1d27", t), 1)); }
  // grade (meridianos e paralelos a cada 30°)
  ctx.setStrokeColor(hex("#ffffff", 0.07)); ctx.setLineWidth(1 * K);
  for (let lo = -180; lo < 180; lo += 30) { const p = new Path(); let pen = false; for (let la = -90; la <= 90; la += 5) { const q = P(la * RAD, lo * RAD); if (q.z > 0) { pen ? p.addLine(new Point(q.x, q.y)) : p.move(new Point(q.x, q.y)); pen = true; } else pen = false; } ctx.addPath(p); ctx.strokePath(); }
  for (let la = -60; la <= 60; la += 30) { const p = new Path(); let pen = false; for (let lo = -180; lo <= 180; lo += 5) { const q = P(la * RAD, lo * RAD); if (q.z > 0) { pen ? p.addLine(new Point(q.x, q.y)) : p.move(new Point(q.x, q.y)); pen = true; } else pen = false; } ctx.addPath(p); ctx.strokePath(); }
  // continentes (mesmo estilo do globo do app: cinza com contorno branco)
  const land = new Path();
  rings().forEach(A => {
    let any = false; const pts = [];
    for (let j = 0; j < A.length; j += 4) {
      const dl = A[j + 1] - V.lo, cd = Math.cos(dl), z = V.sa * A[j + 2] + V.ca * A[j + 3] * cd;
      let px = A[j + 3] * Math.sin(dl), py = V.ca * A[j + 2] - V.sa * A[j + 3] * cd;
      if (z > 0) any = true; else { const h = Math.hypot(px, py) || 1; px /= h; py /= h; }
      pts.push(new Point(cx + R * px, cy - R * py));
    }
    if (!any || pts.length < 3) return;
    land.addLines(pts); land.closeSubpath();
  });
  ctx.addPath(land); ctx.setFillColor(hex("#2a2a31", 0.98)); ctx.fillPath();
  ctx.addPath(land); ctx.setStrokeColor(hex("#ffffff", 0.42)); ctx.setLineWidth(0.9 * K); ctx.strokePath();
  // sombra do lado da noite (meia-lua escura embaixo à direita)
  for (let i = 0; i < 10; i++) circle(ctx, cx + R * (0.2 + i * 0.03), cy + R * (0.22 + i * 0.03), R * (0.98 - i * 0.02), hex("#000000", 0.035));
  // borda do globo e atmosfera
  ctx.setStrokeColor(hex(AC, 0.55)); ctx.setLineWidth(1.4 * K); ctx.strokeEllipse(new Rect(cx - R, cy - R, R * 2, R * 2));
  for (let i = 1; i <= 6; i++) { ctx.setStrokeColor(hex(AC, 0.16 - i * 0.022)); ctx.setLineWidth(2 * K); ctx.strokeEllipse(new Rect(cx - R - i * 2 * K, cy - R - i * 2 * K, (R + i * 2 * K) * 2, (R + i * 2 * K) * 2)); }
  if (!c) return ctx.getImage();
  // rotas: da próxima gig até as seguintes, em arco pontilhado
  const route = c.gigs.filter(g => g.ge).slice(0, 5);
  for (let k = 0; k + 1 < route.length; k++) {
    const a = route[k].ge, b = route[k + 1].ge; if (a.n === b.n) continue;
    const A = [Math.cos(a.la * RAD) * Math.cos(a.lo * RAD), Math.cos(a.la * RAD) * Math.sin(a.lo * RAD), Math.sin(a.la * RAD)];
    const B = [Math.cos(b.la * RAD) * Math.cos(b.lo * RAD), Math.cos(b.la * RAD) * Math.sin(b.lo * RAD), Math.sin(b.la * RAD)];
    const om = Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]))); if (om < 0.01) continue;
    const N = Math.max(14, Math.round(om * 60));
    for (let i = 0; i <= N; i++) {
      const t = i / N, s1 = Math.sin((1 - t) * om) / Math.sin(om), s2 = Math.sin(t * om) / Math.sin(om);
      const x = s1 * A[0] + s2 * B[0], y = s1 * A[1] + s2 * B[1], z = s1 * A[2] + s2 * B[2];
      const q = P(Math.atan2(z, Math.hypot(x, y)), Math.atan2(y, x), 1 + 0.18 * Math.sin(Math.PI * t) * Math.min(1, om));
      if (q.z > -0.05 && i % 2 === 0) circle(ctx, q.x, q.y, 1.3 * K, hex(AC, 0.35 + 0.55 * Math.sin(Math.PI * t)));
    }
  }
  // festas que já rolaram: pontinhos discretos
  const seenP = {};
  c.past.slice(-12).forEach(g => { if (!g.ge || seenP[g.ge.n]) return; seenP[g.ge.n] = 1; const q = P(g.ge.la * RAD, g.ge.lo * RAD); if (q.z > 0.05) circle(ctx, q.x, q.y, 2 * K, hex("#ffffff", 0.45)); });
  // próximas festas: pins com brilho; a próxima maior, com anel e nome da cidade
  const seen = {};
  route.slice().reverse().forEach((g, idx, arr) => {
    if (seen[g.ge.n]) return; seen[g.ge.n] = 1;
    const q = P(g.ge.la * RAD, g.ge.lo * RAD); if (q.z <= 0.02) return;
    const main = g === route[0], r = (main ? 4.2 : 2.8) * K;
    for (let i = 8; i >= 1; i--) circle(ctx, q.x, q.y, r + i * (main ? 2.6 : 1.6) * K, hex(AC, 0.035));
    if (main) { ctx.setStrokeColor(hex(AC, 0.9)); ctx.setLineWidth(1.2 * K); ctx.strokeEllipse(new Rect(q.x - r * 2.6, q.y - r * 2.6, r * 5.2, r * 5.2)); }
    circle(ctx, q.x, q.y, r, hex(AC, 1));
    circle(ctx, q.x, q.y, r * 0.45, hex("#ffffff", 1));
    if (main && L.label) {
      const txt = g.ge.n.toUpperCase(), fs = 9.5 * K, tw = txt.length * fs * 0.66 + 14 * K, th = fs + 9 * K;
      let lx = q.x + r * 3, ly = q.y - th / 2; if (L.label === "below" || lx + tw > W - 4 * K) { lx = Math.max(4 * K, Math.min(W - tw - 4 * K, q.x - tw / 2)); ly = q.y + r * 3.4; if (ly + th > H - 4 * K) ly = q.y - r * 3.4 - th; }
      const box = new Path(); box.addRoundedRect(new Rect(lx, ly, tw, th), th / 2, th / 2);
      ctx.addPath(box); ctx.setFillColor(hex("#000000", 0.72)); ctx.fillPath();
      ctx.addPath(box); ctx.setStrokeColor(hex(AC, 0.6)); ctx.setLineWidth(1 * K); ctx.strokePath();
      ctx.setFont(Font.boldMonospacedSystemFont(fs)); ctx.setTextColor(hex("#ffffff", 1)); ctx.setTextAlignedCenter();
      ctx.drawTextInRect(txt, new Rect(lx, ly + 4 * K, tw, th));
    }
  });
  // véu escuro onde fica o texto, pra leitura
  if (L.veil === "left") for (let i = 0; i < 18; i++) { ctx.setFillColor(hex("#07070a", 0.06)); ctx.fillRect(new Rect(0, 0, W * (0.62 - i * 0.012), H)); }
  if (L.veil === "top") for (let i = 0; i < 16; i++) { ctx.setFillColor(hex("#07070a", 0.06)); ctx.fillRect(new Rect(0, 0, W, H * (0.5 - i * 0.02))); }
  if (L.veil === "bottom") for (let i = 0; i < 18; i++) { ctx.setFillColor(hex("#07070a", 0.075)); ctx.fillRect(new Rect(0, H * (0.5 + i * 0.012), W, H)); }
  return ctx.getImage();
}

/* ================= tamanhos ================= */
function famSize(fam) {
  const w = Device.screenSize().width;
  const T = w >= 430 ? [170, 364, 382] : w >= 414 ? [169, 360, 379] : w >= 390 ? [158, 338, 354] : w >= 375 ? [148, 321, 324] : [141, 292, 311];
  if (fam === "small") return [T[0], T[0]];
  if (fam === "large") return [T[1], T[2]];
  return [T[1], T[0]];
}
const LAY = {
  small: { x: 0.66, y: 0.74, r: 0.52, veil: "top", label: false },
  medium: { x: 0.78, y: 0.56, r: 0.56, veil: "left", label: "below" },
  large: { x: 0.66, y: 0.36, r: 0.33, veil: "bottom", label: true }
};

/* ================= texto por cima ================= */
const WH = new Color("#ffffff"), MU = new Color("#ffffff", 0.62), MU2 = new Color("#ffffff", 0.4), RED = new Color("#ff6b6b");
function T(st, s, size, color, kind) {
  const t = st.addText(String(s));
  t.font = kind === "mono" ? Font.boldMonospacedSystemFont(size) : kind === "h" ? Font.heavySystemFont(size) : kind === "b" ? Font.boldSystemFont(size) : Font.mediumSystemFont(size);
  t.textColor = color; t.shadowColor = new Color("#000000", 0.8); t.shadowRadius = 3; t.shadowOffset = new Point(0, 1);
  return t;
}
function head(st, c, big) {
  const A = new Color(c.ac);
  T(st, "PRÓXIMA GIG", 9, A, "mono");
  st.addSpacer(3);
  if (!c.next) { T(st, "Sem gig", big ? 26 : 20, WH, "h"); st.addSpacer(2); T(st, "Toque pra criar a próxima", 11, MU); return; }
  const n = dleft(c.next.at);
  const t = T(st, dias(n), big ? 34 : 26, WH, "h"); t.lineLimit = 1; t.minimumScaleFactor = 0.6;
  if (n === 0 && new Date(c.next.at) > new Date()) { const d = st.addDate(new Date(c.next.at)); d.applyTimerStyle(); d.font = Font.boldMonospacedSystemFont(13); d.textColor = A; }
  st.addSpacer(2);
  const nm = T(st, c.next.t, big ? 15 : 13, WH, "b"); nm.lineLimit = big ? 1 : 2; nm.minimumScaleFactor = 0.8;
  const q = T(st, quando(c.next.at) + (c.next.ge && big ? " · " + c.next.ge.n : ""), 11, MU); q.lineLimit = 1; q.minimumScaleFactor = 0.8;
}
function tasks(st, c, max) {
  const A = new Color(c.ac), h = st.addStack(); h.centerAlignContent();
  T(h, "HOJE", 9, A, "mono");
  if (c.late) { h.addSpacer(6); T(h, c.late + " ATRASADA" + (c.late > 1 ? "S" : ""), 9, RED, "mono"); }
  st.addSpacer(4);
  if (!c.tasks.length) { T(st, "Nada pendente ✓", 12, MU); return; }
  c.tasks.slice(0, max).forEach(t => {
    const r = st.addStack(); r.centerAlignContent(); r.spacing = 6;
    T(r, "○", 11, t.due < today() ? RED : MU, "b");
    const x = T(r, t.title + (t.tm ? " · " + t.tm : ""), 12, WH); x.lineLimit = 1;
    st.addSpacer(2);
  });
  if (c.tasks.length > max) T(st, "+" + (c.tasks.length - max) + " no app", 10, MU2);
}
function money(st, c) {
  const r = st.addStack(); r.centerAlignContent();
  T(r, "A RECEBER", 9, MU, "mono"); r.addSpacer(5); T(r, brl(c.pend), 12, WH, "b");
  if (c.lateP) { r.addSpacer(6); T(r, brl(c.lateP) + " atrasado", 10, RED, "b"); }
}

function build(c, fam, stale) {
  const w = new ListWidget();
  w.url = APP + "#painel";
  w.refreshAfterDate = new Date(Date.now() + 15 * 60e3);
  if (fam === "accessoryInline") { w.addText(c && c.next ? "🎧 " + dias(dleft(c.next.at)).toLowerCase() + " · " + c.next.t : "🎧 sem gig marcada"); return w; }
  if (fam === "accessoryCircular") {
    w.addAccessoryWidgetBackground = true;
    const n = c && c.next ? dleft(c.next.at) : null;
    const s = w.addStack(); s.layoutVertically(); s.addSpacer();
    const r1 = s.addStack(); r1.addSpacer(); const a = r1.addText(n == null ? "--" : n === 0 ? "HOJE" : String(n)); a.font = Font.heavySystemFont(n === 0 ? 15 : n != null && n > 99 ? 16 : 22); r1.addSpacer();
    const r2 = s.addStack(); r2.addSpacer(); const b = r2.addText(n == null || n === 0 ? "gig" : n === 1 ? "dia" : "dias"); b.font = Font.mediumSystemFont(10); r2.addSpacer();
    s.addSpacer();
    return w;
  }
  if (fam === "accessoryRectangular") {
    const s = w.addStack(); s.layoutVertically();
    const a = s.addText(c && c.next ? "🎧 GIG " + dias(dleft(c.next.at)) : "🎧 SEM GIG"); a.font = Font.heavySystemFont(14); a.lineLimit = 1;
    const b = s.addText(c && c.next ? c.next.t : "Abra o app pra criar"); b.font = Font.mediumSystemFont(12); b.lineLimit = 1;
    const d = s.addText(c && c.tasks.length ? c.tasks.length + " tarefa" + (c.tasks.length > 1 ? "s" : "") + " hoje" : "Nada pendente hoje"); d.font = Font.systemFont(11); d.lineLimit = 1;
    return w;
  }
  const f = fam === "small" || fam === "large" ? fam : "medium", sz = famSize(f), SC = 2;
  w.backgroundImage = drawScene(sz[0] * SC, sz[1] * SC, c, LAY[f]);
  w.setPadding(13, 14, 11, 14);
  if (!c) return w;
  if (f === "small") {
    head(w, c, false);
    w.addSpacer();
    if (c.tasks.length) T(w, c.tasks.length + " tarefa" + (c.tasks.length > 1 ? "s" : "") + " hoje", 9, c.late ? RED : MU, "mono");
  } else if (f === "medium") {
    const L = w.addStack(); L.layoutVertically(); L.size = new Size(sz[0] * 0.5, 0);
    head(L, c, false); L.addSpacer();
    if (c.tasks.length) { const r = L.addStack(); T(r, c.tasks.length + " TAREFA" + (c.tasks.length > 1 ? "S" : "") + " HOJE", 9, c.late ? RED : MU, "mono"); L.addSpacer(3); }
    if (c.lateP) T(L, brl(c.lateP) + " atrasado", 11, RED, "b"); else if (c.pend) { const r = L.addStack(); r.centerAlignContent(); T(r, brl(c.pend), 12, WH, "b"); r.addSpacer(4); T(r, "a receber", 10, MU); }
  } else {
    head(w, c, true);
    w.addSpacer();
    if (c.gigs.length > 1) {
      T(w, "DEPOIS", 9, new Color(c.ac), "mono"); w.addSpacer(3);
      c.gigs.slice(1, 4).forEach(g => { const r = w.addStack(); r.spacing = 8; const a = T(r, g.t, 12, WH, "b"); a.lineLimit = 1; r.addSpacer(); T(r, quando(g.at), 11, MU); w.addSpacer(2); });
      w.addSpacer(8);
    }
    tasks(w, c, 3);
    w.addSpacer(8);
    money(w, c);
  }
  if (stale) { w.addSpacer(2); T(w, "sem internet · dados das " + new Date(stale).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }), 8, MU2); }
  return w;
}
function msg(fam, t, s) {
  if (String(fam).indexOf("accessory") === 0) { const w = new ListWidget(); w.url = APP + "#config"; const a = w.addText("🎧 " + t); a.font = Font.mediumSystemFont(12); return w; }
  const f = fam === "small" || fam === "large" ? fam : "medium", sz = famSize(f), w = new ListWidget();
  w.backgroundImage = drawScene(sz[0] * 2, sz[1] * 2, null, LAY[f]); w.url = APP + "#config"; w.setPadding(13, 14, 11, 14);
  T(w, "VOLTA AOS PALCOS", 9, new Color("#3dff8f"), "mono"); w.addSpacer(4);
  const a = T(w, t, 14, WH, "b"); a.lineLimit = 2; w.addSpacer(3);
  const b = T(w, s, 11, MU); b.lineLimit = 4;
  return w;
}

/* ================= roda ================= */
async function main() {
  const fam = config.widgetFamily || "medium";
  if (config.runsInApp && !(await setup(false))) return;
  let D = null, stale = 0, err = "";
  try { D = await load(); } catch (e) { err = String(e && e.message || e); D = cached(); if (D) stale = D.t; }
  let w;
  if (D) w = build(compute(D), fam, stale);
  else if (err === "setup") w = msg(fam, "Falta configurar", "Abra o Scriptable e toque no script Volta aos Palcos uma vez.");
  else if (err === "login") w = msg(fam, "Login do Google venceu", "Abra o app, entre de novo e copie um código novo em Ajustes.");
  else if (err === "sync") w = msg(fam, "Ligue a sincronização", "No app: Ajustes › Google, sincronização e widget › Mesmos dados no PC e no celular.");
  else if (err === "origem") w = msg(fam, "O servidor de login recusou o widget", "Mande um print disso pro Claude ajustar o servidor.");
  else w = msg(fam, "Sem conexão agora", "Tento de novo em alguns minutos.");
  if (config.runsInWidget) { Script.setWidget(w); return; }
  const a = new Alert(); a.title = "Volta aos Palcos";
  a.message = D ? "Tudo certo" + (stale ? " (sem internet, mostrando a última cópia)" : "") + ". Veja como fica e depois adicione na Tela de Início." : "Não consegui ler os dados: " + (err || "?") + ".";
  a.addAction("Ver pequeno"); a.addAction("Ver médio"); a.addAction("Ver grande"); a.addAction("Trocar código"); a.addCancelAction("Fechar");
  const i = await a.presentAlert();
  if (i === 3) { if (await setup(true)) await aviso("Pronto", "Código trocado. Toque no script de novo pra ver o widget."); return; }
  if (i < 0) return;
  const f = ["small", "medium", "large"][i], ww = D ? build(compute(D), f, stale) : w;
  if (f === "small") await ww.presentSmall(); else if (f === "medium") await ww.presentMedium(); else await ww.presentLarge();
}
await main();
Script.complete();
