// Volta aos Palcos · widget do iPhone (app Scriptable, grátis na App Store)
// Mostra a próxima gig com contagem, as tarefas de hoje e quanto falta receber.
// 1ª vez: rode este script dentro do Scriptable e cole o código que o app copia em Ajustes › Widget do iPhone.
// Tamanhos: pequeno, médio, grande e na Tela Bloqueada (retângulo, círculo e linha).

const APP = "https://lucy666-code.github.io/volta-aos-palcos/";
const WORKER = "https://volta-aos-palcos-login.whosazzura666.workers.dev";
const ORIGIN = "https://lucy666-code.github.io";
const KC = "vp-widget-code";
const FM = FileManager.local();
const CACHE = FM.joinPath(FM.documentsDirectory(), "vp-widget-cache.json");
const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/* ---------- configuração (1ª vez) ---------- */
async function setup(force) {
  if (!force && Keychain.contains(KC)) return true;
  const a = new Alert();
  a.title = "Widget do Volta aos Palcos";
  a.message = "No app, vá em Ajustes › Widget do iPhone › Copiar código. Depois cole aqui.";
  a.addTextField("Cole o código aqui", Pasteboard.paste() && Pasteboard.paste().indexOf("VP1:") === 0 ? Pasteboard.paste() : "");
  a.addAction("Salvar");
  a.addCancelAction("Cancelar");
  if ((await a.presentAlert()) < 0) return false;
  const v = (a.textFieldValue(0) || "").trim();
  if (v.indexOf("VP1:") !== 0) { await aviso("Código inválido", "Copie de novo no app, em Ajustes › Widget do iPhone."); return false; }
  Keychain.set(KC, v);
  return true;
}
function code() {
  try { return JSON.parse(Data.fromBase64String(Keychain.get(KC).slice(4)).toRawString()); } catch (e) { return null; }
}
async function aviso(t, m) { const a = new Alert(); a.title = t; a.message = m; a.addAction("OK"); await a.presentAlert(); }

/* ---------- dados: Google Drive (mesmo arquivo da sincronização) + Google Agenda ---------- */
async function token(c) {
  const r = new Request(WORKER + "/refresh");
  r.method = "POST";
  r.headers = { "Content-Type": "text/plain", "Origin": ORIGIN };
  r.body = JSON.stringify({ rt: c.rt });
  const j = await r.loadJSON();
  if (!j.access_token) throw new Error(j.error === "invalid_grant" ? "login" : "rede");
  return j.access_token;
}
async function api(url, tk) {
  const r = new Request(url);
  r.headers = { Authorization: "Bearer " + tk };
  return await r.loadJSON();
}
async function load() {
  const c = code();
  if (!c || !c.rt) throw new Error("setup");
  const tk = await token(c);
  const L = await api("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&orderBy=createdTime&fields=files(id)&q=" + encodeURIComponent("name='volta-aos-palcos-dados.json'"), tk);
  if (!L.files || !L.files.length) throw new Error("sync");
  const S = await api("https://www.googleapis.com/drive/v3/files/" + L.files[0].id + "?alt=media", tk);
  let G = [];
  try {
    const a = new Date(), b = new Date(Date.now() + 150 * 864e5);
    const E = await api("https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&maxResults=50&q=GIG&timeMin=" + encodeURIComponent(a.toISOString()) + "&timeMax=" + encodeURIComponent(b.toISOString()), tk);
    G = (E.items || []).filter(e => /\bgig\b/i.test(e.summary || "") && e.start && e.start.dateTime).map(e => ({ t: (e.summary || "").replace(/\bgig\b/ig, "").replace(/\s+/g, " ").trim() || "Gig", at: loc(new Date(e.start.dateTime)), loc: e.location || "" }));
  } catch (e) { }
  const d = { S: S, G: G, t: Date.now() };
  FM.writeString(CACHE, JSON.stringify(d));
  return d;
}
function cached() { try { return FM.fileExists(CACHE) ? JSON.parse(FM.readString(CACHE)) : null; } catch (e) { return null; } }

