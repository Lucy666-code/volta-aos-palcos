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
const IATA = "__IATA__";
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
    cfg: { gig: cfg.gig || "", place: cfg.place || "", ac: cfg.ac || "", pix: cfg.pix || "", name: cfg.name || "", kit: cfg.kit == null ? null : String(cfg.kit), hs: (cfg.zoom && cfg.zoom.hs) || "transp", sairP: cfg.sairP || [], estr: cfg.estr || null, bpm: cfg.bpm || null, bpmH: (cfg.bpmH || []).slice(-12) },
    gigs: (S.gigs || []).filter(g => g.at).map(g => ({ id: g.id, title: g.title, at: g.at, loc: g.loc, addr: g.addr || "", val: g.val, who: g.who || "", end: g.end || "", lu: g.lu || "" })),
    gtk: (S.tasks || []).filter(t => t.gigId && !t.done).map(t => ({ gigId: t.gigId, title: t.title, sub: (t.sub || []).filter(x => !x.d).map(x => x.t).slice(0, 8) })),
    cts: (S.contacts || []).filter(x => x.name).map(x => ({ name: x.name, phone: String(x.phone || "").replace(/\D/g, ""), role: x.role || "", next: x.next || "" })).slice(0, 120),
    trips: (S.trips || []).filter(t => t.at && !t.done && t.at.slice(0, 10) >= td).sort((a, b) => a.at < b.at ? -1 : 1).slice(0, 3).map(t => ({ from: t.from, to: t.to, at: t.at, air: t.air, flight: t.flight, seat: t.seat, gate: t.gate, board: t.board, code: t.code, kind: t.kind, term: t.term || "", cls: t.cls || "", bag: t.bag || "", hotel: t.hotel || "", gig: t.gig || "" })),
    tasks: (S.tasks || []).filter(t => !t.done && t.due && t.due <= td).map(t => ({ title: t.title, due: t.due, tm: t.tm })),
    pay: (S.pay || []).filter(p => p.st !== "Recebido").map(p => ({ title: p.title || "", who: p.who || "", val: p.val, sinal: p.sinal, st: p.st, date: p.date })),
    tdn: (S.tasks || []).filter(t => t.done && t.due === td).length,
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
  const L = await api("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&pageSize=100&orderBy=modifiedTime%20desc&fields=files(id,name,modifiedTime,appProperties)&q=" + encodeURIComponent("name='volta-aos-palcos-dados.json' or name contains 'volta-aos-palcos-g-' or name contains 'volta-aos-palcos-m-' or name contains 'volta-aos-palcos-z-' or name='volta-aos-palcos-c.png'"), TK);
  FILES = L.files || [];
  const fd = FILES.filter(f => f.name === "volta-aos-palcos-dados.json")[0];
  if (!fd) throw new Error("sync");
  let d = await api("https://www.googleapis.com/drive/v3/files/" + fd.id + "?alt=media", TK);
  let G = (readJ(CACHE) || {}).G || [];
  if (Date.now() - T0 < 5000) try {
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
  if (f && TK && (meta[nm] !== f.modifiedTime || !FM.fileExists(p)) && Date.now() - T0 < 10000) {
    try { const r = new Request("https://www.googleapis.com/drive/v3/files/" + f.id + "?alt=media"); r.headers = { Authorization: "Bearer " + TK }; r.timeoutInterval = 6; const im = await r.loadImage(); FM.writeImage(p, im); meta[nm] = f.modifiedTime; FM.writeString(IMGMETA, JSON.stringify(meta)); return im; } catch (e) { }
  }
  if (FM.fileExists(p)) return FM.readImage(p);
  for (let j = 0; j < 4; j++) { const q = imgPath(j); if (FM.fileExists(q)) return FM.readImage(q); }
  return null;
}

/* mapa da cidade da próxima gig (ruas e água reais do OpenStreetMap, desenhado pelo app em alta resolução) */
let CITY = null, CERR = "";
async function getCity() {
  const nm = "volta-aos-palcos-c.png", p = FM.joinPath(DIR, "vp-c.png"), meta = readJ(IMGMETA) || {}, f = FILES.filter(x => x.name === nm)[0];
  if (f && TK && (meta[nm] !== f.modifiedTime || !FM.fileExists(p)) && Date.now() - T0 < 18000) {
    try { const r = new Request("https://www.googleapis.com/drive/v3/files/" + f.id + "?alt=media"); r.headers = { Authorization: "Bearer " + TK }; r.timeoutInterval = 8; const im = await r.loadImage(); FM.writeImage(p, im); meta[nm] = f.modifiedTime; meta.cAt = (f.appProperties || {}).at || ""; meta.cK = (f.appProperties || {}).k || ""; meta.cAp = f.appProperties || {}; FM.writeString(IMGMETA, JSON.stringify(meta)); return { img: im, at: meta.cAt, k: meta.cK, ap: meta.cAp }; } catch (e) { CERR = "baixar"; }
  }
  if (!f && !FM.fileExists(p)) CERR = "app";
  if (f && f.appProperties) { meta.cAp = f.appProperties; } // hotel/aeroporto podem mudar sem a imagem mudar
  return FM.fileExists(p) ? { img: FM.readImage(p), at: meta.cAt || "", k: meta.cK || "", ap: meta.cAp || {} } : null;
}


/* globo novo: bases desenhadas pelo app (volta-aos-palcos-m-<modelo>-<L|M|G>.png) + projeção em appProperties */
const MOD = {};
async function getModel(md, vk) {
  const nm = "volta-aos-palcos-m-" + md + "-" + vk + ".png", p = FM.joinPath(DIR, "vp-m-" + md + "-" + vk + ".png"), meta = readJ(IMGMETA) || {}, f = FILES.filter(x => x.name === nm)[0];
  let im = null;
  if (f && TK && (meta[nm] !== f.modifiedTime || !FM.fileExists(p)) && Date.now() - T0 < 20000) {
    try { const r = new Request("https://www.googleapis.com/drive/v3/files/" + f.id + "?alt=media"); r.headers = { Authorization: "Bearer " + TK }; r.timeoutInterval = 8; im = await r.loadImage(); FM.writeImage(p, im); meta[nm] = f.modifiedTime; meta["ap:" + nm] = f.appProperties || {}; FM.writeString(IMGMETA, JSON.stringify(meta)); } catch (e) { im = null; }
  }
  if (!im && FM.fileExists(p) && (!f || meta[nm] === f.modifiedTime || Date.now() - T0 >= 20000)) im = FM.readImage(p);
  const ap = (f && f.appProperties) || meta["ap:" + nm];
  if (!im || !ap || !ap.la) return;
  MOD[md] = { img: im, la: +ap.la, lo: +ap.lo, deg: +ap.deg, rc: +ap.rc };
}

/* ZOOM CONTÍNUO: arte pronta do app (volta-aos-palcos-z-<nivel>-<S|M|G|C>) + textos em appProperties */
const ZA = {};
function zLv(prm) { const q = nz(prm).replace(/\b(nitido|texto|imagem)\b/g, "").trim(); /* "cidade nitido" = teste com texto do próprio iPhone */ return !q ? "mundo" : /contin/.test(q) ? "cont" : /^pais/.test(q) ? "pais" : /^regiao/.test(q) ? "reg" : /cidade|noite/.test(q) ? "cid" : null; }
let ZHS = "transp";
function zKind(fam) { const cor = ZHS === "cor"; return fam === "small" || fam === "medium" ? (cor ? "K" : "A") : fam === "large" ? (cor ? "Q" : "B") : fam === "accessoryCircular" ? "C" : null; }
async function getZoom(lv, k) {
  const nm = "volta-aos-palcos-z-" + lv + "-" + k + ".png", p = FM.joinPath(DIR, "vp-z-" + lv + "-" + k + ".png"), meta = readJ(IMGMETA) || {}, f = FILES.filter(x => x.name === nm)[0];
  let im = null;
  if (f && TK && (meta[nm] !== f.modifiedTime || !FM.fileExists(p)) && Date.now() - T0 < 20000) {
    try { const r = new Request("https://www.googleapis.com/drive/v3/files/" + f.id + "?alt=media"); r.headers = { Authorization: "Bearer " + TK }; r.timeoutInterval = 8; im = await r.loadImage(); FM.writeImage(p, im); meta[nm] = f.modifiedTime; meta["ap:" + nm] = f.appProperties || {}; FM.writeString(IMGMETA, JSON.stringify(meta)); } catch (e) { im = null; }
  }
  if (!im && FM.fileExists(p)) im = FM.readImage(p);
  const ap = (f && f.appProperties) || meta["ap:" + nm];
  if (im && ap) ZA[lv + k] = { img: im, ap };
}
/* ================= contas (mesmas regras do app) ================= */
const pad = n => String(n).padStart(2, "0");
function loc(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes()); }
function today() { return loc(new Date()).slice(0, 10); }
function dleft(at) { return Math.max(0, Math.round((new Date(at.slice(0, 10) + "T12:00") - new Date(today() + "T12:00")) / 864e5)); }
function brl(v) { return "R$ " + Math.round(+v || 0).toLocaleString("pt-BR"); }
function pd(at) { at = String(at || ""); return new Date(at.length >= 16 ? at.slice(0, 16) : at.slice(0, 10) + "T12:00"); }
function dia(at) { const d = pd(at); return isNaN(d) ? "" : d.getDate() + " " + MES[d.getMonth()]; }
function limpa(t, ge) {
  let s = String(t || "").trim();
  if (ge) { const k = ge.k || [nz(ge.n)]; const m = s.match(/^(.*?)\s*[\/\-–·,|]\s*([^\/\-–·,|]+)$/); if (m && k.indexOf(nz(m[2]).trim()) >= 0) s = m[1].trim(); }
  return s || String(t || "");
}
function nz(t) { return String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
let CT = null;
const LKST = /(^|[^a-z])(rua|r|av|avenida|alameda|al|travessa|tv|praca|pca|estrada|estr|rodovia|rod|largo|viaduto|ponte|beco|ladeira|vila)\.?\s+(d[aeo]s?\s+)?$/;
function look(t) {
  t = nz(t); if (!t) return null;
  if (!CT) CT = CITIES_S.split("|").map(x => { const p = x.split(";"), n = p[0].split("/"); return { n: n[0], k: n.map(nz), la: +p[1], lo: +p[2], co: p[3] || "" }; });
  // mesma regra do app: ignora "rua São Paulo" e, com duas cidades no texto, fica com a última
  let b = null, be = -1, bl = 0, f = null, fl = 0;
  CT.forEach(c => c.k.forEach(k => { if (!k) return; let i = -1; while ((i = t.indexOf(k, i + 1)) >= 0) { const a = i === 0 || !/[a-z]/.test(t.charAt(i - 1)), z = i + k.length >= t.length || !/[a-z]/.test(t.charAt(i + k.length)); if (!a || !z) continue; if (k.length > fl) { f = c; fl = k.length; } if (LKST.test(t.slice(0, i))) continue; const e = i + k.length; if (e > be || (e === be && k.length > bl)) { b = c; be = e; bl = k.length; } } }));
  return b || f;
}
function contactOf(S, name) {
  const n = nz(String(name || "").replace(/\(.*?\)/g, "")).trim(); if (!n) return null;
  return (S.cts || []).filter(c => { const z = nz(String(c.name || "").replace(/\(.*?\)/g, "")).trim(); return z && (z === n || z.indexOf(n) === 0 || n.indexOf(z) === 0); })[0] || null;
}
function waLink(phone, text) { const ph = String(phone || "").replace(/\D/g, ""), wa = ph ? (ph.length <= 11 ? "55" + ph : ph) : ""; return "https://wa.me/" + wa + (text ? "?text=" + encodeURIComponent(text) : ""); }
function mapsLink(q) { return "http://maps.apple.com/?q=" + encodeURIComponent(q || ""); }
function cobrarText(o, c) {
  const p = o.p, v = Math.max(0, +p.val || 0), s_ = Math.min(v, Math.max(0, +p.sinal || 0)), who = String(p.who || "").replace(/\(.*?\)/g, "").trim().split(/\s+/)[0];
  return "Oi" + (who ? ", " + who : "") + "! Tudo certo? Passando pra lembrar do cachê de " + (p.title || "gig") + (p.date ? " (" + dia(p.date) + ")" : "") + ": " + brl(o.falta) + (s_ ? " (o sinal de " + brl(s_) + " já descontei)" : "") + "." + (c.pix ? "\nPix: " + c.pix : "") + "\nValeu demais!" + (c.me ? " " + c.me : "");
}
function compute(D) {
  const S = D || {}, now = loc(new Date()), td = today(), seen = {}, cfg = S.cfg || {};
  let all = (S.gigs || []).filter(g => g.at).map(g => ({ id: g.id, t: g.title || "Gig", at: g.at.slice(0, 16), loc: g.loc || "", val: +g.val || 0, who: g.who || "", end: g.end || "", lu: g.lu || "" }));
  all.forEach(g => seen[g.at] = 1);
  const kk = g => g.at.slice(0, 10) + nz(String(g.t || "").replace(/\bgig\b/ig, "")).replace(/[^a-z0-9]/g, "");
  all.forEach(g => seen[kk(g)] = 1);
  (D.G || []).forEach(g => { if (!seen[g.at] && !seen[kk(g)]) all.push(Object.assign({}, g)); });
  if (cfg.gig && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(cfg.gig) && !all.some(g => g.at.slice(0, 10) === cfg.gig.slice(0, 10))) all.push({ t: cfg.place || "Volta aos palcos", at: cfg.gig.slice(0, 16), loc: cfg.place || "" });
  all.forEach(g => { g.ge = look(g.loc) || look(g.t); g.t = limpa(g.t, g.ge); });
  all.sort((a, b) => a.at < b.at ? -1 : 1);
  const gigs = all.filter(g => g.at >= now), co = {};
  gigs.forEach(g => { if (g.ge) co[g.ge.co] = 1; });
  const tasks = (S.tasks || []).filter(t => !t.done && t.due && t.due <= td).sort((a, b) => (a.due + (a.tm || "")) < (b.due + (b.tm || "")) ? -1 : 1);
  let pend = 0, lateP = 0;
  (S.pay || []).forEach(p => { if (p.st === "Recebido") return; const v = Math.max(0, +p.val || 0), s = Math.min(v, Math.max(0, +p.sinal || 0)); pend += v - s; if (p.date && p.date < td) lateP += v - s; });
  const now_ = loc(new Date()), tl_ = (S.trips || []).filter(t => t.at), fut_ = tl_.filter(t => t.at.slice(0, 16) >= now_), hj_ = tl_.filter(t => t.at.slice(0, 10) === td);
  const trip = fut_.find(t => t.at.slice(0, 10) === td) || fut_[0] || hj_[hj_.length - 1] || null;
  if (trip) { trip.a = look(trip.from); trip.b = look(trip.to); }
  const trips = fut_.slice().sort((a, b) => a.at < b.at ? -1 : 1).map(t => { if (t !== trip) { t.a = look(t.from); t.b = look(t.to); } return t; });
  /* dia de gig: a gig de hoje (ou que começou há menos de 6 h) */
  const nowD = new Date(), live = all.filter(g => { const t = new Date(g.at); return t <= nowD && nowD - t < 6 * 36e5; }).pop() || null;
  const tod = live || all.filter(g => g.at >= now && g.at.slice(0, 10) === td)[0] || null;
  let gday = null;
  if (tod) {
    const kitL = (cfg.kit == null ? "Pen drives com o set (e um de backup)\nFones de ouvido\nCabo e adaptador RCA\nCarregador e bateria do celular\nHorário e rider confirmados com a casa\nRoupa do set" : cfg.kit).split(/\n/).map(x => x.trim()).filter(Boolean);
    const gt = (S.gtk || []).filter(t => t.gigId === tod.id), items = [];
    gt.forEach(t => { if (t.sub && t.sub.length) t.sub.forEach(x => items.push(x)); else items.push(t.title); });
    if (!gt.some(t => /equipamento/i.test(t.title))) kitL.forEach(x => items.push(x));
    const ct = contactOf(S, tod.who);
    gday = { g: tod, live: !!live, items: items.filter((x, i, a) => a.indexOf(x) === i), ct };
  }
  /* cobrar e retornar */
  const owe = (S.pay || []).filter(p => p.st !== "Recebido" && p.date && p.date < td && (+p.val || 0) > 0).map(p => { const v = Math.max(0, +p.val || 0), s_ = Math.min(v, Math.max(0, +p.sinal || 0)); return { p, falta: v - s_, ct: contactOf(S, p.who), days: Math.round((new Date(td + "T12:00") - new Date(p.date + "T12:00")) / 864e5) }; }).sort((a, b) => b.days - a.days);
  const ret = (S.cts || []).filter(x => x.next && x.next <= td).sort((a, b) => a.next < b.next ? -1 : 1);
  return { sair: cfg.sairP || [], estr: cfg.estr || null, bpm: cfg.bpm || null, bpmH: cfg.bpmH || [], allG: all, hs: cfg.hs || "transp", cts: S.cts || [], gtk: S.gtk || [], kit: cfg.kit == null ? null : String(cfg.kit), trips, gday, owe, ret, pix: cfg.pix || "", me: cfg.name || "", trip, tdn: S.tdn || 0, ct: S.ct || 0, po: S.po || 0, gigs, next: gigs[0] || null, nf: gigs.filter(g => g.ge).length, np: Object.keys(co).length, tasks, late: tasks.filter(t => t.due < td).length, pend, lateP, ac: /^#[0-9a-f]{6}$/i.test(cfg.ac || "") ? cfg.ac : "#3dff8f" };
}

/* ================= texto (mesmo estilo do card do Painel) ================= */
const WH = new Color("#ffffff"), MU = new Color("#ffffff", 0.58), MU2 = new Color("#ffffff", 0.38), RED = new Color("#ff6b6b");
function T(st, s, size, color, kind) {
  const t = st.addText(String(s));
  t.font = kind === "mono" ? Font.boldMonospacedSystemFont(size) : kind === "h" ? Font.heavySystemFont(size) : kind === "b" ? Font.boldSystemFont(size) : Font.mediumSystemFont(size);
  t.textColor = color;
  return t;
}
function hora(at) { const d = pd(at); return isNaN(d) ? "" : pad(d.getHours()) + "h" + (d.getMinutes() ? pad(d.getMinutes()) : ""); }
function semana(at) { const d = pd(at); return isNaN(d) ? "" : DIAS[d.getDay()]; }
/* contagem grande: "103 DIAS", "AMANHÃ", "HOJE" com relógio */
/* linha com nome da gig e quando/onde */
/* resumo do dia em chips */
function bgCard(w) { const g = new LinearGradient(); g.colors = [new Color("#1c1c20"), new Color("#0c0c0e")]; g.locations = [0, 1]; w.backgroundGradient = g; }
function header(st) { T(st, "◉ RADAR DE FESTAS", 9, MU, "mono"); }

/* ===== mapa com zoom na cidade da gig (Tela Bloqueada): desenhado aqui mesmo, linhas e pontos brancos ===== */
let RG = null;
function rings() {
  if (RG) return RG;
  // longitude "desembrulhada" em cada contorno (Eurásia, África e Alasca cruzam os 180°) + cópia deslocada de 360° quando passa da borda:
  // assim todo teste de terra e todo contorno funcionam sem pular continentes
  RG = [];
  RINGS_S.split("|").forEach(l => { const a = l.split(","); let x = +a[0], y = +a[1], prev = null, off = 0; const o = []; for (let i = 0; ;) { let lo = x / 4 * RAD; if (prev !== null) { const d = lo + off - prev; if (d > Math.PI) off -= 2 * Math.PI; else if (d < -Math.PI) off += 2 * Math.PI; } lo += off; prev = lo; o.push(y / 4 * RAD, lo); i += 2; if (i >= a.length) break; x += +a[i]; y += +a[i + 1]; }
    RG.push(o); let mn = 9, mx = -9; for (let j = 1; j < o.length; j += 2) { mn = Math.min(mn, o[j]); mx = Math.max(mx, o[j]); }
    if (mx > Math.PI) RG.push(o.map((v, j) => j % 2 ? v - 2 * Math.PI : v)); if (mn < -Math.PI) RG.push(o.map((v, j) => j % 2 ? v + 2 * Math.PI : v)); });
  return RG;
}
const SCALE = Math.min(3, Math.max(2, Device.screenScale ? Device.screenScale() : 3));
const px = pt => Math.round(pt * SCALE);
function zoomMap(S, c, label, deg, faint, center, opt) {
  opt = opt || {}; const SUN = opt.sun ? [Math.sin(opt.sun.la * RAD), Math.cos(opt.sun.la * RAD), opt.sun.lo * RAD] : null;
  const lit = (la, lo) => { if (!SUN) return 1; const k_ = Math.sin(la * RAD) * SUN[0] + Math.cos(la * RAD) * SUN[1] * Math.cos(lo * RAD - SUN[2]); return k_ > 0.08 ? 1 : k_ < -0.08 ? 0.5 : 0.5 + 0.5 * (k_ + 0.08) / 0.16; };
  const ctx = new DrawContext(); ctx.size = new Size(S, S); ctx.opaque = false; ctx.respectScreenScale = false;
  const g0 = center || (c && c.next && c.next.ge ? c.next.ge : { la: -23.55, lo: -46.63, n: "" });
  const PL = faint === "plain";
  const la0 = g0.la * RAD, lo0 = g0.lo * RAD, sa = Math.sin(la0), ca = Math.cos(la0), H = S / 2, W = S / 144;
  deg = deg || 15; const full = deg >= 80, span = deg * RAD, Rc = H - 3 * W, R = Rc / Math.sin(Math.min(span, Math.PI / 2)) * (opt.far || 1);
  const P = (la, lo) => { const cl = Math.cos(la), dl = lo - lo0, cd = Math.cos(dl); return { x: H + R * cl * Math.sin(dl), y: H - R * (ca * Math.sin(la) - sa * cl * cd), z: sa * Math.sin(la) + ca * cl * cd }; };
  const inC = (p, m) => p.z > 0 && Math.hypot(p.x - H, p.y - H) < Rc - (m || 0);
  const TG = faint === "target", FA = faint === true ? 0.17 : 1, wc_ = a => new Color("#ffffff", Math.max(0, Math.min(1, a * FA)));
  const dot = (x, y, r, a) => { ctx.setFillColor(wc_(a)); ctx.fillEllipse(new Rect(x - r, y - r, r * 2, r * 2)); };
  const stroke = (pts, col, lw) => { const path = new Path(); let pen = false, any = false; pts.forEach(p => { if (inC(p, 0.5)) { if (pen) path.addLine(new Point(p.x, p.y)); else path.move(new Point(p.x, p.y)); pen = true; any = true; } else pen = false; }); if (any) { ctx.addPath(path); ctx.setStrokeColor(col); ctx.setLineWidth(lw); ctx.strokePath(); } };
  const line = (x1, y1, x2, y2, a, lw) => { const p = new Path(); p.move(new Point(x1, y1)); p.addLine(new Point(x2, y2)); ctx.addPath(p); ctx.setStrokeColor(wc_(a)); ctx.setLineWidth(lw); ctx.strokePath(); };
  // profundidade: brilho interno da esfera (mais claro no centro)
  for (let i = 10; i >= 1; i--) dot(H - Rc * 0.18, H - Rc * 0.2, Rc * (0.25 + i * 0.075), 0.012);
  // grade de latitude/longitude
  const gs = full ? 30 : deg > 25 ? 10 : deg < 10 ? 2 : 5, ext = full ? 180 : deg * 1.8, L0 = Math.round(g0.lo / gs) * gs, A0 = Math.round(g0.la / gs) * gs, ls = full ? 3 : 1;
  for (let lo = L0 - ext; lo <= L0 + ext; lo += gs) { const pts = []; for (let la = Math.max(-88, A0 - ext); la <= Math.min(88, A0 + ext); la += ls) pts.push(P(la * RAD, lo * RAD)); stroke(pts, wc_(0.14), 0.9 * W); }
  for (let la = Math.max(-80, A0 - ext); la <= Math.min(80, A0 + ext); la += gs) { const pts = []; for (let lo = L0 - ext; lo <= L0 + ext; lo += ls) pts.push(P(la * RAD, lo * RAD)); stroke(pts, wc_(0.14), 0.9 * W); }
  // continentes em lat/lon (pontinhos sobre a esfera: maiores e mais claros no centro = profundidade)
  const RS = rings().map(A => { let a0 = 9, a1 = -9, o0 = 9, o1 = -9; for (let j = 0; j < A.length; j += 2) { a0 = Math.min(a0, A[j]); a1 = Math.max(a1, A[j]); o0 = Math.min(o0, A[j + 1]); o1 = Math.max(o1, A[j + 1]); } return { A, a0, a1, o0, o1 }; }).filter(q => q.a0 > -1.15);
  const near = full ? RS : RS.filter(q => { const cla = Math.max(q.a0, Math.min(q.a1, la0)), clo = Math.max(q.o0, Math.min(q.o1, lo0)); return Math.acos(Math.max(-1, Math.min(1, sa * Math.sin(cla) + ca * Math.cos(cla) * Math.cos(clo - lo0)))) < span * 1.7; });
  const land = (la, lo) => { for (const q of near) { if (la < q.a0 || la > q.a1 || lo < q.o0 || lo > q.o1) continue; const A = q.A; let o = false; for (let i = 0, j = A.length - 2; i < A.length; j = i, i += 2) { const ya = A[i], xa = A[i + 1], yb = A[j], xb = A[j + 1]; if ((ya > la) !== (yb > la) && lo < (xb - xa) * (la - ya) / (yb - ya) + xa) o = !o; } if (o) return true; } return false; };
  const st = full ? 2.6 : Math.max(0.18, deg * 0.042), lr = full ? 180 : ext;
  let k = 0;
  for (let la = Math.max(-84, g0.la - lr); la <= Math.min(84, g0.la + lr); la += st) {
    const cosla = Math.cos(la * RAD), stl = st / Math.max(0.2, cosla), LR = la * RAD, xs = [];
    // linha de varredura: onde a terra começa e termina nesta latitude (uma conta por linha, não por ponto)
    for (const q of near) { if (LR < q.a0 || LR > q.a1) continue; const A = q.A; for (let i = 0, j = A.length - 2; i < A.length; j = i, i += 2) { const ya = A[i], yb = A[j]; if ((ya > LR) !== (yb > LR)) xs.push(((A[j + 1] - A[i + 1]) * (LR - ya) / (yb - ya) + A[i + 1]) / RAD); } }
    xs.sort((u, v) => u - v);
    const isLand = L => { let n_ = 0; for (let i = 0; i < xs.length && xs[i] < L; i++) n_++; return n_ % 2 === 1; };
    for (let lo = g0.lo - lr; lo <= g0.lo + lr; lo += stl) {
      const p = P(la * RAD, lo * RAD); if (!inC(p, 1.5 * W)) continue; k++;
      const dz = full ? p.z : 1 - Math.hypot(p.x - H, p.y - H) / Rc;
      let L = lo; while (L > 180) L -= 360; while (L < -180) L += 360;
      const lf = lit(la, L);
      if (isLand(L)) dot(p.x, p.y, (full ? 0.75 + 0.85 * p.z : 1.05 + 0.35 * dz) * W, (0.28 + 0.62 * dz) * lf);
      else if (SUN && lf > 0.5) dot(p.x, p.y, 0.6 * W, 0.12 + 0.22 * dz);
      else if (k % 3 === 0) dot(p.x, p.y, 0.45 * W, (0.05 + 0.1 * dz) * (SUN ? 0.5 : 1));
    }
  }
  if (opt.far) { ctx.setStrokeColor(wc_(0.55)); ctx.setLineWidth(1.1 * W); ctx.strokeEllipse(new Rect(H - R, H - R, R * 2, R * 2)); for (let i = 1; i <= 5; i++) { ctx.setStrokeColor(wc_(0.05 - i * 0.008)); ctx.setLineWidth(1.4 * W); ctx.strokeEllipse(new Rect(H - R - i * 1.6 * W, H - R - i * 1.6 * W, (R + i * 1.6 * W) * 2, (R + i * 1.6 * W) * 2)); } }
  // linha da costa
  near.forEach(q => { const pts = []; for (let j = 0; j < q.A.length; j += 2) pts.push(P(q.A[j], q.A[j + 1])); if (pts.length > 2) stroke(pts.concat([pts[0]]), wc_((full ? 0.75 : 0.85) * (SUN ? 0.9 : 1)), (full ? 1 : 1.25) * W); });
  if (opt.after) opt.after({ ctx, P, inC, stroke, dot, line, wc_, H, W, Rc, R, land });
  // rota até as próximas gigs
  if (c && c.gigs && !PL) {
    const vis = c.gigs.filter(g => g.ge).slice(0, 5).map(g => P(g.ge.la * RAD, g.ge.lo * RAD));
    for (let i = 0; i + 1 < vis.length; i++) { const a = vis[i], b = vis[i + 1]; for (let t = 0; t < 1; t += 0.08) { const p1 = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: 1 }, p2 = { x: a.x + (b.x - a.x) * (t + 0.04), y: a.y + (b.y - a.y) * (t + 0.04), z: 1 }; stroke([p1, p2], wc_(0.75), 1.2 * W); } }
    vis.slice(1).forEach(p => { if (inC(p, 4)) { dot(p.x, p.y, 4.5 * W, 0.25); dot(p.x, p.y, 2.4 * W, 1); } });
  }
  if (faint === true) return ctx.getImage();
  if (TG) {
    // zoom máximo: mira travada na cidade
    const km = R / 6371;
    [[100, "100"], [300, "300KM"]].forEach(r => { const rr = r[0] * km; if (rr > Rc - 12 * W) return; const N = 48; for (let i = 0; i < N; i += 2) { const a1 = i / N * Math.PI * 2, a2 = (i + 1) / N * Math.PI * 2; line(H + Math.cos(a1) * rr, H + Math.sin(a1) * rr, H + Math.cos(a2) * rr, H + Math.sin(a2) * rr, 0.45, 1 * W); } ctx.setFont(Font.boldMonospacedSystemFont(6.8 * W)); ctx.setTextColor(wc_(0.8)); ctx.setTextAlignedRight(); ctx.drawTextInRect(r[1], new Rect(H + rr - 42 * W, H - 10 * W, 40 * W, 9 * W)); });
    [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(v => line(H + v[0] * 9 * W, H + v[1] * 9 * W, H + v[0] * (Rc - 6 * W), H + v[1] * (Rc - 6 * W), 0.35, 0.9 * W));
    const b = 13 * W, l = 6 * W; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(v => { line(H + v[0] * b, H + v[1] * b, H + v[0] * (b - l), H + v[1] * b, 1, 1.6 * W); line(H + v[0] * b, H + v[1] * b, H + v[0] * b, H + v[1] * (b - l), 1, 1.6 * W); });
    dot(H, H, 6 * W, 0.25); dot(H, H, 3.2 * W, 1);
    if (g0.n) { ctx.setFont(Font.boldMonospacedSystemFont(8 * W)); ctx.setTextColor(wc_(0.95)); ctx.setTextAlignedCenter(); ctx.drawTextInRect(g0.n.toUpperCase(), new Rect(0, H - 40 * W, S, 11 * W)); }
    for (let d = 0; d < 360; d += 5) { const a = d * RAD, M = d % 30 === 0, r1 = Rc - 0.5 * W, r2 = Rc - (M ? 6 : 3) * W; line(H + Math.cos(a) * r1, H + Math.sin(a) * r1, H + Math.cos(a) * r2, H + Math.sin(a) * r2, M ? 0.7 : 0.3, (M ? 1.3 : 0.9) * W); }
    ctx.setStrokeColor(wc_(0.75)); ctx.setLineWidth(1.6 * W); ctx.strokeEllipse(new Rect(H - Rc, H - Rc, Rc * 2, Rc * 2));
    return ctx.getImage();
  }
  if (!PL) {
  // varredura do radar saindo da cidade (gira a cada atualização)
  const a0 = (Date.now() / 6e4 % 60) / 60 * Math.PI * 2;
  if (!opt.noSweep) for (let i = 0; i < 26; i++) { const a = a0 - i * 0.03, r = Math.min(Rc - 2 * W, R - W); line(H, H, H + Math.cos(a) * r, H + Math.sin(a) * r, 0.32 * (1 - i / 26), 1.6 * W); }
  // cidade: mira + ondas de radar
  [[22, 0.18], [15, 0.4], [9, 0.85]].forEach(r => { ctx.setStrokeColor(wc_(r[1])); ctx.setLineWidth(1.3 * W); ctx.strokeEllipse(new Rect(H - r[0] * W, H - r[0] * W, r[0] * 2 * W, r[0] * 2 * W)); });
  [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(v => line(H + v[0] * 12 * W, H + v[1] * 12 * W, H + v[0] * 18 * W, H + v[1] * 18 * W, 0.9, 1.4 * W));
  dot(H, H, 4.6 * W, 1);
  }
  // bezel graduado + aro duplo
  for (let d = 0; d < 360; d += 5) { const a = d * RAD, M = d % 30 === 0, r1 = Rc - 0.5 * W, r2 = Rc - (M ? 6 : 3) * W; line(H + Math.cos(a) * r1, H + Math.sin(a) * r1, H + Math.cos(a) * r2, H + Math.sin(a) * r2, M ? 0.7 : 0.3, (M ? 1.3 : 0.9) * W); }
  ctx.setStrokeColor(wc_(0.75)); ctx.setLineWidth(1.6 * W); ctx.strokeEllipse(new Rect(H - Rc, H - Rc, Rc * 2, Rc * 2));
  ctx.setStrokeColor(wc_(0.22)); ctx.setLineWidth(0.9 * W); ctx.strokeEllipse(new Rect(H - Rc + 8 * W, H - Rc + 8 * W, (Rc - 8 * W) * 2, (Rc - 8 * W) * 2));
  if (label === "@city" && g0.n) { const fs = 14 * W; ctx.setTextAlignedCenter(); ctx.setFont(Font.heavyMonospacedSystemFont ? Font.heavyMonospacedSystemFont(fs) : Font.boldMonospacedSystemFont(fs)); ctx.setTextColor(wc_(1)); ctx.drawTextInRect(g0.n.toUpperCase(), new Rect(0, H + 25 * W, S, fs + 6)); label = ""; }
  if (label) { ctx.setTextAlignedCenter(); ctx.setFont(Font.heavySystemFont(19 * W)); ctx.setTextColor(wc_(1)); ctx.drawTextInRect(label, new Rect(0, S * 0.69, S, 24 * W)); }
  return ctx.getImage();
}
function famWH(f) {
  const w = Device.screenSize().width;
  const T_ = w >= 430 ? [170, 364, 382] : w >= 414 ? [169, 360, 379] : w >= 390 ? [158, 338, 354] : w >= 375 ? [148, 321, 324] : [141, 292, 311];
  return f === "small" ? [T_[0], T_[0]] : f === "large" ? [T_[1], T_[2]] : [T_[1], T_[0]];
}
function coord(ge) { if (!ge) return ["", ""]; return [Math.abs(ge.la).toFixed(2) + "°" + (ge.la < 0 ? "S" : "N"), Math.abs(ge.lo).toFixed(2) + "°" + (ge.lo < 0 ? "W" : "E")]; }
/* caneta: desenha em pontos (pt) numa tela na escala real do iPhone */
function pen(wpt, hpt, z) {
  const s = Math.min(3, Device.screenScale ? Device.screenScale() : 3) * (z || 1), ctx = new DrawContext(); // z: desenha maior mantendo as medidas (nitidez na Tela de Início)
  ctx.size = new Size(Math.round(wpt * s), Math.round(hpt * s)); ctx.opaque = false; ctx.respectScreenScale = false;
  const X = v => v * s, P = {
    ctx, s, X,
    line(x1, y1, x2, y2, col, lw) { const p = new Path(); p.move(new Point(X(x1), X(y1))); p.addLine(new Point(X(x2), X(y2))); ctx.addPath(p); ctx.setStrokeColor(col); ctx.setLineWidth(X(lw)); ctx.strokePath(); },
    circ(x, y, r, col, fill, lw) { const R_ = new Rect(X(x - r), X(y - r), X(r * 2), X(r * 2)); if (fill) { ctx.setFillColor(col); ctx.fillEllipse(R_); } else { ctx.setStrokeColor(col); ctx.setLineWidth(X(lw || 1)); ctx.strokeEllipse(R_); } },
    rrect(x, y, w, h, r, col, fill, lw) { const p = new Path(); p.addRoundedRect(new Rect(X(x), X(y), X(w), X(h)), X(r), X(r)); ctx.addPath(p); if (fill) { ctx.setFillColor(col); ctx.fillPath(); } else { ctx.setStrokeColor(col); ctx.setLineWidth(X(lw || 1)); ctx.strokePath(); } },
    text(t, x, y, w, fs, font, col, al) { ctx.setFont(font(X(fs))); ctx.setTextColor(col); if (al === "r") ctx.setTextAlignedRight(); else if (al === "c") ctx.setTextAlignedCenter(); else ctx.setTextAlignedLeft(); ctx.drawTextInRect(String(t), new Rect(X(x), X(y), X(w), X(fs * 1.35))); },
    img() { return ctx.getImage(); }
  };
  return P;
}
const wc = a => new Color("#ffffff", a);
/* ícones de linha fina, estilo do app */
function icon(name, z, a, colHex) {
  const P = pen(z, z), col = new Color(colHex || "#ffffff", a == null ? 0.85 : a), lw = Math.max(1, z / 9);
  const d = {
    cal: () => { P.rrect(0.5, z * 0.15, z - 1, z * 0.82, z * 0.18, col, false, lw); P.line(0.5, z * 0.42, z - 0.5, z * 0.42, col, lw); P.line(z * 0.3, 0.5, z * 0.3, z * 0.25, col, lw); P.line(z * 0.7, 0.5, z * 0.7, z * 0.25, col, lw); },
    clock: () => { P.circ(z / 2, z / 2, z / 2 - 0.6, col, false, lw); P.line(z / 2, z / 2, z / 2, z * 0.22, col, lw); P.line(z / 2, z / 2, z * 0.72, z * 0.6, col, lw); },
    pin: () => { P.circ(z / 2, z * 0.38, z * 0.33, col, false, lw); P.circ(z / 2, z * 0.38, z * 0.1, col, true); P.line(z * 0.27, z * 0.62, z / 2, z - 0.5, col, lw); P.line(z * 0.73, z * 0.62, z / 2, z - 0.5, col, lw); },
    check: () => { P.rrect(0.6, 0.6, z - 1.2, z - 1.2, z * 0.25, col, false, lw); const p = new Path(); p.move(new Point(P.X(z * 0.26), P.X(z * 0.52))); p.addLine(new Point(P.X(z * 0.43), P.X(z * 0.7))); p.addLine(new Point(P.X(z * 0.76), P.X(z * 0.32))); P.ctx.addPath(p); P.ctx.setStrokeColor(col); P.ctx.setLineWidth(P.X(lw * 1.15)); P.ctx.strokePath(); },
    box: () => { P.rrect(0.6, 0.6, z - 1.2, z - 1.2, z * 0.25, col, false, lw); },
    cash: () => { P.rrect(0.5, z * 0.2, z - 1, z * 0.6, z * 0.12, col, false, lw); P.circ(z / 2, z / 2, z * 0.14, col, false, lw); },
    user: () => { P.circ(z / 2, z * 0.32, z * 0.2, col, false, lw); const p = new Path(); for (let i = 0; i <= 20; i++) { const a = Math.PI + Math.PI * i / 20, pt = new Point(P.X(z / 2 + Math.cos(a) * z * 0.38), P.X(z * 0.98 + Math.sin(a) * z * 0.38)); if (i) p.addLine(pt); else p.move(pt); } P.ctx.addPath(p); P.ctx.setStrokeColor(col); P.ctx.setLineWidth(P.X(lw)); P.ctx.strokePath(); },
    play: () => { P.rrect(0.5, 0.5, z - 1, z - 1, z * 0.25, col, false, lw); const p = new Path(); p.move(new Point(P.X(z * 0.4), P.X(z * 0.3))); p.addLine(new Point(P.X(z * 0.72), P.X(z * 0.5))); p.addLine(new Point(P.X(z * 0.4), P.X(z * 0.7))); p.closeSubpath(); P.ctx.addPath(p); P.ctx.setFillColor(col); P.ctx.fillPath(); },
    chat: () => { P.rrect(0.6, 0.6, z - 1.2, z * 0.72, z * 0.25, col, false, lw); const p = new Path(); p.move(new Point(P.X(z * 0.28), P.X(z * 0.7))); p.addLine(new Point(P.X(z * 0.2), P.X(z - 0.6))); p.addLine(new Point(P.X(z * 0.48), P.X(z * 0.72))); P.ctx.addPath(p); P.ctx.setStrokeColor(col); P.ctx.setLineWidth(P.X(lw)); P.ctx.strokePath(); [0.3, 0.5, 0.7].forEach(x => P.circ(z * x, z * 0.36, z * 0.06, col, true)); },
    radar: () => { P.circ(z / 2, z / 2, z / 2 - 0.6, col, false, lw); P.circ(z / 2, z / 2, z * 0.25, col, false, lw); P.circ(z / 2, z / 2, z * 0.09, col, true); P.line(z / 2, z / 2, z * 0.9, z * 0.18, col, lw); }
  };
  (d[name] || d.radar)();
  return P.img();
}
/* medidor de LEDs estilo VU: acende conforme a gig chega (120 dias = vazio) */
function vu(n, wpt, hpt, ac) {
  const h = hpt || 6, P = pen(wpt, h), segs = Math.max(10, Math.round(wpt / 8)), gap = 1.6, sw = (wpt - gap * (segs - 1)) / segs;
  const lit = n == null ? 0 : Math.max(1, Math.round(segs * (1 - Math.min(n, 120) / 120)));
  for (let i = 0; i < segs; i++) P.rrect(i * (sw + gap), 0.5, sw, h - 1, Math.min(1.4, sw / 3), i < lit ? new Color(ac, 0.5 + 0.5 * i / segs) : wc(0.14), true);
  return P.img();
}
/* globo instrumentado: globo do app + anel de graduação + mira + órbita com profundidade + leituras */
function globeAny(c, img, S, opt) { return lensNew(c, "mundo", S, S >= 150 ? 3 : S >= 100 ? 2 : 1) || globeHUD(c, img, S, opt); }
function globeHUD(c, img, S, opt) {
  opt = opt || {}; const P = pen(S, S), k = S / 150, AC = c.ac || "#3dff8f", ac = a => new Color(AC, a);
  const gr = S / 2 - 21 * k, gx = S / 2, gy = S / 2;
  for (let i = 8; i >= 1; i--) P.circ(gx, gy, gr * (1 + i * 0.04), ac(0.012), true);
  P.circ(gx, gy, gr, wc(0.04), true);
  const orb = front => { const p = new Path(); let first = true; for (let i = 0; i <= 64; i++) { const a = (front ? 0 : Math.PI) + Math.PI * i / 64, ox = gx + Math.cos(a) * gr * 1.3, oy = gy + Math.sin(a) * gr * 0.33 - Math.cos(a) * gr * 0.1; if (!front && Math.hypot(ox - gx, oy - gy) < gr + 0.5) { first = true; continue; } const pt = new Point(P.X(ox), P.X(oy)); if (first) { p.move(pt); first = false; } else p.addLine(pt); } P.ctx.addPath(p); P.ctx.setStrokeColor(front ? wc(0.45) : wc(0.15)); P.ctx.setLineWidth(P.X(front ? 1.1 : 0.8)); P.ctx.strokePath(); };
  orb(false);
  if (img) { const q = gr * 2.75; P.ctx.drawImageInRect(img, new Rect(P.X(gx - q / 2), P.X(gy - q / 2), P.X(q), P.X(q))); }
  else { const z = zoomMap(Math.round(gr * 2 * P.s), c, "", 90), q = gr * 2; P.ctx.drawImageInRect(z, new Rect(P.X(gx - q / 2), P.X(gy - q / 2), P.X(q), P.X(q))); }
  P.circ(gx, gy, gr, wc(0.55), false, 1);
  for (let d = 0; d < 360; d += 6) { const a = d * RAD, M = d % 30 === 0, r1 = gr + 5 * k, r2 = gr + (M ? 10 : 7.5) * k; P.line(gx + Math.cos(a) * r1, gy + Math.sin(a) * r1, gx + Math.cos(a) * r2, gy + Math.sin(a) * r2, wc(M ? 0.55 : 0.22), M ? 1.1 : 0.8); }
  [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(v => P.line(gx + v[0] * (gr + 13 * k), gy + v[1] * (gr + 13 * k), gx + v[0] * (gr + 19 * k), gy + v[1] * (gr + 19 * k), ac(0.95), 1.4));
  orb(true);
  { const a = 0.33 * Math.PI, ox = gx + Math.cos(a) * gr * 1.3, oy = gy + Math.sin(a) * gr * 0.33 - Math.cos(a) * gr * 0.1; P.circ(ox, oy, 4 * k, ac(0.3), true); P.circ(ox, oy, 1.8 * Math.max(0.8, k), wc(1), true); }
  if (opt.read) {
    const M = Font.boldMonospacedSystemFont, n = c.gigs.length;
    P.text(n + (n === 1 ? " GIG" : " GIGS"), S - 48, 2, 46, 6.8, M, wc(0.62), "r"); P.text("NO RADAR", S - 48, 11, 46, 6, M, wc(0.42), "r");
    if (c.next && c.next.ge) { const q = coord(c.next.ge); P.text(q[0], S - 52, S - 22, 50, 6.6, M, wc(0.55), "r"); P.text(q[1], S - 52, S - 13, 50, 6.6, M, wc(0.55), "r"); }
    [[1, 1, 1, 1], [S - 1, 1, -1, 1], [1, S - 1, 1, -1], [S - 1, S - 1, -1, -1]].forEach(v => { P.line(v[0], v[1], v[0] + 9 * v[2], v[1], wc(0.4), 1); P.line(v[0], v[1], v[0], v[1] + 9 * v[3], wc(0.4), 1); });
  }
  return P.img();
}
/* moldura de fundo (pontos + cantoneiras). No modo Transparente o iPhone tira o fundo: aí some sem estragar nada */
function frameBg(f) {
  const wh = famWH(f), P = pen(wh[0], wh[1]);
  P.rrect(0, 0, wh[0], wh[1], 0, new Color("#121216", 1), true);
  for (let y = 7; y < wh[1]; y += 9) for (let x = 7; x < wh[0]; x += 9) P.circ(x, y, 0.45, wc(0.07), true);
  [[7, 7, 1, 1], [wh[0] - 7, 7, -1, 1], [7, wh[1] - 7, 1, -1], [wh[0] - 7, wh[1] - 7, -1, -1]].forEach(k => { P.line(k[0], k[1], k[0] + 10 * k[2], k[1], wc(0.45), 1.1); P.line(k[0], k[1], k[0], k[1] + 10 * k[3], wc(0.45), 1.1); });
  return P.img();
}
/* peças de texto nativo (sempre nítidas) */
function rowIcon(st, ic, t, size, col) { const r = st.addStack(); r.centerAlignContent(); r.spacing = 4; const i = r.addImage(icon(ic, size, 0.78)); i.imageSize = new Size(size, size); const x = T(r, t, size + 1.5, col || MU); x.lineLimit = 1; x.minimumScaleFactor = 0.75; return r; }
function countBig(st, c, fs) {
  const n = c.next ? dleft(c.next.at) : null, r = st.addStack(); r.bottomAlignContent(); r.spacing = 5;
  if (n == null) { const a = T(r, "SEM GIG", fs * 0.6, WH, "h"); a.lineLimit = 1; return; }
  if (n <= 1) {
    const a = T(r, n === 0 ? "HOJE" : "AMANHÃ", fs <= 34 ? (n === 0 ? 20 : 15) : fs * (n === 0 ? 0.8 : 0.62), WH, "h"); a.lineLimit = 1; a.minimumScaleFactor = 0.5;
    if (n === 0 && new Date(c.next.at) > new Date()) { const q = st.addStack(); q.centerAlignContent(); q.spacing = 4; T(q, "EM", fs * 0.2, MU2, "mono"); const d = q.addDate(new Date(c.next.at)); d.applyTimerStyle(); d.font = Font.boldMonospacedSystemFont(fs * 0.3); d.textColor = new Color(c.ac); d.lineLimit = 1; }
    else if (n === 0) T(st, "AGORA", fs * 0.24, new Color(c.ac), "mono");
    return;
  }
  const a = T(r, String(n), fs, WH, "h"); a.lineLimit = 1; a.minimumScaleFactor = 0.5;
  const v = r.addStack(); v.layoutVertically(); T(v, "FALTAM", fs * 0.17, MU2, "mono"); T(v, "DIAS", fs * 0.29, new Color(c.ac), "mono"); v.addSpacer(fs * 0.12);
}
function chip(st, ic, t, warn) { const b = st.addStack(); b.centerAlignContent(); b.setPadding(3, 6, 3, 7); b.cornerRadius = 9; b.spacing = 4; b.backgroundColor = warn ? new Color("#ff6b6b", 0.16) : wc(0.1); b.borderWidth = 1; b.borderColor = warn ? new Color("#ff6b6b", 0.8) : wc(0.22); const i = b.addImage(icon(ic, 9, 0.9, warn ? "#ff6b6b" : "#ffffff")); i.imageSize = new Size(9, 9); const x = T(b, t, 9.5, warn ? RED : WH, "b"); x.lineLimit = 1; x.minimumScaleFactor = 0.8; }
function chips2(st, c, max) {
  const r = st.addStack(); r.centerAlignContent(); r.spacing = 5; let k = 0; const add = (ic, t, w_) => { if (k < max) { chip(r, ic, t, w_); k++; } };
  if (c.tasks.length) add(c.late ? "box" : "check", c.tasks.length + " tarefa" + (c.tasks.length > 1 ? "s" : ""), c.late > 0);
  if (c.lateP) add("cash", brl(c.lateP), true); else if (c.pend) add("cash", brl(c.pend), false);
  if (c.ct) add("user", c.ct + " contato" + (c.ct > 1 ? "s" : ""), false);
  if (c.po) add("play", c.po + " post" + (c.po > 1 ? "s" : ""), false);
  if (!k) add("check", "dia livre", false);
}
function gigInfo(st, c, nameFs, ic, lines, noPin) {
  if (!c.next) { T(st, "Crie a próxima gig no app", nameFs * 0.8, MU); return; }
  const a = T(st, c.next.t, nameFs, WH, "b"); a.lineLimit = lines || 1; a.minimumScaleFactor = 0.7;
  st.addSpacer(3);
  const r = st.addStack(); r.centerAlignContent(); r.spacing = 8; rowIcon(r, "cal", semana(c.next.at) + ", " + dia(c.next.at), ic); rowIcon(r, "clock", hora(c.next.at), ic);
  if (!noPin && (c.next.ge || c.next.loc)) { st.addSpacer(2); rowIcon(st, "pin", c.next.ge ? c.next.ge.n : c.next.loc, ic); }
}
function head2(st, c, label) { const r = st.addStack(); r.centerAlignContent(); r.spacing = 5; const i = r.addImage(icon("radar", 10, 0.95, c.ac)); i.imageSize = new Size(10, 10); T(r, label, 8.5, MU, "mono"); }
function circTasks(c, pt) {
  const S = px(pt || 70), W = S / 144, H = S / 2, Rc = H - 3 * W, ctx = new DrawContext(); ctx.size = new Size(S, S); ctx.opaque = false; ctx.respectScreenScale = false;
  const wc_ = a => new Color("#ffffff", Math.max(0, Math.min(1, a)));
  const arc = (r, a0, a1, a, lw) => { const p = new Path(), N = Math.max(2, Math.round(Math.abs(a1 - a0) * 30)); for (let i = 0; i <= N; i++) { const t = a0 + (a1 - a0) * i / N, pt = new Point(H + Math.cos(t) * r, H + Math.sin(t) * r); if (i) p.addLine(pt); else p.move(pt); } ctx.addPath(p); ctx.setStrokeColor(wc_(a)); ctx.setLineWidth(lw); ctx.strokePath(); };
  // base: zoom máximo na cidade da próxima gig (3º nível de zoom: globo › continente › cidade)
  ctx.drawImageInRect(zoomMap(S, c, "", 5, "target"), new Rect(0, 0, S, S));
  const pend = c ? c.tasks.length : 0, done = c ? c.tdn : 0, tot = pend + done, p = tot ? done / tot : 1;
  // anel fino das tarefas, por dentro do bezel
  const rr = Rc - 10 * W, top = -Math.PI / 2;
  arc(rr, 0, Math.PI * 2, 0.18, 3.6 * W);
  if (p > 0) arc(rr, top, top + Math.PI * 2 * p, 1, 3.6 * W);
  // tarefas embaixo
  ctx.setTextAlignedCenter();
  const y0 = H + 19 * W;
  ctx.setFillColor(new Color("#000000", 0.0));
  if (!pend) { ctx.setFont(Font.heavySystemFont(15 * W)); ctx.setTextColor(wc_(1)); ctx.drawTextInRect(tot ? "✓ FEITO" : "✓ LIVRE", new Rect(0, y0, S, 18 * W)); }
  else { ctx.setFont(Font.heavySystemFont(22 * W)); ctx.setTextColor(wc_(1)); ctx.drawTextInRect(String(pend), new Rect(0, y0 - 4 * W, S, 24 * W)); ctx.setFont(Font.boldMonospacedSystemFont(7.5 * W)); ctx.setTextColor(wc_(0.85)); ctx.drawTextInRect(pend === 1 ? "TAREFA" : "TAREFAS", new Rect(0, y0 + 19 * W, S, 10 * W)); }
  if (c && c.late) { const ax = H, ay = H - rr; ctx.setFillColor(wc_(1)); ctx.fillEllipse(new Rect(ax - 6.5 * W, ay - 6.5 * W, 13 * W, 13 * W)); ctx.setFont(Font.heavySystemFont(10 * W)); ctx.setTextColor(new Color("#000000", 1)); ctx.drawTextInRect("!", new Rect(ax - 6.5 * W, ay - 7 * W, 13 * W, 13 * W)); }
  return ctx.getImage();
}
/* ===== projeção igual à do zoomMap, em pontos ===== */
function projFor(Spt, ge, deg) {
  const W = Spt / 144, H = Spt / 2, Rc = H - 3 * W, span = deg * RAD, R = Rc / Math.sin(Math.min(span, Math.PI / 2)), la0 = ge.la * RAD, lo0 = ge.lo * RAD, sa = Math.sin(la0), ca = Math.cos(la0);
  return (la, lo) => { la *= RAD; lo *= RAD; const cl = Math.cos(la), dl = lo - lo0, cd = Math.cos(dl); return { x: H + R * cl * Math.sin(dl), y: H - R * (ca * Math.sin(la) - sa * cl * cd), z: sa * Math.sin(la) + ca * cl * cd }; };
}
function gcDist(a, b) { const x = Math.sin(a.la * RAD) * Math.sin(b.la * RAD) + Math.cos(a.la * RAD) * Math.cos(b.la * RAD) * Math.cos((b.lo - a.lo) * RAD); return Math.acos(Math.max(-1, Math.min(1, x))); }
function gcPts(a, b, n) {
  const A = [Math.cos(a.la * RAD) * Math.cos(a.lo * RAD), Math.cos(a.la * RAD) * Math.sin(a.lo * RAD), Math.sin(a.la * RAD)], B = [Math.cos(b.la * RAD) * Math.cos(b.lo * RAD), Math.cos(b.la * RAD) * Math.sin(b.lo * RAD), Math.sin(b.la * RAD)];
  const om = gcDist(a, b), out = []; if (om < 1e-4) return [{ la: a.la, lo: a.lo, t: 0 }];
  for (let i = 0; i <= n; i++) { const t = i / n, s1 = Math.sin((1 - t) * om) / Math.sin(om), s2 = Math.sin(t * om) / Math.sin(om), x = s1 * A[0] + s2 * B[0], y = s1 * A[1] + s2 * B[1], z = s1 * A[2] + s2 * B[2]; out.push({ la: Math.atan2(z, Math.hypot(x, y)) / RAD, lo: Math.atan2(y, x) / RAD, t }); }
  return out;
}
function midGe(list) { let x = 0, y = 0, z = 0; list.forEach(g => { x += Math.cos(g.la * RAD) * Math.cos(g.lo * RAD); y += Math.cos(g.la * RAD) * Math.sin(g.lo * RAD); z += Math.sin(g.la * RAD); }); return { la: Math.atan2(z, Math.hypot(x, y)) / RAD, lo: Math.atan2(y, x) / RAD, n: "" }; }
function iata(city, ge) { const k = nz(ge ? ge.n : city).trim(); if (IATA[k]) return IATA[k]; return (k.replace(/[^a-z]/g, "").slice(0, 3) || "···").toUpperCase(); }
/* ===== mapa da rota do voo: as duas cidades, arco da rota e o avião ===== */
/* ===== mapa largo da rota do voo: costa nítida, arco grosso, partida e chegada grandes (pensado pra ler rápido) ===== */
function wideRoute(Wpt, Hpt, c, tr, over) {
  const P = pen(Wpt, Hpt), M = Font.boldMonospacedSystemFont, HV = Font.heavySystemFont, a = tr.a, b = tr.b;
  if (!a || !b) { P.text("✈ " + iata(tr.from, a) + " → " + iata(tr.to, b), 0, Hpt / 2 - 9, Wpt, 14, HV, wc(1), "c"); return P.img(); }
  const mid = midGe([a, b]), la0 = mid.la * RAD, lo0 = mid.lo * RAD, sa = Math.sin(la0), ca = Math.cos(la0);
  const pr = (la, lo) => { la *= RAD; lo *= RAD; const cl = Math.cos(la), dl = lo - lo0, cd = Math.cos(dl); return { x: cl * Math.sin(dl), y: -(ca * Math.sin(la) - sa * cl * cd), z: sa * Math.sin(la) + ca * cl * cd }; };
  const A = pr(a.la, a.lo), B = pr(b.la, b.lo), mx = over ? 34 : 30, my = over ? 14 : 22;
  const dx = Math.max(Math.abs(A.x - B.x), 0.004), dy = Math.max(Math.abs(A.y - B.y), 0.004), k = Math.min((Wpt - mx * 2) / dx, (Hpt - my * 2) / dy, 9000);
  const ox = Wpt / 2 - (A.x + B.x) / 2 * k, oy = Hpt / 2 - (A.y + B.y) / 2 * k, X = p => ({ x: ox + p.x * k, y: oy + p.y * k, z: p.z });
  // terra: cinza liso + costa firme
  const vw = Wpt / k * 1.6;
  rings().forEach(Rg => {
    const pts = []; let ok = false;
    for (let j = 0; j < Rg.length; j += 2) { const q = pr(Rg[j] / RAD, Rg[j + 1] / RAD); if (q.z <= 0.15) continue; const s_ = X(q); pts.push(s_); if (s_.x > -Wpt && s_.x < Wpt * 2 && s_.y > -Hpt && s_.y < Hpt * 2) ok = true; }
    if (!ok || pts.length < 3) return;
    const path = new Path(); path.addLines(pts.map(q => new Point(P.X(q.x), P.X(q.y)))); path.closeSubpath();
    P.ctx.addPath(path); P.ctx.setFillColor(wc(0.2)); P.ctx.fillPath();
    P.ctx.addPath(path); P.ctx.setStrokeColor(wc(0.85)); P.ctx.setLineWidth(P.X(1.2)); P.ctx.strokePath();
  });
  // grade bem leve
  for (let g = -80; g <= 80; g += 5) { const pts = []; for (let lo = mid.lo - 60; lo <= mid.lo + 60; lo += 2) pts.push(X(pr(g, lo))); for (let i = 0; i + 1 < pts.length; i++) if (pts[i].z > 0) P.line(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, wc(0.07), 0.6); }
  for (let g = Math.round(mid.lo / 5) * 5 - 60; g <= mid.lo + 60; g += 5) { const pts = []; for (let la = -80; la <= 80; la += 2) pts.push(X(pr(la, g))); for (let i = 0; i + 1 < pts.length; i++) if (pts[i].z > 0) P.line(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, wc(0.07), 0.6); }
  // rota: arco grosso levantado
  const pa = X(A), pb = X(B), L = Math.hypot(pb.x - pa.x, pb.y - pa.y) || 1, nx = -(pb.y - pa.y) / L, ny = (pb.x - pa.x) / L, sgn = ny > 0 ? -1 : 1, lift = Math.min(Hpt * 0.28, L * 0.25);
  const curve = t => ({ x: pa.x + (pb.x - pa.x) * t + nx * sgn * lift * Math.sin(Math.PI * t), y: pa.y + (pb.y - pa.y) * t + ny * sgn * lift * Math.sin(Math.PI * t) });
  for (let i = 0; i < 30; i++) { if (i % 2) continue; const p1 = curve(i / 30), p2 = curve((i + 1) / 30); P.line(p1.x, p1.y, p2.x, p2.y, wc(1), 2); }
  // avião
  const t0 = 0.42, p0 = curve(t0), p1 = curve(t0 + 0.02), ang = Math.atan2(p1.y - p0.y, p1.x - p0.x), z = 7;
  P.circ(p0.x, p0.y, 8, new Color("#000000", 0.55), true);
  const tri = new Path(), pt = (dx, dy) => new Point(P.X(p0.x + Math.cos(ang) * dx - Math.sin(ang) * dy), P.X(p0.y + Math.sin(ang) * dx + Math.cos(ang) * dy));
  tri.move(pt(z, 0)); tri.addLine(pt(-z * 0.75, z * 0.65)); tri.addLine(pt(-z * 0.35, 0)); tri.addLine(pt(-z * 0.75, -z * 0.65)); tri.closeSubpath(); P.ctx.addPath(tri); P.ctx.setFillColor(wc(1)); P.ctx.fillPath();
  // partida e chegada
  const boxes = [];
  [[pa, pb, iata(tr.from, a), a.n], [pb, pa, iata(tr.to, b), b.n]].forEach(e => {
    const p = e[0], o = e[1]; P.circ(p.x, p.y, 7, wc(0.25), true); P.circ(p.x, p.y, 3.6, wc(1), true);
    // etiqueta pro lado de fora da rota (sem bater na outra nem sair do quadro)
    const ux = (p.x - o.x) / (Math.hypot(p.x - o.x, p.y - o.y) || 1), uy = (p.y - o.y) / (Math.hypot(p.x - o.x, p.y - o.y) || 1);
    const dirs = [[ux, uy], [-uy, ux], [uy, -ux], [ux * 0.7 - uy * 0.7, uy * 0.7 + ux * 0.7], [ux * 0.7 + uy * 0.7, uy * 0.7 - ux * 0.7], [-ux, -uy]];
    let best = null;
    for (const d of dirs) { const cx = p.x + d[0] * 30, cy = p.y + d[1] * 19, bx = cx - 25, by = cy - 11; const inB = bx >= 1 && by >= 1 && bx + 50 <= Wpt - 1 && by + 22 <= Hpt - 1, hit = boxes.some(q => bx < q[0] + 52 && bx + 52 > q[0] && by < q[1] + 24 && by + 24 > q[1]); if (inB && !hit) { best = [bx, by]; break; } if (!best && !hit) best = [Math.max(1, Math.min(Wpt - 51, bx)), Math.max(1, Math.min(Hpt - 23, by))]; }
    if (!best) best = [Math.max(1, Math.min(Wpt - 51, p.x - 25)), Math.max(1, Math.min(Hpt - 23, p.y + 8))];
    const lx = best[0], ly = best[1]; boxes.push([lx, ly]);
    P.rrect(lx, ly, 50, 22, 5, new Color("#000000", 0.6), true);
    P.text(e[2], lx, ly + 1, 50, 12, HV, wc(1), "c"); P.text(String(e[3]).toUpperCase().slice(0, 12), lx, ly + 14, 50, 5.6, M, wc(0.8), "c");
  });
  // moldura
  [[1, 1, 1, 1], [Wpt - 1, 1, -1, 1], [1, Hpt - 1, 1, -1], [Wpt - 1, Hpt - 1, -1, -1]].forEach(v => { P.line(v[0], v[1], v[0] + 8 * v[2], v[1], wc(0.5), 1); P.line(v[0], v[1], v[0], v[1] + 8 * v[3], wc(0.5), 1); });
  if (over) {
    const nd = dleft(tr.at), fl = [tr.air, tr.flight].filter(Boolean).join(" ");
    P.text("✈ " + (fl || "VOO"), 4, 3, Wpt * 0.6, 7.5, M, wc(0.95));
    P.text(nd === 0 ? "HOJE" : nd + "D", Wpt - 44, 3, 40, 8.5, M, wc(1), "r");
    P.text(dia(tr.at) + " · " + (tr.board || hora(tr.at)), Wpt - 74, Hpt - 12, 70, 7, M, wc(0.85), "r");
  }
  return P.img();
}
function statStrip(c, Wpt, Hpt) {
  const P = pen(Wpt, Hpt), M = Font.boldMonospacedSystemFont, HV = Font.heavySystemFont, stops = c.gigs.filter(g => g.ge), cities = {}, ctry = {};
  stops.forEach(g => { cities[g.ge.n] = 1; ctry[g.ge.co] = 1; });
  let km = 0; for (let i = 0; i + 1 < stops.length; i++) km += gcDist(stops[i].ge, stops[i + 1].ge) * 6371;
  const cols = [["PARADAS", String(c.gigs.length)], ["CIDADES", String(Object.keys(cities).length)], ["PAÍSES", String(Object.keys(ctry).length)], ["ROTA", km ? Math.round(km).toLocaleString("pt-BR") + " km" : "--"]], cw = Wpt / cols.length;
  P.rrect(0.5, 0.5, Wpt - 1, Hpt - 1, 7, wc(0.05), true); P.rrect(0.5, 0.5, Wpt - 1, Hpt - 1, 7, wc(0.18), false, 0.8);
  for (let x = 4; x < Wpt; x += 4) P.line(x, Hpt - 4, x, Hpt - (x % 20 === 0 ? 8 : 6), wc(0.12), 0.6);
  cols.forEach((k, i) => { const x = i * cw; if (i) P.line(x, 6, x, Hpt - 6, wc(0.15), 0.7); P.text(k[0], x + 8, 4, cw - 10, 6, M, wc(0.5)); P.text(k[1], x + 8, 12, cw - 10, 11.5, HV, wc(1)); });
  return P.img();
}
/* ===== arte da rota sem bordas: costa em linha, terra em pontos, tudo some suave nas bordas (ou no círculo) ===== */
function routeArt(Wpt, Hpt, c, tr, opt) {
  opt = opt || {}; const P = pen(Wpt, Hpt), M = Font.boldMonospacedSystemFont, HV = Font.heavySystemFont, a = tr.a, b = tr.b, CIR = !!opt.circle;
  const cx = Wpt / 2, cy = Hpt / 2, Rc = Math.min(Wpt, Hpt) / 2 - 1.5;
  if (!a || !b) { P.text("✈", 0, Hpt / 2 - 10, Wpt, 16, HV, wc(1), "c"); return P.img(); }
  const mid = midGe([a, b]), la0 = mid.la * RAD, lo0 = mid.lo * RAD, sa = Math.sin(la0), ca = Math.cos(la0), FAR = gcDist(a, b) > 55 * RAD;
  const wrapL = v => { while (v > Math.PI) v -= 2 * Math.PI; while (v < -Math.PI) v += 2 * Math.PI; return v; };
  const pr = FAR ? (la, lo) => ({ x: wrapL(lo * RAD - lo0), y: -la * RAD, z: 1 })
    : (la, lo) => { la *= RAD; lo *= RAD; const cl = Math.cos(la), dl = lo - lo0, cd = Math.cos(dl); return { x: cl * Math.sin(dl), y: -(ca * Math.sin(la) - sa * cl * cd), z: sa * Math.sin(la) + ca * cl * cd }; };
  const A = pr(a.la, a.lo), B = pr(b.la, b.lo);
  const dx = Math.max(Math.abs(A.x - B.x), 0.002), dy = Math.max(Math.abs(A.y - B.y), 0.002), dd = Math.hypot(dx, dy);
  const k = CIR ? Math.min(Rc * 0.95 / dd, 9000) : Math.min((Wpt - 44) / dx, (Hpt - 22) / dy, 9000);
  const ox = cx - (A.x + B.x) / 2 * k, oy = cy - (CIR ? 5 : 0) - (A.y + B.y) / 2 * k, X = p => ({ x: ox + p.x * k, y: oy + p.y * k, z: p.z });
  // fator de borda: 1 no meio, 0 na borda (círculo ou retângulo com cantos suaves)
  const fade = (x, y) => { if (CIR) { const r = Math.hypot(x - cx, y - cy) / Rc; return Math.max(0, Math.min(1, (0.97 - r) / 0.2)); } const e = Math.min(x, Wpt - x, y, Hpt - y); return Math.max(0, Math.min(1, e / 14)); };
  // polígonos da terra na tela
  const polys = [];
  rings().forEach(Rg => { const pts = []; let ok = false, jump = false, px_ = null; for (let j = 0; j < Rg.length; j += 2) { const q = pr(Rg[j] / RAD, Rg[j + 1] / RAD); if (q.z <= 0.15 && !FAR) { if (q.z <= 0) continue; } if (FAR && px_ != null && Math.abs(q.x - px_) > Math.PI) jump = true; px_ = q.x; const s_ = X(q); pts.push(s_); if (s_.x > -20 && s_.x < Wpt + 20 && s_.y > -20 && s_.y < Hpt + 20) ok = true; } if (jump) return; if (ok && pts.length > 2) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; pts.forEach(q => { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }); polys.push({ pts, x0, x1, y0, y1 }); } });
  const inside = (x, y) => polys.some(q => { if (x < q.x0 || x > q.x1 || y < q.y0 || y > q.y1) return false; let o = false; const Q = q.pts; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const u = Q[i], v = Q[j]; if ((u.y > y) !== (v.y > y) && x < (v.x - u.x) * (y - u.y) / (v.y - u.y) + u.x) o = !o; } return o; });
  // grade leve
  const gs = FAR ? 30 : 5; for (let g = Math.round(mid.la / gs) * gs - (FAR ? 90 : 40); g <= mid.la + (FAR ? 90 : 40); g += gs) for (let lo = mid.lo - (FAR ? 180 : 60); lo < mid.lo + (FAR ? 180 : 60); lo += 1.5) { const p1 = X(pr(g, lo)), p2 = X(pr(g, lo + 1.5)), f = fade(p1.x, p1.y); if (f > 0 && p1.z > 0) P.line(p1.x, p1.y, p2.x, p2.y, wc(0.09 * f), 0.6); }
  for (let g = Math.round(mid.lo / gs) * gs - (FAR ? 180 : 60); g <= mid.lo + (FAR ? 180 : 60); g += gs) for (let la = mid.la - (FAR ? 85 : 40); la < mid.la + (FAR ? 85 : 40); la += 1.5) { const p1 = X(pr(la, g)), p2 = X(pr(la + 1.5, g)), f = fade(p1.x, p1.y); if (f > 0 && p1.z > 0) P.line(p1.x, p1.y, p2.x, p2.y, wc(0.09 * f), 0.6); }
  // terra em pontos (textura)
  const st = CIR ? 2.6 : 3;
  for (let y = st / 2; y < Hpt; y += st) for (let x = st / 2; x < Wpt; x += st) { const f = fade(x, y); if (f <= 0) continue; if (inside(x, y)) P.circ(x, y, CIR ? 0.6 : 0.7, wc(0.45 * f), true); }
  // costa
  polys.forEach(q => { const Q = q.pts; for (let i = 0; i < Q.length; i++) { const u = Q[i], v = Q[(i + 1) % Q.length], f = Math.min(fade(u.x, u.y), fade(v.x, v.y)); if (f > 0 && Math.hypot(u.x - v.x, u.y - v.y) < 40) P.line(u.x, u.y, v.x, v.y, wc(0.9 * f), CIR ? 0.9 : 1.1); } });
  // rota levantada + brilho
  const pa = X(A), pb = X(B), L = Math.hypot(pb.x - pa.x, pb.y - pa.y), nx = -(pb.y - pa.y) / (L || 1), ny = (pb.x - pa.x) / (L || 1), sgn = ny > 0 ? -1 : 1, lift = L * 0.28;
  const curve = t => ({ x: pa.x + (pb.x - pa.x) * t + nx * sgn * lift * Math.sin(Math.PI * t), y: pa.y + (pb.y - pa.y) * t + ny * sgn * lift * Math.sin(Math.PI * t) });
  for (let i = 0; i < 40; i++) { const p1 = curve(i / 40), p2 = curve((i + 1) / 40); P.line(p1.x, p1.y, p2.x, p2.y, wc(0.18), CIR ? 3.4 : 4.2); }
  for (let i = 0; i < 40; i += 2) { const p1 = curve(i / 40), p2 = curve((i + 1) / 40); P.line(p1.x, p1.y, p2.x, p2.y, wc(1), CIR ? 1.5 : 1.8); }
  // avião
  const t0 = 0.5, p0 = curve(t0), p1 = curve(t0 + 0.02), ang = Math.atan2(p1.y - p0.y, p1.x - p0.x), z = CIR ? 5.5 : 6.5;
  P.circ(p0.x, p0.y, z + 2.5, new Color("#000000", 0.75), true); P.circ(p0.x, p0.y, z + 2.5, wc(0.5), false, 0.8);
  const tri = new Path(), pt = (dx, dy) => new Point(P.X(p0.x + Math.cos(ang) * dx - Math.sin(ang) * dy), P.X(p0.y + Math.sin(ang) * dx + Math.cos(ang) * dy));
  tri.move(pt(z, 0)); tri.addLine(pt(-z * 0.75, z * 0.65)); tri.addLine(pt(-z * 0.35, 0)); tri.addLine(pt(-z * 0.75, -z * 0.65)); tri.closeSubpath(); P.ctx.addPath(tri); P.ctx.setFillColor(wc(1)); P.ctx.fillPath();
  // pontos de partida e chegada + códigos
  [[pa, pb, iata(tr.from, a)], [pb, pa, iata(tr.to, b)]].forEach(e => {
    const p = e[0], o = e[1]; [7, 4.5].forEach((r, j) => P.circ(p.x, p.y, r, wc(j ? 0.6 : 0.25), !j)); P.circ(p.x, p.y, 2.6, wc(1), true);
    if (opt.codes === false) return;
    const ux = (p.x - o.x) / (L || 1), uy = (p.y - o.y) / (L || 1), fs = CIR ? 9 : 11, tw = fs * 2.2, th = fs + 3;
    let lx = p.x + ux * 9 - tw / 2 + (ux > 0 ? tw / 2 : -tw / 2), ly = p.y + uy * 9 - th / 2;
    lx = Math.max(2, Math.min(Wpt - tw - 2, lx)); ly = Math.max(2, Math.min(Hpt - th - 2, ly));
    if (CIR) { const qx = lx + tw / 2, qy = ly + th / 2, r = Math.hypot(qx - cx, qy - cy); if (r > Rc - 14) { lx -= (qx - cx) * (r - Rc + 14) / r; ly -= (qy - cy) * (r - Rc + 14) / r; } }
    P.rrect(lx, ly, tw, th, 3, new Color("#000000", 0.7), true);
    P.text(e[2], lx, ly + 1, tw, fs, M, wc(1), "c");
  });
  if (CIR) {
    for (let d = 0; d < 360; d += 6) { const an = d * RAD, Mj = d % 30 === 0, r1 = Rc - 0.4, r2 = Rc - (Mj ? 5 : 2.8); P.line(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1, cx + Math.cos(an) * r2, cy + Math.sin(an) * r2, wc(Mj ? 0.75 : 0.32), Mj ? 1.1 : 0.7); }
    P.circ(cx, cy, Rc, wc(0.8), false, 1.3);
    if (opt.label) { const fs = 9.5; P.rrect(cx - 16, Hpt - 17, 32, 12, 6, new Color("#000000", 0.8), true); P.rrect(cx - 16, Hpt - 17, 32, 12, 6, wc(0.5), false, 0.7); P.text(opt.label, cx - 16, Hpt - 16.2, 32, fs, HV, wc(1), "c"); }
  }
  return P.img();
}
/* ===== círculo do voo na Tela Bloqueada: mesmo visual do retângulo (terra em pontos, costa, grade, bezel) + rota ===== */
function flightDial(c, tr, Spt_, bare) {
  if (bare && ZA.vooH && ZA.vooH.img && (Spt_ || 70) >= 90) return ZA.vooH.img; /* grande e médio: o mesmo globo do voo pequeno */
  { const nw = tr && tr.a && tr.b ? lensNew(c, "voo", Spt_ || 70, bare ? lvOf(Spt_ || 70) : 0) : null; if (nw) { if (bare) return nw; const nd = dleft(tr.at); return dialFx(nw, { pt: Spt_ || 70, big: nd === 0 ? "HOJE" : nd + "d", icon: "plane" }); } }
  const Spt = Spt_ || 70, a = tr.a, b = tr.b;
  if (!a || !b || gcDist(a, b) > 55 * RAD) { const nd = dleft(tr.at); return routeArt(Spt, Spt, c, tr, { circle: true, label: nd === 0 ? "HOJE" : nd + "D" }); }
  const m0 = midGe([a, b]), d = gcDist(a, b) / RAD, deg = Math.max(5, d * 1.45 + 3), mid = { la: m0.la - deg * 0.14, lo: m0.lo, n: "" };
  const base = zoomMap(px(Spt), null, "", deg, "plain", mid), P = pen(Spt, Spt), pj = projFor(Spt, mid, deg), W = Spt / 144, H = Spt / 2;
  P.ctx.drawImageInRect(base, new Rect(0, 0, P.X(Spt), P.X(Spt)));
  const pa = pj(a.la, a.lo), pb = pj(b.la, b.lo), L = Math.hypot(pb.x - pa.x, pb.y - pa.y) || 1, nx = -(pb.y - pa.y) / L, ny = (pb.x - pa.x) / L, sg = ny > 0 ? -1 : 1, lift = L * 0.3;
  const cv = t => ({ x: pa.x + (pb.x - pa.x) * t + nx * sg * lift * Math.sin(Math.PI * t), y: pa.y + (pb.y - pa.y) * t + ny * sg * lift * Math.sin(Math.PI * t) });
  for (let i = 0; i < 30; i++) { const p1 = cv(i / 30), p2 = cv((i + 1) / 30); P.line(p1.x, p1.y, p2.x, p2.y, wc(0.25), 2.6); }
  for (let i = 0; i < 30; i += 2) { const p1 = cv(i / 30), p2 = cv((i + 1) / 30); P.line(p1.x, p1.y, p2.x, p2.y, wc(1), 1.2); }
  const p0 = cv(0.5), p1 = cv(0.52), ang = Math.atan2(p1.y - p0.y, p1.x - p0.x), z = 3.6;
  P.circ(p0.x, p0.y, z + 2, new Color("#000000", 0.8), true); P.circ(p0.x, p0.y, z + 2, wc(0.7), false, 0.7);
  const tri = new Path(), pt = (dx, dy) => new Point(P.X(p0.x + Math.cos(ang) * dx - Math.sin(ang) * dy), P.X(p0.y + Math.sin(ang) * dx + Math.cos(ang) * dy));
  tri.move(pt(z, 0)); tri.addLine(pt(-z * 0.75, z * 0.65)); tri.addLine(pt(-z * 0.35, 0)); tri.addLine(pt(-z * 0.75, -z * 0.65)); tri.closeSubpath(); P.ctx.addPath(tri); P.ctx.setFillColor(wc(1)); P.ctx.fillPath();
  const M = Font.boldMonospacedSystemFont, HV = Font.heavySystemFont, Rc = H - 3 * W;
  [[pa, pb, iata(tr.from, a)], [pb, pa, iata(tr.to, b)]].forEach(e => {
    const p = e[0], o = e[1]; P.circ(p.x, p.y, 4.2, wc(0.3), true); P.circ(p.x, p.y, 2.2, wc(1), true);
    const ux = (p.x - o.x) / L, uy = (p.y - o.y) / L, tw = 19, th = 9.5; let lx = p.x + ux * 7 - tw / 2 + (ux >= 0 ? 7 : -7), ly = p.y + uy * 7 - th / 2;
    const qx = lx + tw / 2, qy = ly + th / 2, r = Math.hypot(qx - H, qy - H); if (r > Rc - 9) { lx -= (qx - H) * (r - Rc + 9) / r; ly -= (qy - H) * (r - Rc + 9) / r; }
    P.rrect(lx, ly, tw, th, 2.5, new Color("#000000", 0.82), true); P.text(e[2], lx, ly + 0.8, tw, 7.2, M, wc(1), "c");
  });
  // topo: VOO + hora · embaixo: dias
  const dd = nDays(c, tr.at);
  if (bare) return dialFx(P.img(), { pt: Spt });
  return dialFx(P.img(), { pt: Spt, big: dd.big, unit: dd.unit, icon: "plane", dy: 3 });
}

/* ===== acabamento comum dos círculos da Tela Bloqueada: sombra de esfera, legenda curva no topo, marcador e leitura embaixo ===== */
/* contorno de uma meia-lua: círculo (0,0,R1) menos o círculo (cx,cy,R2) */
function crescent(R1, cx, cy, R2) {
  const d = Math.hypot(cx, cy), ux = cx / d, uy = cy / d, a = (R1 * R1 - R2 * R2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, R1 * R1 - a * a)), px = a * ux, py = a * uy;
  const P1 = [px - h * uy, py + h * ux], P2 = [px + h * uy, py - h * ux], phi = Math.atan2(uy, ux), N = 28, out = [];
  const sweep = (t0, t1, mid) => { let dd = t1 - t0; while (dd <= 0) dd += 2 * Math.PI; let m = mid - t0; while (m < 0) m += 2 * Math.PI; while (m >= 2 * Math.PI) m -= 2 * Math.PI; return m <= dd ? dd : dd - 2 * Math.PI; };
  const tA = Math.atan2(P1[1], P1[0]), tB = Math.atan2(P2[1], P2[0]), dO = sweep(tA, tB, phi + Math.PI);
  for (let i = 0; i <= N; i++) { const t = tA + dO * i / N; out.push([Math.cos(t) * R1, Math.sin(t) * R1]); }
  const sB = Math.atan2(P2[1] - cy, P2[0] - cx), sA = Math.atan2(P1[1] - cy, P1[0] - cx), dI = sweep(sB, sA, phi + Math.PI);
  for (let i = 0; i <= N; i++) { const t = sB + dI * i / N; out.push([cx + Math.cos(t) * R2, cy + Math.sin(t) * R2]); }
  return out;
}
function dialFx(base, o) {
  const S = px(o.pt || 70), W = S / 144, H = S / 2, Rc = H - 3 * W, ctx = new DrawContext(); ctx.size = new Size(S, S); ctx.opaque = false; ctx.respectScreenScale = false;
  const wc_ = a => new Color("#ffffff", Math.max(0, Math.min(1, a))), bk = a => new Color("#000000", a);
  const circ = (x, y, r, col) => { ctx.setFillColor(col); ctx.fillEllipse(new Rect(x - r, y - r, r * 2, r * 2)); };
  ctx.drawImageInRect(base, new Rect(0, 0, S, S));
  // borda da esfera escurece (profundidade) e brilho de vidro em cima à esquerda
  if (!o.big) for (let i = 0; i < 9; i++) { const r = Rc - 9 * W + i * W; ctx.setStrokeColor(bk(0.07 + i * 0.012)); ctx.setLineWidth(1.6 * W); ctx.strokeEllipse(new Rect(H - r, H - r, r * 2, r * 2)); }
  if (!o.big) { const p = new Path(); for (let i = 0; i <= 40; i++) { const a = Math.PI * (1.08 + 0.34 * i / 40), r = Rc - 5 * W; const pt = new Point(H + Math.cos(a) * r, H + Math.sin(a) * r); if (i) p.addLine(pt); else p.move(pt); } ctx.addPath(p); ctx.setStrokeColor(wc_(0.55)); ctx.setLineWidth(1.4 * W); ctx.strokePath(); }
  // legenda curva no topo, dentro do aro
  if (o.top && o.showTop) {
    const t = String(o.top).toUpperCase(), fs = 6.6 * W, cw = fs * 0.64, r = Rc - 14 * W, step = cw / r, a0 = -Math.PI / 2 - step * (t.length - 1) / 2;
    const half = step * t.length / 2 + 0.12, band = new Path(); for (let i = 0; i <= 30; i++) { const a = -Math.PI / 2 - half + 2 * half * i / 30; const pt = new Point(H + Math.cos(a) * r, H + Math.sin(a) * r); if (i) band.addLine(pt); else band.move(pt); }
    ctx.addPath(band); ctx.setStrokeColor(bk(0.6)); ctx.setLineWidth(10 * W); ctx.strokePath();
    ctx.setFont(Font.boldMonospacedSystemFont(fs)); ctx.setTextColor(wc_(0.95)); ctx.setTextAlignedCenter();
    for (let i = 0; i < t.length; i++) { const a = a0 + i * step, x = H + Math.cos(a) * r, y = H + Math.sin(a) * r; ctx.drawTextInRect(t[i], new Rect(x - fs, y - fs * 0.62, fs * 2, fs * 1.4)); }
  }
  // estilo A · Vidro (03/12, aprovado): faixa escura embaixo pro número + aro fino; sem marcador do norte
  if (o.big) {
    const y0 = S * 0.56;
    if (false) for (let y = y0 + S * 0.06; y < S; y += 1.2 * W) { const dy = y - H, hw = Math.sqrt(Math.max(0, H * H - dy * dy)); if (hw <= 0) continue; const t = (y - y0 - S * 0.06) / (S * 0.18); ctx.setStrokeColor(bk(Math.min(0.62, t * t * 0.62))); ctx.setLineWidth(1.4 * W); const p = new Path(); p.move(new Point(H - hw, y)); p.addLine(new Point(H + hw, y)); ctx.addPath(p); ctx.strokePath(); }
  }
  // marcador do norte (triângulo no aro)
  if (!o.big) { const p = new Path(), y0 = H - Rc - 0.5 * W; p.move(new Point(H, y0 + 7 * W)); p.addLine(new Point(H - 4 * W, y0)); p.addLine(new Point(H + 4 * W, y0)); p.closeSubpath(); ctx.addPath(p); ctx.setFillColor(wc_(1)); ctx.fillPath(); }
  // leitura embaixo: número grande + unidade, sobre uma sombra macia
  if (o.big) {
    const bf = (String(o.big).length > 3 ? 26 : 32) * W, y = S * 0.81 - bf * 0.62, ic = o.icon ? 17 * W : 0;
    // sem sombra escura atrás do número (pedido do Nicolas)
    ctx.setTextAlignedCenter(); ctx.setFont(Font.heavySystemFont(bf)); ctx.setTextColor(wc_(1)); ctx.drawTextInRect(o.big, new Rect(ic / 2, y, S, bf * 1.2));
    if (o.icon) {
      const bw = String(o.big).length * bf * 0.6, ix = H - bw / 2 - S / 144 * 4, iy = y + bf * 0.6, W = S / 144 * 1.25;
      if (o.icon === "moon") { // meia-lua de verdade: arco de fora + arco de dentro (sem bolinha preta por cima)
        const p = new Path(), pts = crescent(6 * W, 3.2 * W, -2.4 * W, 5.4 * W); pts.forEach((q, i) => { const pt = new Point(ix + q[0], iy + q[1]); if (i) p.addLine(pt); else p.move(pt); }); p.closeSubpath(); ctx.addPath(p); ctx.setFillColor(wc_(1)); ctx.fillPath(); }
      else if (o.icon === "sun") { circ(ix, iy, 3.6 * W, wc_(1)); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, p = new Path(); p.move(new Point(ix + Math.cos(a) * 5.4 * W, iy + Math.sin(a) * 5.4 * W)); p.addLine(new Point(ix + Math.cos(a) * 7.6 * W, iy + Math.sin(a) * 7.6 * W)); ctx.addPath(p); ctx.setStrokeColor(wc_(1)); ctx.setLineWidth(1.4 * W); ctx.strokePath(); } }
      else if (o.icon === "pin") { circ(ix, iy - 2 * W, 4.6 * W, wc_(1)); const p = new Path(); p.move(new Point(ix - 4 * W, iy - 0.6 * W)); p.addLine(new Point(ix + 4 * W, iy - 0.6 * W)); p.addLine(new Point(ix, iy + 6 * W)); p.closeSubpath(); ctx.addPath(p); ctx.setFillColor(wc_(1)); ctx.fillPath(); circ(ix, iy - 2 * W, 1.8 * W, bk(1)); }
      else if (o.icon === "plane") { const z = 6.5 * W, p = new Path(); p.move(new Point(ix + z, iy)); p.addLine(new Point(ix - z * 0.8, iy - z * 0.7)); p.addLine(new Point(ix - z * 0.4, iy)); p.addLine(new Point(ix - z * 0.8, iy + z * 0.7)); p.closeSubpath(); ctx.addPath(p); ctx.setFillColor(wc_(1)); ctx.fillPath(); }
    }
    if (o.unit && o.showUnit) { ctx.setFont(Font.boldMonospacedSystemFont(7 * W)); ctx.setTextColor(wc_(0.8)); ctx.drawTextInRect(o.unit, new Rect(0, y + bf * 1.08, S, 9 * W)); }
  }
  return ctx.getImage();
}
function nDays(c, at) { const n = at ? dleft(at) : null; return n == null ? { big: "—", unit: "SEM GIG" } : n === 0 ? { big: "HOJE", unit: hora(at) } : n === 1 ? { big: "1", unit: "DIA" } : { big: String(n), unit: "DIAS" }; }
/* ================= GLOBO NOVO: desenho por cima da base do app (rota, avião, pinos, nomes, dias) ================= */
/* tracejado feito à mão (o Scriptable não tem tracejado) */
function dashPts(P, pts, on, off, col, lw) {
  let draw = true, left = on;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = 0;
    while (t < d - 1e-6) { const s = Math.min(left, d - t), x1 = a[0] + (b[0] - a[0]) * t / d, y1 = a[1] + (b[1] - a[1]) * t / d, x2 = a[0] + (b[0] - a[0]) * (t + s) / d, y2 = a[1] + (b[1] - a[1]) * (t + s) / d; if (draw) P.line(x1, y1, x2, y2, col, lw); t += s; left -= s; if (left <= 1e-6) { draw = !draw; left = draw ? on : off; } }
  }
}
function polyPts(P, pts, col, lw) { if (pts.length < 2) return; const p = new Path(); pts.forEach((q, i) => { const pt = new Point(P.X(q[0]), P.X(q[1])); if (i) p.addLine(pt); else p.move(pt); }); P.ctx.addPath(p); P.ctx.setStrokeColor(col); P.ctx.setLineWidth(P.X(lw)); P.ctx.strokePath(); }
function tagBox(P, t, x, y, fs, a, sub, subA) { // etiqueta com fundo escuro (largura estimada da fonte mono)
  const tw = String(t).length * fs * 0.62; P.rrect(x - 2, y - fs * 0.7, tw + 4, fs * 1.4, 1.5, new Color("#0a0a0e", 0.82), true); P.text(t, x, y - fs * 0.68, tw + 6, fs, Font.heavyMonospacedSystemFont || Font.boldMonospacedSystemFont, wc(a == null ? 1 : a));
  if (sub) { const sf = fs * 0.58, sw = String(sub).length * sf * 0.62; P.rrect(x - 2, y + fs * 0.72, sw + 4, sf * 1.4, 1.2, new Color("#0a0a0e", 0.78), true); P.text(sub, x, y + fs * 0.74, sw + 6, sf, Font.boldMonospacedSystemFont, wc(subA || 0.82)); }
  return tw;
}
function pinMain(P, x, y, r, lv) { [3.2, 5.4, 7.8].forEach((m, j) => P.circ(x, y, r * m * (lv ? 1 : 0.8), wc(0.75 - j * 0.22), false, 0.6)); const cr = r * 10 * (lv ? 1 : 0.75); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(v => P.line(x + v[0] * cr * 0.6, y + v[1] * cr * 0.6, x + v[0] * cr, y + v[1] * cr, wc(0.95), 0.8)); glowAt(P, x, y, r * 4, 0.9); P.circ(x, y, r, wc(1), true); }
function planeAt(P, x, y, sc, ang, col) { const p = new Path(); [[1, 0], [0.25, -0.12], [-0.1, -0.85], [-0.28, -0.85], [-0.15, -0.12], [-0.6, -0.1], [-0.78, -0.4], [-0.9, -0.4], [-0.8, 0], [-0.9, 0.4], [-0.78, 0.4], [-0.6, 0.1], [-0.15, 0.12], [-0.28, 0.85], [-0.1, 0.85], [0.25, 0.12]].forEach((q, i) => { const X_ = x + (q[0] * Math.cos(ang) - q[1] * Math.sin(ang)) * sc, Y_ = y + (q[0] * Math.sin(ang) + q[1] * Math.cos(ang)) * sc, pt = new Point(P.X(X_), P.X(Y_)); if (i) p.addLine(pt); else p.move(pt); }); p.closeSubpath(); P.ctx.addPath(p); P.ctx.setFillColor(col); P.ctx.fillPath(); }
/* lv: 0 Bloqueada · 1 pequeno · 2 médio · 3 grande. Volta null se a base ainda não existe (aí o widget usa o desenho antigo) */
function lensNew(c, md, Spt, lv, opt) {
  opt = opt || {}; const m = MOD[md]; if (!m || !m.img) return null;
  const P = pen(Spt, Spt), H = Spt / 2, Rc = m.rc * Spt, R = m.deg >= 89 ? Rc : Rc / Math.sin(m.deg * RAD), F = orthoF(m.la, m.lo, R, H, H), M = Font.boldMonospacedSystemFont;
  P.ctx.drawImageInRect(m.img, new Rect(0, 0, P.X(Spt), P.X(Spt)));
  const ins = q => q.z > 0 && Math.hypot(q.x - H, q.y - H) < Rc - 1, r = lv === 0 ? 1.4 : lv === 1 ? 1.8 : 2.3, fs = lv >= 3 ? H * 0.075 : lv === 2 ? H * 0.09 : H * 0.12;
  const gigs = ((c && c.gigs) || []).filter(g => g.ge), tags = [];
  const place = (x, y, w_, h_) => { let ty = y; while (tags.some(b => Math.abs(b[1] - ty) < h_ && x < b[0] + b[2] && x + w_ > b[0])) ty += h_; tags.push([x, ty, w_]); return ty; };
  const legs = (pts, perp, lw, lvShow) => { // arco levantado + trilha no chão + linhas de altura
    const N = pts.length - 1, g0 = pts[0], g1 = pts[N], cx_ = g1[0] - g0[0], cy_ = g1[1] - g0[1], cl_ = Math.hypot(cx_, cy_) || 1; let nx = -cy_ / cl_, ny = cx_ / cl_; if (ny > 0 || (Math.abs(ny) < 0.2 && nx > 0)) { nx = -nx; ny = -ny; }
    const hgt = Math.min(Rc * (lv === 0 ? 0.17 : 0.22), cl_ * (perp ? 0.6 : 0.35)), up = pts.map(q => [q[0] + nx * hgt * Math.sin(q[2] * Math.PI), q[1] + ny * hgt * Math.sin(q[2] * Math.PI), q[2]]);
    if (lv >= lvShow) { dashPts(P, pts, 1.2, 2, wc(0.55), lv >= 2 ? 0.9 : 0.7); for (let i = 6; i < N; i += 6) { P.line(pts[i][0], pts[i][1], up[i][0], up[i][1], wc(0.35), 0.5); P.circ(pts[i][0], pts[i][1], 0.6, wc(0.45), true); } }
    polyPts(P, up, wc(0.12), (lv >= 2 ? lw * 1.2 : lw) * 3); dashPts(P, up, lv ? 3 : 2, lv ? 2.3 : 1.7, wc(1), lv >= 2 ? lw * 1.2 : lw);
    return up;
  };
  if (md === "voo" && c && c.trip && c.trip.a && c.trip.b) {
    const tr = c.trip, A = tr.a, B = tr.b, N = 60, pts = gcPts(A, B, N).map(g => { const q = F.P(g.la, g.lo); return [q.x, q.y, g.t]; }), up = legs(pts, true, 1.1, 1);
    const mm = up[N / 2], m2 = up[N / 2 + 2], gm = pts[N / 2], ang = Math.atan2(m2[1] - mm[1], m2[0] - mm[0]), z = lv === 0 ? 9 : lv === 1 ? 12 : lv === 2 ? 15 : 21;
    planeAt(P, gm[0], gm[1], z * 0.4, ang, wc(0.4));
    glowAt(P, mm[0], mm[1], z * 1.2, 0.35); P.circ(mm[0], mm[1], z * 0.72, new Color("#08080c", 0.9), true); P.circ(mm[0], mm[1], z * 0.72, wc(0.95), false, lv ? 1 : 0.8); planeAt(P, mm[0], mm[1], z * 0.52, ang, wc(1));
    const pa = F.P(A.la, A.lo), pb = F.P(B.la, B.lo);
    [r * 1.6, r * 2.7].forEach((rr, j) => P.circ(pa.x, pa.y, rr, wc(j ? 0.5 : 1), false, j ? 0.6 : 1.1)); P.circ(pa.x, pa.y, r * 0.6, wc(1), true);
    pinMain(P, pb.x, pb.y, r, lv);
    if (lv >= 1) {
      const bd = tripBoard(tr), dep = pd(tr.at), k_ = km(A, B), arr = k_ ? new Date(dep.getTime() + Math.round((k_ / 780 + 0.55) * 12) * 5 * 6e4) : null;
      [[pa, iata(tr.from, A), "SAI " + hm(dep).toUpperCase() + (lv >= 3 ? " · " + A.n.toUpperCase() : "")], [pb, iata(tr.to, B), arr ? "CHEGA ~" + hm(arr).toUpperCase() + (lv >= 3 ? " · " + B.n.toUpperCase() : "") : ""]].forEach(q => {
        const tw = q[1].length * fs * 0.62, sub = lv >= 2 ? q[2] : "", sw = sub.length * fs * 0.58 * 0.62, ww = Math.max(tw, sw) + 6; let x = q[0].x + r * 3.2; if (x + ww > Spt - 2) x = q[0].x - r * 3.2 - ww; const y = place(x, q[0].y - r * 3, ww, fs * (sub ? 2.3 : 1.5)); tagBox(P, q[1], x, y, fs, 1, sub);
      });
      if (lv >= 3 && k_) { P.text(k_.toLocaleString("pt-BR") + " KM", Spt - 82, 2, 80, H * 0.05, M, wc(0.6), "r"); P.text("~" + flyTime(k_).toUpperCase() + " DE VOO", Spt - 82, 2 + H * 0.065, 80, H * 0.05, M, wc(0.6), "r"); }
    }
  } else if (md === "cont") {
    const vis = gigs.slice(0, 6), seq = vis.map(g => ({ g, q: F.P(g.ge.la, g.ge.lo) }));
    for (let k = 0; k < seq.length - 1; k++) {
      const A = seq[k].g.ge, B = seq[k + 1].g.ge; if (gcDist(A, B) < 0.2 * RAD) continue;
      const pts = gcPts(A, B, 40).map(g => { const q = F.P(g.la, g.lo); return [q.x, q.y, g.t, q.z]; }).filter(q => q[3] > 0 && Math.hypot(q[0] - H, q[1] - H) < Rc - 1); if (pts.length < 6) continue;
      const up = legs(pts, false, 0.9, 1);
      if (lv >= 1) [0.33, 0.66].forEach(t => { const i = Math.round(t * (up.length - 1)), q = up[i], q2 = up[Math.min(up.length - 1, i + 1)], an = Math.atan2(q2[1] - q[1], q2[0] - q[0]), s_ = lv >= 2 ? 3 : 2.2, p = new Path(); [[s_, 0], [-s_ * 0.7, -s_ * 0.7], [-s_ * 0.3, 0], [-s_ * 0.7, s_ * 0.7]].forEach((v, j) => { const pt = new Point(P.X(q[0] + v[0] * Math.cos(an) - v[1] * Math.sin(an)), P.X(q[1] + v[0] * Math.sin(an) + v[1] * Math.cos(an))); if (j) p.addLine(pt); else p.move(pt); }); p.closeSubpath(); P.ctx.addPath(p); P.ctx.setFillColor(wc(1)); P.ctx.fillPath(); });
    }
    seq.forEach((s, i) => { const q = s.q;
      if (!ins(q)) { if (lv >= 1) { const an = Math.atan2(q.y - H, q.x - H), ex = H + Math.cos(an) * (Rc - 5), ey = H + Math.sin(an) * (Rc - 5), s_ = lv >= 2 ? 4 : 3, p = new Path(); [[s_, 0], [-s_, -s_ * 0.9], [-s_, s_ * 0.9]].forEach((v, j) => { const pt = new Point(P.X(ex + v[0] * Math.cos(an) - v[1] * Math.sin(an)), P.X(ey + v[0] * Math.sin(an) + v[1] * Math.cos(an))); if (j) p.addLine(pt); else p.move(pt); }); p.closeSubpath(); P.ctx.addPath(p); P.ctx.setFillColor(wc(1)); P.ctx.fillPath();
          if (lv >= 2) { const t_ = iata(s.g.ge.n, s.g.ge) + " " + dleft(s.g.at) + "D", ff = H * (lv >= 3 ? 0.05 : 0.065), tw = t_.length * ff * 0.62, tx = Math.min(Spt - tw - 6, Math.max(4, ex - Math.cos(an) * ff * 2 - tw / 2)), ty = place(tx, ey - Math.sin(an) * ff * 1.6, tw, ff * 1.5); tagBox(P, t_, tx, ty, ff, 0.95); } } return; }
      if (i === 0) pinMain(P, q.x, q.y, r, lv); else if (lv >= 1) { const br = r * 2.3; P.circ(q.x, q.y, br, wc(1), true); P.text(String(i + 1), q.x - br, q.y - br * 0.66, br * 2, br * 1.3, Font.heavyMonospacedSystemFont || M, new Color("#0b0b10", 1), "c"); } else P.circ(q.x, q.y, r, wc(1), true);
      if (lv >= 2) { const t_ = iata(s.g.ge.n, s.g.ge), sub = dleft(s.g.at) + "D" + (lv >= 3 ? " · " + semana(s.g.at).toUpperCase() + " " + dia(s.g.at).toUpperCase() + " · " + s.g.ge.n.toUpperCase() : ""), tw = Math.max(t_.length * fs * 0.62, sub.length * fs * 0.58 * 0.62) + 6; let x = q.x + r * 3.2; if (x + tw > Spt - 2) x = q.x - r * 3.2 - tw; const y0 = q.y - r * 3, y = place(x, y0, tw, fs * 2.3); if (Math.abs(y - y0) > 1) { P.line(q.x + r, q.y + r, x - 3, y, wc(0.7), 0.6); P.circ(x - 3, y, 0.9, wc(0.9), true); } tagBox(P, t_, x, y, fs, 1, sub); }
    });
    if (lv >= 3) { const n = seq.filter(s => ins(s.q)).length, out = gigs.length - n; P.text(n + (n === 1 ? " GIG AQUI" : " GIGS AQUI"), Spt - 82, 2, 80, H * 0.05, M, wc(0.6), "r"); if (out > 0) P.text("+" + out + " FORA", Spt - 82, 2 + H * 0.065, 80, H * 0.05, M, wc(0.6), "r"); }
  } else { // MUNDO: rota da turnê (arcos que saem do globo), pinos, próxima com mira
    const vis = gigs.slice(0, 5);
    for (let k = 0; k < vis.length - 1; k++) { const A = vis[k].ge, B = vis[k + 1].ge; if (gcDist(A, B) < 0.5 * RAD) continue; const span = gcDist(A, B), pts = gcPts(A, B, 40).map(g => { const q = F.P(g.la, g.lo), l = 1 + 0.12 * Math.sin(g.t * Math.PI) * Math.min(1, span / (60 * RAD)); return [H + (q.x - H) * l, H + (q.y - H) * l, q.z]; }); const seg = []; pts.forEach(q => { if (q[2] > 0) seg.push(q); }); dashPts(P, seg, lv ? 2 : 1.4, lv ? 2.2 : 1.6, wc(0.95), lv >= 2 ? 1 : 0.8); }
    vis.forEach((g, i) => { const q = F.P(g.ge.la, g.ge.lo); if (q.z <= 0) return; if (i === 0) pinMain(P, q.x, q.y, r, lv); else { glowAt(P, q.x, q.y, r * 3, 0.5); P.circ(q.x, q.y, r, wc(1), true); }
      if (lv >= 2 && (i === 0 || lv >= 3)) { const t_ = iata(g.ge.n, g.ge), tw = t_.length * fs * 0.62 + 6; let x = q.x + r * 3.2; if (x + tw > Spt - 2) x = q.x - r * 3.2 - tw; tagBox(P, t_, x, place(x, q.y - r * 3.2, tw, fs * 1.5), fs, 1); } });
    if (lv >= 3) { const n = gigs.length, cs = {}; gigs.forEach(g => cs[g.ge.n] = 1); P.text(n + (n === 1 ? " GIG" : " GIGS"), Spt - 82, 2, 80, H * 0.05, M, wc(0.6), "r"); P.text(Object.keys(cs).length + " CIDADES", Spt - 82, 2 + H * 0.065, 80, H * 0.05, M, wc(0.6), "r"); }
  }
  if (lv >= 3) { const g0 = (md === "voo" && c && c.trip && c.trip.b) || (gigs[0] && gigs[0].ge); if (g0) { const q = coord(g0); P.text(q[0], 3, Spt - 22, 70, H * 0.05, M, wc(0.6)); P.text(q[1], 3, Spt - 12, 70, H * 0.05, M, wc(0.6)); } }
  return P.img();
}
/* CIDADE no estilo novo: ruas reais do app na lente + mira + hotel/aeroporto com caminho + anéis de km + lua */
function cityLens(c, nx, Spt, lv) {
  const P = pen(Spt, Spt), H = Spt / 2, Rc = H - (lv >= 2 ? H * 0.16 : 2), M = Font.boldMonospacedSystemFont, kmPt = Rc / 10, kq = CITY.k ? CITY.k.split(",").map(Number) : [nx.ge ? nx.ge.la : 0, nx.ge ? nx.ge.lo : 0], la0 = kq[0], lo0 = kq[1], cl = Math.cos(la0 * RAD);
  if (lv >= 2) { for (let d = 0; d < 360; d += 2) { const t = d * RAD, Mj = d % 30 === 0, mj = d % 10 === 0, r1 = Rc + H * 0.05, r2 = r1 + (Mj ? H * 0.06 : mj ? H * 0.04 : H * 0.022); P.line(H + Math.cos(t) * r1, H + Math.sin(t) * r1, H + Math.cos(t) * r2, H + Math.sin(t) * r2, wc(Mj ? 0.7 : mj ? 0.4 : 0.2), Mj ? 0.9 : 0.5); }
    if (lv >= 3) [["N", -90], ["L", 0], ["S", 90], ["O", 180]].forEach(q => { const t = q[1] * RAD, rr = Rc + H * 0.135, ff = H * 0.055; P.text(q[0], H + Math.cos(t) * rr - ff, H + Math.sin(t) * rr - ff * 0.68, ff * 2, ff, M, wc(0.85), "c"); }); }
  for (let i = 1; i <= 7; i++) P.circ(H, H, Rc + i * (lv ? 0.9 : 0.5), wc(0.05 - i * 0.006), false, 1);
  P.circ(H, H, Rc, wc(0.035), true);
  P.ctx.drawImageInRect(CITY.img, new Rect(P.X(H - Rc), P.X(H - Rc), P.X(Rc * 2), P.X(Rc * 2)));
  for (let i = 0; i < 8; i++) P.circ(H, H, Rc - i * Rc * 0.012, new Color("#000000", 0.08 - i * 0.008), false, Rc * 0.014);
  const ap = CITY.ap || {}, toXY = s => { const q = String(s || "").split(",").map(Number); return q.length === 2 && !isNaN(q[0]) ? [H + (q[1] - lo0) * cl * 111.32 * kmPt, H - (q[0] - la0) * 110.57 * kmPt, q] : null; }, kmBetween = (a, b) => Math.hypot((a[1] - b[1]) * cl * 111.32, (a[0] - b[0]) * 110.57);
  const vq = [la0, lo0], pois = [["apt", toXY(ap.aa), ap.an || "AEROPORTO", ap.ax || ""], ["hot", toXY(ap.ha), "HOTEL", ap.hn || ""]].filter(q => q[1] && Math.hypot(q[1][0] - H, q[1][1] - H) < Rc - 4), chain = pois.map(q => q[1]).concat([[H, H, vq]]);
  if (lv >= 1) for (let k = 0; k < chain.length - 1; k++) { P.line(chain[k][0], chain[k][1], chain[k + 1][0], chain[k + 1][1], new Color("#000000", 0.6), lv >= 2 ? 3.2 : 2.4); dashPts(P, [chain[k], chain[k + 1]], 2.4, 1.8, wc(1), lv >= 2 ? 1.4 : 1); }
  if (lv >= 1) [1, 3, 5].forEach(k => { const rr = k * kmPt; if (rr > Rc - 3) return; const pts = []; for (let a = 0; a <= 360; a += 4) pts.push([H + Math.cos(a * RAD) * rr, H + Math.sin(a * RAD) * rr]); dashPts(P, pts, 1.5, 2, wc(0.55), 0.6); if (lv >= 2 && k > 1) { const t_ = k + " KM", ff = H * 0.045; tagBox(P, t_, H - rr * 0.72 - t_.length * ff * 0.62 - 3, H + rr * 0.72, ff, 0.9); } });
  pinMain(P, H, H, lv === 0 ? 1.4 : lv === 1 ? 1.8 : 2.3, lv);
  pois.forEach(q => { const s_ = lv === 0 ? 3.4 : lv === 1 ? 4.6 : lv === 2 ? 5.6 : 7.4, x = q[1][0], y = q[1][1]; P.circ(x, y, s_, new Color("#08080c", 0.9), true); P.circ(x, y, s_, wc(1), false, lv ? 0.9 : 0.7);
    if (q[0] === "apt") planeAt(P, x, y, s_ * 0.7, -Math.PI / 4, wc(1)); else P.text("H", x - s_, y - s_ * 0.78, s_ * 2, s_ * 1.15, Font.heavySystemFont, wc(1), "c");
    if (lv >= 2) { const ff = H * (lv >= 3 ? 0.05 : 0.065), dk = kmBetween(q[1][2], chain[chain.indexOf(q[1]) + 1][2]).toFixed(1).replace(".", ","), t_ = q[2] + (lv >= 3 ? " · " + dk + " KM" : ""), ww = t_.length * ff * 0.62; let tx = x + s_ + 3; if (tx + ww > Spt - 2) tx = x - s_ - 3 - ww; tagBox(P, t_, tx, y, ff, 1, lv >= 3 ? q[3] : ""); } });
  if (lv >= 2) { const ff = H * (lv >= 3 ? 0.06 : 0.07), nm = (nx.t || "").split(/\s+/)[0].toUpperCase().slice(0, 10), tw = nm.length * ff * 0.62; tagBox(P, nm, H - 9 - tw, H - 9, ff, 1); }
  if (lv >= 2) { const s = setState(nx), mx = Spt - H * 0.16, my = Spt - H * 0.18, mr = H * 0.055; if (!s || s.night) { P.circ(mx, my, mr, wc(1), true); P.circ(mx + mr * 0.45, my - mr * 0.35, mr * 0.88, new Color("#0e0e12", 1), true); } else { P.circ(mx, my, mr * 0.6, wc(1), true); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; P.line(mx + Math.cos(a) * mr * 0.85, my + Math.sin(a) * mr * 0.85, mx + Math.cos(a) * mr * 1.2, my + Math.sin(a) * mr * 1.2, wc(1), 0.8); } } }
  if (lv >= 3) { const s = setState(nx); if (s) { P.text("SET " + hm(s.a).toUpperCase(), Spt - 82, 2, 80, H * 0.05, M, wc(0.6), "r"); P.text("ATÉ " + hm(s.e).toUpperCase(), Spt - 82, 2 + H * 0.065, 80, H * 0.05, M, wc(0.6), "r"); } const q = coord({ la: la0, lo: lo0 }); P.text(q[0], 3, Spt - 22, 70, H * 0.05, M, wc(0.6)); P.text(q[1], 3, Spt - 12, 70, H * 0.05, M, wc(0.6)); }
  { const sx = H - Rc * 0.42, sy = H - Rc * 0.45; for (let i = 6; i >= 1; i--) P.circ(sx, sy, Rc * 0.14 * i, wc(0.012), true); }
  P.circ(H, H, Rc, wc(lv ? 0.7 : 0.6), false, lv ? 0.9 : 0.7);
  return P.img();
}
const lvOf = pt => pt <= 80 ? 0 : pt < 120 ? 1 : pt < 175 ? 2 : 3;
function circGlobe(c) {
  const S = px(70), base = lensNew(c, "mundo", 70, 0) || zoomMap(S, c, "", 90, false, null, { far: 0.84 }), n = c && c.gigs ? c.gigs.length : 0, d = nDays(c, c && c.next && c.next.at);
  return dialFx(base, { top: n ? "RADAR · " + n + (n === 1 ? " GIG" : " GIGS") : "RADAR", big: d.big, unit: d.unit });
}

/* ===== círculo CONTINENTE: o zoom do retângulo (32°) + anel da contagem (120 dias = vazio) ===== */
function circCont(c, pt, bare) {
  { const nw = lensNew(c, "cont", pt || 70, bare ? lvOf(pt || 70) : 0); if (nw) { if (bare) return nw; const g0_ = c && c.next && c.next.ge; return dialFx(nw, { pt, big: String(g0_ ? c.gigs.filter(g => g.ge && gcDist(g.ge, g0_) < 30 * RAD).length : (c && c.gigs ? c.gigs.length : 0)), icon: "pin" }); } }
  const S = px(pt || 70), n = c && c.gigs ? c.gigs.length : 0, g0 = c && c.next && c.next.ge, gs = g0 ? c.gigs.filter(g => g.ge && gcDist(g.ge, g0) < 30 * RAD).slice(0, 5).map(g => g.ge) : [];
  const ctr = gs.length > 1 ? midGe(gs) : null;
  if (bare) return dialFx(zoomMap(S, c, "", 32, false, ctr, { noSweep: true }), { pt });
  return dialFx(zoomMap(S, c, "", 32, false, ctr, { noSweep: true }), { pt, big: String(g0 ? c.gigs.filter(g => g.ge && gcDist(g.ge, g0) < 30 * RAD).length : n), icon: "pin" });
}
/* ===== círculo CIDADE: zoom na cidade da gig e o aro vira relógio com o ponteiro na hora do set ===== */
function circCity(c, pt, bare, opt_) {
  const S = px(pt || 70), W = S / 144, H = S / 2, Rc = H - 3 * W, ctx = new DrawContext(); ctx.size = new Size(S, S); ctx.opaque = false; ctx.respectScreenScale = false;
  const wc_ = a => new Color("#ffffff", Math.max(0, Math.min(1, a))), nx = c && c.next, kq = CITY && CITY.k ? CITY.k.split(",").map(Number) : [], ok = CITY && CITY.img && nx && (nx.ge && kq.length === 2 && !isNaN(kq[0]) ? Math.abs(kq[0] - nx.ge.la) < 0.7 && Math.abs(kq[1] - nx.ge.lo) < 0.7 : (CITY.at === nx.at.slice(0, 16) || (CITY.at && CITY.at.slice(0, 10) === nx.at.slice(0, 10)))); // com cidade conhecida, só aceita o mapa se ele for DESSA cidade
  if (CITY && CITY.img && nx && !ok) CERR = "outra";
  if (ok && !(typeof opt_ === "object" && opt_ && opt_.old)) { const im = cityLens(c, nx, pt || 70, bare ? lvOf(pt || 70) : 0); if (bare) return im; const hasT_ = nx.at.length >= 16, at_ = pd(nx.at), night_ = hasT_ && (at_.getHours() >= 18 || at_.getHours() < 6); return dialFx(im, hasT_ ? { pt, big: hora(nx.at), icon: night_ ? "moon" : "sun" } : { pt, big: "—" }); }
  if (ok) {
    // textura de pontos leve (mesma da família) + mapa real centrado no local da gig
    for (let y = 4 * W; y < S; y += 6 * W) for (let x = 4 * W; x < S; x += 6 * W) if (Math.hypot(x - H, y - H) < Rc - 1.5 * W) { ctx.setFillColor(wc_(0.05)); ctx.fillEllipse(new Rect(x - 0.6 * W, y - 0.6 * W, 1.2 * W, 1.2 * W)); }
    ctx.drawImageInRect(CITY.img, new Rect(H - Rc, H - Rc, Rc * 2, Rc * 2));
    [[16, 0.25], [10, 0.55]].forEach(r => { ctx.setStrokeColor(wc_(r[1])); ctx.setLineWidth(1.4 * W); ctx.strokeEllipse(new Rect(H - r[0] * W, H - r[0] * W, r[0] * 2 * W, r[0] * 2 * W)); });
    ctx.setFillColor(new Color("#000000", 0.7)); ctx.fillEllipse(new Rect(H - 6.5 * W, H - 6.5 * W, 13 * W, 13 * W)); ctx.setFillColor(wc_(1)); ctx.fillEllipse(new Rect(H - 4.6 * W, H - 4.6 * W, 9.2 * W, 9.2 * W));
    for (let d = 0; d < 360; d += 5) { const a = d * RAD, M = d % 30 === 0, r1 = Rc - 0.5 * W, r2 = Rc - (M ? 6 : 3) * W, p = new Path(); p.move(new Point(H + Math.cos(a) * r1, H + Math.sin(a) * r1)); p.addLine(new Point(H + Math.cos(a) * r2, H + Math.sin(a) * r2)); ctx.addPath(p); ctx.setStrokeColor(wc_(M ? 0.7 : 0.3)); ctx.setLineWidth((M ? 1.3 : 0.9) * W); ctx.strokePath(); }
    ctx.setStrokeColor(wc_(0.75)); ctx.setLineWidth(1.6 * W); ctx.strokeEllipse(new Rect(H - Rc, H - Rc, Rc * 2, Rc * 2));
  } else ctx.drawImageInRect(zoomMap(S, c, "", 6, false, null, { noSweep: true }), new Rect(0, 0, S, S)); // sem mapa ainda (app não abriu): cidade no mapa normal
  if (bare || !nx) return dialFx(ctx.getImage(), bare ? { pt } : { pt, big: "—" });
  const hasT = nx.at.length >= 16, at = pd(nx.at), night = hasT && (at.getHours() >= 18 || at.getHours() < 6);
  return dialFx(ctx.getImage(), hasT ? { pt, big: hora(nx.at), icon: night ? "moon" : "sun" } : { pt, big: "—" });
}

function km(a, b) { return a && b ? Math.round(gcDist(a, b) * 6371) : 0; }
function flyTime(k) { if (!k) return ""; const m = Math.round((k / 780 + 0.55) * 60 / 5) * 5; return Math.floor(m / 60) + "h" + (m % 60 ? pad(m % 60) : ""); }
function badge(n, z, hot, AC) { const P = pen(z, z); P.circ(z / 2, z / 2, z / 2 - 0.5, hot ? new Color(AC, 1) : wc(0.9), true); P.text(String(n), 0, z / 2 - z * 0.33, z, z * 0.56, Font.boldMonospacedSystemFont, new Color("#000000", 1), "c"); return P.img(); }

/* ================= HORA DO SET · PÔSTER · LOGÍSTICA (Parameter set · poster · viagem) ================= */
const isSetP = p => /^\s*(set|hora)/.test(p);
/* a gig do set: a que está rolando agora (até o fim do set) ou a próxima */
function setGig(c) {
  if (!c) return null;
  const L = c.gday && c.gday.live ? c.gday.g : null;
  if (L) { const s = setState(L); if (s && !s.done) return L; }
  return c.next;
}
/* fim do set: campo "Set até" (HH:MM, passa da meia-noite se for menor) ou 2 h depois do início */
function setEnd(g) {
  const a = pd(g.at), m = /^(\d{1,2}):(\d{2})$/.exec(String(g.end || "").trim());
  if (!m) return new Date(a.getTime() + 2 * 36e5);
  const e = new Date(a); e.setHours(+m[1], +m[2], 0, 0); if (e <= a) e.setDate(e.getDate() + 1); return e;
}
function setState(g) {
  if (!g || String(g.at).length < 16) return null;
  const a = pd(g.at), e = setEnd(g), now = new Date();
  return { a, e, live: now >= a && now < e, ms: a - now, done: now >= e, night: a.getHours() >= 18 || a.getHours() < 6 };
}
function dhm(ms) { const m = Math.max(0, Math.round(ms / 6e4)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mi = m % 60; return d ? d + "d " + h + "h" : h + "h" + pad(mi); }
function tripBoard(t) { const a = pd(t.at), m = /^(\d{1,2})[:h](\d{2})?$/.exec(String(t.board || "").trim()); if (!m) return new Date(a.getTime() - 36e5); const b = new Date(a); b.setHours(+m[1], +(m[2] || 0), 0, 0); if (b > a) b.setDate(b.getDate() - 1); return b; }
function hm(d) { return pad(d.getHours()) + "h" + (d.getMinutes() ? pad(d.getMinutes()) : ""); }
/* linha do tempo da noite: horas, bloco do set na cor do app e o "agora" */
function setBar(g, Wpt, Hpt, AC) {
  const P = pen(Wpt, Hpt), s = setState(g); if (!s) return P.img();
  const t0 = new Date(s.a.getTime() - 4 * 36e5), t1 = new Date(s.e.getTime() + 3 * 36e5); t0.setMinutes(0, 0, 0);
  const span = t1 - t0, X = t => 4 + (Wpt - 8) * (t - t0) / span, y = Hpt * 0.42, M = Font.boldMonospacedSystemFont;
  P.line(4, y, Wpt - 4, y, wc(0.22), 1);
  for (let t = new Date(t0); t <= t1; t = new Date(t.getTime() + 36e5)) {
    const x = X(t), big = t.getHours() % 2 === 0; P.line(x, y - (big ? 4 : 2.5), x, y + (big ? 4 : 2.5), wc(big ? 0.5 : 0.25), 1);
    if (big && x > 10 && x < Wpt - 14) P.text(pad(t.getHours()) + "h", x - 12, y + 6, 24, 6.4, M, wc(0.5), "c");
  }
  const x1 = X(s.a), x2 = X(s.e);
  P.rrect(x1, y - 5, Math.max(6, x2 - x1), 10, 3, new Color(AC, 0.28), true); P.rrect(x1, y - 5, Math.max(6, x2 - x1), 10, 3, new Color(AC, 0.95), false, 1.2);
  P.text("SET", x1, y - 4.6, Math.max(18, x2 - x1), 6.6, M, new Color(AC, 1), "c");
  const now = new Date();
  if (now >= t0 && now <= t1) { const xn = X(now); P.line(xn, y - 9, xn, y + 9, wc(1), 1.3); P.circ(xn, y - 9, 2, wc(1), true); P.text("AGORA", xn - 15, 0, 30, 5.8, M, wc(0.85), "c"); }
  else if (now < t0) P.text("◂ " + dhm(s.ms), 0, 0, 60, 6, M, wc(0.55));
  return P.img();
}
/* código de barras (fixo por texto, como num ingresso) */
function barcode(str, Wpt, Hpt) {
  const P = pen(Wpt, Hpt); let h = 7; String(str || "volta").split("").forEach(ch => { h = (h * 31 + ch.charCodeAt(0)) >>> 0; });
  let x = 0; while (x < Wpt) { h = (h * 1103515245 + 12345) >>> 0; const bw = 0.6 + (h >> 16) % 3 * 0.7, gap = 0.7 + (h >> 20) % 3 * 0.6; if (x + bw > Wpt) break; P.rrect(x, 0, bw, Hpt, 0, wc(0.88), true); x += bw + gap; }
  return P.img();
}
/* picote do ingresso: tracejado com dois meio-círculos */
function perf(len, vertical) {
  const P = vertical ? pen(10, len) : pen(len, 10);
  for (let i = 8; i < len - 8; i += 5) vertical ? P.line(5, i, 5, i + 2.4, wc(0.35), 1) : P.line(i, 5, i + 2.4, 5, wc(0.35), 1);
  if (vertical) { P.circ(5, 0, 4.5, wc(0.3), false, 1); P.circ(5, len, 4.5, wc(0.3), false, 1); } else { P.circ(0, 5, 4.5, wc(0.3), false, 1); P.circ(len, 5, 4.5, wc(0.3), false, 1); }
  return P.img();
}
/* aviãozinho de linha (mesmo traço dos ícones) */
function planeIc(z, a, hex) {
  const P = pen(z, z), col = new Color(hex || "#ffffff", a == null ? 0.9 : a), p = new Path(), X = P.X;
  [[1, .5], [.62, .44], [.34, .06], [.24, .06], [.4, .44], [.16, .46], [.06, .3], [0, .3], [.04, .5], [0, .7], [.06, .7], [.16, .54], [.4, .56], [.24, .94], [.34, .94], [.62, .56]].forEach((q, i) => { const pt = new Point(X(q[0] * z), X(q[1] * z)); if (i) p.addLine(pt); else p.move(pt); });
  p.closeSubpath(); P.ctx.addPath(p); P.ctx.setFillColor(col); P.ctx.fillPath(); return P.img();
}
/* anel do círculo da Tela Bloqueada (hora do set): relógio de 24 h com o arco do que já passou */
function setRing(c, g) {
  const S = 70, P = pen(S, S), H = S / 2, R = H - 2, s = setState(g);
  for (let d = 0; d < 360; d += 7.5) { const a = (d - 90) * RAD, M = d % 45 === 0; P.line(H + Math.cos(a) * (R - (M ? 5 : 3)), H + Math.sin(a) * (R - (M ? 5 : 3)), H + Math.cos(a) * R, H + Math.sin(a) * R, wc(M ? 0.7 : 0.3), M ? 1.3 : 0.8); }
  let f = 0; if (s) f = s.live ? (Date.now() - s.a) / (s.e - s.a) : s.ms < 864e5 ? 1 - s.ms / 864e5 : 0;
  if (f > 0) { const p = new Path(), n = Math.max(2, Math.round(80 * f)); for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + 2 * Math.PI * f * i / n, pt = new Point(P.X(H + Math.cos(a) * (R - 8)), P.X(H + Math.sin(a) * (R - 8))); if (i) p.addLine(pt); else p.move(pt); } P.ctx.addPath(p); P.ctx.setStrokeColor(wc(1)); P.ctx.setLineWidth(P.X(2.4)); P.ctx.strokePath(); }
  P.circ(H, H, R - 8, wc(0.18), false, 1);
  return P.img();
}
/* linha da Tela Bloqueada: escolhe a frase mais útil do momento */
function emH(ms) { const m = Math.max(0, Math.round(ms / 6e4)); return m < 60 ? "em " + m + " min" : m < 1440 ? "em " + Math.floor(m / 60) + "h" + (m % 60 ? pad(m % 60) : "") : "em " + Math.round(m / 1440) + " dias"; }
function inlineLine(c, prm) {
  const city = g => g && g.ge ? g.ge.n : (g && g.loc ? g.loc.split(",").pop().trim() : "");
  const g = setGig(c), s = setState(g), tr = c && c.trip, bd = tr ? tripBoard(tr) : null, bms = bd ? bd - new Date() : 0;
  const nm = g ? g.t : "", rt = tr ? iata(tr.from, tr.a) + "→" + iata(tr.to, tr.b) : "";
  const L = {
    live: () => s && s.live ? ["waveform", ["No ar até " + hm(s.e), nm]] : null,
    set: () => s && !s.live && s.ms < 864e5 ? [s.night ? "moon.stars.fill" : "sun.max.fill", ["Set " + hm(s.a) + " " + emH(s.ms), nm]] : null,
    board: () => tr && bms > -30 * 6e4 && bms < 864e5 ? ["airplane", [bms > 0 ? "Embarque " + hm(bd) : "Embarcando", tr.gate ? "portão " + tr.gate : "", rt, tr.seat || ""]] : null,
    owe: () => c && c.owe && c.owe.length ? ["banknote", [brl(c.owe.reduce((a, o) => a + o.falta, 0)) + " pra cobrar", (c.owe[0].p.who || c.owe[0].p.title || "").split(" ")[0]]] : null,
    count: () => { if (!g) return ["globe.americas.fill", ["Sem gig no radar"]]; const n = dleft(g.at); return ["globe.americas.fill", [n === 0 ? "Hoje" : n === 1 ? "Amanhã" : n + " dias", city(g), nm, n > 1 ? dia(g.at) : ""]]; },
    setFar: () => g && s ? [s.night ? "moon.stars.fill" : "sun.max.fill", ["Set " + hm(s.a), semana(g.at) + " " + dia(g.at), nm]] : null,
    trip: () => tr ? ["airplane", [rt, semana(tr.at) + " " + dia(tr.at), "emb. " + hm(bd), tr.seat || ""]] : ["airplane", ["Sem viagem marcada"]],
    ticket: () => g ? ["ticket.fill", [nm, city(g), dia(g.at)]] : null,
    cityL: () => g ? ["mappin.and.ellipse", [city(g) || nm, s ? hm(s.a) : "", dleft(g.at) === 0 ? "hoje" : dleft(g.at) + "d"]] : null,
    cont: () => { const g0 = c && c.next && c.next.ge, n = g0 ? c.gigs.filter(x => x.ge && gcDist(x.ge, g0) < 30 * RAD).length : (c ? c.gigs.length : 0); return ["globe.americas.fill", [n + (n === 1 ? " gig" : " gigs") + " no radar", c && c.next ? "próx. " + (city(c.next) || c.next.t) + " " + dleft(c.next.at) + "d" : ""]]; },
    tasks: () => c && c.tasks.length ? ["checklist", [c.tasks.length + (c.tasks.length === 1 ? " tarefa" : " tarefas"), c.late ? c.late + " atrasada" + (c.late > 1 ? "s" : "") : "", c.tasks[0].title]] : ["checkmark.circle", ["Dia livre", "nada pendente"]],
    ret: () => c && c.ret && c.ret.length ? ["person.wave.2.fill", ["Retornar " + c.ret[0].name.split(" ")[0] + (c.ret.length > 1 ? " +" + (c.ret.length - 1) : "")]] : ["checkmark.circle", ["Tudo em dia"]]
  };
  const order = isSetP(prm) ? ["live", "set", "setFar", "count"] : /viagem|voo/.test(prm) ? ["board", "trip"] : /poster/.test(prm) ? ["live", "ticket", "count"] : /cidade|noite/.test(prm) ? ["live", "cityL", "count"] : /contin/.test(prm) ? ["cont"] : /tarefa|task/.test(prm) ? ["tasks"] : /cobrar/.test(prm) ? ["owe", "ret"] : ["live", "set", "board", "owe", "count"];
  for (const k of order) { const r = L[k](); if (r) return [r[0], fitLine(r[1])]; }
  return ["globe.americas.fill", "Volta aos Palcos"];
}
/* a linha acima do relógio cabe uns 30 caracteres: entra a 1ª parte e as próximas só se couberem inteiras */
function fitLine(parts, max) {
  max = max || 27; parts = parts.filter(Boolean); let out = parts[0] || "";
  for (let i = 1; i < parts.length; i++) { const t = out + " · " + parts[i]; if (t.length <= max) out = t; }
  return out;
}
function inlineW(w, c, prm) {
  const r = inlineLine(c || { gigs: [], tasks: [], owe: [], ret: [] }, prm);
  try { const sy = SFSymbol.named(r[0]) || SFSymbol.named("globe.americas.fill"); sy.applyFont(Font.systemFont(12)); w.addImage(sy.image); } catch (e) { }
  const t = w.addText(r[1]); t.font = Font.mediumSystemFont(12);
  // perto do set ou do embarque, atualiza mais vezes (o iPhone decide, mas pedimos 5 min)
  const g = setGig(c), s = setState(g), tr = c && c.trip, bms = tr ? tripBoard(tr) - new Date() : 1e12;
  if ((s && (s.live || s.ms < 3 * 36e5)) || (bms > 0 && bms < 3 * 36e5)) w.refreshAfterDate = new Date(Date.now() + 5 * 60e3);
}
function placeOf(g) { return g ? (g.addr || g.loc || (g.ge ? g.ge.n : "")) : ""; }
function prepItems(c, g) {
  const items = [], gt = (c.gtk || []).filter(t => t.gigId && t.gigId === g.id);
  gt.forEach(t => { if (t.sub && t.sub.length) t.sub.forEach(x => items.push(x)); else items.push(t.title); });
  if (!gt.some(t => /equipamento/i.test(t.title))) (c.kit == null ? "Pen drives com o set (e um de backup)\nFones de ouvido\nCabo e adaptador RCA\nCarregador e bateria do celular\nHorário e rider confirmados com a casa\nRoupa do set" : c.kit).split(/\n/).map(x => x.trim()).filter(Boolean).forEach(x => items.push(x));
  return items.filter((x, i, a) => a.indexOf(x) === i);
}
/* ================= PASSAGEM AÉREA (Parameter viagem): arte do cartão em branco com transparência ================= */
function arcPts(cx, cy, r, a0, a1, n) { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; }
/* contorno do cartão: cantos redondos e os dois recortes de meia-lua do picote (vertical em px ou horizontal em py) */
function passShape(W, H, r, px, py, nr) {
  const P_ = Math.PI; let o = [];
  if (px) o = o.concat([[r, 0], [px - nr, 0]], arcPts(px, 0, nr, P_, 0, 14), [[W - r, 0]]); else o.push([r, 0], [W - r, 0]);
  o = o.concat(arcPts(W - r, r, r, -P_ / 2, 0, 8));
  if (py) o = o.concat([[W, py - nr]], arcPts(W, py, nr, -P_ / 2, -3 * P_ / 2, 14), [[W, H - r]]); else o.push([W, H - r]);
  o = o.concat(arcPts(W - r, H - r, r, 0, P_ / 2, 8));
  if (px) o = o.concat([[px + nr, H]], arcPts(px, H, nr, 0, -P_, 14), [[r, H]]); else o.push([r, H]);
  o = o.concat(arcPts(r, H - r, r, P_ / 2, P_, 8));
  if (py) o = o.concat([[0, py + nr]], arcPts(0, py, nr, P_ / 2, -P_ / 2, 14), [[0, r]]); else o.push([0, r]);
  o = o.concat(arcPts(r, r, r, P_, 3 * P_ / 2, 8));
  return o;
}
function rnd(seed) { let h = seed >>> 0 || 7; return () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; }; }
function hashS(s) { let h = 7; String(s || "").split("").forEach(ch => { h = (h * 31 + ch.charCodeAt(0)) >>> 0; }); return h; }
/* opt: px/py (picote), head (altura da faixa do topo), main (largura/altura da parte principal pra textura), ac, seed */
function passArt(W, H, opt) {
  const P = pen(W, H), X = P.X, r = 13, nr = 7, ac = a => new Color(opt.ac || "#3dff8f", a), R_ = rnd(opt.seed);
  const path = pts => { const p = new Path(); pts.forEach((q, i) => i ? p.addLine(new Point(X(q[0]), X(q[1]))) : p.move(new Point(X(q[0]), X(q[1])))); p.closeSubpath(); return p; };
  const sh = passShape(W - 1, H - 1, r, opt.px, opt.py, nr).map(q => [q[0] + 0.5, q[1] + 0.5]);
  // corpo: papel escuro levemente iluminado
  P.ctx.addPath(path(sh)); P.ctx.setFillColor(wc(0.075)); P.ctx.fillPath();
  // luz vindo de cima (faixas que somem) e brilho diagonal
  for (let i = 0; i < 14; i++) P.rrect(r * 0.6, 1 + i * 2.2, W - r * 1.2, 2.2, 0, wc(0.022 * (1 - i / 14)), true);
  { const p = new Path(), x0 = W * 0.18; [[x0, 3], [x0 + W * 0.16, 3], [x0 + W * 0.02, H - 3], [x0 - W * 0.14, H - 3]].forEach((q, i) => i ? p.addLine(new Point(X(q[0]), X(q[1]))) : p.move(new Point(X(q[0]), X(q[1])))); p.closeSubpath(); P.ctx.addPath(p); P.ctx.setFillColor(wc(0.025)); P.ctx.fillPath(); }
  // faixa do cabeçalho com hachura diagonal
  const hd = opt.head || 0;
  if (hd) {
    const hx = 1, hw = (opt.px || W) - 2; P.rrect(hx + 0.5, 1, hw - 1, hd, 0, wc(0.06), true);
    for (let x = -hd; x < hw; x += 3.2) { const x1 = Math.max(hx + 1, x), y1 = 1 + (x1 - x), x2 = Math.min(hw, x + hd), y2 = 1 + (x2 - x); if (x2 > x1) P.line(x1, y1, x2, y2, wc(0.05), 0.5); }
    P.line(hx + 8, hd + 1, (opt.px || W) - 8, hd + 1, ac(0.85), 1.6);
  }
  // textura de segurança: ondas (guilhoché) na parte principal
  const mw = opt.mainW || (opt.px || W), mh = opt.mainH || (opt.py || H), y0 = hd + 6;
  for (let k = 0; k < 9; k++) { const p = new Path(); for (let x = 8; x <= mw - 8; x += 2) { const y = y0 + (mh - y0 - 8) * (0.15 + 0.7 * k / 8) + Math.sin(x / 11 + k * 0.7) * 4 + Math.sin(x / 29 - k) * 3; const pt = new Point(X(x), X(y)); if (x === 8) p.move(pt); else p.addLine(pt); } P.ctx.addPath(p); P.ctx.setStrokeColor(wc(0.035)); P.ctx.setLineWidth(X(0.5)); P.ctx.strokePath(); }
  // roseta (espirógrafo) no canto da parte principal
  { const cx = mw * 0.78, cy = y0 + (mh - y0) * 0.55, R1 = Math.min(mw, mh) * 0.26; const p = new Path(); for (let i = 0; i <= 720; i++) { const t = i / 720 * Math.PI * 2, rr = R1 * (0.62 + 0.38 * Math.cos(9 * t)); const pt = new Point(X(cx + Math.cos(t) * rr), X(cy + Math.sin(t) * rr)); if (i) p.addLine(pt); else p.move(pt); } P.ctx.addPath(p); P.ctx.setStrokeColor(wc(0.045)); P.ctx.setLineWidth(X(0.5)); P.ctx.strokePath(); P.circ(cx, cy, R1 * 1.05, wc(0.03), false, 0.5); P.circ(cx, cy, R1 * 0.5, wc(0.03), false, 0.5); }
  // granulado fino
  for (let i = 0; i < Math.round(W * H / 55); i++) P.circ(R_() * W, R_() * H, 0.35, wc(0.05 + R_() * 0.05), true);
  // picote: furinhos
  if (opt.px) for (let y = nr + 4; y < H - nr - 3; y += 4.2) P.circ(opt.px + 0.5, y, 0.9, wc(0.38), true);
  if (opt.py) for (let x = nr + 4; x < W - nr - 3; x += 4.2) P.circ(x, opt.py + 0.5, 0.9, wc(0.38), true);
  // microtexto na base da parte principal
  if (opt.micro !== false) { const t = "VOLTA AOS PALCOS · CARTÃO DE EMBARQUE · ".repeat(8); P.text(t, 10, (opt.py || H) - 7.2, (opt.px || W) - 20, 3.4, Font.boldMonospacedSystemFont, wc(0.22)); }
  // selo holográfico (anéis + estrela) no canhoto
  if (opt.holo) { const hx = opt.holo[0], hy = opt.holo[1], hr = opt.holo[2]; for (let i = 0; i < 5; i++) P.circ(hx, hy, hr * (1 - i * 0.17), i % 2 ? ac(0.35) : wc(0.3), false, 0.6); const p = new Path(); for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? hr * 0.22 : hr * 0.5; const pt = new Point(X(hx + Math.cos(a) * rr), X(hy + Math.sin(a) * rr)); if (i) p.addLine(pt); else p.move(pt); } P.ctx.addPath(p); P.ctx.setFillColor(wc(0.45)); P.ctx.fillPath(); }
  // borda: contorno, luz no alto e borda interna (relevo)
  P.ctx.addPath(path(sh)); P.ctx.setStrokeColor(wc(0.34)); P.ctx.setLineWidth(X(1)); P.ctx.strokePath();
  P.line(r, 1.3, (opt.px ? opt.px - nr - 2 : W - r), 1.3, wc(0.6), 0.8); if (opt.px) P.line(opt.px + nr + 2, 1.3, W - r, 1.3, wc(0.6), 0.8);
  P.ctx.addPath(path(passShape(W - 7, H - 7, r - 3, opt.px ? opt.px - 3 : 0, opt.py ? opt.py - 3 : 0, nr + 3).map(q => [q[0] + 3.5, q[1] + 3.5]))); P.ctx.setStrokeColor(wc(0.07)); P.ctx.setLineWidth(X(0.6)); P.ctx.strokePath();
  return P.img();
}
/* rota entre os códigos: arco tracejado, pontas e o avião no meio */
function routeLine(Wpt, Hpt, AC) {
  const P = pen(Wpt, Hpt), y = Hpt * 0.62, h = Hpt * 0.42, pts = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push([4 + (Wpt - 8) * t, y - Math.sin(t * Math.PI) * h]); }
  for (let i = 0; i < 40; i += 2) P.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], wc(0.55), 1.1);
  P.circ(4, y, 2.4, wc(0.9), false, 1); P.circ(Wpt - 4, y, 2.4, new Color(AC, 1), true);
  const z = Math.min(16, Hpt * 0.62), im = planeIc(z, 1, "#ffffff"); P.circ(Wpt / 2, y - h, z * 0.62, new Color("#0c0c0e", 0.9), true); P.ctx.drawImageInRect(im, new Rect(P.X(Wpt / 2 - z / 2), P.X(y - h - z / 2), P.X(z), P.X(z)));
  return P.img();
}
/* código 2D estilo Aztec (o das passagens no celular): alvo no centro + módulos */
function aztec(Spt, seed) {
  const n = 23, P = pen(Spt, Spt), m = Spt / n, R_ = rnd(seed), c = (n - 1) / 2;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = Math.max(Math.abs(x - c), Math.abs(y - c)); let on;
    if (d <= 5) on = d % 2 === 0; else if (d === 6) on = (x + y) % 2 === 0; else on = R_() > 0.5;
    if (on) P.rrect(x * m, y * m, m * 0.92, m * 0.92, m * 0.15, wc(0.92), true);
  }
  return P.img();
}
/* ================= TELA BLOQUEADA · NOVOS (Parameter noturno · constelacao · jog · semana · canhoto) ================= */
/* terra por latitude: linhas de 1° com os cruzamentos dos contornos (calcula 1 vez) */
let LROWS = null;
function landRows() {
  if (LROWS) return LROWS; LROWS = {};
  const polys = rings().map(A => { let o0 = 9, o1 = -9, a0 = 9; for (let j = 0; j < A.length; j += 2) { o0 = Math.min(o0, A[j + 1]); o1 = Math.max(o1, A[j + 1]); a0 = Math.min(a0, A[j]); } return { A, ok: a0 > -1.15 }; }).filter(q => q.ok);
  for (let la = -60; la <= 84; la++) { const L = la * RAD, xs = []; polys.forEach(q => { const A = q.A; for (let i = 0, j = A.length - 2; i < A.length; j = i, i += 2) { const ya = A[i], yb = A[j]; if ((ya > L) !== (yb > L)) xs.push(((A[j + 1] - A[i + 1]) * (L - ya) / (yb - ya) + A[i + 1]) / RAD); } }); xs.sort((a, b) => a - b); LROWS[la] = xs; }
  return LROWS;
}
function isLandLL(la, lo) { const xs = landRows()[Math.round(la)]; if (!xs) return false; lo = ((lo + 540) % 360) - 180; let n = 0; for (let i = 0; i < xs.length && xs[i] < lo; i++) n++; return n % 2 === 1; }
function orthoF(la0, lo0, R, cx, cy) { const sa = Math.sin(la0 * RAD), ca = Math.cos(la0 * RAD); return { P: (la, lo) => { const l = la * RAD, dl = (lo - lo0) * RAD, cl = Math.cos(l); return { x: cx + R * cl * Math.sin(dl), y: cy - R * (ca * Math.sin(l) - sa * cl * Math.cos(dl)), z: sa * Math.sin(l) + ca * cl * Math.cos(dl) }; }, I: (x, y) => { const X = (x - cx) / R, Y = -(y - cy) / R, r2 = X * X + Y * Y; if (r2 > 1) return null; const Z = Math.sqrt(1 - r2); return [Math.asin(Y * ca + Z * sa) / RAD, lo0 + Math.atan2(X, Z * ca - Y * sa) / RAD]; } }; }
function glowAt(P, x, y, r, a) { for (let i = 6; i >= 1; i--) P.circ(x, y, r * i / 6, wc(a * 0.16), true); }
function coastPen(P, F, a, lw) { rings().forEach(A => { const p = new Path(); let pen_ = false, any = false; for (let j = 0; j < A.length; j += 2) { const q = F.P(A[j] / RAD, A[j + 1] / RAD); if (q.z > 0) { const pt = new Point(P.X(q.x), P.X(q.y)); if (pen_) p.addLine(pt); else p.move(pt); pen_ = true; any = true; } else pen_ = false; } if (any) { P.ctx.addPath(p); P.ctx.setStrokeColor(wc(a)); P.ctx.setLineWidth(P.X(lw)); P.ctx.strokePath(); } }); }
function starPen(P, x, y, r, a) { const p = new Path(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.28 : r, t = i * Math.PI / 4 - Math.PI / 2, pt = new Point(P.X(x + Math.cos(t) * rr), P.X(y + Math.sin(t) * rr)); if (i) p.addLine(pt); else p.move(pt); } p.closeSubpath(); P.ctx.addPath(p); P.ctx.setFillColor(wc(a)); P.ctx.fillPath(); }
/* 1. GLOBO NOTURNO: o planeta na hora do set, noite com luzes de cidade, a gig brilhando */
function circNight(c, z) {
  const S = 70, P = pen(S, S, z), H = S / 2, R = H - 3, g = setGig(c), ge = g && g.ge ? g.ge : { la: -23.55, lo: -46.63 };
  const F = orthoF(Math.max(-35, Math.min(35, ge.la * 0.45)), ge.lo + 8, R, H, H), t = g && String(g.at).length >= 16 ? pd(g.at) : new Date();
  const doy = (t - new Date(t.getFullYear(), 0, 0)) / 864e5, dec = -23.44 * Math.cos(2 * Math.PI / 365 * (doy + 10)), slo = -((t.getUTCHours() + t.getUTCMinutes() / 60) - 12) * 15, sd = [Math.sin(dec * RAD), Math.cos(dec * RAD)], R_ = rnd(5);
  P.circ(H, H, R, wc(0.05), true);
  for (let y = H - R; y < H + R; y += 0.85) for (let x = H - R; x < H + R; x += 0.85) { const q = F.I(x, y); if (!q || !isLandLL(q[0], q[1])) continue; const day = Math.sin(q[0] * RAD) * sd[0] + Math.cos(q[0] * RAD) * sd[1] * Math.cos((q[1] - slo) * RAD), r = R_(); if (day > 0.05) { if (r < 0.3) P.circ(x, y, 0.3, wc(0.22), true); } else if (r < 0.5) P.circ(x, y, 0.3, wc(0.4 + R_() * 0.6), true); }
  for (let lo = 0; lo < 360; lo += 4) { const la = Math.atan(-Math.cos((lo - slo) * RAD) / Math.tan((dec || 0.01) * RAD)) / RAD, q = F.P(la, lo); if (q.z > 0.15) P.circ(q.x, q.y, 0.45, wc(0.45), true); } // linha do anoitecer em pontinhos
  (c && c.gigs ? c.gigs : []).filter(x => x.ge).slice(0, 5).forEach((x, i) => { const q = F.P(x.ge.la, x.ge.lo); if (q.z <= 0) return; const main = x === g || (!g && i === 0); glowAt(P, q.x, q.y, main ? 8 : 4.5, main ? 0.9 : 0.55); P.circ(q.x, q.y, main ? 1.7 : 1, wc(1), true); });
  P.circ(H, H, R, wc(0.55), false, 1);
  return P.img();
}
/* ESTILO CONSTELAÇÃO pra qualquer zoom: contorno fino da costa, céu estrelado, gigs como estrelas ligadas (opt: center, deg, trip, label) */
function starGlobe(c, Spt, deg, opt) {
  opt = opt || {}; const S = Spt, P = pen(S, S), H = S / 2, Rc = H - 3, g0 = opt.center || (c && c.next && c.next.ge) || { la: -23.55, lo: -46.63, n: "" };
  const span = Math.min(deg, 90) * RAD, R = deg >= 80 ? Rc * (opt.far || 1) : Rc / Math.sin(span), F = orthoF(deg >= 80 ? Math.max(-35, Math.min(35, g0.la)) : g0.la, g0.lo, R, H, H), R_ = rnd(9);
  const inC = q => q.z > 0 && Math.hypot(q.x - H, q.y - H) < Rc - 0.5;
  P.circ(H, H, Rc, wc(0.04), true);
  for (let i = 0; i < 55; i++) { const a = R_() * 7, r = R_() * Rc; P.circ(H + Math.cos(a) * r, H + Math.sin(a) * r, 0.3, wc(0.15 + R_() * 0.3), true); }
  rings().forEach(A => { const p = new Path(); let on = false, any = false; for (let j = 0; j < A.length; j += 2) { const q = F.P(A[j] / RAD, A[j + 1] / RAD); if (inC(q)) { const pt = new Point(P.X(q.x), P.X(q.y)); if (on) p.addLine(pt); else p.move(pt); on = true; any = true; } else on = false; } if (any) { P.ctx.addPath(p); P.ctx.setStrokeColor(wc(deg >= 80 ? 0.16 : 0.3)); P.ctx.setLineWidth(P.X(deg >= 80 ? 0.45 : 0.6)); P.ctx.strokePath(); } });
  const line = pts => { if (pts.length < 2) return; const p = new Path(); pts.forEach((q, i) => { const pt = new Point(P.X(q.x), P.X(q.y)); if (i) p.addLine(pt); else p.move(pt); }); P.ctx.addPath(p); P.ctx.setStrokeColor(wc(0.55)); P.ctx.setLineWidth(P.X(0.6)); P.ctx.strokePath(); };
  if (opt.trip && opt.trip.a && opt.trip.b) {
    const a = opt.trip.a, b = opt.trip.b, pts = gcPts(a, b, 40).map(q => F.P(q.la, q.lo)).filter(inC); line(pts);
    [a, b].forEach((x, i) => { const q = F.P(x.la, x.lo); if (!inC(q)) return; if (i) glowAt(P, q.x, q.y, 8, 0.5); starPen(P, q.x, q.y, i ? 5.5 : 3.4, i ? 1 : 0.8); });
    if (pts.length > 2) { const m = pts[Math.floor(pts.length / 2)]; P.circ(m.x, m.y, 4.2, new Color("#000000", 0.7), true); P.ctx.drawImageInRect(planeIc(6, 1), new Rect(P.X(m.x - 3), P.X(m.y - 3), P.X(6), P.X(6))); }
  } else {
    const gs = (c && c.gigs ? c.gigs : []).filter(x => x.ge).slice(0, 6), pts = gs.map(x => F.P(x.ge.la, x.ge.lo)).filter(inC); line(pts);
    pts.forEach((q, i) => { if (i === 0) glowAt(P, q.x, q.y, 9, 0.5); starPen(P, q.x, q.y, i === 0 ? 6 : 3.4, i === 0 ? 1 : 0.8); });
  }
  if (opt.label) P.text(opt.label.toUpperCase(), 0, H + Rc * 0.42, S, 6.8, Font.boldMonospacedSystemFont, wc(1), "c");
  P.circ(H, H, Rc, wc(0.4), false, 0.8);
  return P.img();
}
/* 4. CONSTELAÇÃO: a turnê como estrelas ligadas sobre um globo apagado */
function circConst(c, z) {
  const S = 70, P = pen(S, S, z), H = S / 2, R = H - 3, gs = (c && c.gigs ? c.gigs : []).filter(x => x.ge).slice(0, 6), m = gs.length > 1 ? midGe(gs.map(x => x.ge)) : gs[0] ? gs[0].ge : { la: -15, lo: -40 };
  const F = orthoF(Math.max(-40, Math.min(40, m.la)), m.lo, R, H, H), R_ = rnd(9);
  P.circ(H, H, R, wc(0.04), true); coastPen(P, F, 0.16, 0.45);
  for (let i = 0; i < 55; i++) { const a = R_() * 7, r = R_() * R; P.circ(H + Math.cos(a) * r, H + Math.sin(a) * r, 0.3, wc(0.15 + R_() * 0.3), true); }
  const pts = gs.map(x => F.P(x.ge.la, x.ge.lo)).filter(q => q.z > 0);
  if (pts.length > 1) { const p = new Path(); pts.forEach((q, i) => { const pt = new Point(P.X(q.x), P.X(q.y)); if (i) p.addLine(pt); else p.move(pt); }); P.ctx.addPath(p); P.ctx.setStrokeColor(wc(0.55)); P.ctx.setLineWidth(P.X(0.6)); P.ctx.strokePath(); }
  pts.forEach((q, i) => { if (i === 0) glowAt(P, q.x, q.y, 9, 0.5); starPen(P, q.x, q.y, i === 0 ? 6 : 3.4, i === 0 ? 1 : 0.8); });
  P.circ(H, H, R, wc(0.4), false, 0.8);
  return P.img();
}
/* dígitos de LCD (7 segmentos), desenhados e centralizados exatos em (cx, cy) */
const SEG = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg", "h": "fegc", "n": "egc", "O": "abcdef", "-": "g" };
function segText(P, str, cx, cy, h, col) {
  // largura de cada caractere = o que aparece dele ("1" é só um traço), pra centralizar pelo desenho de verdade
  const cw = h * 0.52, gap = h * 0.24, lw = h * 0.14, chars = String(str).split("").filter(ch => SEG[ch] !== undefined), wOf = ch => ch === "1" ? 0 : cw;
  const tw = chars.reduce((t, ch) => t + wOf(ch), 0) + Math.max(0, chars.length - 1) * gap;
  let x0 = cx - tw / 2; const y0 = cy - h / 2, m = lw * 0.6;
  chars.forEach(ch => {
    const L = x0, R = x0 + wOf(ch), T_ = y0, M = y0 + h / 2, B = y0 + h, sg = { a: [L + m, T_, R - m, T_], b: [R, T_ + m, R, M - m], c: [R, M + m, R, B - m], d: [L + m, B, R - m, B], e: [L, M + m, L, B - m], f: [L, T_ + m, L, M - m], g: [L + m, M, R - m, M] };
    SEG[ch].split("").forEach(k => { const q = sg[k]; P.line(q[0], q[1], q[2], q[3], col, lw); });
    x0 += wOf(ch) + gap;
  });
}
/* 5. JOG DA CDJ-3000 (vista de cima), com luz vindo de cima à esquerda:
   rebaixo do painel com sombra, gomos da lateral em cápsula, anel de metal escovado com reflexos,
   prato com sulcos em faixas e brilho, display redondo com aro cromado, vidro, anel de 60 marcas (acende até o marcador),
   marca do CUE em cima = a gig; o marcador de posição gira até ela (330° de curso, 30+ dias = logo depois do CUE). */
function circJog(c, z) {
  const S = 70, P = pen(S, S, z), H = S / 2, g = setGig(c), s = setState(g), n = g ? dleft(g.at) : null, R_ = rnd(31);
  const LD = -3 * Math.PI / 4, lit = a => 0.5 + 0.5 * Math.cos(a - LD), bk = a => new Color("#000000", a);
  const arc = (r, a0, a1, col, lw) => { const p = new Path(), k = Math.max(4, Math.round(Math.abs(a1 - a0) * r / 1.2)); for (let i = 0; i <= k; i++) { const t = a0 + (a1 - a0) * i / k, pt = new Point(P.X(H + Math.cos(t) * r), P.X(H + Math.sin(t) * r)); if (i) p.addLine(pt); else p.move(pt); } P.ctx.addPath(p); P.ctx.setStrokeColor(col); P.ctx.setLineWidth(P.X(lw)); P.ctx.strokePath(); };
  // 1. rebaixo do painel: fundo, sombra em degradê pra dentro e quina iluminada embaixo à direita
  P.circ(H, H, 34.9, wc(0.05), true);
  for (let i = 0; i < 7; i++) P.circ(H, H, 34.6 - i * 0.35, bk(0.09), false, 0.4);
  arc(34.7, LD + Math.PI - 1.1, LD + Math.PI + 1.1, wc(0.35), 0.5); arc(34.7, LD - 0.9, LD + 0.9, bk(0.5), 0.6);
  // 2. gomos da lateral (cápsulas): corpo + brilho no lado da luz + sombra no outro
  P.circ(H, H, 32.3, wc(0.07), false, 2.2); // faixa da lateral
  for (let i = 0; i < 64; i++) {
    const a = (i + 0.5) / 64 * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), tx = -sa, ty = ca, L = lit(a);
    P.line(H + ca * 31.3, H + sa * 31.3, H + ca * 33.2, H + sa * 33.2, wc(0.12 + 0.3 * L), 1.25);
    P.line(H + ca * 31.4 + tx * 0.35, H + sa * 31.4 + ty * 0.35, H + ca * 33.1 + tx * 0.35, H + sa * 33.1 + ty * 0.35, wc(0.15 + 0.55 * L), 0.3);
    P.line(H + ca * 31.4 - tx * 0.4, H + sa * 31.4 - ty * 0.4, H + ca * 33.1 - tx * 0.4, H + sa * 33.1 - ty * 0.4, bk(0.3), 0.25);
  }
  // sombra do prato sobre os gomos (o prato fica "por cima")
  P.circ(H, H, 31.05, bk(0.55), false, 0.9);
  // 3. anel de metal escovado: riscos radiais finos + bordas + dois reflexos
  for (let i = 0; i < 260; i++) { const a = i / 260 * Math.PI * 2, L = lit(a); P.line(H + Math.cos(a) * 28.9, H + Math.sin(a) * 28.9, H + Math.cos(a) * 30.55, H + Math.sin(a) * 30.55, wc(0.22 + 0.45 * L + R_() * 0.12), 0.32); }
  P.circ(H, H, 30.6, wc(0.85), false, 0.45); P.circ(H, H, 28.85, wc(0.4), false, 0.35);
  arc(29.75, LD - 0.45, LD + 0.45, wc(1), 1.3); arc(29.75, LD + Math.PI - 0.2, LD + Math.PI + 0.2, wc(0.55), 0.9);
  // 4. prato: superfície escura, sulcos em faixas (trilhas) e o brilho da luz correndo pelos sulcos
  P.circ(H, H, 28.6, wc(0.06), true); P.circ(H, H, 28.6, bk(0.4), false, 0.5);
  for (let r = 28.0, b = 0; r > 16.8; r -= 0.5, b++) { if (b % 7 === 6) continue; P.circ(H, H, r, wc(0.045), false, 0.22); [0.5, 0.36, 0.24, 0.13].forEach(sp => { arc(r, LD - sp, LD + sp, wc(0.045), 0.24); arc(r, LD + Math.PI - sp * 0.7, LD + Math.PI + sp * 0.7, wc(0.022), 0.22); }); } // reflexo que some aos poucos
  // 5. display: aro cromado triplo, tela, vidro
  P.circ(H, H, 16.3, bk(0.5), false, 0.7);
  P.circ(H, H, 15.8, wc(0.75), false, 1.2); arc(15.8, LD - 0.7, LD + 0.7, wc(1), 1.25); arc(15.8, LD + Math.PI - 0.6, LD + Math.PI + 0.6, wc(0.35), 1.2);
  P.circ(H, H, 15.0, bk(0.7), false, 0.6); P.circ(H, H, 14.55, wc(0.5), false, 0.35);
  P.circ(H, H, 14.35, bk(0.72), true);
  // anel de 60 marcas: acendem do começo do curso até o marcador
  const A0 = (-90 + 15) * RAD, f = n == null ? 0 : s && s.live ? 1 : 1 - Math.min(n, 30) / 30, a = A0 + f * 330 * RAD;
  for (let i = 0; i < 60; i++) {
    const t = -Math.PI / 2 + i / 60 * Math.PI * 2, M = i % 5 === 0; let d = t - A0; while (d < 0) d += Math.PI * 2;
    const on = f > 0 && d <= (a - A0) + 1e-6, r1 = M ? 11.6 : 12.2;
    P.line(H + Math.cos(t) * r1, H + Math.sin(t) * r1, H + Math.cos(t) * 13.1, H + Math.sin(t) * 13.1, wc(on ? 0.95 : 0.2), M ? 0.6 : 0.4);
  }
  // marca do CUE (a gig) em cima, fora do anel de marcas
  { const p = new Path(); [[H - 1.6, H - 14.2], [H + 1.6, H - 14.2], [H, H - 12.4]].forEach((v, i) => { const pt = new Point(P.X(v[0]), P.X(v[1])); if (i) p.addLine(pt); else p.move(pt); }); p.closeSubpath(); P.ctx.addPath(p); P.ctx.setFillColor(wc(1)); P.ctx.fillPath(); }
  // marcador de posição com brilho
  for (let k = 3; k >= 1; k--) P.line(H + Math.cos(a) * 9.6, H + Math.sin(a) * 9.6, H + Math.cos(a) * 13.6, H + Math.sin(a) * 13.6, wc(0.12), 1.4 + k * 0.9);
  P.line(H + Math.cos(a) * 9.6, H + Math.sin(a) * 9.6, H + Math.cos(a) * 13.6, H + Math.sin(a) * 13.6, wc(1), 1.3);
  // moldura da capa (artwork) atrás dos números
  P.circ(H, H, 8.9, wc(0.07), true); P.circ(H, H, 8.9, wc(0.2), false, 0.3);
  // leitura em dígitos de LCD, centralizada: dias, hora do set no dia, "On" durante o set
  const big = n == null ? "-" : s && s.live ? "On" : n === 0 ? (s ? pad(s.a.getHours()) + "h" : "0") : String(Math.min(n, 999));
  segText(P, big, H, H, big.length >= 3 ? 5.2 : 7.2, wc(1));
  // reflexo do vidro do display
  arc(13.75, LD - 0.55, LD + 0.25, wc(0.4), 0.5); arc(12.95 - 0.1, LD - 0.35, LD + 0.05, wc(0.18), 0.35);
  return P.img();
}
/* 8. WAVEFORM DA SEMANA: a semana como a visão geral da faixa na CDJ; gigs = hot cues, agulha = agora */
function rectWave(c, Wd, Hd, opt) {
  Wd = Wd || 160; Hd = Hd || 72; const P = pen(Wd, Hd), now = new Date(), d0 = new Date(now); d0.setHours(0, 0, 0, 0); d0.setDate(d0.getDate() - ((d0.getDay() + 6) % 7));
  const span = 7 * 864e5, X = t => 4 + (Wd - 8) * (t - d0) / span, mid = Hd * 0.47, R_ = rnd(Math.floor(d0 / 864e5));
  const cues = (c && c.gigs ? c.gigs : []).map(g => ({ g, t: pd(g.at) })).filter(q => q.t >= d0 && q.t < d0.getTime() + span).slice(0, 4);
  const xn = X(now);
  // waveform com definição de CDJ: barras finas, duas camadas (pico + corpo), batidas e seções que sobem e descem
  const big = !!(opt && opt.fill), sc = Hd * (big ? 0.4 : 0.36), step = Wd > 200 ? 0.62 : 0.55, bw = step * 0.62, ph = R_() * 6;
  for (let x = 4; x < Wd - 4; x += step) {
    // posição na semana (0..1): cada dia tem a sua "faixa" com subida, drop e quebra; batidas proporcionais ao tamanho
    const u = (x - 4) / (Wd - 8), dayU = (u * 7) % 1, day = Math.floor(u * 7), ph2 = ph + day * 1.7;
    const build = Math.pow(Math.sin(Math.PI * Math.min(1, dayU * 1.15)), 0.7), brk = dayU > 0.42 && dayU < 0.52 ? 0.35 : 1, wob = 0.78 + 0.22 * Math.sin(u * Math.PI * 7 * 5 + ph2);
    const sec = (0.28 + 0.72 * build) * brk * wob, beat = 0.58 + 0.42 * Math.pow(Math.abs(Math.sin(u * Math.PI * 7 * (Wd > 200 ? 12 : 8))), 3), hat = 0.92 + 0.08 * Math.sin(x * 3.1);
    let pk = sc * sec * beat * hat * (0.7 + 0.45 * R_());
    cues.forEach(q => { pk += Hd * 0.2 * Math.exp(-Math.pow((x - X(q.t)) / (9 * Math.max(1, Wd / 160)), 2)); });
    pk = Math.min(pk, Hd * (big ? 0.44 : 0.4)); const body = pk * (0.48 + 0.14 * R_()), past = x < xn;
    P.rrect(x, mid - pk, bw, pk * 2, 0, wc(past ? 0.18 : 0.42), true);
    P.rrect(x, mid - body, bw, body * 2, 0, wc(past ? 0.38 : 0.95), true);
  }
  P.line(4, mid, Wd - 4, mid, wc(0.25), 0.3);
  "STQQSSD".split("").forEach((l, k) => { const x = 4 + (Wd - 8) * (k + 0.5) / 7; P.text(l, x - 5, Hd - 9, 10, 5.6, Font.boldMonospacedSystemFont, wc(k === (now.getDay() + 6) % 7 ? 1 : 0.55), "c"); if (k) P.line(4 + (Wd - 8) * k / 7, Hd - 12, 4 + (Wd - 8) * k / 7, Hd - 9.5, wc(0.35), 0.6); });
  cues.forEach((q, i) => { const x = X(q.t), p = new Path(); [[x - 4, 1], [x + 4, 1], [x, 6]].forEach((v, k) => { const pt = new Point(P.X(v[0]), P.X(v[1])); if (k) p.addLine(pt); else p.move(pt); }); p.closeSubpath(); P.ctx.addPath(p); P.ctx.setFillColor(wc(1)); P.ctx.fillPath(); P.text("ABCD"[i], x + 4.5, 0, 10, 6.5, Font.boldMonospacedSystemFont, wc(1)); });
  P.rrect(xn - 0.6, 3, 1.2, Hd - 15, 0, wc(1), true);
  if (!cues.length && !(opt && opt.noNext)) { const g = c && c.next; P.text(g ? "PRÓXIMA: " + (g.ge ? iata(g.ge.n, g.ge) : g.t.slice(0, 10).toUpperCase()) + " " + dleft(g.at) + "D" : "SEMANA LIVRE", Wd - 84, 0, 80, 6.5, Font.boldMonospacedSystemFont, wc(0.9), "r"); }
  return P.img();
}
/* 10. CANHOTO DA PASSAGEM: a passagem em miniatura com picote e código */
function rectStub(c, z) {
  const Wd = 160, Hd = 72, P = pen(Wd, Hd, z), tr = c && c.trip, M = Font.boldMonospacedSystemFont, px_ = Wd - 44;
  const sh = passShape(Wd - 1, Hd - 1, 8, px_, 0, 5).map(q => [q[0] + 0.5, q[1] + 0.5]), p = new Path(); sh.forEach((q, i) => { const pt = new Point(P.X(q[0]), P.X(q[1])); if (i) p.addLine(pt); else p.move(pt); }); p.closeSubpath();
  P.ctx.addPath(p); P.ctx.setFillColor(wc(0.1)); P.ctx.fillPath(); P.ctx.addPath(p); P.ctx.setStrokeColor(wc(0.6)); P.ctx.setLineWidth(P.X(0.8)); P.ctx.strokePath();
  for (let y = 9; y < Hd - 8; y += 3.5) P.circ(px_ + 0.5, y, 0.6, wc(0.6), true);
  if (!tr) { P.text("SEM VIAGEM", 8, 16, px_ - 14, 11, M, wc(1)); P.text("Gigs › Logística", 8, 34, px_ - 14, 7.5, Font.mediumSystemFont, wc(0.7)); return P.img(); }
  const A = iata(tr.from, tr.a), B = iata(tr.to, tr.b), bd = tripBoard(tr), nd = dleft(tr.at);
  P.text(A, 8, 9, 40, 15, M, wc(1)); P.text(B, px_ - 48, 9, 40, 15, M, wc(1), "r"); P.ctx.drawImageInRect(planeIc(9, 0.9), new Rect(P.X((8 + px_) / 2 - 4.5), P.X(14), P.X(9), P.X(9)));
  [["PORTÃO", tr.gate], ["ASSENTO", tr.seat], ["EMB.", hm(bd)]].forEach((f, i) => { const x = 8 + i * 37; P.text(f[0], x, 34, 36, 5.3, M, wc(0.6)); P.text(f[1] || "—", x, 41, 36, 9.5, M, wc(1)); });
  P.text([tr.flight, dia(tr.at).toUpperCase()].filter(Boolean).join(" · "), 8, 57, px_ - 14, 5.8, M, wc(0.6));
  P.ctx.drawImageInRect(aztec(28, hashS((tr.code || "") + A + B)), new Rect(P.X(px_ + 8), P.X(8), P.X(28), P.X(28)));
  P.text(nd === 0 ? "HOJE" : nd + "d", px_ + 2, 44, 40, 10, M, wc(1), "c");
  return P.img();
}
/* o que acontece ao tocar no widget (vale pra todos os tamanhos e pra Tela Bloqueada) */
function tapUrl(c, prm) {
  prm = String(prm || "").toLowerCase().trim(); const g = c ? setGig(c) : null, place = g ? (g.addr || g.loc || (g.ge ? g.ge.n : "")) : "";
  if (/cidade|noite/.test(prm)) return place ? mapsLink(place) : APP + "#gigs";        // cidade: abre o Mapas no local da gig
  if (/voo|viagem|canhoto|passagem/.test(prm)) return "shoebox://";                     // voo/passagem: abre a Carteira (Wallet) com as passagens
  if (/^\s*(set|hora)/.test(prm)) return place ? mapsLink(place) : APP + "#gigs";      // hora do set: como chegar na casa
  if (/semana|wave/.test(prm)) return APP + "#semana";
  if (/tarefa|task/.test(prm)) return APP + "#tarefas";
  if (/cobrar/.test(prm)) return null;                                                    // cobrar já abre o WhatsApp certo
  if (/contin|noturn|constela|jog|poster|pais|país|regiao|região/.test(prm)) return APP + "#gigs";
  return null;
}
/* ===== ZOOM CONTÍNUO: mundo · continente · país · região · cidade (arte do app + texto nativo por cima) ===== */
function zoomBig(c, lv, ap) {
  const nx = c && c.next, n = nx ? dleft(nx.at) : null;
  if (lv === "mundo") return { big: n == null ? "—" : n === 0 ? "HOJE" : String(n), cap: n === 0 ? (nx.at.length >= 16 ? hora(nx.at) : "") : "DIAS" };
  if (lv === "cid") return { big: nx && nx.at.length >= 16 ? hora(nx.at).toUpperCase() : "—", cap: ap.t2 || "SET" };
  if (lv === "reg" && !ap.t1) return { big: n == null ? "—" : String(n), cap: "DIAS" };
  return { big: ap.t1 || "—", cap: ap.t2 || "" };
}
function zoomCirc(c, lv, z) {
  const ap = z.ap, nx = c && c.next; let t = "", ic = "";
  if (lv === "voo") { t = ap.t1 || "—"; ic = "plane"; }
  else if (lv === "mundo") t = nx ? (dleft(nx.at) === 0 ? "HOJE" : String(dleft(nx.at))) : "—"; else if (lv === "cont") { t = ap.t1 || "1"; ic = "pin"; } else if (lv === "pais") t = ap.t1 || "—";
  else if (lv === "reg") { const k_ = parseInt(String(ap.t1 || "").replace(/\D/g, "")); if (k_) { t = flyTime(k_); ic = "plane"; } else t = nx ? dleft(nx.at) + "d" : "—"; } else { t = nx && nx.at.length >= 16 ? hora(nx.at) : "—"; ic = nx && nx.at.length >= 16 ? (pd(nx.at).getHours() >= 18 || pd(nx.at).getHours() < 6 ? "moon" : "sun") : ""; }
  return dialFx(z.img, { pt: 70, big: String(t).toUpperCase(), icon: ic || undefined });
}

/* ===== JOG DA CDJ-3000 (Tela de Início, médio e pequeno): arte pronta do app + texto escrito na resolução da tela ===== */
const JG = { medium: { cx: 261 / 338, cy: 79.6 / 158, r: 69 / 158 }, small: { cx: .5, cy: 75 / 158, r: 58 / 158 } };
/* pontilhado leve atrás das colunas (some pra direita) */
function dotsImg(w, h, flat) { const P = pen(w, h); for (let y = 2.5; y < h; y += 5.3) for (let x = 2.5; x < w; x += 5.3) { const f = flat ? 1 : Math.max(0.15, 1 - x / w); P.circ(x, y, 0.6, new Color("#ffffff", 0.34 * f), true); } return P.img(); } /* no Transparente o iOS apaga imagem de fundo: o pontilhado vai em volta das colunas */
function dms(v, pos, neg) { const a = Math.abs(+v || 0), d = Math.floor(a), m = Math.round((a - d) * 60); return d + "°" + pad(m) + "′" + (v < 0 ? neg : pos); }
function popFmt(n) { n = +n || 0; return n >= 1e6 ? (Math.round(n / 1e5) / 10).toString().replace(".", ",") + " MI" : n >= 1e3 ? Math.round(n / 1e3) + " MIL" : n ? String(n) : "—"; }
/* fundo escuro do card no modo Escuro do iPhone (no Transparente o iOS ignora e põe o vidro) */
function bgJog(w) { w.backgroundColor = new Color("#000000", 0); } /* sem fundo próprio: no Transparente fica o vidro do iPhone (um fundo escuro aparecia como bloco atrás do texto) */
function jogWidget(c, fam, art, o) {
  const wh = famWH(fam), OV = 6, W = wh[0] + OV * 2, H = wh[1] + OV * 2, P = pen(W, H, 1.6), M = Font.boldMonospacedSystemFont /* 1.6× a tela (~4,8x): o iPhone reduz a imagem pra caber e assim não amolece o texto */, HV = Font.heavySystemFont, B = Font.boldSystemFont, R = Font.systemFont;
  P.ctx.drawImageInRect(art, new Rect(0, 0, P.X(W), P.X(H)));
  const g = o.flip ? Object.assign({}, JG[fam], { cx: 1 - JG[fam].cx }) : JG[fam]; if (o.lens) { const rr = g.r * H; P.circ(g.cx * W, g.cy * H, rr + 1, new Color("#05070c", 1), true); P.ctx.drawImageInRect(o.lens, new Rect(P.X(g.cx * W - rr), P.X(g.cy * H - rr), P.X(rr * 2), P.X(rr * 2))); }
  const ac = c.ac || "#3dff8f", ix = o.flip && fam === "medium" ? W - OV - 160 : (fam === "medium" ? 13 : 10) + OV, iy = (fam === "medium" ? 12 : 10) + OV; /* flip: globo à esquerda, textos à direita */
  try { P.ctx.drawImageInRect(icon(o.icon || "radar", 8, 0.95, ac), new Rect(P.X(ix), P.X(iy + 1), P.X(8), P.X(8))); } catch (e) { }
  const hf = fam === "medium" ? 8 : 7, hx = ix + 12; P.text(o.head || "", hx, iy, 140, hf, M, wc(0.62));
  if (o.alt) P.text(o.alt, hx + String(o.head || "").length * hf * 0.62 + 8, iy + 0.6, 90, hf * 0.85, M, wc(0.4));
  if (o.badge) { const bw = String(o.badge).length * 6.4 + 10, bx = W - OV - bw - 9; P.rrect(bx, iy - 1, bw, 12, 5, wc(0.9), false, 0.9); P.text(o.badge, bx, iy + 0.6, bw, 7, M, wc(0.95), "c"); }
  if (fam === "medium") {
    const bf = 34, y0 = 74 + OV; P.text(o.big, ix + 1, y0, 160, bf, HV, wc(1)); if (o.cap) P.text(o.cap, ix + 7 + String(o.big).length * bf * 0.7, y0 + bf * 0.58, 120, 9, M, wc(0.6));
    if (o.t) P.text(o.t, ix + 1, y0 + bf + 6, 205, 12.5, B, wc(1)); if (o.s) P.text(o.s, ix + 1, y0 + bf + 22, 205, 9, R, wc(0.62));
  } else {
    const y0 = H - OV - 25; if (o.row) { P.text(o.row, ix, y0 + 1, W - 20, 10.5, M, wc(1)); if (o.s) P.text(o.s, ix, y0 + 13, W - 20, 7, M, wc(0.6)); }
    else { P.text(o.big, ix, y0 - 4, 60, 18, HV, wc(1)); if (o.cap) P.text(o.cap, ix + 7 + String(o.big).length * 18 * 0.74, y0 + 3, 110, 7.5, M, wc(0.7)); }
  }
  const w = new ListWidget(); w.setPadding(0, 0, 0, 0); bgJog(w); const im = w.addImage(P.img()); im.imageSize = new Size(W, H);
  w.refreshAfterDate = new Date(Date.now() + 10 * 60e3); return w;
}

/* ===== versão NÍTIDA (teste): o iPhone escreve os textos (como o relógio) e a imagem fica só com o jog/globo ===== */
function jogNative(c, fam, art, o) {
  const wh = famWH(fam), W = wh[0], H = wh[1], P = pen(W, H), g = JG[fam];
  P.ctx.drawImageInRect(art, new Rect(0, 0, P.X(W), P.X(H)));
  if (o.lens) { const rr = g.r * H; P.circ(g.cx * W, g.cy * H, rr + 1, new Color("#05070c", 1), true); P.ctx.drawImageInRect(o.lens, new Rect(P.X(g.cx * W - rr), P.X(g.cy * H - rr), P.X(rr * 2), P.X(rr * 2))); }
  const full = P.img(), crop = (x0, y0, w0, h0) => { const Q = pen(w0, h0); Q.ctx.drawImageInRect(full, new Rect(Q.X(-x0), Q.X(-y0), Q.X(W), Q.X(H))); return Q.img(); };
  const w = new ListWidget(); w.setPadding(0, 0, 0, 0); bgJog(w); w.refreshAfterDate = new Date(Date.now() + 10 * 60e3); const ac = c.ac || "#3dff8f";
  const head = (st, fs) => { const h = st.addStack(); h.centerAlignContent(); h.spacing = 4; const i = h.addImage(icon(o.icon || "radar", 8, 0.95, ac)); i.imageSize = new Size(8, 8); const t = T(h, o.head || "", fs, MU, "mono"); t.lineLimit = 1; t.minimumScaleFactor = 0.6; if (o.alt) { const a = T(h, o.alt, fs * 0.85, MU2, "mono"); a.lineLimit = 1; } if (o.badge) { h.addSpacer(); const b = h.addStack(); b.setPadding(1, 5, 1, 5); b.cornerRadius = 5; b.borderWidth = 1; b.borderColor = new Color("#ffffff", 0.9); T(b, o.badge, 7, WH, "mono"); } };
  if (fam === "medium") {
    const row = w.addStack(); row.size = new Size(W, H); const wl = Math.round(W * 0.54), L = row.addStack(); L.layoutVertically(); L.size = new Size(wl, H); L.setPadding(12, 13, 12, 4);
    head(L, 8); if (o.cols && o.cols.length) { const dw = wl - 17; L.addSpacer(5); { const i = L.addImage(dotsImg(dw, 6)); i.imageSize = new Size(dw, 6); } L.addSpacer(2); const cs = L.addStack(); cs.centerAlignContent(); o.cols.forEach((q, k) => { if (k) { const g = cs.addImage(dotsImg(18, 22, true)); g.imageSize = new Size(18, 22); } const v = cs.addStack(); v.layoutVertically(); const a = T(v, q[0], 6, MU2, "mono"); a.lineLimit = 1; a.minimumScaleFactor = 0.6; const b = T(v, q[1], 12, WH, "mono"); b.lineLimit = 1; b.minimumScaleFactor = 0.7; }); cs.addSpacer(); L.addSpacer(2); { const i = L.addImage(dotsImg(dw, 6)); i.imageSize = new Size(dw, 6); } }
    L.addSpacer(); const br = L.addStack(); br.bottomAlignContent(); br.spacing = 8; const big = T(br, o.big, 34, WH, "h"); big.lineLimit = 1; big.minimumScaleFactor = 0.5; if (o.cap) { const v = br.addStack(); v.layoutVertically(); const cp = T(v, o.cap, 9, MU, "mono"); cp.lineLimit = 1; cp.minimumScaleFactor = 0.6; v.addSpacer(5); }
    if (o.t) { L.addSpacer(2); const a = T(L, o.t, 12.5, WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.7; } if (o.s) { const b = T(L, o.s, 9, MU); b.lineLimit = 1; b.minimumScaleFactor = 0.7; }
    const im = row.addImage(crop(wl, 0, W - wl, H)); im.imageSize = new Size(W - wl, H);
  } else {
    const top = w.addStack(); top.size = new Size(W, Math.round(H * .13)); top.setPadding(8, 10, 0, 9); head(top, 7); const y1 = Math.round(H * .13), y2 = Math.round(H * .82), im = w.addImage(crop(0, y1, W, y2 - y1)); im.imageSize = new Size(W, y2 - y1);
    const bot = w.addStack(); bot.layoutVertically(); bot.size = new Size(W, H - Math.round(H * .82)); bot.setPadding(0, 10, 6, 9);
    if (o.row) { const a = T(bot, o.row, 10.5, WH, "mono"); a.lineLimit = 1; if (o.s) { const b = T(bot, o.s, 7, MU, "mono"); b.lineLimit = 1; } }
    else { const br = bot.addStack(); br.bottomAlignContent(); br.spacing = 6; T(br, o.big, 18, WH, "h"); if (o.cap) { const v = br.addStack(); v.layoutVertically(); T(v, o.cap, 7.5, MU, "mono"); v.addSpacer(2); } }
  }
  return w;
}
function zoomWidget(c, fam, prm, stale) {
  const lv = zLv(prm) || (fam === "accessoryCircular" && /voo/.test(nz(prm)) ? "voo" : null), k = zKind(fam); if (!lv || !k || !c) return null; const z = ZA[lv + k]; if (!z) return null;
  if (lv === "mundo" && c.gday && fam !== "accessoryCircular") return null;
  const w = new ListWidget(), ap = z.ap, b = zoomBig(c, lv, ap), nx = c.next, AC_ = new Color(c.ac || "#3dff8f");
  w.refreshAfterDate = new Date(Date.now() + (String(fam).indexOf("accessory") === 0 ? 5 : 10) * 60e3); /* pede pro iPhone atualizar sozinho (sem precisar tirar e pôr o widget) */
  if (k === "C") { w.addAccessoryWidgetBackground = false; const s = w.addStack(); s.addSpacer(); const v = s.addStack(); v.layoutVertically(); v.addSpacer(); v.addImage(zoomCirc(c, lv, z)).imageSize = new Size(70, 70); v.addSpacer(); s.addSpacer(); return w; }
  { const J = ZA[lv + (fam === "medium" ? "JM" : fam === "small" ? "JS" : "-")]; if (J && J.img) { const JC = ZA[lv + (fam === "medium" ? "JMC" : "JSC")], nat = !/imagem/i.test(prm) && JC && JC.img; const cols = fam !== "medium" ? null : lv === "mundo" ? [["LAT", dms(ap.la, "N", "S")], ["LONG", dms(ap.lo, "E", "W")], ["GMT", ap.gmt || "-3"]] : lv === "cid" ? [["POPULAÇÃO", popFmt(ap.pop)], ["AERO → GIG", ap.ag ? ap.ag + " KM" : "—"], ap.ah ? ["AERO → HOTEL", ap.ah + " KM"] : ["VOO", (ap.vd || "—")]] : null;
    const jw = (nat ? jogNative : jogWidget)(c, fam, nat ? JC.img : J.img, { cols, flip: false, head: ap.n || "", alt: ap.alt || "", icon: lv === "cid" ? "pin" : "radar", big: b.big, cap: b.cap, t: nx ? nx.t : "", s: nx ? dia(nx.at) + (nx.at.length >= 16 ? " · " + hora(nx.at) : "") + (nx.ge ? " · " + nx.ge.n : "") : "" }); jw.url = w.url; return jw; } }
  bgCard(w); const wh = famWH(fam), W = wh[0], H = wh[1];
  const head = (st, fsT) => { const h_ = st.addStack(); h_.centerAlignContent(); h_.spacing = 4; const i_ = h_.addImage(icon(lv === "cid" ? "pin" : "radar", 8, 0.95, c.ac)); i_.imageSize = new Size(8, 8); const t = T(h_, ap.n || "", fsT, MU, "mono"); t.lineLimit = 1; t.minimumScaleFactor = 0.6; h_.addSpacer(4); const al = T(h_, ap.alt || "", fsT * 0.82, MU2, "mono"); al.lineLimit = 1; al.minimumScaleFactor = 0.7; return h_; };
  const bigRow = (st, fs, capFs) => { const r = st.addStack(); r.bottomAlignContent(); r.spacing = 4; const a = T(r, b.big, fs, WH, "h"); a.lineLimit = 1; a.minimumScaleFactor = 0.5; if (b.cap) { const v = r.addStack(); v.layoutVertically(); const x = T(v, b.cap, capFs, MU, "mono"); x.lineLimit = 1; x.minimumScaleFactor = 0.6; v.addSpacer(fs * 0.12); } return r; };
  const lens = (st, sz) => { const s_ = st.addStack(); s_.addSpacer(); const im = s_.addImage(z.img); im.imageSize = new Size(sz, sz); s_.addSpacer(); };
  if (fam === "small") { w.setPadding(9, 10, 8, 10); head(w, 7.5); w.addSpacer(1); lens(w, H - 48); w.addSpacer(1); bigRow(w, 15, 7); }
  else if (fam === "medium") { const G = H - 12; w.setPadding(6, 14, 6, 8); const row = w.addStack(); row.centerAlignContent(); const L = row.addStack(); L.layoutVertically(); L.size = new Size(W - 22 - G - 6, G - 10); L.addSpacer(4); head(L, 8); L.addSpacer();
    bigRow(L, 34, 9); if (nx) { L.addSpacer(2); const a = T(L, nx.t, 12.5, WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.7; const s2 = T(L, dia(nx.at) + (nx.at.length >= 16 ? " · " + hora(nx.at) : "") + (nx.ge ? " · " + nx.ge.n : ""), 9, MU); s2.lineLimit = 1; s2.minimumScaleFactor = 0.7; } L.addSpacer(4);
    row.addSpacer(); const im = row.addImage(z.img); im.imageSize = new Size(G, G); }
  else { w.setPadding(12, 14, 12, 14); head(w, 9); w.addSpacer(4); lens(w, Math.min(W - 40, H - 118)); w.addSpacer(); bigRow(w, 36, 10); if (nx) { w.addSpacer(2); const a = T(w, nx.t, 14, WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.7; const s2 = T(w, semana(nx.at) + ", " + dia(nx.at) + (nx.at.length >= 16 ? " · " + hora(nx.at) : "") + (nx.ge ? " · " + nx.ge.n : ""), 9.5, MU); s2.lineLimit = 1; s2.minimumScaleFactor = 0.7; } }
  if (false) { const s3 = T(w, "sem internet · dados de " + dia(loc(new Date(stale))), 7, MU2); s3.lineLimit = 1; }
  return w;
}
/* ===================== V11 (04/12/2026): Hora de sair · Minha estrada · Line-up da noite · Ouvido de BPM =====================
   Tudo em traço branco e texto do próprio iPhone (nítido no modo Transparente). Parameter: sair · estrada · lineup · bpm */
const isV11 = p => /^\s*(sair|hora de sair|estrada|line|bpm|ouvido)/.test(p);
function v11W0() { const w = new ListWidget(); w.setPadding(0, 0, 0, 0); bgJog(w); w.refreshAfterDate = new Date(Date.now() + 10 * 60e3); return w; }
function v11Head(st, txt, fs, alt, ic, ac) { const h = st.addStack(); h.centerAlignContent(); h.spacing = 4; const i = h.addImage(icon(ic || "radar", 8, 0.95, ac || "#3dff8f")); i.imageSize = new Size(8, 8); const t = T(h, txt, fs, MU, "mono"); t.lineLimit = 1; t.minimumScaleFactor = 0.6; if (alt) { const a = T(h, alt, fs * 0.85, MU2, "mono"); a.lineLimit = 1; a.minimumScaleFactor = 0.7; } return h; }
function v11Lbl(st, s, fs, col) { const t = T(st, s, fs || 7.5, col || MU, "mono"); t.lineLimit = 1; t.minimumScaleFactor = 0.6; return t; }
function v11Big(st, s, fs, col) { const t = T(st, s, fs, col || WH, "h"); t.lineLimit = 1; t.minimumScaleFactor = 0.45; return t; }
function v11Img(st, im, w, h) { const i = st.addImage(im); i.imageSize = new Size(w, h); return i; }
function v11Ago(ts) { const m = Math.max(0, Math.round((Date.now() - (+ts || 0)) / 6e4)); return m < 1 ? "AGORA" : m < 60 ? "HÁ " + m + " MIN" : "HÁ " + Math.round(m / 60) + " H"; }
function v11Dur(m) { m = Math.max(0, Math.round(m)); const h = Math.floor(m / 60), r = m % 60; return h ? h + "h" + (r ? pad(r) : "") : r + " min"; }
function v11HM(d) { return pad(d.getHours()) + ":" + pad(d.getMinutes()); }

/* ---------- HORA DE SAIR ---------- */
function sairPick(c) {
  const now = Date.now(), P = (c.sair || []).filter(p => p && p.sair && new Date(p.ev).getTime() > now - 10 * 60e3).sort((a, b) => a.sair < b.sair ? -1 : 1), p = P[0];
  if (!p) return null; const ms = new Date(p.sair).getTime() - now, st = ms > 20 * 36e5 ? "longe" : ms > 60 * 60e3 ? "calmo" : ms > 5 * 60e3 ? "conta" : ms > -5 * 60e3 ? "agora" : "passou";
  const chegaJa = new Date(now + (+p.tr || 20) * 60e3), folgaEv = Math.round((new Date(p.ev).getTime() - chegaJa.getTime()) / 6e4);
  return { p, P, ms, st, f: Math.max(0, Math.min(1, 1 - ms / (3 * 36e5))), chegaJa, folgaEv, de: p.from === "HOTEL" ? "DO HOTEL" : "DE CASA", ev: p.ev.slice(11, 16), evN: p.k === "voo" ? (p.evN || "voo") : "set" };
}
function sairTxt(s) {
  const p = s.p, d = new Date(p.sair), ev = s.evN + " " + s.ev;
  if (s.st === "longe") return { lb: "PRÓXIMA SAÍDA", big: d.getDate() + " " + MES[d.getMonth()].toUpperCase(), sub: v11HM(d) + " · " + (p.from === "HOTEL" ? "hotel" : "casa") + " → " + p.to.toLowerCase(), sub2: ev };
  if (s.st === "calmo") return { lb: "SAIR " + s.de + " ÀS", big: v11HM(d), sub: "em " + dhm(s.ms) + " · " + ev, sub2: p.tr + " min de trânsito · chega " + p.chega };
  if (s.st === "conta") return { lb: "SAIR EM", big: Math.ceil(s.ms / 6e4) + " MIN", sub: "às " + v11HM(d) + " · chega " + p.chega, sub2: p.tr + " min de trânsito · " + ev };
  if (s.st === "agora") return { lb: "HORA DE SAIR", big: "SAI AGORA", sub: "chega " + p.chega + " · " + p.tr + " min", sub2: ev, col: new Color("#3dff8f") };
  return { lb: "SAINDO AGORA, CHEGA", big: v11HM(s.chegaJa), sub: "+" + Math.round(-s.ms / 6e4) + " min do plano", sub2: s.folgaEv >= 0 ? s.folgaEv + " min antes do " + (p.k === "voo" ? "voo" : "set") : "depois do " + (p.k === "voo" ? "voo" : "set"), col: RED, lbc: RED };
}
/* mostrador: aro de jog com a rota (de onde sai → destino) e o anel enchendo até a hora de sair */
function sairDial(s, sz) {
  const P = pen(sz, sz), H = sz / 2, R = H - 2, p = s ? s.p : null;
  for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, big = i % 6 === 0, r1 = R - (big ? 9 : 6), r2 = R - 2; P.line(H + Math.cos(a) * r1, H + Math.sin(a) * r1, H + Math.cos(a) * r2, H + Math.sin(a) * r2, wc(big ? 0.9 : 0.4), big ? 1.2 : 0.7); }
  P.circ(H, H, R - 12, wc(0.9), false, 1.3);
  if (s) { const f = s.st === "agora" || s.st === "passou" ? 1 : s.f, n = Math.max(1, Math.round(80 * f)), pth = new Path(); for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * 2 * f * i / n, pt = new Point(P.X(H + Math.cos(a) * (R + 0.2)), P.X(H + Math.sin(a) * (R + 0.2))); if (i) pth.addLine(pt); else pth.move(pt); } P.ctx.addPath(pth); P.ctx.setStrokeColor(wc(1)); P.ctx.setLineWidth(P.X(2.2)); P.ctx.strokePath(); }
  if (p) { const b = (+p.br || 45) * Math.PI / 180, dx = Math.sin(b), dy = -Math.cos(b), rr = (R - 12) * 0.52, a = { x: H - dx * rr, y: H - dy * rr }, e = { x: H + dx * rr, y: H + dy * rr }, nx = -dy, ny = dx, bend = rr * 0.35;
    let prv = null; for (let i = 0; i <= 24; i++) { const t = i / 24, k = Math.sin(Math.PI * t) * bend, q = { x: a.x + (e.x - a.x) * t + nx * k, y: a.y + (e.y - a.y) * t + ny * k }; if (prv && i % 2) P.line(prv.x, prv.y, q.x, q.y, wc(1), 1.6); prv = q; }
    P.circ(a.x, a.y, 3, wc(1), true); P.circ(e.x, e.y, 3.6, wc(1), false, 1.6); P.circ(e.x, e.y, 1.3, wc(1), true);
    const M = Font.boldMonospacedSystemFont, lab = (t, q, up) => { const tw = t.length * 4.4 + 4, x = Math.max(H - R + 12, Math.min(H + R - 12 - tw, q.x - tw / 2)), y = q.y + (up ? -13 : 6); P.text(t, x, y, tw, 6.2, M, wc(0.95), "c"); };
    lab(p.from === "HOTEL" ? "HOTEL" : "CASA", a, a.y < e.y); lab(p.k === "voo" ? String(p.to).replace(/^AERO\s*/, "") : "GIG", e, e.y <= a.y); }
  return P.img();
}
function sairBar(f, w) { const P = pen(w, 5); P.rrect(0, 1, w, 3, 1.5, wc(0.18), true); P.rrect(0, 1, Math.max(3, w * f), 3, 1.5, wc(1), true); return P.img(); }
function sairWidget(c, fam) {
  const s = sairPick(c), w = v11W0(), wh = famWH(fam), W = wh[0], H = wh[1], ac = c.ac || "#3dff8f";
  if (s) w.url = "http://maps.apple.com/?" + (s.p.oq ? "saddr=" + encodeURIComponent(s.p.oq) + "&" : "") + "daddr=" + encodeURIComponent(s.p.q || s.p.toL || "") + "&dirflg=d";
  if (s && s.st !== "longe") w.refreshAfterDate = new Date(Date.now() + (s.ms < 75 * 60e3 ? 2 : 8) * 60e3);
  const tx = s ? sairTxt(s) : null, head = s ? (s.p.from === "HOTEL" ? "HOTEL" : "CASA") + " → " + s.p.to : "HORA DE SAIR", nx = c.next;
  const none = { lb: "SEM SAÍDA MARCADA", big: nx ? (dleft(nx.at) === 0 ? "HOJE" : dleft(nx.at) + " DIAS") : "—", sub: nx ? "até " + nx.t : "nenhuma gig marcada", sub2: "salve a casa em Ajustes › Hora de sair" }, t = tx || none;
  if (fam === "accessoryCircular") { w.addAccessoryWidgetBackground = false; const P = pen(70, 70), H2 = 35, f = s ? (s.st === "agora" || s.st === "passou" ? 1 : s.f) : 0; P.circ(H2, H2, 32, wc(0.25), false, 3); if (f > 0) { const n = Math.max(1, Math.round(60 * f)), pth = new Path(); for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * 2 * f * i / n, pt = new Point(P.X(H2 + Math.cos(a) * 32), P.X(H2 + Math.sin(a) * 32)); if (i) pth.addLine(pt); else pth.move(pt); } P.ctx.addPath(pth); P.ctx.setStrokeColor(wc(1)); P.ctx.setLineWidth(P.X(3.4)); P.ctx.strokePath(); }
    const big = !s ? "—" : s.st === "agora" ? "SAI" : s.st === "passou" ? "JÁ" : s.st === "longe" ? String(new Date(s.p.sair).getDate()) : s.ms < 60 * 60e3 ? Math.ceil(s.ms / 6e4) + "m" : dhm(s.ms).replace(/h00$/, "h"), sm = !s ? "SAIR" : s.st === "agora" ? "AGORA" : s.st === "passou" ? "SAIA" : s.st === "longe" ? MES[new Date(s.p.sair).getMonth()].toUpperCase() : "P/ SAIR";
    P.text(big, 4, 21, 62, big.length > 4 ? 14 : 17, Font.heavySystemFont, wc(1), "c"); P.text(sm, 4, 44, 62, 7, Font.boldMonospacedSystemFont, wc(0.8), "c");
    const st = w.addStack(); st.addSpacer(); v11Img(st, P.img(), 70, 70); st.addSpacer(); return w; }
  if (fam === "accessoryRectangular") { w.setPadding(2, 4, 2, 4); v11Lbl(w, (s ? "↗ " + head : "◉ HORA DE SAIR"), 9, WH); const b = T(w, s && s.st === "agora" ? "Sai agora" : t.big, 22, WH, "h"); b.lineLimit = 1; b.minimumScaleFactor = 0.5; const x = T(w, s ? (s.st === "calmo" || s.st === "longe" ? s.evN + " " + s.ev + " · " + s.p.tr + " min" : t.sub) : t.sub, 10, WH, "b"); x.lineLimit = 1; x.minimumScaleFactor = 0.7; return w; }
  if (fam === "accessoryInline") { w.addText(s ? "◉ sair " + (s.st === "longe" ? dia(s.p.sair) + " " : "") + v11HM(new Date(s.p.sair)) + " · " + head.toLowerCase() : "◉ sem saída marcada"); return w; }
  if (fam === "small") { w.setPadding(10, 11, 10, 11); v11Head(w, head, 7, null, "pin", ac); w.addSpacer(); v11Lbl(w, t.lb, 7, t.lbc); w.addSpacer(1); v11Big(w, t.big, t.big.length > 6 ? 26 : 34, t.col); w.addSpacer(2); v11Lbl(w, t.sub, 7.5, MU); w.addSpacer(6); v11Img(w, sairBar(s ? (s.st === "agora" || s.st === "passou" ? 1 : s.f) : 0, W - 22), W - 22, 5); return w; }
  const row = w.addStack(), topH = fam === "large" ? 158 : H; row.size = new Size(W, topH); const wl = Math.round(W * 0.56), L = row.addStack(); L.layoutVertically(); L.size = new Size(wl, topH); L.setPadding(12, 13, 12, 4);
  v11Head(L, head, 8, s && s.p.cy ? "· " + s.p.cy : null, "pin", ac); L.addSpacer(); v11Lbl(L, t.lb, 8, t.lbc); L.addSpacer(1); v11Big(L, t.big, t.big.length > 6 ? 30 : 36, t.col); L.addSpacer(3); v11Lbl(L, t.sub, 9, WH); v11Lbl(L, t.sub2 || "", 8.5, MU);
  const R_ = row.addStack(); R_.size = new Size(W - wl, topH); R_.centerAlignContent(); R_.addSpacer(); v11Img(R_, sairDial(s, Math.min(topH - 14, W - wl - 14)), Math.min(topH - 14, W - wl - 14), Math.min(topH - 14, W - wl - 14)); R_.addSpacer(10);
  if (fam === "large") { const B = w.addStack(); B.layoutVertically(); B.setPadding(4, 14, 12, 14); B.size = new Size(W, H - 158);
    if (s) { v11Lbl(B, "A CONTA", 7.5, MU2); B.addSpacer(3); const k = B.addStack(); k.spacing = 4; k.centerAlignContent(); [[s.evN.toUpperCase(), s.ev], ["ANTES", v11Dur(s.p.ant)], ["TRÂNSITO", s.p.tr + " min"], ["FOLGA", s.p.fol + " min"], ["SAIR", v11HM(new Date(s.p.sair))]].forEach((q, i) => { if (i) T(k, i === 4 ? "=" : "−", 10, MU, "mono"); const v = k.addStack(); v.layoutVertically(); v.setPadding(4, 6, 4, 6); v.cornerRadius = 6; v.borderWidth = i === 4 ? 1.2 : 0.6; v.borderColor = new Color("#ffffff", i === 4 ? 0.9 : 0.3); v11Lbl(v, q[0], 5.5, MU2); const b = T(v, q[1], 10.5, WH, "mono"); b.lineLimit = 1; b.minimumScaleFactor = 0.6; }); }
    B.addSpacer(10); v11Lbl(B, "PRÓXIMAS SAÍDAS", 7.5, MU2); B.addSpacer(2);
    const L2 = (s ? s.P : []).slice(0, 4); if (!L2.length) { const x = T(B, "Nenhuma saída nos próximos dias. O app calcula sozinho a partir das viagens e das gigs.", 10, MU); x.lineLimit = 2; }
    L2.forEach(p => { const r = B.addStack(); r.centerAlignContent(); r.setPadding(4, 0, 4, 0); const d = new Date(p.sair); const a = T(r, dia(p.sair).toUpperCase(), 8, MU, "mono"); a.lineLimit = 1; r.addSpacer(8); const b = T(r, (p.from === "HOTEL" ? "Hotel" : "Casa") + " → " + (p.k === "voo" ? "aeroporto" : p.toL), 11, WH, "b"); b.lineLimit = 1; b.minimumScaleFactor = 0.7; r.addSpacer(); T(r, "sai " + v11HM(d), 10, WH, "mono"); });
    B.addSpacer(); v11Lbl(B, "Trânsito estimado pela distância e pelo horário. Toque pra abrir a rota no Mapas.", 7, MU2); }
  return w;
}

/* ---------- LINE-UP DA NOITE (mesma leitura do app) ---------- */
function luParse(txt, g, me) {
  const segs = [], out = []; String(txt || "").replace(/\r/g, "").split(/\n|;|•/).forEach(l => l.split(/\s*[·|]\s*(?=\d{1,2}\s*(?:[:hH.]|\s|$))/).forEach(s => { s = s.trim(); if (s) segs.push(s); }));
  const T_ = "(\\d{1,2})\\s*(?:[:hH.]\\s*(\\d{2}))?\\s*(?:hs|hrs|h)?", SEP = "\\s*(?:-|–|—|às|as|a|até|ate|to)\\s*";
  const A = new RegExp("^" + T_ + "(?:" + SEP + T_ + ")?\\s*[-–—:|·>]*\\s*(.+)$", "i"), B = new RegExp("^(.+?)\\s*[-–—:|·]*\\s*" + T_ + "(?:" + SEP + T_ + ")?\\s*$", "i");
  segs.forEach(s => { let m = s.match(A), r = null; if (m && +m[1] < 24 && !/^\d+$/.test(m[5].trim())) r = { h: +m[1], m: +(m[2] || 0), h2: m[3] != null ? +m[3] : null, m2: +(m[4] || 0), n: m[5] }; else if ((m = s.match(B)) && +m[2] < 24) r = { h: +m[2], m: +(m[3] || 0), h2: m[4] != null ? +m[4] : null, m2: +(m[5] || 0), n: m[1] };
    if (!r || r.m > 59) return; const n = r.n.replace(/^[\s\-–—:]+|[\s\-–—:]+$/g, "").trim(); if (!n) return; out.push({ n, a: pad(r.h) + ":" + pad(r.m), b: r.h2 != null && r.h2 < 24 ? pad(r.h2) + ":" + pad(r.m2) : "" }); });
  const night = hm => { const p = hm.split(":"), h = +p[0]; return (h < 12 ? h + 24 : h) * 60 + +p[1]; }, mz = nz(me || "").trim();
  out.forEach(q => { const z = nz(q.n).trim(); q.me = /^(eu|voce|vc|mim|me|euzinho|meu set|voce \(eu\))$/.test(z) || (mz.length >= 3 && (z === mz || z.indexOf(mz) >= 0)); if (q.me) q.n = "VOCÊ"; });
  out.sort((a, b) => night(a.a) - night(b.a));
  const gat = g && g.at && g.at.length >= 16 ? g.at.slice(11, 16) : "";
  if (out.length && gat && !out.some(q => q.me)) { out.push({ n: "VOCÊ", a: gat, b: g.end || "", me: true }); out.sort((a, b) => night(a.a) - night(b.a)); }
  out.forEach((q, i) => { if (!q.b) { const nx = out[i + 1]; if (nx && night(nx.a) > night(q.a)) q.b = nx.a; else if (q.me && g && g.end) q.b = g.end; else { const t = night(q.a) + 90; q.b = pad(Math.floor(t / 60) % 24) + ":" + pad(t % 60); } } });
  return out;
}
function luBlocks(g, me) {
  const L = luParse(g.lu, g, me); if (!L.length && g.at && g.at.length >= 16) L.push({ n: "VOCÊ", a: g.at.slice(11, 16), b: g.end || "", me: true });
  const base = new Date(g.at.slice(0, 10) + "T12:00"), gh = +g.at.slice(11, 13), toD = hm => { const p = hm.split(":"), h = +p[0], d = new Date(base); d.setHours(h, +p[1], 0, 0); if (gh >= 12 && h < 12) d.setDate(d.getDate() + 1); if (gh < 12 && h >= 12) d.setDate(d.getDate() - 1); return d; };
  L.forEach(q => { q.A = toD(q.a); if (!q.b) { const t = new Date(q.A.getTime() + 90 * 6e4); q.b = v11HM(t); } q.B = toD(q.b); if (q.B <= q.A) q.B = new Date(q.B.getTime() + 864e5); });
  return L;
}
function luPick(c) { const now = Date.now(), all = (c.gigs || []).concat(c.gday ? [c.gday.g] : []); let g = null;
  (c.allG || []).forEach(x => { if (!x.at || x.at.length < 16) return; const L = luBlocks(x, c.me), end = L.length ? Math.max(...L.map(q => q.B.getTime())) : new Date(x.at).getTime() + 3 * 36e5; if (end > now - 30 * 60e3 && (!g || x.at < g.at)) g = x; }); return g; }
function luState(L, now) {
  const me = L.filter(q => q.me)[0], cur = L.filter(q => q.A <= now && now < q.B)[0] || null, idx = me ? L.indexOf(me) + 1 : 0;
  if (!me) return { k: "sem", cur, me, idx }; if (now >= me.B) return { k: "feito", cur, me, idx }; if (now >= me.A) return { k: "noar", cur, me, idx, ms: me.B - now };
  const ms = me.A - now; return { k: ms <= 45 * 60e3 ? "prox" : now >= L[0].A ? "noite" : "antes", cur, me, idx, ms };
}
/* a linha da noite: horas em cima, blocos, o seu em branco, agulha no agora */
function luLine(L, w, h, now, compact) {
  const P = pen(w, h), M = Font.boldMonospacedSystemFont, Bf = Font.boldSystemFont, t0 = new Date(L[0].A), t1 = new Date(Math.max(...L.map(q => q.B.getTime())));
  t0.setMinutes(0, 0, 0); if (t1.getMinutes()) { t1.setHours(t1.getHours() + 1, 0, 0, 0); } const span = Math.max(36e5, t1 - t0), X = t => (t - t0) / span * w, top = compact ? 0 : 10, bh = h - top - 2;
  if (!compact) for (let t = t0.getTime(); t <= t1.getTime() + 1; t += 36e5) { const x = X(t); P.line(x, 9, x, h, wc(0.1), 0.6); if (x < w - 14) P.text(pad(new Date(t).getHours()) + "H", x + 1, 0, 24, 6.2, M, wc(0.45)); }
  L.forEach(q => { const x0 = X(q.A) + 1.2, x1 = X(q.B) - 1.2, bw = Math.max(4, x1 - x0), past = now >= q.B;
    if (q.me) P.rrect(x0, top, bw, bh, 6, wc(1), true); else P.rrect(x0, top, bw, bh, 6, wc(past ? 0.18 : 0.45), false, 0.8);
    if (!compact && bw > 18) { const col = q.me ? new Color("#000000", 1) : wc(past ? 0.4 : 1); P.text(q.n, x0 + 5, top + bh / 2 - (bh > 20 ? 9 : 5.5), bw - 8, q.me ? 9.5 : 8, q.me ? Font.heavySystemFont : Bf, col); if (bh > 20) P.text(q.a + "–" + q.b, x0 + 5, top + bh / 2 + 2, bw - 8, 5.6, M, q.me ? new Color("#000000", 0.6) : wc(past ? 0.3 : 0.55)); } });
  if (now > t0 && now < t1) { const x = X(now); P.line(x, compact ? 0 : 7, x, h, RED, 1.8); P.circ(x, compact ? 1.5 : 7, 2.4, RED, true); }
  return P.img();
}
function luWidget(c, fam) {
  const w = v11W0(), wh = famWH(fam), W = wh[0], H = wh[1], ac = c.ac || "#3dff8f", g = luPick(c), now = new Date(); w.url = APP + "#gigs";
  if (!g) { if (fam === "accessoryInline") { w.addText("◉ sem gig marcada"); return w; } w.setPadding(12, 13, 12, 13); v11Head(w, "LINE-UP DA NOITE", 7.5, null, "radar", ac); w.addSpacer(); v11Big(w, "—", 30); v11Lbl(w, "nenhuma gig marcada", 8); return w; }
  const L = luBlocks(g, c.me), s = luState(L, now), today = g.at.slice(0, 10) === today_() || (now >= L[0].A - 12 * 36e5), place = String(g.t || "Gig").replace(/\s*[-–·|,\/].*$/, "").toUpperCase().slice(0, 16), cur = s.cur && !s.cur.me ? s.cur.n : null, pos = s.idx ? s.idx + "º de " + L.length : "";
  w.refreshAfterDate = new Date(Date.now() + (today ? 5 : 30) * 60e3);
  const big = !today ? dia(g.at).toUpperCase() : s.k === "noar" ? v11Dur(s.ms / 6e4).toUpperCase() : s.k === "feito" ? "✓" : s.k === "antes" ? (s.me ? v11HM(s.me.A) : "—") : v11Dur(s.ms / 6e4).toUpperCase().replace(" MIN", " MIN");
  const lb = !today ? "LINE-UP DA GIG" : s.k === "noar" ? "VOCÊ ESTÁ NO AR · FALTAM" : s.k === "feito" ? "SET FEITO" : s.k === "antes" ? "HOJE VOCÊ TOCA" : s.k === "prox" ? "PRÓXIMO É VOCÊ · SOBE EM" : "VOCÊ SOBE EM";
  const nxt = s.me ? L[L.indexOf(s.me) + 1] : null, sub = !today ? (s.me ? "você toca " + v11HM(s.me.A) + (pos ? " · " + pos : "") : "line-up ainda não preenchido") : s.k === "noar" ? (nxt ? "depois: " + nxt.n + " às " + nxt.a : "você fecha a noite") : s.k === "feito" ? "gig entra na Minha estrada" : s.k === "antes" ? pos + " · " + v11Dur((s.me.B - s.me.A) / 6e4) + " de set" : cur ? "agora: " + cur : "às " + v11HM(s.me.A);
  const noar = s.k === "noar", bigCol = noar ? new Color(ac) : WH;
  if (fam === "accessoryInline") { w.addText(!s.me ? "◉ " + place.toLowerCase() : s.k === "noar" ? "◉ no ar · faltam " + v11Dur(s.ms / 6e4) : s.k === "feito" ? "◉ set feito" : "◉ sobe " + v11HM(s.me.A) + (cur ? " · " + cur : "")); return w; }
  if (fam === "accessoryRectangular") { w.setPadding(2, 4, 2, 4); v11Lbl(w, "◉ LINE-UP · " + place, 8.5, WH); const b = T(w, s.k === "noar" ? "No ar · " + v11Dur(s.ms / 6e4) : s.k === "feito" ? "Set feito" : today && s.me ? "Sobe em " + v11Dur(s.ms / 6e4) : s.me ? "Toca " + v11HM(s.me.A) : place, 17, WH, "h"); b.lineLimit = 1; b.minimumScaleFactor = 0.5; w.addSpacer(2); v11Img(w, luLine(L, 150, 9, now, true), 150, 9); return w; }
  if (fam === "accessoryCircular") { w.addAccessoryWidgetBackground = false; const P = pen(70, 70); P.circ(35, 35, 32, wc(0.25), false, 3); const f = s.me ? Math.max(0, Math.min(1, (now - L[0].A) / (s.me.A - L[0].A || 1))) : 0; if (f > 0) { const n = Math.round(60 * f), pth = new Path(); for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * 2 * f * i / Math.max(1, n), pt = new Point(P.X(35 + Math.cos(a) * 32), P.X(35 + Math.sin(a) * 32)); if (i) pth.addLine(pt); else pth.move(pt); } P.ctx.addPath(pth); P.ctx.setStrokeColor(wc(1)); P.ctx.setLineWidth(P.X(3.4)); P.ctx.strokePath(); } P.text(s.me ? v11HM(s.me.A) : "—", 4, 22, 62, 15, Font.heavySystemFont, wc(1), "c"); P.text(s.k === "noar" ? "NO AR" : "SEU SET", 4, 42, 62, 7, Font.boldMonospacedSystemFont, wc(0.8), "c"); const st = w.addStack(); st.addSpacer(); v11Img(st, P.img(), 70, 70); st.addSpacer(); return w; }
  if (fam === "small") { w.setPadding(10, 11, 10, 11); v11Head(w, "LINE-UP · " + place, 7, null, noar ? "play" : "radar", ac); w.addSpacer(); v11Lbl(w, lb.replace("PRÓXIMO É VOCÊ · ", ""), 7); w.addSpacer(1); v11Big(w, big, big.length > 5 ? 28 : 36, bigCol); w.addSpacer(3); const x = T(w, (cur && s.k !== "noar" ? "● " : "") + sub.toUpperCase(), 7.5, WH, "mono"); x.lineLimit = 1; x.minimumScaleFactor = 0.6; w.addSpacer(6); v11Img(w, luLine(L, W - 22, 5, now, true), W - 22, 5); return w; }
  w.setPadding(12, 13, 12, 13); v11Head(w, "LINE-UP · " + place, 8, fam === "large" ? (semana(g.at) + " " + dia(g.at)).toUpperCase() : null, noar ? "play" : "radar", ac); w.addSpacer(8);
  v11Img(w, luLine(L, W - 26, 40, now, false), W - 26, 40); w.addSpacer();
  const r = w.addStack(); r.bottomAlignContent(); const lft = r.addStack(); lft.layoutVertically(); v11Lbl(lft, today ? (s.k === "antes" ? "HOJE VOCÊ TOCA" : "AGORA " + v11HM(now)) : "LINE-UP DA GIG", 7.5); const tt = T(lft, today && s.k !== "antes" ? (cur ? cur + (s.cur ? " até " + s.cur.b : "") : s.k === "noar" ? "Você no ar" : "Intervalo") : (s.me ? pos + " · " + v11Dur((s.me.B - s.me.A) / 6e4) + " de set" : "você"), 12.5, WH, "b"); tt.lineLimit = 1; tt.minimumScaleFactor = 0.6;
  r.addSpacer(); const rg = r.addStack(); rg.layoutVertically(); const l2 = v11Lbl(rg, today ? (s.k === "antes" ? "SET" : s.k === "noar" ? "FALTAM" : s.k === "feito" ? "SET FEITO" : "VOCÊ SOBE EM") : dia(g.at).toUpperCase(), 7.5, noar ? new Color(ac) : MU); l2.rightAlignText(); const bb = T(rg, today ? (s.k === "antes" ? v11HM(s.me.A) : big) : (s.me ? v11HM(s.me.A) : "—"), 24, bigCol, "h"); bb.lineLimit = 1; bb.minimumScaleFactor = 0.5; bb.rightAlignText();
  if (fam === "large") { w.addSpacer(10); L.forEach(q => { const row = w.addStack(); row.centerAlignContent(); row.setPadding(4, q.me ? 6 : 0, 4, q.me ? 6 : 0); if (q.me) { row.backgroundColor = new Color("#ffffff", 1); row.cornerRadius = 7; } const past = now >= q.B, on = now >= q.A && now < q.B, col = q.me ? new Color("#000000", 1) : wc(past ? 0.4 : 1);
      const a = T(row, q.a + "–" + q.b, 8, q.me ? new Color("#000000", 0.6) : on ? RED : wc(past ? 0.35 : 0.55), "mono"); a.lineLimit = 1; row.addSpacer(10); const b = T(row, q.n, q.me ? 12 : 11, col, q.me ? "h" : "b"); b.lineLimit = 1; b.minimumScaleFactor = 0.7; row.addSpacer(); const tag = past ? "TOCOU" : on ? "TOCANDO" : q.me ? (today ? "EM " + v11Dur((q.A - now) / 6e4).toUpperCase() : "VOCÊ") : ""; if (tag) T(row, tag, 7, q.me ? new Color("#000000", 0.7) : on ? RED : wc(0.4), "mono"); });
    const it = c.gday && c.gday.g && c.gday.g.at === g.at ? c.gday.items.slice(0, 3) : []; if (it.length) { w.addSpacer(8); v11Lbl(w, "ANTES DO SEU SET", 7.5, MU2); it.forEach(x => { const t = T(w, "○ " + x, 10.5, WH); t.lineLimit = 1; t.minimumScaleFactor = 0.7; }); } }
  return w;
}
function today_() { return today(); }

/* ---------- OUVIDO DE BPM: a última leitura que você fez no app ---------- */
function bpmRing(v, sz, sub, on) { const P = pen(sz, sz), H = sz / 2, R = H - 2.5, s = sz / 100;
  if (sz >= 80) for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r1 = R * 0.74, r2 = R * (i % 5 ? 0.81 : 0.86); P.line(H + Math.cos(a) * r1, H + Math.sin(a) * r1, H + Math.cos(a) * r2, H + Math.sin(a) * r2, wc(i % 5 ? 0.35 : 0.9), i % 5 ? 0.6 : 1.1); }
  P.circ(H, H, R, on ? wc(1) : wc(0.25), false, 3.2 * Math.max(0.7, s));
  const t = String(v); P.text(t, 2, H - 17 * s - (sub ? 3 * s : 0), sz - 4, (t.length > 3 ? 26 : 32) * s, Font.heavySystemFont, wc(1), "c"); if (sub) P.text(sub, 2, H + 12 * s, sz - 4, 8 * s, Font.boldMonospacedSystemFont, wc(0.7), "c"); return P.img(); }
function bpmSpark(Hh, w, h) { const P = pen(w, h), pts = (Hh || []).slice(-8); if (pts.length < 2) { P.line(2, h / 2, w - 2, h / 2, wc(0.3), 1); return P.img(); } const vs = pts.map(q => q[1]), lo = Math.min(...vs) - 0.5, hi = Math.max(...vs) + 0.5, X = i => 3 + i / (pts.length - 1) * (w - 6), Y = v => h - 3 - (v - lo) / (hi - lo) * (h - 6);
  for (let i = 1; i < pts.length; i++) P.line(X(i - 1), Y(vs[i - 1]), X(i), Y(vs[i]), wc(1), 1.6); pts.forEach((q, i) => P.circ(X(i), Y(vs[i]), i === pts.length - 1 ? 2.6 : 1.9, wc(1), true)); return P.img(); }
function bpmWidget(c, fam) {
  const w = v11W0(), wh = famWH(fam), W = wh[0], H = wh[1], ac = c.ac || "#3dff8f", b = c.bpm, ok = b && b.v && Date.now() - (+b.ts || 0) < 12 * 36e5; w.url = APP + "#bpm";
  const v = ok ? String(Math.round(b.v)) : "—", tr = !ok ? "" : b.tr === "sobe" ? "SUBINDO ↗" : b.tr === "desce" ? "DESCENDO ↘" : "ESTÁVEL →", ago = ok ? v11Ago(b.ts) : "TOQUE PRA OUVIR";
  if (fam === "accessoryInline") { w.addText(ok ? "◉ " + v + " BPM · " + tr.toLowerCase().replace(/ [↗↘→]/, "") + " · " + ago.toLowerCase() : "◉ ouvido de BPM · toque pra ouvir"); return w; }
  if (fam === "accessoryCircular") { w.addAccessoryWidgetBackground = false; const st = w.addStack(); st.addSpacer(); v11Img(st, bpmRing(v, 70, "BPM", ok), 70, 70); st.addSpacer(); return w; }
  if (fam === "accessoryRectangular") { w.setPadding(2, 4, 2, 4); v11Lbl(w, "◉ OUVIDO · " + ago, 8.5, WH); const r = w.addStack(); r.bottomAlignContent(); r.spacing = 5; v11Big(r, v, 26); T(r, ok ? (b.tr === "sobe" ? "↗" : b.tr === "desce" ? "↘" : "→") : "BPM", 14, WH, "h"); const x = T(w, ok ? "pista " + tr.toLowerCase().replace(/ [↗↘→]/, "") + " · ±0,5" : "abra o app e aponte pra caixa", 9.5, WH, "b"); x.lineLimit = 1; x.minimumScaleFactor = 0.7; return w; }
  if (fam === "small") { w.setPadding(10, 11, 9, 11); v11Head(w, "OUVIDO DE BPM", 7, null, "radar", ac); w.addSpacer(); const st = w.addStack(); st.addSpacer(); v11Img(st, bpmRing(v, 92, ok ? "±0,5" : "BPM", ok), 92, 92); st.addSpacer(); w.addSpacer(); const x = T(w, ago + (tr ? " · " + tr : ""), 7, MU, "mono"); x.lineLimit = 1; x.minimumScaleFactor = 0.6; x.centerAlignText(); return w; }
  w.setPadding(12, 14, 12, 14); v11Head(w, "OUVIDO DE BPM", 8, ok ? "· " + ago : null, "radar", ac); w.addSpacer();
  const row = w.addStack(); row.centerAlignContent(); row.spacing = 16; const rs = fam === "large" ? 150 : 104; v11Img(row, bpmRing(v, rs, ok ? "BPM · ±0,5" : "BPM", ok), rs, rs);
  const R = row.addStack(); R.layoutVertically(); v11Lbl(R, "ÚLTIMAS LEITURAS", 7, MU2); R.addSpacer(4); const sw = W - 28 - rs - 16; v11Img(R, bpmSpark(c.bpmH, sw, 40), sw, 40); R.addSpacer(4);
  const H2 = (c.bpmH || []), first = H2.length > 1 ? Math.round(H2[Math.max(0, H2.length - 8)][1]) : null, t1 = T(R, ok ? (first != null && first !== +v ? first + " → " + v + " · " + tr.toLowerCase().replace(/ [↗↘→]/, "") : v + " BPM · " + tr.toLowerCase().replace(/ [↗↘→]/, "")) : "Nenhuma leitura recente", 12, WH, "b"); t1.lineLimit = 1; t1.minimumScaleFactor = 0.6;
  v11Lbl(R, ok ? "LEITURA " + String(b.q || "boa").toUpperCase() + " · " + ago : "TOQUE PRA ABRIR O OUVIDO NO APP", 7, MU);
  w.addSpacer();
  if (fam === "large") { v11Lbl(w, "LEITURAS DE HOJE", 7.5, MU2); w.addSpacer(3); H2.slice(-6).reverse().forEach(q => { const r = w.addStack(); r.setPadding(3, 0, 3, 0); const d = new Date(q[0]); T(r, v11HM(d), 9, MU, "mono"); r.addSpacer(); T(r, String(Math.round(q[1])) + " BPM", 11, WH, "b"); }); if (!H2.length) { const x = T(w, "Abra o Ouvido de BPM no app (Gigs) e aponte o celular pra caixa de som.", 10, MU); x.lineLimit = 2; } w.addSpacer(); }
  return w;
}

/* ---------- MINHA ESTRADA: o mapa das cidades onde você tocou (arte do app) + números ---------- */
function estrBars(rank, w) { const n = Math.min(4, rank.length), rh = 15, P = pen(w, n * rh), mx = Math.max(1, ...rank.map(r => r[1])), M = Font.boldMonospacedSystemFont;
  rank.slice(0, n).forEach((r, i) => { const y = i * rh; P.text(r[0], 0, y + 2.5, 30, 8.5, M, wc(1)); P.rrect(34, y + 5.5, w - 58, 4, 2, wc(0.15), true); P.rrect(34, y + 5.5, Math.max(4, (w - 58) * r[1] / mx), 4, 2, wc(1), true); P.text(String(r[1]), w - 20, y + 2.5, 20, 8.5, M, wc(1), "r"); if (i < n - 1) P.line(0, y + rh - 0.3, w, y + rh - 0.3, wc(0.08), 0.6); }); return P.img(); }
function estrWidget(c, fam) {
  const E = c.estr || { n: 0, c: 0, h: 0, hs: 0, rank: [], last: [], next: null }, nx = E.next, ac = c.ac || "#3dff8f"; let w;
  const tUrl = APP + "#estrada", sub = nx ? dia(nx.at) + (nx.n ? " · " + nx.n : "") + " · gig nº " + nx.k : "nenhuma gig marcada";
  if (fam === "accessoryInline") { w = v11W0(); w.addText("◉ " + E.n + " gigs · " + E.c + " cidades · " + E.hs + "h de set"); w.url = tUrl; return w; }
  if (fam === "accessoryCircular") { w = v11W0(); w.addAccessoryWidgetBackground = false; const z = ZA.estrC; const st = w.addStack(); st.addSpacer(); v11Img(st, z && z.img ? dialFx(z.img, { pt: 70, big: String(E.n), icon: "pin" }) : bpmRing(E.n, 70, "GIGS", true), 70, 70); st.addSpacer(); w.url = tUrl; return w; }
  if (fam === "accessoryRectangular") { w = v11W0(); w.setPadding(2, 4, 2, 4); v11Lbl(w, "◉ MINHA ESTRADA", 8.5, WH); const r = w.addStack(); r.bottomAlignContent(); r.spacing = 4; v11Big(r, String(E.n), 24); T(r, "GIGS", 9, WH, "mono"); const x = T(w, E.c + " cidades · " + E.h + " casas · " + E.hs + "h", 9.5, WH, "b"); x.lineLimit = 1; x.minimumScaleFactor = 0.7; w.url = tUrl; return w; }
  const J = ZA[fam === "medium" ? "estrJMC" : "estrJSC"];
  if (fam !== "large" && J && J.img) { w = jogNative(c, fam, J.img, { head: "MINHA ESTRADA", alt: fam === "medium" ? "DESDE A VOLTA" : "", icon: "pin", big: String(E.n), cap: fam === "medium" ? "GIGS" : "GIGS · " + E.c + " CIDADES", cols: fam === "medium" ? [["CIDADES", String(E.c)], ["CASAS", String(E.h)], ["DE SET", E.hs + "H"]] : null, t: nx ? "Próxima: " + nx.t : "", s: nx ? sub : "" }); w.url = tUrl; return w; }
  w = v11W0(); w.url = tUrl; const wh = famWH(fam), W = wh[0], H = wh[1], Bz = ZA.estrB;
  if (fam !== "large") { w.setPadding(12, 13, 12, 13); v11Head(w, "MINHA ESTRADA", 7.5, null, "pin", ac); w.addSpacer(); const r = w.addStack(); r.bottomAlignContent(); r.spacing = 5; v11Big(r, String(E.n), 34); v11Lbl(r, "GIGS", 8); v11Lbl(w, E.c + " CIDADES · " + E.h + " CASAS · " + E.hs + "H", 7.5, WH); return w; }
  const top = w.addStack(); top.size = new Size(W, 158); const L = top.addStack(); L.layoutVertically(); L.size = new Size(Math.round(W * 0.56), 158); L.setPadding(12, 13, 10, 4);
  v11Head(L, "MINHA ESTRADA", 8, "DESDE A VOLTA", "pin", ac); L.addSpacer(6); const cs = L.addStack(); cs.spacing = 14; [["CIDADES", E.c], ["CASAS", E.h], ["DE SET", E.hs + "H"]].forEach(q => { const v = cs.addStack(); v.layoutVertically(); v11Lbl(v, q[0], 6, MU2); const b = T(v, String(q[1]), 12, WH, "mono"); b.lineLimit = 1; });
  L.addSpacer(); const br = L.addStack(); br.bottomAlignContent(); br.spacing = 7; v11Big(br, String(E.n), 34); const cp = br.addStack(); cp.layoutVertically(); v11Lbl(cp, "GIGS", 9); cp.addSpacer(5); if (nx) { const a = T(L, "Próxima: " + nx.t, 12, WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.7; v11Lbl(L, sub, 8, MU); }
  const R_ = top.addStack(); R_.size = new Size(W - Math.round(W * 0.56), 158); R_.centerAlignContent(); R_.addSpacer(); if (Bz && Bz.img) v11Img(R_, Bz.img, 142, 142); R_.addSpacer(8);
  const B = w.addStack(); B.layoutVertically(); B.setPadding(2, 14, 12, 14); B.size = new Size(W, H - 158);
  if (E.rank.length) { v11Lbl(B, "ONDE VOCÊ MAIS TOCOU", 7.5, MU2); B.addSpacer(4); const bw = W - 28, n = Math.min(4, E.rank.length); v11Img(B, estrBars(E.rank, bw), bw, n * 15); }
  B.addSpacer(8); v11Lbl(B, "ÚLTIMAS GIGS", 7.5, MU2); B.addSpacer(2);
  (E.last || []).slice(0, 2).forEach(q => { const r = B.addStack(); r.setPadding(2, 0, 2, 0); const a = T(r, q[0] + (q[1] ? " · " + q[1] : ""), 11, WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.7; r.addSpacer(); T(r, dia(q[2]).toUpperCase(), 8, MU, "mono"); });
  if (!(E.last || []).length) v11Lbl(B, "As gigs que já aconteceram aparecem aqui.", 9, MU);
  B.addSpacer(); return w;
}
function v11Widget(c, fam, prm) { const p = String(prm || "").toLowerCase().trim(); if (/^(sair|hora de sair)/.test(p)) return sairWidget(c, fam); if (/^estrada/.test(p)) return estrWidget(c, fam); if (/^line/.test(p)) return luWidget(c, fam); if (/^(bpm|ouvido)/.test(p)) return bpmWidget(c, fam); return null; }

/* ===================== JARVIS NO MAC (08/12/2026) · Parameter jarvis =====================
   Mostra se o Jarvis do Mac está online, o último pedido e os números que ele sabe.
   Cada botão abre o app com #jv=acao:arg e o app manda o pedido pro Jarvis (mesmo canal do cartão "Jarvis no Mac").
   Mesmo visual dos V11: traço branco + texto do iPhone, sem fundo próprio. */
let JVW = null;
const JVW_CACHE = "vp-jarvis.json";
async function jvwLoad() {
  try {
    const L = await api("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&pageSize=5&fields=files(id,name)&q=" + encodeURIComponent("name='volta-aos-palcos-jarvis.json'"), TK);
    const f = (L.files || [])[0]; if (!f) return readJ(FM.joinPath(DIR, JVW_CACHE));
    const j = await api("https://www.googleapis.com/drive/v3/files/" + f.id + "?alt=media", TK);
    try { FM.writeString(FM.joinPath(DIR, JVW_CACHE), JSON.stringify({ on: j.on, feitos: j.feitos, resumo: j.resumo })); } catch (e) { }
    return j;
  } catch (e) { return readJ(FM.joinPath(DIR, JVW_CACHE)); }
}
const JVW_BT = [["musica:playpause", "play", "PLAY / PAUSA"], ["musica:next", "next", "PRÓXIMA"], ["modo_show", "disc", "MODO SHOW"], ["rekordbox", "wave", "rekordbox"], ["resumo", "sun", "RESUMO"], ["pedido", "chat", "PEDIR…"]];
function jvwUrl(a) { return APP + "#jv=" + encodeURIComponent(a); }
function jvwGlyph(n, z, a) {
  const P = pen(z, z), c = wc(a == null ? 0.95 : a), lw = Math.max(1, z / 10), ctx = P.ctx, X = P.X;
  const tri = (x1, y1, x2, y2, x3, y3) => { const p = new Path(); p.move(new Point(X(x1), X(y1))); p.addLine(new Point(X(x2), X(y2))); p.addLine(new Point(X(x3), X(y3))); p.closeSubpath(); ctx.addPath(p); ctx.setFillColor(c); ctx.fillPath(); };
  if (n === "play") { tri(z * .12, z * .2, z * .12, z * .8, z * .5, z * .5); P.rrect(z * .6, z * .22, z * .1, z * .56, 0.5, c, true); P.rrect(z * .8, z * .22, z * .1, z * .56, 0.5, c, true); }
  else if (n === "next") { tri(z * .1, z * .2, z * .1, z * .8, z * .5, z * .5); tri(z * .45, z * .2, z * .45, z * .8, z * .85, z * .5); P.rrect(z * .84, z * .2, z * .08, z * .6, 0.5, c, true); }
  else if (n === "disc") { P.circ(z / 2, z / 2, z * .44, c, false, lw); P.circ(z / 2, z / 2, z * .26, c, false, lw * .7); P.circ(z / 2, z / 2, z * .07, c, true); }
  else if (n === "wave") { [.25, .55, .9, .6, .35, .75, .45].forEach((h, i) => { const x = z * (.1 + i * .133); P.line(x, z * (.5 - h * .4), x, z * (.5 + h * .4), c, lw); }); }
  else if (n === "sun") { P.circ(z / 2, z / 2, z * .2, c, false, lw); for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2; P.line(z / 2 + Math.cos(an) * z * .32, z / 2 + Math.sin(an) * z * .32, z / 2 + Math.cos(an) * z * .45, z / 2 + Math.sin(an) * z * .45, c, lw * .8); } }
  else if (n === "chat") { P.rrect(z * .08, z * .14, z * .84, z * .56, z * .16, c, false, lw); tri(z * .26, z * .66, z * .26, z * .9, z * .48, z * .68); [.32, .5, .68].forEach(x => P.circ(z * x, z * .42, z * .045, c, true)); }
  else if (n === "mic") { P.rrect(z * .36, z * .06, z * .28, z * .52, z * .14, c, false, lw); const p = new Path(); p.move(new Point(X(z * .2), X(z * .42))); p.addCurve(new Point(X(z * .8), X(z * .42)), new Point(X(z * .2), X(z * .86)), new Point(X(z * .8), X(z * .86))); ctx.addPath(p); ctx.setStrokeColor(c); ctx.setLineWidth(X(lw)); ctx.strokePath(); P.line(z * .5, z * .72, z * .5, z * .92, c, lw); P.line(z * .34, z * .94, z * .66, z * .94, c, lw); }
  else if (n === "plus") { P.line(z * .5, z * .14, z * .5, z * .86, c, lw * 1.3); P.line(z * .14, z * .5, z * .86, z * .5, c, lw * 1.3); }
  else if (n === "list") { [.25, .5, .75].forEach(y => { P.circ(z * .16, z * y, z * .06, c, true); P.line(z * .32, z * y, z * .9, z * y, c, lw); }); }
  else if (n === "plane") { const p = new Path(); [[.5, .06], [.58, .4], [.94, .58], [.94, .66], [.58, .56], [.56, .8], [.68, .9], [.68, .96], [.5, .9], [.32, .96], [.32, .9], [.44, .8], [.42, .56], [.06, .66], [.06, .58], [.42, .4]].forEach((q, i) => { const pt = new Point(X(z * q[0]), X(z * q[1])); i ? p.addLine(pt) : p.move(pt); }); p.closeSubpath(); ctx.addPath(p); ctx.setFillColor(c); ctx.fillPath(); }
  else if (n === "user") { P.circ(z * .5, z * .32, z * .18, c, false, lw); P.rrect(z * .18, z * .6, z * .64, z * .32, z * .16, c, false, lw); }
  else if (n === "mac") { P.rrect(z * .12, z * .16, z * .76, z * .5, z * .06, c, false, lw); P.line(z * .02, z * .78, z * .98, z * .78, c, lw * 1.2); }
  return P.img();
}
function jvwSt(J) {
  const on = !!(J && J.on), vivo = on && Date.now() - J.on < 2 * 60e3;
  const F = Object.entries((J && J.feitos) || {}).map(([id, f]) => Object.assign({ id }, f)).filter(f => f && f.t).sort((a, b) => b.t - a.t);
  const R = (J && J.resumo) || {};
  return { on, vivo, st: !on ? "NÃO CONECTADO" : vivo ? "ONLINE" : "VISTO " + v11Ago(J.on), F, R, ult: F[0] || null };
}
/* ESFERA DO JARVIS (12/12, pedido do Nickolas): a mesma bola de pontinhos do Jarvis do Mac (pontos em espiral de Fibonacci,
   girando, mais claros na frente). Cada atualização do widget mostra a esfera num giro diferente e com outras bolinhas acendendo.
   lock = Tela Bloqueada: só pontos brancos, sem brilho/fundo (o iPhone pinta e qualquer véu vira leitoso). */
function jvwRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function jvwOrb(sz, S, lock) {
  const P = pen(sz, sz, lock ? 1 : 1.5), ctx = P.ctx, X = P.X, H = sz / 2, R = H * 0.86, N = sz >= 110 ? 900 : sz >= 70 ? 620 : 380;
  const vivo = S && S.vivo, on = S && S.on, C = lock ? [255, 255, 255] : vivo ? [65, 227, 255] : on ? [150, 190, 205] : [150, 150, 160];
  const col = a => new Color("#" + C.map(v => (v | 0).toString(16).padStart(2, "0")).join(""), Math.max(0, Math.min(1, a)));
  const min = Math.floor(Date.now() / 6e4), rot = min * 0.37, tilt = -0.36, cR = Math.cos(rot), sR = Math.sin(rot), cT = Math.cos(tilt), sT = Math.sin(tilt), cam = 3.2;
  const rnd = jvwRng(min * 7919 + 13), gold = Math.PI * (3 - Math.sqrt(5)), dim = lock ? 1 : vivo ? 1 : 0.6;
  /* brilho de fundo bem suave (só na Tela de Início) */
  if (!lock) for (let k = 7; k >= 1; k--) P.circ(H, H, R * (0.55 + k * 0.08), col((vivo ? 0.022 : 0.012)), true);
  const pts = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, rr = Math.sqrt(Math.max(0, 1 - y * y)), th = gold * i, x = Math.cos(th) * rr, z = Math.sin(th) * rr;
    const x1 = x * cR - z * sR, z1 = x * sR + z * cR, y2 = y * cT - z1 * sT, z2 = y * sT + z1 * cT, pr = cam / (cam - z2), d = (z2 + 1) / 2;
    pts.push([H + x1 * R * pr / 1.18, H + y2 * R * pr / 1.18, d, rnd()]);
  }
  pts.sort((a, b) => a[2] - b[2]);   /* de trás pra frente */
  const k = sz / 100;
  pts.forEach(p => {
    const d = p[2], spark = p[3] > (vivo ? 0.972 : 0.99);
    let r = (0.16 + d * 0.5) * k * (lock ? 1.5 : 1), a = (lock ? 0.25 + d * 0.75 : 0.14 + d * 0.7) * dim;
    if (spark && d > 0.35) { r *= 1.7; a = Math.min(1, a * 1.5 + 0.3); if (!lock) P.circ(p[0], p[1], r * 2.6, col(a * 0.12), true); }   /* bolinhas acendendo */
    P.circ(p[0], p[1], Math.max(lock ? 0.4 : 0.22, r), col(a), true);
  });
  /* algumas bolinhas soltas aparecendo em volta (como quando ele acorda) */
  if (vivo || lock) for (let i = 0; i < Math.round(N / 45); i++) { const an = rnd() * Math.PI * 2, rr = R * (1.02 + rnd() * 0.12); P.circ(H + Math.cos(an) * rr, H + Math.sin(an) * rr, (0.2 + rnd() * 0.3) * k * (lock ? 1.5 : 1), col(0.15 + rnd() * 0.45), true); }
  return P.img();
}
function jvwFeito(f) { const t = String(f.txt || "feito").replace(/\s+/g, " "); return (f.ok === false ? "✕ " : "✓ ") + (t.length > 46 ? t.slice(0, 46) + "…" : t); }
function jvwNums(R) { const p = []; if (R.gigs_feitas != null) p.push(R.gigs_feitas + " GIGS"); if (R.gigs_ano != null) p.push(R.gigs_ano + " NO ANO"); if (R.a_receber) p.push(brl(R.a_receber) + " A RECEBER"); return p.join(" · "); }
function jvwDot(st, on, sz) { const P = pen(sz, sz); P.circ(sz / 2, sz / 2, sz / 2 - 0.5, on ? new Color("#3dff8f") : wc(0.35), true); return P.img(); }
const JVW_CY = new Color("#41e3ff");
function jvwBtn(row, b, w, h, fs) {
  const s = row.addStack(); s.size = new Size(w, h); s.cornerRadius = Math.min(16, h / 2.4); s.borderWidth = 0.8; s.borderColor = wc(0.18); s.backgroundColor = wc(0.07); s.url = jvwUrl(b[0]);
  s.layoutVertically(); s.addSpacer(); const t1 = s.addStack(); t1.addSpacer(); v11Img(t1, jvwGlyph(b[1], fs + 5), fs + 5, fs + 5); t1.addSpacer(); s.addSpacer(3);
  const t2 = s.addStack(); t2.addSpacer(); const l = T(t2, b[2], fs * .62, WH, "mono"); l.lineLimit = 1; l.minimumScaleFactor = 0.6; t2.addSpacer(); s.addSpacer(); return s;
}
function jvwHead(st, S, fs) { const h = st.addStack(); h.centerAlignContent(); h.spacing = 4; v11Img(h, jvwDot(S.st, S.vivo, 6), 6, 6); const t = T(h, "JARVIS NO MAC", fs, MU, "mono"); t.lineLimit = 1; return h; }
function jvwMini(row, b, z) {   /* botão redondo só com ícone, vidro suave */
  const s = row.addStack(); s.size = new Size(z, z); s.cornerRadius = z / 2; s.borderWidth = 0.8; s.borderColor = wc(0.18); s.backgroundColor = wc(0.08); s.url = jvwUrl(b[0]); s.centerAlignContent();
  s.addSpacer(); const g = Math.round(z * 0.44); v11Img(s, jvwGlyph(b[1], g), g, g); s.addSpacer(); return s;
}
/* botão principal: FALAR (abre o app já gravando; o Jarvis do Mac executa) */
function jvwFala(row, w, h, fs, txt) {
  const s = row.addStack(); s.size = new Size(w, h); s.cornerRadius = h / 2; s.borderWidth = 1; s.borderColor = new Color("#41e3ff", 0.55); s.backgroundColor = new Color("#41e3ff", 0.16); s.url = jvwUrl("voz"); s.centerAlignContent();
  s.addSpacer(); const g = Math.round(h * 0.5); v11Img(s, jvwGlyph("mic", g), g, g); s.addSpacer(6); const l = T(s, txt || "FALAR", fs, WH, "mono"); l.lineLimit = 1; l.minimumScaleFactor = 0.6; s.addSpacer(); return s;
}
function jvwStatus(S) { return S.vivo ? "ONLINE" : S.on ? "OFFLINE" : "—"; }
function jarvisWidget(c, fam) {
  const S = jvwSt(JVW), w = v11W0(); w.url = jvwUrl("voz"); w.refreshAfterDate = new Date(Date.now() + 5 * 60e3);   /* tocar no widget = falar com o Jarvis */
  if (fam === "accessoryInline") { w.addText("◉ Jarvis " + (S.vivo ? "online" : S.on ? "offline" : "não conectado") + (S.ult ? " · " + (S.ult.ok === false ? "✕ " : "✓ ") + v11Ago(S.ult.t).toLowerCase() : "")); return w; }
  if (fam === "accessoryCircular") { w.addAccessoryWidgetBackground = false; const st = w.addStack(); st.addSpacer(); v11Img(st, jvwOrb(72, S, true), 72, 72); st.addSpacer(); return w; }
  if (fam === "accessoryRectangular") {
    w.setPadding(2, 2, 2, 4); const r = w.addStack(); r.centerAlignContent(); r.spacing = 6; v11Img(r, jvwOrb(54, S, true), 54, 54);
    const L = r.addStack(); L.layoutVertically(); v11Lbl(L, "JARVIS · " + S.st, 8.5, WH);
    const a = T(L, S.ult ? jvwFeito(S.ult) : "Toque pra falar com o Mac", 11, WH, "b"); a.lineLimit = 2; a.minimumScaleFactor = 0.7; return w;
  }
  const wh = famWH(fam), W = wh[0], H = wh[1];
  if (fam === "small") {
    w.setPadding(9, 10, 9, 10); jvwHead(w, S, 7); w.addSpacer(2);
    const D = H - 66, o = w.addStack(); o.addSpacer(); v11Img(o, jvwOrb(D, S), D, D); o.addSpacer();
    w.addSpacer(2); const r = w.addStack(); r.addSpacer(); v11Big(r, jvwStatus(S), 15); r.addSpacer();
    const u = w.addStack(); u.addSpacer(); const x = T(u, S.on ? "toque pra falar" : "conecte no Mac", 8.5, MU, "b"); x.lineLimit = 1; x.minimumScaleFactor = 0.7; u.addSpacer();
    return w;
  }
  if (fam === "medium") {
    w.setPadding(10, 12, 10, 14); const row = w.addStack(); row.centerAlignContent();
    const D = H - 18; v11Img(row, jvwOrb(D, S), D, D); row.addSpacer(10);
    const L = row.addStack(); L.layoutVertically(); L.size = new Size(W - 26 - D - 10, H - 20);
    jvwHead(L, S, 7); L.addSpacer(); v11Big(L, jvwStatus(S), 24); v11Lbl(L, S.vivo ? "O MAC ESTÁ OUVINDO" : S.st, 7, MU); L.addSpacer(4);
    const u = T(L, S.ult ? jvwFeito(S.ult) : "Nenhum pedido ainda", 10, WH, "b"); u.lineLimit = 2; u.minimumScaleFactor = 0.7; L.addSpacer();
    const bt = L.addStack(); bt.spacing = 6; bt.centerAlignContent(); const lw_ = W - 26 - D - 10; jvwFala(bt, Math.max(72, lw_ - 2 * 30 - 2 * 6 - 4), 30, 9.5); [0, 1].forEach(i => jvwMini(bt, JVW_BT[i], 30));
    return w;
  }
  /* grande */
  w.setPadding(14, 15, 14, 15);
  const top = w.addStack(); top.centerAlignContent(); const D = 118; v11Img(top, jvwOrb(D, S), D, D); top.addSpacer(10);
  const L = top.addStack(); L.layoutVertically(); jvwHead(L, S, 8); L.addSpacer(6); v11Big(L, jvwStatus(S), 30); v11Lbl(L, S.vivo ? "O MAC ESTÁ OUVINDO" : S.st, 8, MU);
  const n = jvwNums(S.R); if (n) { L.addSpacer(6); const x = T(L, n, 8, WH, "mono"); x.lineLimit = 3; x.minimumScaleFactor = 0.7; }
  top.addSpacer();
  w.addSpacer(10);
  { const r = w.addStack(); jvwFala(r, W - 30, 40, 12, "FALAR COM O JARVIS"); } w.addSpacer(7);
  const bw = Math.floor((W - 30 - 12) / 3), bh = 44;
  [[0, 1, 2], [3, 4, 5]].forEach((ix, k) => { if (k) w.addSpacer(6); const r = w.addStack(); r.spacing = 6; ix.forEach(i => jvwBtn(r, JVW_BT[i], bw, bh, 13)); });
  w.addSpacer(8); v11Lbl(w, "ÚLTIMOS PEDIDOS", 7.5, MU2); w.addSpacer(2);
  S.F.slice(0, 2).forEach(f => { const r = w.addStack(); r.setPadding(2, 0, 2, 0); r.centerAlignContent(); const a = T(r, jvwFeito(f), 11, f.ok === false ? RED : WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.7; r.addSpacer(6); T(r, v11Ago(f.t), 8, MU, "mono"); });
  if (!S.F.length) v11Lbl(w, S.on ? "Os pedidos que você mandar aparecem aqui." : "No Mac, diga: Jarvis, conecta o Volta aos Palcos.", 9, MU);
  w.addSpacer(); return w;
}

/* ===== ATALHOS (12/12, pedido do Nickolas): o iPhone não deixa app do Safari pôr opções ao segurar o ícone,
   então este widget faz o papel: cada botão abre o app com o formulário já aberto (#nova=...).
   Parameter "atalhos" (médio/grande = todos os botões; pequeno = um só: "atalhos tarefa", "atalhos post"...; padrão gig) ===== */
const ATA_BT = [["gig", "disc", "GIG"], ["tarefa", "list", "TAREFA"], ["post", "play", "POST"], ["viagem", "plane", "VIAGEM"], ["contato", "user", "CONTATO"], ["voz", "mic", "FALAR"]];
const ataUrl = k => k === "voz" ? jvwUrl("voz") : APP + "#nova=" + k;
function ataBtn(row, b, w, h, fs) {
  const s = row.addStack(); s.size = new Size(w, h); s.cornerRadius = Math.min(16, h / 2.6); s.borderWidth = 0.8;
  const hi = b[0] === "gig"; s.borderColor = hi ? new Color("#3dff8f", 0.55) : wc(0.18); s.backgroundColor = hi ? new Color("#3dff8f", 0.14) : wc(0.07); s.url = ataUrl(b[0]);
  s.layoutVertically(); s.addSpacer(); const t1 = s.addStack(); t1.addSpacer(); v11Img(t1, jvwGlyph(b[1], fs + 6), fs + 6, fs + 6); t1.addSpacer(); s.addSpacer(4);
  const t2 = s.addStack(); t2.addSpacer(); const l = T(t2, (b[0] === "voz" ? "" : "+ ") + b[2], fs * .66, WH, "mono"); l.lineLimit = 1; l.minimumScaleFactor = 0.6; t2.addSpacer(); s.addSpacer(); return s;
}
function atalhosWidget(c, fam, pv) {
  const w = v11W0(), wh = famWH(fam), W = wh[0], H = wh[1];
  const um = ATA_BT.filter(b => pv.indexOf(b[0]) >= 0 || (b[0] === "voz" && /falar/.test(pv)))[0] || ATA_BT[0];
  w.url = ataUrl(um[0]);
  if (fam === "accessoryInline") { w.addText("＋ " + (um[0] === "voz" ? "Falar com o Jarvis" : "Nova " + um[2].toLowerCase())); return w; }
  if (fam === "accessoryCircular") { w.addAccessoryWidgetBackground = true; const st = w.addStack(); st.addSpacer(); const v = st.addStack(); v.layoutVertically(); v.addSpacer(); v11Img(v, jvwGlyph(um[0] === "voz" ? "mic" : "plus", 30), 30, 30); v.addSpacer(); st.addSpacer(); return w; }
  if (fam === "accessoryRectangular") { w.setPadding(2, 4, 2, 4); const r = w.addStack(); r.centerAlignContent(); r.spacing = 7; v11Img(r, jvwGlyph(um[1], 30), 30, 30); const L = r.addStack(); L.layoutVertically(); v11Lbl(L, "VOLTA AOS PALCOS", 8, WH); T(L, um[0] === "voz" ? "Falar com o Jarvis" : "+ " + um[2].charAt(0) + um[2].slice(1).toLowerCase(), 15, WH, "b"); return w; }
  if (fam === "small") {
    w.setPadding(12, 12, 12, 12); v11Head(w, "ATALHO", 7, null, "radar", (c && c.ac)); w.addSpacer();
    const r = w.addStack(); r.addSpacer(); v11Img(r, jvwGlyph(um[1], 54), 54, 54); r.addSpacer(); w.addSpacer(8);
    const r2 = w.addStack(); r2.addSpacer(); const t = T(r2, um[0] === "voz" ? "FALAR" : "+ " + um[2], 15, WH, "mono"); t.lineLimit = 1; t.minimumScaleFactor = 0.6; r2.addSpacer(); w.addSpacer(); return w;
  }
  const big = fam === "large"; w.setPadding(big ? 14 : 10, 12, big ? 14 : 10, 12);
  v11Head(w, "ATALHOS · VOLTA AOS PALCOS", 7, null, "radar", (c && c.ac)); w.addSpacer(big ? 10 : 6);
  const cols = 3, gap = 6, bw = Math.floor((W - 24 - gap * (cols - 1)) / cols), bh = big ? Math.floor((H - 70) / 2) : Math.floor((H - 20 - 7 - 14 - gap) / 2), fs = big ? 18 : 12;
  [[0, 1, 2], [3, 4, 5]].forEach((ix, k) => { if (k) w.addSpacer(gap); const r = w.addStack(); r.spacing = gap; ix.forEach(i => ataBtn(r, ATA_BT[i], bw, bh, fs)); });
  w.addSpacer(); return w;
}

function build(c, fam, stale, img) {
  if (/^\s*atalho/.test(String((typeof args !== "undefined" && args.widgetParameter) || "").toLowerCase())) return atalhosWidget(c, fam, String(args.widgetParameter).toLowerCase());
  if (/^\s*jarvis/.test(String((typeof args !== "undefined" && args.widgetParameter) || "").toLowerCase())) return jarvisWidget(c, fam);
  { const pv = String((typeof args !== "undefined" && args.widgetParameter) || "").toLowerCase(); if (isV11(pv)) { const vw = v11Widget(c, fam, pv); if (vw) return vw; } }
  const w = new ListWidget();
  w.refreshAfterDate = new Date(Date.now() + 15 * 60e3);
  w.url = APP + (/contin|cidade|noite/.test(String((typeof args !== "undefined" && args.widgetParameter) || "").toLowerCase()) ? "#gigs" : /tarefa/.test(String((typeof args !== "undefined" && args.widgetParameter) || "").toLowerCase()) ? "#tarefas" : /voo/.test(String((typeof args !== "undefined" && args.widgetParameter) || "").toLowerCase()) ? "#gigs" : "#painel");
  if (fam !== "accessoryInline") { const zw = zoomWidget(c, fam, String((typeof args !== "undefined" && args.widgetParameter) || ""), stale); if (zw) { zw.url = APP + (zLv(String((typeof args !== "undefined" && args.widgetParameter) || "")) === "mundo" ? "#painel" : "#gigs"); return zw; } }
  /* ===== WIDGET EM LINHA (Tela Bloqueada, acima do relógio): mostra o que importa AGORA, com ícone do iPhone ===== */
  if (fam === "accessoryInline") { inlineW(w, c, String((typeof args !== "undefined" && args.widgetParameter) || "").toLowerCase()); return w; }
  /* ===== Tela Bloqueada · novos: noturno · constelacao · jog (círculos) e semana · canhoto (retângulos) ===== */
  { const pq = String((typeof args !== "undefined" && args.widgetParameter) || "").toLowerCase();
    const circ = fam === "accessoryCircular" ? (/noturn/.test(pq) ? circNight : /constela/.test(pq) ? circConst : /^\s*jog/.test(pq) ? circJog : null) : null;
    const rect = fam === "accessoryRectangular" ? (/semana|wave/.test(pq) ? rectWave : /canhoto|passagem/.test(pq) ? rectStub : null) : null;
    if (circ) { w.addAccessoryWidgetBackground = false; w.url = APP + "#gigs"; const s = w.addStack(); s.addSpacer(); const v = s.addStack(); v.layoutVertically(); v.addSpacer(); v.addImage(circ(c)).imageSize = new Size(70, 70); v.addSpacer(); s.addSpacer(); return w; }
    if (rect) { w.setPadding(0, 0, 0, 0); w.url = APP + (rect === rectWave ? "#semana" : "#gigs"); const im = w.addImage(rect(c)); im.imageSize = new Size(160, 72); return w; }
  }
  /* ===== Tela Bloqueada: HORA DO SET (Parameter set) e VIAGEM (Parameter viagem) ===== */
  const prm0 = String((typeof args !== "undefined" && args.widgetParameter) || "").toLowerCase();
  if (isSetP(prm0) && String(fam).indexOf("accessory") === 0) {
    const g = setGig(c), s = setState(g), cc = g ? Object.assign({}, c, { next: g }) : c;
    w.url = APP + "#gigs";
    if (s && !s.live && s.ms > 864e5) w.refreshAfterDate = new Date(Math.min(Date.now() + 15 * 60e3, s.a.getTime() - 864e5 + 5e3));
    if (fam === "accessoryInline") {
      w.addText(!g ? "◉ sem gig marcada" : !s ? "◉ " + g.t + " · " + dia(g.at) : s.live ? "◉ no ar · " + g.t + " até " + hm(s.e) : "◉ set " + (dleft(g.at) === 0 ? "hoje " : dleft(g.at) === 1 ? "amanhã " : dia(g.at) + " ") + hm(s.a) + " · " + g.t);
      return w;
    }
    if (fam === "accessoryCircular") {
      w.addAccessoryWidgetBackground = false;
      try { w.backgroundImage = setRing(c, g); } catch (e) { }
      const v = w.addStack(); v.layoutVertically(); v.centerAlignContent();
      const line = (fn) => { const r = v.addStack(); r.addSpacer(); fn(r); r.addSpacer(); };
      v.addSpacer();
      if (!g) { line(r => { const a = r.addText("—"); a.font = Font.heavySystemFont(18); }); line(r => { const a = r.addText("SEM GIG"); a.font = Font.boldMonospacedSystemFont(7); }); }
      else if (!s) { line(r => { const a = r.addText(String(dleft(g.at))); a.font = Font.heavySystemFont(18); }); line(r => { const a = r.addText("DIAS"); a.font = Font.boldMonospacedSystemFont(7); }); }
      else {
        line(r => { const a = r.addText(s.live ? "NO AR" : "SET"); a.font = Font.boldMonospacedSystemFont(7); a.textOpacity = 0.8; });
        if (s.live || s.ms < 864e5) line(r => { const d = r.addDate(s.live ? s.a : s.a); d.applyTimerStyle(); d.font = Font.boldMonospacedSystemFont(10.5); d.lineLimit = 1; d.minimumScaleFactor = 0.6; d.centerAlignText(); });
        else line(r => { const a = r.addText(dhm(s.ms).split(" ")[0]); a.font = Font.heavySystemFont(17); });
        line(r => { const a = r.addText((s.night ? "☾ " : "☀ ") + hm(s.a)); a.font = Font.boldSystemFont(9); a.textOpacity = 0.85; });
      }
      v.addSpacer();
      return w;
    }
    if (fam === "accessoryRectangular") {
      const row = w.addStack(); row.centerAlignContent(); row.spacing = 7;
      { const im = row.addImage(circCity(cc, 62, true)); im.imageSize = new Size(62, 62); }
      const R = row.addStack(); R.layoutVertically();
      if (!g) { const a = R.addText("SEM GIG"); a.font = Font.heavySystemFont(16); const b = R.addText("Crie a próxima no app"); b.font = Font.systemFont(11); return w; }
      const lb = R.addText(s && s.live ? "● NO AR HÁ" : "SET EM"); lb.font = Font.boldMonospacedSystemFont(8); lb.textOpacity = 0.7;
      if (s && (s.live || s.ms < 864e5)) { const d = R.addDate(s.a); d.applyTimerStyle(); d.font = Font.boldMonospacedSystemFont(17); d.lineLimit = 1; d.minimumScaleFactor = 0.7; }
      else { const a = R.addText(s ? dhm(s.ms) : dleft(g.at) + "d"); a.font = Font.heavySystemFont(18); a.lineLimit = 1; a.minimumScaleFactor = 0.7; }
      const nm = R.addText(g.t); nm.font = Font.boldSystemFont(12); nm.lineLimit = 1; nm.minimumScaleFactor = 0.65;
      const d2 = R.addText(s ? (s.night ? "☾ " : "☀ ") + hm(s.a) + "–" + hm(s.e) + (g.ge ? " · " + g.ge.n : "") : dia(g.at)); d2.font = Font.systemFont(11); d2.lineLimit = 1; d2.minimumScaleFactor = 0.65; d2.textOpacity = 0.8;
      return w;
    }
  }
  if (/viagem/.test(prm0) && (fam === "accessoryRectangular" || fam === "accessoryInline")) {
    const tr = c && c.trip; w.url = APP + "#gigs";
    if (!tr) { if (fam === "accessoryInline") { w.addText("✈ sem viagem marcada"); return w; } const a = w.addText("✈ SEM VIAGEM"); a.font = Font.heavySystemFont(15); const b = w.addText("Cadastre em Gigs › Logística"); b.font = Font.systemFont(11); return w; }
    const bd = tripBoard(tr), ms = bd - new Date(), gate = [tr.gate ? "portão " + tr.gate : "", tr.seat ? "assento " + tr.seat : ""].filter(Boolean).join(" · ");
    if (fam === "accessoryInline") { w.addText("✈ " + iata(tr.from, tr.a) + "→" + iata(tr.to, tr.b) + " · emb. " + (dleft(tr.at) === 0 ? "hoje " : dia(tr.at) + " ") + hm(bd) + (tr.gate ? " · portão " + tr.gate : "")); return w; }
    const top = w.addStack(); top.centerAlignContent(); top.spacing = 6;
    { const im = top.addImage(planeIc(13, 1)); im.imageSize = new Size(13, 13); }
    const a = top.addText(iata(tr.from, tr.a) + " → " + iata(tr.to, tr.b)); a.font = Font.heavyMonospacedSystemFont ? Font.heavyMonospacedSystemFont(17) : Font.boldMonospacedSystemFont(17); a.lineLimit = 1;
    const r2 = w.addStack(); r2.centerAlignContent(); r2.spacing = 5;
    const lb = r2.addText(ms > 0 ? "EMBARQUE" : "EMBARCOU"); lb.font = Font.boldMonospacedSystemFont(9); lb.textOpacity = 0.75;
    if (ms > 0 && ms < 864e5) { const d = r2.addDate(bd); d.applyTimerStyle(); d.font = Font.boldMonospacedSystemFont(14); d.lineLimit = 1; }
    else { const b = r2.addText((dleft(tr.at) === 0 ? "hoje " : semana(tr.at) + ", " + dia(tr.at) + " ") + hm(bd)); b.font = Font.boldSystemFont(13); b.lineLimit = 1; b.minimumScaleFactor = 0.8; }
    const l3 = w.addText(gate || [tr.air, tr.flight].filter(Boolean).join(" ") || ((tr.a ? tr.a.n : tr.from) + " → " + (tr.b ? tr.b.n : tr.to))); l3.font = Font.systemFont(11); l3.lineLimit = 1; l3.minimumScaleFactor = 0.8; l3.textOpacity = 0.8;
    return w;
  }
  if (fam === "accessoryInline") {
    const n = c && c.next ? dleft(c.next.at) : null;
    w.addText(c && c.next ? "◉ " + (n === 0 ? "gig hoje" : n === 1 ? "amanhã" : n + " dias") + " · " + c.next.t + " · " + dia(c.next.at) : "◉ sem gig marcada");
    return w;
  }
  const prm = String((typeof args !== "undefined" && args.widgetParameter) || "").toLowerCase();
  if (fam === "accessoryCircular" && /voo/.test(prm)) {
    w.addAccessoryWidgetBackground = false; const tr = c && c.trip;
    const s = w.addStack(); s.addSpacer(); const v = s.addStack(); v.layoutVertically(); v.addSpacer();
    if (tr) { v.addImage(flightDial(c, tr)).imageSize = new Size(70, 70); }
    else { const a = v.addText("✈"); a.font = Font.heavySystemFont(20); const b = v.addText("sem voo"); b.font = Font.systemFont(9); }
    v.addSpacer(); s.addSpacer(); return w;
  }
  if (fam === "accessoryCircular" && /contin|noite|cidade/.test(prm)) {
    w.addAccessoryWidgetBackground = false;
    const s = w.addStack(); s.addSpacer(); const v = s.addStack(); v.layoutVertically(); v.addSpacer(); v.addImage(/noite|cidade/.test(prm) ? circCity(c) : circCont(c)).imageSize = new Size(70, 70); v.addSpacer(); s.addSpacer();
    return w;
  }
  if (fam === "accessoryCircular" && /tarefa|task/.test(prm)) {
    w.addAccessoryWidgetBackground = false;
    const s = w.addStack(); s.addSpacer(); const v = s.addStack(); v.layoutVertically(); v.addSpacer(); v.addImage(circTasks(c)).imageSize = new Size(70, 70); v.addSpacer(); s.addSpacer();
    return w;
  }
  if (fam === "accessoryCircular") {
    w.addAccessoryWidgetBackground = false;
    const n = c && c.next ? dleft(c.next.at) : null, s = w.addStack(); s.addSpacer();
    const v = s.addStack(); v.layoutVertically(); v.addSpacer(); v.addImage(circGlobe(c)).imageSize = new Size(70, 70); v.addSpacer(); s.addSpacer();
    return w;
  }
  if (fam === "accessoryRectangular" && /voo/.test(prm)) {
    const tr = c && c.trip;
    if (!tr) { const a = w.addText("✈ SEM VOO"); a.font = Font.heavySystemFont(15); const b = w.addText("Cadastre em Gigs › Logística"); b.font = Font.systemFont(11); return w; }
    w.setPadding(0, 0, 0, 0); const im = w.addImage(wideRoute(160, 72, c, tr, true)); im.imageSize = new Size(160, 72);
    return w;
  }
  if (fam === "accessoryRectangular") {
    const n = c && c.next ? dleft(c.next.at) : null, row = w.addStack(); row.centerAlignContent(); row.spacing = 7;
    { const g = row.addImage(lensNew(c, "cont", 62, 0) || zoomMap(px(62), c, "@city", 32)); g.imageSize = new Size(62, 62); }
    const s = row.addStack(); s.layoutVertically();
    const top = s.addStack(); top.bottomAlignContent();
    if (n == null) { const a = top.addText("SEM GIG"); a.font = Font.heavySystemFont(16); }
    else if (n === 0) { if (new Date(c.next.at) > new Date()) { const a = top.addText("EM "); a.font = Font.boldMonospacedSystemFont(9); a.textOpacity = 0.7; const d = top.addDate(new Date(c.next.at)); d.applyTimerStyle(); d.font = Font.heavyMonospacedSystemFont ? Font.heavyMonospacedSystemFont(16) : Font.boldMonospacedSystemFont(16); d.lineLimit = 1; d.minimumScaleFactor = 0.7; } else { const a = top.addText("HOJE"); a.font = Font.heavySystemFont(18); } }
    else if (n === 1) { const a = top.addText("AMANHÃ"); a.font = Font.heavySystemFont(18); }
    else { const a = top.addText(String(n)); a.font = Font.heavySystemFont(20); top.addSpacer(3); const b = top.addText("DIAS"); b.font = Font.boldMonospacedSystemFont(10); b.textOpacity = 0.75; }
    const nm = s.addText(c && c.next ? c.next.t : "Crie a próxima no app"); nm.font = Font.boldSystemFont(12); nm.lineLimit = 1; nm.minimumScaleFactor = 0.65;
    if (c && c.next) { const d = s.addText(dia(c.next.at) + " · " + hora(c.next.at) + (c.next.ge ? " · " + c.next.ge.n : "")); d.font = Font.systemFont(11); d.lineLimit = 1; d.minimumScaleFactor = 0.65; d.textOpacity = 0.8; }
    return w;
  }
  const f = fam === "small" || fam === "large" ? fam : "medium", wh = famWH(f), W = wh[0], H = wh[1];
  bgCard(w);
  try { w.backgroundImage = frameBg(f); } catch (e) { }
  if (!c) return w;
  const AC = new Color(c.ac), GREEN = new Color(c.ac), WA = "#25d366";
  const linkRow = (st, ic, title, sub, url, warn) => {
    const r = st.addStack(); r.centerAlignContent(); r.spacing = 7; r.setPadding(5, 7, 5, 7); r.cornerRadius = 9; r.backgroundColor = warn ? new Color("#ff6b6b", 0.12) : wc(0.07); r.borderWidth = 1; r.borderColor = warn ? new Color("#ff6b6b", 0.55) : wc(0.16); if (url) r.url = url;
    const i = r.addImage(icon(ic, 11, 0.95, warn ? "#ff6b6b" : "#ffffff")); i.imageSize = new Size(11, 11);
    const v = r.addStack(); v.layoutVertically(); const a = T(v, title, 11.5, warn ? RED : WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.75; if (sub) { const b = T(v, sub, 9, MU); b.lineLimit = 1; b.minimumScaleFactor = 0.8; }
    r.addSpacer(); if (url) T(r, "›", 14, MU, "b");
    return r;
  };
  const timerRow = (st, g, live, fs) => {
    const r = st.addStack(); r.centerAlignContent(); r.spacing = 5;
    if (live) { T(r, "●", fs * 0.7, RED, "b"); T(r, "AO VIVO", fs, WH, "mono"); if (g.end) T(r, "· até " + g.end, fs * 0.8, MU, "mono"); return; }
    T(r, "SET EM", fs * 0.7, MU2, "mono"); const d = r.addDate(new Date(g.at)); d.applyTimerStyle(); d.font = Font.boldMonospacedSystemFont(fs); d.textColor = AC; d.lineLimit = 1;
  };
  /* ===== HORA DO SET · PÔSTER · VIAGEM na Tela de Início (Parameter set · poster · viagem) ===== */
  const xHead = (st, ic, label, badgeT, icImg) => { const hh = st.addStack(); hh.centerAlignContent(); hh.spacing = 4; const hi = hh.addImage(icImg || icon(ic, 9, 0.95, c.ac)); hi.imageSize = new Size(9, 9); { const lb_ = T(hh, label, 8, MU, "mono"); lb_.lineLimit = 1; lb_.minimumScaleFactor = 0.6; } if (badgeT) { hh.addSpacer(4); const b_ = hh.addStack(); b_.setPadding(1, 5, 1, 5); b_.cornerRadius = 5; b_.borderWidth = 1; b_.borderColor = new Color(c.ac, 0.9); b_.backgroundColor = new Color(c.ac, 0.15); T(b_, badgeT, 8, AC, "mono"); } return hh; };
  const xBadge = at => { const n = dleft(at); return n === 0 ? "HOJE" : n === 1 ? "AMANHÃ" : n + "D"; };
  const cell = (st, k, v, fs, col) => { const s2 = st.addStack(); s2.layoutVertically(); T(s2, k, 7, MU2, "mono"); const x = T(s2, v || "—", fs || 13, col || WH, "mono"); x.lineLimit = 1; x.minimumScaleFactor = 0.6; return s2; };
  const staleNote = () => { if (false) { w.addSpacer(2); T(w, "sem internet · dados de " + dia(loc(new Date(stale))) + " " + hora(loc(new Date(stale))), 8, MU2); } };
  const emptyX = (ic, label, t1, t2) => { w.setPadding(13, 14, 12, 14); xHead(w, ic, label); w.addSpacer(); T(w, t1, f === "small" ? 16 : 19, WH, "h"); w.addSpacer(2); const x = T(w, t2, 10.5, MU); x.lineLimit = 2; w.addSpacer(); return w; };
  /* contagem: ao vivo (relógio que anda sozinho) nas últimas 24 h e durante o set; antes disso, dias e horas */
  const setCount = (st, s, fs) => {
    const r = st.addStack(); r.centerAlignContent(); r.spacing = 5;
    if (s.live) { T(r, "●", fs * 0.6, RED, "b"); T(r, "NO AR HÁ", fs * 0.62, MU, "mono"); }
    else T(r, "SET EM", fs * 0.62, MU2, "mono");
    if (s.live || s.ms < 864e5) { const d = r.addDate(s.a); d.applyTimerStyle(); d.font = Font.boldMonospacedSystemFont(fs); d.textColor = AC; d.lineLimit = 1; d.minimumScaleFactor = 0.7; }
    else { const x = T(r, dhm(s.ms), fs, AC, "mono"); x.lineLimit = 1; }
    return r;
  };
  const sunMoon = (st, s, fs) => { const r = st.addStack(); r.bottomAlignContent(); r.spacing = 5; const a = T(r, hm(s.a), fs, WH, "h"); a.lineLimit = 1; a.minimumScaleFactor = 0.6; const v = r.addStack(); v.layoutVertically(); T(v, s.night ? "☾ DE NOITE" : "☀ DE DIA", fs * 0.24, AC, "mono"); T(v, "ATÉ " + hm(s.e).toUpperCase(), fs * 0.24, MU2, "mono"); v.addSpacer(fs * 0.12); return r; };
  /* ===== Tela de Início: versões pequena e média dos widgets da Tela Bloqueada (noturno · constelacao · jog · semana · canhoto · tarefas) ===== */
  const LK = /noturn/.test(prm) ? "not" : /constela/.test(prm) ? "con" : /^\s*jog/.test(prm) ? "jog" : /semana|wave/.test(prm) ? "sem" : /canhoto|passagem/.test(prm) ? "can" : /tarefa|task/.test(prm) ? "tar" : "";
  if (LK) {
    const g = setGig(c), s = setState(g), gs = c.gigs.filter(x => x.ge), nd = g ? dleft(g.at) : null, tr = c.trip;
    w.url = APP + (LK === "sem" ? "#semana" : LK === "tar" ? "#tarefas" : "#gigs");
    const art = sz => LK === "not" ? circNight(c, sz / 70) : LK === "con" ? circConst(c, sz / 70) : LK === "jog" ? circJog(c, sz / 70) : circTasks(c, sz);
    const head = LK === "not" ? ["clock", "NA HORA DO SET"] : LK === "con" ? ["radar", "SUA TURNÊ"] : LK === "jog" ? ["radar", "JOG"] : LK === "sem" ? ["cal", "SEMANA"] : LK === "can" ? ["", "EMBARQUE"] : ["check", "HOJE"];
    const badgeT = LK === "can" ? (tr ? xBadge(tr.at) : "") : LK === "tar" ? (c.late ? c.late + " ATRASADA" + (c.late > 1 ? "S" : "") : "") : LK === "con" ? (gs.length ? gs.length + (gs.length === 1 ? " GIG" : " GIGS") : "") : (g ? (s && s.live ? "NO AR" : xBadge(g.at)) : "");
    const bl = (st, big, unit, fs) => { const r = st.addStack(); r.bottomAlignContent(); r.spacing = 5; const a = T(r, big, fs, WH, "h"); a.lineLimit = 1; a.minimumScaleFactor = 0.5; if (unit) { const v = r.addStack(); v.layoutVertically(); T(v, unit, fs * 0.27, AC, "mono"); v.addSpacer(fs * 0.12); } return r; };
    const mg = (st, x, fs) => { const r = st.addStack(); r.centerAlignContent(); r.spacing = 7; const b = r.addStack(); b.setPadding(2, 6, 2, 6); b.cornerRadius = 6; b.backgroundColor = wc(0.1); b.borderWidth = 1; b.borderColor = wc(0.2); T(b, dleft(x.at) + "d", fs - 2, WH, "mono"); const a = T(r, x.t + (x.ge && (x.t.length + x.ge.n.length) < 26 ? " · " + x.ge.n : ""), fs, WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.7; return r; };
    const hd = st => xHead(st, head[0], head[1], badgeT, LK === "can" ? planeIc(9, 0.95, c.ac) : null);
    const cues = () => { const now = new Date(), d0 = new Date(now); d0.setHours(0, 0, 0, 0); d0.setDate(d0.getDate() - ((d0.getDay() + 6) % 7)); return c.gigs.filter(x => { const t = pd(x.at); return t >= d0 && t < d0.getTime() + 7 * 864e5; }).slice(0, 4); };
    const cueRow = (st, x, i, fs) => { const r = st.addStack(); r.centerAlignContent(); r.spacing = 6; const b = r.addStack(); b.setPadding(1, 5, 1, 5); b.cornerRadius = 5; b.backgroundColor = wc(0.12); b.borderWidth = 1; b.borderColor = wc(0.3); T(b, "ABCD"[i], fs - 2, WH, "mono"); const a = T(r, semana(x.at) + (fs >= 10.5 ? " " + hora(x.at) : "") + " · " + x.t, fs, WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.55; return r; };
    const taskRow = (st, t, fs) => { const r = st.addStack(); r.centerAlignContent(); r.spacing = 6; r.url = APP + "#tarefas"; const late = t.due < today(); const i = r.addImage(icon("box", fs - 1, late ? 0.95 : 0.7, late ? "#ff6b6b" : "#ffffff")); i.imageSize = new Size(fs - 1, fs - 1); const a = T(r, t.title + (t.tm ? " · " + t.tm : ""), fs, late ? RED : WH); a.lineLimit = 1; a.minimumScaleFactor = 0.75; return r; };
    /* texto ao lado da arte (médio) e embaixo (pequeno) */
    const info = (L, med) => {
      if (LK === "not" || LK === "jog") {
        if (!g) { T(L, "Sem gig marcada", med ? 15 : 12, WH, "b"); return; }
        if (LK === "jog") { const r = L.addStack(); r.bottomAlignContent(); r.spacing = 5; const a = T(r, s && s.live ? "NO AR" : nd === 0 ? hm(s ? s.a : pd(g.at)) : String(nd), med ? 36 : 22, WH, "h"); a.lineLimit = 1; a.minimumScaleFactor = 0.6; if (!(s && s.live) && nd > 0) { const v = r.addStack(); v.layoutVertically(); T(v, nd === 1 ? "DIA" : "DIAS", med ? 10 : 8, AC, "mono"); v.addSpacer(med ? 5 : 3); } }
        else { const r = L.addStack(); r.bottomAlignContent(); r.spacing = 5; const a = T(r, s ? hm(s.a) : dia(g.at), med ? 34 : 22, WH, "h"); a.lineLimit = 1; a.minimumScaleFactor = 0.6; if (s) { const v = r.addStack(); v.layoutVertically(); T(v, s.night ? "☾ NOITE" : "☀ DIA", med ? 9 : 7.5, AC, "mono"); v.addSpacer(med ? 5 : 3); } }
        L.addSpacer(med ? 4 : 2); const nm = T(L, g.t, med ? 13.5 : 11, WH, "b"); nm.lineLimit = 1; nm.minimumScaleFactor = 0.7;
        if (med) { L.addSpacer(3); const d_ = L.addStack(); d_.centerAlignContent(); d_.spacing = 8; rowIcon(d_, "cal", semana(g.at) + ", " + dia(g.at), 9); if (g.ge) rowIcon(d_, "pin", g.ge.n, 9); if (s && !s.live && s.ms < 864e5) { L.addSpacer(4); setCount(L, s, 12); } }
        else { const x = T(L, (LK === "jog" ? dia(g.at) + " · " : semana(g.at) + " " + dia(g.at) + " · ") + (g.ge ? g.ge.n : ""), 9, MU); x.lineLimit = 1; x.minimumScaleFactor = 0.7; }
      } else if (LK === "con") {
        if (!gs.length) { T(L, "Nenhuma gig com cidade", med ? 13 : 11, WH, "b"); return; }
        const cities = {}; gs.forEach(x => cities[x.ge.n] = 1); const nc = Object.keys(cities).length;
        if (med) { bl(L, String(gs.length), gs.length === 1 ? "GIG NO CÉU" : "GIGS NO CÉU", 34); L.addSpacer(4); gs.slice(0, 3).forEach(x => { mg(L, x, 11); L.addSpacer(3); }); }
        else { const a = T(L, gs.length + (gs.length === 1 ? " gig" : " gigs") + " · " + nc + (nc === 1 ? " cidade" : " cidades"), 11, WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.7; const x = T(L, "próxima: " + (gs[0].ge.n) + " · " + dleft(gs[0].at) + "d", 9, MU); x.lineLimit = 1; }
      } else {
        const tk = c.tasks || [];
        if (med) { const r = L.addStack(); r.bottomAlignContent(); r.spacing = 5; T(r, String(tk.length), 34, WH, "h"); const v = r.addStack(); v.layoutVertically(); T(v, tk.length === 1 ? "PENDENTE" : "PENDENTES", 9, AC, "mono"); T(v, (c.tdn || 0) + " FEITA" + (c.tdn === 1 ? "" : "S") + " HOJE", 8, MU2, "mono"); v.addSpacer(5); L.addSpacer(5); if (!tk.length) T(L, "Dia livre, nada pendente", 11.5, MU); tk.slice(0, 3).forEach(t => { taskRow(L, t, 11); L.addSpacer(3); }); if (tk.length > 3) T(L, "+" + (tk.length - 3) + " no app", 8.5, MU2, "mono"); }
        else { const a = T(L, tk.length ? tk.length + (tk.length === 1 ? " pendente" : " pendentes") : "Dia livre", 12, WH, "b"); a.lineLimit = 1; if (tk[0]) { const x = T(L, tk[0].title, 9, tk[0].due < today() ? RED : MU); x.lineLimit = 1; x.minimumScaleFactor = 0.7; } }
      }
    };
    if (f === "large" && LK === "sem") { // GRANDE: waveform alta, as gigs da semana, o dia de hoje
      const cs = cues(); w.setPadding(13, 14, 12, 14); hd(w); w.addSpacer(6);
      const ww = W - 28, im = w.addImage(rectWave(c, ww, 150, { fill: true })); im.imageSize = new Size(ww, 150); w.addSpacer(8);
      const h_ = w.addStack(); h_.centerAlignContent(); h_.spacing = 5; const hi_ = h_.addImage(icon("cal", 9, 0.6)); hi_.imageSize = new Size(9, 9); T(h_, "GIGS DA SEMANA", 8.5, MU, "mono"); w.addSpacer(5);
      if (cs.length) cs.slice(0, 4).forEach((x, i) => { cueRow(w, x, i, 11.5); w.addSpacer(4); }); else { const x = T(w, c.next ? "Nada nesta semana · próxima: " + c.next.t + " em " + dleft(c.next.at) + " dias" : "Semana livre", 11.5, MU); x.lineLimit = 2; }
      w.addSpacer(); const h2_ = w.addStack(); h2_.centerAlignContent(); h2_.spacing = 5; const ci_ = h2_.addImage(icon("check", 9, 0.6)); ci_.imageSize = new Size(9, 9); T(h2_, "HOJE", 8.5, MU, "mono"); w.addSpacer(4); chips2(w, c, 4);
      staleNote(); return w;
    }
    if (f === "large" && LK === "can") { // GRANDE: canhoto grande + rota + o que vem depois
      w.setPadding(10, 8, 10, 8); const z = (W - 16) / 160, s0 = w.addStack(); s0.addSpacer(); const im = s0.addImage(rectStub(c, z)); im.imageSize = new Size(160 * z, 72 * z); s0.addSpacer(); w.addSpacer(8);
      if (tr) { const row = w.addStack(); row.setPadding(0, 6, 0, 6); row.spacing = 10; const G_ = Math.min(130, H - 72 * z - 40 - (tr.hotel ? 52 : 0)), ln = lensNew(c, "voo", G_, 2); if (ln) { const i_ = row.addImage(ln); i_.imageSize = new Size(G_, G_); }
        const v = row.addStack(); v.layoutVertically(); const bd = tripBoard(tr), ms = bd - new Date(); T(v, ms > 0 && ms < 864e5 ? "EMBARQUE EM" : "EMBARQUE", 8, MU2, "mono"); if (ms > 0 && ms < 864e5) { const d = v.addDate(bd); d.applyTimerStyle(); d.font = Font.boldMonospacedSystemFont(18); d.textColor = AC; } else T(v, semana(tr.at) + " " + dia(tr.at) + " · " + hm(bd), 15, AC, "mono");
        v.addSpacer(6); const g2 = (tr.gig && c.gigs.filter(g => g.id === tr.gig)[0]) || c.gigs.filter(g => g.at >= tr.at.slice(0, 16))[0]; if (g2) { T(v, "DEPOIS DO POUSO", 7.5, MU2, "mono"); const a_ = T(v, g2.t, 12, WH, "b"); a_.lineLimit = 1; a_.minimumScaleFactor = 0.7; T(v, dia(g2.at) + " · " + hora(g2.at), 9.5, MU); }
        if (tr.hotel) { w.addSpacer(8); const hr_ = w.addStack(); hr_.layoutVertically(); hr_.setPadding(0, 6, 0, 6); linkRow(hr_, "pin", tr.hotel, "hospedagem · abrir no Mapas", mapsLink(tr.hotel + (tr.b ? ", " + tr.b.n : ""))); } }
      else T(w, "Cadastre a viagem em Gigs › Logística", 12, MU);
      staleNote(); return w;
    }
    if (f === "large") { // GRANDE de noturno, constelação, jog e tarefas: arte grande + informação + bloco extra
      w.setPadding(13, 15, 12, 12); const G_ = 150, top = w.addStack(); top.centerAlignContent();
      const L = top.addStack(); L.layoutVertically(); L.size = new Size(W - 27 - G_ - 4, G_); hd(L); L.addSpacer(); if (LK === "not" || LK === "jog") info(L, true); if (LK === "con") { bl(L, String(gs.length), gs.length === 1 ? "GIG NO CÉU" : "GIGS NO CÉU", 44); const cs_ = {}; gs.forEach(x => cs_[x.ge.n] = 1); T(L, Object.keys(cs_).length + " cidades · próxima " + (gs[0] ? gs[0].ge.n + " em " + dleft(gs[0].at) + "d" : "—"), 10, MU); } if (LK === "tar") { const n_ = (c.tasks || []).length; bl(L, String(n_), n_ === 1 ? "PENDENTE" : "PENDENTES", 44); }
      if (LK === "tar") { L.addSpacer(2); T(L, (c.tdn || 0) + " feita" + (c.tdn === 1 ? "" : "s") + " hoje" + (c.late ? " · " + c.late + " atrasada" + (c.late > 1 ? "s" : "") : ""), 10.5, c.late ? RED : MU); }
      L.addSpacer(); top.addSpacer(); const ai = top.addImage(art(G_)); ai.imageSize = new Size(G_, G_);
      w.addSpacer(10);
      const sec = (ic, t) => { const h_ = w.addStack(); h_.centerAlignContent(); h_.spacing = 5; const i_ = h_.addImage(icon(ic, 9, 0.6)); i_.imageSize = new Size(9, 9); T(h_, t, 8.5, MU, "mono"); w.addSpacer(5); };
      if (LK === "not") { if (g && s) { sec("clock", "A NOITE"); const bi = w.addImage(setBar(g, W - 27, 30, c.ac)); bi.imageSize = new Size(W - 27, 30); w.addSpacer(8); const pl = placeOf(g), ct = contactOf({ cts: c.cts || [] }, g.who), lr = w.addStack(); lr.spacing = 8; if (pl) { const x = lr.addStack(); x.layoutVertically(); x.size = new Size((W - 35) / 2, 0); linkRow(x, "pin", pl.split(",")[0], "abrir no Mapas", mapsLink(pl)); } if (ct && ct.phone) { const x = lr.addStack(); x.layoutVertically(); x.size = new Size((W - 35) / 2, 0); linkRow(x, "chat", ct.name.split(" ")[0], "WhatsApp", waLink(ct.phone)); } } else T(w, "Sem gig marcada", 12, MU); }
      else if (LK === "con") { const st = w.addImage(statStrip(c, W - 27, 30)); st.imageSize = new Size(W - 27, 30); w.addSpacer(8); sec("pin", "A TURNÊ"); gs.slice(0, 4).forEach(x => { mg(w, x, 11.5); w.addSpacer(4); }); if (!gs.length) T(w, "Crie gigs com cidade no app", 11.5, MU); }
      else if (LK === "jog") { sec("cal", "PRÓXIMAS GIGS"); c.gigs.slice(0, 4).forEach(x => { mg(w, x, 11.5); w.addSpacer(4); }); if (!c.gigs.length) T(w, "Crie a próxima gig no app", 11.5, MU); }
      else { sec("check", "PRA FAZER HOJE"); const tk = (c.tasks || []).slice(0, 10), half = Math.ceil(tk.length / 2), cols = w.addStack(); cols.spacing = 10; [tk.slice(0, half), tk.slice(half)].forEach(list => { const col = cols.addStack(); col.layoutVertically(); col.size = new Size((W - 37) / 2, 0); list.forEach(t => { taskRow(col, t, 10.5); col.addSpacer(4); }); }); if (!tk.length) T(w, "Dia livre, nada pendente", 12, MU); }
      w.addSpacer(); if (LK !== "tar") { chips2(w, c, 3); }
      staleNote(); return w;
    }
    if (LK === "sem") {
      const cs = cues();
      if (f === "small") {
        // pequeno: waveform alta, uma linha com a gig da semana (ou a próxima) e os selos do dia embaixo
        w.setPadding(11, 11, 10, 11); hd(w); w.addSpacer(4);
        const ww = W - 22, wh = cs.length > 1 ? 86 : 92, im = w.addImage(rectWave(c, ww, wh, { noNext: true, fill: true })); // waveform grande, preenche o quadrado im.imageSize = new Size(ww, wh); w.addSpacer(5);
        if (cs.length) cs.slice(0, 2).forEach((x, i) => { cueRow(w, x, i, 9.5); w.addSpacer(2); });
        else if (c.next) { const a = T(w, c.next.t, 10.5, WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.7; if (c.next.ge) { const x = T(w, "próxima · " + semana(c.next.at) + " " + dia(c.next.at) + " · " + c.next.ge.n, 8.5, MU); x.lineLimit = 1; x.minimumScaleFactor = 0.75; } }
        else T(w, "Semana livre", 10, MU);

      }
      else { w.setPadding(11, 14, 10, 14); const top = w.addStack(); top.centerAlignContent(); hd(top); w.addSpacer(4); const ww = W - 28, hh = cs.length > 1 ? H - 66 : H - 52, im = w.addImage(rectWave(c, ww, hh)); im.imageSize = new Size(ww, hh); w.addSpacer(4); const r = w.addStack(); r.spacing = 14; if (cs.length) cs.slice(0, 2).forEach((x, i) => { const col = r.addStack(); col.size = new Size((ww - 14) / 2, 0); cueRow(col, x, i, 10.5); }); else { const x = T(r, c.next ? "Nada nesta semana · próxima: " + c.next.t + " em " + dleft(c.next.at) + " dias" : "Semana livre", 10.5, MU); x.lineLimit = 1; x.minimumScaleFactor = 0.7; } w.addSpacer(); }
      staleNote(); return w;
    }
    if (LK === "can") {
      if (f === "small") { w.setPadding(11, 11, 10, 11); hd(w); w.addSpacer(); const ww = W - 22, z = ww / 160, im = w.addImage(rectStub(c, z)); im.imageSize = new Size(ww, 72 * z); w.addSpacer(); if (tr) { const bd = tripBoard(tr), ms = bd - new Date(); const r = w.addStack(); r.centerAlignContent(); r.spacing = 4; T(r, ms > 0 && ms < 864e5 ? "EMB. EM" : "EMB.", 7.5, MU2, "mono"); if (ms > 0 && ms < 864e5) { const d = r.addDate(bd); d.applyTimerStyle(); d.font = Font.boldMonospacedSystemFont(11); d.textColor = AC; d.lineLimit = 1; } else { const x = T(r, semana(tr.at) + " " + dia(tr.at) + " · " + hm(bd), 10.5, AC, "mono"); x.lineLimit = 1; x.minimumScaleFactor = 0.7; } } }
      else { w.setPadding(8, 8, 8, 8); const z = Math.min((W - 16) / 160, (H - 16) / 72), s_ = w.addStack(); s_.addSpacer(); const im = s_.addImage(rectStub(c, z)); im.imageSize = new Size(160 * z, 72 * z); s_.addSpacer(); }
      staleNote(); return w;
    }
    if (f === "small") {
      w.setPadding(10, 11, 9, 11); hd(w); w.addSpacer(3);
      const A = LK === "not" || LK === "jog" ? H - 96 : H - 74, s_ = w.addStack(); s_.addSpacer(); const im = s_.addImage(art(A)); im.imageSize = new Size(A, A); s_.addSpacer();
      w.addSpacer(2); info(w, false); w.addSpacer();
    } else {
      const G = H - 12; w.setPadding(6, 15, 6, 8);
      const row = w.addStack(); row.centerAlignContent();
      const L = row.addStack(); L.layoutVertically(); L.size = new Size(W - 23 - G - 6, G - 6); L.addSpacer(4);
      hd(L); L.addSpacer(); info(L, true); L.addSpacer();
      row.addSpacer(); const im = row.addImage(art(G)); im.imageSize = new Size(G, G);
    }
    staleNote(); return w;
  }
  if (isSetP(prm)) {
    const g = setGig(c), s = setState(g), cc = g ? Object.assign({}, c, { next: g }) : c;
    w.url = APP + "#gigs";
    if (s && !s.live && s.ms > 864e5) w.refreshAfterDate = new Date(Math.min(Date.now() + 15 * 60e3, s.a.getTime() - 864e5 + 5e3));
    if (!g) return emptyX("clock", "HORA DO SET", "Sem gig marcada", "Crie a próxima gig no app e o relógio do set aparece aqui.");
    if (!s) return emptyX("clock", "HORA DO SET", g.t, "Coloque o horário do set na gig pra ligar a contagem.");
    const place = placeOf(g), badgeT = s.live ? "NO AR" : xBadge(g.at);
    if (f === "small") {
      w.setPadding(11, 12, 10, 11);
      xHead(w, "clock", "HORA DO SET", badgeT); w.addSpacer(4);
      const top = w.addStack(); top.centerAlignContent();
      const L = top.addStack(); L.layoutVertically(); { const a = T(L, hm(s.a), 28, WH, "h"); a.lineLimit = 1; a.minimumScaleFactor = 0.6; } L.addSpacer(1); { const x = T(L, (s.night ? "☾" : "☀") + " ATÉ " + hm(s.e).toUpperCase(), 8.5, AC, "mono"); x.lineLimit = 1; }
      top.addSpacer(4); const im = top.addImage(circCity(cc, 52, true)); im.imageSize = new Size(52, 52);
      w.addSpacer(6); setCount(w, s, 13); w.addSpacer(4);
      const a = T(w, g.t, 12, WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.7;
      if (place) { w.addSpacer(1); rowIcon(w, "pin", place.split(",")[0], 8.5); }
      w.addSpacer();
    } else if (f === "medium") {
      const G = H - 14; w.setPadding(11, 15, 10, 8);
      const row = w.addStack(); row.centerAlignContent();
      const L = row.addStack(); L.layoutVertically(); L.size = new Size(W - 23 - G - 6, G - 4);
      xHead(L, "clock", "HORA DO SET", badgeT); L.addSpacer(5);
      sunMoon(L, s, 34); L.addSpacer(3); setCount(L, s, 14);
      L.addSpacer(5); { const bw = W - 23 - G - 6, bi = L.addImage(setBar(g, bw, 26, c.ac)); bi.imageSize = new Size(bw, 26); }
      L.addSpacer();
      const a = T(L, g.t, 13, WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.7; L.addSpacer(2);
      const d_ = L.addStack(); d_.centerAlignContent(); d_.spacing = 8; rowIcon(d_, "cal", semana(g.at) + ", " + dia(g.at), 9); if (place) rowIcon(d_, "pin", place.split(",")[0], 9);
      row.addSpacer(); const im = row.addImage(circCity(cc, G, true)); im.imageSize = new Size(G, G);
    } else {
      const G = 150, ct = contactOf({ cts: c.cts || [] }, g.who); w.setPadding(14, 15, 12, 10);
      const top = w.addStack(); top.centerAlignContent();
      const L = top.addStack(); L.layoutVertically(); L.size = new Size(W - 25 - G - 4, G);
      xHead(L, "clock", "HORA DO SET", badgeT); L.addSpacer();
      sunMoon(L, s, 40); L.addSpacer(4); setCount(L, s, 16); L.addSpacer(6);
      const a = T(L, g.t, 15, WH, "b"); a.lineLimit = 2; a.minimumScaleFactor = 0.7; L.addSpacer(2);
      rowIcon(L, "cal", semana(g.at) + ", " + dia(g.at) + (g.ge ? " · " + g.ge.n : ""), 9.5); L.addSpacer();
      top.addSpacer(); const im = top.addImage(circCity(cc, G, true)); im.imageSize = new Size(G, G);
      w.addSpacer(8);
      const hb = w.addStack(); hb.centerAlignContent(); hb.spacing = 5; const hi = hb.addImage(icon("clock", 9, 0.6)); hi.imageSize = new Size(9, 9); T(hb, "A NOITE", 8.5, MU, "mono");
      w.addSpacer(3); const bi = w.addImage(setBar(g, W - 25, 30, c.ac)); bi.imageSize = new Size(W - 25, 30);
      w.addSpacer(8);
      const lr = w.addStack(); lr.spacing = 8;
      if (place) { const x = lr.addStack(); x.layoutVertically(); x.size = new Size((W - 33) / 2, 0); linkRow(x, "pin", place.split(",")[0], "abrir no Mapas", mapsLink(place)); }
      if (ct && ct.phone) { const x = lr.addStack(); x.layoutVertically(); x.size = new Size((W - 33) / 2, 0); linkRow(x, "chat", ct.name.split(" ")[0], "WhatsApp", waLink(ct.phone)); }
      else if (g.who) { const x = lr.addStack(); x.layoutVertically(); x.size = new Size((W - 33) / 2, 0); linkRow(x, "user", g.who, "contratante", APP + "#negocios"); }
      w.addSpacer(8);
      const items = prepItems(c, g), hc = w.addStack(); hc.centerAlignContent(); hc.spacing = 4; const ci = hc.addImage(icon("check", 9, 0.7)); ci.imageSize = new Size(9, 9); T(hc, "PRA LEVAR", 8.5, MU, "mono");
      w.addSpacer(4);
      const it = items.slice(0, 6), half = Math.ceil(it.length / 2), cols = w.addStack(); cols.spacing = 10;
      [it.slice(0, half), it.slice(half)].forEach(list => { const col = cols.addStack(); col.layoutVertically(); col.size = new Size((W - 35) / 2, 0); list.forEach(x => { const r = col.addStack(); r.centerAlignContent(); r.spacing = 5; r.url = APP + "#tarefas"; const i = r.addImage(icon("box", 9.5, 0.75)); i.imageSize = new Size(9.5, 9.5); const t = T(r, x, 10, WH); t.lineLimit = 1; t.minimumScaleFactor = 0.75; col.addSpacer(3); }); });
      w.addSpacer();
      if (g.val) { const fr = w.addStack(); chip(fr, "cash", "cachê " + brl(g.val), false); }
    }
    staleNote(); return w;
  }
  const ticketN = g => { let h = 7; String(g.id || g.at || "").split("").forEach(ch => { h = (h * 31 + ch.charCodeAt(0)) >>> 0; }); return "Nº " + String(h % 10000).padStart(4, "0"); };
  const dayBlock = (st, at, fs) => { const d = pd(at), r = st.addStack(); r.bottomAlignContent(); r.spacing = 5; T(r, String(d.getDate()), fs, WH, "h"); const v = r.addStack(); v.layoutVertically(); T(v, MES[d.getMonth()].toUpperCase(), fs * 0.3, AC, "mono"); T(v, DIAS[d.getDay()].toUpperCase(), fs * 0.3, MU2, "mono"); v.addSpacer(fs * 0.14); return r; };
  const cityBig = (st, g, fs, lines, wpt) => { const tx = (g.ge ? g.ge.n : (g.loc || g.t).split(",").pop().trim()).toUpperCase(), ln = (lines || 1) > 1 ? Math.max.apply(null, tx.split(" ").map(x => x.length)) : tx.length, f_ = Math.min(fs, (wpt || 999) / (Math.max(1, ln) * 0.7)); const a = T(st, tx, f_, WH, "h"); a.lineLimit = lines || 1; a.minimumScaleFactor = 0.6; return a; };
  const miniGig = (st, g, fs) => { const r = st.addStack(); r.centerAlignContent(); r.spacing = 7; const b = r.addStack(); b.setPadding(2, 6, 2, 6); b.cornerRadius = 6; b.backgroundColor = wc(0.1); b.borderWidth = 1; b.borderColor = wc(0.2); T(b, dleft(g.at) + "d", fs - 2, WH, "mono"); const v = r.addStack(); v.layoutVertically(); const a = T(v, g.t, fs, WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.75; const x = T(v, dia(g.at) + " · " + hora(g.at) + (g.ge ? " · " + g.ge.n : ""), fs - 2.5, MU); x.lineLimit = 1; r.addSpacer(); return r; };
  /* ===== PÔSTER DA PRÓXIMA GIG (Parameter poster): ingresso com canhoto ===== */
  if (/poster/.test(prm)) {
    const g = c.next; w.url = APP + "#gigs";
    if (!g) return emptyX("radar", "PRÓXIMA GIG", "Sem gig marcada", "Crie a próxima gig no app e o ingresso aparece aqui.");
    const s = setState(g), place = placeOf(g), n = dleft(g.at), tn = ticketN(g);
    const setTxt = s ? hm(s.a) + (g.end ? "–" + hm(s.e) : "") : "—";
    if (f === "small") {
      w.setPadding(11, 12, 9, 12);
      xHead(w, "radar", "INGRESSO", xBadge(g.at)); w.addSpacer(5);
      cityBig(w, g, 21, 1, W - 24); const a = T(w, g.t, 11, MU, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.7;
      w.addSpacer(4);
      const r = w.addStack(); r.bottomAlignContent(); r.spacing = 8; dayBlock(r, g.at, 26); r.addSpacer(); cell(r, "SET", setTxt, 11);
      w.addSpacer();
      const pf = w.addImage(perf(W - 24, false)); pf.imageSize = new Size(W - 24, 10); w.addSpacer(3);
      const b = w.addStack(); b.centerAlignContent(); b.spacing = 6; const bi = b.addImage(barcode(tn + g.t, W - 24 - 50, 13)); bi.imageSize = new Size(W - 24 - 50, 13); T(b, tn, 7, MU2, "mono");
    } else if (f === "medium") {
      w.setPadding(12, 14, 11, 10);
      const row = w.addStack();
      const M = row.addStack(); M.layoutVertically(); M.size = new Size(W - 24 - 92 - 10, H - 23);
      xHead(M, "radar", "INGRESSO · PRÓXIMA GIG"); M.addSpacer(5);
      cityBig(M, g, 26, 1, W - 24 - 92 - 10); const a = T(M, g.t, 12.5, WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.7;
      M.addSpacer();
      const r = M.addStack(); r.bottomAlignContent(); r.spacing = 12; dayBlock(r, g.at, 32); cell(r, "SET", setTxt, 12); if (place) cell(r, "CASA", place.split(",")[0], 12);
      const pf = row.addImage(perf(H - 23, true)); pf.imageSize = new Size(10, H - 23);
      const Sx = row.addStack(); Sx.layoutVertically(); Sx.size = new Size(92, H - 23); Sx.setPadding(7, 6, 0, 0);
      T(Sx, n === 0 ? "É" : "FALTAM", 7, MU2, "mono");
      const nb = T(Sx, n === 0 ? "HOJE" : n === 1 ? "1" : String(n), n === 0 ? 22 : 30, WH, "h"); nb.lineLimit = 1; nb.minimumScaleFactor = 0.5;
      if (n > 0) T(Sx, n === 1 ? "DIA" : "DIAS", 9, AC, "mono");
      Sx.addSpacer();
      const bi = Sx.addImage(barcode(tn + g.t, 78, 22)); bi.imageSize = new Size(78, 22); Sx.addSpacer(2); T(Sx, tn, 7, MU2, "mono");
    } else {
      const G = 140; w.setPadding(14, 15, 12, 12);
      xHead(w, "radar", "INGRESSO · PRÓXIMA GIG", xBadge(g.at)); w.addSpacer(4);
      const top = w.addStack(); top.centerAlignContent();
      const L = top.addStack(); L.layoutVertically(); L.size = new Size(W - 27 - G - 4, G);
      L.addSpacer(); cityBig(L, g, 32, 2, W - 27 - 140 - 4); L.addSpacer(2);
      const a = T(L, g.t, 15, WH, "b"); a.lineLimit = 2; a.minimumScaleFactor = 0.7; L.addSpacer(8);
      dayBlock(L, g.at, 34); L.addSpacer();
      top.addSpacer(); const im = top.addImage(circCity(c, G, true)); im.imageSize = new Size(G, G);
      w.addSpacer();
      const pf = w.addImage(perf(W - 27, false)); pf.imageSize = new Size(W - 27, 10); w.addSpacer(8);
      const r1 = w.addStack(); r1.spacing = 14;
      cell(r1, "QUANDO", semana(g.at) + ", " + dia(g.at), 12.5); cell(r1, "SET", setTxt, 12.5); cell(r1, "FALTAM", n === 0 ? "HOJE" : n + (n === 1 ? " dia" : " dias"), 12.5, AC);
      if (place) { w.addSpacer(7); const r2 = w.addStack(); cell(r2, "CASA", place, 12.5); }
      if (g.who || c.me) { w.addSpacer(7); const r3 = w.addStack(); r3.spacing = 14; if (c.me) cell(r3, "LINE-UP", c.me.toUpperCase(), 12.5); if (g.who) cell(r3, "CONTRATANTE", g.who, 12.5); }
      w.addSpacer(10);
      const bi = w.addImage(barcode(tn + g.t, W - 27, 24)); bi.imageSize = new Size(W - 27, 24); w.addSpacer(3);
      const ft = w.addStack(); T(ft, tn, 7.5, MU2, "mono"); ft.addSpacer(); T(ft, "VOLTA AOS PALCOS", 7.5, MU2, "mono");
    }
    staleNote(); return w;
  }
  /* ===== LOGÍSTICA DA VIAGEM (Parameter viagem): PASSAGEM AÉREA ===== */
  if (/viagem/.test(prm)) {
    const tr = c.trip; w.url = APP + "#gigs";
    if (!tr) return emptyX("pin", "LOGÍSTICA", "Sem viagem marcada", "Cadastre em Gigs › Logística e a passagem aparece aqui.");
    const bd = tripBoard(tr), ms = bd - new Date(), A = iata(tr.from, tr.a), B = iata(tr.to, tr.b), air = (tr.air || (tr.kind && tr.kind !== "Avião" ? tr.kind : "") || "VOLTA AOS PALCOS").toUpperCase();
    const cA = ((tr.a ? tr.a.n : tr.from) || "").toUpperCase(), cB = ((tr.b ? tr.b.n : tr.to) || "").toUpperCase(), dep = pd(tr.at), k_ = km(tr.a, tr.b);
    const arr = k_ ? new Date(dep.getTime() + Math.round((k_ / 780 + 0.55) * 60 / 5) * 5 * 6e4) : null, pax = (c.me || "").toUpperCase(), seed = hashS((tr.code || "") + A + B + tr.at);
    const gigOf = () => (tr.gig && c.gigs.filter(g => g.id === tr.gig)[0]) || c.gigs.filter(g => g.at >= tr.at.slice(0, 16)).sort((a, b) => a.at < b.at ? -1 : 1)[0] || null;
    if (ms > 864e5) w.refreshAfterDate = new Date(Math.min(Date.now() + 15 * 60e3, bd.getTime() - 864e5 + 5e3));
    const fld = (st, k, v, fs, col, wpt) => { const s2 = st.addStack(); s2.layoutVertically(); if (wpt) s2.size = new Size(wpt, 0); const a = T(s2, k, 6.3, MU2, "mono"); a.lineLimit = 1; const x = T(s2, v || "—", fs, col || WH, "mono"); x.lineLimit = 1; x.minimumScaleFactor = 0.6; return s2; };
    const hdr = (st, small) => { const h = st.addStack(); h.centerAlignContent(); h.spacing = 5; const i = h.addImage(planeIc(10, 1, c.ac)); i.imageSize = new Size(10, 10); const a = T(h, air, small ? 8 : 9, WH, "mono"); a.lineLimit = 1; a.minimumScaleFactor = 0.7; h.addSpacer(); T(h, small ? xBadge(tr.at) : "CARTÃO DE EMBARQUE", 6.5, small ? AC : MU, "mono"); return h; };
    const codes = (st, fs, wpt) => { const r = st.addStack(); r.centerAlignContent(); const a = T(r, A, fs, WH, "mono"); a.lineLimit = 1; const lw = Math.max(30, wpt - fs * 0.62 * 3 * 2 - 10); r.addSpacer(); const im = r.addImage(routeLine(lw, fs * 0.85, c.ac)); im.imageSize = new Size(lw, fs * 0.85); r.addSpacer(); const b = T(r, B, fs, WH, "mono"); b.lineLimit = 1; return r; };
    const cities = (st, fs, times) => { const r = st.addStack(); const a = T(r, cA + (times ? " · " + hm(dep) : ""), fs, MU, "mono"); a.lineLimit = 1; a.minimumScaleFactor = 0.6; r.addSpacer(); const b = T(r, (times && arr ? "~" + hm(arr) + " · " : "") + cB, fs, MU, "mono"); b.rightAlignText(); b.lineLimit = 1; b.minimumScaleFactor = 0.6; return r; };
    const countLn = (st, fs) => { const r = st.addStack(); r.centerAlignContent(); r.spacing = 5; T(r, ms > 0 && ms < 864e5 ? "EMBARQUE EM" : ms > 0 ? "FALTAM" : "EMBARQUE", fs * 0.62, MU2, "mono"); if (ms > 0 && ms < 864e5) { const d = r.addDate(bd); d.applyTimerStyle(); d.font = Font.boldMonospacedSystemFont(fs); d.textColor = AC; d.lineLimit = 1; } else { const x = T(r, ms > 0 ? dhm(ms) : hm(bd), fs, AC, "mono"); x.lineLimit = 1; } return r; };
    const CW = W - 8, CH = H - 8; w.setPadding(4, 4, 4, 4);
    const card = w.addStack(); card.size = new Size(CW, CH);
    if (f === "small") {
      const PY = CH - 40; card.layoutVertically();
      card.backgroundImage = passArt(CW, CH, { py: PY, head: 20, mainH: PY, ac: c.ac, seed, micro: false });
      const top = card.addStack(); top.layoutVertically(); top.size = new Size(CW, PY); top.setPadding(5, 10, 6, 10);
      hdr(top, true); top.addSpacer(7); codes(top, 21, CW - 20); top.addSpacer(1); cities(top, 6.8, false); top.addSpacer();
      const g_ = top.addStack(); fld(g_, "PORTÃO", tr.gate, 11.5); g_.addSpacer(); fld(g_, "ASSENTO", tr.seat, 11.5); g_.addSpacer(); fld(g_, "EMB.", hm(bd), 11.5);
      const bot = card.addStack(); bot.layoutVertically(); bot.size = new Size(CW, CH - PY); bot.setPadding(6, 10, 5, 10);
      const bi = bot.addImage(barcode((tr.code || "") + A + B, CW - 20, 12)); bi.imageSize = new Size(CW - 20, 12); bot.addSpacer(3); countLn(bot, 10.5);
    } else if (f === "medium") {
      const SW = 96, PX = CW - SW;
      card.backgroundImage = passArt(CW, CH, { px: PX, head: 22, mainW: PX, ac: c.ac, seed, holo: [PX + SW - 15, CH * 0.5, 8] });
      const M = card.addStack(); M.layoutVertically(); M.size = new Size(PX, CH); M.setPadding(6, 12, 13, 10);
      hdr(M, false); M.addSpacer(8); codes(M, 26, PX - 22); M.addSpacer(1); cities(M, 7, true);
      M.addSpacer();
      const g_ = M.addStack(); g_.spacing = 9; fld(g_, "PASSAGEIRO", pax, 9.5); fld(g_, "VOO", tr.flight, 9.5); fld(g_, "DATA", dia(tr.at).toUpperCase(), 9.5);
      M.addSpacer(4);
      const g2 = M.addStack(); g2.spacing = 9; fld(g2, "EMBARQUE", hm(bd), 11.5, AC); fld(g2, "PORTÃO", tr.gate, 11.5); fld(g2, "ASSENTO", tr.seat, 11.5); fld(g2, "TERMINAL", tr.term, 11.5);
      const S_ = card.addStack(); S_.layoutVertically(); S_.size = new Size(SW, CH); S_.setPadding(8, 10, 8, 8);
      T(S_, "ASSENTO", 6.3, MU2, "mono"); { const b = S_.addStack(); b.setPadding(1, 6, 1, 6); b.cornerRadius = 5; b.borderWidth = 1; b.borderColor = wc(0.5); b.backgroundColor = wc(0.08); const x = T(b, tr.seat || "—", 17, WH, "mono"); x.lineLimit = 1; }
      S_.addSpacer(5);
      { const a = S_.addImage(aztec(44, seed)); a.imageSize = new Size(44, 44); }
      S_.addSpacer(3); const cd = T(S_, tr.code || "—", 8.5, WH, "mono"); cd.lineLimit = 1; cd.minimumScaleFactor = 0.6;
      S_.addSpacer();
      const nd = dleft(tr.at); const cl = T(S_, ms > 0 && ms < 864e5 ? "EMB. EM" : nd === 0 ? "HOJE" : nd + (nd === 1 ? " DIA" : " DIAS"), 7.5, AC, "mono"); cl.lineLimit = 1;
      if (ms > 0 && ms < 864e5) { const d = S_.addDate(bd); d.applyTimerStyle(); d.font = Font.boldMonospacedSystemFont(10); d.textColor = AC; d.lineLimit = 1; d.minimumScaleFactor = 0.6; }
    } else {
      const PY = Math.round(CH * 0.64); card.layoutVertically();
      card.backgroundImage = passArt(CW, CH, { py: PY, head: 26, mainH: PY, ac: c.ac, seed, holo: [CW - 28, PY + 28, 12] });
      const top = card.addStack(); top.layoutVertically(); top.size = new Size(CW, PY); top.setPadding(7, 14, 13, 14);
      hdr(top, false); top.addSpacer(10); codes(top, 34, CW - 28); top.addSpacer(2); cities(top, 8, true);
      top.addSpacer(); countLn(top, 13); top.addSpacer();
      const r1 = top.addStack(); r1.spacing = 10; fld(r1, "PASSAGEIRO", pax, 11, WH, (CW - 28) * 0.42); fld(r1, "VOO", tr.flight, 11); fld(r1, "DATA", semana(tr.at).toUpperCase() + " " + dia(tr.at).toUpperCase(), 11);
      top.addSpacer(6);
      const r2 = top.addStack(); r2.spacing = 10; fld(r2, "EMBARQUE", hm(bd), 14, AC); fld(r2, "PORTÃO", tr.gate, 14); fld(r2, "ASSENTO", tr.seat, 14); fld(r2, "TERMINAL", tr.term, 14);
      top.addSpacer(6);
      const r3 = top.addStack(); r3.spacing = 10; fld(r3, "CLASSE", (tr.cls || "").toUpperCase(), 10); fld(r3, "BAGAGEM", (tr.bag || "").toUpperCase(), 10); fld(r3, "LOCALIZADOR", tr.code, 10);
      const bot = card.addStack(); bot.size = new Size(CW, CH - PY); bot.setPadding(10, 14, 10, 14); bot.centerAlignContent(); bot.spacing = 12;
      { const az = CH - PY - 22; const a = bot.addImage(aztec(az, seed)); a.imageSize = new Size(az, az); }
      const info = bot.addStack(); info.layoutVertically(); const g2 = gigOf();
      T(info, "DEPOIS DO POUSO", 6.5, MU2, "mono"); info.addSpacer(2);
      if (g2) { const a = T(info, g2.t, 11.5, WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.7; const x = T(info, dia(g2.at) + " · " + hora(g2.at) + (g2.ge ? " · " + g2.ge.n : ""), 9, MU); x.lineLimit = 1; }
      else T(info, "Ligue a viagem a uma gig no app", 9.5, MU);
      if (tr.hotel) { info.addSpacer(5); const hr_ = info.addStack(); hr_.centerAlignContent(); hr_.spacing = 4; hr_.url = mapsLink(tr.hotel + (tr.b ? ", " + tr.b.n : "")); const i = hr_.addImage(icon("pin", 9, 0.8)); i.imageSize = new Size(9, 9); const t = T(hr_, tr.hotel, 9.5, WH, "b"); t.lineLimit = 1; t.minimumScaleFactor = 0.7; }
      info.addSpacer();
      const nxt = (c.trips || []).filter(t => t !== tr)[0]; if (nxt) { const x = T(info, "DEPOIS: " + iata(nxt.from, nxt.a) + " → " + iata(nxt.to, nxt.b) + " · " + dia(nxt.at).toUpperCase(), 7, MU2, "mono"); x.lineLimit = 1; }
      bot.addSpacer();
    }
    staleNote(); return w;
  }
  /* ===== DIA DE GIG (automático) ===== */
  if (c.gday && !/voo|cobrar|tarefa|contin|cidade|noite|poster|viagem/.test(prm) && !isSetP(prm)) {
    const gd = c.gday, g = gd.g, place = g.loc || (g.ge ? g.ge.n : ""), ct = gd.ct;
    w.url = APP + "#gigs";
    const hdr = st => { const h = st.addStack(); h.centerAlignContent(); h.spacing = 5; const i = h.addImage(icon("radar", 10, 1, c.ac)); i.imageSize = new Size(10, 10); T(h, gd.live ? "GIG ROLANDO" : "É HOJE", 9, AC, "mono"); };
    if (f === "small") {
      w.setPadding(12, 12, 11, 12); if (place) w.url = mapsLink(place);
      hdr(w); w.addSpacer(5);
      const a = T(w, g.t, 15, WH, "h"); a.lineLimit = 2; a.minimumScaleFactor = 0.7;
      w.addSpacer(); timerRow(w, g, gd.live, 13); w.addSpacer(4);
      if (place) rowIcon(w, "pin", place, 9);
      const hh = T(w, hora(g.at) + (g.end ? " até " + g.end : ""), 9, MU2, "mono"); hh.lineLimit = 1;
    } else if (f === "medium") {
      w.setPadding(12, 14, 11, 12);
      const row = w.addStack(); row.spacing = 10;
      const L = row.addStack(); L.layoutVertically(); L.size = new Size(W * 0.55, H - 23);
      hdr(L); L.addSpacer(4);
      const a = T(L, g.t, 16, WH, "h"); a.lineLimit = 1; a.minimumScaleFactor = 0.7;
      L.addSpacer(3); timerRow(L, g, gd.live, 12);
      L.addSpacer();
      if (place) { linkRow(L, "pin", place.split(",")[0], "abrir no Mapas", mapsLink(place)); L.addSpacer(4); }
      if (ct && ct.phone) linkRow(L, "chat", ct.name.split(" ")[0], "WhatsApp", waLink(ct.phone));
      else if (g.who) linkRow(L, "user", g.who, "sem telefone salvo", APP + "#negocios");
      const Rr = row.addStack(); Rr.layoutVertically();
      const h2 = Rr.addStack(); h2.spacing = 4; const hi = h2.addImage(icon("check", 9, 0.7)); hi.imageSize = new Size(9, 9); T(h2, "CHECKLIST", 8, MU, "mono");
      Rr.addSpacer(5);
      gd.items.slice(0, 5).forEach(x => { const r = Rr.addStack(); r.centerAlignContent(); r.spacing = 5; r.url = APP + "#tarefas"; const i = r.addImage(icon("box", 9, 0.75)); i.imageSize = new Size(9, 9); const t = T(r, x, 10, WH); t.lineLimit = 1; t.minimumScaleFactor = 0.8; Rr.addSpacer(3); });
      if (gd.items.length > 5) T(Rr, "+" + (gd.items.length - 5) + " no app", 8.5, MU2, "mono");
      Rr.addSpacer();
    } else {
      w.setPadding(14, 15, 13, 12);
      const top = w.addStack(); top.centerAlignContent();
      const TL = top.addStack(); TL.layoutVertically(); TL.size = new Size(W - 27 - 132, 0);
      hdr(TL); TL.addSpacer(5);
      const a = T(TL, g.t, 21, WH, "h"); a.lineLimit = 2; a.minimumScaleFactor = 0.7;
      TL.addSpacer(5); timerRow(TL, g, gd.live, 15);
      TL.addSpacer(3); const hh = T(TL, semana(g.at) + ", " + dia(g.at) + " · " + hora(g.at) + (g.end ? " até " + g.end : ""), 10, MU); hh.lineLimit = 1; hh.minimumScaleFactor = 0.8;
      top.addSpacer(); const gi = top.addImage(globeAny(c, img, 128, {})); gi.imageSize = new Size(128, 128);
      w.addSpacer(10);
      const lr = w.addStack(); lr.spacing = 8;
      if (place) { const x = lr.addStack(); x.layoutVertically(); x.size = new Size((W - 37) / 2, 0); linkRow(x, "pin", place.split(",")[0], "abrir no Mapas", mapsLink(place)); }
      if (ct && ct.phone) { const x = lr.addStack(); x.layoutVertically(); x.size = new Size((W - 37) / 2, 0); linkRow(x, "chat", ct.name.split(" ")[0], "WhatsApp", waLink(ct.phone)); }
      else if (g.who) { const x = lr.addStack(); x.layoutVertically(); x.size = new Size((W - 37) / 2, 0); linkRow(x, "user", g.who, "sem telefone salvo", APP + "#negocios"); }
      w.addSpacer(10);
      const h2 = w.addStack(); h2.spacing = 4; const hi = h2.addImage(icon("check", 9, 0.7)); hi.imageSize = new Size(9, 9); T(h2, "CHECKLIST DA NOITE", 8.5, MU, "mono");
      w.addSpacer(5);
      const items = gd.items.slice(0, 10), half = Math.ceil(items.length / 2), cols = w.addStack(); cols.spacing = 10;
      [items.slice(0, half), items.slice(half)].forEach(list => { const col = cols.addStack(); col.layoutVertically(); col.size = new Size((W - 39) / 2, 0); list.forEach(x => { const r = col.addStack(); r.centerAlignContent(); r.spacing = 5; r.url = APP + "#tarefas"; const i = r.addImage(icon("box", 10, 0.75)); i.imageSize = new Size(10, 10); const t = T(r, x, 10.5, WH); t.lineLimit = 1; t.minimumScaleFactor = 0.75; col.addSpacer(4); }); });
      w.addSpacer();
      if (g.val) { const fr = w.addStack(); chip(fr, "cash", "cachê " + brl(g.val), false); }
    }
    return w;
  }
  /* ===== COBRAR E RETORNAR (Parameter cobrar) ===== */
  if (/cobrar/.test(prm)) {
    const n1 = c.owe.length, n2 = c.ret.length, tot = c.owe.reduce((a, o) => a + o.falta, 0);
    const first = c.owe[0] ? waLink(c.owe[0].ct && c.owe[0].ct.phone, cobrarText(c.owe[0], c)) : c.ret[0] ? waLink(c.ret[0].phone) : APP + "#negocios";
    w.url = first;
    const hdr = st => { const h = st.addStack(); h.centerAlignContent(); h.spacing = 5; const i = h.addImage(icon("cash", 10, 1, c.ac)); i.imageSize = new Size(10, 10); T(h, f === "small" ? "COBRAR" : "COBRAR E RETORNAR", 8.5, MU, "mono"); h.addSpacer(); if (tot) T(h, brl(tot), 9.5, RED, "b"); };
    if (f === "small") {
      w.setPadding(12, 12, 11, 12); hdr(w); w.addSpacer();
      if (!n1 && !n2) { T(w, "Tudo em dia ✓", 15, WH, "h"); T(w, "Nada pra cobrar nem retornar", 9.5, MU); }
      else { T(w, String(n1 + n2), 34, WH, "h"); T(w, (n1 ? n1 + " cobrança" + (n1 > 1 ? "s" : "") : "") + (n1 && n2 ? " · " : "") + (n2 ? n2 + " retorno" + (n2 > 1 ? "s" : "") : ""), 10, MU); w.addSpacer(3); const t = T(w, "Toque: " + (c.owe[0] ? (c.owe[0].p.who || "cobrar") : c.ret[0].name), 9, AC, "mono"); t.lineLimit = 1; }
      w.addSpacer();
      return w;
    }
    w.setPadding(13, 14, 12, 14); hdr(w); w.addSpacer(7);
    const max = f === "large" ? 8 : 3; let k = 0;
    if (!n1 && !n2) { w.addSpacer(); T(w, "Tudo em dia ✓", 18, WH, "h"); w.addSpacer(2); T(w, "Nenhum cachê atrasado e ninguém pra retornar hoje.", 10.5, MU); w.addSpacer(); return w; }
    c.owe.forEach(o => { if (k >= max) return; k++; linkRow(w, "cash", (o.p.who || o.p.title || "Cachê") + " · " + brl(o.falta), (o.p.title || "") + " · " + o.days + (o.days === 1 ? " dia" : " dias") + " atrasado" + (o.ct && o.ct.phone ? "" : " · sem telefone"), waLink(o.ct && o.ct.phone, cobrarText(o, c)), true); w.addSpacer(5); });
    c.ret.forEach(x => { if (k >= max) return; k++; linkRow(w, "user", x.name, (x.role ? x.role + " · " : "") + (x.next < today() ? "retorno atrasado" : "retornar hoje") + (x.phone ? "" : " · sem telefone"), x.phone ? waLink(x.phone) : APP + "#negocios"); w.addSpacer(5); });
    const rest = n1 + n2 - k; w.addSpacer(); if (rest > 0) T(w, "+" + rest + " no app", 8.5, MU2, "mono");
    if (f === "large" && c.pix) { w.addSpacer(3); const pp = T(w, "Pix na mensagem: " + c.pix, 8.5, MU2, "mono"); pp.lineLimit = 1; }
    return w;
  }
  /* ===== mesmos 4 zooms da Tela Bloqueada, em tamanho grande: Parameter continente · cidade · voo (grande) ===== */
  const zHead = (st, ic, label, badgeT) => { const hh = st.addStack(); hh.centerAlignContent(); hh.spacing = 4; const hi = hh.addImage(icon(ic, 9, 0.95, c.ac)); hi.imageSize = new Size(9, 9); { const lb_ = T(hh, label, 8, MU, "mono"); lb_.lineLimit = 1; lb_.minimumScaleFactor = 0.6; } if (badgeT) { hh.addSpacer(4); const b_ = hh.addStack(); b_.setPadding(1, 5, 1, 5); b_.cornerRadius = 5; b_.borderWidth = 1; b_.borderColor = new Color(c.ac, 0.9); b_.backgroundColor = new Color(c.ac, 0.15); T(b_, badgeT, 8, new Color(c.ac), "mono"); } return hh; };
  const dBadge = at => { const n = dleft(at); return n === 0 ? "HOJE" : n === 1 ? "AMANHÃ" : n + "D"; };
  const contGigs = () => { const g0 = c.next && c.next.ge; return g0 ? c.gigs.filter(g => g.ge && gcDist(g.ge, g0) < 30 * RAD) : c.gigs.slice(); };
  const contName = () => { const g = c.next && c.next.ge; if (!g) return "SEU RADAR"; const la = g.la, lo = g.lo; return lo < -30 ? (la > 13 ? "AMÉRICA DO NORTE" : "AMÉRICA DO SUL") : lo < 60 ? (la > 35 ? "EUROPA" : "ÁFRICA") : la < -10 ? "OCEANIA" : "ÁSIA"; };
  const placeLine = g => g ? (g.addr || g.loc || (g.ge ? g.ge.n : "")) : "";
  const bigLine = (st, big, unit, fs) => { const r = st.addStack(); r.bottomAlignContent(); r.spacing = 5; const a = T(r, big, fs, WH, "h"); a.lineLimit = 1; a.minimumScaleFactor = 0.5; if (unit) { const v = r.addStack(); v.layoutVertically(); T(v, unit, fs * 0.27, new Color(c.ac), "mono"); v.addSpacer(fs * 0.12); } return r; };
  const setLine = g => { if (!g || g.at.length < 16) return { big: "—", unit: "" }; const h_ = pd(g.at).getHours(); return { big: hora(g.at), unit: h_ >= 18 || h_ < 6 ? "DE NOITE" : "DE DIA" }; };
  const gigRow = (st, g, fs) => { const r = st.addStack(); r.centerAlignContent(); r.spacing = 7; const b = r.addStack(); b.setPadding(2, 6, 2, 6); b.cornerRadius = 6; b.backgroundColor = wc(0.1); b.borderWidth = 1; b.borderColor = wc(0.2); T(b, dleft(g.at) + "d", fs - 2, WH, "mono"); const v = r.addStack(); v.layoutVertically(); const a = T(v, g.t, fs, WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.75; const x = T(v, dia(g.at) + (g.ge ? " · " + g.ge.n : ""), fs - 2.5, MU); x.lineLimit = 1; r.addSpacer(); return r; };
  const ZP = /contin/.test(prm) ? "cont" : /cidade|noite/.test(prm) ? "cid" : /voo/.test(prm) && f === "large" ? "voo" : "";
  if (ZP) {
    const nx = c.next, tr = c.trip, dial = sz => ZP === "cont" ? circCont(c, sz, true) : ZP === "cid" ? circCity(c, sz, true) : (tr ? flightDial(c, tr, sz, true) : circCont(c, sz, true));
    const label = ZP === "cont" ? contName() : ZP === "cid" ? (nx && nx.ge ? nx.ge.n.toUpperCase() : "A CIDADE DA GIG") : "PRÓXIMO VOO", icn = ZP === "cid" ? "pin" : "radar";
    const CG = contGigs();
    const info = (L, fs, rich) => {
      if (ZP === "cont") {
        if (!c.gigs.length) { T(L, "Sem gig no radar", fs * 0.9, WH, "b"); return; }
        bigLine(L, String(CG.length), CG.length === 1 ? "GIG AQUI" : "GIGS AQUI", fs * 2.4); L.addSpacer(3);
        if (c.gigs.length > CG.length) { const o = T(L, "+" + (c.gigs.length - CG.length) + " em outros lugares", fs * 0.72, MU); o.lineLimit = 1; }
        if (!rich && nx) { L.addSpacer(3); const a = T(L, "Próxima: " + nx.t, fs * 0.8, WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.75; rowIcon(L, "cal", dia(nx.at) + (nx.ge ? " · " + nx.ge.n : ""), 9); }
      } else if (ZP === "cid") {
        if (!nx) { T(L, "Sem gig marcada", fs * 0.9, WH, "b"); return; }
        const sl = setLine(nx); bigLine(L, sl.big, sl.unit, fs * 2.2); L.addSpacer(3);
        const a = T(L, nx.t, fs, WH, "b"); a.lineLimit = rich ? 2 : 1; a.minimumScaleFactor = 0.7; L.addSpacer(2);
        const pl = placeLine(nx); if (pl) { const r = rowIcon(L, "pin", pl, 9); } rowIcon(L, "cal", semana(nx.at) + ", " + dia(nx.at) + (nx.end ? " · até " + nx.end : ""), 9);
      } else {
        if (!tr) { T(L, "Sem voo", fs * 1.4, WH, "h"); const x = T(L, "Cadastre em Gigs › Logística", fs * 0.75, MU); x.lineLimit = 2; return; }
        const rr = L.addStack(); rr.centerAlignContent(); rr.spacing = 6; T(rr, iata(tr.from, tr.a), fs * 1.9, WH, "mono"); T(rr, "→", fs * 1.1, MU, "b"); T(rr, iata(tr.to, tr.b), fs * 1.9, WH, "mono");
        const cs = T(L, ((tr.a ? tr.a.n : tr.from) || "") + " → " + ((tr.b ? tr.b.n : tr.to) || ""), fs * 0.75, MU); cs.lineLimit = 1; cs.minimumScaleFactor = 0.7; L.addSpacer(3);
        const fl = [tr.air, tr.flight].filter(Boolean).join(" "), k_ = km(tr.a, tr.b); const l2 = T(L, fl || (k_ ? k_.toLocaleString("pt-BR") + " km · ~" + flyTime(k_) + " de voo" : (tr.kind || "Viagem")), fs * 0.85, WH, "b"); l2.lineLimit = 1; l2.minimumScaleFactor = 0.75; L.addSpacer(2);
        const d_ = L.addStack(); d_.centerAlignContent(); d_.spacing = 8; rowIcon(d_, "cal", semana(tr.at) + ", " + dia(tr.at), 9); rowIcon(d_, "clock", tr.board ? "emb. " + tr.board : hora(tr.at), 9);
      }
    };
    const badgeT = ZP === "voo" ? (tr ? dBadge(tr.at) : "") : nx ? dBadge(nx.at) : "";
    if (f === "small") {
      w.setPadding(10, 11, 9, 11);
      zHead(w, icn, label, badgeT); w.addSpacer(3);
      const D_ = H - 50, s_ = w.addStack(); s_.addSpacer(); const im = s_.addImage(dial(D_)); im.imageSize = new Size(D_, D_); s_.addSpacer();
      w.addSpacer(3);
      const b = w.addStack(); b.centerAlignContent(); b.spacing = 5;
      if (ZP === "cont") { T(b, String(CG.length), 15, WH, "h"); const x = T(b, CG.length === 1 ? "gig neste mapa" : "gigs neste mapa", 9.5, MU); x.lineLimit = 1; }
      else if (ZP === "cid") { const sl = setLine(nx); T(b, sl.big, 15, WH, "h"); const x = T(b, nx ? nx.t : "sem gig", 9.5, MU); x.lineLimit = 1; x.minimumScaleFactor = 0.7; }
      else { const x = T(b, tr ? iata(tr.from, tr.a) + " → " + iata(tr.to, tr.b) : "sem voo", 13, WH, "mono"); x.lineLimit = 1; }
    } else if (f === "medium") {
      const G = H - 14; w.setPadding(10, 15, 10, 8);
      const row = w.addStack(); row.centerAlignContent();
      const L = row.addStack(); L.layoutVertically(); L.size = new Size(W - 23 - G - 6, G - 6);
      zHead(L, icn, label, badgeT); L.addSpacer(); info(L, 12.5, false); L.addSpacer();
      row.addSpacer(); const im = row.addImage(dial(G)); im.imageSize = new Size(G, G);
    } else {
      const G = ZP === "voo" ? 158 : 190; w.setPadding(14, 15, 12, 10);
      const top = w.addStack(); top.centerAlignContent();
      const L = top.addStack(); L.layoutVertically(); L.size = new Size(W - 25 - G - 4, G);
      zHead(L, icn, label, badgeT); L.addSpacer(); info(L, 14, true); L.addSpacer();
      top.addSpacer(); const im = top.addImage(dial(G)); im.imageSize = new Size(G, G);
      w.addSpacer();
      if (ZP === "cont") {
        const h = w.addStack(); h.centerAlignContent(); h.spacing = 5; const hi = h.addImage(icon("pin", 9, 0.6)); hi.imageSize = new Size(9, 9); T(h, "GIGS NESTE MAPA", 8.5, MU, "mono"); w.addSpacer(5);
        if (!CG.length) T(w, "Nenhuma gig por aqui ainda", 11.5, MU);
        CG.slice(0, 4).forEach(g => { gigRow(w, g, 12); w.addSpacer(5); });
        const out = c.gigs.filter(g => CG.indexOf(g) < 0); if (out.length) { const o = T(w, "Fora deste mapa: " + out.slice(0, 3).map(g => g.ge ? g.ge.n : g.t).join(", ") + (out.length > 3 ? "…" : ""), 9.5, MU2); o.lineLimit = 1; }
      } else if (ZP === "cid") {
        const h = w.addStack(); h.centerAlignContent(); h.spacing = 5; const hi = h.addImage(icon("clock", 9, 0.6)); hi.imageSize = new Size(9, 9); T(h, "NOITE DA GIG", 8.5, MU, "mono"); w.addSpacer(5);
        if (nx) {
          const r1 = w.addStack(); r1.spacing = 14; const cell = (k, v) => { const s2 = r1.addStack(); s2.layoutVertically(); T(s2, k, 8, MU2, "mono"); const x = T(s2, v, 15, WH, "h"); x.lineLimit = 1; x.minimumScaleFactor = 0.6; };
          cell("FALTAM", dleft(nx.at) + " dias"); cell("SET", nx.at.length >= 16 ? hora(nx.at) + (nx.end ? "–" + nx.end.replace(":", "h") : "") : "—"); cell("CIDADE", nx.ge ? nx.ge.n : "—");
          w.addSpacer(8);
        }
        chips2(w, c, 3);
      } else {
        const h = w.addStack(); h.centerAlignContent(); h.spacing = 5; const hi = h.addImage(icon("check", 9, 0.6)); hi.imageSize = new Size(9, 9); T(h, "DEPOIS DO POUSO", 8.5, MU, "mono"); w.addSpacer(5);
        const g2 = tr && c.gigs.filter(g => g.at >= tr.at.slice(0, 16)).sort((a, b) => a.at < b.at ? -1 : 1)[0];
        if (g2) gigRow(w, g2, 12); else T(w, "Nenhuma gig depois desse voo", 11.5, MU);
        w.addSpacer(6); chips2(w, c, 3);
      }
    }
    w.addSpacer();
    if (false) { w.addSpacer(2); T(w, "sem internet · dados de " + dia(loc(new Date(stale))) + " " + hora(loc(new Date(stale))), 8, MU2); }
    return w;
  }
  if (f === "small" && /voo/.test(prm)) {
    { const J = ZA["regJS"], tr0 = c.trip; if (J && J.img && tr0) { const nd0 = dleft(tr0.at), ln0 = (ZA.vooH && ZA.vooH.img) || lensNew(c, "voo", 120, 1); const JC0 = ZA["regJSC"], nat0 = !/imagem/i.test(prm) && JC0 && JC0.img; const jw = (nat0 ? jogNative : jogWidget)(c, "small", nat0 ? JC0.img : J.img, { head: "PRÓXIMO VOO", icon: "radar", badge: nd0 === 0 ? "HOJE" : nd0 + "D", lens: ln0, row: iata(tr0.from, tr0.a) + " → " + iata(tr0.to, tr0.b), s: [dia(tr0.at), hora(tr0.at)].filter(Boolean).join(" · ") }); jw.url = w.url; return jw; } }
    // pequeno do voo: globo grande no centro, textos compactos (pedido do Nicolas)
    const tr = c.trip; w.setPadding(8, 9, 7, 9);
    const hh = w.addStack(); hh.centerAlignContent(); hh.spacing = 3; const hi = hh.addImage(icon("radar", 7, 0.95, c.ac)); hi.imageSize = new Size(7, 7); T(hh, "PRÓXIMO VOO", 6.5, MU, "mono"); hh.addSpacer();
    if (!tr) { w.addSpacer(); T(w, "Sem voo", 17, WH, "h"); w.addSpacer(2); const x = T(w, "Cadastre em Gigs › Logística", 10, MU); x.lineLimit = 2; w.addSpacer(); return w; }
    const nd = dleft(tr.at), b_ = hh.addStack(); b_.setPadding(1, 4, 1, 4); b_.cornerRadius = 4; b_.borderWidth = 1; b_.borderColor = new Color(c.ac, 0.9); b_.backgroundColor = new Color(c.ac, 0.15); T(b_, nd === 0 ? "HOJE" : nd + "D", 6.5, new Color(c.ac), "mono");
    w.addSpacer(1);
    { /* globo do tamanho dos outros pequenos (cidade, continente) */ const Lz = H - 44, ln = (ZA.vooH && ZA.vooH.img) || lensNew(c, "voo", Lz, 1); if (ln) { const s_ = w.addStack(); s_.addSpacer(); const im = s_.addImage(ln); im.imageSize = new Size(Lz, Lz); s_.addSpacer(); } else { const im = w.addImage(routeArt(W - 20, 86, c, tr, { codes: false })); im.imageSize = new Size(W - 20, 86); } }
    w.addSpacer(2);
    const rr = w.addStack(); rr.centerAlignContent(); rr.spacing = 3; T(rr, iata(tr.from, tr.a), 9.5, WH, "mono"); T(rr, "→", 7.5, MU, "b"); T(rr, iata(tr.to, tr.b), 9.5, WH, "mono"); rr.addSpacer(4); { const fl = [tr.flight, dia(tr.at), tr.board ? "emb. " + tr.board : hora(tr.at)].filter(Boolean).join(" · "); const x = T(rr, fl, 7, MU); x.lineLimit = 1; x.minimumScaleFactor = 0.7; }
  } else if (f === "small") {
    w.setPadding(12, 12, 11, 10);
    const top = w.addStack(); top.centerAlignContent();
    const L = top.addStack(); L.layoutVertically(); head2(L, c, "RADAR"); L.addSpacer(3); countBig(L, c, 32);
    top.addSpacer(2); const g = top.addImage(globeAny(c, img, 74, {})); g.imageSize = new Size(74, 74);
    w.addSpacer(5); const v = w.addImage(vu(c.next ? dleft(c.next.at) : null, W - 22, 5, c.ac)); v.imageSize = new Size(W - 22, 5);
    w.addSpacer(6);
    if (c.next) { const a = T(w, c.next.t, 12.5, WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.7; w.addSpacer(2); rowIcon(w, "cal", dia(c.next.at) + " · " + hora(c.next.at), 9); }
    else T(w, "Sem gig marcada", 12, WH, "b");
    w.addSpacer();
  } else if (f === "medium" && /voo/.test(prm)) {
    const tr = c.trip; w.setPadding(12, 15, 11, 8);
    const row = w.addStack();
    const L = row.addStack(); L.layoutVertically(); L.size = new Size(W * 0.5, H - 23);
    const hh = L.addStack(); hh.centerAlignContent(); hh.spacing = 4; const hi = hh.addImage(icon("radar", 9, 0.95, c.ac)); hi.imageSize = new Size(9, 9); T(hh, "PRÓXIMO VOO", 8, MU, "mono");
    if (!tr) { L.addSpacer(); T(L, "Sem voo", 20, WH, "h"); L.addSpacer(2); const x = T(L, "Cadastre a viagem em Gigs › Logística", 10.5, MU); x.lineLimit = 2; L.addSpacer(); }
    else {
      const nd = dleft(tr.at); hh.addSpacer(4); const b_ = hh.addStack(); b_.setPadding(1, 5, 1, 5); b_.cornerRadius = 5; b_.borderWidth = 1; b_.borderColor = new Color(c.ac, 0.9); b_.backgroundColor = new Color(c.ac, 0.15); T(b_, nd === 0 ? "HOJE" : nd + "D", 8, new Color(c.ac), "mono");
      L.addSpacer(5);
      const rr = L.addStack(); rr.centerAlignContent(); rr.spacing = 6; T(rr, iata(tr.from, tr.a), 24, WH, "mono"); T(rr, "→", 15, MU, "b"); T(rr, iata(tr.to, tr.b), 24, WH, "mono");
      const cs = T(L, ((tr.a ? tr.a.n : tr.from) || "") + " → " + ((tr.b ? tr.b.n : tr.to) || ""), 9.5, MU); cs.lineLimit = 1; cs.minimumScaleFactor = 0.7;
      L.addSpacer();
      const fl = [tr.air, tr.flight].filter(Boolean).join(" "), k_ = km(tr.a, tr.b);
      const l2 = T(L, fl || (k_ ? k_.toLocaleString("pt-BR") + " km · ~" + flyTime(k_) + " de voo" : (tr.kind || "Viagem")), 11, WH, "b"); l2.lineLimit = 1; l2.minimumScaleFactor = 0.75;
      L.addSpacer(3);
      const d_ = L.addStack(); d_.centerAlignContent(); d_.spacing = 8; rowIcon(d_, "cal", semana(tr.at) + ", " + dia(tr.at), 9); rowIcon(d_, "clock", tr.board ? "emb. " + tr.board : hora(tr.at), 9);
      if (fl && k_) { L.addSpacer(2); const kk = T(L, k_.toLocaleString("pt-BR") + " km · ~" + flyTime(k_), 9, MU2); kk.lineLimit = 1; }
    }
    row.addSpacer();
    if (tr) { const mw = W - 23 - W * 0.5 - 4, mh = H - 18, lz = Math.min(mw, mh), ln = (ZA.vooH && ZA.vooH.img) || lensNew(c, "voo", lz, 2); if (ln) { const im = row.addImage(ln); im.imageSize = new Size(lz, lz); } else { const im = row.addImage(routeArt(mw, mh, c, tr, {})); im.imageSize = new Size(mw, mh); } }
  } else if (f === "medium") {
    const G = H - 12;
    w.setPadding(6, 15, 6, 6);
    const row = w.addStack(); row.centerAlignContent();
    const L = row.addStack(); L.layoutVertically(); L.size = new Size(W - 21 - G - 4, G - 14); L.addSpacer(2);
    head2(L, c, "RADAR DE FESTAS"); L.addSpacer(2); countBig(L, c, 36); L.addSpacer(4);
    const v = L.addImage(vu(c.next ? dleft(c.next.at) : null, W - 21 - G - 14, 5, c.ac)); v.imageSize = new Size(W - 21 - G - 14, 5);
    L.addSpacer(6); gigInfo(L, c, 14, 9, 1, true); L.addSpacer(); chips2(L, c, 2);
    row.addSpacer(); const g = row.addImage(globeAny(c, img, G, { read: true })); g.imageSize = new Size(G, G);
  } else if (!/turne/.test(prm)) {
    // PAINEL + TURNÊ: globo do app instrumentado, contagem, faixa de leitura e próximas paradas
    w.setPadding(14, 15, 12, 10);
    const top = w.addStack();
    const L = top.addStack(); L.layoutVertically(); L.size = new Size(W - 25 - 158, 158);
    head2(L, c, "RADAR DE FESTAS"); L.addSpacer(3); countBig(L, c, 46); L.addSpacer(5);
    const v = L.addImage(vu(c.next ? dleft(c.next.at) : null, W - 25 - 158 - 8, 6, c.ac)); v.imageSize = new Size(W - 25 - 158 - 8, 6);
    L.addSpacer(7); gigInfo(L, c, 14.5, 9.5, 2); L.addSpacer();
    top.addSpacer(); const g = top.addImage(globeAny(c, img, 158, { read: true })); g.imageSize = new Size(158, 158);
    w.addSpacer(8);
    const st = w.addImage(statStrip(c, W - 25, 30)); st.imageSize = new Size(W - 25, 30);
    w.addSpacer(8);
    const more = c.gigs.slice(1, 4);
    if (more.length) {
      const h = w.addStack(); h.centerAlignContent(); h.spacing = 5; const hi = h.addImage(icon("pin", 9, 0.6)); hi.imageSize = new Size(9, 9); T(h, "PRÓXIMAS PARADAS", 8.5, MU, "mono");
      w.addSpacer(4);
      more.forEach((g2, i) => { const r = w.addStack(); r.centerAlignContent(); r.spacing = 7; const bi = r.addImage(badge(i + 2, 14, false, c.ac)); bi.imageSize = new Size(14, 14); const a = T(r, g2.t, 11.5, WH, "b"); a.lineLimit = 1; a.minimumScaleFactor = 0.8; r.addSpacer(); const x = T(r, dia(g2.at) + (g2.ge ? " · " + g2.ge.n : ""), 9.5, MU); x.lineLimit = 1; x.minimumScaleFactor = 0.8; const b = r.addStack(); b.setPadding(1, 5, 1, 5); b.cornerRadius = 5; b.backgroundColor = wc(0.08); b.borderWidth = 1; b.borderColor = wc(0.2); T(b, dleft(g2.at) + "D", 8.5, WH, "mono"); w.addSpacer(4); });
    } else { const r = w.addStack(); T(r, "Só uma gig no radar. Crie as próximas no app e a rota aparece aqui.", 10.5, MU); }
    w.addSpacer();
    const fr = w.addStack(); fr.centerAlignContent(); fr.spacing = 5;
    if (c.tasks.length) chip(fr, c.late ? "box" : "check", c.tasks.length + " tarefa" + (c.tasks.length > 1 ? "s" : ""), c.late > 0);
    if (c.lateP) chip(fr, "cash", brl(c.lateP), true); else if (c.pend) chip(fr, "cash", brl(c.pend), false);
    if (c.trip) chip(fr, "pin", "voo " + iata(c.trip.from, c.trip.a) + "→" + iata(c.trip.to, c.trip.b), false);
  } else {
    w.setPadding(15, 16, 14, 10);
    const top = w.addStack();
    const L = top.addStack(); L.layoutVertically(); L.size = new Size(W - 26 - 172, 172);
    head2(L, c, "RADAR DE FESTAS"); L.addSpacer(3); countBig(L, c, 48); L.addSpacer(5);
    const v = L.addImage(vu(c.next ? dleft(c.next.at) : null, W - 26 - 172 - 8, 6, c.ac)); v.imageSize = new Size(W - 26 - 172 - 8, 6);
    L.addSpacer(8); gigInfo(L, c, 15, 10, 2); L.addSpacer();
    top.addSpacer(); const g = top.addImage(globeAny(c, img, 172, { read: true })); g.imageSize = new Size(172, 172);
    w.addSpacer(10);
    const more = c.gigs.slice(1, 4);
    if (more.length) {
      const h = w.addStack(); h.centerAlignContent(); h.spacing = 5; const hi = h.addImage(icon("pin", 9, 0.6)); hi.imageSize = new Size(9, 9); T(h, "PRÓXIMAS PARADAS", 8.5, MU, "mono");
      w.addSpacer(5);
      more.forEach(g2 => { const r = w.addStack(); r.centerAlignContent(); r.spacing = 8; const b = r.addStack(); b.setPadding(2, 6, 2, 6); b.cornerRadius = 6; b.backgroundColor = wc(0.1); b.borderWidth = 1; b.borderColor = wc(0.2); T(b, dleft(g2.at) + "d", 9.5, WH, "mono"); const a = T(r, g2.t, 12, WH, "b"); a.lineLimit = 1; r.addSpacer(); const x = T(r, dia(g2.at) + (g2.ge ? " · " + g2.ge.n : ""), 10, MU); x.lineLimit = 1; w.addSpacer(4); });
      w.addSpacer(4);
    }
    const h = w.addStack(); h.centerAlignContent(); h.spacing = 5; const hi = h.addImage(icon("check", 9, 0.6)); hi.imageSize = new Size(9, 9); T(h, "HOJE", 8.5, MU, "mono"); if (c.late) { h.addSpacer(3); T(h, c.late + " ATRASADA" + (c.late > 1 ? "S" : ""), 8.5, RED, "mono"); }
    w.addSpacer(5);
    if (!c.tasks.length) T(w, "Nada pendente, dia livre", 12, MU);
    c.tasks.slice(0, more.length ? 1 : 3).forEach(t => { const r = w.addStack(); r.centerAlignContent(); r.spacing = 7; const i = r.addImage(icon("box", 10, t.due < today() ? 0.95 : 0.6, t.due < today() ? "#ff6b6b" : "#ffffff")); i.imageSize = new Size(10, 10); const x = T(r, t.title + (t.tm ? " · " + t.tm : ""), 12, WH); x.lineLimit = 1; w.addSpacer(4); });
    w.addSpacer();
    chips2(w, c, 4);
  }
  if (false) { w.addSpacer(2); T(w, "sem internet · dados de " + dia(loc(new Date(stale))) + " " + hora(loc(new Date(stale))), 8, MU2); }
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
  catch (e) { err = String(e && e.message || e); if (!/^(setup|login|origem|sync)$/.test(err)) { D = readJ(CACHE); if (D) stale = D.t; } }
  let img = null;
  if (fam.indexOf("accessory") !== 0) try { img = await getImg(); } catch (e) { }
  if (/cidade|noite|poster|^\s*(set|hora)/.test(String((typeof args !== "undefined" && args.widgetParameter) || "").toLowerCase())) try { CITY = await getCity(); } catch (e) { }
  if (/^\s*jarvis/.test(String((typeof args !== "undefined" && args.widgetParameter) || "").toLowerCase())) try { JVW = TK ? await jvwLoad() : readJ(FM.joinPath(DIR, JVW_CACHE)); } catch (e) { }
  { try { const cc_ = D || readJ(CACHE); ZHS = (cc_ && cc_.cfg && cc_.cfg.hs) || "transp"; } catch (e) { }
    const pz_ = String((typeof args !== "undefined" && args.widgetParameter) || ""), lvz = zLv(pz_) || (fam === "accessoryCircular" && /voo/.test(nz(pz_)) ? "voo" : null), kz = zKind(fam); if (lvz && kz) try { await getZoom(lvz, kz); } catch (e) { }
    const jk = fam === "medium" ? "JM" : fam === "small" ? "JS" : null, jl = lvz || (/voo/.test(nz(pz_)) ? "reg" : null); if (jk && jl) try { await getZoom(jl, jk); } catch (e) { } if (jk && jl) try { await getZoom(jl, jk + "C"); } catch (e) { } if (/voo/.test(nz(pz_))) try { await getZoom("voo", "H"); } catch (e) { }
    { const hr = new Date().getHours(); if (lvz === "cid" && (hr >= 18 || hr < 6)) for (const k2 of [kz, jk].filter(Boolean)) { /* a versão nítida (C) é a mesma de dia e de noite */ try { await getZoom("cid", k2 + "N"); if (ZA["cid" + k2 + "N"]) ZA["cid" + k2] = ZA["cid" + k2 + "N"]; } catch (e) { } } } }
  { // globo novo: baixa só a base que este widget usa
    const pq = String((typeof args !== "undefined" && args.widgetParameter) || "").toLowerCase().trim(), home = fam.indexOf("accessory") !== 0, vk = fam === "large" ? "G" : home ? "M" : "L", need = [];
    if (fam === "accessoryCircular") { if (/contin/.test(pq)) need.push("cont"); else if (/voo/.test(pq)) need.push("voo"); else if (!pq) need.push("mundo"); }
    else if (fam === "accessoryRectangular") { if (!pq) need.push("cont"); }
    else if (home) { if (/contin/.test(pq)) need.push("cont"); else if (/voo/.test(pq)) need.push("voo"); else if (!pq || /turne|painel/.test(pq)) need.push("mundo"); }
    for (const md of need) { try { await getModel(md, md === "voo" && home && fam !== "large" ? "M" : vk); } catch (e) { } }
  }
  if (/^\s*estrada/.test(String((typeof args !== "undefined" && args.widgetParameter) || "").toLowerCase())) { const ek = fam === "medium" ? "JMC" : fam === "small" ? "JSC" : fam === "large" ? "B" : fam === "accessoryCircular" ? "C" : null; if (ek) try { await getZoom("estr", ek); } catch (e) { } }
  let w;
  if (D) { const cc = compute(D); w = build(cc, fam, stale, img); const tu = (cc.gday && !String((typeof args !== "undefined" && args.widgetParameter) || "").trim()) || isV11(String((typeof args !== "undefined" && args.widgetParameter) || "").toLowerCase()) ? null : tapUrl(cc, (typeof args !== "undefined" && args.widgetParameter) || ""); if (tu) w.url = tu; }
  else if (err === "setup") w = msg(fam, "Falta configurar", "Abra o Scriptable e toque no script Volta aos Palcos uma vez.", img);
  else if (err === "login") w = msg(fam, "Login do Google venceu", "Abra o app, entre de novo e copie um código novo em Ajustes.", img);
  else if (err === "sync") w = msg(fam, "Ligue a sincronização", "No app: Ajustes › Google, sincronização e widget › Mesmos dados no PC e no celular.", img);
  else if (err === "origem") w = msg(fam, "O servidor de login recusou o widget", "Mande um print disso pro Claude ajustar.", img);
  else w = msg(fam, "Sem conexão agora", "Tento de novo em alguns minutos.", img);
  if (config.runsInWidget) { Script.setWidget(w); return; }
  const a = new Alert(); a.title = "Volta aos Palcos";
  if (D) try { CITY = CITY || await getCity(); } catch (e) { }
  const cst = !D ? "" : CITY && CITY.img ? " Mapa da cidade ok (" + (CITY.at || "?") + ")." : CERR === "app" ? " Mapa da cidade ainda não feito: no app, Ajustes › Widget › Atualizar agora e espere terminar." : " Mapa da cidade: não consegui baixar agora.";
  a.message = D ? (img ? "Tudo certo" : "Dados ok, mas o globo ainda não foi desenhado: no app, Ajustes › Globo do widget › Atualizar agora") + (stale ? " (sem internet, mostrando a última cópia)" : "") + "." + cst : "Não consegui ler os dados: " + (err || "?") + ".";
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
