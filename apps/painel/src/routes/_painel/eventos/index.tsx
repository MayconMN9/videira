import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { editaEventos, intervaloCurto, plural, reais, reaisInteiros, type ResumoEvento } from "@videira/dados";
import { Plus } from "lucide-react";
import { Botao, Cabecalho, CaixaErro, Carregando, Chips, Kpi, Selo, Tabela, Vazio, td, th } from "@/componentes/ui";
import { useMesAtual, useRepo } from "@/lib/consultas";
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
  const mes = useMesAtual();
  const { filtro = "todos" } = Route.useSearch();
  const navegar = useNavigate({ from: "/eventos/" });
  const { sessao } = useSessao();
  const { data, error, isLoading, refetch } = useQuery({ queryKey: ["eventos-resumo"], queryFn: () => repo.resumoEventos() });
  const podeEditar = sessao ? editaEventos(sessao.pessoa) : false;

  const lista = (data ?? []).filter((r) =>
    filtro === "todos" ? true : filtro === "abertos" ? r.evento.situacao === "publicado" : filtro === "rascunhos" ? r.evento.situacao === "rascunho" : r.evento.situacao === "encerrado",
  );
  const abertos = (data ?? []).filter((r) => r.evento.situacao === "publicado");

  return (
    <div className="flex flex-col gap-6">
      <Cabecalho
        titulo="Eventos"
        subtitulo={`Lance, edite e acompanhe inscrições, check-in e gastos${repo.modo === "demo" ? " · dados de exemplo" : ""}`}
        acoes={podeEditar ? (
          <Link to="/eventos/novo" className="no-underline">
            <Botao variante="primaria" tabIndex={-1}><Plus className="size-4" aria-hidden />Novo evento</Botao>
          </Link>
        ) : null}
      />
      {error ? <CaixaErro erro={error} tentarDeNovo={() => void refetch()} /> : null}
      {isLoading ? <Carregando linhas={6} /> : (
        <>
          <div className="flex flex-wrap gap-4">
            <Kpi rotulo="Com inscrições abertas" valor={abertos.length} />
            <Kpi rotulo="Inscritos nos eventos abertos" valor={abertos.reduce((s, r) => s + r.inscritos, 0)} detalhe={`${plural(abertos.reduce((s, r) => s + r.aguardandoPagamento, 0), "aguardando pagamento", "aguardando pagamento")}`} />
            <Kpi rotulo="Receita confirmada dos abertos" valor={reaisInteiros(abertos.reduce((s, r) => s + r.receita, 0))} detalhe={`Mês de referência: ${mes.split("-").reverse().join("/")}`} />
          </div>
          <section className="cartao flex flex-col gap-4 p-5" aria-label="Lista de eventos">
            <Chips
              rotulo="Filtrar eventos"
              valor={filtro}
              aoMudar={(v) => void navegar({ search: { filtro: v === "todos" ? undefined : v } })}
              opcoes={[{ valor: "todos", nome: "Todos" }, { valor: "abertos", nome: "Inscrições abertas" }, { valor: "rascunhos", nome: "Rascunhos" }, { valor: "encerrados", nome: "Encerrados" }]}
            />
            {lista.length ? (
              <Tabela rotulo="Eventos">
                <thead>
                  <tr>
                    <th className={th}>Evento</th>
                    <th className={th}>Data</th>
                    <th className={th}>Situação</th>
                    <th className={cn(th, "text-right")}>Inscritos</th>
                    <th className={cn(th, "text-right")}>Receita</th>
                    <th className={cn(th, "text-right")}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((r) => {
                    const e = r.evento;
                    const gratuito = !e.lotes.some((l) => l.preco > 0);
                    return (
                      <tr key={e.id}>
                        <td className={td}>
                          <span className="block font-semibold">{e.titulo}</span>
                          <span className="block text-[13px] text-texto-2">{e.publico} · {gratuito ? "gratuito" : "pago"}</span>
                        </td>
                        <td className={cn(td, "whitespace-nowrap")}>{intervaloCurto(e.inicio, e.fim)}</td>
                        <td className={td}>{seloEvento(r)}</td>
                        <td className={cn(td, "numeros text-right whitespace-nowrap")}>
                          {e.situacao === "rascunho" ? <span className="text-texto-2">Ainda não publicado</span>
                            : !e.exigeInscricao ? `${r.presentes} presentes`
                            : e.situacao === "encerrado" ? `${r.inscritos} · ${r.presentes} presentes`
                            : e.vagas ? `${r.inscritos} de ${e.vagas}` : r.inscritos}
                        </td>
                        <td className={cn(td, "numeros text-right whitespace-nowrap")}>{gratuito ? "Gratuito" : e.situacao === "rascunho" ? "—" : reais(r.receita)}</td>
                        <td className={cn(td, "text-right whitespace-nowrap")}>
                          <span className="inline-flex gap-2">
                            {podeEditar && e.situacao !== "encerrado" ? (
                              <Link to="/eventos/$id/editar" params={{ id: e.id }} className="no-underline">
                                <Botao pequeno tabIndex={-1}>{e.situacao === "rascunho" ? "Continuar edição" : "Editar"}</Botao>
                              </Link>
                            ) : null}
                            {e.situacao !== "rascunho" ? (
                              <Link to="/eventos/$id" params={{ id: e.id }} className="no-underline">
                                <Botao pequeno variante="tingida" tabIndex={-1}>{e.situacao === "encerrado" ? "Ver relatório" : "Acompanhar"}</Botao>
                              </Link>
                            ) : null}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </Tabela>
            ) : (
              <Vazio titulo="Nenhum evento aqui" texto="Mude o filtro ou crie um evento novo." />
            )}
          </section>
        </>
      )}
    </div>
  );
}
