/* ================= V10 · geração dos widgets que funciona no iPhone =================
   1. O que um aparelho já desenhou e mandou pro Drive, o outro não refaz (marca h e q em cada arte do zoom).
   2. Nunca troca uma arte boa (cidade 3D, região com estradas) por uma pior (sem prédios, sem ruas).
   3. Os dados do OpenStreetMap baixados uma vez ficam no Drive: o iPhone lê de lá em vez de pedir aos servidores de mapas.
   4. "desenhando…" não fica preso: se o iPhone pausou o app no meio, libera depois de uns minutos e avisa.
   5. Mapa colorido que aparece no modo Escuro e continua bonito no Transparente (cor + transparência na mesma imagem). */
var V10 = { v: 30, dq: {} };
/* zoom próprio da Tela Bloqueada (S.cfg.zoom.L): sem escolha, mundo bem de perto e os outros iguais à Tela de Início */
function v10zL(lv) { var L = (S.cfg.zoom || {}).L || {}; return L[lv] != null ? Math.max(0, Math.min(1, +L[lv])) : lv == "mundo" ? 1 : v9z(lv); }
function v10withZ(lv, z, fn) { S.cfg.zoom = S.cfg.zoom || {}; var z0 = S.cfg.zoom[lv]; S.cfg.zoom[lv] = z; try { return fn(); } finally { if (z0 == null) delete S.cfg.zoom[lv]; else S.cfg.zoom[lv] = z0; } }
function v10h(s) { var h = 5381; s = String(s); for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
function v10tick() { V9.bt = Date.now(); return new Promise(function (r) { setTimeout(r, 0); }); }

/* ---------- 3. OpenStreetMap guardado no Drive (além do IndexedDB do aparelho) ---------- */
function v10nm(k) { return "volta-aos-palcos-osm-" + String(k).replace(/[^a-z0-9.,:-]/gi, "_").replace(/:/g, "-") + ".json"; }
async function v10find(nm) { var j = await (await dApi("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&pageSize=5&fields=files(id,name)&q=" + encodeURIComponent("name='" + nm + "'"))).json(); return j.files && j.files[0] && j.files[0].id || null; }
async function v10dget(k) { if (!gDrv() || !navigator.onLine) return null; try { var id = await v10find(v10nm(k)); if (!id) return null; var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 40000), r = await dApi(DRV + id + "?alt=media", { signal: ac.signal }), j = await r.json(); clearTimeout(t); return j && typeof j == "object" ? j : null; } catch (e) { return null; } }
async function v10dput(k, v) { if (!gDrv() || !navigator.onLine) return; try { var nm = v10nm(k), id = await v10find(nm); if (!id) { var c = await (await dApi("https://www.googleapis.com/drive/v3/files?fields=id", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: nm, parents: ["appDataFolder"], mimeType: "application/json" }) })).json(); id = c.id; } if (id) await dApi("https://www.googleapis.com/upload/drive/v3/files/" + id + "?uploadType=media", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(v) }); } catch (e) { } }
var v10_get = v9get, v10_set = v9set;
v9get = async function (k) { var c = await v10_get(k); if (c) { if (/^(reg|cid|bld|bld2|tre|v7):/.test(k) && !V10.dq[k]) { V10.dq[k] = 1; (async function () { try { if (gDrv() && navigator.onLine && !(await v10find(v10nm(k)))) await v10dput(k, c); } catch (e) { } })(); } return c; } if (!/^(reg|cid|bld|bld2|tre|v7):/.test(k)) return null; c = await v10dget(k); if (c) { V10.dq[k] = 1; await v10_set(k, c); } return c; };
v9set = async function (k, v) { await v10_set(k, v); if (/^(reg|cid|bld|bld2|tre|v7):/.test(k) && !V10.dq[k]) { V10.dq[k] = 1; v10dput(k, v); } };

/* mapa da cidade (V7): os 3 servidores ao mesmo tempo + guardado no aparelho e no Drive */
v7osm = async function (la, lo) { var k = "v7:" + la.toFixed(3) + "," + lo.toFixed(3), c = await v9get(k); if (c && c.length) return c;
  var dy = V7KM * 1.25 / 110.57, dx = V7KM * 1.25 / (111.32 * Math.cos(la * Math.PI / 180)), bb = [la - dy, lo - dx, la + dy, lo + dx].map(function (v) { return v.toFixed(4); }).join(","),
    q = '[out:json][timeout:60];(way["highway"~"^(motorway|trunk|primary|secondary|tertiary|motorway_link|trunk_link|primary_link|secondary_link)$"](' + bb + ');way["natural"="water"](' + bb + ');relation["natural"="water"](' + bb + ');way["waterway"="riverbank"](' + bb + ');way["natural"="coastline"](' + bb + '););out geom;';
  var el = await v9ovp(q, 75000), g5 = function (g) { return g.map(function (p) { return { lat: +p.lat.toFixed(5), lon: +p.lon.toFixed(5) }; }); };
  el = el.map(function (e) { var t = e.tags || {}, o = { type: e.type, tags: { highway: t.highway, natural: t.natural, waterway: t.waterway } }; if (e.geometry) o.geometry = g5(e.geometry); if (e.members) o.members = e.members.filter(function (m) { return m.geometry; }).map(function (m) { return { role: m.role, geometry: g5(m.geometry) }; }); return o; });
  if (el.length) await v9set(k, el); return el; };

