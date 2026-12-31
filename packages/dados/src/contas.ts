/** Contas a pagar (em aberto, parceladas e mensais), família e recibo. O banco confere as mesmas regras. */
import { dataCompleta, dataCurta, diasEntre, reais, somarDias, somarMeses } from "./formato";
import type { Centavos, ContaFixa, DataISO, Igreja, Lancamento } from "./tipos";

/** Dia em que a conta vence. Lançamentos antigos não têm vencimento: vale a data. */
export const vencimentoDe = (l: Pick<Lancamento, "vencimento" | "data">): DataISO => l.vencimento ?? l.data;

/** Conta que ainda precisa ser paga: esperando aprovação ou aprovada. */
export function emAberto(l: Lancamento): boolean {
  return l.tipo === "saida" && !l.estornoDeId && !l.estornadoEm && !l.pagoEm && (l.situacao === "aprovado" || l.situacao === "para_aprovar");
}

/** O mesmo dia em outro mês; se o mês é mais curto, o último dia dele (31 vira 28, 29 ou 30). */
export function diaNoMes(mes: string, dia: number): DataISO {
  const ultimo = Number(somarDias(`${somarMeses(mes, 1)}-01`, -1).slice(8));
  return `${mes}-${String(Math.min(dia, ultimo)).padStart(2, "0")}`;
}

/** Divide o total em parcelas iguais; os centavos que sobram ficam na primeira. */
export function dividirParcelas(total: Centavos, quantas: number, primeiro: DataISO): { parcela: number; valor: Centavos; vencimento: DataISO }[] {
  const base = Math.floor(total / quantas);
  const sobra = total - base * quantas;
  const dia = Number(primeiro.slice(8));
  return Array.from({ length: quantas }, (_, i) => ({
    parcela: i + 1, valor: base + (i === 0 ? sobra : 0), vencimento: diaNoMes(somarMeses(primeiro.slice(0, 7), i), dia),
  }));
}

/** Valor da conta mensal numa data: vale o último reajuste que já começou. */
export function valorNaData(c: Pick<ContaFixa, "valores">, data: DataISO): Centavos {
  const ordem = [...c.valores].sort((a, b) => a.aPartir.localeCompare(b.aPartir));
  return ([...ordem].reverse().find((v) => v.aPartir <= data) ?? ordem[0])?.valor ?? 0;
}

export type Prazo = "atrasada" | "hoje" | "semana" | "depois";

/** Lembrete do vencimento: atrasada, vence hoje, vence em até 7 dias ou mais para a frente. */
export function prazoDaConta(l: Lancamento, hoje: DataISO): { prazo: Prazo; texto: string } {
  // Pedido de despesa ou reembolso: não tem dia para vencer, é pagar assim que aprovar.
  if (!l.vencimento) return { prazo: "semana", texto: "Sem vencimento" };
  const dias = diasEntre(hoje, vencimentoDe(l));
  if (dias < 0) return { prazo: "atrasada", texto: `Atrasada há ${-dias} ${dias === -1 ? "dia" : "dias"}` };
  if (dias === 0) return { prazo: "hoje", texto: "Vence hoje" };
  if (dias === 1) return { prazo: "semana", texto: "Vence amanhã" };
  if (dias <= 7) return { prazo: "semana", texto: `Vence em ${dias} dias` };
  return { prazo: "depois", texto: `Vence ${dataCurta(vencimentoDe(l))}` };
}

/** Contas que pedem atenção agora: atrasadas ou que vencem em até 7 dias. */
export const contasParaLembrar = (contas: Lancamento[], hoje: DataISO) => contas.filter((l) => emAberto(l) && prazoDaConta(l, hoje).prazo !== "depois");

export const nomeDaParcela = (l: Lancamento) => (l.parcela && l.totalParcelas ? `Parcela ${l.parcela} de ${l.totalParcelas}` : l.contaFixaId ? "Todo mês" : null);

// ------------------------------------------------------------------ recibo

const UNIDADES = ["", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
const DEZENAS = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const CENTENAS = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];

function ate999(n: number): string {
  if (n === 100) return "cem";
  const partes: string[] = [];
  if (n >= 100) partes.push(CENTENAS[Math.floor(n / 100)] ?? "");
  const r = n % 100;
  if (r > 0 && r < 20) partes.push(UNIDADES[r] ?? "");
  else if (r >= 20) {
    partes.push(DEZENAS[Math.floor(r / 10)] ?? "");
    if (r % 10) partes.push(UNIDADES[r % 10] ?? "");
  }
  return partes.join(" e ");
}

