import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { dadosDe, EditorEvento } from "@/componentes/EditorEvento";
import { Cabecalho, CaixaErro, Carregando } from "@/componentes/ui";
import { useRepo } from "@/lib/consultas";

export const Route = createFileRoute("/_painel/eventos/$id/editar")({ component: Editar });

function Editar() {
  const { id } = Route.useParams();
  const repo = useRepo();
  const { data, error, isLoading } = useQuery({ queryKey: ["evento-detalhe", id], queryFn: () => repo.detalheEvento(id) });
  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Caminho" className="text-[15px] text-texto-2">
        <Link to="/eventos" className="text-tint no-underline">Eventos</Link> › {data?.evento.titulo ?? "…"}
      </nav>
      <Cabecalho titulo="Editar evento" />
      {error ? <CaixaErro erro={error} /> : null}
      {isLoading || !data ? <Carregando linhas={8} /> : <EditorEvento key={data.evento.id} id={id} inicial={dadosDe(data.evento)} situacao={data.evento.situacao} />}
    </div>
  );
}