/* ---------- 1 e 2. zoom: cada nível só é refeito se mudou, e nunca piora ---------- */
/* q: 0 = sem dados do mapa · 1 = cidade sem prédios (3D ligado) · 2 = completo */
/* 14/12: a lista de gigs entra na assinatura das DUAS telas (antes só a Tela de Início era refeita, 1x por dia, e a Bloqueada ficava presa no número velho: "2 gigs" com 3 marcadas). Gig nova, apagada ou mudada = as duas refazem juntas */
function v10gigs(T) { return (T.gs || []).map(function (q) { return (q.n || "") + "@" + (+q.la).toFixed(2) + "," + (+q.lo).toFixed(2); }).sort().join("|"); }
function v10base(T) { return [T.g, T.at, T.A && T.A.n, V9.v, V10.v, v10gigs(T)]; }
/* Tela de Início e Tela Bloqueada têm marcas separadas: mexer no zoom de uma não redesenha a outra */
function v10hh(T, lv) { return v10h(JSON.stringify(v10base(T).concat(["h", lv == "cid" ? ((v10trip(T) || {}).hotel || "") + "|" + ((v10trip(T) || {}).arr || "") : "", v9z(lv), lv == "cid" ? v9c3don() : 0, (S.cfg.zoom || {}).hs == "cor" ? "cor" : "tr", lt(new Date()).slice(0, 10)]))); }
function v10hl(T, lv) { return v10h(JSON.stringify(v10base(T).concat(["l", v10zL(lv), lv == "cid" ? v9c3don() : 0, lv == "cid" ? "semMira" : 0]))); }
function v10kinds(part) { return part == "l" ? ["C"] : (S.cfg.zoom || {}).hs == "cor" ? ["K", "Q"] : ["A", "B"]; }
v9push = async function (force) {
  if (V9.busy && Date.now() - (V9.bt || 0) < 4 * 6e4) { if (force) { V9.again = 1; toast("Atualizo o zoom assim que terminar o desenho atual"); } return; }
  V9.busy = 1; V9.bt = Date.now(); var run = V9.run = (V9.run || 0) + 1, key = "", say = function (t) { var e = $("v6wst"); if (e) e.textContent = t; };
  try { var T = await v9target(); if (!T) return; var tx = v9texts(T), H = { h: {}, l: {} }; V9.LV.forEach(function (lv) { H.h[lv] = v10hh(T, lv); H.l[lv] = v10hl(T, lv); }); var VT0 = v10trip(T), vh0 = VT0 ? v10h(JSON.stringify([T.g, T.A && T.A.n, VT0.at, VT0.arr || "", V10.v, "voo"])) : null; key = JSON.stringify(H) + (vh0 || "");
    var lf = {}; try { lf = JSON.parse(lsg("vp-v9-f") || "{}"); } catch (e) { }
    if (!force && lsg("vp-v9") == key) return; if (!force && lf.k == key && Date.now() - (lf.t || 0) < 45 * 6e4) return; if (!force && !(lsg("vp-widget-on") || S.cfg.wdg)) return; if (!navigator.onLine) return;
    var tk = await gTokA(); if (!tk || !gDrv()) throw { code: "auth" };
    var j = await (await dApi("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&pageSize=100&fields=files(id,name,appProperties)&q=" + encodeURIComponent("name contains 'volta-aos-palcos-z-'"))).json(), ids = {}, aps = {};
    (j.files || []).forEach(function (f) { ids[f.name] = f.id; aps[f.name] = f.appProperties || {}; });
    var nm = function (lv, k) { return "volta-aos-palcos-z-" + lv + "-" + k + ".png"; };
    /* qualidade que já está no Drive pra esta parte (-1 = falta ou está velha) */
    var have = function (lv, part) { var q = 9; v10kinds(part).forEach(function (k) { var a = aps[nm(lv, k)]; q = Math.min(q, a && a.h == H[part][lv] ? +(a.q || 0) : -1); }); return q; }, want = { mundo: 0, cont: 0, pais: 0, reg: 2, cid: 2 };
    var todo = []; V9.LV.forEach(function (lv) { ["l", "h"].forEach(function (pt) { if (have(lv, pt) < want[lv]) todo.push([lv, pt]); }); });
    var vneed = !!(VT0 && T.A && ((aps["volta-aos-palcos-z-voo-C.png"] || {}).h != vh0 || (aps["volta-aos-palcos-z-voo-H.png"] || {}).h != v10h(JSON.stringify([T.g, T.A && T.A.n, VT0.at, VT0.arr || "", V10.v, "vooH"]))));
    if (!todo.length && !vneed) { try { localStorage.setItem("vp-v9", key); localStorage.setItem("vp-v9-1", key); localStorage.removeItem("vp-v9-f"); } catch (e) { } if (force) toast("Zoom dos widgets já está em dia"); return; }
    await v9borders(); var FX = {}; try { FX = await v10facts(T); } catch (e) { }
    var up = async function (lv, part, data, q) { say("Desenhando " + (part == "l" ? "a Tela Bloqueada" : "a Tela de Início") + ": " + V9N[lv][0] + "…"); await v10tick(); if (V9.run !== run) throw { code: "parou" };
      var ar = {}, t = tx[lv], ap = { n: t.n.slice(0, 40), bc: t.bc.slice(0, 40), alt: v9alt(lv), t1: String(t.t1).slice(0, 12), t2: t.t2.slice(0, 40), la: T.g.la.toFixed(4), lo: T.g.lo.toFixed(4), at: String(T.at).slice(0, 16), v: String(V9.v), q: String(q) }; if (part == "h" && lv == "mundo") ap.gmt = v10gmt(T); if (part == "h" && lv == "cid") { ap.pop = String(FX.pop || ""); ap.ag = String(FX.ag || ""); ap.ah = String(FX.ah || ""); ap.vd = String(FX.vd || ""); }
      if (part == "l") { var zl = v10zL(lv); V10.LS = 2; try { ar.C = v10withZ(lv, zl, function () { return v10lockArt(lv, T, data); }); } finally { V10.LS = 1; } /* 432 px: nítido até nos círculos maiores */ ap.alt = v10withZ(lv, zl, function () { return v9alt(lv); }); }
      else { var K, Q; if (lv == "mundo" || lv == "cont" || lv == "pais") { /* estilo C (linhas), altíssima definição, variação 2 com pontinhos menores (aprovado) */ V10.NF = 1; V10.DET = { st: 4.6, r: .4, a: lv == "mundo" ? .58 : .72, grow: 1 }; try { V10.LS = 640 / 216; K = v10lockArt(lv, T, data); await v10tick(); V10.LS = 1040 / 216; Q = v10lockArt(lv, T, data); } finally { V10.LS = 1; V10.NF = 0; V10.DET = 0; } } else { var cx_ = lv == "cid" ? { max: 1 } : {}; K = v9lens(lv, 160, Object.assign({ K: 4, few: 1, ng: 1 }, cx_), T, data); await v10tick(); Q = v9lens(lv, 260, Object.assign({ K: 4, ng: 1 }, cx_), T, data); } /* ng: sem luz no oceano, atmosfera e reflexo (viravam névoa no Transparente) */ K = v10cut(K); Q = v10cut(Q);
        if (lv == "cid") { /* versão da noite (janelas acesas); o widget troca sozinho das 18h às 6h */ await v10tick(); var KN = v9lens(lv, 160, { K: 4, few: 1, ng: 1, max: 1, night: 1 }, T, data); await v10tick(); var QN = v9lens(lv, 260, { K: 4, ng: 1, max: 1, night: 1 }, T, data); if ((S.cfg.zoom || {}).hs == "cor") { ar.KN = KN; ar.QN = QN; } else { ar.AN = v10hyb(KN); ar.BN = v10hyb(QN); } var dlN = Math.max(0, Math.round((new Date(String(T.at).slice(0, 10) + "T12:00") - new Date(lt(new Date()).slice(0, 10) + "T12:00")) / 864e5)); ar.JMN = v10jogArt("M", QN, lv, dlN); ar.JSN = v10jogArt("S", KN, lv, dlN); } if ((S.cfg.zoom || {}).hs == "cor") { ar.K = K; ar.Q = Q; } else { ar.A = v10hyb(K); ar.B = v10hyb(Q); } await v10tick(); var dl = Math.max(0, Math.round((new Date(String(T.at).slice(0, 10) + "T12:00") - new Date(lt(new Date()).slice(0, 10) + "T12:00")) / 864e5)); ar.JM = v10jogArt("M", Q, lv, dl); ar.JS = v10jogArt("S", K, lv, dl); { var LC = lv != "cid" ? Q : v9c3don() && data && data.bld && data.bld.length ? v10city3d(T, data, { RM: 800, tall: 25, lw: 2.8 }) : data ? v10city2d(T, data) : Q; /* Ajustes › Cidade em 3D: ligado = 3D (prédios), desligado = 2D (avenidas e água) */ ar.JMC = v10crispJog("M", LC, lv, dl); await v10tick(); ar.JSC = v10crispJog("S", lv == "cid" ? LC : K, lv, dl); if (lv == "cid") { ar.JMCN = ar.JMC; ar.JSCN = ar.JSC; /* 12/12: copiava antes de existir e quebrava o redesenho da cidade inteira */ } } }
      await v10tick(); if (V9.run !== run) throw { code: "parou" };
      /* envia as imagens desta parte ao mesmo tempo; a marca h entra só depois que a imagem subiu inteira */
      Object.keys(ar).forEach(function (k) { if (!ar[k]) delete ar[k]; }); await Promise.all(Object.keys(ar).map(async function (k) { var blob = await new Promise(function (r) { ar[k].toBlob(r, "image/png"); }), n = nm(lv, k), id = ids[n];
        if (!id) { var cr = await (await dApi("https://www.googleapis.com/drive/v3/files?fields=id", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: n, parents: ["appDataFolder"], mimeType: "image/png", appProperties: ap }) })).json(); id = cr.id; if (!id) throw { code: "semid" }; ids[n] = id; }
        else await dApi("https://www.googleapis.com/drive/v3/files/" + id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ appProperties: Object.assign({}, ap, { h: null }) }) });
        await dApi("https://www.googleapis.com/upload/drive/v3/files/" + id + "?uploadType=media", { method: "PATCH", headers: { "Content-Type": "image/png" }, body: blob });
        await dApi("https://www.googleapis.com/drive/v3/files/" + id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ appProperties: { h: H[part][lv] } }) }); V9.bt = Date.now(); })); };
    /* Tela Bloqueada primeiro (é leve), depois a Tela de Início; níveis sem download antes */
    todo.sort(function (a, b) { var o = function (x) { return (x[1] == "l" ? 0 : 10) + (["mundo", "cont", "pais"].indexOf(x[0]) >= 0 ? 0 : 5); }; return o(a) - o(b); });
    var osm = {}, miss = [];
    for (var it of todo) { var lv = it[0], pt = it[1], data = null, q = 0;
      if (lv == "reg" || lv == "cid") { if (!(lv in osm)) { say(lv == "reg" ? "Baixando as estradas da região…" : "Baixando as ruas e os prédios da cidade…"); V9.bt = Date.now(); osm[lv] = await (lv == "reg" ? v9osmReg(T.g) : v9osmCid(T.g)).catch(function () { return null; }); V9.bt = Date.now(); }
        data = osm[lv]; q = !data ? 0 : lv == "cid" && v9c3don() && !(data.bld && data.bld.length) ? 1 : 2; if (q < 2 && miss.indexOf(lv) < 0) miss.push(lv);
        /* nunca piora: se o Drive já tem uma versão melhor da mesma gig, fica com ela */
        var a = aps[nm(lv, v10kinds(pt)[0])], same = a && a.at == String(T.at).slice(0, 16) && a.la == T.g.la.toFixed(4) && a.lo == T.g.lo.toFixed(4) && a.v == String(V9.v);
        if (same && +(a.q || 0) > q) continue; if (have(lv, pt) >= q) continue; }
      await up(lv, pt, data, q); }
    /* VOO da Tela de Início: o mesmo desenho da Bloqueada, em alta definição e sem o sumiço embaixo */
    try { var VT2 = v10trip(T), vh2 = VT2 ? v10h(JSON.stringify([T.g, T.A && T.A.n, VT2.at, VT2.arr || "", V10.v, "vooH", "semGrade"])) : null, vn2 = "volta-aos-palcos-z-voo-H.png";
      if (VT2 && T.A && (aps[vn2] || {}).h != vh2) { if (!osm.reg) osm.reg = await v9osmReg(T.g).catch(function () { return null; }); V10.NF = 1; V10.LS = 4; var hc; try { hc = v10lockVoo(T, { reg: osm.reg || {}, fine: 1 }); /* mesmo traço do continente da Tela de Início */ } finally { V10.NF = 0; V10.LS = 1; }
        var hb = await new Promise(function (r) { hc.toBlob(r, "image/png"); }), hid = ids[vn2], hap = { t1: v10dur(VT2), v: String(V9.v) };
        if (!hid) { var hcr = await (await dApi("https://www.googleapis.com/drive/v3/files?fields=id", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: vn2, parents: ["appDataFolder"], mimeType: "image/png", appProperties: hap }) })).json(); hid = hcr.id; }
        if (hid) { await dApi("https://www.googleapis.com/upload/drive/v3/files/" + hid + "?uploadType=media", { method: "PATCH", headers: { "Content-Type": "image/png" }, body: hb }); await dApi("https://www.googleapis.com/drive/v3/files/" + hid, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ appProperties: Object.assign({}, hap, { h: vh2 }) }) }); } } } catch (e) { }
    /* VOO da Tela Bloqueada: mesmo modelo da Tela de Início, em linhas, com a duração real do voo embaixo */
    try { var VT = v10trip(T), vh = VT ? v10h(JSON.stringify([T.g, T.A && T.A.n, VT.at, VT.arr || "", V10.v, "voo"])) : null, vn = "volta-aos-palcos-z-voo-C.png";
      if (VT && T.A && (aps[vn] || {}).h != vh) { say("Desenhando o voo da Tela Bloqueada…"); await v10tick(); if (!osm.reg) osm.reg = await v9osmReg(T.g).catch(function () { return null; });
        V10.LS = 2; var vc; try { vc = v10lockVoo(T, { reg: osm.reg || {} }); } finally { V10.LS = 1; } var vb = await new Promise(function (r) { vc.toBlob(r, "image/png"); }), vap = { t1: v10dur(VT), at: String(VT.at).slice(0, 16), v: String(V9.v) }, vid = ids[vn];
        if (!vid) { var vcr = await (await dApi("https://www.googleapis.com/drive/v3/files?fields=id", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: vn, parents: ["appDataFolder"], mimeType: "image/png", appProperties: vap }) })).json(); vid = vcr.id; }
        else await dApi("https://www.googleapis.com/drive/v3/files/" + vid, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ appProperties: Object.assign({}, vap, { h: null }) }) });
        if (vid) { await dApi("https://www.googleapis.com/upload/drive/v3/files/" + vid + "?uploadType=media", { method: "PATCH", headers: { "Content-Type": "image/png" }, body: vb }); await dApi("https://www.googleapis.com/drive/v3/files/" + vid, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ appProperties: { h: vh } }) }); } } } catch (e) { }
    if (miss.length) { try { localStorage.setItem("vp-v9-f", JSON.stringify({ k: key, t: Date.now(), osm: 1 })); } catch (e) { } if (force) toast("Zoom atualizado. " + (miss[0] == "reg" ? "As estradas da região" : "Os prédios da cidade") + " chegam na próxima tentativa (servidor de mapas lento)"); return; }
    try { localStorage.setItem("vp-v9", key); localStorage.setItem("vp-v9-1", key); localStorage.removeItem("vp-v9-f"); localStorage.removeItem("vp-v9-stop"); } catch (e) { } if (force) toast("Zoom dos widgets atualizado");
  } catch (e) { if (e && e.code == "parou") return; try { if (key) localStorage.setItem("vp-v9-f", JSON.stringify({ k: key, t: Date.now() })); } catch (x) { } if (force) toast("Não consegui atualizar o zoom dos widgets (" + (e && (e.code || e.s || e.message) || "rede") + ")", "err"); }
  finally { if (V9.run === run) { V9.busy = 0; var s2 = $("v6wst"); if (s2) s2.textContent = v6wst(); if (V9.again) { V9.again = 0; setTimeout(function () { v9push(true); }, 300); } } } };

