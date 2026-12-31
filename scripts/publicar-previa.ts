/**
 * Prepara publicar/ (rode antes `bun run publicar:teste`) para abrir dentro de um quadro, num endereço que não é nosso,
 * como a prévia do Claude: caminhos relativos, nomes de arquivo simples e navegação sem mexer no endereço da página.
 * Sai em previa/app e previa/painel. Só dados de exemplo.
 */
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, extname, join, relative } from "node:path";

const raiz = join(import.meta.dir, "..");
const origem = join(raiz, "publicar");
const listar = (d: string): string[] => readdirSync(d).flatMap((n) => { const c = join(d, n); return statSync(c).isDirectory() ? listar(c) : [c]; });

const ponte = (inicio: string) => `(()=>{
const B=new URL("./",document.currentScript.src||location.href).href;self.__B=B;
const O="https://videira.teste";let atual=new URL(${JSON.stringify(inicio)},O);
const real=self.location;
self.__L={get href(){return atual.href},set href(v){this.assign(v)},get pathname(){return atual.pathname},get search(){return atual.search},get hash(){return atual.hash},origin:O,protocol:"https:",host:atual.host,hostname:atual.hostname,port:"",
 assign(v){const u=new URL(v,atual);if(u.origin===O){atual=u;real.reload()}else{const a=document.createElement("a");a.href=u.href;a.target="_blank";a.rel="noopener";a.click()}},replace(v){this.assign(v)},reload(){real.reload()},toString(){return atual.href}};
const H=History.prototype;for(const n of["pushState","replaceState"]){const f=H[n];H[n]=function(s,t,u){if(u!=null){const x=new URL(u,atual);if(x.origin===O)atual=x}return f.call(this,{...(s||{}),__u:atual.pathname+atual.search+atual.hash},"")}}
addEventListener("popstate",e=>{const u=e.state&&e.state.__u;if(u)atual=new URL(u,O)},true);
const clicar=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){
 if(this.download&&/\\.(jpe?g|png)$/i.test(this.download)){const d=document.createElement("dialog");d.style.cssText="border:0;border-radius:24px;padding:16px;max-width:min(420px,92vw);text-align:center;font:600 16px/1.4 system-ui";const i=new Image();i.src=this.href;i.alt="Imagem para compartilhar";i.style.cssText="width:100%;border-radius:14px;display:block;margin-bottom:12px";const p=document.createElement("p");p.style.margin="0 0 8px";p.textContent="Segure o dedo na imagem para salvar ou enviar";const b=document.createElement("button");b.textContent="Fechar";b.style.cssText="min-height:48px;width:100%;border:0;border-radius:999px;font:inherit;background:#007434;color:#fff";b.onclick=()=>d.close();d.onclose=()=>d.remove();d.append(i,p,b);document.body.append(d);d.showModal();return}
 return clicar.call(this)};
})();`;

function montar(nome: string, pasta: string, prefixo: string, arquivos: string[], inicio: string, busca: string) {
  const saida = join(raiz, "previa", nome);
  rmSync(saida, { recursive: true, force: true });
  mkdirSync(join(saida, "f"), { recursive: true });
  // Endereço antigo → nome simples. No painel os módulos se importam pelo nome, então ele fica igual.
  const novo = new Map<string, string>();
  arquivos.forEach((a, i) => {
    const simples = nome === "painel" ? basename(a).replace(/^_/, "p_") : `${i}${extname(a)}`;
    novo.set(prefixo + relative(pasta, a), `f/${simples}`);
  });
  let roteador = 0;
  const nomes = [...novo.keys()].sort((a, b) => b.length - a.length);
  for (const a of arquivos) {
    const destino = join(saida, novo.get(prefixo + relative(pasta, a)) as string);
    if (extname(a) !== ".js") { copyFileSync(a, destino); continue; }
    let s = readFileSync(a, "utf8");
    for (const n of nomes) for (const q of ['"', "`", "'"]) s = s.replaceAll(q + n + q, `(self.__B+"${novo.get(n)}")`);
    s = s.replace(/\bwindow\.location\b/g, "self.__L").replace(/(?<![\w.$])location\.(?=pathname|search|hash|href|assign|replace|reload|origin|host|protocol)/g, "self.__L.");
    if (nome === "painel") s = s.replace(/(["'`])\.\/_/g, "$1./p_").replace(/(["'`])assets\/([^"'`]+)\1/g, (_, q, x) => `${q}f/${x.replace(/^_/, "p_")}${q}`).replace(/(["'`])\/painel\/\1(?=\s*\+)/g, "(self.__B)");
    // O roteador do painel lê o endereço por uma variável; aponta para o nosso.
    s = s.replace(/\$\{\w+\.location\.pathname\}\$\{\w+\.location\.search\}\$\{\w+\.location\.hash\}/g, () => { roteador += 1; return "${self.__L.pathname}${self.__L.search}${self.__L.hash}"; });
    writeFileSync(destino, s);
  }
  if (nome === "painel" && !roteador) throw new Error("O roteador do painel mudou: confira como ele lê o endereço.");
  for (const a of arquivos.filter((x) => x.endsWith(".css"))) {
    const d = join(saida, novo.get(prefixo + relative(pasta, a)) as string);
    let s = readFileSync(d, "utf8");
    for (const n of nomes) s = s.replaceAll(n, (novo.get(n) as string).slice(2));
    writeFileSync(d, s);
  }
  let html = readFileSync(join(pasta, "index.html"), "utf8");
  for (const n of nomes) html = html.replaceAll(n, `./${novo.get(n)}`);
  html = html.replace(/<link rel="icon"[^>]*>/g, "").replace(/, viewport-fit=cover/g, "").replace('lang="en"', 'lang="pt-BR"')
    .replace(/<title>[^<]*<\/title>/, (t) => `${t}<meta name="claude:search" content="${busca}"><script src="./ponte.js"></script>`);
  writeFileSync(join(saida, "index.html"), html);
  writeFileSync(join(saida, "ponte.js"), ponte(inicio));
  console.log(`previa/${nome}: ${listar(saida).length} arquivos`);
}

const doApp = [...listar(join(origem, "_expo")), ...listar(join(origem, "assets"))].filter((a) => !a.endsWith(".map"));
montar("app", origem, "/", doApp, "/", "Demonstração do aplicativo da igreja Videira Goianira, em português, com dados de exemplo. Tem avisos com imagem, Bíblia, célula, agenda, eventos com ingresso e contribuição simulada. App de igreja para celular.");
montar("painel", join(origem, "painel"), "/painel/", listar(join(origem, "painel/assets")), "/painel/", "Demonstração do painel da igreja Videira Goianira, em português, com dados de exemplo. Tem membros, tesouraria, contas a pagar, eventos, avisos e relatórios. Sistema de gestão de igreja para computador.");
