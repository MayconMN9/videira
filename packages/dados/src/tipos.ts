/** Tipos do domínio, usados pelo app, pelo painel e pelas duas fontes de dados (demonstração e Supabase). */

export type Id = string;
/** Dinheiro sempre em centavos inteiros: R$ 1.890,00 = 189000. */
export type Centavos = number;
/** Data do calendário, no fuso da igreja: "2026-11-18". */
export type DataISO = string;
/** Momento exato, ISO 8601 com fuso: "2026-11-18T19:42:00-03:00". */
export type MomentoISO = string;

export type Papel = "pastor" | "tesouraria" | "secretaria" | "lider_celula" | "equipe_evento" | "comunicacao" | "admin";
export type SituacaoPessoa = "membro" | "frequentador" | "visitante" | "inativo";

export interface Igreja {
  id: Id;
  nome: string;
  nomeCurto: string;
  cidade: string;
  uf: string;
  cnpj: string;
  endereco: string;
  chavePix: string;
  nomeRecebedorPix: string;
  cidadePix: string;
  fuso: string;
}

export interface Pessoa {
  id: Id;
  igrejaId: Id;
  nome: string;
  /** Só dígitos, com DDI: "5562999997735". */
  telefone: string | null;
  email: string | null;
  nascimento: DataISO | null;
  bairro: string | null;
  situacao: SituacaoPessoa;
  membroDesde: DataISO | null;
  etapaTrilha: string | null;
  familiaId: Id | null;
  ultimaPresenca: MomentoISO | null;
  papeis: Papel[];
  celulaId: Id | null;
  temConta: boolean;
  criadoEm: MomentoISO;
  /** Visitante: data em que alguém da igreja já falou com ele. */
  contatadoEm: MomentoISO | null;
}

export interface Preferencias {
  diretorio: boolean;
  aniversario: boolean;
  fotos: boolean;
  avisosWhatsapp: boolean;
  avisosPush: boolean;
}

export type Finalidade = "conta" | keyof Preferencias | "saude_evento";

export interface Consentimento {
  finalidade: Finalidade;
  aceito: boolean;
  versaoTermo: string;
  registradoEm: MomentoISO;
}

export interface Celula {
  id: Id;
  igrejaId: Id;
  nome: string;
  publico: string;
  /** 0 = domingo … 6 = sábado. */
  diaSemana: number;
  /** "20:00" */
  horario: string;
  bairro: string;
  /** Só para quem é da célula; nulo para os demais. */
  endereco: string | null;
  whatsappGrupo: string | null;
  lideres: { id: Id; nome: string }[];
  totalMembros: number;
}

export interface Encontro {
  id: Id;
  celulaId: Id;
  data: DataISO;
  inicio: MomentoISO;
  local: string | null;
  estudoTitulo: string | null;
  estudoResumo: string | null;
  confirmados: number;
  euConfirmei: boolean;
  chamadaFeita: boolean;
}

export interface ItemChamada {
  pessoaId: Id;
  nome: string;
  visitante: boolean;
  presente: boolean;
  /** Ausências seguidas antes deste encontro. */
  faltasSeguidas: number;
  observacao: string | null;
}

export type TipoConta = "banco" | "pix" | "caixa";
export interface Conta {
  id: Id;
  nome: string;
  tipo: TipoConta;
  saldoInicial: Centavos;
}

export type TipoLancamento = "entrada" | "saida" | "transferencia";
export type SituacaoLancamento =
  | "aguardando_pagamento"
  | "para_aprovar"
  | "aprovado"
  | "pago"
  | "conciliado"
  | "recusado"
  | "cancelado";
export type FormaPagamento = "pix" | "dinheiro" | "cartao" | "transferencia" | "boleto";

export interface Categoria {
  id: Id;
  /** Chave fixa das categorias que o app usa, como "dizimos". */
  chave?: string | null;
  nome: string;
  tipo: "entrada" | "saida";
}

export interface CentroCusto {
  id: Id;
  nome: string;
}

export interface Comprovante {
  nome: string;
  caminho: string;
  tamanho: number | null;
}

export interface Lancamento {
  id: Id;
  igrejaId: Id;
  tipo: TipoLancamento;
  valor: Centavos;
  data: DataISO;
  descricao: string;
  detalhe: string | null;
  categoriaId: Id | null;
  centroId: Id | null;
  contaId: Id | null;
  contaDestinoId: Id | null;
  situacao: SituacaoLancamento;
  forma: FormaPagamento | null;
  comprovante: Comprovante | null;
  contribuinteId: Id | null;
  eventoId: Id | null;
  reembolsarParaId: Id | null;
  /** Quando este lançamento é o estorno de outro. */
  estornoDeId: Id | null;
  estornadoEm: MomentoISO | null;
  criadoPorId: Id | null;
  criadoEm: MomentoISO;
  aprovadoPorId: Id | null;
  aprovadoEm: MomentoISO | null;
  recusaMotivo: string | null;
  txid: string | null;
  /** Linha do orçamento de um evento, como "Local" ou "Alimentação". */
  rubrica: string | null;
  /** Dia em que a conta vence (saídas). Depois de paga, "data" vira o dia do pagamento e o vencimento continua aqui. */
  vencimento?: DataISO | null;
  pagoEm?: DataISO | null;
  /** Parcelas da mesma compra têm a mesma série. */
  serieId?: Id | null;
  parcela?: number | null;
  totalParcelas?: number | null;
  /** Conta que se repete todo mês, e o mês desta ("2026-11"). */
  contaFixaId?: Id | null;
  competencia?: string | null;
  /** Dízimo da família: um valor só, feito pelo contribuinte, que vale para os familiares da época. */
  emFamilia?: boolean;
  familiaIds?: Id[] | null;
  familiares?: string[] | null;
}

