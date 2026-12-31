import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { dataCurta, fazCheckIn, hora, intervalo, editaEventos, reais, veTesouraria, type Inscricao } from "@videira/dados";
import { Download, Pencil, Search } from "lucide-react";
import { useState } from "react";
import { BarraOrcamento } from "@/componentes/Graficos";
import { Aviso, Botao, Cabecalho, CaixaErro, Carregando, Cartao, Chips, Entrada, Kpi, Selo, Tabela, Vazio, td, th } from "@/componentes/ui";
import { mensagem, useRecarregar, useRepo } from "@/lib/consultas";
import { useSessao } from "@/lib/sessao";
import { baixar, cn } from "@/lib/utils";
import { perguntar } from "@/lib/perguntar";

type Aba = "inscritos" | "checkin";

export const Route = createFileRoute("/_painel/eventos/$id/")({
  validateSearch: (s: Record<string, unknown>): { aba?: Aba } => ({ aba: s.aba === "checkin" ? "checkin" : undefined }),
  component: ResumoEvento,
});

function pagamento(i: Inscricao) {
  if (i.situacao === "confirmada") return i.valor > 0 ? <Selo tom="sucesso">Pago</Selo> : <Selo tom="sucesso">Confirmada</Selo>;
  if (i.situacao === "aguardando_pagamento") return <Selo tom="atencao">Aguardando Pix</Selo>;
  if (i.situacao === "lista_espera") return <Selo tom="info">Lista de espera</Selo>;
  return <Selo>Cancelada</Selo>;
}

