/**
 * O contrato que o app e o painel usam. Há duas implementações com o mesmo comportamento:
 * - demo.ts: dados de exemplo na memória, para testar sem servidor;
 * - supabase.ts: o banco de verdade, com as regras conferidas no servidor.
 */
import type {
  Aviso, Autorizacao, CapituloBiblia, Categoria, Celula, CentroCusto, Centavos, Consentimento, Conta, ContaFixa, DataISO,
  Encontro, Evento, Familia, Finalidade, FormaPagamento, Id, Igreja, Inscricao, ItemAgenda, ItemChamada, Lancamento, Marcador,
  MomentoISO, Orcamento, Papel, Pessoa, Preferencias, PublicoAviso, RegistroHistorico, Sessao, SituacaoEvento,
  SituacaoPessoa, TipoAviso, TipoLancamento, Versiculo,
} from "./tipos";
import type { Recibo } from "./contas";

export type Canal = "whatsapp" | "sms";

export interface ResultadoCodigo {
  /** Pessoa nova ou que ainda não aceitou os termos: vai para a tela de consentimento. */
  precisaConsentimento: boolean;
  nomeConhecido: string | null;
}

export interface Cadastro {
  nome: string;
  preferencias: Preferencias;
}

export interface NovaContribuicao {
  categoria: "dizimo" | "oferta" | "campanha";
  valor: Centavos;
  campanha?: string;
  /** Dízimo em nome da família: um valor só para todos. */
  emFamilia?: boolean;
}

export interface Contribuicao {
  lancamento: Lancamento;
  pixCopiaECola: string;
  recebedor: { nome: string; cnpj: string; cidade: string };
}

export interface FiltroLancamentos {
  mes?: string;
  contaId?: Id;
  centroId?: Id;
  categoriaId?: Id;
  busca?: string;
  semNota?: boolean;
  situacao?: Lancamento["situacao"];
  pagina?: number;
  porPagina?: number;
}

export interface Pagina<T> {
  itens: T[];
  total: number;
  pagina: number;
  porPagina: number;
}

export interface DadosLancamento {
  tipo: TipoLancamento;
  valor: Centavos;
  data: DataISO;
  descricao: string;
  detalhe?: string | null;
  categoriaId?: Id | null;
  centroId?: Id | null;
  contaId?: Id | null;
  contaDestinoId?: Id | null;
  forma?: FormaPagamento | null;
  eventoId?: Id | null;
  /** Saída já paga: o dia do pagamento. Sem isso, fica em aberto até alguém marcar como paga. */
  pagoEm?: DataISO | null;
  /** Quem deu o dízimo ou a oferta. No dízimo é obrigatório. */
  contribuinteId?: Id | null;
  emFamilia?: boolean;
}

export interface PedidoDespesa {
  valor: Centavos;
  data: DataISO;
  descricao: string;
  detalhe?: string | null;
  categoriaId: Id;
  centroId: Id;
  /** "eu": a pessoa pagou do bolso e recebe o reembolso por Pix depois de aprovado. */
  quemPagou: "igreja" | "eu";
  comprovante?: { nome: string; tipo: string; dados: Blob | ArrayBuffer | string } | null;
}

export interface ResumoTesouraria {
  mes: string;
  entradas: Centavos;
  saidas: Centavos;
  resultado: Centavos;
  paraAprovar: { quantidade: number; total: Centavos; queEuPossoAprovar: number };
  saldos: { conta: Conta; saldo: Centavos }[];
  vencimentos: Lancamento[];
}

export interface DespesaParaAprovar {
  lancamento: Lancamento;
  categoria: string | null;
  centro: string | null;
  pedidoPor: string;
  orcamento: { categoria: string; previsto: Centavos; usado: Centavos } | null;
}

