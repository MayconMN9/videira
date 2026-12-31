/** Marcar uma conta em aberto como paga: o dia e a conta de onde saiu o dinheiro. */
import { useMutation, useQuery } from "@tanstack/react-query";
import { dataCompleta, dataISO, reais, vencimentoDe, type Lancamento } from "@videira/dados";
import { useEffect, useState } from "react";
import { mensagem, useRecarregar, useRepo } from "@/lib/consultas";
import { useSessao } from "@/lib/sessao";
import { Botao, CaixaErro, Campo, Dialogo, Entrada, Selecao } from "./ui";

export function DialogoPagar({ l, aoFechar }: { l: Lancamento | null; aoFechar: () => void }) {
  const repo = useRepo();
  const recarregar = useRecarregar();
  const { sessao } = useSessao();
  const hoje = dataISO(repo.agora(), sessao?.igreja.fuso);
  const contas = useQuery({ queryKey: ["contas"], queryFn: () => repo.contas() });
  const [data, setData] = useState(hoje);
  const [conta, setConta] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    setData(hoje);
    setConta(l?.contaId ?? "");
    setErro(null);
  }, [l?.id, l?.contaId, hoje]);
  const pagar = useMutation({
    mutationFn: () => repo.marcarPaga(l?.id ?? "", { data, contaId: conta || null }),
    onSuccess: () => { void recarregar(); aoFechar(); },
    onError: (e) => setErro(mensagem(e)),
  });
  return (
    <Dialogo aberto={Boolean(l)} aoFechar={aoFechar} titulo="Marcar como paga"
      rodape={<><Botao onClick={aoFechar}>Cancelar</Botao><Botao variante="primaria" disabled={pagar.isPending || !conta} onClick={() => pagar.mutate()}>Confirmar pagamento</Botao></>}>
      <div className="flex flex-col gap-4">
        {l ? <p className="text-[15px]"><strong>{l.descricao}</strong> · {reais(l.valor)} · vence {dataCompleta(vencimentoDe(l))}</p> : null}
        <Campo rotulo="Dia do pagamento">{(id) => <Entrada id={id} type="date" max={hoje} value={data} onChange={(e) => setData(e.target.value)} />}</Campo>
        <Campo rotulo="Saiu da conta">
          {(id) => <Selecao id={id} value={conta} onChange={(e) => setConta(e.target.value)}><option value="">Escolha</option>{contas.data?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</Selecao>}
        </Campo>
        {erro ? <CaixaErro erro={new Error(erro)} /> : null}
      </div>
    </Dialogo>
  );
}
