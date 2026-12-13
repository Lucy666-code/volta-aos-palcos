/* ================= V21 · ATALHOS RÁPIDOS (12/12/2026, pedido do Nickolas) =================
   #nova=gig | tarefa | post | viagem | contato | evento | cache  →  abre o app na aba certa com o formulário aberto.
   Usado pelo widget "atalhos" do iPhone e pelos atalhos do ícone (segurar o ícone no PC/Android, manifest shortcuts). */
var V21MAP = { gig: ["gig", "gigs"], tarefa: ["tarefa", "tarefas"], post: ["post", "conteudos"], viagem: ["viagem", "gigs"],
  contato: ["contato", "negocios"], evento: ["evt", "tarefas"], cache: ["cache", "negocios"] };
function v21nova() {
  var m = /^#nova=([a-z]+)/.exec(location.hash); if (!m) return;
  var a = V21MAP[m[1]]; if (!a) return;
  history.replaceState(null, "", "#" + a[1]); if (tab != a[1]) swapTab(a[1]);
  setTimeout(function () { try { openForm(a[0]); } catch (e) { } }, 450);
}
window.addEventListener("hashchange", v21nova); setTimeout(v21nova, 750);
