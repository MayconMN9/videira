/**
 * Gera packages/tokens/src/gerado.ts e packages/tokens/tokens.css a partir de
 * design-system/tokens.json (a fonte única). Rode com: bun run tokens
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Valor = string | Record<string, string>;
interface Token {
  name: string;
  value: Valor;
}

const raiz = join(import.meta.dir, "..", "..");
const fonte = JSON.parse(readFileSync(join(raiz, "design-system", "tokens.json"), "utf8"));

const temas: string[] = fonte.color.themes.map((t: { id: string }) => t.id);
const cores: Token[] = fonte.color.tokens;

function camel(nome: string): string {
  return nome.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
}

// Resolve var(--x) e {x} dentro do mesmo tema.
function valorNoTema(token: Token, tema: string, vistos = new Set<string>()): string {
  const bruto = typeof token.value === "string" ? token.value : token.value[tema];
  if (bruto === undefined) throw new Error(`Token ${token.name} sem valor no tema ${tema}`);
  const ref = /^var\(--([a-z0-9-]+)\)$/.exec(bruto.trim()) ?? /^\{([a-z0-9-]+)\}$/.exec(bruto.trim());
  if (!ref) return bruto.trim();
  const alvo = cores.find((c) => c.name === ref[1]);
  if (!alvo || vistos.has(alvo.name)) throw new Error(`Referência inválida em ${token.name}: ${bruto}`);
  vistos.add(alvo.name);
  return valorNoTema(alvo, tema, vistos);
}

const px = (v: string) => Number.parseFloat(v);
const escala = (grupo: { tokens: { name: string; value: string }[] }, prefixo: string) =>
  Object.fromEntries(grupo.tokens.map((t) => [camel(t.name.replace(prefixo, "")), px(t.value)]));

const temasTs = Object.fromEntries(
  temas.map((tema) => [tema, Object.fromEntries(cores.map((c) => [camel(c.name), valorNoTema(c, tema)]))]),
);

const tipografia = Object.fromEntries(
  fonte.type.groups.flatMap((g: { family: string; styles: Record<string, string | number>[] }) =>
    g.styles.map((s) => [
      camel(String(s.name)),
      {
        familia: g.family,
        fontSize: px(String(s.fontSize)),
        lineHeight: px(String(s.lineHeight)),
        fontWeight: String(s.fontWeight),
      },
    ]),
  ),
);

const sombras = Object.fromEntries(
  fonte.shadow.tokens.map((s: { name: string; value: Record<string, string> }) => [camel(s.name.replace("shadow-", "")), s.value]),
);

const saida = `// Arquivo gerado por packages/tokens/gerar.ts a partir de design-system/tokens.json.
// Não edite à mão: mude tokens.json e rode \`bun run tokens\`.

export const temas = ${JSON.stringify(temasTs, null, 2)} as const;

export const espaco = ${JSON.stringify(escala(fonte.spacing, "space-"), null, 2)} as const;

export const raio = ${JSON.stringify(escala(fonte.radius, "radius-"), null, 2)} as const;

export const medida = ${JSON.stringify(escala(fonte.size, ""), null, 2)} as const;

export const tipografia = ${JSON.stringify(tipografia, null, 2)} as const;

export const sombra = ${JSON.stringify(sombras, null, 2)} as const;

export const familias = ${JSON.stringify(fonte.type.families, null, 2)} as const;
`;

writeFileSync(join(import.meta.dir, "src", "gerado.ts"), saida);
copyFileSync(join(raiz, "design-system", "tokens.css"), join(import.meta.dir, "tokens.css"));
// A fonte de leitura vai junto, porque tokens.css a aponta por caminho relativo.
mkdirSync(join(import.meta.dir, "fonts"), { recursive: true });
for (const f of fonte.type.fonts as { file: string }[]) {
  copyFileSync(join(raiz, "design-system", f.file), join(import.meta.dir, f.file));
}
console.log(`Tokens gerados: ${cores.length} cores em ${temas.length} temas.`);