/* ---------- globo novo (V8) e mapa da cidade (V7): se o Drive já tem o da gig certa, este aparelho não refaz ---------- */
async function v10adopt() { if (!gDrv() || !navigator.onLine) return; V10.ad = Date.now();
  var j = await (await dApi("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&pageSize=100&fields=files(id,name,appProperties)&q=" + encodeURIComponent("name contains 'volta-aos-palcos-m-' or name = 'volta-aos-palcos-c.png'"))).json(), ap = {};
  (j.files || []).forEach(function (f) { ap[f.name] = f.appProperties || {}; });
  try { var T = v8targets(), ok = ["mundo", "cont", "voo"].every(function (md) { var o = T[md]; if (!o) return true; return ["L", "M", "G"].every(function (vk) { var a = ap["volta-aos-palcos-m-" + md + "-" + vk + ".png"]; return a && a.v == String(V8.v) && a.la == o.la.toFixed(4) && a.lo == o.lo.toFixed(4) && a.deg == o.deg.toFixed(3); }); });
    if (ok) { localStorage.setItem("vp-wm", JSON.stringify(T) + "|" + V8.v); localStorage.removeItem("vp-wm-f"); } } catch (e) { }
  try { var pl = await v7place(), c = ap["volta-aos-palcos-c.png"]; if (pl && c && c.at == pl.at && c.k == pl.la.toFixed(3) + "," + pl.lo.toFixed(3)) { localStorage.setItem("vp-wcity", JSON.stringify({ k: pl.at + "|" + pl.la.toFixed(4) + "," + pl.lo.toFixed(4), t: Date.now(), src: pl.src })); localStorage.removeItem("vp-wcity-err"); localStorage.removeItem("vp-wcity-f"); V10.c7 = 1; } else V10.c7 = 0; } catch (e) { } }
var v10_cp = v7cityPush; v7cityPush = async function (f) { try { await v10adopt(); } catch (e) { } return v10_cp.apply(this, arguments); };
/* o mapa da cidade já está no Drive → mesmo apertando o botão, não baixa as ruas de novo (o globo e o zoom conferem sozinhos) */
v8_cp = (function (o) { return async function (f) { return o.call(this, V10.c7 ? false : f); }; })(v8_cp);
var v10_8 = v8push; v8push = async function (f) { if (f) { try { var T = v8targets(); if (lsg("vp-wm") == JSON.stringify(T) + "|" + V8.v) return; } catch (e) { } } return v10_8.call(this, f); };

/* ---------- 4. nada fica preso em "desenhando…" ---------- */
setInterval(function () { var now = Date.now(), fix = 0;
  [[V7C, 5], [V8, 6], [V9, 4]].forEach(function (p) { var o = p[0]; if (!o.busy) { o.since = 0; return; } if (o === V9) { if (now - (o.bt || now) > p[1] * 6e4) { o.busy = 0; o.run = (o.run || 0) + 1; fix = 1; } return; } o.since = o.since || now; if (now - o.since > p[1] * 6e4) { o.busy = 0; o.since = 0; fix = 1; } });
  if (fix) { try { localStorage.setItem("vp-v9-stop", String(now)); } catch (e) { } var s = $("v6wst"); if (s) s.textContent = v6wst(); } }, 15000);
/* voltou pro app depois de o iPhone pausar: confere de novo (sem pressa) */
document.addEventListener("visibilitychange", function () { if (document.visibilityState != "visible") { V10.hid = Date.now(); return; } if (V10.hid && Date.now() - V10.hid > 60000) setTimeout(function () { try { if (navigator.onLine && gDrv() && !V9.busy && !V8.busy && !V7C.busy) v7cityPush(false); } catch (e) { } }, 4000); });
var v10_st = v6wst; v6wst = function () { var s = v10_st(), stop = +(lsg("vp-v9-stop") || 0); return (stop && Date.now() - stop < 30 * 6e4 && !V9.busy ? "O iPhone pausou o desenho no meio; continuo quando o app ficar aberto · " : "") + s; };

/* ---------- 5. mapa colorido com transparência: no Escuro aparece igual ao colorido, no Transparente vira vidro ---------- */
function v10hyb(cv) { var c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; var x = c.getContext("2d"); x.drawImage(cv, 0, 0); var d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (var i = 0; i < p.length; i += 4) { var r = p[i], g = p[i + 1], b = p[i + 2], m = Math.max(r, g, b), a0 = p[i + 3] / 255; if (m < 6) { p[i + 3] = 0; continue; }
    /* cor "sobre preto" vira cor cheia + opacidade (no fundo escuro do widget fica idêntica); fundo bem escuro some */
    var a = m / 255, k = 255 / m; p[i] = Math.min(255, r * k); p[i + 1] = Math.min(255, g * k); p[i + 2] = Math.min(255, b * k); p[i + 3] = Math.round(255 * a0 * Math.max(0, Math.min(1, (a - .03) / .97))); }
  x.putImageData(d, 0, 0); return c; }
/* Tela Bloqueada (estilo A · Vidro, igual ao esboço): mapa colorido virado em luz branca, ampliado até encostar na borda; mundo sempre de perto */
function v10lock(cv, crop, cid) { var N = 216, c = document.createElement("canvas"); c.width = c.height = N; var x = c.getContext("2d"), w = N * crop; x.drawImage(cv, (N - w) / 2, (N - w) / 2, w, w); var d = x.getImageData(0, 0, N, N), p = d.data;
  for (var i = 0; i < p.length; i += 4) { var yy = (i / 4 / N | 0) / N, fd = yy < .6 ? 1 : Math.max(.12, 1 - (yy - .6) / .32 * .88), l = .2126 * p[i] + .7152 * p[i + 1] + .0722 * p[i + 2], a = cid ? Math.max(0, Math.min(1, (l - 30) / 85)) : Math.max(0, Math.min(1, (l - 18) / 190)), agua = p[i + 2] > p[i] + 18 && p[i + 2] > p[i + 1] + 6 && l < (cid ? 45 : 150); a = Math.min(1, Math.pow(a, cid ? .7 : .85) * (cid ? 1.3 : 1.15)) * (p[i + 3] / 255) * fd * (agua ? .06 : 1); /* mar e água viram transparentes: no iPhone viravam véu branco */ /* embaixo o mapa some suave: o número fica limpo sobre o wallpaper (faixa escura virava névoa branca) */ p[i] = p[i + 1] = p[i + 2] = 255; p[i + 3] = Math.round(a * 255); }
  x.putImageData(d, 0, 0);
  /* recorte redondo: o iPhone não recorta o círculo da Bloqueada, os cantos do quadrado apareciam */
  x.globalCompositeOperation = "destination-in"; x.beginPath(); x.arc(N / 2, N / 2, N / 2 - 1.5, 0, 7); x.fillStyle = "#000"; x.fill(); x.globalCompositeOperation = "source-over"; return c; }
function v10lensSet(lv, T, OSM) { var K = v9lens(lv, 160, { K: 3, few: 1 }, T, OSM), Q = v9lens(lv, 260, { K: 3 }, T, OSM), zl = v10zL(lv);
  var L = zl === v9z(lv) && lv != "mundo" ? K : v10withZ(lv, zl, function () { return v9lens(lv, 160, { K: 3, few: 1, noLbl: lv == "mundo" ? 1 : 0 }, T, OSM); });
  return { A: v10hyb(K), B: v10hyb(Q), K: K, Q: Q, C: v10lock(L, lv == "mundo" ? 1.07 : 1.2) }; }
v9hs = function (m) { S.cfg.zoom = S.cfg.zoom || {}; S.cfg.zoom.hs = m; save(); render(); toast(m == "cor" ? "Mapa colorido com fundo cheio (só modo Escuro)" : "Automático: colorido no modo Escuro, vidro no Transparente"); };
var v10_zui = v9zoomUI; v9zoomUI = function () { var h = v10_zui(), i = h.indexOf('<div class="row"><div class="grow"><div class="t">Tela de Início do iPhone'), j = h.indexOf('<div class="row"><div class="grow"><div class="t">Cidade em 3D'); if (i < 0 || j < 0) return h; var on = ((S.cfg.zoom || {}).hs || "transp") == "cor";
  return h.slice(0, i) + '<div class="row"><div class="grow"><div class="t">Fundo cheio nos mapas</div><div class="s">Desligado (recomendado): o mapa sai colorido no modo Escuro do iPhone e vira vidro no Transparente. Ligado: cores mais fortes, só pro modo Escuro</div></div><button class="btn sm' + (on ? " g" : "") + '" aria-pressed="' + on + '" onclick="v9hs(' + (on ? "\'transp\'" : "\'cor\'") + ')">' + (on ? "Ligado" : "Desligado") + '</button></div>' + h.slice(j); };
function v10fmtL(lv) { return v10withZ(lv, v10zL(lv), function () { return v9fmt(lv); }); }
function v10zLset(lv, v) { S.cfg.zoom = S.cfg.zoom || {}; S.cfg.zoom.L = Object.assign({}, S.cfg.zoom.L || {}); S.cfg.zoom.L[lv] = +v / 100; var e = $("v10v_" + lv); if (e) e.textContent = v10fmtL(lv); }
var v10_zui2 = v9zoomUI; v9zoomUI = function () { var h = v10_zui2(), k = '<div class="row"><div class="grow"><div class="t">Fundo cheio nos mapas', i = h.indexOf(k); if (i < 0) return h;
  var b = '<div class="row"><div class="grow"><div class="t">Zoom da Tela Bloqueada</div><div class="s">Os círculos embaixo do relógio. Separado da Tela de Início</div></div></div>';
  [["mundo", "Mundo (vazio)"], ["cont", "Continente (continente)"], ["pais", "País (pais)"], ["reg", "Voo / região (voo)"], ["cid", "Cidade (cidade)"]].forEach(function (q) { var lv = q[0], r = V9.ZR[lv], a = lv == "mundo" ? "mais longe" : lv == "cid" ? r[0] + " km" : Math.round(r[0] * 200) + " km", z = lv == "mundo" ? "mais perto" : lv == "cid" ? r[1] + " km" : Math.round(r[1] * 200) + " km";
    b += '<div class="row" style="display:block"><div style="display:flex;justify-content:space-between"><span class="t">' + q[1] + '</span><span class="s" id="v10v_' + lv + '" style="color:var(--ac);font-family:ui-monospace,Menlo,monospace">' + v10fmtL(lv) + '</span></div><input type="range" min="0" max="100" value="' + Math.round(v10zL(lv) * 100) + '" aria-label="Zoom da Tela Bloqueada ' + q[1] + '" oninput="v10zLset(\'' + lv + '\',this.value)" onchange="v9zdone()" style="width:100%;accent-color:var(--ac);min-height:36px"><div style="display:flex;justify-content:space-between" class="s"><span>' + a + '</span><span>' + z + '</span></div></div>'; });
  return h.slice(0, i) + b + h.slice(i); };
