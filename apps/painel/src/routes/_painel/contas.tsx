import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { dataCompleta, dataISO, lancaNaTesouraria, lerReais, nomeDaParcela, prazoDaConta, reais, somarMeses, valorNaData, vencimentoDe, type ContaFixa, type Lancamento } from "@videira/dados";
import { Plus } from "lucide-react";
import { useState } from "react";
import { DialogoPagar } from "@/componentes/DialogoPagar";
import { Aviso, Botao, Cabecalho, CaixaErro, Campo, Carregando, Dialogo, Entrada, Kpi, Selo, Tabela, Vazio, td, th } from "@/componentes/ui";
import { mensagem, useRecarregar, useRepo } from "@/lib/consultas";
import { useSessao } from "@/lib/sessao";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_painel/contas")({ component: Contas });

const soma = (ls: Lancamento[]) => reais(ls.reduce((s, l) => s + l.valor, 0));

function Contas() {
  const repo = useRepo();
  const { sessao } = useSessao();
  const lanca = sessao ? lancaNaTesouraria(sessao.pessoa) : false;
  const hoje = dataISO(repo.agora(), sessao?.igreja.fuso);
  const contas = useQuery({ queryKey: ["contas-a-pagar"], queryFn: () => repo.contasAPagar() });
  const fixas = useQuery({ queryKey: ["contas-fixas"], queryFn: () => repo.contasFixas() });
  const [pagando, setPagando] = useState<Lancamento | null>(null);
  const [mudando, setMudando] = useState<{ conta: ContaFixa; acao: "reajustar" | "encerrar" } | null>(null);
  const [todas, setTodas] = useState(false);
  const lista = contas.data ?? [];
  const de = (...p: string[]) => lista.filter((l) => p.includes(prazoDaConta(l, hoje).prazo));
  const atrasadas = de("atrasada");
  const semana = de("hoje", "semana");
  const depois = de("depois");

  const grupo = (titulo: string, itens: Lancamento[]) => itens.length ? (
    <section className="cartao flex flex-col gap-3 p-5" aria-label={titulo}>
      <h2 className="text-[17px] font-semibold">{titulo}</h2>
      <Tabela rotulo={titulo}>
        <thead><tr><th className={th}>Vencimento</th><th className={th}>Conta</th><th className={cn(th, "text-right")}>Valor</th><th className={th}>Situação</th>{lanca ? <th className={th}><span className="sr-only">Ação</span></th> : null}</tr></thead>
        <tbody>
          {itens.map((l) => {
            const p = prazoDaConta(l, hoje);
            return (
              <tr key={l.id}>
                <td className={cn(td, "numeros whitespace-nowrap")}>{dataCompleta(vencimentoDe(l))}</td>
                <td className={td}>
                  <Link to="/lancamentos" search={{ id: l.id }} className="font-semibold text-texto no-underline hover:underline">{l.descricao}</Link>
                  <span className="block text-[13px] text-texto-2">{[nomeDaParcela(l), l.detalhe].filter(Boolean).join(" · ")}</span>
                </td>
                <td className={cn(td, "numeros text-right whitespace-nowrap")}>{reais(l.valor)}</td>
                <td className={td}>
                  <span className="inline-flex flex-wrap gap-1.5">
                    <Selo tom={p.prazo === "atrasada" ? "erro" : p.prazo === "depois" ? "neutro" : "atencao"}>{p.texto}</Selo>
                    {l.situacao === "para_aprovar" ? <Selo tom="info">Espera aprovação</Selo> : null}
                  </span>
                </td>
                {lanca ? <td className={cn(td, "text-right")}>{l.situacao === "aprovado" ? <Botao pequeno variante="tingida" onClick={() => setPagando(l)}>Marcar como paga</Botao> : null}</td> : null}
              </tr>
            );
          })}
        </tbody>
      </Tabela>
    </section>
  ) : null;

  return (
    <div className="flex flex-col gap-6">
      <Cabecalho
        titulo="Contas a pagar"
        subtitulo="O que está em aberto, as parcelas e as contas que vêm todo mês"
        acoes={lanca ? <Link to="/lancamentos" search={{ novo: true }} className="no-underline"><Botao variante="primaria"><Plus className="size-4" aria-hidden />Nova conta</Botao></Link> : null}
      />
      <div className="flex flex-wrap gap-4">
        <Kpi rotulo="Atrasadas" valor={soma(atrasadas)} tom={atrasadas.length ? "atencao" : undefined} detalhe={`${atrasadas.length} em aberto`} />
        <Kpi rotulo="Vencem em até 7 dias" valor={soma(semana)} detalhe={`${semana.length} em aberto`} />
        <Kpi rotulo="Mais para a frente" valor={soma(depois)} detalhe={`${depois.length} em aberto`} />
      </div>
      {contas.error ? <CaixaErro erro={contas.error} tentarDeNovo={() => void contas.refetch()} /> : contas.isLoading ? <Carregando linhas={6} /> : lista.length ? (
        <>
          {grupo("Atrasadas", atrasadas)}
          {grupo("Vencem em até 7 dias", semana)}
          {grupo("Mais para a frente", todas ? depois : depois.slice(0, 8))}
          {depois.length > 8 ? <Botao className="self-start" onClick={() => setTodas(!todas)}>{todas ? "Mostrar menos" : `Mostrar todas (${depois.length})`}</Botao> : null}
        </>
      ) : <Vazio titulo="Nenhuma conta em aberto" />}

      <section className="cartao flex flex-col gap-3 p-5" aria-labelledby="mensais">
        <h2 id="mensais" className="text-[17px] font-semibold">Todo mês</h2>
        {fixas.data?.length ? (
          <Tabela rotulo="Contas mensais">
            <thead><tr><th className={th}>Conta</th><th className={th}>Dia</th><th className={cn(th, "text-right")}>Valor hoje</th>{lanca ? <th className={th}><span className="sr-only">Ações</span></th> : null}</tr></thead>
            <tbody>
              {fixas.data.map((c) => {
                const agora = valorNaData(c, hoje);
                const proximo = [...c.valores].sort((a, b) => a.aPartir.localeCompare(b.aPartir)).find((v) => v.aPartir > hoje && v.valor !== agora);
                return (
                  <tr key={c.id}>
                    <td className={td}><span className="font-semibold">{c.descricao}</span>{c.fim ? <span className="block text-[13px] text-texto-2">Termina em {dataCompleta(c.fim)}</span> : null}</td>
                    <td className={cn(td, "numeros")}>{c.dia}</td>
                    <td className={cn(td, "numeros text-right")}>{reais(agora)}{proximo ? <span className="block text-[13px] text-texto-2">{reais(proximo.valor)} a partir de {dataCompleta(proximo.aPartir)}</span> : null}</td>
                    {lanca ? <td className={td}><span className="flex flex-wrap justify-end gap-2"><Botao pequeno onClick={() => setMudando({ conta: c, acao: "reajustar" })}>Mudar valor</Botao><Botao pequeno onClick={() => setMudando({ conta: c, acao: "encerrar" })}>Encerrar</Botao></span></td> : null}
                  </tr>
                );
              })}
            </tbody>
          </Tabela>
        ) : fixas.isLoading ? <Carregando /> : <Vazio titulo="Nenhuma conta mensal" texto="Ao lançar uma saída, escolha “Todo mês”." />}
      </section>

      <DialogoPagar l={pagando} aoFechar={() => setPagando(null)} />
      {mudando ? <DialogoFixa key={`${mudando.conta.id}${mudando.acao}`} {...mudando} hoje={hoje} aoFechar={() => setMudando(null)} /> : null}
    </div>
  );
}

