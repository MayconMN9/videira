/**
 * Regras de negócio que o app e o painel mostram e que o banco também confere (migrations do Supabase).
 * Mudou aqui, mude lá: supabase/migrations/*_regras.sql.
 */
import type { Lancamento, Papel, Pessoa, TipoAviso, PublicoAviso } from "./tipos";

/** Acima deste valor, a despesa precisa da aprovação de um pastor. */
export const LIMITE_SEM_PASTOR = 100_000; // R$ 1.000,00

export const PAPEIS_LIDERANCA: Papel[] = ["pastor", "tesouraria", "secretaria", "lider_celula", "equipe_evento", "comunicacao", "admin"];

export const NOME_PAPEL: Record<Papel, string> = {
  pastor: "Pastor",
  tesouraria: "Tesouraria",
  secretaria: "Secretaria",
  lider_celula: "Líder de célula",
  equipe_evento: "Equipe de eventos",
  comunicacao: "Comunicação",
  admin: "Administração",
};

const tem = (p: Pick<Pessoa, "papeis">, ...papeis: Papel[]) => p.papeis.some((x) => papeis.includes(x));

export const veTesouraria = (p: Pick<Pessoa, "papeis">) => tem(p, "tesouraria", "pastor", "admin");
export const lancaNaTesouraria = (p: Pick<Pessoa, "papeis">) => tem(p, "tesouraria", "admin");
/** Qualquer pessoa com papel de liderança pode pedir uma despesa (com nota) para aprovação. */
export const pedeDespesa = (p: Pick<Pessoa, "papeis">) => p.papeis.length > 0;
export const cuidaDePessoas = (p: Pick<Pessoa, "papeis">) => tem(p, "secretaria", "pastor", "admin");
export const editaEventos = (p: Pick<Pessoa, "papeis">) => tem(p, "secretaria", "pastor", "equipe_evento", "admin");
export const fazCheckIn = (p: Pick<Pessoa, "papeis">) => tem(p, "equipe_evento", "secretaria", "pastor", "admin");
export const temGestao = (p: Pick<Pessoa, "papeis">) => p.papeis.length > 0;

export function precisaDoPastor(valor: number): boolean {
  return valor > LIMITE_SEM_PASTOR;
}

export interface Decisao {
  pode: boolean;
  motivo?: string;
}

/** Quem lança não aprova; acima de R$ 1.000,00 só pastor; abaixo, pastor ou tesouraria. */
export function podeAprovar(
  pessoa: Pick<Pessoa, "id" | "papeis">,
  l: Pick<Lancamento, "situacao" | "criadoPorId" | "valor" | "tipo">,
): Decisao {
  if (l.situacao !== "para_aprovar") return { pode: false, motivo: "Este lançamento não está esperando aprovação." };
  if (l.criadoPorId === pessoa.id) return { pode: false, motivo: "Quem lança não aprova. Outra pessoa da liderança precisa aprovar." };
  if (precisaDoPastor(l.valor)) {
    return tem(pessoa, "pastor")
      ? { pode: true }
      : { pode: false, motivo: "Despesas acima de R$ 1.000,00 precisam de um pastor." };
  }
  return tem(pessoa, "pastor", "tesouraria")
    ? { pode: true }
    : { pode: false, motivo: "Só a tesouraria ou um pastor aprova despesas." };
}

/** Depois de aprovado, o lançamento não muda: a correção é um estorno. */
export function podeEditarLancamento(
  pessoa: Pick<Pessoa, "id" | "papeis">,
  l: Pick<Lancamento, "situacao" | "criadoPorId" | "estornoDeId">,
): Decisao {
  if (l.estornoDeId) return { pode: false, motivo: "Estornos não se editam." };
  if (!["para_aprovar", "aguardando_pagamento"].includes(l.situacao)) {
    return { pode: false, motivo: "Depois de aprovado, o lançamento não muda: corrija com um estorno." };
  }
  if (lancaNaTesouraria(pessoa) || l.criadoPorId === pessoa.id) return { pode: true };
  return { pode: false, motivo: "Só a tesouraria ou quem lançou pode editar." };
}

export function podeEstornar(pessoa: Pick<Pessoa, "papeis">, l: Pick<Lancamento, "situacao" | "estornoDeId" | "estornadoEm">): Decisao {
  if (!lancaNaTesouraria(pessoa) && !tem(pessoa, "pastor")) return { pode: false, motivo: "Só a tesouraria ou um pastor estorna." };
  if (l.estornoDeId) return { pode: false, motivo: "Não se estorna um estorno." };
  if (l.estornadoEm) return { pode: false, motivo: "Este lançamento já foi estornado." };
  if (!["aprovado", "pago", "conciliado"].includes(l.situacao)) return { pode: false, motivo: "Só se estorna o que já foi aprovado." };
  return { pode: true };
}

/** Urgente toca mesmo no silencioso: só pastor. Aviso para a igreja toda: pastor, secretaria ou comunicação. */
export function podeEnviarAviso(
  pessoa: Pick<Pessoa, "papeis">,
  tipo: TipoAviso,
  publico: PublicoAviso,
  liderDaCelula = false,
): Decisao {
  if (tipo === "urgente" && !tem(pessoa, "pastor")) return { pode: false, motivo: "Só pastores enviam aviso urgente." };
  if (publico === "celula") {
    return liderDaCelula || tem(pessoa, "pastor", "secretaria")
      ? { pode: true }
      : { pode: false, motivo: "Só os líderes da célula avisam a célula." };
  }
  return tem(pessoa, "pastor", "secretaria", "comunicacao", "admin")
    ? { pode: true }
    : { pode: false, motivo: "Avisos para a igreja saem da secretaria, da comunicação ou de um pastor." };
}

export const SITUACOES_QUE_CONTAM = ["aprovado", "pago", "conciliado"] as const;
export const SITUACOES_REALIZADAS = ["pago", "conciliado"] as const;

export function conta(l: Pick<Lancamento, "situacao">): boolean {
  return (SITUACOES_QUE_CONTAM as readonly string[]).includes(l.situacao);
}

export function realizado(l: Pick<Lancamento, "situacao">): boolean {
  return (SITUACOES_REALIZADAS as readonly string[]).includes(l.situacao);
}

export const VERSAO_TERMO = "2026-11";