export interface RelatorioFinanceiro {
  periodo: { de: string; ate: string };
  entradas: Centavos;
  saidas: Centavos;
  resultado: Centavos;
  saldoNasContas: Centavos;
  resultadoMensal: { mes: string; entradas: Centavos; saidas: Centavos; resultado: Centavos }[];
  entradasPorOrigem: { nome: string; valor: Centavos }[];
  saidasPorCentro: { nome: string; valor: Centavos }[];
  prestacao: { total: number; comNota: number; semNota: Lancamento[] };
}

export interface VisaoGeral {
  mes: string;
  membrosAtivos: number;
  membrosNovosNoMes: number;
  celulas: { total: number; comChamadaNaSemana: number };
  financeiro: { entradas: Centavos; saidas: Centavos; resultado: Centavos };
  visitantes: { novos: number; semContato: number };
  serie: { mes: string; entradas: Centavos; saidas: Centavos }[];
  pendencias: { despesasParaAprovar: { quantidade: number; total: Centavos }; visitantesSemContato: number; semNota: number; pixParaConciliar: number; contasVencendo: { quantidade: number; total: Centavos; atrasadas: number } };
  proximosEventos: ResumoEvento[];
  ultimosLancamentos: Lancamento[];
}

export interface ResumoEvento {
  evento: Evento;
  inscritos: number;
  aguardandoPagamento: number;
  presentes: number;
  receita: Centavos;
  despesas: Centavos;
}

export interface DetalheEvento extends ResumoEvento {
  gastosPorCategoria: { categoria: string; previsto: Centavos; gasto: Centavos }[];
  despesas_: Lancamento[];
}

export interface FiltroPessoas {
  busca?: string;
  situacao?: SituacaoPessoa;
  pagina?: number;
  porPagina?: number;
}

export interface LinhaPessoa {
  pessoa: Pessoa;
  celula: string | null;
}

export interface ContagemPessoas {
  total: number;
  membros: number;
  frequentadores: number;
  visitantes90Dias: number;
  duplicados: number;
}

export interface DadosPessoa {
  nome: string;
  telefone: string | null;
  email?: string | null;
  nascimento?: DataISO | null;
  bairro?: string | null;
  situacao: SituacaoPessoa;
  celulaId?: Id | null;
  etapaTrilha?: string | null;
  papeis?: Papel[];
}

export interface DadosEvento {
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
  mostrarNaAgenda: boolean;
  listaEspera: boolean;
  aceitaPix: boolean;
  aceitaCartao: boolean;
  perguntas: Evento["perguntas"];
  lotes: Omit<Evento["lotes"][number], "id">[];
  orcamento: Evento["orcamento"];
}

export interface Ingresso {
  inscricao: Inscricao;
  evento: Evento;
  pixCopiaECola: string | null;
}

export interface ResultadoCheckIn {
  ok: boolean;
  mensagem: string;
  inscricao: Inscricao | null;
}

export interface NovoAviso {
  tipo: TipoAviso;
  titulo: string;
  imagem?: string | null;
  texto: string;
  publico: PublicoAviso;
  celulaId?: Id | null;
  grupo?: string | null;
  eventoId?: Id | null;
  agendadoPara?: MomentoISO | null;
}

export interface InicioMembro {
  avisoDestaque: Aviso | null;
  avisosNaoLidos: number;
  proximoCulto: ItemAgenda | null;
  versiculo: Versiculo | null;
  minhaCelula: { celula: Celula; proximo: Encontro | null } | null;
  ingressosAtivos: number;
}

export interface Repositorio {
  readonly modo: "demo" | "supabase";
  /** Hora atual. Na demonstração, o relógio fica parado em 18/11/2026, 19h42, como nas telas desenhadas. */
  agora(): MomentoISO;

