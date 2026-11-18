/**
 * Servidor local de teste: o painel (porta 3000) e o app na versão para navegador (porta 8090), juntos.
 *
 *   bun run servidor:preparar   # gera os arquivos (rode de novo depois de mudar o código ou o .env)
 *   bun run servidor            # sobe os dois e mostra os endereços para abrir no celular e no computador
 *
 * Portas diferentes: PORTA_PAINEL=4000 PORTA_APP=4100 bun run servidor
 */
import { existsSync, statSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { join, normalize, sep } from "node:path";

const raiz = join(import.meta.dir, "..");
const PORTA_PAINEL = Number(process.env.PORTA_PAINEL ?? 3000);
const PORTA_APP = Number(process.env.PORTA_APP ?? 8090);
const servidorPainel = join(raiz, "apps", "painel", ".output", "server", "index.mjs");
const pastaApp = join(raiz, "apps", "app", "dist");

const faltando = [
  existsSync(servidorPainel) ? null : "painel (apps/painel/.output)",
  existsSync(join(pastaApp, "index.html")) ? null : "app web (apps/app/dist)",
].filter(Boolean);
if (faltando.length) {
  console.error(`Falta gerar: ${faltando.join(" e ")}.\nRode antes: bun run servidor:preparar`);
  process.exit(1);
}

// Painel: o próprio servidor do TanStack Start, rodando no Bun.
const painel = Bun.spawn([process.execPath, servidorPainel], {
  cwd: join(raiz, "apps", "painel"),
  env: { ...process.env, PORT: String(PORTA_PAINEL), NITRO_PORT: String(PORTA_PAINEL), HOST: "0.0.0.0", NITRO_HOST: "0.0.0.0" },
  stdout: "inherit",
  stderr: "inherit",
});

// App web: arquivos estáticos. Rotas do app (como /biblia ou /voce) voltam para o index.html.
Bun.serve({
  port: PORTA_APP,
  hostname: "0.0.0.0",
  async fetch(req) {
    let caminho: string;
    try {
      caminho = decodeURIComponent(new URL(req.url).pathname);
    } catch {
      return new Response("Endereço inválido", { status: 400 });
    }
    const arquivo = normalize(join(pastaApp, caminho));
    const dentro = arquivo === pastaApp || arquivo.startsWith(pastaApp + sep);
    if (dentro && caminho !== "/" && existsSync(arquivo) && statSync(arquivo).isFile()) {
      const fixo = caminho.startsWith("/_expo/static/") || caminho.startsWith("/assets/");
      return new Response(Bun.file(arquivo), {
        headers: { "cache-control": fixo ? "public, max-age=31536000, immutable" : "no-cache" },
      });
    }
    return new Response(Bun.file(join(pastaApp, "index.html")), {
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" },
    });
  },
});

const ips = Object.values(networkInterfaces())
  .flat()
  .filter((i) => i && i.family === "IPv4" && !i.internal)
  .map((i) => (i as { address: string }).address);

console.log(`
Videira Goianira — servidor de teste ligado

  Painel (computador):   http://localhost:${PORTA_PAINEL}
  App (navegador):       http://localhost:${PORTA_APP}
${ips.map((ip) => `\n  Na rede ou no Tailscale (${ip}):\n    painel  http://${ip}:${PORTA_PAINEL}\n    app     http://${ip}:${PORTA_APP}`).join("\n")}

Para parar: Ctrl+C
`);

function parar() {
  painel.kill();
  process.exit(0);
}
process.on("SIGINT", parar);
process.on("SIGTERM", parar);
await painel.exited;
console.error("O painel parou. Veja a mensagem acima.");
process.exit(1);
