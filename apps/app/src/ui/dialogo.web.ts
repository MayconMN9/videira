/** Perguntas e avisos na web, dentro da página: com a cara do app, e onde o confirm do navegador é bloqueado. */
import { type Cores, cores, escolherTema } from "@videira/tokens";
import { SERIF_FORTE } from "./tema";

function abrir({ titulo, texto, botao, cancelar, destrutivo }: { titulo: string; texto: string; botao: string; cancelar?: string; destrutivo?: boolean }): Promise<boolean> {
  const c: Cores = cores(escolherTema(matchMedia("(prefers-color-scheme: dark)").matches, matchMedia("(prefers-contrast: more)").matches));
  return new Promise((resolve) => {
    const d = document.createElement("dialog");
    d.setAttribute("aria-label", titulo);
    Object.assign(d.style, { border: "0", borderRadius: "28px", padding: "28px 24px 20px", width: "min(360px, calc(100vw - 40px))", boxSizing: "border-box", background: c.bgElevated, color: c.labelPrimary, fontFamily: "system-ui, sans-serif", textAlign: "center" });
    const h = document.createElement("h2");
    h.textContent = titulo;
    Object.assign(h.style, { margin: "0 0 8px", fontFamily: SERIF_FORTE, fontSize: "22px", lineHeight: "30px", fontWeight: "normal" });
    const p = document.createElement("p");
    p.textContent = texto;
    Object.assign(p.style, { margin: "0 0 20px", fontSize: "16px", lineHeight: "24px", color: c.labelSecondary });
    const fazer = (nome: string, valor: boolean, fundo: string, cor: string) => {
      const b = document.createElement("button");
      b.textContent = nome;
      Object.assign(b.style, { display: "block", width: "100%", minHeight: "50px", border: "0", borderRadius: "999px", fontSize: "17px", fontWeight: "600", cursor: "pointer", background: fundo, color: cor, fontFamily: "inherit" });
      b.onclick = () => { resolve(valor); d.close(); };
      return b;
    };
    d.append(h, p, fazer(botao, true, destrutivo ? c.fillDanger : c.fillPrimary, destrutivo ? c.labelOnDanger : c.labelOnPrimary));
    if (cancelar) d.append(fazer(cancelar, false, "transparent", c.tint));
    d.onclick = (e) => { if (e.target === d) d.close(); };
    d.onclose = () => { resolve(false); d.remove(); };
    document.body.append(d);
    d.showModal();
  });
}

export const confirmar = ({ titulo, texto, botao, destrutivo = false }: { titulo: string; texto: string; botao: string; destrutivo?: boolean }): Promise<boolean> =>
  abrir({ titulo, texto, botao, cancelar: "Cancelar", destrutivo });

export function avisar(titulo: string, texto: string) {
  void abrir({ titulo, texto, botao: "Entendi" });
}
