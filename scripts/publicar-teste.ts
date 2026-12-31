/**
 * Junta o app e o painel numa pasta só de arquivos (publicar/), para uma hospedagem gratuita sem servidor:
 *   /         app do membro
 *   /painel/  painel da igreja
 * É a demonstração: só dados de exemplo, guardados no navegador de quem abre.
 */
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";

const raiz = join(import.meta.dir, "..");
const saida = join(raiz, "publicar");
if (existsSync(join(raiz, ".env")) || existsSync(join(raiz, "apps/app/.env"))) {
  console.error("Há um .env nesta pasta. A versão de teste é só com dados de exemplo: rode sem os arquivos .env.");
  process.exit(1);
}
const rodar = (pasta: string, comando: string[], env = {}) => {
  const r = Bun.spawnSync(comando, { cwd: join(raiz, pasta), env: { ...process.env, ...env }, stdout: "inherit", stderr: "inherit" });
  if (r.exitCode !== 0) process.exit(r.exitCode ?? 1);
};
rodar("apps/app", ["bun", "run", "exportar-web"], { EXPO_NO_TELEMETRY: "1" });
rodar("apps/painel", ["bun", "run", "build"], { PAINEL_ESTATICO: "1" });

rmSync(saida, { recursive: true, force: true });
cpSync(join(raiz, "apps/app/dist"), saida, { recursive: true });
const painel = join(saida, "painel");
cpSync(join(raiz, "apps/painel/dist/client"), painel, { recursive: true });
rmSync(join(painel, "_shell.html"), { force: true });
const casca = readFileSync(join(raiz, "apps/painel/dist/client/_shell.html"));
// Uma cópia por página faz o endereço abrir direto em qualquer hospedagem; 404.html cobre o resto.
for (const rota of ["", "entrar", "lancamentos", "contas", "membros", "eventos", "eventos/novo", "relatorios", "avisos"]) {
  mkdirSync(join(painel, rota), { recursive: true });
  writeFileSync(join(painel, rota, "index.html"), casca);
}
writeFileSync(join(painel, "404.html"), casca);
for (const rota of [
  "boas-vindas", "telefone", "codigo", "consentimento", "visitante", "explorar", "celulas", "avisos", "agenda", "biblia", "comunidade", "comunidade/celulas", "contribuir", "ingressos",
  ...["", "/contas", "/tesouraria", "/aprovar", "/despesa", "/chamada", "/aviso", "/checkin", "/contribuicoes", "/privacidade"].map((x) => `voce${x}`),
]) {
  mkdirSync(join(saida, rota), { recursive: true });
  cpSync(join(saida, "index.html"), join(saida, rota, "index.html"));
}
cpSync(join(saida, "index.html"), join(saida, "404.html"));
writeFileSync(join(saida, "robots.txt"), "User-agent: *\nDisallow: /\n");
console.log("Pronto: pasta publicar/ (app em / e painel em /painel/).");
