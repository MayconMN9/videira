/** Tema do painel: segue o sistema (claro/escuro e contraste aumentado), ou a escolha guardada. */
export type Preferencia = "sistema" | "claro" | "escuro";

const CHAVE = "videira-painel-tema";

export function lerPreferencia(): Preferencia {
  try {
    const v = localStorage.getItem(CHAVE);
    return v === "claro" || v === "escuro" ? v : "sistema";
  } catch {
    return "sistema";
  }
}

export function aplicarTema(pref: Preferencia = lerPreferencia()) {
  const escuro = pref === "escuro" || (pref === "sistema" && matchMedia("(prefers-color-scheme: dark)").matches);
  const contraste = matchMedia("(prefers-contrast: more)").matches;
  document.documentElement.dataset.theme = `${escuro ? "dark" : "light"}${contraste ? "-hc" : ""}`;
  document.documentElement.style.colorScheme = escuro ? "dark" : "light";
}

export function guardarPreferencia(pref: Preferencia) {
  try {
    localStorage.setItem(CHAVE, pref);
  } catch {
    // ignora
  }
  aplicarTema(pref);
}

/** Roda antes de a página aparecer, para não piscar o tema errado. */
export const SCRIPT_TEMA = `(()=>{try{var p=localStorage.getItem("${CHAVE}")||"sistema";var e=p==="escuro"||(p==="sistema"&&matchMedia("(prefers-color-scheme: dark)").matches);var c=matchMedia("(prefers-contrast: more)").matches;document.documentElement.dataset.theme=(e?"dark":"light")+(c?"-hc":"");document.documentElement.style.colorScheme=e?"dark":"light"}catch(_){}})()`;
