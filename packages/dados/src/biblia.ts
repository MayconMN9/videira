/**
 * Os 66 livros da Bíblia, com o código USFM (o mesmo da YouVersion: "PSA.23" = Salmo 23),
 * o nome em português, a abreviação e o número de capítulos da tradição Almeida.
 */
import { semAcento } from "./formato";

export interface Livro {
  codigo: string;
  nome: string;
  abrev: string;
  capitulos: number;
  testamento: "antigo" | "novo";
}

const AT: [string, string, string, number][] = [
  ["GEN", "Gênesis", "Gn", 50], ["EXO", "Êxodo", "Êx", 40], ["LEV", "Levítico", "Lv", 27], ["NUM", "Números", "Nm", 36],
  ["DEU", "Deuteronômio", "Dt", 34], ["JOS", "Josué", "Js", 24], ["JDG", "Juízes", "Jz", 21], ["RUT", "Rute", "Rt", 4],
  ["1SA", "1 Samuel", "1Sm", 31], ["2SA", "2 Samuel", "2Sm", 24], ["1KI", "1 Reis", "1Rs", 22], ["2KI", "2 Reis", "2Rs", 25],
  ["1CH", "1 Crônicas", "1Cr", 29], ["2CH", "2 Crônicas", "2Cr", 36], ["EZR", "Esdras", "Ed", 10], ["NEH", "Neemias", "Ne", 13],
  ["EST", "Ester", "Et", 10], ["JOB", "Jó", "Jó", 42], ["PSA", "Salmos", "Sl", 150], ["PRO", "Provérbios", "Pv", 31],
  ["ECC", "Eclesiastes", "Ec", 12], ["SNG", "Cantares", "Ct", 8], ["ISA", "Isaías", "Is", 66], ["JER", "Jeremias", "Jr", 52],
  ["LAM", "Lamentações", "Lm", 5], ["EZK", "Ezequiel", "Ez", 48], ["DAN", "Daniel", "Dn", 12], ["HOS", "Oseias", "Os", 14],
  ["JOL", "Joel", "Jl", 3], ["AMO", "Amós", "Am", 9], ["OBA", "Obadias", "Ob", 1], ["JON", "Jonas", "Jn", 4],
  ["MIC", "Miqueias", "Mq", 7], ["NAM", "Naum", "Na", 3], ["HAB", "Habacuque", "Hc", 3], ["ZEP", "Sofonias", "Sf", 3],
  ["HAG", "Ageu", "Ag", 2], ["ZEC", "Zacarias", "Zc", 14], ["MAL", "Malaquias", "Ml", 4],
];

const NT: [string, string, string, number][] = [
  ["MAT", "Mateus", "Mt", 28], ["MRK", "Marcos", "Mc", 16], ["LUK", "Lucas", "Lc", 24], ["JHN", "João", "Jo", 21],
  ["ACT", "Atos", "At", 28], ["ROM", "Romanos", "Rm", 16], ["1CO", "1 Coríntios", "1Co", 16], ["2CO", "2 Coríntios", "2Co", 13],
  ["GAL", "Gálatas", "Gl", 6], ["EPH", "Efésios", "Ef", 6], ["PHP", "Filipenses", "Fp", 4], ["COL", "Colossenses", "Cl", 4],
  ["1TH", "1 Tessalonicenses", "1Ts", 5], ["2TH", "2 Tessalonicenses", "2Ts", 3], ["1TI", "1 Timóteo", "1Tm", 6], ["2TI", "2 Timóteo", "2Tm", 4],
  ["TIT", "Tito", "Tt", 3], ["PHM", "Filemom", "Fm", 1], ["HEB", "Hebreus", "Hb", 13], ["JAS", "Tiago", "Tg", 5],
  ["1PE", "1 Pedro", "1Pe", 5], ["2PE", "2 Pedro", "2Pe", 3], ["1JN", "1 João", "1Jo", 5], ["2JN", "2 João", "2Jo", 1],
  ["3JN", "3 João", "3Jo", 1], ["JUD", "Judas", "Jd", 1], ["REV", "Apocalipse", "Ap", 22],
];