  // Sessão e conta
  sessao(): Promise<Sessao | null>;
  aoMudarSessao(ouvir: (sessao: Sessao | null) => void): () => void;
  enviarCodigo(telefone: string, canal: Canal): Promise<void>;
  confirmarCodigo(telefone: string, codigo: string): Promise<ResultadoCodigo>;
  concluirCadastro(dados: Cadastro): Promise<void>;
  /** Só na demonstração: entra direto como uma das pessoas de exemplo. */
  entrarComo?(pessoaId: Id): Promise<void>;
  pessoasDeExemplo?(): { id: Id; nome: string; descricao: string }[];
  sair(): Promise<void>;

  igreja(): Promise<Igreja>;

  // Membro
  inicio(): Promise<InicioMembro>;
  agenda(de: DataISO, ate: DataISO): Promise<ItemAgenda[]>;
  avisos(): Promise<Aviso[]>;
  marcarAvisosLidos(ids: Id[]): Promise<void>;
  versiculoDoDia(): Promise<Versiculo | null>;
  capitulo(referencia: string): Promise<CapituloBiblia>;
  marcadores(): Promise<Marcador[]>;
  salvarMarcador(m: Omit<Marcador, "id" | "criadoEm">): Promise<Marcador>;

  contribuir(dados: NovaContribuicao): Promise<Contribuicao>;
  contribuicao(id: Id): Promise<Contribuicao>;
  /** Só na demonstração: faz de conta que o banco confirmou o Pix. */
  simularPixPago?(lancamentoId: Id): Promise<void>;
  /** Recibo do que chegou na conta. Quem está no dízimo da família também abre. */
  recibo(lancamentoId: Id): Promise<Recibo>;
  /** A própria família; a liderança pode ver a de outra pessoa. */
  familia(pessoaId?: Id): Promise<Familia | null>;
  /** Secretaria: quem é o responsável e quem faz parte. Lista vazia desfaz a família. */
  salvarFamilia(responsavelId: Id, pessoas: Id[]): Promise<void>;
  minhasContribuicoes(ano: number): Promise<Lancamento[]>;

  eventos(): Promise<Evento[]>;
  evento(id: Id): Promise<{ evento: Evento; vagasRestantes: number | null; minhaInscricao: Inscricao | null }>;
  inscrever(eventoId: Id, respostas: Record<string, string>): Promise<Ingresso>;
  meusIngressos(): Promise<Ingresso[]>;

  minhaCelula(): Promise<{ celula: Celula; proximo: Encontro | null } | null>;
  confirmarPresenca(encontroId: Id, vou: boolean): Promise<void>;
  buscarCelulas(filtro: { bairro?: string; publico?: string }): Promise<Celula[]>;
  quereConhecerCelula(celulaId: Id, contato?: { nome: string; telefone: string }): Promise<void>;
  registrarVisitante(dados: { nome: string; telefone: string; aceitaContato: boolean }): Promise<void>;

  preferencias(): Promise<Preferencias>;
  salvarPreferencias(p: Preferencias): Promise<void>;
  consentimentos(): Promise<Consentimento[]>;
  exportarMeusDados(): Promise<string>;
  excluirConta(): Promise<void>;

  // Liderança e gestão
  resumoTesouraria(mes: string): Promise<ResumoTesouraria>;
  despesasParaAprovar(): Promise<DespesaParaAprovar[]>;
  aprovar(lancamentoId: Id): Promise<void>;
  recusar(lancamentoId: Id, motivo: string): Promise<void>;
  pedirDespesa(dados: PedidoDespesa): Promise<Lancamento>;
  categorias(): Promise<Categoria[]>;
  centros(): Promise<CentroCusto[]>;
  contas(): Promise<Conta[]>;
  orcamentos(mes: string): Promise<Orcamento[]>;

  celulasQueLidero(): Promise<Celula[]>;
  chamada(celulaId: Id): Promise<{ encontro: Encontro; itens: ItemChamada[] }>;
  salvarChamada(encontroId: Id, presentes: Id[], visitantes: { nome: string; telefone?: string }[]): Promise<void>;

