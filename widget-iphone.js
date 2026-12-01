// Volta aos Palcos · widget do iPhone (app Scriptable, grátis na App Store)
// Mostra o MESMO Radar de festas do Painel do app: o app desenha o radar em 4 momentos da animação
// e guarda no seu Google Drive; aqui cada atualização mostra um quadro diferente (o globo balança,
// a varredura gira e os cometas andam pelas rotas). Por cima: contagem, próxima parada, tarefas e cachê.
// 1ª vez: rode este script dentro do Scriptable e cole o código do app (Ajustes › Widget do iPhone › Copiar código).
// Versão 2026-12-01 11:02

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
const CITIES_S = "São Paulo/sampa/guarulhos;-23.55;-46.63;Brasil|Rio de Janeiro;-22.91;-43.17;Brasil|Belo Horizonte;-19.92;-43.94;Brasil|Brasília;-15.79;-47.88;Brasil|Salvador;-12.97;-38.51;Brasil|Fortaleza;-3.73;-38.53;Brasil|Recife;-8.05;-34.88;Brasil|Porto Alegre;-30.03;-51.23;Brasil|Curitiba;-25.43;-49.27;Brasil|Florianópolis;-27.6;-48.55;Brasil|Goiânia;-16.69;-49.26;Brasil|Manaus;-3.12;-60.02;Brasil|Belém;-1.46;-48.5;Brasil|Campinas;-22.91;-47.06;Brasil|Santos;-23.96;-46.33;Brasil|Balneário Camboriú;-26.99;-48.63;Brasil|Ribeirão Preto;-21.18;-47.81;Brasil|Vitória;-20.32;-40.34;Brasil|Natal;-5.79;-35.21;Brasil|Maceió;-9.67;-35.74;Brasil|João Pessoa;-7.12;-34.86;Brasil|Cuiabá;-15.6;-56.1;Brasil|Campo Grande;-20.47;-54.62;Brasil|Uberlândia;-18.92;-48.28;Brasil|Londrina;-23.31;-51.16;Brasil|Joinville;-26.3;-48.85;Brasil|São Luís;-2.53;-44.3;Brasil|Aracaju;-10.91;-37.07;Brasil|Porto Seguro;-16.45;-39.06;Brasil|Jericoacoara;-2.8;-40.51;Brasil|Búzios;-22.75;-41.88;Brasil|Ubatuba;-23.43;-45.08;Brasil|Foz do Iguaçu;-25.55;-54.58;Brasil|Sorocaba;-23.5;-47.46;Brasil|Niterói;-22.88;-43.1;Brasil|Buenos Aires;-34.6;-58.38;Argentina|Santiago;-33.45;-70.67;Chile|Montevidéu/montevideo;-34.9;-56.16;Uruguai|Punta del Este;-34.96;-54.95;Uruguai|Lima;-12.05;-77.04;Peru|Bogotá;4.71;-74.07;Colômbia|Medellín;6.25;-75.56;Colômbia|Cidade do México/mexico city;19.43;-99.13;México|Tulum;20.21;-87.47;México|Cancún;21.16;-86.85;México|Miami;25.76;-80.19;EUA|Nova York/new york/nyc;40.71;-74;EUA|Los Angeles;34.05;-118.24;EUA|Las Vegas;36.17;-115.14;EUA|San Francisco;37.77;-122.42;EUA|Chicago;41.88;-87.63;EUA|Toronto;43.65;-79.38;Canadá|Detroit;42.33;-83.05;EUA|Austin;30.27;-97.74;EUA|Atlanta;33.75;-84.39;EUA|Orlando;28.54;-81.38;EUA|Washington;38.9;-77.04;EUA|Londres/london;51.51;-0.13;Reino Unido|Paris;48.86;2.35;França|Berlim/berlin;52.52;13.4;Alemanha|Amsterdã/amsterdam;52.37;4.9;Países Baixos|Ibiza;38.91;1.43;Espanha|Barcelona;41.39;2.17;Espanha|Madri/madrid;40.42;-3.7;Espanha|Lisboa/lisbon;38.72;-9.14;Portugal|Porto;41.15;-8.61;Portugal|Roma/rome;41.9;12.5;Itália|Milão/milan;45.46;9.19;Itália|Mykonos;37.45;25.33;Grécia|Atenas/athens;37.98;23.73;Grécia|Istambul/istanbul;41.01;28.98;Turquia|Dubai;25.2;55.27;Emirados|Abu Dhabi;24.45;54.38;Emirados|Tel Aviv;32.09;34.78;Israel|Cairo;30.04;31.24;Egito|Marrakech;31.63;-8;Marrocos|Cidade do Cabo/cape town;-33.92;18.42;África do Sul|Joanesburgo/johannesburg;-26.2;28.05;África do Sul|Lagos;6.52;3.38;Nigéria|Nairobi;-1.29;36.82;Quênia|Mumbai;19.08;72.88;Índia|Goa;15.5;73.83;Índia|Nova Délhi/new delhi/delhi;28.61;77.21;Índia|Bangkok;13.76;100.5;Tailândia|Phuket;7.88;98.39;Tailândia|Singapura/singapore;1.35;103.82;Singapura|Bali;-8.41;115.19;Indonésia|Hong Kong;22.32;114.17;China|Xangai/shanghai;31.23;121.47;China|Pequim/beijing;39.9;116.4;China|Seul/seoul;37.57;126.98;Coreia do Sul|Tóquio/tokyo;35.68;139.69;Japão|Osaka;34.69;135.5;Japão|Sydney/sidney;-33.87;151.21;Austrália|Melbourne;-37.81;144.96;Austrália|Auckland;-36.85;174.76;Nova Zelândia|Moscou/moscow;55.76;37.62;Rússia|Estocolmo/stockholm;59.33;18.07;Suécia|Copenhague/copenhagen;55.68;12.57;Dinamarca|Bruxelas/brussels;50.85;4.35;Bélgica|Viena/vienna;48.21;16.37;Áustria|Praga/prague;50.08;14.44;Tchéquia|Budapeste/budapest;47.5;19.04;Hungria|Varsóvia/warsaw;52.23;21.01;Polônia|Zurique/zurich;47.38;8.54;Suíça|Dublin;53.35;-6.26;Irlanda|Manchester;53.48;-2.24;Reino Unido|Lyon;45.76;4.84;França|Nice;43.7;7.27;França|Mônaco/monaco;43.74;7.42;Mônaco|Havana;23.11;-82.37;Cuba|Punta Cana;18.58;-68.4;Rep. Dominicana|Panamá/panama;8.98;-79.52;Panamá|Quito;-0.18;-78.47;Equador|La Paz;-16.5;-68.15;Bolívia|Assunção/asuncion;-25.26;-57.58;Paraguai";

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
  if (!CT) CT = CITIES_S.split("|").map(x => { const p = x.split(";"), n = p[0].split("/"); return { n: n[0], k: n.map(nz), co: p[3] || "" }; });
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
    const v = s.addStack(); v.layoutVertically(); v.addSpacer(); v.addImage(ring(n)).imageSize = new Size(64, 64); v.addSpacer(); s.addSpacer();
    return w;
  }
  if (fam === "accessoryRectangular") {
    const n = c && c.next ? dleft(c.next.at) : null, row = w.addStack(); row.centerAlignContent(); row.spacing = 7;
    if (img) { const g = row.addImage(img); g.imageSize = new Size(52, 52); }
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
  if (fam.indexOf("accessory") !== 0 || fam === "accessoryRectangular") try { img = await getImg(); } catch (e) { }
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