export const LIVROS: Livro[] = [
  ...AT.map(([codigo, nome, abrev, capitulos]) => ({ codigo, nome, abrev, capitulos, testamento: "antigo" as const })),
  ...NT.map(([codigo, nome, abrev, capitulos]) => ({ codigo, nome, abrev, capitulos, testamento: "novo" as const })),
];

const PorCodigo = new Map(LIVROS.map((l) => [l.codigo, l]));

export function livro(codigo: string): Livro | null {
  return PorCodigo.get(codigo.toUpperCase()) ?? null;
}

/** "PSA.23" → { livro: Salmos, capitulo: 23 }; nulo se o livro ou o capítulo não existem. */
export function abrirReferencia(ref: string): { livro: Livro; capitulo: number } | null {
  const [codigo = "", cap = ""] = ref.split(".");
  const l = livro(codigo);
  const n = Number(cap);
  if (!l || !Number.isInteger(n) || n < 1 || n > l.capitulos) return null;
  return { livro: l, capitulo: n };
}

/** "PSA.23" → "Salmo 23"; "JHN.15" → "João 15". */
export function tituloDoCapitulo(ref: string): string {
  const r = abrirReferencia(ref);
  if (!r) return ref;
  return r.livro.codigo === "PSA" ? `Salmo ${r.capitulo}` : `${r.livro.nome} ${r.capitulo}`;
}

/** "PSA.23" + 1 → "Salmos 23.1" (o formato dos marcadores). */
export function referenciaHumana(ref: string, versiculo?: number | null): string {
  const r = abrirReferencia(ref);
  if (!r) return ref;
  return `${r.livro.nome} ${r.capitulo}${versiculo ? `.${versiculo}` : ""}`;
}

/** O capítulo anterior ou o seguinte, passando de um livro para o outro. */
export function capituloVizinho(ref: string, passo: 1 | -1): string | null {
  const r = abrirReferencia(ref);
  if (!r) return null;
  const n = r.capitulo + passo;
  if (n >= 1 && n <= r.livro.capitulos) return `${r.livro.codigo}.${n}`;
  const i = LIVROS.indexOf(r.livro) + passo;
  const outro = LIVROS[i];
  if (!outro) return null;
  return `${outro.codigo}.${passo === 1 ? 1 : outro.capitulos}`;
}

/**
 * Lê uma referência escrita por gente: "Salmos 23.1", "Sl 23:1", "1 Coríntios 13", "joao 3 16".
 * Devolve o capítulo no formato USFM e o versículo, se houver. "Jo" é João; "Jó" é Jó.
 */
export function lerReferencia(texto: string): { capitulo: string; versiculo: number | null } | null {
  const bruto = texto.toLowerCase().replace(/\s+/g, " ").trim();
  const m = bruto.match(/^([1-3]?\s?[a-zà-ÿ][a-zà-ÿ ]*?)\s*(\d+)(?:\s*[.:, ]\s*(\d+))?$/);
  if (!m) return null;
  const nome = (m[1] ?? "").replace(/\s+/g, "");
  const semA = semAcento(nome);
  const chave = (s: string) => s.toLowerCase().replace(/\s+/g, "");
  const novosPrimeiro = [...LIVROS.filter((x) => x.testamento === "novo"), ...LIVROS.filter((x) => x.testamento === "antigo")];
  const l =
    LIVROS.find((x) => chave(x.nome) === nome || chave(x.abrev) === nome) ??
    novosPrimeiro.find((x) => semAcento(chave(x.nome)) === semA || semAcento(chave(x.abrev)) === semA) ??
    (semA.length >= 3 ? (LIVROS.find((x) => semAcento(chave(x.nome)).startsWith(semA)) ?? null) : null);
  const cap = Number(m[2]);
  if (!l || cap < 1 || cap > l.capitulos) return null;
  return { capitulo: `${l.codigo}.${cap}`, versiculo: m[3] ? Number(m[3]) : null };
}
