/**
 * Escolhe a fonte de dados:
 * - com VITE_SUPABASE_URL, a chave pública e VITE_IGREJA_ID no .env, usa o banco de verdade;
 * - sem isso, usa a demonstração, com os dados de exemplo guardados no navegador.
 */
import { type Armazenamento, type Repositorio, criarRepositorioDemo } from "@videira/dados";
import { criarRepositorioSupabase } from "@videira/dados/supabase";
import { createClient } from "@supabase/supabase-js";

let repo: Repositorio | null = null;

const CHAVE_DEMO = "videira-painel-demo";

const armazenamentoLocal: Armazenamento = {
  async carregar() {
    try {
      return localStorage.getItem(CHAVE_DEMO);
    } catch {
      return null;
    }
  },
  async salvar(conteudo) {
    try {
      localStorage.setItem(CHAVE_DEMO, conteudo);
    } catch {
      // Sem espaço ou modo privado: a demonstração segue só na memória.
    }
  },
};

export function configSupabase() {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const chave = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;
  const igrejaId = import.meta.env.VITE_IGREJA_ID as string | undefined;
  return url && chave && igrejaId ? { url, chave, igrejaId } : null;
}

export function repositorio(): Repositorio {
  if (repo) return repo;
  const config = configSupabase();
  repo = config
    ? criarRepositorioSupabase({ cliente: createClient(config.url, config.chave), igrejaId: config.igrejaId })
    : criarRepositorioDemo({ armazenamento: armazenamentoLocal });
  return repo;
}

/** Só na demonstração: volta aos dados de exemplo. */
export async function reiniciarDemonstracao() {
  localStorage.removeItem(CHAVE_DEMO);
  const r = repositorio() as Repositorio & { reiniciar?: () => Promise<void> };
  await r.reiniciar?.();
}
