import { mesISO, type Repositorio } from "@videira/dados";
import { useQueryClient } from "@tanstack/react-query";
import { useSessao } from "./sessao";
import { repositorio } from "./repositorio";

export function useRepo(): Repositorio {
  return repositorio();
}

/** Mês corrente no fuso da igreja ("2026-11"). Na demonstração, o relógio fica em novembro de 2026. */
export function useMesAtual(): string {
  const { sessao } = useSessao();
  return mesISO(repositorio().agora(), sessao?.igreja.fuso);
}

/** Depois de gravar, recarrega tudo o que pode ter mudado. */
export function useRecarregar() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries();
}

export function mensagem(erro: unknown): string {
  return erro instanceof Error ? erro.message : "Algo deu errado. Tente de novo.";
}
