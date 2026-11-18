import type { Sessao } from "@videira/dados";
import { createContext, type ReactNode, use, useEffect, useState } from "react";
import { repositorio } from "./repositorio";

interface EstadoSessao {
  carregando: boolean;
  sessao: Sessao | null;
}

const Contexto = createContext<EstadoSessao>({ carregando: true, sessao: null });

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoSessao>({ carregando: true, sessao: null });
  useEffect(() => {
    const repo = repositorio();
    let vivo = true;
    repo.sessao().then(
      (sessao) => vivo && setEstado({ carregando: false, sessao }),
      () => vivo && setEstado({ carregando: false, sessao: null }),
    );
    const parar = repo.aoMudarSessao((sessao) => vivo && setEstado({ carregando: false, sessao }));
    return () => {
      vivo = false;
      parar();
    };
  }, []);
  return <Contexto value={estado}>{children}</Contexto>;
}

export function useSessao() {
  return use(Contexto);
}

export function usePessoa() {
  return use(Contexto).sessao?.pessoa ?? null;
}
