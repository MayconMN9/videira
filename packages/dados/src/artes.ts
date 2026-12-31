/** Ilustrações prontas para avisos e eventos. Quem não tem foto escolhe uma, e nada sai só com texto. */
import { semAcento } from "./formato";

export const ARTES = [
  { id: "folhas", nome: "Videira" },
  { id: "culto", nome: "Culto" },
  { id: "ceia", nome: "Santa Ceia" },
  { id: "celula", nome: "Célula" },
  { id: "palavra", nome: "Palavra" },
  { id: "batismo", nome: "Batismo" },
  { id: "acampamento", nome: "Acampamento" },
  { id: "casais", nome: "Casais" },
  { id: "mulheres", nome: "Mulheres" },
  { id: "chuva", nome: "Mudança" },
] as const;

export type IdArte = (typeof ARTES)[number]["id"] | "videira";

const PISTAS: [RegExp, IdArte][] = [
  [/chuva|cancelad|mudan|mudou|anexo|adiad/, "chuva"],
  [/acamp|retiro|chacara|jovens/, "acampamento"],
  [/batis/, "batismo"],
  [/ceia/, "ceia"],
  [/casa(l|is)/, "casais"],
  [/mulher/, "mulheres"],
  [/celula/, "celula"],
  [/biblia|palavra|estudo|curso|leitura/, "palavra"],
  [/culto|louvor|oracao|vigilia/, "culto"],
];

/** A ilustração que mais combina com o texto. */
export function sugerirArte(texto: string, publico?: string): IdArte {
  const t = semAcento(texto).toLowerCase();
  return PISTAS.find(([p]) => p.test(t))?.[1] ?? (publico === "celula" ? "celula" : "folhas");
}

/** "arte:culto" → "culto". Foto enviada devolve null. */
export function arteDe(imagem: string): IdArte | null {
  const id = imagem.startsWith("arte:") ? imagem.slice(5) : null;
  return id === "videira" || ARTES.some((a) => a.id === id) ? (id as IdArte) : null;
}

export const imagemDoAviso = (a: { imagem?: string | null; titulo: string; texto: string; publico?: string }) => a.imagem || `arte:${sugerirArte(`${a.titulo} ${a.texto}`, a.publico)}`;
export const imagemDoEvento = (e: { capa?: string | null; titulo: string; publico?: string }) => e.capa || `arte:${sugerirArte(`${e.titulo} ${e.publico ?? ""}`)}`;