try { render(); } catch (e) { }

/* ================= V10 · JOG DA CDJ-3000 na Tela de Início (esboço aprovado "Mistura 4+5+6" + display do jog a 40%) =================
   Médio (338×158) e pequeno (158×158): fundo = a própria vista ampliada, girando e desfocada (escura), jog (prato com covinhas + display com
   ponteiro/CUE/SLIP/VINYL/SYNC/MASTER) e o globo no centro. Tudo numa imagem; o widget escreve o texto por cima. */
var V10J = { BG: .115, M: { w: 338, h: 158, cx: 261, cy: 79.6, r: 69 }, S: { w: 158, h: 158, cx: 79, cy: 75, r: 58 }, N: { mundo: "MUNDO", cont: "CONTINENTE", pais: "PAÍS", reg: "REGIÃO", cid: "CIDADE" } };
function v10jogArt(sz, lens, lv, days, flip, cut) { var G = V10J[sz], K = 4, /* 4x: cobre o maior iPhone (430 pt × 3) com sobra */ c = document.createElement("canvas"); c.width = G.w * K; c.height = G.h * K; var x = c.getContext("2d"); x.scale(K, K);
  var cx = flip ? G.w - G.cx : G.cx, cy = sz == "S" && V10.JFIT ? V10.JFIT[1] : G.cy, r = sz == "S" && V10.JFIT ? V10.JFIT[0] * 217 / 390 : G.r, /* JFIT: jog inteiro no pequeno [raio externo, centro y] */ A = V10.CRISP ? (V10.JA || 1) : .66, W = function (a) { return "rgba(255,255,255," + Math.min(1, a * A * (V10.CRISP ? (V10.JB || 1) : 1)) + ")"; }; /* JB: reforço dos detalhes do jog no modo Transparente */
  if (!V10.CRISP) { /* 1. fundo: a vista ampliada, girando e desfocada, escurecida (não clareia) */
  var ox = sz == "M" ? G.w * (flip ? .8 : .2) : G.w * .4, oy = G.h / 2, Z = 4.3, /* 3 + 4: fundo maior, mais contraste, puxado pra esquerda pra preencher atrás do texto */ s2 = r * 2 * Z, t = document.createElement("canvas"); t.width = G.w * K; t.height = G.h * K; var tq = t.getContext("2d"); tq.scale(K, K); tq.globalAlpha = .1;
  for (var k = -7; k <= 7; k++) { tq.save(); tq.translate(ox, oy); tq.rotate(k * .042); tq.translate(-ox, -oy); tq.filter = "blur(" + (9 / 3 * K) + "px) brightness(.95) contrast(1.7)"; tq.drawImage(lens, ox - s2 / 2, oy - s2 / 2, s2, s2); tq.restore(); }
  tq.globalAlpha = 1; tq.filter = "none"; tq.globalCompositeOperation = "destination-in"; var g = flip ? tq.createLinearGradient(G.w, 0, G.w * .38, 0) : tq.createLinearGradient(0, 0, G.w * .62, 0); g.addColorStop(0, "rgba(0,0,0,.55)"); g.addColorStop(1, "#000"); tq.fillStyle = g; tq.fillRect(0, 0, G.w, G.h);
  var gr = tq.createRadialGradient(ox, oy, 0, ox, oy, G.w * .7); gr.addColorStop(0, "#000"); gr.addColorStop(1, "rgba(0,0,0,0)"); tq.fillStyle = gr; tq.fillRect(0, 0, G.w, G.h);
  /* força do fundo igual em todos: mede o brilho médio do desfocado e ajusta (a cidade é clara e ficava forte demais) */ var md = tq.getImageData(0, 0, t.width, t.height).data, sl = 0, sa = 0; for (var mi = 0; mi < md.length; mi += 64) { var al = md[mi + 3] / 255; sl += (.2126 * md[mi] + .7152 * md[mi + 1] + .0722 * md[mi + 2]) / 255 * al; sa += 1; } var mean = sl / (sa || 1), fk = (mean > 0 ? Math.min(1, V10J.BG / mean) : 1) * (lv == "cid" ? .85 : 1); /* cidade 15% mais fraca (pedido) */
  x.save(); x.globalAlpha = .8 * fk; x.drawImage(t, 0, 0, G.w, G.h); x.restore(); } /* fim do fundo (CRISP = sem fundo desfocado, pro modo Transparente) */
  /* 2. jog (medidas do manual, p.14 e p.26), em escala do esboço: r de referência 217 — desenhado numa camada própria */
  var xBase = x, jl = document.createElement("canvas"); jl.width = G.w * K; jl.height = G.h * K; x = jl.getContext("2d"); x.scale(K, K); x.lineCap = "round"; x.lineJoin = "round";
  x.save(); x.translate(cx, cy); var f = r / 217; x.scale(f, f); var R0 = 217, big = sz == "M";
  var arc = function (rr, a0, a1, a, lw) { x.beginPath(); x.arc(0, 0, rr, a0, a1); x.strokeStyle = V10.CRISP && lw >= 6 ? "rgba(255,255,255," + Math.min(a * A, lw >= 18 ? (V10.JW2 || .05) : (V10.JW || .2)) + ")" : W(a); /* barras laterais grossas quase sumindo */ x.lineWidth = lw; x.stroke(); }; /* Transparente: faixas grossas bem sutis, traços finos fortes */
  /* prato: anel de covinhas ovais + pontinho entre elas */
  var p0 = R0 + (big ? 105 : 89), p1 = R0 + (big ? 163 : 133); arc(p0, 0, 7, .21, 1.6); arc(p1, 0, 7, .3, 2.2); arc(p1 + 10, 0, 7, .1, 1.2);
  var n = 28, rm = (p0 + p1) / 2, hl = (p1 - p0) * .36, hw = Math.PI * rm / n * .42;
  for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2; x.save(); x.translate(Math.cos(a) * rm, Math.sin(a) * rm); x.rotate(a); x.beginPath(); x.ellipse(0, 0, hl, hw, 0, 0, 7); x.strokeStyle = W(.3); x.lineWidth = 1.7; x.stroke(); x.beginPath(); x.ellipse(0, 0, hl * .8, hw * .75, 0, 0, 7); x.fillStyle = W(.036 * (1 + Math.cos(a + 2.3))); x.fill(); x.restore();
    var a2 = a + Math.PI / n; x.beginPath(); x.arc(Math.cos(a2) * rm, Math.sin(a2) * rm, 2.4, 0, 7); x.fillStyle = W(.3); x.fill(); }
  /* display do jog: anel do ponteiro (progresso até a gig, 120 dias = vazio), CUE = a gig, anel cinza, anel de fora com as palavras e as barras do VINYL */
  var pr = Math.max(0, Math.min(1, 1 - days / 120)), B0 = -Math.PI / 2, B1 = B0 + pr * Math.PI * 2;
  arc(R0 + 8, 0, 7, .25, 7); if (pr > 0) arc(R0 + 8, B0, B1, .85, 7);
  x.save(); x.rotate(B1); x.translate(R0 + 8, 0); x.rotate(Math.PI / 2); x.fillStyle = "rgba(0,0,0," + (.9 * A) + ")"; x.fillRect(-9, -4, 18, 8); x.strokeStyle = W(.95); x.lineWidth = 2; x.strokeRect(-9, -4, 18, 8); x.restore();
  x.fillStyle = W(1); x.fillRect(-6, -(R0 + 8) - 6, 12, 12);
  arc(R0 + 24, 0, 7, .14, 18); var RR = R0 + 50; arc(RR, 0, 7, .1, 30); arc(RR + 16, 0, 7, .45, 1.4); arc(R0 + 34, 0, 7, .3, 1.2);
  arc(RR, Math.PI * .83, Math.PI * 1.17, .55, 22); arc(RR, -Math.PI * .17, Math.PI * .17, .55, 22);
  var cur = function (tx, ang, fs, a) { x.save(); x.font = "700 " + fs + "px -apple-system,Helvetica"; x.fillStyle = W(a); x.textAlign = "center"; x.textBaseline = "middle"; var wd = x.measureText(tx).width, up = Math.sin(ang) < .15, A_ = ang - wd / RR / 2;
    for (var ch of tx) { var cw = x.measureText(ch).width / RR; A_ += cw / 2; var aa = up ? A_ : ang * 2 - A_; x.save(); x.translate(Math.cos(aa) * RR, Math.sin(aa) * RR); x.rotate(up ? aa + Math.PI / 2 : aa - Math.PI / 2); x.fillText(ch, 0, 0); x.restore(); A_ += cw / 2; } x.restore(); };
  var fs = Math.max(13, R0 * .085); if (sz == "M") cur(V10J.N[lv] || "", -Math.PI / 2, fs, .8); cur("SLIP", -Math.PI * .78, fs * .9, .6); cur("VINYL", -Math.PI * .22, fs * .9, .6); if (sz == "M") cur("BEAT SYNC", Math.PI / 2, fs * .9, .5); cur("SYNC", Math.PI * .76, fs * .9, .6); cur("MASTER", Math.PI * .24, fs * .9, .6);
  if (V10.CRISP && V10.JX) { /* mais detalhe da CDJ-3000 no modo Transparente: serrilha da borda do prato, marcações do display, anel de LED e CUE */
    for (var kn = 0; kn < 180; kn++) { var ak = kn / 180 * Math.PI * 2; x.beginPath(); x.moveTo(Math.cos(ak) * (p1 + 13), Math.sin(ak) * (p1 + 13)); x.lineTo(Math.cos(ak) * (p1 + 24), Math.sin(ak) * (p1 + 24)); x.strokeStyle = "rgba(255,255,255,.28)"; x.lineWidth = 1.6; x.stroke(); }
    for (var tk = 0; tk < 120; tk++) { var at2 = tk / 120 * Math.PI * 2, big2 = tk % 10 == 0; x.beginPath(); x.moveTo(Math.cos(at2) * (R0 + 38), Math.sin(at2) * (R0 + 38)); x.lineTo(Math.cos(at2) * (R0 + (big2 ? 30 : 34)), Math.sin(at2) * (R0 + (big2 ? 30 : 34))); x.strokeStyle = W(big2 ? .9 : .45); x.lineWidth = big2 ? 2.4 : 1.2; x.stroke(); }
    for (var ld = 0; ld < 48; ld++) { var al2 = ld / 48 * Math.PI * 2; x.beginPath(); x.arc(Math.cos(al2) * (p0 - 10), Math.sin(al2) * (p0 - 10), 2.6, 0, 7); x.fillStyle = W(ld % 4 == 0 ? .85 : .35); x.fill(); }
    arc(p1 + 30, 0, 7, .55, 2); arc(p0 - 18, 0, 7, .35, 1.4);
    x.font = "800 " + (fs * .8) + "px ui-monospace,Menlo,monospace"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = W(.9); x.fillText("CUE", 0, -(R0 + 8) + 24); }
  x.restore();
  /* globo à esquerda: o jog some antes da coluna de texto (nada fica embaixo das letras) */ if (flip) { x.save(); x.globalCompositeOperation = "destination-out"; var mk = x.createLinearGradient(G.w * .47, 0, G.w * .53, 0); mk.addColorStop(0, "rgba(0,0,0,0)"); mk.addColorStop(1, "#000"); x.fillStyle = mk; x.fillRect(G.w * .47, 0, G.w * .53, G.h); x.restore(); }
  x = xBase; x.drawImage(jl, 0, 0, G.w, G.h);
  /* 3. o globo/mapa no centro (por cima do jog) */
  x.beginPath(); x.arc(cx, cy, r + .5, 0, 7); x.fillStyle = "#000"; x.fill(); /* nada do fundo aparece através do globo */
  x.drawImage(lens, cx - r, cy - r, r * 2, r * 2);
  if (cut) { /* versão pra texto nativo (nítido): some suave onde o iPhone escreve o texto */ x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "destination-out"; var CW = c.width, CH = c.height;
    if (sz == "M") { var gm = x.createLinearGradient(CW * .54, 0, CW * .64, 0); gm.addColorStop(0, "#000"); gm.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gm; x.fillRect(0, 0, CW * .64, CH); }
    else { var gt = x.createLinearGradient(0, CH * .13, 0, CH * .19); gt.addColorStop(0, "#000"); gt.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gt; x.fillRect(0, 0, CW, CH * .19); var gb = x.createLinearGradient(0, CH * .76, 0, CH * .82); gb.addColorStop(0, "rgba(0,0,0,0)"); gb.addColorStop(1, "#000"); x.fillStyle = gb; x.fillRect(0, CH * .76, CW, CH * .24); }
    x.restore(); }
  return v10hyb(c); }
