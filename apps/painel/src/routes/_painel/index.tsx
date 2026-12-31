import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { cuidaDePessoas, dataCurta, editaEventos, intervaloCurto, mesPorExtenso, plural, reais, reaisComSinal, reaisInteiros, veTesouraria } from "@videira/dados";
import { CalendarClock, ChevronRight, CircleCheck, FileText, HandCoins, ListChecks, Plus, UserPlus } from "lucide-react";
import { GraficoEntradasSaidas } from "@/componentes/Graficos";
import { Botao, Cabecalho, Cartao, CaixaErro, Carregando, Kpi, Selo, Tabela, td, th } from "@/componentes/ui";
import { useMesAtual, useRepo } from "@/lib/consultas";
import { useSessao } from "@/lib/sessao";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_painel/")({ component: VisaoGeral });

function VisaoGeral() {
  const repo = useRepo();
  const mes = useMesAtual();
  const { sessao } = useSessao();
  const pessoa = sessao?.pessoa;
  const { data, error, isLoading, refetch } = useQuery({ queryKey: ["visao", mes], queryFn: () => repo.visaoGeral(mes) });
  const financas = pessoa ? veTesouraria(pessoa) : false;
  const nomeMes = mesPorExtenso(mes);

  return (
    <div className="flex flex-col gap-6">
      <Cabecalho
        titulo="Visão geral"
        subtitulo={`${nomeMes.charAt(0).toUpperCase()}${nomeMes.slice(1)}${repo.modo === "demo" ? " · dados de exemplo" : ""}`}
        acoes={
          <>
            {pessoa?.papeis.some((p) => ["pastor", "secretaria", "comunicacao", "admin"].includes(p)) ? (
              <Link to="/avisos" search={{ novo: true }} className="no-underline">
                <Botao variante="tingida" tabIndex={-1}>Novo aviso</Botao>
              </Link>
            ) : null}
            {financas ? (
              <Link to="/lancamentos" search={{ novo: true }} className="no-underline">
                <Botao variante="primaria" tabIndex={-1}><Plus className="size-4" aria-hidden />Novo lançamento</Botao>
              </Link>
            ) : null}
          </>
        }
      />

      {error ? <CaixaErro erro={error} tentarDeNovo={() => void refetch()} /> : null}
      {isLoading || !data ? (
        <Carregando linhas={6} />
      ) : (
        <>
          <div className="flex flex-wrap gap-4">
            <Kpi rotulo="Membros ativos no mês" valor={data.membrosAtivos} detalhe={data.membrosNovosNoMes ? `${plural(data.membrosNovosNoMes, "novo", "novos")} em ${nomeMes.split(" ")[0]}` : "Com presença nos últimos 30 dias"} />
            <Kpi
              rotulo="Células com chamada na semana"
              valor={<>{data.celulas.comChamadaNaSemana} <span className="text-[17px] font-semibold text-texto-2">de {data.celulas.total}</span></>}
              detalhe={data.celulas.total - data.celulas.comChamadaNaSemana > 0 ? `${plural(data.celulas.total - data.celulas.comChamadaNaSemana, "célula ainda sem chamada", "células ainda sem chamada")}` : "Todas fizeram a chamada"}
              tom={data.celulas.total - data.celulas.comChamadaNaSemana > 0 ? "atencao" : "sucesso"}
            />
            {financas ? (
              <Kpi rotulo={`Entradas de ${nomeMes.split(" ")[0]}`} valor={reaisInteiros(data.financeiro.entradas)} detalhe={`Saídas: ${reaisInteiros(data.financeiro.saidas)} · saldo ${reaisInteiros(data.financeiro.resultado)}`} />
            ) : null}
            <Kpi rotulo="Visitantes novos (30 dias)" valor={data.visitantes.novos} detalhe={data.visitantes.semContato ? `${plural(data.visitantes.semContato, "esperando contato", "esperando contato")}` : "Todos já receberam contato"} tom={data.visitantes.semContato ? "atencao" : "sucesso"} />
          </div>

          <div className="flex flex-wrap gap-4">
            {financas ? (
              <Cartao className="min-w-0 flex-[2_1_560px]">
                <GraficoEntradasSaidas serie={data.serie} />
              </Cartao>
            ) : null}
            <Cartao className="flex min-w-0 flex-[1_1_300px] flex-col gap-1 p-2 sm:p-3" aria-labelledby="pendencias-titulo">
              <h2 id="pendencias-titulo" className="px-3 pt-2 pb-2 text-[17px] font-semibold">Precisa de você</h2>
              <Pendencias dados={data} financas={financas} pessoas={pessoa ? cuidaDePessoas(pessoa) : false} />
            </Cartao>
          </div>

          <div className="flex flex-wrap gap-4">
            {pessoa && (editaEventos(pessoa) || financas) ? (
              <Cartao className="min-w-0 flex-[1_1_480px]" aria-labelledby="eventos-titulo">
                <div className="mb-3 flex items-center">
                  <h2 id="eventos-titulo" className="flex-1 text-[17px] font-semibold">Próximos eventos</h2>
                  <Link to="/eventos" className="text-[15px] font-semibold text-tint no-underline">Ver todos</Link>
                </div>
                <Tabela rotulo="Próximos eventos" compacta>
                  <thead><tr><th className={th}>Evento</th><th className={th}>Data</th><th className={cn(th, "text-right")}>Inscritos</th></tr></thead>
                  <tbody>
                    {data.proximosEventos.map((r) => (
                      <tr key={r.evento.id}>
                        <td className={td}><Link to="/eventos/$id" params={{ id: r.evento.id }} className="font-semibold text-texto no-underline hover:underline">{r.evento.titulo}</Link></td>
                        <td className={cn(td, "whitespace-nowrap")}>{intervaloCurto(r.evento.inicio, r.evento.fim).replace(/ \d{4}$/, "")}</td>
                        <td className={cn(td, "numeros text-right")}>{r.evento.situacao === "rascunho" ? <Selo>Rascunho</Selo> : r.evento.vagas ? `${r.inscritos} de ${r.evento.vagas}` : r.inscritos}</td>
                      </tr>
                    ))}
                  </tbody>
                </Tabela>
              </Cartao>
            ) : null}
            {financas ? (
              <Cartao className="min-w-0 flex-[1_1_480px]" aria-labelledby="ultimos-titulo">
                <div className="mb-3 flex items-center">
                  <h2 id="ultimos-titulo" className="flex-1 text-[17px] font-semibold">Últimos lançamentos</h2>
                  <Link to="/lancamentos" className="text-[15px] font-semibold text-tint no-underline">Ver todos</Link>
                </div>
                <Tabela rotulo="Últimos lançamentos" compacta>
                  <thead><tr><th className={th}>Data</th><th className={th}>Descrição</th><th className={cn(th, "text-right")}>Valor</th></tr></thead>
                  <tbody>
                    {data.ultimosLancamentos.map((l) => (
                      <tr key={l.id}>
                        <td className={cn(td, "numeros")}>{dataCurta(l.data)}</td>
                        <td className={td}><Link to="/lancamentos" search={{ id: l.id }} className="text-texto no-underline hover:underline">{l.descricao}{l.detalhe ? <span className="text-texto-2"> · {l.detalhe}</span> : null}</Link></td>
                        <td className={cn(td, "numeros text-right whitespace-nowrap")}>{reaisComSinal(l.valor, l.estornoDeId ? (l.tipo === "entrada" ? "entrada" : "saida") : l.tipo)}</td>
                      </tr>
                    ))}
                  </tbody>
                </Tabela>
              </Cartao>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

function Pendencias({ dados, financas, pessoas }: { dados: NonNullable<Awaited<ReturnType<ReturnType<typeof useRepo>["visaoGeral"]>>>; financas: boolean; pessoas: boolean }) {
  const p = dados.pendencias;
  const itens = [
    financas && p.despesasParaAprovar.quantidade > 0 && { chave: "aprovar", Icone: ListChecks, titulo: plural(p.despesasParaAprovar.quantidade, "despesa para aprovar", "despesas para aprovar"), detalhe: `${reais(p.despesasParaAprovar.total)} no total`, link: { to: "/lancamentos", search: { situacao: "para_aprovar" } } },
    financas && p.contasVencendo.quantidade > 0 && { chave: "contas", Icone: CalendarClock, titulo: plural(p.contasVencendo.quantidade, "conta vencendo", "contas vencendo"), detalhe: `${reais(p.contasVencendo.total)} em até 7 dias${p.contasVencendo.atrasadas ? ` · ${plural(p.contasVencendo.atrasadas, "atrasada", "atrasadas")}` : ""}`, link: { to: "/contas", search: {} } },
    pessoas && p.visitantesSemContato > 0 && { chave: "visitantes", Icone: UserPlus, titulo: plural(p.visitantesSemContato, "visitante sem contato", "visitantes sem contato"), detalhe: "Mande as boas-vindas pelo WhatsApp", link: { to: "/membros", search: { situacao: "visitante" } } },
    financas && p.semNota > 0 && { chave: "nota", Icone: FileText, titulo: plural(p.semNota, "lançamento sem nota", "lançamentos sem nota"), detalhe: "Anexe o recibo para fechar o mês", link: { to: "/lancamentos", search: { semNota: true } } },
    financas && p.pixParaConciliar > 0 && { chave: "pix", Icone: HandCoins, titulo: plural(p.pixParaConciliar, "Pix para conciliar", "Pix para conciliar"), detalhe: "Confira com o extrato do banco", link: { to: "/lancamentos", search: { situacao: "pago" } } },
  ].filter(Boolean) as { chave: string; Icone: typeof ListChecks; titulo: string; detalhe: string; link: { to: string; search: Record<string, unknown> } }[];

  if (!itens.length) {
    return (
      <p className="flex items-center gap-2 px-3 pb-3 text-[15px] text-texto-2">
        <CircleCheck className="size-5 text-sucesso" aria-hidden /> Tudo em dia.
      </p>
    );
  }
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {itens.map((i) => (
        <li key={i.chave}>
          <Link to={i.link.to as "/lancamentos"} search={i.link.search as never} className="flex min-h-14 items-center gap-3 rounded-md px-3 py-2 text-texto no-underline hover:bg-controle">
            <span className="grid size-[30px] shrink-0 place-items-center rounded-sm bg-atencao-suave text-atencao" aria-hidden><i.Icone className="size-4" /></span>
            <span className="flex-1">
              <span className="block text-[15px] font-semibold">{i.titulo}</span>
              <span className="block text-[13px] text-texto-2">{i.detalhe}</span>
            </span>
            <ChevronRight className="size-4 text-icone" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
