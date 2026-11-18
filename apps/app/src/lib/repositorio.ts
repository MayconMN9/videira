/**
 * Fonte de dados do app:
 * - com EXPO_PUBLIC_SUPABASE_URL, a chave pública e EXPO_PUBLIC_IGREJA_ID no apps/app/.env, usa o banco de verdade;
 * - sem isso, a demonstração, com os dados de exemplo guardados no aparelho.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { type Armazenamento, type Repositorio, criarRepositorioDemo } from "@videira/dados";

let repo: Repositorio | null = null;
const CHAVE_DEMO = "videira-app-demo";

const armazenamento: Armazenamento = {
  carregar: () => AsyncStorage.getItem(CHAVE_DEMO).catch(() => null),
  salvar: (conteudo) => AsyncStorage.setItem(CHAVE_DEMO, conteudo).catch(() => undefined),
};

export function configSupabase() {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const chave = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  const igrejaId = process.env.EXPO_PUBLIC_IGREJA_ID;
  return url && chave && igrejaId ? { url, chave, igrejaId } : null;
}

export function repositorio(): Repositorio {
  if (repo) return repo;
  const config = configSupabase();
  if (config) {
    require("react-native-url-polyfill/auto");
    const { createClient } = require("@supabase/supabase-js") as typeof import("@supabase/supabase-js");
    const { criarRepositorioSupabase } = require("@videira/dados/supabase") as typeof import("@videira/dados/supabase");
    const cliente = createClient(config.url, config.chave, {
      auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    });
    repo = criarRepositorioSupabase({ cliente, igrejaId: config.igrejaId });
  } else {
    repo = criarRepositorioDemo({ armazenamento });
  }
  return repo;
}

export async function reiniciarDemonstracao() {
  await AsyncStorage.removeItem(CHAVE_DEMO);
  const r = repositorio() as Repositorio & { reiniciar?: () => Promise<void> };
  await r.reiniciar?.();
}
