import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { intervaloCurto, mesPorExtenso, plural, reais, somarMeses } from "@videira/dados";
import { FileText, Printer } from "lucide-react";
import { BarrasHorizontais, GraficoResultado } from "@/componentes/Graficos";
import { Botao, Cabecalho, CaixaErro, Carregando, Cartao, Chips, Kpi, Tabela, td, th } from "@/componentes/ui";
import { useMesAtual, useRepo } from "@/lib/consultas";
import { baixar, cn } from "@/lib/utils";

type Periodo = "mes" | "trimestre" | "ano";
type Aba = "financeiro" | "eventos";

export const Route = createFileRoute("/_painel/relatorios")({
  validateSearch: (s: Record<string, unknown>): { periodo?: Periodo; aba?: Aba } => ({
    periodo: s.periodo === "trimestre" || s.periodo === "ano" ? s.periodo : undefined,
    aba: s.aba === "eventos" ? "eventos" : undefined,
  }),
  component: Relatorios,
});

function Relatorios() {
  const repo = useRepo();
  const mes = useMesAtual();
  const { periodo = "mes", aba = "financeiro" } = Route.useSearch();
  const navegar = useNavigate({ from: "/relatorios" });
  const de = periodo === "mes" ? mes : periodo === "trimestre" ? somarMeses(mes, -2) : `${mes.slice(0, 4)}-01`;
  const nomePeriodo = periodo === "mes" ? mesPorExtenso(mes) : `${mesPorExtenso(de).replace(/ de \d{4}$/, "")} a ${mesPorExtenso(mes)}`;
  const rel = useQuery({ queryKey: ["relatorio", de, mes], queryFn: () => repo.relatorioFinanceiro(de, mes), enabled: aba === "financeiro" });
  const eventos = useQuery({ queryKey: ["eventos-resumo"], queryFn: () => repo.resumoEventos(), enabled: aba === "eventos" });

  return (
    <div className="flex flex-col gap-6">
      <Cabecalho
        titulo="Relatórios"
        subtitulo={`${aba === "financeiro" ? `Financeiro de ${nomePeriodo}` : "Eventos"}${repo.modo === "demo" ? " · dados de exemplo" : ""}`}
        acoes={
          <>
            <Botao onClick={() => window.print()}><Printer className="size-4" aria-hidden />Exportar PDF</Botao>
            {aba === "financeiro" ? (
              <Botao variante="tingida" onClick={async () => baixar(`lancamentos-${de}-a-${mes}.csv`, await repo.planilhaContador(de, mes))}>
                <FileText className="size-4" aria-hidden />Planilha para o contador
              </Botao>
            ) : null}
          </>
        }
      />
      <div className="nao-imprimir flex flex-wrap items-center gap-4">
        <Chips rotulo="Relatório" valor={aba} aoMudar={(v) => void navegar({ search: (a: { periodo?: Periodo }) => ({ ...a, aba: v === "financeiro" ? undefined : v }) })} opcoes={[{ valor: "financeiro", nome: "Financeiro" }, { valor: "eventos", nome: "Eventos" }]} />
        {aba === "financeiro" ? (
          <Chips rotulo="Período" valor={periodo} aoMudar={(v) => void navegar({ search: (a: { aba?: Aba }) => ({ ...a, periodo: v === "mes" ? undefined : v }) })} opcoes={[{ valor: "mes", nome: "Mês" }, { valor: "trimestre", nome: "Trimestre" }, { valor: "ano", nome: "Ano" }]} />
        ) : null}
      </div>

      {aba === "financeiro" ? (
        rel.error ? <CaixaErro erro={rel.error} tentarDeNovo={() => void rel.refetch()} /> : rel.isLoading || !rel.data ? <Carregando linhas={6} /> : (
          <>
            <div className="flex flex-wrap gap-4">
              <Kpi rotulo="Entradas" valor={reais(rel.data.entradas)} />
              <Kpi rotulo="Saídas" valor={reais(rel.data.saidas)} />
              <Kpi rotulo="Resultado" valor={reais(rel.data.resultado)} tom={rel.data.resultado < 0 ? "atencao" : "sucesso"} />
              <Kpi rotulo="Saldo nas contas hoje" valor={reais(rel.data.saldoNasContas)} />
            </div>
            <Cartao><GraficoResultado serie={rel.data.resultadoMensal} /></Cartao>
            <div className="flex flex-wrap gap-4">
              <Cartao className="min-w-0 flex-[1_1_360px]"><BarrasHorizontais titulo="Entradas por origem" itens={rel.data.entradasPorOrigem} cor="var(--chart-1)" /></Cartao>
              <Cartao className="min-w-0 flex-[1_1_360px]"><BarrasHorizontais titulo="Saídas por centro de custo" itens={rel.data.saidasPorCentro} cor="var(--chart-2)" /></Cartao>
            </div>
            <Cartao className="flex flex-wrap items-center gap-4" aria-labelledby="prestacao-titulo">
              <div className="min-w-0 flex-1">
                <h2 id="prestacao-titulo" className="text-[17px] font-semibold">Prestação de contas de {nomePeriodo}</h2>
                <p className="text-[15px] text-texto-2">
                  {plural(rel.data.prestacao.total, "lançamento", "lançamentos")}; {plural(rel.data.prestacao.comNota, "saída com nota", "saídas com nota")}.
                  {rel.data.prestacao.semNota.length ? ` Faltam ${plural(rel.data.prestacao.semNota.length, "nota", "notas")} para fechar.` : " Todas as notas estão anexadas."}
                </p>
              </div>
              {rel.data.prestacao.semNota.length ? (
                <Link to="/lancamentos" search={{ semNota: true, mes: periodo === "mes" ? mes : undefined }} className="nao-imprimir no-underline"><Botao tabIndex={-1}>Ver o que falta</Botao></Link>
              ) : null}
              <Botao variante="primaria" className="nao-imprimir" onClick={() => window.print()}>Gerar prestação</Botao>
            </Cartao>
          </>
        )
      ) : eventos.isLoading || !eventos.data ? <Carregando /> : (
        <Cartao>
          <Tabela rotulo="Eventos">
            <thead>
              <tr>
                <th className={th}>Evento</th><th className={th}>Data</th>
                <th className={cn(th, "text-right")}>Inscritos</th><th className={cn(th, "text-right")}>Presentes</th>
                <th className={cn(th, "text-right")}>Receita</th><th className={cn(th, "text-right")}>Despesas</th><th className={cn(th, "text-right")}>Resultado</th>
              </tr>
            </thead>
            <tbody>
              {eventos.data.filter((r) => r.evento.situacao !== "rascunho").map((r) => (
                <tr key={r.evento.id}>
                  <td className={cn(td, "font-semibold")}>{r.evento.titulo}</td>
                  <td className={cn(td, "whitespace-nowrap")}>{intervaloCurto(r.evento.inicio, r.evento.fim)}</td>
                  <td className={cn(td, "numeros text-right")}>{r.evento.exigeInscricao ? r.inscritos : "—"}</td>
                  <td className={cn(td, "numeros text-right")}>{r.presentes}</td>
                  <td className={cn(td, "numeros text-right")}>{reais(r.receita)}</td>
                  <td className={cn(td, "numeros text-right")}>{reais(r.despesas)}</td>
                  <td className={cn(td, "numeros text-right")}>{reais(r.receita - r.despesas)}</td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        </Cartao>
      )}
    </div>
  );
}
