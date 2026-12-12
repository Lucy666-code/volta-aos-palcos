/* ================= V19 · ABRIR GIG PELO AVISO DO JARVIS (12/12/2026, pedido do Nickolas) =================
   O Jarvis cadastra a gig pelo Mac e manda um aviso pro celular. Tocar no aviso abre o app em #gig=ID:
   vai pra aba Gigs e abre a ficha da gig. Se a gig ainda não chegou pela sincronização, puxa e espera até 20 s. */
function v19gig() {
  var m = location.hash.match(/^#gig=([\w-]+)/); if (!m) return;
  var id = m[1], t0 = Date.now(), puxou = false;
  history.replaceState(null, "", "#gigs"); if (tab != "gigs") swapTab("gigs");
  (function tenta() {
    var g = (S.gigs || []).filter(function (x) { return x.id == id; })[0];
    if (g) { setTimeout(function () { try { openForm("gig", id); } catch (e) { } }, 380); return; }
    if (!puxou) { puxou = true; try { cloudSync(); } catch (e) { } }
    if (Date.now() - t0 > 20000) { toast("A gig ainda não chegou. Puxa a tela pra atualizar.", "err"); return; }
    setTimeout(tenta, 800);
  })();
}
window.addEventListener("hashchange", v19gig); setTimeout(v19gig, 700);
/* aviso tocado com o app já aberto: o service worker manda o endereço pra cá */
try { navigator.serviceWorker && navigator.serviceWorker.addEventListener("message", function (e) {
  var u = e.data && e.data.abrir; if (!u) return; var h = String(u).replace(/^[^#]*#?/, "");
  if (h) { if (location.hash.slice(1) == h) v19gig(); else location.hash = h; } }); } catch (e) { }
