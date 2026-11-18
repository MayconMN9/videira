import { temas } from "./gerado";

export * from "./gerado";

export type NomeTema = keyof typeof temas;
export type Cores = { readonly [K in keyof (typeof temas)["light"]]: string };

/** Escolhe o tema pelo modo do sistema e pela opção de contraste aumentado. */
export function escolherTema(escuro: boolean, altoContraste: boolean): NomeTema {
  if (escuro) return altoContraste ? "dark-hc" : "dark";
  return altoContraste ? "light-hc" : "light";
}

export function cores(tema: NomeTema): Cores {
  return temas[tema];
}
