import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { editaEventos, imagemDoEvento, intervaloCurto, reais, type ResumoEvento } from "@videira/dados";
import { Plus } from "lucide-react";
import { Botao, Cabecalho, CaixaErro, Carregando, Chips, Selo, Vazio } from "@/componentes/ui";
import { Imagem } from "@/componentes/imagem";
import { useRepo } from "@/lib/consultas";
import { useSessao } from "@/lib/sessao";
import { cn } from "@/lib/utils";

type Filtro = "todos" | "abertos" | "rascunhos" | "encerrados";

export const Route = createFileRoute("/_painel/eventos/")({
  validateSearch: (s: Record<string, unknown>): { filtro?: Filtro } => ({
    filtro: ["abertos", "rascunhos", "encerrados"].includes(String(s.filtro)) ? (s.filtro as Filtro) : undefined,
  }),
  component: Eventos,
});

export function seloEvento(r: ResumoEvento) {
  const s = r.evento.situacao;
  if (s === "rascunho") return <Selo>Rascunho</Selo>;
  if (s === "encerrado") return <Selo>Encerrado</Selo>;
  if (s === "cancelado") return <Selo tom="erro">Cancelado</Selo>;
  if (r.evento.vagas && r.inscritos >= r.evento.vagas) return <Selo tom="atencao">Lotado</Selo>;
  return <Selo tom="sucesso">Inscrições abertas</Selo>;
}

function Eventos() {
  const repo = useRepo();
  const { filtro = "todos" } = Route.useSearch();
  const navegar = useNavigate({ from: "/eventos/" });
  const { sessao } = useSessao();
  const { data, error, isLoading, refetch } = useQuery({ queryKey: ["eventos-resumo"], queryFn: () => repo.resumoEventos() });
  const podeEditar = sessao ? editaEventos(sessao.pessoa) : false;

  const lista = (data ?? []).filter((r) =>
    filtro === "todos" ? true : filtro === "abertos" ? r.evento.situacao === "publicado" : filtro === "rascunhos" ? r.evento.situacao === "rascunho" : r.evento.situacao === "encerrado",
  );

  return (
    <div className="flex flex-col gap-6">
      <Cabecalho
        titulo="Eventos"
        subtitulo="Inscrições, check-in e gastos de cada evento"
        acoes={podeEditar ? (
          <Link to="/eventos/novo" className="no-underline">
            <Botao variante="primaria" tabIndex={-1}><Plus className="size-4" aria-hidden />Novo evento</Botao>
          </Link>
        ) : null}
      />
      {error ? <CaixaErro erro={error} tentarDeNovo={() => void refetch()} /> : null}
      {isLoading ? <Carregando linhas={6} /> : (
        <>
          <Chips
            rotulo="Filtrar eventos"
            valor={filtro}
            aoMudar={(v) => void navegar({ search: { filtro: v === "todos" ? undefined : v } })}
            opcoes={[{ valor: "todos", nome: "Todos" }, { valor: "abertos", nome: "Inscrições abertas" }, { valor: "rascunhos", nome: "Rascunhos" }, { valor: "encerrados", nome: "Encerrados" }]}
          />
          {lista.length ? (
            <ul className="m-0 grid list-none gap-x-6 gap-y-10 p-0 sm:grid-cols-2 xl:grid-cols-3" aria-label="Lista de eventos">
              {lista.map((r) => {
                const e = r.evento;
                const gratuito = !e.lotes.some((l) => l.preco > 0);
                const rascunho = e.situacao === "rascunho";
                return (
                  <li key={e.id} className="flex flex-col">
                    <Link to={rascunho && podeEditar ? "/eventos/$id/editar" : "/eventos/$id"} params={{ id: e.id }} className="flex flex-col text-texto no-underline">
                      <Imagem valor={imagemDoEvento(e)} className={cn("aspect-[16/10] w-full rounded-xl", e.situacao === "encerrado" && "opacity-60")} />
                      <span className="mt-3 text-[20px] leading-[26px] font-semibold">{e.titulo}</span>
                      <span className="text-[15px] text-texto-2">{intervaloCurto(e.inicio, e.fim)}</span>
                    </Link>
                    {rascunho ? <span className="mt-2">{seloEvento(r)}</span> : (
                      <p className="numeros mt-2 text-[15px]">
                        {!e.exigeInscricao ? `${r.presentes} presentes` : e.situacao === "encerrado" ? `${r.inscritos} inscritos, ${r.presentes} presentes` : `${e.vagas ? `${r.inscritos} de ${e.vagas}` : r.inscritos} inscritos`}
                        {gratuito ? "" : `, ${reais(r.receita)}`}
                      </p>
                    )}
                    {e.exigeInscricao && e.vagas && e.situacao === "publicado" ? (
                      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-controle" aria-hidden><span className="block h-full rounded-full bg-tint" style={{ width: `${Math.min(100, (r.inscritos / e.vagas) * 100)}%` }} /></span>
                    ) : null}
                    {podeEditar && !["encerrado", "cancelado"].includes(e.situacao) ? (
                      <Link to="/eventos/$id/editar" params={{ id: e.id }} className="mt-1 inline-flex min-h-11 items-center self-start text-[15px] font-semibold text-tint no-underline">{rascunho ? "Continuar edição" : "Editar"}</Link>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <Vazio titulo="Nenhum evento aqui" texto="Mude o filtro ou crie um evento novo." />
          )}
        </>
      )}
    </div>
  );
}
