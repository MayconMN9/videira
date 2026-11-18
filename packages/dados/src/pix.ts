/**
 * Pix copia e cola (BR Code estático), no formato EMV do Manual de Padrões para Iniciação do Pix (Banco Central).
 * A pessoa cola o código no app do próprio banco, confere o nome e o CNPJ da igreja e paga lá.
 */
import { semAcento } from "./formato";
import type { Centavos } from "./tipos";

function campo(id: string, valor: string): string {
  if (valor.length > 99) throw new Error(`Campo ${id} do Pix passou de 99 caracteres`);
  return `${id}${String(valor.length).padStart(2, "0")}${valor}`;
}

/** CRC16-CCITT-FALSE (polinômio 0x1021, início 0xFFFF), exigido no campo 63. */
export function crc16(texto: string): string {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function limpar(texto: string, max: number): string {
  return semAcento(texto)
    .replace(/[^A-Za-z0-9 .\-]/g, "")
    .trim()
    .slice(0, max)
    .toUpperCase();
}

/** Identificador da contribuição: até 25 letras e números. */
export function gerarTxid(prefixo = "VG"): string {
  const alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = prefixo;
  for (let i = 0; i < 18; i++) s += alfabeto[Math.floor(Math.random() * alfabeto.length)];
  return s.slice(0, 25);
}

export interface DadosPix {
  chave: string;
  nomeRecebedor: string;
  cidade: string;
  valor?: Centavos;
  txid?: string;
}

export function pixCopiaECola({ chave, nomeRecebedor, cidade, valor, txid }: DadosPix): string {
  const contaRecebedor = campo("26", campo("00", "br.gov.bcb.pix") + campo("01", chave.trim()));
  const id = (txid ?? "***").replace(/[^A-Za-z0-9*]/g, "").slice(0, 25) || "***";
  const corpo =
    campo("00", "01") +
    contaRecebedor +
    campo("52", "0000") +
    campo("53", "986") +
    (valor && valor > 0 ? campo("54", (valor / 100).toFixed(2)) : "") +
    campo("58", "BR") +
    campo("59", limpar(nomeRecebedor, 25)) +
    campo("60", limpar(cidade, 15)) +
    campo("62", campo("05", id));
  const semCrc = `${corpo}6304`;
  return semCrc + crc16(semCrc);
}

/** Lê os campos de um BR Code, para conferir o que vai ser pago. */
export function lerPix(codigo: string): Record<string, string> {
  const campos: Record<string, string> = {};
  let i = 0;
  while (i + 4 <= codigo.length) {
    const id = codigo.slice(i, i + 2);
    const tamanho = Number(codigo.slice(i + 2, i + 4));
    campos[id] = codigo.slice(i + 4, i + 4 + tamanho);
    i += 4 + tamanho;
  }
  return campos;
}

export function pixValido(codigo: string): boolean {
  if (codigo.length < 8 || !codigo.includes("6304")) return false;
  const corpo = codigo.slice(0, -4);
  return crc16(corpo) === codigo.slice(-4);
}
