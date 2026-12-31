/** Contas da tesouraria, iguais na demonstração e no Supabase: as duas fontes entregam lançamentos e estas funções somam. */
import { emAberto, vencimentoDe } from "./contas";
import { somarMeses } from "./formato";
import { conta, realizado } from "./regras";
import type { Categoria, CentroCusto, Centavos, Conta, DataISO, Lancamento, Orcamento } from "./tipos";

/** Efeito de um lançamento no resultado: estorno de saída reduz saídas; estorno de entrada reduz entradas. */
export function efeito(l: Lancamento): { entrada: Centavos; saida: Centavos } {
  if (!conta(l) || l.tipo === "transferencia") return { entrada: 0, saida: 0 };
  if (l.estornoDeId) {
    return l.tipo === "entrada" ? { entrada: 0, saida: -l.valor } : { entrada: -l.valor, saida: 0 };
  }
  return l.tipo === "entrada" ? { entrada: l.valor, saida: 0 } : { entrada: 0, saida: l.valor };
}

export function doMes(lancamentos: Lancamento[], mes: string): Lancamento[] {
  return lancamentos.filter((l) => l.data.startsWith(mes));
}

export interface Totais {
  entradas: Centavos;
  saidas: Centavos;
  resultado: Centavos;
}

export function totais(lancamentos: Lancamento[]): Totais {
  let entradas = 0;
  let saidas = 0;
  for (const l of lancamentos) {
    const e = efeito(l);
    entradas += e.entrada;
    saidas += e.saida;
  }
  return { entradas, saidas, resultado: entradas - saidas };
}

/** Saldo de cada conta: saldo inicial + o que de fato entrou e saiu (pago ou conciliado). */
export function saldos(contas: Conta[], lancamentos: Lancamento[], ate?: DataISO): { conta: Conta; saldo: Centavos }[] {
  const mapa = new Map(contas.map((c) => [c.id, c.saldoInicial]));
  for (const l of lancamentos) {
    if (!realizado(l) || (ate && l.data > ate)) continue;
    const somar = (id: string | null, v: number) => {
      if (id && mapa.has(id)) mapa.set(id, (mapa.get(id) ?? 0) + v);
    };
    if (l.tipo === "entrada") somar(l.contaId, l.valor);
    else if (l.tipo === "saida") somar(l.contaId, -l.valor);
    else {
      somar(l.contaId, -l.valor);
      somar(l.contaDestinoId, l.valor);
    }
  }
  return contas.map((c) => ({ conta: c, saldo: mapa.get(c.id) ?? 0 }));
}

export function serieMensal(lancamentos: Lancamento[], ultimoMes: string, quantos: number) {
  const meses = Array.from({ length: quantos }, (_, i) => somarMeses(ultimoMes, i - quantos + 1));
  return meses.map((mes) => ({ mes, ...totais(doMes(lancamentos, mes)) }));
}

/** Soma por categoria (entradas por origem) ou por centro de custo (saídas). */
export function agrupar(
  lancamentos: Lancamento[],
  lado: "entrada" | "saida",
  por: "categoria" | "centro",
  nomes: (Categoria | CentroCusto)[],
): { id: string; nome: string; valor: Centavos }[] {
  const soma = new Map<string, number>();
  for (const l of lancamentos) {
    const e = efeito(l);
    const v = lado === "entrada" ? e.entrada : e.saida;
    if (!v) continue;
    const chave = (por === "categoria" ? l.categoriaId : l.centroId) ?? "sem";
    soma.set(chave, (soma.get(chave) ?? 0) + v);
  }
  return [...soma.entries()]
    .map(([id, valor]) => ({ id, nome: nomes.find((n) => n.id === id)?.nome ?? "Sem classificação", valor }))
    .filter((x) => x.valor !== 0)
    .sort((a, b) => b.valor - a.valor);
}

/** O que espera aprovação, uma linha por decisão: a compra parcelada aparece uma vez, com o total; a conta mensal, uma vez. */
export function paraAprovar(lancamentos: Lancamento[]): Lancamento[] {
  const vistas = new Set<string>();
  const pendentes = lancamentos.filter((l) => l.situacao === "para_aprovar").sort((a, b) => a.criadoEm.localeCompare(b.criadoEm) || a.data.localeCompare(b.data));
  return pendentes.flatMap((l) => {
    const chave = l.serieId ?? l.contaFixaId;
    if (!chave) return [l];
    if (vistas.has(chave)) return [];
    vistas.add(chave);
    return l.serieId ? [{ ...l, valor: pendentes.filter((x) => x.serieId === l.serieId).reduce((s, x) => s + x.valor, 0) }] : [l];
  });
}

/** Saídas aprovadas atrasadas ou que vencem nos próximos dias. */
export function vencimentos(lancamentos: Lancamento[], hoje: DataISO, dias = 10): Lancamento[] {
  const limite = new Date(`${hoje}T00:00:00Z`).getTime() + dias * 86_400_000;
  return lancamentos
    .filter((l) => emAberto(l) && l.situacao === "aprovado" && new Date(`${vencimentoDe(l)}T00:00:00Z`).getTime() <= limite)
    .sort((a, b) => vencimentoDe(a).localeCompare(vencimentoDe(b)));
}

export function semNota(lancamentos: Lancamento[]): Lancamento[] {
  return lancamentos.filter((l) => l.tipo === "saida" && conta(l) && !l.estornoDeId && !l.comprovante);
}

/** Pix que caiu na conta e a tesouraria ainda não conferiu. */
export function pixParaConciliar(lancamentos: Lancamento[]): Lancamento[] {
  return lancamentos.filter((l) => l.tipo === "entrada" && l.forma === "pix" && l.situacao === "pago");
}

/** Quanto do orçamento da categoria já foi usado no mês (contando o que está esperando aprovação, se pedir). */
export function usoDoOrcamento(
  lancamentos: Lancamento[],
  orcamentos: Orcamento[],
  categoriaId: string,
  mes: string,
): { previsto: Centavos; usado: Centavos } | null {
  const o = orcamentos.find((x) => x.mes === mes && x.categoriaId === categoriaId);
  if (!o) return null;
  const usado = doMes(lancamentos, mes)
    .filter((l) => l.categoriaId === categoriaId)
    .reduce((s, l) => s + efeito(l).saida, 0);
  return { previsto: o.previsto, usado };
}