/* ---------- contas do app (mesmas regras) ---------- */
const pad = n => String(n).padStart(2, "0");
function loc(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes()); }
function today() { return loc(new Date()).slice(0, 10); }
function dleft(at) { return Math.max(0, Math.round((new Date(at.slice(0, 10) + "T12:00") - new Date(today() + "T12:00")) / 864e5)); }
function brl(v) { return "R$ " + (Math.round(+v || 0)).toLocaleString("pt-BR"); }
function quando(at) { const d = new Date(at); return DIAS[d.getDay()] + " " + d.getDate() + " " + MES[d.getMonth()] + " · " + pad(d.getHours()) + "h" + (d.getMinutes() ? pad(d.getMinutes()) : ""); }
function compute(D) {
  const S = D.S || {}, now = loc(new Date()), td = today(), seen = {};
  let gigs = (S.gigs || []).filter(g => g.at && g.at >= now).map(g => ({ t: g.title || "Gig", at: g.at, loc: g.loc || "" }));
  gigs.forEach(g => seen[g.at] = 1);
  (D.G || []).forEach(g => { if (g.at >= now && !seen[g.at]) gigs.push(g); });
  if (S.cfg && S.cfg.gig && S.cfg.gig.slice(0, 16) >= now) gigs.push({ t: S.cfg.place || "Volta aos palcos", at: S.cfg.gig.slice(0, 16), loc: S.cfg.place || "" });
  gigs.sort((a, b) => a.at < b.at ? -1 : 1);
  const tasks = (S.tasks || []).filter(t => !t.done && t.due && t.due <= td).sort((a, b) => (a.due + (a.tm || "")) < (b.due + (b.tm || "")) ? -1 : 1);
  const late = tasks.filter(t => t.due < td).length;
  let pend = 0, lateP = 0;
  (S.pay || []).forEach(p => { if (p.st === "Recebido") return; const v = Math.max(0, +p.val || 0), s = Math.min(v, Math.max(0, +p.sinal || 0)); pend += v - s; if (p.date && p.date < td) lateP += v - s; });
  const ac = (S.cfg && S.cfg.ac) || "#3dff8f";
  return { gigs, next: gigs[0] || null, tasks, late, pend, lateP, ac: /^#[0-9a-f]{6}$/i.test(ac) ? ac : "#3dff8f", name: (S.cfg && S.cfg.name) || "" };
}

/* ---------- desenho ---------- */
function txt(st, s, size, color, weight, mono) {
  const t = st.addText(s);
  t.font = mono ? Font.boldMonospacedSystemFont(size) : weight === "b" ? Font.boldSystemFont(size) : weight === "h" ? Font.heavySystemFont(size) : Font.mediumSystemFont(size);
  t.textColor = color;
  return t;
}
const W = new Color("#ffffff"), MU = new Color("#ffffff", 0.55), MU2 = new Color("#ffffff", 0.35);
function bg(w) { const g = new LinearGradient(); g.colors = [new Color("#17171c"), new Color("#0a0a0d")]; g.locations = [0, 1]; w.backgroundGradient = g; }
function dias(n) { return n === 0 ? "HOJE" : n === 1 ? "AMANHÃ" : n + " DIAS"; }

function gigBlock(st, c, big) {
  const A = new Color(c.ac);
  txt(st, "PRÓXIMA GIG", 10, A, "b", true);
  st.addSpacer(4);
  if (!c.next) { txt(st, "Nenhuma marcada", big ? 18 : 15, W, "b"); st.addSpacer(2); txt(st, "Toque pra criar", 11, MU); return; }
  const n = dleft(c.next.at);
  const t = txt(st, dias(n), big ? 34 : 28, W, "h"); t.minimumScaleFactor = 0.6; t.lineLimit = 1;
  if (n === 0) { const d = st.addDate(new Date(c.next.at)); d.applyTimerStyle(); d.font = Font.boldMonospacedSystemFont(13); d.textColor = A; }
  st.addSpacer(2);
  const nm = txt(st, c.next.t, big ? 15 : 13, W, "b"); nm.lineLimit = 2;
  const q = txt(st, quando(c.next.at), 11, MU); q.lineLimit = 1;
}
function taskList(st, c, max) {
  const A = new Color(c.ac);
  const h = st.addStack(); h.centerAlignContent();
  txt(h, "HOJE", 10, A, "b", true);
  if (c.late) { h.addSpacer(6); txt(h, c.late + " ATRASADA" + (c.late > 1 ? "S" : ""), 9, new Color("#ff6b6b"), "b", true); }
  st.addSpacer(5);
  if (!c.tasks.length) { txt(st, "Nada pendente ✓", 13, MU); return; }
  c.tasks.slice(0, max).forEach(t => {
    const r = st.addStack(); r.centerAlignContent(); r.spacing = 6;
    const dot = txt(r, "○", 12, t.due < today() ? new Color("#ff6b6b") : MU, "b");
    const x = txt(r, t.title + (t.tm ? " · " + t.tm : ""), 12, W); x.lineLimit = 1;
    st.addSpacer(3);
  });
  if (c.tasks.length > max) txt(st, "+" + (c.tasks.length - max) + " no app", 10, MU2);
}
function money(st, c) {
  const r = st.addStack(); r.centerAlignContent();
  txt(r, "A RECEBER ", 9, MU, "b", true);
  txt(r, brl(c.pend), 12, W, "b");
  if (c.lateP) { r.addSpacer(6); txt(r, brl(c.lateP) + " atrasado", 10, new Color("#ff6b6b"), "b"); }
}

function build(c, fam, stale) {
  const w = new ListWidget();
  w.url = APP + "#painel";
  w.refreshAfterDate = new Date(Date.now() + 15 * 60e3);
  if (fam === "accessoryInline") {
    w.addText(c.next ? "🎧 " + dias(dleft(c.next.at)).toLowerCase() + " · " + c.next.t : "🎧 sem gig marcada");
    return w;
  }
  if (fam === "accessoryCircular") {
    w.addAccessoryWidgetBackground = true;
    const s = w.addStack(); s.layoutVertically(); s.centerAlignContent();
    const n = c.next ? dleft(c.next.at) : null;
    const a = s.addText(n == null ? "--" : n === 0 ? "HOJE" : String(n)); a.font = Font.heavySystemFont(n != null && n > 99 ? 16 : 22); a.centerAlignText();
    const b = s.addText(n == null || n === 0 ? "gig" : "dias"); b.font = Font.mediumSystemFont(10); b.centerAlignText();
    return w;
  }
  if (fam === "accessoryRectangular") {
    const s = w.addStack(); s.layoutVertically();
    const a = s.addText(c.next ? "GIG " + dias(dleft(c.next.at)) : "SEM GIG"); a.font = Font.heavySystemFont(14);
    const b = s.addText(c.next ? c.next.t : "Abra o app pra criar"); b.font = Font.mediumSystemFont(12); b.lineLimit = 1;
    const d = s.addText(c.tasks.length ? c.tasks.length + " tarefa" + (c.tasks.length > 1 ? "s" : "") + " hoje" : "Nada pendente"); d.font = Font.systemFont(11);
    return w;
  }
  bg(w);
  w.setPadding(14, 15, 12, 15);
  if (fam === "small") {
    gigBlock(w, c, false);
    w.addSpacer();
    if (c.tasks.length) txt(w, c.tasks.length + " tarefa" + (c.tasks.length > 1 ? "s" : "") + " hoje", 10, c.late ? new Color("#ff6b6b") : MU, "b", true);
  } else if (fam === "medium") {
    const row = w.addStack(); row.spacing = 14;
    const L = row.addStack(); L.layoutVertically(); L.size = new Size(128, 0); gigBlock(L, c, false); L.addSpacer();
    const R = row.addStack(); R.layoutVertically(); taskList(R, c, 3); R.addSpacer(); money(R, c);
  } else {
    gigBlock(w, c, true);
    w.addSpacer(12);
    if (c.gigs.length > 1) {
      txt(w, "DEPOIS", 10, new Color(c.ac), "b", true); w.addSpacer(4);
      c.gigs.slice(1, 4).forEach(g => { const r = w.addStack(); r.spacing = 8; const a = txt(r, g.t, 12, W, "b"); a.lineLimit = 1; r.addSpacer(); txt(r, quando(g.at), 11, MU); w.addSpacer(3); });
      w.addSpacer(10);
    }
    taskList(w, c, 5);
    w.addSpacer();
    money(w, c);
  }
  if (stale) { w.addSpacer(2); txt(w, "sem internet · dados de " + new Date(stale).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }), 8, MU2); }
  return w;
}
function msg(t, s) {
  const w = new ListWidget(); bg(w); w.url = APP + "#config";
  txt(w, "VOLTA AOS PALCOS", 10, new Color("#3dff8f"), "b", true); w.addSpacer(6);
  txt(w, t, 14, W, "b"); w.addSpacer(4); txt(w, s, 11, MU);
  return w;
}