/* a Tela de Início também recebe as artes do jog (JM médio, JS pequeno) */
var v10_kinds = v10kinds; v10kinds = function (part) { var k = v10_kinds(part); return part == "h" ? k.concat(["JM", "JS", "JMC", "JSC"]) : k; };

/* ================= V10 · Tela Bloqueada em LINHAS (legível): nada de área branca sólida =================
   O iPhone pinta a Bloqueada de branco: área cheia vira bloco estourado e área escura vira véu. Então só linhas e pontinhos:
   terra em pontinhos, litoral firme, fronteiras mais fracas, grade leve; região = rota + rodovias principais; cidade = avenidas principais. */
function v10lockArt(lv, T, OSM) { var N = 216, LS = V10.LS || 1, c = document.createElement("canvas"); c.width = c.height = N * LS; var x = c.getContext("2d"), H = N / 2; x.scale(LS, LS); x.lineCap = "round"; x.lineJoin = "round";
  var g = T.g, far = lv == "mundo" ? Math.min(.97, v9val("mundo") * 1.02) : 1, deg = lv == "mundo" ? 90 : lv == "cid" ? v9val("cid") / 111 : v9val(lv), Rc = H, Rs = Rc * far,
    la0 = lv == "mundo" ? Math.max(-35, Math.min(35, g.la * .6)) : g.la, lo0 = lv == "mundo" ? g.lo + 8 : g.lo, R = deg >= 89 ? Rs : Rs / Math.sin(deg * D), G = v8ortho(la0, lo0, R, H, H);
  var Wc = function (a) { return "rgba(255,255,255," + a + ")"; }, inC = function (p) { return Math.hypot(p.x - H, p.y - H) < Rs - .5; };
  var line = function (pts, ll) { x.beginPath(); var pen = false; pts.forEach(function (q) { var p = ll ? G.P(q[0], q[1]) : G.P(q[1], q[0]); if (p.z > .02 && inC(p)) { pen ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y); pen = true; } else pen = false; }); };
  x.save(); x.beginPath(); x.arc(H, H, Rs, 0, 7); x.clip();
  if (lv != "cid") {
    /* grade leve */ var gs = deg >= 60 ? 30 : deg >= 20 ? 10 : deg >= 6 ? 2 : 1, ext = Math.min(180, deg * 2.4), k;
    for (k = Math.ceil((lo0 - ext) / gs) * gs; k <= lo0 + ext; k += gs) { var L = []; for (var a = -85; a <= 85; a += gs / 8) L.push([a, k]); line(L, 1); x.strokeStyle = Wc(.16); x.lineWidth = 1; x.stroke(); }
    for (k = Math.ceil(Math.max(-85, la0 - ext) / gs) * gs; k <= Math.min(85, la0 + ext); k += gs) { var L2 = []; for (var b = lo0 - ext; b <= lo0 + ext; b += gs / 8) L2.push([k, b]); line(L2, 1); x.strokeStyle = Wc(.16); x.lineWidth = 1; x.stroke(); }
    /* terra em pontinhos (grade fixa na tela: textura sem véu) */ var DT = V10.DET, span = Math.min(85, deg * 1.7), RG = v8region(la0, lo0, span, span * 2 / (DT ? 700 : 300)), st = DT ? (DT.st || 3) * (lv == "mundo" ? .9 : 1) : lv == "mundo" ? 5 : 6;
    for (var y = H - Rs; y < H + Rs; y += st) for (var xx = H - Rs + ((y / st) % 2 ? st / 2 : 0); xx < H + Rs; xx += st) { var q = G.I(xx, y); if (!q || !RG.land(q[0], q[1])) continue; if (DT && DT.none) continue; if (DT && DT.band && RG.din(q[0], q[1]) > deg / DT.band) continue; if (DT && DT.iso) { var dI = RG.din(q[0], q[1]) / (deg / 18), fr = dI - Math.floor(dI); if (fr > .22 && dI > .4) continue; } var rD = DT ? (DT.r || .5) * (DT.grow ? .6 + .7 * Math.min(1, RG.din(q[0], q[1]) / (deg / 9)) : 1) : (lv == "mundo" ? 1.05 : 1.2); x.beginPath(); x.arc(xx, y, rD, 0, 7); x.fillStyle = Wc((DT ? (DT.a || .7) : .62) * Math.pow(q[4], .3)); x.fill(); }
    /* fronteiras de país (continente pra perto) e estados (país/região) */
    var B = V9.B || { pais: [], est: [] };
    if (deg <= 20) { x.setLineDash([3, 4]); B.est.forEach(function (l) { line(l); x.strokeStyle = Wc(.4); x.lineWidth = 1.1; x.stroke(); }); x.setLineDash([]); }
    var bw = DT && DT.bw ? DT.bw * (deg >= 60 ? .6 : 1) : 0, stroke2 = function (w, al, dbl) { if (dbl) { x.strokeStyle = Wc(al); x.lineWidth = w * 3; x.stroke(); x.save(); x.globalCompositeOperation = "destination-out"; x.strokeStyle = "#000"; x.lineWidth = w * 1.3; x.stroke(); x.restore(); } else { x.save(); x.globalCompositeOperation = "destination-out"; x.strokeStyle = "#000"; x.lineWidth = w + 3; x.stroke(); x.restore(); x.strokeStyle = Wc(al); x.lineWidth = w; x.stroke(); } };
    if (DT && DT.bw && deg <= 60) B.est.forEach(function (l) { line(l); if (DT.sdash) x.setLineDash([4, 3]); stroke2(bw * .7, .8, false); x.setLineDash([]); });
    if (DT && DT.bw) B.pais.forEach(function (l) { line(l); stroke2(bw, .95, DT.dbl); });
    else { if (deg <= 60 || DT) B.pais.forEach(function (l) { line(l); x.strokeStyle = Wc(DT ? .5 : .55); x.lineWidth = DT ? (deg >= 60 ? .6 : 1) : 1.4; x.stroke(); });
    if (DT && deg > 20 && deg <= 60) { x.setLineDash([1.5, 2.5]); B.est.forEach(function (l) { line(l); x.strokeStyle = Wc(.3); x.lineWidth = .6; x.stroke(); }); x.setLineDash([]); } }
    if (DT) { /* trópicos e equador tracejados + cidades como pontinhos de luz */ [[0, .45], [23.44, .25], [-23.44, .25]].forEach(function (q) { var L3 = []; for (var b3 = lo0 - 180; b3 <= lo0 + 180; b3 += 1) L3.push([q[0], b3]); x.setLineDash([3, 3]); line(L3, 1); x.strokeStyle = Wc(q[1]); x.lineWidth = .7; x.stroke(); x.setLineDash([]); });
      (DT.cities && typeof CT != "undefined" && CT.length ? CT : []).forEach(function (c3) { var p3 = G.P(c3.la, c3.lo); if (p3.z > .1 && inC(p3)) { x.beginPath(); x.arc(p3.x, p3.y, deg >= 60 ? .9 : 1.3, 0, 7); x.fillStyle = Wc(.95); x.fill(); } }); }
    /* litoral firme */ v8polys().forEach(function (pts) { line(pts); x.strokeStyle = Wc(.95); x.lineWidth = DT ? (lv == "mundo" ? 1.1 : 1.5) : lv == "mundo" ? 1.6 : 2.2; x.stroke(); });
    /* região: só as rodovias principais */ if (lv == "reg" && OSM && OSM.road) OSM.road.filter(function (r) { return r[0] >= 3; }).forEach(function (r) { line(r[1]); x.strokeStyle = Wc(.5); x.lineWidth = 1.3; x.stroke(); });
    /* rota do voo (país e região) */ if (T.A && (lv == "reg" || lv == "pais")) { var A = T.A, P0 = G.P(A.la, A.lo), P1 = G.P(g.la, g.lo); x.setLineDash([6, 5]); x.beginPath(); for (var t = 0; t <= 1.0001; t += .02) { var la = A.la + (g.la - A.la) * t, lo = A.lo + (g.lo - A.lo) * t, p = G.P(la, lo); t ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y); } x.strokeStyle = Wc(1); x.lineWidth = 2.6; x.stroke(); x.setLineDash([]); if (P0.z > 0 && inC(P0)) { x.beginPath(); x.arc(P0.x, P0.y, 5, 0, 7); x.strokeStyle = Wc(1); x.lineWidth = 2.2; x.stroke(); } }
  } else if (OSM && OSM.road) {
    /* cidade (ideia 4 aprovada): água em hachura, ruas em pontinhos, avenidas em linha, ~1,6 km */
    var cl = Math.cos(g.la * D), km = Math.max(1.6, v9val("cid") * 1.33), kp = Rs / km, PP = function (q) { return { x: H + (q[0] - g.lo) * cl * 111.32 * kp, y: H - (q[1] - g.la) * 110.57 * kp }; };
    var path = function (pts, cx) { cx = cx || x; cx.beginPath(); pts.forEach(function (q, i) { var p = PP(q); i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y); }); };
    var m = document.createElement("canvas"); m.width = m.height = N; var mx = m.getContext("2d"); (OSM.water || []).forEach(function (w) { path(w, mx); mx.closePath(); mx.fillStyle = "#fff"; mx.fill(); });
    mx.globalCompositeOperation = "source-in"; mx.strokeStyle = Wc(.45); mx.lineWidth = 1.4; for (var hk = -N; hk < N * 2; hk += 7) { mx.beginPath(); mx.moveTo(hk, 0); mx.lineTo(hk - N, N); mx.stroke(); } x.drawImage(m, 0, 0);
    (OSM.water || []).forEach(function (w) { path(w); x.strokeStyle = Wc(.9); x.lineWidth = 2; x.stroke(); });
    [[0, .14, .8], [1, .3, 1], [2, .5, 1.4], [3, .85, 2.2], [4, .95, 2.8], [5, .95, 3]].forEach(function (cf) { OSM.road.filter(function (r) { return r[0] === cf[0]; }).forEach(function (r) { if (cf[0] < 2) { x.setLineDash([.1, 4]); x.lineWidth = 2; } else { x.setLineDash([]); x.lineWidth = cf[2]; } path(r[1]); x.strokeStyle = Wc(cf[1]); x.stroke(); }); }); x.setLineDash([]);
  }
  x.restore();
  /* borda do globo só no mundo (é o que dá a forma de esfera) */ if (lv == "mundo") { x.beginPath(); x.arc(H, H, Rs - .8, 0, 7); x.strokeStyle = Wc(.55); x.lineWidth = 1.5; x.stroke(); } if (V10.DET && lv == "mundo") { /* aro graduado (cada 5°, maior a cada 30°) */ for (var gi = 0; gi < 72; gi++) { var ga = gi / 72 * Math.PI * 2, big = gi % 6 == 0, r1 = Rs + 3, r2 = Rs + (big ? 8 : 5); if (r2 > H) continue; x.beginPath(); x.moveTo(H + Math.cos(ga) * r1, H + Math.sin(ga) * r1); x.lineTo(H + Math.cos(ga) * r2, H + Math.sin(ga) * r2); x.strokeStyle = Wc(big ? .7 : .35); x.lineWidth = big ? 1.1 : .7; x.stroke(); } }
  /* alvo: anel + ponto (a cidade fica sem mira, pedido 04/12) */ var pm = lv == "cid" ? { z: 0 } : G.P(g.la, g.lo); if (pm.z > 0) { x.beginPath(); x.arc(pm.x, pm.y, 9, 0, 7); x.strokeStyle = Wc(1); x.lineWidth = 2.2; x.stroke(); x.beginPath(); x.arc(pm.x, pm.y, 3.4, 0, 7); x.fillStyle = Wc(1); x.fill(); }
  /* embaixo some suave: o número fica limpo */ if (!V10.NF) { x.globalCompositeOperation = "destination-out"; var fg = x.createLinearGradient(0, N * .58, 0, N * .9); fg.addColorStop(0, "rgba(0,0,0,0)"); fg.addColorStop(1, "rgba(0,0,0,.9)"); x.fillStyle = fg; x.fillRect(0, N * .58, N, N * .42); x.globalCompositeOperation = "source-over"; }
  return c; }