  alcanceDoAviso(publico: PublicoAviso, celulaId?: Id | null, grupo?: string | null): Promise<number>;
  /** Guarda a foto de um aviso ou evento e devolve o que gravar em "imagem" ou "capa". */
  enviarImagem(arquivo: { nome: string; tipo: string; dados: Blob | string }): Promise<string>;
  enviarAviso(aviso: NovoAviso): Promise<Aviso>;

  // Painel
  visaoGeral(mes: string): Promise<VisaoGeral>;
  lancamentos(filtro: FiltroLancamentos): Promise<Pagina<Lancamento>>;
  lancamento(id: Id): Promise<{ lancamento: Lancamento; historico: RegistroHistorico[] }>;
  salvarLancamento(id: Id | null, dados: DadosLancamento): Promise<Lancamento>;
  /** Contas em aberto, com as mensais do mês atual e do próximo já lançadas. */
  contasAPagar(): Promise<Lancamento[]>;
  marcarPaga(id: Id, dados: { data: DataISO; contaId?: Id | null }): Promise<void>;
  /** Volta para em aberto, se ainda não foi conferida com o extrato. */
  reabrirConta(id: Id): Promise<void>;
  /** "valor" é o total e "data" é o primeiro vencimento. */
  lancarParcelado(dados: DadosLancamento, parcelas: number): Promise<Lancamento[]>;
  contasFixas(): Promise<ContaFixa[]>;
  /** "data" é o primeiro vencimento; o dia dela vale para todos os meses. */
  criarContaFixa(dados: DadosLancamento): Promise<void>;
  reajustarContaFixa(id: Id, valor: Centavos, aPartir: DataISO): Promise<void>;
  encerrarContaFixa(id: Id, ultimoDia: DataISO): Promise<void>;
  estornar(id: Id, motivo: string): Promise<Lancamento>;
  conciliar(id: Id): Promise<void>;
  anexarComprovante(id: Id, arquivo: { nome: string; tipo: string; dados: Blob | ArrayBuffer | string }): Promise<void>;
  /** Link temporário para abrir a nota. Na demonstração não há arquivo de verdade: devolve null. */
  urlDoComprovante(caminho: string): Promise<string | null>;
  nomesDePessoas(ids: Id[]): Promise<Record<Id, string>>;

  resumoEventos(): Promise<ResumoEvento[]>;
  detalheEvento(id: Id): Promise<DetalheEvento>;
  salvarEvento(id: Id | null, dados: DadosEvento, situacao: SituacaoEvento): Promise<Evento>;
  inscricoes(eventoId: Id, busca?: string): Promise<Inscricao[]>;
  checkIn(eventoId: Id, codigo: string): Promise<ResultadoCheckIn>;
  desfazerCheckIn(inscricaoId: Id): Promise<void>;
  /** O Pix da inscrição apareceu no extrato: a equipe confirma e o ingresso passa a valer. */
  confirmarPagamentoInscricao(inscricaoId: Id): Promise<void>;
  /** Só na demonstração: faz de conta que o banco confirmou o Pix da inscrição. */
  simularInscricaoPaga?(inscricaoId: Id): Promise<void>;
  marcarAutorizacao(inscricaoId: Id, autorizacao: Autorizacao, autorizadoPor: string | null): Promise<void>;

  pessoas(filtro: FiltroPessoas): Promise<Pagina<LinhaPessoa>>;
  contagemPessoas(): Promise<ContagemPessoas>;
  salvarPessoa(id: Id | null, dados: DadosPessoa): Promise<Pessoa>;
  marcarContato(pessoaId: Id): Promise<void>;
  celulas(): Promise<Celula[]>;

  relatorioFinanceiro(de: string, ate: string): Promise<RelatorioFinanceiro>;
  /** Planilha CSV para o contador, com ; e vírgula decimal (abre direto no Excel em português). */
  planilhaContador(de: string, ate: string): Promise<string>;
}

export type { Finalidade };