/* ---------- roda ---------- */
const fam = config.widgetFamily || "medium";
if (config.runsInApp && !(await setup(false))) { Script.complete(); return; }
let D = null, stale = 0, err = "";
try { D = await load(); } catch (e) { err = e.message; D = cached(); if (D) stale = D.t; }
let w;
if (D) w = build(compute(D), fam, stale);
else if (err === "setup") w = msg("Falta configurar", "Abra o Scriptable e rode o script Volta aos Palcos uma vez.");
else if (err === "login") w = msg("Login do Google venceu", "Abra o app, entre de novo e copie um código novo em Ajustes.");
else if (err === "sync") w = msg("Ligue a sincronização", "No app: Ajustes › Google e sincronização › Mesmos dados no PC e no celular.");
else w = msg("Sem conexão", "Tento de novo em alguns minutos.");

if (config.runsInWidget) Script.setWidget(w);
else {
  const a = new Alert(); a.title = "Volta aos Palcos";
  a.message = D ? "Tudo certo. Agora segure na Tela de Início, toque em +, escolha Scriptable e, no widget, selecione este script." : "Não consegui ler os dados (" + (err || "?") + ").";
  a.addAction("Ver pequeno"); a.addAction("Ver médio"); a.addAction("Ver grande"); a.addAction("Trocar código"); a.addCancelAction("Fechar");
  const i = await a.presentAlert();
  if (i === 3) { await setup(true); }
  else if (i >= 0 && D) { const c = compute(D); const f = ["small", "medium", "large"][i]; const ww = build(c, f, stale); if (f === "small") await ww.presentSmall(); else if (f === "medium") await ww.presentMedium(); else await ww.presentLarge(); }
}
Script.complete();
