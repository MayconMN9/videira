import { useQueryClient } from "@tanstack/react-query";
import { repositorio } from "./repositorio";

export const useRepo = () => repositorio();

export function useRecarregar() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries();
}

export function mensagem(erro: unknown): string {
  return erro instanceof Error ? erro.message : "Algo deu errado. Tente de novo.";
}