/* ================= V10 · VOO na Tela Bloqueada no MESMO MODELO da Tela de Início (globo do voo), em linhas =================
   moldura justa na rota, terra em pontinhos, litoral, rota em arco levantado com o avião no meio, partida = anel, chegada = mira, etiquetas IATA */
function v10lockVoo(T, o) { o = o || {}; var N = 216, LS = V10.LS || 1, c = document.createElement("canvas"); c.width = c.height = N * LS; var x = c.getContext("2d"), H = N / 2; x.scale(LS, LS); x.lineCap = "round"; x.lineJoin = "round";
  var A = T.A, B = T.g; if (!A || !B) return null; var dg = v8gd(A, B), m = v8mid([A, B]), deg = Math.max(2.5, dg * (o.k || .9) + .8), la0 = m.la - deg * .3, lo0 = m.lo, R = H / Math.sin(deg * D), G = v8ortho(la0, lo0, R, H, H);
  var Wc = function (a) { return "rgba(255,255,255," + a + ")"; }, inC = function (p) { return Math.hypot(p.x - H, p.y - H) < H - .5; };
  var line = function (pts, ll) { x.beginPath(); var pen = false; pts.forEach(function (q) { var p = ll ? G.P(q[0], q[1]) : G.P(q[1], q[0]); if (p.z > .02 && inC(p)) { pen ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y); pen = true; } else pen = false; }); };
  x.save(); x.beginPath(); x.arc(H, H, H, 0, 7); x.clip();
  var gs = deg >= 20 ? 5 : deg >= 6 ? 2 : 1, ext = deg * 2.4, k, GA = V10.GRIDA != null ? V10.GRIDA : o.fine ? 0 : .18; /* Tela de Início (fine) sem quadriculado, igual aos outros mapas (pedido 04/12) */ if (GA > 0) for (k = Math.ceil((lo0 - ext) / gs) * gs; k <= lo0 + ext; k += gs) { var L = []; for (var a = la0 - ext; a <= la0 + ext; a += gs / 8) L.push([a, k]); line(L, 1); x.strokeStyle = Wc(GA); x.lineWidth = 1; x.stroke(); }
  if (GA > 0) for (k = Math.ceil((la0 - ext) / gs) * gs; k <= la0 + ext; k += gs) { var L2 = []; for (var b = lo0 - ext; b <= lo0 + ext; b += gs / 8) L2.push([k, b]); line(L2, 1); x.strokeStyle = Wc(GA); x.lineWidth = 1; x.stroke(); }
  var span = Math.min(85, deg * 1.7), RG = v8region(la0, lo0, span, span * 2 / (o.fine ? 700 : 300)), stV = o.fine ? 4.6 : 6; for (var y = 0; y < N; y += stV) for (var xx = ((Math.round(y / stV)) % 2 ? stV / 2 : 0); xx < N; xx += stV) { var q = G.I(xx, y); if (!q || !RG.land(q[0], q[1])) continue; x.beginPath(); x.arc(xx, y, o.fine ? .4 * (.6 + .7 * Math.min(1, RG.din(q[0], q[1]) / (deg / 9))) : 1.15, 0, 7); x.fillStyle = Wc(o.fine ? .58 : .55); x.fill(); }
  var Bd = V9.B || { est: [] }; x.setLineDash(o.reg ? [] : [3, 4]); if (o.fine) { x.setLineDash([1.5, 2.5]); Bd.est.forEach(function (l) { line(l); x.strokeStyle = Wc(.3); x.lineWidth = .6; x.stroke(); }); x.setLineDash([]); (Bd.pais || []).forEach(function (l) { line(l); x.strokeStyle = Wc(.5); x.lineWidth = 1; x.stroke(); }); } else Bd.est.forEach(function (l) { line(l); if (o.reg) { /* divisa bem marcada: vão escuro dos lados + linha firme */ x.save(); x.globalCompositeOperation = "destination-out"; x.strokeStyle = "#000"; x.lineWidth = 5; x.stroke(); x.restore(); x.strokeStyle = Wc(.82); x.lineWidth = 1.9; x.stroke(); } else { x.strokeStyle = Wc(.35); x.lineWidth = 1; x.stroke(); } }); x.setLineDash([]);
  if (o.reg && !o.fine) (Bd.pais || []).forEach(function (l) { line(l); x.save(); x.globalCompositeOperation = "destination-out"; x.strokeStyle = "#000"; x.lineWidth = 6; x.stroke(); x.restore(); x.strokeStyle = Wc(.9); x.lineWidth = 2.3; x.stroke(); });
  v8polys().forEach(function (pts) { line(pts); x.strokeStyle = Wc(.95); x.lineWidth = o.fine ? 1.5 : 2.2; x.stroke(); });
  /* rodovias principais (opcional): somem suave onde os dados acabam, sem corte reto */ if (o.roads && o.reg && o.reg.road) { var rl = document.createElement("canvas"); rl.width = rl.height = N; var rx = rl.getContext("2d"), sv = x; x = rx; x.lineCap = "round"; o.reg.road.filter(function (r) { return r[0] >= 3; }).forEach(function (r) { line(r[1]); x.strokeStyle = Wc(.5); x.lineWidth = 1.3; x.stroke(); }); x = sv;
    var pc = G.P(B.la, B.lo), fr = rx.createRadialGradient(pc.x, pc.y, N * .12, pc.x, pc.y, N * .42); fr.addColorStop(0, "#000"); fr.addColorStop(1, "rgba(0,0,0,0)"); rx.globalCompositeOperation = "destination-in"; rx.fillStyle = fr; rx.fillRect(0, 0, N, N); x.drawImage(rl, 0, 0); }
  x.restore();
  /* rota: arco levantado de lado (como na Tela de Início) */
  var pa = G.P(A.la, A.lo), pb = G.P(B.la, B.lo), Lr = Math.hypot(pb.x - pa.x, pb.y - pa.y) || 1, nx = -(pb.y - pa.y) / Lr, ny = (pb.x - pa.x) / Lr, sg = nx > 0 ? 1 : -1, lift = Lr * .28;
  var cv = function (t) { return { x: pa.x + (pb.x - pa.x) * t + nx * sg * lift * Math.sin(Math.PI * t), y: pa.y + (pb.y - pa.y) * t + ny * sg * lift * Math.sin(Math.PI * t) }; };
  x.setLineDash([2, 6]); x.beginPath(); x.moveTo(pa.x, pa.y); x.lineTo(pb.x, pb.y); x.strokeStyle = Wc(.4); x.lineWidth = 1.4; x.stroke();
  x.setLineDash([7, 5]); x.beginPath(); for (var t = 0; t <= 1.0001; t += .02) { var p = cv(t); t ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y); } x.strokeStyle = Wc(1); x.lineWidth = 2.6; x.stroke(); x.setLineDash([]);
  /* partida = anel · chegada = mira */
  x.beginPath(); x.arc(pa.x, pa.y, 6, 0, 7); x.strokeStyle = Wc(1); x.lineWidth = 2.2; x.stroke();
  [10, 16].forEach(function (r, i) { x.beginPath(); x.arc(pb.x, pb.y, r, 0, 7); x.strokeStyle = Wc(i ? .5 : 1); x.lineWidth = 2; x.stroke(); }); x.beginPath(); x.arc(pb.x, pb.y, 3.6, 0, 7); x.fillStyle = Wc(1); x.fill();
  [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (v) { x.beginPath(); x.moveTo(pb.x + v[0] * 19, pb.y + v[1] * 19); x.lineTo(pb.x + v[0] * 26, pb.y + v[1] * 26); x.strokeStyle = Wc(1); x.lineWidth = 2; x.stroke(); });
  /* avião no meio do arco, num círculo (igual à Tela de Início) */
  var pm = cv(.5), p2 = cv(.53), ang = Math.atan2(p2.y - pm.y, p2.x - pm.x); x.save(); x.globalCompositeOperation = "destination-out"; x.beginPath(); x.arc(pm.x, pm.y, 15, 0, 7); x.fill(); x.restore();
  x.beginPath(); x.arc(pm.x, pm.y, 14, 0, 7); x.strokeStyle = Wc(1); x.lineWidth = 2.2; x.stroke(); x.save(); x.translate(pm.x, pm.y); x.rotate(ang); x.fillStyle = Wc(1); x.beginPath();
  x.moveTo(9, 0); x.lineTo(2, -1.6); x.lineTo(-2, -8); x.lineTo(-4.5, -8); x.lineTo(-2, -1.6); x.lineTo(-6.5, -1.4); x.lineTo(-8.5, -4); x.lineTo(-10, -4); x.lineTo(-9, 0); x.lineTo(-10, 4); x.lineTo(-8.5, 4); x.lineTo(-6.5, 1.4); x.lineTo(-2, 1.6); x.lineTo(-4.5, 8); x.lineTo(-2, 8); x.lineTo(2, 1.6); x.closePath(); x.fill(); x.restore();
  var RECT = []; var drawUF = function () { if (!o.reg) return; x.font = "800 15px -apple-system,Helvetica"; x.textAlign = "center"; x.textBaseline = "middle"; (Array.isArray(V9UF) ? V9UF : String(V9UF).split("|").map(function (q) { return q.split(";"); })).forEach(function (a_) { var p = G.P(+a_[1], +a_[2]); if (!(p.z > 0 && Math.hypot(p.x - H, p.y - H) < H - 14 && p.y < N * .64)) return;
    var r = [p.x - 14, p.y - 10, 28, 20]; if (RECT.some(function (q) { return r[0] < q[0] + q[2] && r[0] + r[2] > q[0] && r[1] < q[1] + q[3] && r[1] + r[3] > q[1]; })) return; RECT.push(r); x.save(); x.globalCompositeOperation = "destination-out"; x.fillRect(r[0], r[1], r[2], r[3]); x.restore(); x.fillStyle = Wc(.85); x.fillText(a_[0], p.x, p.y + 1); }); };
  /* etiquetas IATA (pílula vazada) */
  if (o.labels !== false) [[pa, pb, (V5IATA[nz(A.n || "")] || String(A.n || "").slice(0, 3)).toUpperCase()], [pb, pa, (V5IATA[nz(T.cy && T.cy.n || "")] || "").toUpperCase()]].forEach(function (e) { if (!e[2]) return; var P = e[0], Q = e[1], ux = P.x - Q.x, uy = P.y - Q.y, l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l; x.font = "800 17px -apple-system,Helvetica"; var tw = x.measureText(e[2]).width + 12, lx = P.x + ux * 20 + (ux >= 0 ? 4 : -tw - 4), ly = P.y + uy * 20 - 11;
    lx = Math.max(16, Math.min(N - 16 - tw, lx)); ly = Math.max(14, Math.min(N * .55, ly)); for (var it_ = 0; it_ < 12; it_++) { var far_ = 0; [[lx, ly], [lx + tw, ly], [lx, ly + 22], [lx + tw, ly + 22]].forEach(function (q) { far_ = Math.max(far_, Math.hypot(q[0] - H, q[1] - H)); }); if (far_ <= H - 6) break; var cx_ = lx + tw / 2 - H, cy_ = ly + 11 - H, l_ = Math.hypot(cx_, cy_) || 1, mv = far_ - (H - 6) + 1; lx -= cx_ / l_ * mv; ly -= cy_ / l_ * mv; } /* etiqueta sempre inteira dentro do círculo */ x.save(); x.globalCompositeOperation = "destination-out"; x.beginPath(); x.roundRect(lx - 2, ly - 2, tw + 4, 26, 7); x.fill(); x.restore(); RECT.push([lx - 4, ly - 4, tw + 8, 30]); x.beginPath(); x.roundRect(lx, ly, tw, 22, 6); x.strokeStyle = Wc(1); x.lineWidth = 1.8; x.stroke(); x.fillStyle = Wc(1); x.textAlign = "left"; x.textBaseline = "middle"; x.fillText(e[2], lx + 6, ly + 11.5); });
  /* sem siglas dos estados (pedido): só as linhas; a única escrita são os aeroportos */
  if (!V10.NF) { x.globalCompositeOperation = "destination-out"; var fg = x.createLinearGradient(0, N * .62, 0, N * .92); fg.addColorStop(0, "rgba(0,0,0,0)"); fg.addColorStop(1, "rgba(0,0,0,.9)"); x.fillStyle = fg; x.fillRect(0, N * .62, N, N * .38); x.globalCompositeOperation = "source-over"; }
  return c; }