function DialogoFixa({ conta, acao, hoje, aoFechar }: { conta: ContaFixa; acao: "reajustar" | "encerrar"; hoje: string; aoFechar: () => void }) {
  const repo = useRepo();
  const recarregar = useRecarregar();
  const [valor, setValor] = useState("");
  const [data, setData] = useState(acao === "encerrar" ? hoje : `${somarMeses(hoje.slice(0, 7), 1)}-01`);
  const [erro, setErro] = useState<string | null>(null);
  const salvar = useMutation({
    mutationFn: async () => {
      if (acao === "encerrar") return repo.encerrarContaFixa(conta.id, data);
      const v = lerReais(valor);
      if (!v) throw new Error("Informe o novo valor.");
      return repo.reajustarContaFixa(conta.id, v, data);
    },
    onSuccess: () => { void recarregar(); aoFechar(); },
    onError: (e) => setErro(mensagem(e)),
  });
  return (
    <Dialogo aberto aoFechar={aoFechar} titulo={acao === "encerrar" ? `Encerrar ${conta.descricao}` : `Mudar o valor: ${conta.descricao}`}
      rodape={<><Botao onClick={aoFechar}>Cancelar</Botao><Botao variante={acao === "encerrar" ? "perigo" : "primaria"} disabled={salvar.isPending} onClick={() => salvar.mutate()}>{acao === "encerrar" ? "Encerrar conta" : "Salvar novo valor"}</Botao></>}>
      <div className="flex flex-col gap-4">
        {acao === "reajustar" ? (
          <>
            <p className="text-[15px] text-texto-2">Hoje: {reais(valorNaData(conta, hoje))}. O que venceu antes da data escolhida, e o que já foi pago, fica como estava.</p>
            <Campo rotulo="Novo valor">{(id) => <Entrada id={id} inputMode="decimal" placeholder="0,00" value={valor} onChange={(e) => setValor(e.target.value)} className="numeros" />}</Campo>
          </>
        ) : <p className="text-[15px] text-texto-2">As contas em aberto depois deste dia são canceladas. As pagas continuam no histórico.</p>}
        <Campo rotulo={acao === "encerrar" ? "Último dia" : "Vale a partir de"}>{(id) => <Entrada id={id} type="date" value={data} onChange={(e) => setData(e.target.value)} />}</Campo>
        {acao === "reajustar" ? <Aviso tom="info">Se o valor aumentar, outra pessoa da liderança precisa aprovar.</Aviso> : null}
        {erro ? <CaixaErro erro={new Error(erro)} /> : null}
      </div>
    </Dialogo>
  );
}
