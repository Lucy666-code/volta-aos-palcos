// Nexus · widget do iPhone (carregador)
// Cole só uma vez: ele baixa sempre a versão mais nova do widget.
const fm = FileManager.local(), arq = fm.joinPath(fm.documentsDirectory(), "vp-widget-code.js");
let codigo = null;
try {
  const r = new Request("https://lucy666-code.github.io/volta-aos-palcos/widget-iphone.js?t=" + Date.now());
  r.timeoutInterval = 6;
  const t = await r.loadString();
  if (t && (t.indexOf("Nexus") >= 0 || t.indexOf("Volta aos Palcos") >= 0) && t.indexOf("Script.complete") > 0) { codigo = t; fm.writeString(arq, t); }
} catch (e) { }
if (!codigo && fm.fileExists(arq)) codigo = fm.readString(arq);
if (codigo) await eval("(async () => {\n" + codigo + "\n})()");
else { const w = new ListWidget(); w.backgroundColor = new Color("#141417"); const a = w.addText("Sem internet pra baixar o widget. Tento de novo já."); a.textColor = Color.white(); a.font = Font.systemFont(12); if (config.runsInWidget) Script.setWidget(w); else w.presentMedium(); Script.complete(); }