/* ================= V10 · duração real do voo ================= */
/* a viagem que leva até a próxima gig (mesma regra do v9target) */
function v10trip(T) { if (!T || !T.cy) return null; var lim = lt(new Date(Date.now() - 3 * 864e5)).slice(0, 16); return (S.trips || []).filter(function (t) { var bb = look(nz(t.to || "")); return t.at && !t.done && bb && bb.n == T.cy.n && t.at.slice(0, 16) >= lim; }).sort(function (a, c) { return a.at < c.at ? -1 : 1; })[0] || null; }
/* "Chega às" preenchido = duração exata; senão, estimativa pela distância (tempo de bloco típico) */
function v10dur(t) { var m = 0; if (t.arr && /^\d{1,2}:\d{2}$/.test(t.arr) && t.at && t.at.length >= 16) { var a = t.at.slice(11, 16).split(":"), b = t.arr.split(":"); m = (+b[0] * 60 + +b[1]) - (+a[0] * 60 + +a[1]); if (m <= 0) m += 1440; }
  else { var A = look(nz(t.from || "")), B = look(nz(t.to || "")); if (!A || !B) return ""; var km = v8gd(A, B) * 111.2; if ((t.kind || "Avião") != "Avião") return ""; m = Math.round((km / 780 + .55) * 60 / 5) * 5; }
  return Math.floor(m / 60) + "H" + (m % 60 ? String(m % 60).padStart(2, "0") : ""); }
/* campo "Chega às" na viagem, logo depois do horário de embarque */
(function () { try { var f = FM.viagem.f, i = f.findIndex(function (q) { return q[0] == "board"; }); if (i >= 0 && !f.some(function (q) { return q[0] == "arr"; })) f.splice(i + 1, 0, ["arr", "Chega às (horário de chegada)", "text", 0, { ph: "Ex: 13:45 · está na passagem. Vazio = estimativa", im: "numeric" }]); } catch (e) { } })();
document.addEventListener("input", function (e) { var el = e.target; if (el && el.id == "g_arr") { var v = el.value.replace(/\D/g, "").slice(0, 4); el.value = v.length > 2 ? v.slice(0, v.length - 2) + ":" + v.slice(-2) : v; } }, true);

/* globo sem névoa: o que é escuro (mar acinzentado, sombra da borda) vira transparente; terra, linhas e marcações ficam */
function v10cut(cv) { var c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; var x = c.getContext("2d"); x.drawImage(cv, 0, 0); var d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (var i = 0; i < p.length; i += 4) { var m = Math.max(p[i], p[i + 1], p[i + 2]); p[i + 3] = Math.round(p[i + 3] * Math.max(0, Math.min(1, (m - 58) / 50))); }
  x.putImageData(d, 0, 0); return c; }

/* árvores reais do OpenStreetMap (raio 2 km), guardadas no aparelho e no Drive */
async function v10trees(g) { var k = "tre:" + g.la.toFixed(3) + "," + g.lo.toFixed(3), c = V9.OSM[k] || await v9get(k); if (c) return V9.OSM[k] = c;
  var dy = 2 / 110.57, dx = 2 / (111.32 * Math.cos(g.la * D)), bb = [g.la - dy, g.lo - dx, g.la + dy, g.lo + dx].map(function (v) { return v.toFixed(4); }).join(","), el = await v9ovp("[out:json][timeout:90];node[\"natural\"=\"tree\"](" + bb + ");out skel qt;", 80000), o = [];
  el.forEach(function (e) { if (e.lat != null) o.push([+e.lon.toFixed(5), +e.lat.toFixed(5)]); }); if (o.length) await v9set(k, o); return V9.OSM[k] = o; }

/* modo Transparente: o iPhone vira tudo em luz/vidro; traço branco com opacidade quase binária fica nítido, meio-tom vira névoa */
function v10crisp(cv, lv) { var c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; var x = c.getContext("2d"); x.drawImage(cv, 0, 0); var d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (var i = 0; i < p.length; i += 4) { var L = Math.max(p[i], p[i + 1], p[i + 2]) * p[i + 3] / 255, a = lv ? (L < 45 ? 0 : L < 105 ? .45 : L < 170 ? .75 : 1) : Math.max(0, Math.min(1, (L - 55) / 50)); p[i] = p[i + 1] = p[i + 2] = 255; p[i + 3] = Math.round(a * 255); }
  x.putImageData(d, 0, 0); return c; }