/** Conta que vem todo mês, sem data para acabar, como o aluguel. O reajuste vale de um dia em diante. */
export interface ContaFixa {
  id: Id;
  descricao: string;
  detalhe: string | null;
  dia: number;
  inicio: DataISO;
  fim: DataISO | null;
  categoriaId: Id | null;
  centroId: Id | null;
  contaId: Id | null;
  forma: FormaPagamento | null;
  valores: { aPartir: DataISO; valor: Centavos }[];
  /** Até este valor, os próximos meses já nascem aprovados. */
  valorAprovado: Centavos | null;
  aprovadoPorId: Id | null;
  criadoPorId: Id | null;
}

export interface Familia {
  id: Id;
  responsavelId: Id;
  pessoas: { id: Id; nome: string }[];
}

export interface RegistroHistorico {
  em: MomentoISO;
  autor: string;
  acao: string;
}

export interface Orcamento {
  /** "2026-11" */
  mes: string;
  categoriaId: Id;
  previsto: Centavos;
}

export type SituacaoEvento = "rascunho" | "publicado" | "encerrado" | "cancelado";

export interface PerguntaInscricao {
  id: string;
  rotulo: string;
  tipo: "lista" | "texto";
  opcoes?: string[];
  /** Dado de saúde: pede consentimento e some depois do evento. */
  sensivel?: boolean;
}

export interface Lote {
  id: Id;
  nome: string;
  preco: Centavos;
  valeAte: DataISO | null;
}

export interface Evento {
  id: Id;
  igrejaId: Id;
  titulo: string;
  capa?: string | null;
  publico: string;
  descricao: string;
  inicio: MomentoISO;
  fim: MomentoISO;
  local: string;
  endereco: string | null;
  observacaoChegada: string | null;
  idadeMin: number | null;
  idadeMax: number | null;
  vagas: number | null;
  inscricoesAte: DataISO | null;
  exigeInscricao: boolean;
  situacao: SituacaoEvento;
  mostrarNaAgenda: boolean;
  centroId: Id | null;
  listaEspera: boolean;
  aceitaPix: boolean;
  aceitaCartao: boolean;
  perguntas: PerguntaInscricao[];
  lotes: Lote[];
  orcamento: { categoria: string; previsto: Centavos }[];
  /** Para eventos sem inscrição: quantos vieram. */
  presentesContados: number | null;
}

export type SituacaoInscricao = "aguardando_pagamento" | "confirmada" | "cancelada" | "lista_espera";
export type Autorizacao = "nao_precisa" | "pendente" | "autorizada";

export interface Inscricao {
  id: Id;
  eventoId: Id;
  pessoaId: Id;
  nome: string;
  idade: number | null;
  valor: Centavos;
  situacao: SituacaoInscricao;
  autorizacao: Autorizacao;
  autorizadoPor: string | null;
  respostas: Record<string, string>;
  codigo: string;
  checkInEm: MomentoISO | null;
  criadoEm: MomentoISO;
  pagoEm: MomentoISO | null;
}

export type TipoAviso = "informativo" | "importante" | "urgente";
export type PublicoAviso = "todos" | "celula" | "grupo";

export interface Aviso {
  id: Id;
  igrejaId: Id;
  tipo: TipoAviso;
  titulo: string;
  /** "arte:<nome>" ou o endereço da foto. Vazio: o app escolhe a ilustração pelo texto. */
  imagem?: string | null;
  texto: string;
  publico: PublicoAviso;
  celulaId: Id | null;
  grupo: string | null;
  eventoId: Id | null;
  autorId: Id | null;
  autorNome: string;
  /** Rótulo da origem quando não é uma pessoa, como "Secretaria da igreja". */
  origem: string | null;
  publicadoEm: MomentoISO;
  lido: boolean;
}

export type TipoAgenda = "culto" | "celulas" | "evento" | "curso";

export interface ItemAgenda {
  id: Id;
  tipo: TipoAgenda;
  titulo: string;
  inicio: MomentoISO;
  fim: MomentoISO | null;
  local: string;
  observacao: string | null;
  eventoId: Id | null;
}

export interface Versiculo {
  referencia: string;
  texto: string;
  versao: string;
  /** Capítulo no formato USFM, como "PSA.23", para abrir na Bíblia. */
  capitulo: string;
}

export interface CapituloBiblia {
  referencia: string;
  titulo: string;
  subtitulo: string | null;
  versao: string;
  versiculos: { numero: number; texto: string }[];
  /** Na demonstração, o texto vem incompleto: a versão licenciada chega pelo servidor. */
  aviso: string | null;
}

export interface Marcador {
  id: Id;
  referencia: string;
  texto: string;
  cor: "amarelo" | "verde" | "azul" | "rosa" | "laranja";
  criadoEm: MomentoISO;
}

export interface Sessao {
  usuarioId: Id;
  pessoa: Pessoa;
  igreja: Igreja;
}
