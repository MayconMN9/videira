import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  dataCompleta, dataCurta, dataISO, dividirParcelas, nomeDaParcela, reciboHtml, temRecibo, vencimentoDe, lerReais, lancaNaTesouraria, mesPorExtenso, podeAprovar, podeEditarLancamento, podeEstornar,
  precisaDoPastor, reais, somarMeses, type DadosLancamento, type Lancamento, type TipoLancamento,
} from "@videira/dados";
import { Paperclip, Plus, Search, Upload } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { DialogoPagar } from "@/componentes/DialogoPagar";
import { SeloSituacao, valorComSinal } from "@/componentes/lancamento";
import { PessoaBusca } from "@/componentes/PessoaBusca";
import {
  AreaTexto, Aviso, Botao, Cabecalho, CaixaErro, Campo, Carregando, Chips, Dialogo, Entrada, Folha, Kpi, Paginacao, Segmentado, Selecao,
  Tabela, Vazio, td, th,
} from "@/componentes/ui";
import { mensagem, useMesAtual, useRecarregar, useRepo } from "@/lib/consultas";
import { useSessao } from "@/lib/sessao";
import { cn } from "@/lib/utils";

interface Busca {
  mes?: string;
  conta?: string;
  centro?: string;
  busca?: string;
  semNota?: boolean;
  situacao?: Lancamento["situacao"];
  pagina?: number;
  id?: string;
  novo?: boolean;
}

export const Route = createFileRoute("/_painel/lancamentos")({
  validateSearch: (s: Record<string, unknown>): Busca => ({
    mes: typeof s.mes === "string" ? s.mes : undefined,
    conta: typeof s.conta === "string" ? s.conta : undefined,
    centro: typeof s.centro === "string" ? s.centro : undefined,
    busca: typeof s.busca === "string" ? s.busca : undefined,
    semNota: s.semNota === true || s.semNota === "true" ? true : undefined,
    situacao: typeof s.situacao === "string" ? (s.situacao as Lancamento["situacao"]) : undefined,
    pagina: typeof s.pagina === "number" ? s.pagina : undefined,
    id: typeof s.id === "string" ? s.id : undefined,
    novo: s.novo === true || s.novo === "true" ? true : undefined,
  }),
  component: Lancamentos,
});