function inteiro(n: number): string {
  const blocos = [
    { n: Math.floor(n / 1_000_000), um: "um milhão", varios: "milhões" },
    { n: Math.floor(n / 1000) % 1000, um: "mil", varios: "mil" },
    { n: n % 1000, um: "um", varios: "" },
  ].filter((b) => b.n > 0);
  return blocos
    .map((b, i) => {
      const texto = b.n === 1 ? b.um : `${ate999(b.n)}${b.varios ? ` ${b.varios}` : ""}`;
      if (i === 0) return texto;
      const ultimo = i === blocos.length - 1;
      return `${ultimo && (b.n < 100 || b.n % 100 === 0) ? " e " : " "}${texto}`;
    })
    .join("");
}

/** 125_050 → "mil duzentos e cinquenta reais e cinquenta centavos". */
export function porExtenso(valor: Centavos): string {
  const r = Math.floor(valor / 100);
  const c = valor % 100;
  const partes: string[] = [];
  if (r) partes.push(`${inteiro(r)}${r >= 1_000_000 && r % 1_000_000 === 0 ? " de" : ""} ${r === 1 ? "real" : "reais"}`);
  if (c) partes.push(`${inteiro(c)} ${c === 1 ? "centavo" : "centavos"}`);
  return partes.join(" e ") || "zero real";
}

/** Só existe recibo do que chegou na conta e não foi estornado. */
export function temRecibo(l: Lancamento): boolean {
  return l.tipo === "entrada" && Boolean(l.contribuinteId) && !l.estornoDeId && !l.estornadoEm && (l.situacao === "pago" || l.situacao === "conciliado");
}

export interface Recibo {
  numero: string;
  igreja: { nome: string; cnpj: string; cidade: string };
  contribuinte: string;
  /** Familiares que participam do dízimo da família. O valor é um só, da família toda. */
  familiares: string[];
  tipo: string;
  valor: Centavos;
  extenso: string;
  data: DataISO;
  forma: string;
}

const FORMA: Record<string, string> = { pix: "Pix", dinheiro: "Dinheiro", cartao: "Cartão", transferencia: "Transferência", boleto: "Boleto" };

export function montarRecibo(l: Lancamento, contribuinte: string, igreja: Igreja): Recibo {
  return {
    numero: l.txid ?? l.id.replace(/[^a-z0-9]/gi, "").slice(-12).toUpperCase(),
    igreja: { nome: igreja.nome, cnpj: igreja.cnpj, cidade: `${igreja.cidade}, ${igreja.uf}` },
    contribuinte, familiares: l.emFamilia ? (l.familiares ?? []) : [], tipo: l.emFamilia ? `${l.descricao} da família` : l.descricao,
    valor: l.valor, extenso: porExtenso(l.valor), data: l.data, forma: FORMA[l.forma ?? ""] ?? "Não informada",
  };
}

const seguro = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Página do recibo para imprimir ou salvar em PDF. */
export function reciboHtml(r: Recibo): string {
  const linha = (a: string, b: string) => `<tr><th>${seguro(a)}</th><td>${seguro(b)}</td></tr>`;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Recibo ${seguro(r.numero)}</title>
<style>body{font:16px/1.5 system-ui,sans-serif;color:#2b2a29;margin:0;padding:32px;max-width:640px}h1{font-size:24px;margin:0 0 4px}p{margin:0 0 8px}.v{font-size:34px;font-weight:700;margin:20px 0 0}table{width:100%;border-collapse:collapse;margin:20px 0}th,td{text-align:left;vertical-align:top;padding:10px 0;border-top:1px solid #c8cdcd}th{width:38%;font-weight:600;color:#465b5a}small{color:#465b5a}</style></head><body>
<h1>Recibo de contribuição</h1><p>${seguro(r.igreja.nome)}<br>CNPJ ${seguro(r.igreja.cnpj)} · ${seguro(r.igreja.cidade)}</p>
<p class="v">${seguro(reais(r.valor))}</p><p>${seguro(r.extenso)}</p>
<table>${linha("Recebemos de", r.contribuinte)}${r.familiares.length ? linha("Corresponde também a", r.familiares.join(", ")) : ""}${linha("Referente a", r.tipo)}${linha("Data", dataCompleta(r.data))}${linha("Forma", r.forma)}${linha("Número", r.numero)}</table>
${r.familiares.length ? "<p><small>O valor é um só, da família toda. Não é por pessoa.</small></p>" : ""}</body></html>`;
}