/* cidade 3D em linhas (contorno dos prédios): o Transparente desenha linhas brancas nítidas, não meio-tom */
function v10edges(cv) { var w = cv.width, h = cv.height, c = document.createElement("canvas"); c.width = w; c.height = h; var x = c.getContext("2d"); x.drawImage(cv, 0, 0); var s = x.getImageData(0, 0, w, h).data, L = new Float32Array(w * h), o = x.createImageData(w, h), q = o.data;
  for (var i = 0; i < w * h; i++) L[i] = (.2126 * s[i * 4] + .7152 * s[i * 4 + 1] + .0722 * s[i * 4 + 2]) * s[i * 4 + 3] / 255;
  for (var y = 1; y < h - 1; y++) for (var X = 1; X < w - 1; X++) { var k = y * w + X, gx = -L[k - w - 1] - 2 * L[k - 1] - L[k + w - 1] + L[k - w + 1] + 2 * L[k + 1] + L[k + w + 1], gy = -L[k - w - 1] - 2 * L[k - w] - L[k - w + 1] + L[k + w - 1] + 2 * L[k + w] + L[k + w + 1], m = Math.hypot(gx, gy), a = Math.max(0, Math.min(1, (m - 70) / 90));
    var tp = Math.max(0, Math.min(1, (L[k] - 150) / 60)) * .35; a = Math.max(a, tp); q[k * 4] = q[k * 4 + 1] = q[k * 4 + 2] = 255; q[k * 4 + 3] = Math.round(a * 255); }
  x.putImageData(o, 0, 0); return c; }

/* ================= V10 · modo Transparente (aprovado 03/12): jog nítido e sutil, cidade 3D em arestas, dados reais ================= */
function v10crispJog(sz, lens, lv, dl) { V10.CRISP = 1; V10.JA = 1; V10.JB = sz == "S" ? 1.6 : 3.2; /* pequenos: moldura mais fraca, o mapa é o protagonista */ V10.JX = 1; V10.JW2 = .05; try { return v10crisp(v10jogArt(sz, lens, lv, dl, false, 1)); } finally { V10.CRISP = 0; V10.JX = 0; } }
/* cidade 3D (opção C): prédios altos (>15 m) como sólidos escuros com arestas brancas grossas, baixos só a base, 1,1 km, sem mira */
function v10city3d(T, OSM, o) { o = o || {}; var N = 1040, c = document.createElement("canvas"); c.width = c.height = N; var x = c.getContext("2d"), H = N / 2, RM = o.RM || 1100, pit = 50 * D, Dd = RM * 1.25, Fc = H * Dd / (RM * .5), EX = 2.4, g = T.g, cl = Math.cos(g.la * D);
  var Xm = function (lo) { return (lo - g.lo) * cl * 111320; }, Ym = function (la) { return (la - g.la) * 110540; }, pr = function (xm, ym, z) { var d = Dd + ym * Math.sin(pit); return [H + Fc * xm / d, H - Fc * (ym * Math.cos(pit) + (z || 0) * EX) / d]; }, W = function (a) { return "rgba(255,255,255," + a + ")"; };
  x.save(); x.beginPath(); x.arc(H, H, H, 0, 7); x.clip(); x.lineJoin = "round"; x.lineCap = "round";
  var B = (OSM.bld || []).map(function (bd) { var P = bd[1].map(function (q) { return [Xm(q[0]), Ym(q[1])]; }), mx = 0, my = 0; P.forEach(function (q) { mx += q[0]; my += q[1]; }); return { h: bd[0], P: P, mx: mx / P.length, my: my / P.length }; }).filter(function (b) { return Math.hypot(b.mx, b.my) < RM; }).sort(function (a, b) { return b.my - a.my; });
  B.forEach(function (bd) { var base = bd.P.map(function (q) { return pr(q[0], q[1], 0); }), top = bd.P.map(function (q) { return pr(q[0], q[1], bd.h); });
    if (bd.h < (o.tall || 15)) { x.beginPath(); base.forEach(function (p, i) { i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }); x.closePath(); x.strokeStyle = W(.3); x.lineWidth = 1.2; x.stroke(); return; }
    for (var k = 0; k < bd.P.length - 1; k++) { var a = bd.P[k], b = bd.P[k + 1]; if (-(b[0] - a[0]) > 0) continue; x.beginPath(); x.moveTo(base[k][0], base[k][1]); x.lineTo(base[k + 1][0], base[k + 1][1]); x.lineTo(top[k + 1][0], top[k + 1][1]); x.lineTo(top[k][0], top[k][1]); x.closePath(); x.fillStyle = "#000"; x.fill(); x.strokeStyle = W(.9); x.lineWidth = o.lw || 2.1; x.stroke(); }
    x.beginPath(); top.forEach(function (p, i) { i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }); x.closePath(); x.fillStyle = "#000"; x.fill(); x.strokeStyle = W(1); x.lineWidth = o.lw || 2.1; x.stroke(); });
  x.restore(); return c; }
/* fuso da gig (aproximado pela longitude; Brasil por região) */
function v10gmt(T) { var lo = T.g.lo, co = String(T.cy && T.cy.co || "").toUpperCase(); var o = co == "BR" || (lo > -74 && lo < -34 && T.g.la < 6 && T.g.la > -34) ? (lo < -67.5 ? -5 : lo < -57.5 && T.g.la > -18 ? -4 : -3) : Math.round(lo / 15); return (o > 0 ? "+" : "") + o; }
/* dados reais da cidade: população (OpenStreetMap, vem do censo), aeroporto → gig e → hotel (linha reta), duração do voo */
async function v10facts(T) { var o = {}, cy = T.cy; if (!cy) return o; try { var rg = await v9osmReg(T.g); var best = null; (rg.place || []).forEach(function (p) { if (!(p[4] > 0)) return; var d = v8gd({ la: p[1], lo: p[2] }, { la: cy.la, lo: cy.lo }) * 111.2; if (d < 25 && (!best || p[4] > best[4])) best = p; }); if (best) o.pop = best[4]; } catch (e) { }
  try { var a = await v7geo("aeroporto " + cy.n, cy); if (a) { o.ag = (v8gd({ la: a[0], lo: a[1] }, T.g) * 111.2).toFixed(1).replace(".", ","); var tr = v10trip(T); if (tr && tr.hotel) { var h = await v7geo(tr.hotel + ", " + cy.n, cy); if (h) o.ah = (v8gd({ la: a[0], lo: a[1] }, { la: h[0], lo: h[1] }) * 111.2).toFixed(1).replace(".", ","); } if (tr) o.vd = v10dur(tr); } } catch (e) { }
  return o; }

/* cidade 2D pro Transparente: avenidas fortes, ruas em pontinhos, água em hachura, contorno da orla */
function v10city2d(T, OSM) { var N = 1040, c = document.createElement("canvas"); c.width = c.height = N; var q = c.getContext("2d"), H = N / 2, km = 1.6, g = T.g, cl = Math.cos(g.la * D), kp = H / km, P = function (pt) { return [H + (pt[0] - g.lo) * cl * 111.32 * kp, H - (pt[1] - g.la) * 110.57 * kp]; };
  q.lineCap = "round"; q.lineJoin = "round"; q.save(); q.beginPath(); q.arc(H, H, H, 0, 7); q.clip(); var path = function (pts, cx) { cx = cx || q; cx.beginPath(); pts.forEach(function (pt, i) { var p = P(pt); i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1]); }); };
  var m = document.createElement("canvas"); m.width = m.height = N; var mx = m.getContext("2d"); (OSM.water || []).forEach(function (w) { path(w, mx); mx.closePath(); mx.fillStyle = "#fff"; mx.fill(); }); mx.globalCompositeOperation = "source-in"; mx.strokeStyle = "rgba(255,255,255,.5)"; mx.lineWidth = 4; for (var h = -N; h < N * 2; h += 22) { mx.beginPath(); mx.moveTo(h, 0); mx.lineTo(h - N, N); mx.stroke(); } q.drawImage(m, 0, 0);
  (OSM.water || []).forEach(function (w) { path(w); q.strokeStyle = "#fff"; q.lineWidth = 6; q.stroke(); });
  [[0, .25, 7], [1, .45, 7], [2, .7, 6], [3, 1, 9], [4, 1, 11], [5, 1, 12]].forEach(function (cf) { (OSM.road || []).filter(function (r) { return r[0] === cf[0]; }).forEach(function (r) { if (cf[0] < 2) { q.setLineDash([.1, 13]); } else q.setLineDash([]); q.lineWidth = cf[2]; path(r[1]); q.strokeStyle = "rgba(255,255,255," + cf[1] + ")"; q.stroke(); }); }); q.setLineDash([]); q.restore(); return c; }

/* Ajustes: zoom em duas seções recolhíveis (Tela de Início e Tela Bloqueada), iguais às outras */
var v10_zui3 = v9zoomUI; v9zoomUI = function () { var h = v10_zui3(), kL = '<div class="row"><div class="grow"><div class="t">Zoom da Tela Bloqueada', kF = '<div class="row"><div class="grow"><div class="t">Fundo cheio nos mapas', kU = '<div class="row"><div class="grow"><div class="t">Ver no widget', i = h.indexOf(kL), j = h.indexOf(kF), u = h.indexOf(kU); if (i < 0 || j < 0) return h;
  var O = v6secO(), sec = function (k, t, sub, icn, body) { return '<details class="v6sec" data-k="' + k + '"' + (O[k] ? " open" : "") + ' ontoggle="v6secT(this)"><summary><span class="v6si">' + ic(icn) + '</span><span class="grow"><b>' + t + '</b><span class="s">' + sub + '</span></span>' + ic("chevR") + '</summary><div class="v6sb2">' + body + "</div></details>"; };
  var ini = h.slice(0, i).replace(/<div class="row"><div class="grow"><div class="t">Zoom dos widgets<\/div>.*?<\/div><\/div><\/div>/, ""), blq = h.slice(i, j).replace(/^<div class="row"><div class="grow"><div class="t">Zoom da Tela Bloqueada<\/div>.*?<\/div><\/div><\/div>/, ""), opts = u > j ? h.slice(j, u) : h.slice(j), upd = u > j ? h.slice(u) : "";
  return sec("zinicio", "Zoom da Tela de Início", "Mundo, continente, país, região e cidade · mapa e cidade 3D/2D", "home", ini + opts) + sec("zbloq", "Zoom da Tela Bloqueada", "Os círculos embaixo do relógio", "clock", blq) + upd; };
try { render(); } catch (e) { }