function Lancamentos() {
  const repo = useRepo();
  const busca = Route.useSearch();
  const navegar = useNavigate({ from: "/lancamentos" });
  const mesAtual = useMesAtual();
  const { sessao } = useSessao();
  const pessoa = sessao?.pessoa;
  const filtrandoAprovacao = busca.situacao === "para_aprovar";
  const mes = busca.mes ?? (filtrandoAprovacao || busca.situacao === "pago" ? undefined : mesAtual);
  const [texto, setTexto] = useState(busca.busca ?? "");

  const mudar = (novo: Partial<Busca>) => void navegar({ search: (antes: Busca) => ({ ...antes, pagina: undefined, ...novo }) });

  useEffect(() => {
    const t = setTimeout(() => {
      if ((busca.busca ?? "") !== texto) mudar({ busca: texto || undefined });
    }, 350);
    return () => clearTimeout(t);
    // biome-ignore lint/correctness/useExhaustiveDependencies: só reage ao que se digita
  }, [texto]);

  const filtro = { mes, contaId: busca.conta, centroId: busca.centro, busca: busca.busca, semNota: busca.semNota, situacao: busca.situacao, pagina: busca.pagina ?? 1, porPagina: 20 };
  const lista = useQuery({ queryKey: ["lancamentos", filtro], queryFn: () => repo.lancamentos(filtro) });
  const resumo = useQuery({ queryKey: ["resumo", mes ?? mesAtual], queryFn: () => repo.resumoTesouraria(mes ?? mesAtual) });
  const contas = useQuery({ queryKey: ["contas"], queryFn: () => repo.contas() });
  const centros = useQuery({ queryKey: ["centros"], queryFn: () => repo.centros() });
  const categorias = useQuery({ queryKey: ["categorias"], queryFn: () => repo.categorias() });
  const semNota = useQuery({ queryKey: ["semNota", mes ?? mesAtual], queryFn: () => repo.lancamentos({ mes: mes ?? mesAtual, semNota: true, porPagina: 1 }) });

  const meses = useMemo(() => Array.from({ length: 13 }, (_, i) => somarMeses(mesAtual, -i)), [mesAtual]);
  const nomeCat = (id: string | null) => categorias.data?.find((c) => c.id === id)?.nome;
  const nomeCentro = (id: string | null) => centros.data?.find((c) => c.id === id)?.nome;
  const nomeConta = (id: string | null) => contas.data?.find((c) => c.id === id)?.nome;
  const editorAberto = Boolean(busca.id || busca.novo);

  return (
    <div className="flex flex-col gap-6">
      <Cabecalho
        titulo={filtrandoAprovacao ? "Aprovações" : "Lançamentos"}
        subtitulo={`Tesouraria · ${mes ? mesPorExtenso(mes) : "todos os meses"}${repo.modo === "demo" ? " · dados de exemplo" : ""}`}
        acoes={
          pessoa && lancaNaTesouraria(pessoa) ? (
            <>
              <Botao disabled title="Em breve: importar o extrato OFX do banco para conciliar">
                <Upload className="size-4" aria-hidden />
                Importar extrato
              </Botao>
              <Botao variante="primaria" onClick={() => mudar({ novo: true, id: undefined })}>
                <Plus className="size-4" aria-hidden />
                Novo lançamento
              </Botao>
            </>
          ) : null
        }
      />

      {resumo.data && !filtrandoAprovacao ? (
        <div className="flex flex-wrap gap-4">
          <Kpi rotulo="Entradas" valor={reais(resumo.data.entradas)} />
          <Kpi rotulo="Saídas" valor={reais(resumo.data.saidas)} />
          <Kpi rotulo="Saldo do mês" valor={reais(resumo.data.resultado)} tom={resumo.data.resultado < 0 ? "atencao" : undefined} detalhe={resumo.data.paraAprovar.quantidade ? `${resumo.data.paraAprovar.quantidade} para aprovar · ${reais(resumo.data.paraAprovar.total)}` : undefined} />
        </div>
      ) : null}

      <section className="cartao flex flex-col gap-4 p-5" aria-label="Lista de lançamentos">
        <div className="flex flex-wrap items-end gap-3">
          <div className="relative min-w-[220px] flex-[2_1_260px]">
            <label htmlFor="busca" className="sr-only">Buscar lançamentos</label>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-icone" aria-hidden />
            <Entrada id="busca" type="search" placeholder="Buscar lançamentos" value={texto} onChange={(e) => setTexto(e.target.value)} className="rounded-full pl-9" />
          </div>
          <Selecao aria-label="Mês" value={mes ?? ""} onChange={(e) => mudar({ mes: e.target.value || undefined })} className="flex-[1_1_160px]">
            <option value="">Todos os meses</option>
            {meses.map((m) => <option key={m} value={m}>{mesPorExtenso(m)}</option>)}
          </Selecao>
          <Selecao aria-label="Conta" value={busca.conta ?? ""} onChange={(e) => mudar({ conta: e.target.value || undefined })} className="flex-[1_1_160px]">
            <option value="">Todas as contas</option>
            {contas.data?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </Selecao>
          <Selecao aria-label="Centro de custo" value={busca.centro ?? ""} onChange={(e) => mudar({ centro: e.target.value || undefined })} className="flex-[1_1_160px]">
            <option value="">Centro de custo</option>
            {centros.data?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </Selecao>
        </div>
        <Chips
          rotulo="Mostrar"
          valor={busca.semNota ? "semNota" : busca.situacao ?? "todos"}
          aoMudar={(v) => mudar(v === "semNota" ? { semNota: true, situacao: undefined } : { semNota: undefined, situacao: v === "todos" ? undefined : (v as Lancamento["situacao"]) })}
          opcoes={[
            { valor: "todos", nome: "Todos" },
            { valor: "para_aprovar", nome: `Para aprovar${resumo.data ? ` (${resumo.data.paraAprovar.quantidade})` : ""}` },
            { valor: "semNota", nome: `Sem nota${semNota.data ? ` (${semNota.data.total})` : ""}` },
            { valor: "pago", nome: "Para conciliar" },
          ]}
        />

        {lista.error ? <CaixaErro erro={lista.error} tentarDeNovo={() => void lista.refetch()} /> : null}
        {lista.isLoading ? (
          <Carregando linhas={8} />
        ) : lista.data && lista.data.itens.length ? (
          <>
            <Tabela rotulo="Lançamentos">
              <thead>
                <tr>
                  <th className={th}>Data</th>
                  <th className={th}>Descrição</th>
                  <th className={th}>Categoria · centro</th>
                  <th className={cn(th, "text-right")}>Valor</th>
                  <th className={th}>Situação</th>
                </tr>
              </thead>
              <tbody>
                {lista.data.itens.map((l) => (
                  <tr key={l.id} className={cn("cursor-pointer hover:bg-superficie-2", busca.id === l.id && "bg-tint-suave")} onClick={() => mudar({ id: l.id, novo: undefined })}>
                    <td className={cn(td, "numeros whitespace-nowrap")}>{dataCurta(l.data)}</td>
                    <td className={td}>
                      <button type="button" className="text-left font-semibold" onClick={(e) => { e.stopPropagation(); mudar({ id: l.id, novo: undefined }); }}>
                        {l.descricao}
                      </button>
                      <span className="block text-[13px] text-texto-2">
                        {[nomeDaParcela(l), l.emFamilia ? "Da família" : null, l.detalhe, l.tipo === "transferencia" ? `${nomeConta(l.contaId)} → ${nomeConta(l.contaDestinoId)}` : nomeConta(l.contaId)].filter(Boolean).join(" · ")}
                      </span>
                    </td>
                    <td className={cn(td, "text-texto-2")}>{[nomeCat(l.categoriaId), nomeCentro(l.centroId)].filter(Boolean).join(" · ") || "—"}</td>
                    <td className={cn(td, "numeros text-right whitespace-nowrap", l.tipo === "entrada" && "text-sucesso")}>{valorComSinal(l)}</td>
                    <td className={td}><SeloSituacao l={l} /></td>
                  </tr>
                ))}
              </tbody>
            </Tabela>
            <Paginacao pagina={lista.data.pagina} porPagina={lista.data.porPagina} total={lista.data.total} nome="lançamentos" aoMudar={(p) => void navegar({ search: (a: Busca) => ({ ...a, pagina: p }) })} />
          </>
        ) : (
          <Vazio titulo="Nenhum lançamento" texto="Mude os filtros ou o mês para ver mais." />
        )}
      </section>

      <Editor
        aberto={editorAberto}
        id={busca.id ?? null}
        aoFechar={() => mudar({ id: undefined, novo: undefined })}
        aoCriar={(id) => mudar({ id, novo: undefined })}
        mesAtual={mesAtual}
      />
    </div>
  );
}

// ------------------------------------------------------------------ editor

function Editor({ aberto, id, aoFechar, aoCriar, mesAtual }: { aberto: boolean; id: string | null; aoFechar: () => void; aoCriar: (id: string) => void; mesAtual: string }) {
  const repo = useRepo();
  const recarregar = useRecarregar();
  const { sessao } = useSessao();
  const pessoa = sessao?.pessoa;
  const detalhe = useQuery({ queryKey: ["lancamento", id], queryFn: () => repo.lancamento(id as string), enabled: Boolean(id) });
  const categorias = useQuery({ queryKey: ["categorias"], queryFn: () => repo.categorias() });
  const centros = useQuery({ queryKey: ["centros"], queryFn: () => repo.centros() });
  const contas = useQuery({ queryKey: ["contas"], queryFn: () => repo.contas() });
  const nomes = useQuery({
    queryKey: ["nomes", id, detalhe.data?.lancamento.criadoPorId],
    queryFn: () => repo.nomesDePessoas([detalhe.data?.lancamento.criadoPorId ?? "", detalhe.data?.lancamento.aprovadoPorId ?? "", detalhe.data?.lancamento.reembolsarParaId ?? "", detalhe.data?.lancamento.contribuinteId ?? ""]),
    enabled: Boolean(detalhe.data),
  });

  const hoje = dataISO(repo.agora(), sessao?.igreja.fuso);
  const vazio: DadosLancamento = { tipo: "saida", valor: 0, data: hoje.startsWith(mesAtual) ? hoje : `${mesAtual}-01`, descricao: "", detalhe: "", categoriaId: null, centroId: null, contaId: null, contaDestinoId: null, forma: "transferencia" };
  const [dados, setDados] = useState<DadosLancamento>(vazio);
  const [valorTexto, setValorTexto] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pagando, setPagando] = useState<Lancamento | null>(null);
  const [repete, setRepete] = useState<"uma" | "parcelas" | "mensal">("uma");
  const [parcelas, setParcelas] = useState("2");
  const [deQuem, setDeQuem] = useState<{ id: string; nome: string } | null>(null);
  const familia = useQuery({ queryKey: ["familia", deQuem?.id], queryFn: () => repo.familia(deQuem?.id), enabled: Boolean(deQuem) });
  const [motivo, setMotivo] = useState<{ acao: "estornar" | "recusar"; texto: string } | null>(null);

  const l = id ? detalhe.data?.lancamento : undefined;
  useEffect(() => {
    setErro(null);
    if (l) {
      setDados({ tipo: l.tipo, valor: l.valor, data: l.data, descricao: l.descricao, detalhe: l.detalhe, categoriaId: l.categoriaId, centroId: l.centroId, contaId: l.contaId, contaDestinoId: l.contaDestinoId, forma: l.forma, pagoEm: l.pagoEm });
      setValorTexto(reais(l.valor).replace(/^R\$\s?/, ""));
    } else if (!id) {
      setDados(vazio);
      setValorTexto("");
      setRepete("uma");
      setParcelas("2");
      setDeQuem(null);
    }
    // biome-ignore lint/correctness/useExhaustiveDependencies: recarrega quando muda o lançamento aberto
  }, [l?.id, id, aberto]);

  const acao = useMutation({
    mutationFn: async (f: () => Promise<unknown>) => f(),
    onSuccess: () => void recarregar(),
    onError: (e) => setErro(mensagem(e)),
  });

  if (!pessoa) return null;
  const editavel = !l || podeEditarLancamento(pessoa, l).pode;
  const aprovar = l ? podeAprovar(pessoa, l) : { pode: false };
  const estornar = l ? podeEstornar(pessoa, l) : { pode: false };
  const categoriasDoTipo = (categorias.data ?? []).filter((c) => dados.tipo === "transferencia" || c.tipo === (dados.tipo === "entrada" ? "entrada" : "saida"));
  const set = (p: Partial<DadosLancamento>) => setDados((d) => ({ ...d, ...p }));

  async function salvar() {
    setErro(null);
    const valor = lerReais(valorTexto);
    if (!valor) return setErro("Informe o valor.");
    const novo = { ...dados, valor, contribuinteId: dados.tipo === "entrada" ? (deQuem?.id ?? null) : null, emFamilia: Boolean(dados.emFamilia && familia.data) };
    acao.mutate(async () => {
      if (!id && dados.tipo === "saida" && repete === "mensal") {
        await repo.criarContaFixa(novo);
        return aoFechar();
      }
      if (!id && dados.tipo === "saida" && repete === "parcelas") {
        const [primeira] = await repo.lancarParcelado(novo, Number(parcelas));
        if (primeira) aoCriar(primeira.id);
        return;
      }
      const salvo = await repo.salvarLancamento(id, novo);
      if (!id) aoCriar(salvo.id);
    });
  }

  return (
    <>
      <Folha
        aberta={aberto}
        aoFechar={aoFechar}
        titulo={id ? (editavel ? "Editar lançamento" : "Lançamento") : "Novo lançamento"}
        descricao={l ? `${dataCompleta(l.data)} · lançado por ${nomes.data?.[l.criadoPorId ?? ""] ?? "—"}` : "Saídas vão para a aprovação de outra pessoa da liderança."}
        rodape={
          <>
            {editavel ? (
              <Botao variante="primaria" onClick={salvar} disabled={acao.isPending}>
                {id ? "Salvar alterações" : "Lançar"}
              </Botao>
            ) : null}
            {aprovar.pode && l ? (
              <>
                <Botao variante="primaria" onClick={() => acao.mutate(() => repo.aprovar(l.id))} disabled={acao.isPending}>Aprovar</Botao>
                <Botao variante="perigo-suave" onClick={() => setMotivo({ acao: "recusar", texto: "" })}>Recusar</Botao>
              </>
            ) : null}
            {l && l.tipo === "saida" && l.situacao === "aprovado" && !l.estornoDeId && !l.estornadoEm && lancaNaTesouraria(pessoa) ? (
              <Botao variante="primaria" onClick={() => setPagando(l)}>Marcar como paga</Botao>
            ) : null}
            {l && l.tipo === "saida" && l.situacao === "pago" && !l.estornoDeId && !l.estornadoEm && lancaNaTesouraria(pessoa) ? (
              <Botao onClick={() => acao.mutate(() => repo.reabrirConta(l.id))} disabled={acao.isPending}>Voltar para em aberto</Botao>
            ) : null}
            {l && temRecibo(l) ? <Botao onClick={() => { const janela = window.open("", "_blank"); acao.mutate(async () => { const html = reciboHtml(await repo.recibo(l.id)); janela?.document.write(html); janela?.document.close(); janela?.print(); }); }}>Recibo</Botao> : null}
            {l && l.situacao === "pago" && lancaNaTesouraria(pessoa) ? (
              <Botao variante="tingida" onClick={() => acao.mutate(() => repo.conciliar(l.id))} disabled={acao.isPending}>Conciliar com o extrato</Botao>
            ) : null}
            {estornar.pode && l ? <Botao variante="perigo-suave" onClick={() => setMotivo({ acao: "estornar", texto: "" })}>Estornar</Botao> : null}
          </>
        }
      >
        {id && detalhe.isLoading ? (
          <Carregando linhas={6} />
        ) : (
          <div className="flex flex-col gap-5">
            {l?.situacao === "para_aprovar" ? (
              <Aviso tom="atencao">
                Esperando aprovação{precisaDoPastor(l.valor) ? " · acima de R$ 1.000,00 precisa do pastor" : ""}.
                {!aprovar.pode && "motivo" in aprovar && aprovar.motivo ? <span className="mt-1 block text-texto-2">{aprovar.motivo}</span> : null}
              </Aviso>
            ) : null}
            {l && nomeDaParcela(l) ? <Aviso tom="info">{l.parcela ? `${nomeDaParcela(l)}. Aprovar ou recusar vale para todas as parcelas.` : "Conta que vem todo mês. Para mudar o valor ou encerrar, abra Contas a pagar."}</Aviso> : null}
            {l && l.tipo === "saida" && l.pagoEm ? <Aviso tom="sucesso">Paga em {dataCompleta(l.pagoEm)}. Vencia em {dataCompleta(vencimentoDe(l))}.</Aviso> : null}
            {l?.contribuinteId ? <Aviso tom="info">Feito por {nomes.data?.[l.contribuinteId] ?? "—"}{l.emFamilia ? `. Corresponde também a ${(l.familiares ?? []).join(", ")}` : ""}.</Aviso> : null}
            {l?.recusaMotivo ? <Aviso tom="erro">Recusado: {l.recusaMotivo}</Aviso> : null}
            {l?.reembolsarParaId ? <Aviso tom="info">Reembolso para {nomes.data?.[l.reembolsarParaId] ?? "quem pediu"}, por Pix, depois de aprovado.</Aviso> : null}

            <fieldset disabled={!editavel} className="m-0 flex flex-col gap-4 border-0 p-0">
              <legend className="sr-only">Dados do lançamento</legend>
              <Segmentado
                rotulo="Tipo"
                valor={dados.tipo}
                aoMudar={(t: TipoLancamento) => set({ tipo: t, categoriaId: null, contaDestinoId: null })}
                opcoes={[{ valor: "entrada", nome: "Entrada" }, { valor: "saida", nome: "Saída" }, { valor: "transferencia", nome: "Transferência" }]}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo rotulo="Valor">
                  {(cid) => <Entrada id={cid} inputMode="decimal" placeholder="0,00" value={valorTexto} onChange={(e) => setValorTexto(e.target.value)} className="numeros text-[20px] font-semibold" />}
                </Campo>
                <Campo rotulo={dados.tipo === "saida" ? (repete === "uma" || id ? "Vencimento" : "Primeiro vencimento") : "Data"}>
                  {(cid) => <Entrada id={cid} type="date" value={dados.data} onChange={(e) => set({ data: e.target.value })} />}
                </Campo>
              </div>
              <Campo rotulo="Descrição">
                {(cid) => <Entrada id={cid} value={dados.descricao} onChange={(e) => set({ descricao: e.target.value })} placeholder="Ex.: Conta de energia" />}
              </Campo>
              <Campo rotulo="Detalhe (opcional)">
                {(cid) => <Entrada id={cid} value={dados.detalhe ?? ""} onChange={(e) => set({ detalhe: e.target.value })} placeholder="Ex.: Novembro · boleto" />}
              </Campo>
              {dados.tipo === "saida" && !id ? (
                <>
                  <Segmentado rotulo="Repetição" valor={repete} aoMudar={(v) => { setRepete(v); if (v !== "uma") set({ pagoEm: null }); }} opcoes={[{ valor: "uma", nome: "Uma vez" }, { valor: "parcelas", nome: "Parcelada" }, { valor: "mensal", nome: "Todo mês" }]} />
                  {repete === "parcelas" ? (
                    <Campo rotulo="Quantas parcelas" ajuda={(() => { const v = lerReais(valorTexto); const n = Number(parcelas); if (!v || !Number.isInteger(n) || n < 2 || n > 60 || !dados.data) return "O valor acima é o total da compra."; const p = dividirParcelas(v, n, dados.data); return `${n} parcelas de ${reais(p[1]?.valor ?? 0)}${p[0]?.valor !== p[1]?.valor ? ` (a primeira, ${reais(p[0]?.valor ?? 0)})` : ""}. A última vence em ${dataCompleta(p[n - 1]?.vencimento ?? dados.data)}.`; })()}>
                      {(cid) => <Entrada id={cid} type="number" min={2} max={60} value={parcelas} onChange={(e) => setParcelas(e.target.value)} />}
                    </Campo>
                  ) : null}
                  {repete === "mensal" ? <Aviso tom="info">Vem todo mês, no mesmo dia, até você encerrar. Se o valor mudar, use “Mudar valor” em Contas a pagar.</Aviso> : null}
                </>
              ) : null}
              {dados.tipo === "saida" && (repete === "uma" || id) ? (
                <>
                  <Segmentado rotulo="Pagamento" valor={dados.pagoEm ? "paga" : "aberto"} aoMudar={(v) => set({ pagoEm: v === "paga" ? hoje : null })} opcoes={[{ valor: "aberto", nome: "Em aberto" }, { valor: "paga", nome: "Já paga" }]} />
                  {dados.pagoEm ? <Campo rotulo="Dia do pagamento">{(cid) => <Entrada id={cid} type="date" max={hoje} value={dados.pagoEm ?? ""} onChange={(e) => set({ pagoEm: e.target.value || null })} />}</Campo> : null}
                </>
              ) : null}
              {dados.tipo === "entrada" && !id ? (
                <>
                  <PessoaBusca rotulo="De quem é" ajuda="Obrigatório no dízimo." escolhida={deQuem} aoEscolher={(p) => { setDeQuem(p); set({ emFamilia: false }); }} />
                  {familia.data && deQuem ? (
                    <label className="flex min-h-11 items-center gap-3 text-[15px]">
                      <input type="checkbox" className="size-5 accent-[var(--fill-primary)]" checked={dados.emFamilia ?? false} onChange={(e) => set({ emFamilia: e.target.checked })} />
                      Da família: vale também para {familia.data.pessoas.filter((p) => p.id !== deQuem.id).map((p) => p.nome).join(", ")}
                    </label>
                  ) : null}
                </>
              ) : null}
              {dados.tipo !== "transferencia" ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Campo rotulo="Categoria">
                    {(cid) => (
                      <Selecao id={cid} value={dados.categoriaId ?? ""} onChange={(e) => set({ categoriaId: e.target.value || null })}>
                        <option value="">Escolha</option>
                        {categoriasDoTipo.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                      </Selecao>
                    )}
                  </Campo>
                  <Campo rotulo="Centro de custo">
                    {(cid) => (
                      <Selecao id={cid} value={dados.centroId ?? ""} onChange={(e) => set({ centroId: e.target.value || null })}>
                        <option value="">Escolha</option>
                        {centros.data?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                      </Selecao>
                    )}
                  </Campo>
                </div>
              ) : null}
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo rotulo={dados.tipo === "transferencia" ? "Sai da conta" : "Conta"}>
                  {(cid) => (
                    <Selecao id={cid} value={dados.contaId ?? ""} onChange={(e) => set({ contaId: e.target.value || null })}>
                      <option value="">Escolha</option>
                      {contas.data?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                    </Selecao>
                  )}
                </Campo>
                {dados.tipo === "transferencia" ? (
                  <Campo rotulo="Entra na conta">
                    {(cid) => (
                      <Selecao id={cid} value={dados.contaDestinoId ?? ""} onChange={(e) => set({ contaDestinoId: e.target.value || null })}>
                        <option value="">Escolha</option>
                        {contas.data?.filter((c) => c.id !== dados.contaId).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                      </Selecao>
                    )}
                  </Campo>
                ) : (
                  <Campo rotulo="Forma">
                    {(cid) => (
                      <Selecao id={cid} value={dados.forma ?? ""} onChange={(e) => set({ forma: (e.target.value || null) as DadosLancamento["forma"] })}>
                        <option value="pix">Pix</option>
                        <option value="transferencia">Transferência</option>
                        <option value="boleto">Boleto</option>
                        <option value="dinheiro">Dinheiro</option>
                        <option value="cartao">Cartão</option>
                      </Selecao>
                    )}
                  </Campo>
                )}
              </div>
            </fieldset>

            {l ? <Nota l={l} aoMudar={() => void recarregar()} /> : null}

            {!editavel && l && !l.estornoDeId ? (
              <p className="text-[13px] text-texto-2">Depois de aprovado, os dados não mudam: corrija com um estorno. Nada é apagado.</p>
            ) : null}

            {detalhe.data?.historico.length ? (
              <section aria-labelledby="historico-titulo">
                <h3 id="historico-titulo" className="mb-2 text-[15px] font-semibold">Histórico</h3>
                <ol className="m-0 flex list-none flex-col gap-2 p-0 text-[15px]">
                  {detalhe.data.historico.map((h, i) => (
                    <li key={i} className="flex gap-2">
                      <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-icone" />
                      <span><strong className="font-semibold">{h.autor}</strong> {h.acao} · <span className="numeros text-texto-2">{dataCurta(h.em)}, {new Date(h.em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })}</span></span>
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}
            {erro ? <CaixaErro erro={new Error(erro)} /> : null}
          </div>
        )}
      </Folha>

      <DialogoPagar l={pagando} aoFechar={() => setPagando(null)} />

      <Dialogo
        aberto={Boolean(motivo)}
        aoFechar={() => setMotivo(null)}
        titulo={motivo?.acao === "estornar" ? "Estornar lançamento" : "Recusar despesa"}
        rodape={
          <>
            <Botao onClick={() => setMotivo(null)}>Cancelar</Botao>
            <Botao
              variante="perigo"
              disabled={!motivo?.texto.trim() || acao.isPending}
              onClick={() => {
                if (!l || !motivo) return;
                const texto = motivo.texto;
                acao.mutate(async () => {
                  if (motivo.acao === "estornar") await repo.estornar(l.id, texto);
                  else await repo.recusar(l.id, texto);
                  setMotivo(null);
                });
              }}
            >
              {motivo?.acao === "estornar" ? "Estornar" : "Recusar"}
            </Botao>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-[15px] text-texto-2">
            {motivo?.acao === "estornar"
              ? "O estorno cria um lançamento contrário, com a data de hoje. O original continua no histórico."
              : "Quem pediu vai ver o motivo no app."}
          </p>
          <Campo rotulo="Motivo">
            {(cid) => <AreaTexto id={cid} value={motivo?.texto ?? ""} onChange={(e) => setMotivo((m) => (m ? { ...m, texto: e.target.value } : m))} />}
          </Campo>
        </div>
      </Dialogo>
    </>
  );
}

function Nota({ l, aoMudar }: { l: Lancamento; aoMudar: () => void }) {
  const repo = useRepo();
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3 rounded-md bg-superficie-2 p-3">
        <Paperclip className="size-5 shrink-0 text-icone" aria-hidden />
        <div className="min-w-0 flex-1">
          {l.comprovante ? (
            <>
              <button
                type="button"
                className="block truncate text-left text-[15px] font-semibold text-tint"
                onClick={async () => {
                  const url = await repo.urlDoComprovante(l.comprovante?.caminho ?? "");
                  if (url) window.open(url, "_blank", "noopener");
                  else setErro("Na demonstração, as notas são só o nome do arquivo.");
                }}
              >
                {l.comprovante.nome}
              </button>
              <span className="block text-[13px] text-texto-2">Nota fiscal{l.comprovante.tamanho ? ` · ${Math.round(l.comprovante.tamanho / 1000)} KB` : ""}</span>
            </>
          ) : (
            <span className="text-[15px] text-texto-2">{l.tipo === "saida" ? "Sem nota anexada" : "Sem comprovante"}</span>
          )}
        </div>
        <label className="inline-flex min-h-9 cursor-pointer items-center rounded-full bg-tint-suave px-3.5 text-[15px] font-semibold text-tint">
          {enviando ? "Enviando…" : l.comprovante ? "Trocar" : "Anexar"}
          <input
            type="file"
            accept="image/*,application/pdf"
            className="sr-only"
            disabled={enviando}
            onChange={async (e) => {
              const arquivo = e.target.files?.[0];
              if (!arquivo) return;
              setErro(null);
              setEnviando(true);
              try {
                await repo.anexarComprovante(l.id, { nome: arquivo.name, tipo: arquivo.type, dados: arquivo });
                aoMudar();
              } catch (x) {
                setErro(mensagem(x));
              } finally {
                setEnviando(false);
              }
            }}
          />
        </label>
      </div>
      {erro ? <p className="text-[13px] text-texto-2">{erro}</p> : null}
    </div>
  );
}