function ResumoEvento() {
  const { id } = Route.useParams();
  const { aba = "inscritos" } = Route.useSearch();
  const navegar = useNavigate({ from: "/eventos/$id/" });
  const repo = useRepo();
  const recarregar = useRecarregar();
  const { sessao } = useSessao();
  const fuso = sessao?.igreja.fuso;
  const [busca, setBusca] = useState("");
  const [codigo, setCodigo] = useState("");
  const [resultado, setResultado] = useState<{ ok: boolean; mensagem: string } | null>(null);
  const detalhe = useQuery({ queryKey: ["evento-detalhe", id], queryFn: () => repo.detalheEvento(id) });
  const inscritos = useQuery({ queryKey: ["inscricoes", id, busca], queryFn: () => repo.inscricoes(id, busca) });
  const centros = useQuery({ queryKey: ["centros"], queryFn: () => repo.centros(), enabled: Boolean(sessao && sessao.pessoa.papeis.length) });

  const acao = useMutation({
    mutationFn: async (f: () => Promise<unknown>) => f(),
    onSuccess: () => void recarregar(),
    onError: (e) => setResultado({ ok: false, mensagem: mensagem(e) }),
  });

  if (detalhe.error) return <CaixaErro erro={detalhe.error} />;
  if (detalhe.isLoading || !detalhe.data) return <Carregando linhas={8} />;
  const d = detalhe.data;
  const e = d.evento;
  const resultadoParcial = d.receita - d.despesas;
  const centro = centros.data?.find((c) => c.id === e.centroId)?.nome;
  const podeEditar = sessao ? editaEventos(sessao.pessoa) : false;
  const podeCheckIn = sessao ? fazCheckIn(sessao.pessoa) : false;
  const podeConfirmarPagamento = sessao ? veTesouraria(sessao.pessoa) || editaEventos(sessao.pessoa) : false;

  async function exportar() {
    const lista = await repo.inscricoes(id);
    const linhas = [["Nome", "Idade", "Situação", "Valor", "Autorização", ...e.perguntas.filter((p) => !p.sensivel).map((p) => p.rotulo), "Código", "Entrada"].join(";")];
    for (const i of lista) {
      linhas.push([i.nome, i.idade ?? "", i.situacao, (i.valor / 100).toFixed(2).replace(".", ","), i.autorizadoPor ?? i.autorizacao, ...e.perguntas.filter((p) => !p.sensivel).map((p) => i.respostas[p.id] ?? ""), i.codigo, i.checkInEm ? hora(i.checkInEm, fuso) : ""].join(";"));
    }
    baixar(`inscritos-${e.titulo.toLowerCase().replace(/\s+/g, "-")}.csv`, `﻿${linhas.join("\r\n")}`);
  }

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Caminho" className="text-[15px] text-texto-2">
        <Link to="/eventos" className="text-tint no-underline">Eventos</Link> › {e.titulo}
      </nav>
      <Cabecalho
        titulo={e.titulo}
        subtitulo={`${intervalo(e.inicio, e.fim, fuso)}${centro ? ` · centro de custo ${centro}` : ""}`}
        acoes={
          <>
            {e.exigeInscricao ? <Botao onClick={() => void exportar()}><Download className="size-4" aria-hidden />Exportar lista</Botao> : null}
            {podeEditar && e.situacao !== "encerrado" ? (
              <Link to="/eventos/$id/editar" params={{ id }} className="no-underline"><Botao variante="tingida" tabIndex={-1}><Pencil className="size-4" aria-hidden />Editar evento</Botao></Link>
            ) : null}
          </>
        }
      />

      {e.exigeInscricao ? (
        <Chips rotulo="Seção" valor={aba} aoMudar={(v) => void navegar({ search: { aba: v === "inscritos" ? undefined : v } })} opcoes={[{ valor: "inscritos", nome: "Inscritos e gastos" }, ...(podeCheckIn ? [{ valor: "checkin" as const, nome: "Check-in" }] : [])]} />
      ) : null}

      {aba === "checkin" && podeCheckIn ? (
        <Cartao className="flex flex-col gap-4">
          <h2 className="text-[20px] font-semibold">Check-in pela recepção</h2>
          <p className="text-[15px] text-texto-2">No dia, a equipe usa o modo equipe do app para ler o QR. Aqui, digite o código do ingresso ou busque pelo nome.</p>
          <form className="flex flex-wrap gap-3" onSubmit={(ev) => {
            ev.preventDefault();
            acao.mutate(async () => {
              const r = await repo.checkIn(id, codigo);
              setResultado({ ok: r.ok, mensagem: r.inscricao ? `${r.mensagem} · ${r.inscricao.nome}` : r.mensagem });
              if (r.ok) setCodigo("");
            });
          }}>
            <label htmlFor="codigo" className="sr-only">Código do ingresso</label>
            <Entrada id="codigo" value={codigo} onChange={(x) => setCodigo(x.target.value.toUpperCase())} placeholder="VG-0000-00" className="numeros max-w-xs flex-1 tracking-wider" />
            <Botao type="submit" variante="primaria" disabled={!codigo.trim() || acao.isPending}>Confirmar entrada</Botao>
          </form>
          {resultado ? <Aviso tom={resultado.ok ? "sucesso" : "atencao"}>{resultado.mensagem}</Aviso> : null}
          <p className="text-[15px]"><strong className="numeros">{d.presentes}</strong> de {d.inscritos} já entraram.</p>
        </Cartao>
      ) : (
        <>
          <div className="flex flex-wrap gap-4">
            {e.exigeInscricao ? <Kpi rotulo="Inscritos" valor={e.vagas ? <>{d.inscritos} <span className="text-[17px] font-semibold text-texto-2">de {e.vagas}</span></> : d.inscritos} /> : <Kpi rotulo="Presentes" valor={d.presentes} />}
            {e.exigeInscricao ? <Kpi rotulo="Aguardando pagamento" valor={d.aguardandoPagamento} tom={d.aguardandoPagamento ? "atencao" : undefined} /> : null}
            <Kpi rotulo="Receita" valor={reais(d.receita)} />
            <Kpi rotulo="Despesas até agora" valor={reais(d.despesas)} />
            <Kpi rotulo="Resultado parcial" valor={reais(resultadoParcial)} tom={resultadoParcial < 0 ? "atencao" : "sucesso"} />
          </div>

          <div className="flex flex-wrap gap-4">
            {d.gastosPorCategoria.length ? (
              <Cartao className="flex min-w-0 flex-[1_1_360px] flex-col gap-4" aria-labelledby="orc-titulo">
                <h2 id="orc-titulo" className="text-[17px] font-semibold">Orçamento por linha</h2>
                {d.gastosPorCategoria.map((g) => <BarraOrcamento key={g.categoria} nome={g.categoria} gasto={g.gasto} previsto={g.previsto} />)}
              </Cartao>
            ) : null}
            <Cartao className="flex min-w-0 flex-[1_1_360px] flex-col gap-3" aria-labelledby="desp-titulo">
              <div className="flex items-center">
                <h2 id="desp-titulo" className="flex-1 text-[17px] font-semibold">Despesas do evento</h2>
                {sessao?.pessoa.papeis.length ? <Link to="/lancamentos" search={{ novo: true }} className="text-[15px] font-semibold text-tint no-underline">Lançar despesa</Link> : null}
              </div>
              {d.despesas_.length ? (
                <ul className="m-0 flex list-none flex-col p-0">
                  {d.despesas_.map((l) => (
                    <li key={l.id} className="flex items-center gap-3 border-b border-separador py-2.5 last:border-0">
                      <span className="flex-1">
                        <span className="block text-[15px] font-semibold">{l.descricao}</span>
                        <span className="block text-[13px] text-texto-2">{[l.rubrica, dataCurta(l.data), l.situacao === "para_aprovar" ? "para aprovar" : null].filter(Boolean).join(" · ")}</span>
                      </span>
                      <span className="numeros text-[15px]">{reais(l.valor)}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-[15px] text-texto-2">Nenhuma despesa ainda.</p>}
            </Cartao>
          </div>

          {e.exigeInscricao ? (
            <Cartao className="flex flex-col gap-4" aria-labelledby="insc-titulo">
              <div className="flex flex-wrap items-center gap-3">
                <h2 id="insc-titulo" className="flex-1 text-[17px] font-semibold">Inscritos</h2>
                <div className="relative w-full max-w-xs">
                  <label htmlFor="busca-inscrito" className="sr-only">Buscar inscrito</label>
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-icone" aria-hidden />
                  <Entrada id="busca-inscrito" type="search" placeholder="Buscar inscrito" value={busca} onChange={(x) => setBusca(x.target.value)} className="rounded-full pl-9" />
                </div>
              </div>
              {inscritos.isLoading ? <Carregando /> : inscritos.data?.length ? (
                <Tabela rotulo="Inscritos">
                  <thead>
                    <tr>
                      <th className={th}>Nome</th>
                      <th className={cn(th, "text-right")}>Idade</th>
                      <th className={th}>Pagamento</th>
                      <th className={th}>Autorização do responsável</th>
                      {e.perguntas.filter((p) => !p.sensivel).map((p) => <th key={p.id} className={th}>{p.rotulo.replace("Tamanho da ", "")}</th>)}
                      <th className={th}>Entrada</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inscritos.data.map((i) => (
                      <tr key={i.id}>
                        <td className={cn(td, "font-semibold")}>{i.nome}</td>
                        <td className={cn(td, "numeros text-right")}>{i.idade ?? "—"}</td>
                        <td className={td}>
                          {i.situacao === "aguardando_pagamento" && podeConfirmarPagamento ? (
                            <Botao pequeno variante="tingida" onClick={async () => {
                              if (await perguntar(`Confirmar o Pix de ${reais(i.valor)} de ${i.nome}? Confira antes no extrato.`, "Confirmar o Pix")) {
                                acao.mutate(async () => { await repo.confirmarPagamentoInscricao(i.id); setResultado({ ok: true, mensagem: `Pagamento de ${i.nome} confirmado.` }); });
                              }
                            }}>Aguardando Pix · confirmar</Botao>
                          ) : pagamento(i)}
                        </td>
                        <td className={td}>
                          {i.autorizacao === "nao_precisa" ? <span className="text-texto-2">Não precisa</span>
                            : i.autorizacao === "autorizada" ? <Selo tom="sucesso">{i.autorizadoPor ?? "Autorizada"}</Selo>
                            : podeEditar ? (
                              <Botao pequeno variante="tingida" onClick={() => {
                                const quem = prompt("Quem autorizou? Ex.: Autorizada pela mãe");
                                if (quem) acao.mutate(() => repo.marcarAutorizacao(i.id, "autorizada", quem));
                              }}>Pendente · marcar</Botao>
                            ) : <Selo tom="atencao">Pendente</Selo>}
                        </td>
                        {e.perguntas.filter((p) => !p.sensivel).map((p) => <td key={p.id} className={td}>{i.respostas[p.id] ?? "—"}</td>)}
                        <td className={cn(td, "numeros whitespace-nowrap")}>
                          {i.checkInEm ? `${dataCurta(i.checkInEm, fuso)}, ${hora(i.checkInEm, fuso)}`
                            : podeCheckIn && i.situacao === "confirmada" && e.situacao === "publicado" ? <Botao pequeno onClick={() => acao.mutate(async () => { const r = await repo.checkIn(id, i.id); setResultado({ ok: r.ok, mensagem: r.mensagem }); })}>Dar entrada</Botao>
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Tabela>
              ) : <Vazio titulo="Ninguém encontrado" />}
              {resultado ? <Aviso tom={resultado.ok ? "sucesso" : "atencao"}>{resultado.mensagem}</Aviso> : null}
              {e.perguntas.some((p) => p.sensivel) ? <p className="text-[13px] text-texto-2">Alergias e restrições ficam à parte, só para a equipe do evento, e são apagadas depois.</p> : null}
            </Cartao>
          ) : null}
        </>
      )}
    </div>
  );
}
