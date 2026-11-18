/** Selo de situação de um lançamento e o valor com sinal. */
import { reaisComSinal, type Lancamento } from "@videira/dados";
import { Selo, type TomSelo } from "./ui";

export function situacaoDe(l: Lancamento): { nome: string; tom: TomSelo } {
  if (l.estornoDeId) return { nome: "Estorno", tom: "neutro" };
  if (l.estornadoEm) return { nome: "Estornado", tom: "neutro" };
  switch (l.situacao) {
    case "aguardando_pagamento":
      return { nome: "Aguardando Pix", tom: "info" };
    case "para_aprovar":
      return { nome: "Para aprovar", tom: "atencao" };
    case "aprovado":
      return { nome: l.tipo === "saida" ? "Aprovado · a pagar" : "Aprovado", tom: "info" };
    case "pago":
      return { nome: l.tipo === "entrada" ? "Recebido" : "Pago", tom: "neutro" };
    case "conciliado":
      return { nome: "Conciliado", tom: "sucesso" };
    case "recusado":
      return { nome: "Recusado", tom: "erro" };
    default:
      return { nome: "Cancelado", tom: "neutro" };
  }
}

export function SeloSituacao({ l }: { l: Lancamento }) {
  const s = situacaoDe(l);
  const semNota = l.tipo === "saida" && !l.comprovante && !l.estornoDeId && ["aprovado", "pago", "conciliado"].includes(l.situacao);
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      <Selo tom={s.tom}>{s.nome}</Selo>
      {semNota ? <Selo tom="atencao">Sem nota</Selo> : null}
    </span>
  );
}

/** Estorno de saída aparece como entrada (o dinheiro voltou), e vice-versa. */
export function valorComSinal(l: Lancamento) {
  return reaisComSinal(l.valor, l.tipo);
}
