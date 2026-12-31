/** Confirmação dentro da página, no lugar do confirm do navegador. */
export function perguntar(texto: string, botao: string): Promise<boolean> {
  return new Promise((resolve) => {
    const d = document.createElement("dialog");
    d.className = "m-auto w-[min(400px,calc(100vw-40px))] rounded-xl bg-superficie p-6 text-texto shadow-[var(--shadow-floating)] backdrop:bg-veu";
    const p = document.createElement("p");
    p.className = "mb-5 text-[17px]";
    p.textContent = texto;
    const linha = document.createElement("div");
    linha.className = "flex justify-end gap-3";
    const fazer = (nome: string, valor: boolean, classe: string) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `min-h-11 rounded-full px-5 font-semibold ${classe}`;
      b.textContent = nome;
      b.onclick = () => { resolve(valor); d.close(); };
      return b;
    };
    linha.append(fazer("Cancelar", false, "text-tint"), fazer(botao, true, "bg-primaria text-sobre-primaria"));
    d.append(p, linha);
    d.onclose = () => { resolve(false); d.remove(); };
    document.body.append(d);
    d.showModal();
  });
}
