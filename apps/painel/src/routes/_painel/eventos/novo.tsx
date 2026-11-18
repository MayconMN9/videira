import { createFileRoute, Link } from "@tanstack/react-router";
import { dataISO, somarDias } from "@videira/dados";
import { EditorEvento, novoEvento } from "@/componentes/EditorEvento";
import { Cabecalho } from "@/componentes/ui";
import { useRepo } from "@/lib/consultas";
import { useSessao } from "@/lib/sessao";

export const Route = createFileRoute("/_painel/eventos/novo")({ component: Novo });

function Novo() {
  const repo = useRepo();
  const { sessao } = useSessao();
  const fuso = sessao?.igreja.fuso ?? "America/Sao_Paulo";
  const daquiAUmMes = somarDias(dataISO(repo.agora(), fuso), 30);
  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Caminho" className="text-[15px] text-texto-2">
        <Link to="/eventos" className="text-tint no-underline">Eventos</Link> › Novo evento
      </nav>
      <Cabecalho titulo="Novo evento" />
      <EditorEvento id={null} inicial={novoEvento(daquiAUmMes, fuso)} situacao="rascunho" />
    </div>
  );
}
