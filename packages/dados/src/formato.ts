/**
 * Formatação em português do Brasil, sem depender do Intl do aparelho
 * (o Hermes do React Native não traz todos os fusos e formatos em todo celular).
 */
import type { Centavos, DataISO, MomentoISO } from "./tipos";

const NBSP = " ";
const MENOS = "−";

const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];
const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const DIAS_SEM_FEIRA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const DIAS_CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export const nomes = { MESES, MESES_CURTOS, DIAS, DIAS_SEM_FEIRA, DIAS_CURTOS };

// ---------------------------------------------------------------- dinheiro

function milhares(inteiro: string): string {
  return inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** 189000 → "R$ 1.890,00" */
export function reais(valor: Centavos): string {
  const negativo = valor < 0;
  const abs = Math.abs(Math.round(valor));
  const texto = `R$${NBSP}${milhares(String(Math.floor(abs / 100)))},${String(abs % 100).padStart(2, "0")}`;
  return negativo ? `${MENOS}${texto}` : texto;
}

/** 4892000 → "R$ 48.920" (sem centavos, para números grandes de painel). */
export function reaisInteiros(valor: Centavos): string {
  const negativo = valor < 0;
  const texto = `R$${NBSP}${milhares(String(Math.round(Math.abs(valor) / 100)))}`;
  return negativo ? `${MENOS}${texto}` : texto;
}

/** 4892000 → "48,9 mil"; 69000 → "690". Para rótulos de gráfico. */
export function milReais(valor: Centavos): string {
  const r = valor / 100;
  if (Math.abs(r) < 1000) return `${r < 0 ? MENOS : ""}${Math.round(Math.abs(r))}`;
  const mil = Math.abs(r) / 1000;
  const casas = mil >= 100 ? 0 : 1;
  const texto = mil.toFixed(casas).replace(".", ",").replace(/,0$/, "");
  return `${r < 0 ? MENOS : ""}${texto}${NBSP}mil`;
}

/** Entrada: "+ R$ 3.480,00"; saída: "− R$ 1.126,40". */
export function reaisComSinal(valor: Centavos, tipo: "entrada" | "saida" | "transferencia"): string {
  if (tipo === "transferencia") return reais(valor);
  return `${tipo === "entrada" ? "+" : MENOS}${NBSP}${reais(Math.abs(valor))}`;
}

/** "R$ 1.890,00", "1890,5", "186.40" ou só dígitos → centavos. Devolve null se não der para ler. */
export function lerReais(texto: string): Centavos | null {
  const limpo = texto.replace(/[^\d,.-]/g, "");
  if (!limpo) return null;
  let normal = limpo;
  if (limpo.includes(",")) normal = limpo.replace(/\./g, "").replace(",", ".");
  else if (/\.\d{3}(\.|$)/.test(limpo)) normal = limpo.replace(/\./g, "");
  const numero = Number(normal);
  if (!Number.isFinite(numero)) return null;
  return Math.round(numero * 100);
}

/** Máscara de digitação de dinheiro: os dígitos entram pela direita, como nos apps de banco. */
export function mascararReais(digitos: string): { texto: string; valor: Centavos } {
  const so = digitos.replace(/\D/g, "").replace(/^0+/, "").slice(0, 11);
  const valor = so ? Number(so) : 0;
  return { texto: reais(valor), valor };
}

// ---------------------------------------------------------------- datas

/** Fusos do Brasil (sem horário de verão desde 2019). */
const OFFSET_MINUTOS: Record<string, number> = {
  "America/Sao_Paulo": -180,
  "America/Bahia": -180,
  "America/Fortaleza": -180,
  "America/Recife": -180,
  "America/Belem": -180,
  "America/Maceio": -180,
  "America/Araguaina": -180,
  "America/Santarem": -180,
  "America/Manaus": -240,
  "America/Cuiaba": -240,
  "America/Campo_Grande": -240,
  "America/Porto_Velho": -240,
  "America/Boa_Vista": -240,
  "America/Rio_Branco": -300,
  "America/Eirunepe": -300,
  "America/Noronha": -120,
};

export const FUSO_PADRAO = "America/Sao_Paulo";

function offset(fuso: string): number {
  return OFFSET_MINUTOS[fuso] ?? -180;
}

export interface PartesData {
  ano: number;
  mes: number;
  dia: number;
  hora: number;
  minuto: number;
  diaSemana: number;
}

export function partes(momento: MomentoISO | Date, fuso = FUSO_PADRAO): PartesData {
  const ms = (typeof momento === "string" ? new Date(momento) : momento).getTime() + offset(fuso) * 60_000;
  const d = new Date(ms);
  return {
    ano: d.getUTCFullYear(),
    mes: d.getUTCMonth() + 1,
    dia: d.getUTCDate(),
    hora: d.getUTCHours(),
    minuto: d.getUTCMinutes(),
    diaSemana: d.getUTCDay(),
  };
}

function partesDeData(data: DataISO): PartesData {
  const [a, m, d] = data.split("-").map(Number) as [number, number, number];
  const utc = new Date(Date.UTC(a, m - 1, d));
  return { ano: a, mes: m, dia: d, hora: 0, minuto: 0, diaSemana: utc.getUTCDay() };
}

const dois = (n: number) => String(n).padStart(2, "0");

/** Data do calendário no fuso da igreja. */
export function dataISO(momento: MomentoISO | Date, fuso = FUSO_PADRAO): DataISO {
  const p = partes(momento, fuso);
  return `${p.ano}-${dois(p.mes)}-${dois(p.dia)}`;
}

/** "2026-11" */
export function mesISO(data: DataISO | MomentoISO | Date, fuso = FUSO_PADRAO): string {
  if (typeof data === "string" && /^\d{4}-\d{2}-\d{2}$/.test(data)) return data.slice(0, 7);
  return dataISO(data, fuso).slice(0, 7);
}

/** Monta o momento de uma data e hora locais: ("2026-11-20", "20:00") → "2026-11-20T20:00:00-03:00". */
export function momento(data: DataISO, horario = "00:00", fuso = FUSO_PADRAO): MomentoISO {
  const min = offset(fuso);
  const sinal = min <= 0 ? "-" : "+";
  const abs = Math.abs(min);
  return `${data}T${horario.length === 5 ? `${horario}:00` : horario}${sinal}${dois(Math.floor(abs / 60))}:${dois(abs % 60)}`;
}

export function somarDias(data: DataISO, dias: number): DataISO {
  const p = partesDeData(data);
  const d = new Date(Date.UTC(p.ano, p.mes - 1, p.dia + dias));
  return `${d.getUTCFullYear()}-${dois(d.getUTCMonth() + 1)}-${dois(d.getUTCDate())}`;
}

export function somarMeses(mes: string, n: number): string {
  const [a, m] = mes.split("-").map(Number) as [number, number];
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${dois(d.getUTCMonth() + 1)}`;
}

export function diasEntre(de: DataISO, ate: DataISO): number {
  const a = partesDeData(de);
  const b = partesDeData(ate);
  return Math.round((Date.UTC(b.ano, b.mes - 1, b.dia) - Date.UTC(a.ano, a.mes - 1, a.dia)) / 86_400_000);
}

export function diaDaSemana(data: DataISO): number {
  return partesDeData(data).diaSemana;
}

function p(valor: DataISO | MomentoISO, fuso: string): PartesData {
  return /^\d{4}-\d{2}-\d{2}$/.test(valor) ? partesDeData(valor) : partes(valor, fuso);
}

/** "19h30", "20h" */
export function hora(valor: MomentoISO, fuso = FUSO_PADRAO): string {
  const x = partes(valor, fuso);
  return x.minuto === 0 ? `${x.hora}h` : `${x.hora}h${dois(x.minuto)}`;
}

/** "20:00" → "20h" */
export function horaDeHorario(horario: string): string {
  const [h, m] = horario.split(":").map(Number) as [number, number];
  return m === 0 ? `${h}h` : `${h}h${dois(m)}`;
}

/** "18/11" */
export function dataCurta(valor: DataISO | MomentoISO, fuso = FUSO_PADRAO): string {
  const x = p(valor, fuso);
  return `${dois(x.dia)}/${dois(x.mes)}`;
}

/** "18/11/2026" */
export function dataCompleta(valor: DataISO | MomentoISO, fuso = FUSO_PADRAO): string {
  const x = p(valor, fuso);
  return `${dois(x.dia)}/${dois(x.mes)}/${x.ano}`;
}

/** "18 de novembro" */
export function diaEMes(valor: DataISO | MomentoISO, fuso = FUSO_PADRAO): string {
  const x = p(valor, fuso);
  return `${x.dia} de ${MESES[x.mes - 1]}`;
}

/** "18 nov 2026" */
export function dataAbreviada(valor: DataISO | MomentoISO, fuso = FUSO_PADRAO): string {
  const x = p(valor, fuso);
  return `${x.dia} ${MESES_CURTOS[x.mes - 1]} ${x.ano}`;
}

/** "Quarta-feira, 18 de novembro" */
export function dataPorExtenso(valor: DataISO | MomentoISO, fuso = FUSO_PADRAO): string {
  const x = p(valor, fuso);
  const dia = DIAS[x.diaSemana] ?? "";
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, ${x.dia} de ${MESES[x.mes - 1]}`;
}

/** "Sexta, 20h" */
export function diaEHora(valor: MomentoISO, fuso = FUSO_PADRAO): string {
  return `${DIAS_SEM_FEIRA[partes(valor, fuso).diaSemana]}, ${hora(valor, fuso)}`;
}

/** "Sexta, 20 de novembro, 20h" */
export function diaDataEHora(valor: MomentoISO, fuso = FUSO_PADRAO): string {
  const x = partes(valor, fuso);
  return `${DIAS_SEM_FEIRA[x.diaSemana]}, ${x.dia} de ${MESES[x.mes - 1]}, ${hora(valor, fuso)}`;
}

/** "Qua" */
export function diaCurto(valor: DataISO | MomentoISO, fuso = FUSO_PADRAO): string {
  return DIAS_CURTOS[p(valor, fuso).diaSemana] ?? "";
}

/** "novembro de 2026" */
export function mesPorExtenso(mes: string): string {
  const [a, m] = mes.split("-").map(Number) as [number, number];
  return `${MESES[m - 1]} de ${a}`;
}

export function mesCurto(mes: string): string {
  const m = Number(mes.split("-")[1]);
  return MESES_CURTOS[m - 1] ?? "";
}

/** "13 a 15 de fevereiro", "30 de janeiro a 2 de fevereiro", "29 de novembro". */
export function intervalo(inicio: MomentoISO, fim: MomentoISO, fuso = FUSO_PADRAO): string {
  const a = partes(inicio, fuso);
  const b = partes(fim, fuso);
  if (a.ano === b.ano && a.mes === b.mes && a.dia === b.dia) return `${a.dia} de ${MESES[a.mes - 1]}`;
  if (a.ano === b.ano && a.mes === b.mes) return `${a.dia} a ${b.dia} de ${MESES[a.mes - 1]}`;
  return `${a.dia} de ${MESES[a.mes - 1]} a ${b.dia} de ${MESES[b.mes - 1]}`;
}

/** Para o painel: "13 a 15 fev 2027", "29 nov 2026". */
export function intervaloCurto(inicio: MomentoISO, fim: MomentoISO, fuso = FUSO_PADRAO): string {
  const a = partes(inicio, fuso);
  const b = partes(fim, fuso);
  if (a.ano === b.ano && a.mes === b.mes && a.dia === b.dia) return `${a.dia} ${MESES_CURTOS[a.mes - 1]} ${a.ano}`;
  if (a.ano === b.ano && a.mes === b.mes) return `${a.dia} a ${b.dia} ${MESES_CURTOS[a.mes - 1]} ${a.ano}`;
  return `${a.dia} ${MESES_CURTOS[a.mes - 1]} a ${b.dia} ${MESES_CURTOS[b.mes - 1]} ${b.ano}`;
}

/** "agora", "hoje, 15h", "ontem", "há 3 dias", "12/11". */
export function quando(valor: MomentoISO, agora: MomentoISO, fuso = FUSO_PADRAO): string {
  const diff = new Date(agora).getTime() - new Date(valor).getTime();
  if (diff >= 0 && diff < 60 * 60_000) return "agora";
  const dias = diasEntre(dataISO(valor, fuso), dataISO(agora, fuso));
  if (dias === 0) return `hoje, ${hora(valor, fuso)}`;
  if (dias === 1) return "ontem";
  if (dias > 1 && dias < 7) return `há ${dias} dias`;
  return dataCurta(valor, fuso);
}

/** "Hoje, 20h", "Amanhã, 20h", "Sexta, 20h". */
export function quandoProximo(valor: MomentoISO, agora: MomentoISO, fuso = FUSO_PADRAO): string {
  const dias = diasEntre(dataISO(agora, fuso), dataISO(valor, fuso));
  if (dias === 0) return `Hoje, ${hora(valor, fuso)}`;
  if (dias === 1) return `Amanhã, ${hora(valor, fuso)}`;
  if (dias > 1 && dias < 7) return diaEHora(valor, fuso);
  return `${dataCurta(valor, fuso)}, ${hora(valor, fuso)}`;
}

/** Bom dia até o meio-dia, boa tarde até as 18h, boa noite depois (e de madrugada). */
export function saudacao(agora: MomentoISO, fuso = FUSO_PADRAO): string {
  const h = partes(agora, fuso).hora;
  return h >= 5 && h < 12 ? "Bom dia" : h >= 12 && h < 18 ? "Boa tarde" : "Boa noite";
}

/** Hoje, Amanhã, “Sex, 20” ou “13/02”. */
export function diaRelativo(valor: MomentoISO, agora: MomentoISO, fuso = FUSO_PADRAO): string {
  const n = diasEntre(dataISO(agora, fuso), dataISO(valor, fuso));
  if (n === 0) return "Hoje";
  if (n === 1) return "Amanhã";
  return n > 1 && n < 7 ? `${diaCurto(valor, fuso)}, ${partes(valor, fuso).dia}` : dataCurta(valor, fuso);
}

/** Só quando interessa: começa em menos de 2 horas ou está acontecendo. Sem hora de fim, vale 2 horas. */
export function momentoAoVivo(inicio: MomentoISO, fim: MomentoISO | null, agora: MomentoISO): { agora: boolean; texto: string } | null {
  const falta = Math.round((new Date(inicio).getTime() - new Date(agora).getTime()) / 60_000);
  const acaba = fim ? new Date(fim).getTime() : new Date(inicio).getTime() + 7_200_000;
  if (falta > 120) return null;
  if (falta > 0) return { agora: false, texto: falta < 60 ? `Começa em ${falta} min` : `Começa em ${Math.floor(falta / 60)}h${falta % 60 ? String(falta % 60).padStart(2, "0") : ""}` };
  return new Date(agora).getTime() < acaba ? { agora: true, texto: "Acontecendo agora" } : null;
}

export function idade(nascimento: DataISO, hoje: DataISO): number {
  const n = partesDeData(nascimento);
  const h = partesDeData(hoje);
  let anos = h.ano - n.ano;
  if (h.mes < n.mes || (h.mes === n.mes && h.dia < n.dia)) anos -= 1;
  return anos;
}

// ---------------------------------------------------------------- pessoas

/** Só dígitos com DDI 55. Aceita "(62) 9 9999-7735", "+55 62 99999-7735" etc. */
export function normalizarTelefone(texto: string): string | null {
  let d = texto.replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  if (!/^55\d{10,11}$/.test(d)) return null;
  return d;
}

/** "5562999997735" → "(62) 9 9999-7735" */
export function telefone(digitos: string | null): string {
  if (!digitos) return "";
  const d = digitos.startsWith("55") ? digitos.slice(2) : digitos;
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d[2]} ${d.slice(3, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return digitos;
}

/** "5562999997735" → "(62) 9 ••••-7735" (lista do painel; o número inteiro só na ficha). */
export function telefoneMascarado(digitos: string | null): string {
  if (!digitos) return "—";
  const d = digitos.startsWith("55") ? digitos.slice(2) : digitos;
  if (d.length < 10) return "—";
  return `(${d.slice(0, 2)}) ${d.length === 11 ? `${d[2]} ` : ""}••••-${d.slice(-4)}`;
}

/** Máscara de digitação: "629999977" → "(62) 9 9999-77" */
export function mascararTelefone(texto: string): string {
  const d = texto.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "").slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 3) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d[2]} ${d.slice(3)}`;
  return `(${d.slice(0, 2)}) ${d[2]} ${d.slice(3, 7)}-${d.slice(7)}`;
}

const TRATAMENTOS = /^(pr|pra|pastor|pastora|dr|dra|irmã|irmão|ir)\.?$/i;

/** "Pr. Marcos Oliveira" → "MO" */
export function iniciais(nome: string): string {
  const partesNome = nome.split(/\s+/).filter((x) => x && !TRATAMENTOS.test(x) && !/^(da|de|do|das|dos|e)$/i.test(x));
  const primeira = partesNome[0]?.[0] ?? "";
  const ultima = partesNome.length > 1 ? (partesNome[partesNome.length - 1]?.[0] ?? "") : "";
  return `${primeira}${ultima}`.toUpperCase();
}

/** "Pr. Marcos Oliveira" → "Marcos" */
export function primeiroNome(nome: string): string {
  return nome.split(/\s+/).find((x) => x && !TRATAMENTOS.test(x)) ?? nome;
}

export function plural(n: number, um: string, varios: string): string {
  return `${n} ${n === 1 ? um : varios}`;
}

export function semAcento(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** Para buscas: ignora acentos e maiúsculas. */
export function contem(texto: string, busca: string): boolean {
  return semAcento(texto).toLowerCase().includes(semAcento(busca).toLowerCase().trim());
}
