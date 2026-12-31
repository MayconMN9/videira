/**
 * Fonte de demonstração: tudo na memória, com as mesmas regras do banco.
 * Serve para testar o app e o painel no notebook antes de existir o servidor.
 * Código de acesso de qualquer celular de exemplo: 123456.
 */
import { agrupar, doMes, paraAprovar, pixParaConciliar, saldos, semNota, serieMensal, totais, usoDoOrcamento, vencimentos, efeito } from "./calculos";
import { AGORA_DEMO, HOJE_DEMO, PESSOAS_DE_EXEMPLO, TRECHOS_BIBLIA, criarExemplo, type Base, type EncontroBase } from "./exemplo";
import { contem, dataISO, diasEntre, idade, momento, normalizarTelefone, somarDias, somarMeses } from "./formato";
import { abrirReferencia, tituloDoCapitulo } from "./biblia";
import { contasParaLembrar, diaNoMes, dividirParcelas, emAberto, montarRecibo, prazoDaConta, temRecibo, valorNaData, vencimentoDe } from "./contas";
import { gerarTxid, pixCopiaECola } from "./pix";
import {
  cuidaDePessoas, editaEventos, fazCheckIn, lancaNaTesouraria, pedeDespesa, podeAprovar, podeEditarLancamento,
  podeEnviarAviso, podeEstornar, precisaDoPastor, veTesouraria, VERSAO_TERMO,
} from "./regras";
import type {
  Cadastro, Canal, ContagemPessoas, Contribuicao, DadosEvento, DadosLancamento, DadosPessoa, DespesaParaAprovar,
  DetalheEvento, FiltroLancamentos, FiltroPessoas, Ingresso, InicioMembro, LinhaPessoa, NovaContribuicao, NovoAviso,
  Pagina, PedidoDespesa, RelatorioFinanceiro, Repositorio, ResultadoCheckIn, ResultadoCodigo, ResumoEvento,
  ResumoTesouraria, VisaoGeral,
} from "./repositorio";
import type {
  DataISO,
  Aviso, CapituloBiblia, Celula, Consentimento, Encontro, Evento, Id, Inscricao, ItemAgenda, ItemChamada, Lancamento, Marcador,
  Pessoa, Preferencias, PublicoAviso, Sessao, SituacaoEvento, Versiculo,
} from "./tipos";

export class ErroDeRegra extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroDeRegra";
  }
}

export const CODIGO_DEMO = "123456";

export interface Armazenamento {
  carregar(): Promise<string | null>;
  salvar(conteudo: string): Promise<void>;
}

const PREFERENCIAS_PADRAO: Preferencias = { diretorio: true, aniversario: false, fotos: false, avisosWhatsapp: false, avisosPush: true };

/** Cópia simples: os dados da demonstração são só texto, número, verdadeiro/falso, listas e objetos. */
function copiar<T>(valor: T): T {
  return valor === undefined ? valor : (JSON.parse(JSON.stringify(valor)) as T);
}

/**
 * A demonstração guarda tudo em objetos na memória. Para quem usa (o app e o painel, com cache do React Query)
 * nunca segurar um objeto que muda por baixo, toda resposta assíncrona sai como cópia.
 */
export function criarRepositorioDemo(opcoes: { armazenamento?: Armazenamento; pessoaInicial?: Id | null } = {}): RepositorioDemo {
  const repo = new RepositorioDemo(opcoes);
  return new Proxy(repo, {
    get(alvo, nome, receptor) {
      const valor = Reflect.get(alvo, nome, receptor);
      if (typeof valor !== "function") return valor;
      return (...args: unknown[]) => {
        const r = (valor as (...a: unknown[]) => unknown).apply(alvo, args);
        return r instanceof Promise ? r.then(copiar) : r;
      };
    },
  });
}

export class RepositorioDemo implements Repositorio {
  readonly modo = "demo" as const;
  private base: Base = criarExemplo();
  private pessoaId: Id | null;
  private ouvintes = new Set<(s: Sessao | null) => void>();
  private pendente: { telefone: string; pessoaId: Id | null } | null = null;
  private tique = 0;
  private carregado: Promise<void>;
  private armazenamento?: Armazenamento;

  constructor(opcoes: { armazenamento?: Armazenamento; pessoaInicial?: Id | null } = {}) {
    this.pessoaId = opcoes.pessoaInicial ?? null;
    this.armazenamento = opcoes.armazenamento;
    this.carregado = this.restaurar();
  }

  private async restaurar() {
    if (!this.armazenamento) return;
    try {
      const salvo = await this.armazenamento.carregar();
      if (!salvo) return;
      const dados = JSON.parse(salvo) as { base: Base; pessoaId: Id | null; versao: number };
      if (dados.versao === 2) {
        this.base = dados.base;
        this.pessoaId = dados.pessoaId;
      }
    } catch {
      // Dados salvos estragados: começa do zero.
    }
  }

  private gravar() {
    if (!this.armazenamento) return;
    void this.armazenamento.salvar(JSON.stringify({ versao: 2, base: this.base, pessoaId: this.pessoaId }));
  }

  /** Volta tudo aos dados de exemplo. */
  async reiniciar() {
    this.base = criarExemplo();
    this.gravar();
    this.avisar();
  }

  agora() {
    return AGORA_DEMO;
  }

  /** Cada mudança ganha um horário um pouco depois do relógio parado, para manter a ordem. */
  private carimbo() {
    this.tique += 1;
    return new Date(new Date(AGORA_DEMO).getTime() + this.tique * 1000).toISOString();
  }

  private id(prefixo: string) {
    return `${prefixo}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  }

  private async pronto() {
    await this.carregado;
  }

  // ------------------------------------------------------------ sessão

  private eu(): Pessoa {
    const p = this.base.pessoas.find((x) => x.id === this.pessoaId);
    if (!p) throw new ErroDeRegra("Entre na sua conta para continuar.");
    return p;
  }

  private sessaoAtual(): Sessao | null {
    const p = this.base.pessoas.find((x) => x.id === this.pessoaId);
    return p ? { usuarioId: `u-${p.id}`, pessoa: p, igreja: this.base.igreja } : null;
  }

  private avisar() {
    const s = this.sessaoAtual();
    for (const o of this.ouvintes) o(copiar(s));
  }

  async sessao() {
    await this.pronto();
    return this.sessaoAtual();
  }

  aoMudarSessao(ouvir: (s: Sessao | null) => void) {
    this.ouvintes.add(ouvir);
    return () => {
      this.ouvintes.delete(ouvir);
    };
  }

  async enviarCodigo(telefone: string, _canal: Canal) {
    await this.pronto();
    const t = normalizarTelefone(telefone);
    if (!t) throw new ErroDeRegra("Confira o número: DDD e celular, como (62) 9 9999-7735.");
    const pessoa = this.base.pessoas.find((x) => x.telefone === t) ?? null;
    this.pendente = { telefone: t, pessoaId: pessoa?.id ?? null };
  }

  async confirmarCodigo(telefone: string, codigo: string): Promise<ResultadoCodigo> {
    await this.pronto();
    const t = normalizarTelefone(telefone);
    if (!this.pendente || this.pendente.telefone !== t) throw new ErroDeRegra("Peça um código novo.");
    if (codigo.replace(/\D/g, "") !== CODIGO_DEMO) throw new ErroDeRegra("Código errado. Na demonstração, o código é 123456.");
    const pessoa = this.base.pessoas.find((x) => x.id === this.pendente?.pessoaId);
    const aceitou = pessoa && this.base.consentimentos[pessoa.id]?.some((c) => c.finalidade === "conta" && c.aceito);
    if (pessoa && aceitou) {
      pessoa.temConta = true;
      this.pessoaId = pessoa.id;
      this.pendente = null;
      this.gravar();
      this.avisar();
      return { precisaConsentimento: false, nomeConhecido: pessoa.nome };
    }
    return { precisaConsentimento: true, nomeConhecido: pessoa?.nome ?? null };
  }

  async concluirCadastro({ nome, preferencias }: Cadastro) {
    await this.pronto();
    if (!this.pendente) throw new ErroDeRegra("Comece de novo pelo número do celular.");
    let pessoa = this.base.pessoas.find((x) => x.id === this.pendente?.pessoaId);
    if (!pessoa) {
      if (!nome.trim()) throw new ErroDeRegra("Diga o seu nome.");
      pessoa = {
        id: this.id("p"), igrejaId: this.base.igreja.id, nome: nome.trim(), telefone: this.pendente.telefone, email: null,
        nascimento: null, bairro: null, situacao: "frequentador", membroDesde: null, etapaTrilha: "Integração", familiaId: null,
        ultimaPresenca: null, papeis: [], celulaId: null, temConta: true, criadoEm: this.carimbo(), contatadoEm: null,
      };
      this.base.pessoas.push(pessoa);
    }
    pessoa.temConta = true;
    const em = this.carimbo();
    this.base.preferencias[pessoa.id] = preferencias;
    this.base.consentimentos[pessoa.id] = [
      ...(this.base.consentimentos[pessoa.id] ?? []),
      { finalidade: "conta", aceito: true, versaoTermo: VERSAO_TERMO, registradoEm: em },
      ...(Object.keys(preferencias) as (keyof Preferencias)[]).map((f) => ({ finalidade: f, aceito: preferencias[f], versaoTermo: VERSAO_TERMO, registradoEm: em })),
    ];
    this.pessoaId = pessoa.id;
    this.pendente = null;
    this.gravar();
    this.avisar();
  }

  pessoasDeExemplo() {
    return PESSOAS_DE_EXEMPLO;
  }

  async entrarComo(pessoaId: Id) {
    await this.pronto();
    if (!this.base.pessoas.some((x) => x.id === pessoaId)) throw new ErroDeRegra("Pessoa não encontrada.");
    this.pessoaId = pessoaId;
    this.gravar();
    this.avisar();
  }

  async sair() {
    this.pessoaId = null;
    this.gravar();
    this.avisar();
  }

  async igreja() {
    await this.pronto();
    return this.base.igreja;
  }

  // ------------------------------------------------------------ membro

  private avisosVisiveis(p: Pessoa): Aviso[] {
    return this.base.avisos
      .filter((a) => a.publico === "todos" || (a.publico === "celula" && a.celulaId === p.celulaId) || (a.publico === "grupo" && this.noGrupo(p, a.grupo)))
      .map(({ lidoPor, ...a }) => ({ ...a, lido: lidoPor.includes(p.id) }))
      .sort((a, b) => b.publicadoEm.localeCompare(a.publicadoEm));
  }

  private noGrupo(p: Pessoa, grupo: string | null) {
    if (!grupo) return false;
    const i = p.nascimento ? idade(p.nascimento, HOJE_DEMO) : null;
    if (grupo === "Jovens") return i !== null && i >= 15 && i <= 29;
    if (grupo === "Liderança") return p.papeis.length > 0;
    return this.base.celulas.find((c) => c.id === p.celulaId)?.publico === grupo;
  }

  private celula(c: Base["celulas"][number], p: Pessoa | null): Celula {
    const membros = this.base.pessoas.filter((x) => x.celulaId === c.id);
    const minha = p ? p.celulaId === c.id || c.lideresIds.includes(p.id) || cuidaDePessoas(p) : false;
    return {
      id: c.id, igrejaId: this.base.igreja.id, nome: c.nome, publico: c.publico, diaSemana: c.diaSemana, horario: c.horario,
      bairro: c.bairro, endereco: minha ? c.endereco : null, whatsappGrupo: minha ? c.whatsappGrupo : null,
      lideres: c.lideresIds.map((id) => ({ id, nome: this.nome(id) })), totalMembros: membros.length,
    };
  }

  private encontro(e: EncontroBase, p: Pessoa | null): Encontro {
    return {
      id: e.id, celulaId: e.celulaId, data: e.data, inicio: momento(e.data, e.horario), local: e.local,
      estudoTitulo: e.estudoTitulo, estudoResumo: e.estudoResumo, confirmados: e.confirmadosIds.length,
      euConfirmei: p ? e.confirmadosIds.includes(p.id) : false, chamadaFeita: e.presentesIds !== null,
    };
  }

  private proximoEncontro(celulaId: Id, p: Pessoa | null): Encontro | null {
    const e = this.base.encontros
      .filter((x) => x.celulaId === celulaId && x.data >= HOJE_DEMO && x.presentesIds === null && momento(x.data, x.horario) >= AGORA_DEMO)
      .sort((a, b) => a.data.localeCompare(b.data))[0];
    return e ? this.encontro(e, p) : null;
  }

  private nome(id: Id | null) {
    return this.base.pessoas.find((x) => x.id === id)?.nome ?? "—";
  }

  async inicio(): Promise<InicioMembro> {
    await this.pronto();
    const p = this.eu();
    const avisos = this.avisosVisiveis(p);
    const naoLidos = avisos.filter((a) => !a.lido);
    const destaque = naoLidos.find((a) => a.tipo !== "informativo") ?? naoLidos[0] ?? null;
    const cultos = (await this.agenda(HOJE_DEMO, somarDias(HOJE_DEMO, 14))).filter((x) => x.tipo === "culto" && (x.fim ?? x.inicio) > AGORA_DEMO);
    return {
      avisoDestaque: destaque,
      avisosNaoLidos: naoLidos.length,
      proximoCulto: cultos[0] ?? null,
      versiculo: await this.versiculoDoDia(),
      minhaCelula: await this.minhaCelula(),
      ingressosAtivos: (await this.meusIngressos()).filter((i) => i.inscricao.situacao === "confirmada" && i.evento.fim > AGORA_DEMO).length,
    };
  }

  async agenda(de: string, ate: string): Promise<ItemAgenda[]> {
    await this.pronto();
    const dentro = (inicio: string) => {
      const d = dataISO(inicio);
      return d >= de && d <= ate;
    };
    const eventos: ItemAgenda[] = this.base.eventos
      .filter((e) => e.situacao === "publicado" && e.mostrarNaAgenda && dentro(e.inicio))
      .map((e) => ({ id: `ag-${e.id}`, tipo: "evento", titulo: e.titulo, inicio: e.inicio, fim: e.fim, local: e.local, observacao: e.publico, eventoId: e.id }));
    return [...this.base.agenda.filter((x) => dentro(x.inicio)), ...eventos].sort((a, b) => a.inicio.localeCompare(b.inicio));
  }

  async avisos() {
    await this.pronto();
    return this.avisosVisiveis(this.eu());
  }

  async marcarAvisosLidos(ids: Id[]) {
    await this.pronto();
    const p = this.eu();
    for (const a of this.base.avisos) if (ids.includes(a.id) && !a.lidoPor.includes(p.id)) a.lidoPor.push(p.id);
    this.gravar();
  }

  async versiculoDoDia(): Promise<Versiculo> {
    return { referencia: "Salmos 23.1", texto: "O Senhor é o meu pastor; nada me faltará.", versao: "ARA", capitulo: "PSA.23" };
  }

  async capitulo(referencia: string): Promise<CapituloBiblia> {
    if (!abrirReferencia(referencia)) throw new ErroDeRegra("Capítulo não encontrado.");
    const t = TRECHOS_BIBLIA[referencia];
    return {
      referencia, titulo: t?.titulo ?? tituloDoCapitulo(referencia), subtitulo: t?.subtitulo ?? null, versao: "ARA", versiculos: t?.versiculos ?? [],
      aviso: t
        ? "Na demonstração aparecem só alguns versículos. O texto completo chega pela versão licenciada (YouVersion), pelo servidor."
        : "Na demonstração só Salmo 23, João 15 e Filipenses 4 têm texto. A Bíblia completa chega pela versão licenciada (YouVersion), pelo servidor.",
    };
  }

  async marcadores() {
    await this.pronto();
    return this.base.marcadores[this.eu().id] ?? [];
  }

  async salvarMarcador(m: Omit<Marcador, "id" | "criadoEm">) {
    await this.pronto();
    const p = this.eu();
    const novo: Marcador = { ...m, id: this.id("m"), criadoEm: this.carimbo() };
    this.base.marcadores[p.id] = [novo, ...(this.base.marcadores[p.id] ?? []).filter((x) => x.referencia !== m.referencia)];
    this.gravar();
    return novo;
  }

  private comoContribuicao(l: Lancamento): Contribuicao {
    const ig = this.base.igreja;
    return {
      lancamento: l,
      pixCopiaECola: pixCopiaECola({ chave: ig.chavePix, nomeRecebedor: ig.nomeRecebedorPix, cidade: ig.cidadePix, valor: l.valor, txid: l.txid ?? undefined }),
      recebedor: { nome: ig.nome, cnpj: ig.cnpj, cidade: `${ig.cidade}, ${ig.uf}` },
    };
  }

  async contribuir({ categoria, valor, campanha, emFamilia }: NovaContribuicao): Promise<Contribuicao> {
    await this.pronto();
    const p = this.eu();
    if (!Number.isInteger(valor) || valor < 100) throw new ErroDeRegra("O valor mínimo é R$ 1,00.");
    const categoriaId = { dizimo: "cat-dizimos", oferta: "cat-ofertas", campanha: "cat-campanhas" }[categoria];
    const agora = this.carimbo();
    const l: Lancamento = {
      id: this.id("l"), igrejaId: this.base.igreja.id, tipo: "entrada", valor, data: HOJE_DEMO,
      descricao: { dizimo: "Dízimo", oferta: "Oferta", campanha: campanha ?? "Campanha" }[categoria], detalhe: "Pelo app",
      categoriaId, centroId: categoria === "campanha" ? "cc-missoes" : "cc-igreja", contaId: "conta-pix", contaDestinoId: null,
      situacao: "aguardando_pagamento", forma: "pix", comprovante: null, contribuinteId: p.id, eventoId: null, reembolsarParaId: null,
      estornoDeId: null, estornadoEm: null, criadoPorId: p.id, criadoEm: agora, aprovadoPorId: null, aprovadoEm: null,
      recusaMotivo: null, txid: gerarTxid(), rubrica: null,
      ...this.dadosDaFamilia(p, categoria === "dizimo" && emFamilia),
    };
    this.base.lancamentos.push(l);
    this.base.historico[l.id] = [{ em: agora, autor: p.nome, acao: "gerou o Pix pelo app" }];
    this.gravar();
    return this.comoContribuicao(l);
  }

  async contribuicao(id: Id) {
    await this.pronto();
    const p = this.eu();
    const l = this.base.lancamentos.find((x) => x.id === id && (x.contribuinteId === p.id || x.familiaIds?.includes(p.id) || veTesouraria(p)));
    if (!l) throw new ErroDeRegra("Contribuição não encontrada.");
    return this.comoContribuicao(l);
  }

  async simularPixPago(lancamentoId: Id) {
    await this.pronto();
    const l = this.base.lancamentos.find((x) => x.id === lancamentoId);
    if (l && l.situacao === "aguardando_pagamento") {
      l.situacao = "conciliado";
      this.base.historico[l.id]?.push({ em: this.carimbo(), autor: "Provedor do Pix", acao: "confirmou o pagamento" });
      this.gravar();
    }
  }

  async minhasContribuicoes(ano: number) {
    await this.pronto();
    const p = this.eu();
    return this.base.lancamentos
      .filter((l) => (l.contribuinteId === p.id || (l.familiaIds?.includes(p.id) && l.situacao !== "aguardando_pagamento")) && !l.estornoDeId && l.data.startsWith(String(ano)) && l.situacao !== "cancelado")
      .sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm));
  }

  // ------------------------------------------------------------ família e recibo

  /** Quem está na família na hora da contribuição fica gravado: mudar a família depois não mexe no passado. */
  private dadosDaFamilia(p: Pessoa, emFamilia: boolean | undefined): Pick<Lancamento, "emFamilia" | "familiaIds" | "familiares"> {
    if (!emFamilia) return { emFamilia: false, familiaIds: null, familiares: null };
    const outros = p.familiaId ? this.base.pessoas.filter((x) => x.familiaId === p.familiaId && x.id !== p.id) : [];
    if (!outros.length) throw new ErroDeRegra("A família ainda não está cadastrada. A secretaria faz isso na ficha da pessoa.");
    return { emFamilia: true, familiaIds: outros.map((x) => x.id), familiares: outros.map((x) => x.nome) };
  }

  async recibo(lancamentoId: Id) {
    const { lancamento: l } = await this.contribuicao(lancamentoId);
    if (!temRecibo(l)) throw new ErroDeRegra("O recibo sai quando o pagamento é confirmado.");
    return montarRecibo(l, this.nome(l.contribuinteId), this.base.igreja);
  }

  async familia(pessoaId?: Id) {
    await this.pronto();
    const eu = this.eu();
    if (pessoaId && pessoaId !== eu.id) this.exigir(cuidaDePessoas(eu) || veTesouraria(eu), "Só a liderança vê a família de outra pessoa.");
    const p = this.base.pessoas.find((x) => x.id === (pessoaId ?? eu.id));
    const f = p?.familiaId ? this.base.familias.find((x) => x.id === p.familiaId) : undefined;
    if (!f) return null;
    return { ...f, pessoas: this.base.pessoas.filter((x) => x.familiaId === f.id).map((x) => ({ id: x.id, nome: x.nome })) };
  }

  async salvarFamilia(responsavelId: Id, pessoas: Id[]) {
    await this.pronto();
    this.exigir(cuidaDePessoas(this.eu()), "Só a secretaria e os pastores mudam a família.");
    const responsavel = this.base.pessoas.find((x) => x.id === responsavelId);
    if (!responsavel) throw new ErroDeRegra("Pessoa não encontrada.");
    const id = responsavel.familiaId ?? this.id("fam");
    const outros = [...new Set(pessoas)].filter((x) => x !== responsavelId);
    const ocupado = this.base.pessoas.find((x) => outros.includes(x.id) && x.familiaId && x.familiaId !== id);
    if (ocupado) throw new ErroDeRegra(`${ocupado.nome} já está em outra família.`);
    for (const x of this.base.pessoas) if (x.familiaId === id) x.familiaId = null;
    this.base.familias = this.base.familias.filter((f) => f.id !== id);
    if (outros.length) {
      this.base.familias.push({ id, responsavelId });
      for (const x of this.base.pessoas) if (x.id === responsavelId || outros.includes(x.id)) x.familiaId = id;
    }
    this.gravar();
  }

  // ------------------------------------------------------------ eventos (membro)

  private ocupadas(eventoId: Id) {
    return this.base.inscricoes.filter((i) => i.eventoId === eventoId && (i.situacao === "confirmada" || i.situacao === "aguardando_pagamento")).length;
  }

  private loteAtual(e: Evento) {
    return e.lotes.find((l) => !l.valeAte || l.valeAte >= HOJE_DEMO) ?? null;
  }

  async eventos() {
    await this.pronto();
    return this.base.eventos.filter((e) => e.situacao === "publicado" && e.mostrarNaAgenda).sort((a, b) => a.inicio.localeCompare(b.inicio));
  }

  async evento(id: Id) {
    await this.pronto();
    const e = this.base.eventos.find((x) => x.id === id);
    if (!e) throw new ErroDeRegra("Evento não encontrado.");
    const p = this.base.pessoas.find((x) => x.id === this.pessoaId);
    const minha = p ? (this.base.inscricoes.find((i) => i.eventoId === id && i.pessoaId === p.id && i.situacao !== "cancelada") ?? null) : null;
    return { evento: e, vagasRestantes: e.vagas === null ? null : Math.max(0, e.vagas - this.ocupadas(id)), minhaInscricao: minha };
  }

  private ingresso(i: Inscricao): Ingresso {
    const e = this.base.eventos.find((x) => x.id === i.eventoId) as Evento;
    const ig = this.base.igreja;
    return {
      inscricao: i, evento: e,
      pixCopiaECola: i.situacao === "aguardando_pagamento"
        ? pixCopiaECola({ chave: ig.chavePix, nomeRecebedor: ig.nomeRecebedorPix, cidade: ig.cidadePix, valor: i.valor, txid: i.codigo.replace(/-/g, "") })
        : null,
    };
  }

  async inscrever(eventoId: Id, respostas: Record<string, string>) {
    await this.pronto();
    const p = this.eu();
    const e = this.base.eventos.find((x) => x.id === eventoId);
    if (!e || e.situacao !== "publicado") throw new ErroDeRegra("As inscrições deste evento não estão abertas.");
    if (e.inscricoesAte && HOJE_DEMO > e.inscricoesAte) throw new ErroDeRegra("As inscrições já encerraram.");
    if (this.base.inscricoes.some((i) => i.eventoId === eventoId && i.pessoaId === p.id && i.situacao !== "cancelada")) {
      throw new ErroDeRegra("Você já está inscrito.");
    }
    const anos = p.nascimento ? idade(p.nascimento, HOJE_DEMO) : null;
    if (anos !== null && ((e.idadeMin !== null && anos < e.idadeMin) || (e.idadeMax !== null && anos > e.idadeMax))) {
      throw new ErroDeRegra(`Este evento é para quem tem de ${e.idadeMin} a ${e.idadeMax} anos.`);
    }
    const lotado = e.vagas !== null && this.ocupadas(eventoId) >= e.vagas;
    if (lotado && !e.listaEspera) throw new ErroDeRegra("As vagas acabaram.");
    const lote = this.loteAtual(e);
    const valor = lote?.preco ?? 0;
    const n = this.base.inscricoes.length + 1;
    const i: Inscricao = {
      id: this.id("ins"), eventoId, pessoaId: p.id, nome: p.nome, idade: anos, valor,
      situacao: lotado ? "lista_espera" : valor > 0 ? "aguardando_pagamento" : "confirmada",
      autorizacao: anos !== null && anos < 18 ? "pendente" : "nao_precisa", autorizadoPor: null, respostas,
      codigo: `VG-${gerarTxid("").slice(0, 4)}-${String(n % 97).padStart(2, "0")}`.toUpperCase(),
      checkInEm: null, criadoEm: this.carimbo(), pagoEm: null,
    };
    this.base.inscricoes.push(i);
    this.gravar();
    return this.ingresso(i);
  }

  async meusIngressos() {
    await this.pronto();
    const p = this.eu();
    return this.base.inscricoes
      .filter((i) => i.pessoaId === p.id && i.situacao !== "cancelada")
      .map((i) => this.ingresso(i))
      .sort((a, b) => a.evento.inicio.localeCompare(b.evento.inicio));
  }

  /** Na demonstração, pagar a inscrição confirma na hora. */
  async simularInscricaoPaga(inscricaoId: Id) {
    const i = this.base.inscricoes.find((x) => x.id === inscricaoId);
    if (i && i.situacao === "aguardando_pagamento") {
      i.situacao = "confirmada";
      i.pagoEm = this.carimbo();
      this.gravar();
    }
  }

  // ------------------------------------------------------------ células (membro)

  async minhaCelula() {
    await this.pronto();
    const p = this.eu();
    const c = this.base.celulas.find((x) => x.id === p.celulaId);
    return c ? { celula: this.celula(c, p), proximo: this.proximoEncontro(c.id, p) } : null;
  }

  async confirmarPresenca(encontroId: Id, vou: boolean) {
    await this.pronto();
    const p = this.eu();
    const e = this.base.encontros.find((x) => x.id === encontroId);
    if (!e) throw new ErroDeRegra("Encontro não encontrado.");
    e.confirmadosIds = e.confirmadosIds.filter((id) => id !== p.id);
    if (vou) e.confirmadosIds.push(p.id);
    this.gravar();
  }

  async buscarCelulas({ bairro, publico }: { bairro?: string; publico?: string }) {
    await this.pronto();
    const p = this.base.pessoas.find((x) => x.id === this.pessoaId) ?? null;
    return this.base.celulas
      .filter((c) => (!bairro || contem(c.bairro, bairro)) && (!publico || publico === "Todas" || c.publico === publico))
      .map((c) => this.celula(c, p));
  }

  async quereConhecerCelula(celulaId: Id, contato?: { nome: string; telefone: string }) {
    await this.pronto();
    const p = this.base.pessoas.find((x) => x.id === this.pessoaId) ?? null;
    const nome = p?.nome ?? contato?.nome;
    const telefone = p?.telefone ?? (contato ? normalizarTelefone(contato.telefone) : null);
    if (!nome || !telefone) throw new ErroDeRegra("Deixe o seu nome e WhatsApp para o líder falar com você.");
    this.base.pedidosCelula.push({ id: this.id("ped"), celulaId, pessoaId: p?.id ?? null, nome, telefone, criadoEm: this.carimbo() });
    this.gravar();
  }

  async registrarVisitante({ nome, telefone, aceitaContato }: { nome: string; telefone: string; aceitaContato: boolean }) {
    await this.pronto();
    const t = normalizarTelefone(telefone);
    if (!nome.trim()) throw new ErroDeRegra("Diga o seu nome.");
    if (!t) throw new ErroDeRegra("Confira o número do WhatsApp, com DDD.");
    if (!aceitaContato) throw new ErroDeRegra("Para receber as boas-vindas, marque que aceita o contato pelo WhatsApp.");
    const existe = this.base.pessoas.find((x) => x.telefone === t);
    if (!existe) {
      this.base.pessoas.push({
        id: this.id("p"), igrejaId: this.base.igreja.id, nome: nome.trim(), telefone: t, email: null, nascimento: null, bairro: null,
        situacao: "visitante", membroDesde: null, etapaTrilha: "Primeira visita", familiaId: null, ultimaPresenca: this.carimbo(),
        papeis: [], celulaId: null, temConta: false, criadoEm: this.carimbo(), contatadoEm: null,
      });
    }
    this.gravar();
  }

  // ------------------------------------------------------------ privacidade

  async preferencias() {
    await this.pronto();
    return this.base.preferencias[this.eu().id] ?? PREFERENCIAS_PADRAO;
  }

  async salvarPreferencias(novas: Preferencias) {
    await this.pronto();
    const p = this.eu();
    const antigas = this.base.preferencias[p.id] ?? PREFERENCIAS_PADRAO;
    const em = this.carimbo();
    const mudancas: Consentimento[] = (Object.keys(novas) as (keyof Preferencias)[])
      .filter((k) => novas[k] !== antigas[k])
      .map((k) => ({ finalidade: k, aceito: novas[k], versaoTermo: VERSAO_TERMO, registradoEm: em }));
    this.base.preferencias[p.id] = novas;
    this.base.consentimentos[p.id] = [...(this.base.consentimentos[p.id] ?? []), ...mudancas];
    this.gravar();
  }

  async consentimentos() {
    await this.pronto();
    return [...(this.base.consentimentos[this.eu().id] ?? [])].sort((a, b) => b.registradoEm.localeCompare(a.registradoEm));
  }

  async exportarMeusDados() {
    await this.pronto();
    const p = this.eu();
    return JSON.stringify(
      {
        geradoEm: this.agora(),
        igreja: this.base.igreja.nome,
        pessoa: p,
        preferencias: this.base.preferencias[p.id] ?? null,
        consentimentos: this.base.consentimentos[p.id] ?? [],
        contribuicoes: this.base.lancamentos.filter((l) => l.contribuinteId === p.id),
        inscricoes: this.base.inscricoes.filter((i) => i.pessoaId === p.id),
        marcadores: this.base.marcadores[p.id] ?? [],
      },
      null,
      2,
    );
  }

  async excluirConta() {
    await this.pronto();
    const p = this.eu();
    // Registros que a lei manda guardar (contribuições) ficam com a tesouraria; o resto some.
    p.temConta = false;
    p.telefone = null;
    p.email = null;
    p.nascimento = null;
    p.bairro = null;
    delete this.base.preferencias[p.id];
    delete this.base.marcadores[p.id];
    this.base.consentimentos[p.id] = [{ finalidade: "conta", aceito: false, versaoTermo: VERSAO_TERMO, registradoEm: this.carimbo() }];
    this.pessoaId = null;
    this.gravar();
    this.avisar();
  }

  // ------------------------------------------------------------ tesouraria

  private exigir(condicao: boolean, mensagem: string) {
    if (!condicao) throw new ErroDeRegra(mensagem);
  }

  async resumoTesouraria(mes: string): Promise<ResumoTesouraria> {
    await this.pronto();
    const p = this.eu();
    this.exigir(veTesouraria(p), "A tesouraria é só para a tesouraria e os pastores.");
    const doMesAtual = doMes(this.base.lancamentos, mes);
    const t = totais(doMesAtual);
    const pendentes = paraAprovar(this.base.lancamentos);
    return {
      mes, ...t,
      paraAprovar: {
        quantidade: pendentes.length,
        total: pendentes.reduce((s, l) => s + l.valor, 0),
        queEuPossoAprovar: pendentes.filter((l) => podeAprovar(p, l).pode).length,
      },
      saldos: saldos(this.base.contas, this.base.lancamentos, HOJE_DEMO),
      vencimentos: vencimentos(this.base.lancamentos, HOJE_DEMO),
    };
  }

  async despesasParaAprovar(): Promise<DespesaParaAprovar[]> {
    await this.pronto();
    const p = this.eu();
    this.exigir(veTesouraria(p), "Só a tesouraria e os pastores veem as aprovações.");
    return paraAprovar(this.base.lancamentos).map((l) => {
      const uso = l.categoriaId ? usoDoOrcamento(this.base.lancamentos, this.base.orcamentos, l.categoriaId, l.data.slice(0, 7)) : null;
      return {
        lancamento: l,
        categoria: this.base.categorias.find((c) => c.id === l.categoriaId)?.nome ?? null,
        centro: this.base.centros.find((c) => c.id === l.centroId)?.nome ?? null,
        pedidoPor: this.nome(l.criadoPorId),
        orcamento: uso && l.categoriaId ? { categoria: this.base.categorias.find((c) => c.id === l.categoriaId)?.nome ?? "", ...uso } : null,
      };
    });
  }

  private registrar(id: Id, acao: string, autor?: string) {
    (this.base.historico[id] ??= []).push({ em: this.carimbo(), autor: autor ?? this.eu().nome, acao });
  }

  async aprovar(lancamentoId: Id) {
    await this.pronto();
    const p = this.eu();
    const l = this.base.lancamentos.find((x) => x.id === lancamentoId);
    if (!l) throw new ErroDeRegra("Lançamento não encontrado.");
    const d = podeAprovar(p, l);
    if (!d.pode) throw new ErroDeRegra(d.motivo ?? "Não é possível aprovar.");
    // As parcelas valem juntas: dividir a compra não escapa do limite do pastor.
    const total = l.serieId ? this.base.lancamentos.filter((x) => x.serieId === l.serieId).reduce((s, x) => s + x.valor, 0) : l.valor;
    const junto = podeAprovar(p, { ...l, valor: total });
    if (!junto.pode) throw new ErroDeRegra(junto.motivo ?? "Não é possível aprovar.");
    for (const x of this.base.lancamentos) {
      const mesmaSerie = Boolean(l.serieId) && x.serieId === l.serieId;
      const mesmaConta = Boolean(l.contaFixaId) && x.contaFixaId === l.contaFixaId && x.valor <= l.valor;
      if (x.situacao !== "para_aprovar" || !(x.id === l.id || mesmaSerie || mesmaConta)) continue;
      x.situacao = x.pagoEm ? "pago" : "aprovado";
      if (x.pagoEm) x.data = x.pagoEm;
      x.aprovadoPorId = p.id;
      x.aprovadoEm = this.carimbo();
      this.registrar(x.id, precisaDoPastor(total) ? "aprovou (acima de R$ 1.000,00)" : "aprovou");
    }
    const fixa = this.base.contasFixas.find((c) => c.id === l.contaFixaId);
    if (fixa) Object.assign(fixa, { valorAprovado: l.valor, aprovadoPorId: p.id });
    this.gravar();
  }

  async recusar(lancamentoId: Id, motivo: string) {
    await this.pronto();
    const p = this.eu();
    const l = this.base.lancamentos.find((x) => x.id === lancamentoId);
    if (!l) throw new ErroDeRegra("Lançamento não encontrado.");
    const d = podeAprovar(p, l);
    if (!d.pode) throw new ErroDeRegra(d.motivo ?? "Não é possível recusar.");
    if (!motivo.trim()) throw new ErroDeRegra("Diga o motivo, para quem pediu entender.");
    const fixa = this.base.contasFixas.find((c) => c.id === l.contaFixaId);
    const juntos = this.base.lancamentos.filter((x) => x.situacao === "para_aprovar" && (x.id === l.id || (l.serieId && x.serieId === l.serieId) || (fixa && x.contaFixaId === fixa.id)));
    if (fixa && fixa.valorAprovado !== null) {
      // Recusou só o reajuste: a conta continua, com o valor que já estava aprovado.
      const teto = fixa.valorAprovado;
      fixa.valores = fixa.valores.filter((v) => v.valor <= teto);
      for (const x of juntos) {
        Object.assign(x, { valor: valorNaData(fixa, vencimentoDe(x)), situacao: "aprovado", aprovadoPorId: fixa.aprovadoPorId });
        this.registrar(x.id, `recusou o reajuste: ${motivo.trim()}`);
      }
    } else {
      if (fixa) fixa.fim = HOJE_DEMO < fixa.inicio ? fixa.inicio : HOJE_DEMO;
      for (const x of juntos) {
        Object.assign(x, { situacao: "recusado", recusaMotivo: motivo.trim() });
        this.registrar(x.id, `recusou: ${motivo.trim()}`);
      }
    }
    this.gravar();
  }

  async pedirDespesa(d: PedidoDespesa) {
    await this.pronto();
    const p = this.eu();
    this.exigir(pedeDespesa(p), "Pedidos de despesa são para quem tem um papel na liderança.");
    if (!Number.isInteger(d.valor) || d.valor <= 0) throw new ErroDeRegra("Informe o valor.");
    if (!d.descricao.trim()) throw new ErroDeRegra("Diga o que foi comprado.");
    const agora = this.carimbo();
    const l: Lancamento = {
      id: this.id("l"), igrejaId: this.base.igreja.id, tipo: "saida", valor: d.valor, data: d.data, descricao: d.descricao.trim(),
      detalhe: d.detalhe ?? null, categoriaId: d.categoriaId, centroId: d.centroId, contaId: d.quemPagou === "igreja" ? "conta-banco" : null,
      contaDestinoId: null, situacao: "para_aprovar", forma: d.quemPagou === "igreja" ? "transferencia" : "pix",
      comprovante: d.comprovante ? { nome: d.comprovante.nome, caminho: `${this.base.igreja.id}/${d.comprovante.nome}`, tamanho: null } : null,
      contribuinteId: null, eventoId: null, reembolsarParaId: d.quemPagou === "eu" ? p.id : null, estornoDeId: null, estornadoEm: null,
      criadoPorId: p.id, criadoEm: agora, aprovadoPorId: null, aprovadoEm: null, recusaMotivo: null, txid: null, rubrica: null,
    };
    this.base.lancamentos.push(l);
    this.base.historico[l.id] = [{ em: agora, autor: p.nome, acao: d.quemPagou === "eu" ? "pediu reembolso" : "lançou a despesa" }];
    if (l.comprovante) this.base.historico[l.id]?.push({ em: agora, autor: p.nome, acao: "anexou a nota" });
    this.gravar();
    return l;
  }

  async categorias() {
    await this.pronto();
    return this.base.categorias;
  }

  async centros() {
    await this.pronto();
    return this.base.centros;
  }

  async contas() {
    await this.pronto();
    return this.base.contas;
  }

  async orcamentos(mes: string) {
    await this.pronto();
    return this.base.orcamentos.filter((o) => o.mes === mes);
  }

  // ------------------------------------------------------------ células (líder)

  async celulasQueLidero() {
    await this.pronto();
    const p = this.eu();
    return this.base.celulas.filter((c) => c.lideresIds.includes(p.id)).map((c) => this.celula(c, p));
  }

  private faltasSeguidas(celulaId: Id, pessoaId: Id, antesDe: string) {
    const anteriores = this.base.encontros
      .filter((e) => e.celulaId === celulaId && e.data < antesDe && e.presentesIds !== null)
      .sort((a, b) => b.data.localeCompare(a.data));
    let n = 0;
    for (const e of anteriores) {
      if (e.presentesIds?.includes(pessoaId)) break;
      n += 1;
    }
    return n;
  }

  async chamada(celulaId: Id) {
    await this.pronto();
    const p = this.eu();
    const c = this.base.celulas.find((x) => x.id === celulaId);
    if (!c) throw new ErroDeRegra("Célula não encontrada.");
    this.exigir(c.lideresIds.includes(p.id) || cuidaDePessoas(p), "Só os líderes da célula fazem a chamada.");
    const daCelula = this.base.encontros.filter((e) => e.celulaId === celulaId);
    let e = daCelula.find((x) => x.data === HOJE_DEMO)
      ?? daCelula.filter((x) => x.data <= HOJE_DEMO && x.presentesIds === null).sort((a, b) => b.data.localeCompare(a.data))[0]
      ?? daCelula.filter((x) => x.data > HOJE_DEMO).sort((a, b) => a.data.localeCompare(b.data))[0];
    if (!e) {
      e = { id: this.id("enc"), celulaId, data: HOJE_DEMO, horario: c.horario, local: c.endereco, estudoTitulo: null, estudoResumo: null, confirmadosIds: [], presentesIds: null, visitantesIds: [] };
      this.base.encontros.push(e);
    }
    const encontro = e;
    const membros = this.base.pessoas.filter((x) => x.celulaId === celulaId && !c.lideresIds.includes(x.id)).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    const marcado = (id: Id) => (encontro.presentesIds ? encontro.presentesIds.includes(id) : encontro.confirmadosIds.includes(id));
    const itens: ItemChamada[] = [
      ...encontro.visitantesIds.map((id) => {
        const v = this.base.pessoas.find((x) => x.id === id);
        return { pessoaId: id, nome: v?.nome ?? "Visitante", visitante: true, presente: true, faltasSeguidas: 0, observacao: "Primeira visita · achou a célula pelo app" };
      }),
      ...membros.map((m) => ({ pessoaId: m.id, nome: m.nome, visitante: false, presente: marcado(m.id), faltasSeguidas: this.faltasSeguidas(celulaId, m.id, encontro.data), observacao: null })),
    ];
    return { encontro: this.encontro(encontro, p), itens };
  }

  async salvarChamada(encontroId: Id, presentes: Id[], visitantes: { nome: string; telefone?: string }[]) {
    await this.pronto();
    const p = this.eu();
    const e = this.base.encontros.find((x) => x.id === encontroId);
    if (!e) throw new ErroDeRegra("Encontro não encontrado.");
    const c = this.base.celulas.find((x) => x.id === e.celulaId);
    this.exigir(Boolean(c && (c.lideresIds.includes(p.id) || cuidaDePessoas(p))), "Só os líderes da célula fazem a chamada.");
    const novos: Id[] = [];
    for (const v of visitantes) {
      if (!v.nome.trim()) continue;
      const novo: Pessoa = {
        id: this.id("p"), igrejaId: this.base.igreja.id, nome: v.nome.trim(), telefone: v.telefone ? normalizarTelefone(v.telefone) : null,
        email: null, nascimento: null, bairro: c?.bairro ?? null, situacao: "visitante", membroDesde: null, etapaTrilha: "Primeira visita",
        familiaId: null, ultimaPresenca: momento(e.data, e.horario), papeis: [], celulaId: null, temConta: false, criadoEm: this.carimbo(), contatadoEm: null,
      };
      this.base.pessoas.push(novo);
      novos.push(novo.id);
    }
    const visitantesAntes = e.visitantesIds;
    e.presentesIds = [...new Set(presentes.filter((id) => !visitantesAntes.includes(id)))];
    e.visitantesIds = [...new Set([...visitantesAntes.filter((id) => presentes.includes(id)), ...novos])];
    for (const id of [...e.presentesIds, ...e.visitantesIds]) {
      const x = this.base.pessoas.find((y) => y.id === id);
      if (x) x.ultimaPresenca = momento(e.data, e.horario);
    }
    this.gravar();
  }

  // ------------------------------------------------------------ avisos (liderança)

  private alcance(publico: PublicoAviso, celulaId?: Id | null, grupo?: string | null) {
    return this.base.pessoas.filter((x) => {
      if (!x.temConta) return false;
      if (publico === "todos") return true;
      if (publico === "celula") return x.celulaId === celulaId;
      return this.noGrupo(x, grupo ?? null);
    }).length;
  }

  async alcanceDoAviso(publico: PublicoAviso, celulaId?: Id | null, grupo?: string | null) {
    await this.pronto();
    return this.alcance(publico, celulaId, grupo);
  }

  async enviarImagem({ dados }: { nome: string; tipo: string; dados: Blob | string }) {
    if (typeof dados === "string") return dados;
    const bytes = new Uint8Array(await dados.arrayBuffer());
    let texto = "";
    for (const b of bytes) texto += String.fromCharCode(b);
    return `data:${dados.type};base64,${btoa(texto)}`;
  }

  async enviarAviso(a: NovoAviso) {
    await this.pronto();
    const p = this.eu();
    const lider = Boolean(a.celulaId && this.base.celulas.find((c) => c.id === a.celulaId)?.lideresIds.includes(p.id));
    const d = podeEnviarAviso(p, a.tipo, a.publico, lider);
    if (!d.pode) throw new ErroDeRegra(d.motivo ?? "Não é possível enviar este aviso.");
    if (!a.titulo.trim() || !a.texto.trim()) throw new ErroDeRegra("Escreva o título e o texto do aviso.");
    const novo = {
      id: this.id("av"), igrejaId: this.base.igreja.id, tipo: a.tipo, titulo: a.titulo.trim(), texto: a.texto.trim(), imagem: a.imagem ?? null, publico: a.publico,
      celulaId: a.celulaId ?? null, grupo: a.grupo ?? null, eventoId: a.eventoId ?? null, autorId: p.id, autorNome: p.nome, origem: null,
      publicadoEm: a.agendadoPara ?? this.carimbo(), lidoPor: [p.id],
    };
    this.base.avisos.push(novo);
    this.gravar();
    const { lidoPor: _l, ...resto } = novo;
    return { ...resto, lido: true };
  }

  // ------------------------------------------------------------ painel

  async visaoGeral(mes: string): Promise<VisaoGeral> {
    await this.pronto();
    const p = this.eu();
    this.exigir(p.papeis.length > 0, "O painel é para a liderança.");
    const ls = this.base.lancamentos;
    const t = totais(doMes(ls, mes));
    const pendentes = paraAprovar(ls);
    const semanaAtras = somarDias(HOJE_DEMO, -7);
    const comChamada = new Set(this.base.encontros.filter((e) => e.presentesIds !== null && e.data > semanaAtras && e.data <= HOJE_DEMO).map((e) => e.celulaId));
    const visitantes = this.base.pessoas.filter((x) => x.situacao === "visitante" && diasEntre(dataISO(x.criadoEm), HOJE_DEMO) <= 30);
    const membros = this.base.pessoas.filter((x) => x.situacao === "membro");
    return {
      mes,
      membrosAtivos: membros.filter((x) => x.ultimaPresenca && diasEntre(dataISO(x.ultimaPresenca), HOJE_DEMO) <= 30).length,
      membrosNovosNoMes: membros.filter((x) => x.membroDesde?.startsWith(mes)).length,
      celulas: { total: this.base.celulas.length, comChamadaNaSemana: comChamada.size },
      financeiro: t,
      visitantes: { novos: visitantes.length, semContato: visitantes.filter((x) => !x.contatadoEm).length },
      serie: serieMensal(ls, mes, 6).map(({ mes: m, entradas, saidas }) => ({ mes: m, entradas, saidas })),
      pendencias: {
        despesasParaAprovar: { quantidade: pendentes.length, total: pendentes.reduce((s, l) => s + l.valor, 0) },
        visitantesSemContato: visitantes.filter((x) => !x.contatadoEm).length,
        contasVencendo: this.contasVencendo(),
        semNota: semNota(doMes(ls, mes)).length,
        pixParaConciliar: pixParaConciliar(ls).length,
      },
      proximosEventos: (await this.resumoEventos()).filter((r) => r.evento.situacao !== "encerrado" && r.evento.situacao !== "cancelado").slice(0, 3),
      ultimosLancamentos: [...ls].filter((l) => l.data <= HOJE_DEMO && l.situacao !== "aguardando_pagamento").sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm)).slice(0, 5),
    };
  }

  async lancamentos(f: FiltroLancamentos): Promise<Pagina<Lancamento>> {
    await this.pronto();
    this.exigir(veTesouraria(this.eu()), "Os lançamentos são da tesouraria e dos pastores.");
    const filtrados = this.base.lancamentos
      .filter((l) =>
        (!f.mes || l.data.startsWith(f.mes)) &&
        (!f.contaId || l.contaId === f.contaId || l.contaDestinoId === f.contaId) &&
        (!f.centroId || l.centroId === f.centroId) &&
        (!f.categoriaId || l.categoriaId === f.categoriaId) &&
        (!f.situacao || l.situacao === f.situacao) &&
        (!f.semNota || (l.tipo === "saida" && !l.comprovante && !l.estornoDeId && efeito(l).saida > 0)) &&
        (!f.busca || contem(`${l.descricao} ${l.detalhe ?? ""}`, f.busca)) &&
        l.situacao !== "aguardando_pagamento",
      )
      .sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm));
    const porPagina = f.porPagina ?? 20;
    const pagina = f.pagina ?? 1;
    return { itens: filtrados.slice((pagina - 1) * porPagina, pagina * porPagina), total: filtrados.length, pagina, porPagina };
  }

  async lancamento(id: Id) {
    await this.pronto();
    const p = this.eu();
    const l = this.base.lancamentos.find((x) => x.id === id);
    if (!l || !(veTesouraria(p) || l.criadoPorId === p.id || l.contribuinteId === p.id)) throw new ErroDeRegra("Lançamento não encontrado.");
    return { lancamento: l, historico: this.base.historico[id] ?? [] };
  }

  async salvarLancamento(id: Id | null, d: DadosLancamento) {
    await this.pronto();
    const p = this.eu();
    if (!Number.isInteger(d.valor) || d.valor <= 0) throw new ErroDeRegra("Informe um valor maior que zero.");
    if (!d.descricao.trim()) throw new ErroDeRegra("Escreva a descrição.");
    if (d.pagoEm && d.pagoEm > HOJE_DEMO) throw new ErroDeRegra("O pagamento não pode ter data futura.");
    if (d.pagoEm && !d.contaId) throw new ErroDeRegra("Escolha de qual conta saiu o dinheiro.");
    const deQuem = d.tipo === "entrada" && d.contribuinteId ? this.base.pessoas.find((x) => x.id === d.contribuinteId) : undefined;
    if (!id && d.tipo === "entrada" && !deQuem && this.base.categorias.find((c) => c.id === d.categoriaId)?.chave === "dizimos") throw new ErroDeRegra("Todo dízimo tem uma pessoa ou uma família. Escolha quem deu.");
    if (d.tipo === "transferencia" && (!d.contaId || !d.contaDestinoId || d.contaId === d.contaDestinoId)) throw new ErroDeRegra("Escolha duas contas diferentes.");
    if (id) {
      const l = this.base.lancamentos.find((x) => x.id === id);
      if (!l) throw new ErroDeRegra("Lançamento não encontrado.");
      const dec = podeEditarLancamento(p, l);
      if (!dec.pode) throw new ErroDeRegra(dec.motivo ?? "Não é possível editar.");
      const { contribuinteId: _c, emFamilia: _f, ...campos } = d;
      Object.assign(l, { ...campos, descricao: d.descricao.trim(), detalhe: d.detalhe ?? null, vencimento: d.tipo === "saida" ? d.data : null, pagoEm: d.tipo === "saida" ? (d.pagoEm ?? null) : null });
      this.registrar(l.id, "editou");
      this.gravar();
      return l;
    }
    this.exigir(lancaNaTesouraria(p), "Só a tesouraria faz lançamentos.");
    const agora = this.carimbo();
    const l: Lancamento = {
      id: this.id("l"), igrejaId: this.base.igreja.id, tipo: d.tipo, valor: d.valor, data: d.data, descricao: d.descricao.trim(),
      detalhe: d.detalhe ?? null, categoriaId: d.categoriaId ?? null, centroId: d.centroId ?? null, contaId: d.contaId ?? null,
      contaDestinoId: d.contaDestinoId ?? null, situacao: d.tipo === "saida" ? "para_aprovar" : "pago", forma: d.forma ?? null,
      comprovante: null, contribuinteId: deQuem?.id ?? null, eventoId: d.eventoId ?? null, reembolsarParaId: null, estornoDeId: null, estornadoEm: null,
      criadoPorId: p.id, criadoEm: agora, aprovadoPorId: null, aprovadoEm: null, recusaMotivo: null, txid: null, rubrica: null,
      vencimento: d.tipo === "saida" ? d.data : null, pagoEm: d.tipo === "saida" ? (d.pagoEm ?? null) : null,
      ...(deQuem ? this.dadosDaFamilia(deQuem, d.emFamilia) : {}),
    };
    this.base.lancamentos.push(l);
    this.base.historico[l.id] = [{ em: agora, autor: p.nome, acao: "criou" }];
    if (l.situacao === "para_aprovar") this.base.historico[l.id]?.push({ em: agora, autor: "Sistema", acao: "pedido de aprovação enviado" });
    this.gravar();
    return l;
  }

  // ------------------------------------------------------------ contas a pagar

  private contasVencendo() {
    this.gerarContasDoMes();
    const lista = contasParaLembrar(this.base.lancamentos, HOJE_DEMO);
    return { quantidade: lista.length, total: lista.reduce((s, l) => s + l.valor, 0), atrasadas: lista.filter((l) => prazoDaConta(l, HOJE_DEMO).prazo === "atrasada").length };
  }

  private novaConta(d: DadosLancamento, extra: Partial<Lancamento>, acao: string, autorId: Id, autor: string) {
    const agora = this.carimbo();
    const l: Lancamento = {
      id: this.id("l"), igrejaId: this.base.igreja.id, tipo: "saida", valor: d.valor, data: d.data, descricao: d.descricao.trim(), detalhe: d.detalhe?.trim() || null,
      categoriaId: d.categoriaId ?? null, centroId: d.centroId ?? null, contaId: d.contaId ?? null, contaDestinoId: null, situacao: "para_aprovar", forma: d.forma ?? null,
      comprovante: null, contribuinteId: null, eventoId: d.eventoId ?? null, reembolsarParaId: null, estornoDeId: null, estornadoEm: null, criadoPorId: autorId, criadoEm: agora,
      aprovadoPorId: null, aprovadoEm: null, recusaMotivo: null, txid: null, rubrica: null, vencimento: d.data, pagoEm: null, ...extra,
    };
    this.base.lancamentos.push(l);
    this.base.historico[l.id] = [{ em: agora, autor, acao }];
    return l;
  }

  /** Lança as contas mensais deste mês e do próximo. Rodar de novo não repete. */
  private gerarContasDoMes() {
    for (const c of this.base.contasFixas) {
      for (let mes = c.inicio.slice(0, 7); mes <= somarMeses(HOJE_DEMO.slice(0, 7), 1); mes = somarMeses(mes, 1)) {
        const data = diaNoMes(mes, c.dia);
        if (data < c.inicio || (c.fim && data > c.fim) || this.base.lancamentos.some((l) => l.contaFixaId === c.id && l.competencia === mes)) continue;
        const valor = valorNaData(c, data);
        const aprovada = c.valorAprovado !== null && valor <= c.valorAprovado;
        this.novaConta(
          { tipo: "saida", valor, data, descricao: c.descricao, detalhe: c.detalhe, categoriaId: c.categoriaId, centroId: c.centroId, contaId: c.contaId, forma: c.forma },
          { contaFixaId: c.id, competencia: mes, situacao: aprovada ? "aprovado" : "para_aprovar", aprovadoPorId: aprovada ? c.aprovadoPorId : null },
          "lançou a conta do mês", c.criadoPorId ?? "", "Sistema",
        );
      }
    }
  }

  private conferirConta(d: DadosLancamento) {
    this.exigir(lancaNaTesouraria(this.eu()), "Só a tesouraria faz lançamentos.");
    if (!Number.isInteger(d.valor) || d.valor <= 0) throw new ErroDeRegra("Informe um valor maior que zero.");
    if (!d.descricao.trim()) throw new ErroDeRegra("Escreva a descrição.");
  }

  async contasAPagar() {
    await this.pronto();
    this.exigir(veTesouraria(this.eu()), "As contas são da tesouraria e dos pastores.");
    this.gerarContasDoMes();
    this.gravar();
    return this.base.lancamentos.filter(emAberto).sort((a, b) => vencimentoDe(a).localeCompare(vencimentoDe(b)) || a.descricao.localeCompare(b.descricao));
  }

  async marcarPaga(id: Id, { data, contaId }: { data: DataISO; contaId?: Id | null }) {
    await this.pronto();
    this.exigir(lancaNaTesouraria(this.eu()), "Só a tesouraria marca como paga.");
    const l = this.base.lancamentos.find((x) => x.id === id);
    if (!l || !emAberto(l)) throw new ErroDeRegra("Esta conta não está em aberto.");
    if (l.situacao === "para_aprovar") throw new ErroDeRegra("Esta despesa ainda espera aprovação.");
    if (data > HOJE_DEMO) throw new ErroDeRegra("O pagamento não pode ter data futura.");
    const conta = contaId ?? l.contaId;
    if (!conta) throw new ErroDeRegra("Escolha de qual conta saiu o dinheiro.");
    Object.assign(l, { vencimento: vencimentoDe(l), situacao: "pago", pagoEm: data, data, contaId: conta });
    this.registrar(id, "marcou como paga");
    this.gravar();
  }

  async reabrirConta(id: Id) {
    await this.pronto();
    this.exigir(lancaNaTesouraria(this.eu()), "Só a tesouraria volta uma conta para em aberto.");
    const l = this.base.lancamentos.find((x) => x.id === id);
    if (!l || l.tipo !== "saida" || l.situacao !== "pago" || l.estornoDeId || l.estornadoEm) throw new ErroDeRegra("Só volta para em aberto a conta paga que ainda não foi conferida.");
    Object.assign(l, { situacao: "aprovado", pagoEm: null, data: vencimentoDe(l) });
    this.registrar(id, "voltou para em aberto");
    this.gravar();
  }

  async lancarParcelado(d: DadosLancamento, parcelas: number) {
    await this.pronto();
    this.conferirConta(d);
    if (!Number.isInteger(parcelas) || parcelas < 2 || parcelas > 60) throw new ErroDeRegra("Escolha de 2 a 60 parcelas.");
    if (d.valor < parcelas) throw new ErroDeRegra("O valor é pequeno demais para tantas parcelas.");
    const p = this.eu();
    const serieId = this.id("serie");
    const novas = dividirParcelas(d.valor, parcelas, d.data).map((x) =>
      this.novaConta({ ...d, valor: x.valor, data: x.vencimento }, { serieId, parcela: x.parcela, totalParcelas: parcelas }, "lançou e pediu aprovação", p.id, p.nome));
    this.gravar();
    return novas;
  }

  async contasFixas() {
    await this.pronto();
    this.exigir(veTesouraria(this.eu()), "As contas são da tesouraria e dos pastores.");
    return this.base.contasFixas.filter((c) => !c.fim || c.fim >= HOJE_DEMO);
  }

  async criarContaFixa(d: DadosLancamento) {
    await this.pronto();
    this.conferirConta(d);
    if (d.data < somarDias(HOJE_DEMO, -31)) throw new ErroDeRegra("O primeiro vencimento pode ser no máximo um mês atrás.");
    this.base.contasFixas.push({
      id: this.id("cf"), descricao: d.descricao.trim(), detalhe: d.detalhe?.trim() || null, dia: Number(d.data.slice(8)), inicio: d.data, fim: null, categoriaId: d.categoriaId ?? null,
      centroId: d.centroId ?? null, contaId: d.contaId ?? null, forma: d.forma ?? null, valores: [{ aPartir: d.data, valor: d.valor }], valorAprovado: null, aprovadoPorId: null, criadoPorId: this.eu().id,
    });
    this.gerarContasDoMes();
    this.gravar();
  }

  async reajustarContaFixa(id: Id, valor: number, aPartir: DataISO) {
    await this.pronto();
    this.exigir(lancaNaTesouraria(this.eu()), "Só a tesouraria reajusta uma conta.");
    const c = this.base.contasFixas.find((x) => x.id === id);
    if (!c) throw new ErroDeRegra("Conta não encontrada.");
    if (!Number.isInteger(valor) || valor <= 0) throw new ErroDeRegra("Informe o novo valor.");
    if (aPartir < c.inicio) throw new ErroDeRegra("O reajuste não pode começar antes da primeira conta.");
    this.gerarContasDoMes();
    c.valores = [...c.valores.filter((v) => v.aPartir < aPartir), { aPartir, valor }];
    c.criadoPorId = this.eu().id;
    const aprovada = c.valorAprovado !== null && valor <= c.valorAprovado;
    // Só muda o que vence desse dia em diante e ainda não foi pago. O que passou fica como estava.
    for (const l of this.base.lancamentos) {
      if (l.contaFixaId !== id || !emAberto(l) || vencimentoDe(l) < aPartir) continue;
      Object.assign(l, { valor, situacao: aprovada ? "aprovado" : "para_aprovar", criadoPorId: this.eu().id, aprovadoPorId: aprovada ? c.aprovadoPorId : null, aprovadoEm: aprovada ? l.aprovadoEm : null });
      this.registrar(l.id, "reajustou o valor");
    }
    this.gravar();
  }

  async encerrarContaFixa(id: Id, ultimoDia: DataISO) {
    await this.pronto();
    this.exigir(lancaNaTesouraria(this.eu()), "Só a tesouraria encerra uma conta.");
    const c = this.base.contasFixas.find((x) => x.id === id);
    if (!c) throw new ErroDeRegra("Conta não encontrada.");
    c.fim = ultimoDia;
    for (const l of this.base.lancamentos) {
      if (l.contaFixaId !== id || !emAberto(l) || vencimentoDe(l) <= ultimoDia) continue;
      l.situacao = "cancelado";
      this.registrar(l.id, "cancelou: a conta mensal foi encerrada");
    }
    this.gravar();
  }

  async estornar(id: Id, motivo: string) {
    await this.pronto();
    const p = this.eu();
    const original = this.base.lancamentos.find((x) => x.id === id);
    if (!original) throw new ErroDeRegra("Lançamento não encontrado.");
    const d = podeEstornar(p, original);
    if (!d.pode) throw new ErroDeRegra(d.motivo ?? "Não é possível estornar.");
    if (!motivo.trim()) throw new ErroDeRegra("Diga o motivo do estorno.");
    const agora = this.carimbo();
    const estorno: Lancamento = {
      ...original, id: this.id("l"), tipo: original.tipo === "entrada" ? "saida" : original.tipo === "saida" ? "entrada" : "transferencia",
      contaId: original.tipo === "transferencia" ? original.contaDestinoId : original.contaId,
      contaDestinoId: original.tipo === "transferencia" ? original.contaId : null,
      data: HOJE_DEMO, descricao: `Estorno: ${original.descricao}`, detalhe: motivo.trim(), situacao: "conciliado", comprovante: null,
      estornoDeId: original.id, estornadoEm: null, contaFixaId: null, competencia: null, serieId: null, parcela: null, totalParcelas: null, vencimento: null, pagoEm: null, emFamilia: false, familiaIds: null, familiares: null, criadoPorId: p.id, criadoEm: agora, aprovadoPorId: p.id, aprovadoEm: agora, txid: null,
    };
    original.estornadoEm = agora;
    this.base.lancamentos.push(estorno);
    this.registrar(original.id, `estornou: ${motivo.trim()}`);
    this.base.historico[estorno.id] = [{ em: agora, autor: p.nome, acao: `criou o estorno de ${original.descricao}` }];
    this.gravar();
    return estorno;
  }

  async conciliar(id: Id) {
    await this.pronto();
    const p = this.eu();
    this.exigir(lancaNaTesouraria(p) || veTesouraria(p), "Só a tesouraria concilia.");
    const l = this.base.lancamentos.find((x) => x.id === id);
    if (!l || l.situacao !== "pago") throw new ErroDeRegra("Só se concilia o que já foi pago.");
    l.situacao = "conciliado";
    this.registrar(l.id, "conciliou com o extrato");
    this.gravar();
  }

  async anexarComprovante(id: Id, arquivo: { nome: string; tipo: string; dados: Blob | ArrayBuffer | string }) {
    await this.pronto();
    const p = this.eu();
    const l = this.base.lancamentos.find((x) => x.id === id);
    if (!l) throw new ErroDeRegra("Lançamento não encontrado.");
    this.exigir(lancaNaTesouraria(p) || l.criadoPorId === p.id, "Só a tesouraria ou quem lançou anexa a nota.");
    const tamanho = typeof arquivo.dados === "string" ? arquivo.dados.length : arquivo.dados instanceof ArrayBuffer ? arquivo.dados.byteLength : arquivo.dados.size;
    l.comprovante = { nome: arquivo.nome, caminho: `${l.igrejaId}/${l.id}-${arquivo.nome}`, tamanho };
    this.registrar(l.id, "anexou a nota");
    this.gravar();
  }

  async urlDoComprovante(_caminho: string) {
    return null;
  }

  async nomesDePessoas(ids: Id[]) {
    await this.pronto();
    return Object.fromEntries(ids.map((id) => [id, this.nome(id)]));
  }

  // ------------------------------------------------------------ eventos (painel)

  private resumir(e: Evento): ResumoEvento {
    const ins = this.base.inscricoes.filter((i) => i.eventoId === e.id);
    const confirmadas = ins.filter((i) => i.situacao === "confirmada");
    return {
      evento: e,
      inscritos: ins.filter((i) => i.situacao === "confirmada" || i.situacao === "aguardando_pagamento").length,
      aguardandoPagamento: ins.filter((i) => i.situacao === "aguardando_pagamento").length,
      presentes: e.presentesContados ?? ins.filter((i) => i.checkInEm).length,
      receita: confirmadas.reduce((s, i) => s + i.valor, 0),
      despesas: this.base.lancamentos.filter((l) => l.eventoId === e.id).reduce((s, l) => s + efeito(l).saida, 0),
    };
  }

  async resumoEventos() {
    await this.pronto();
    const ordem: Record<SituacaoEvento, number> = { publicado: 0, rascunho: 1, encerrado: 2, cancelado: 3 };
    return this.base.eventos
      .map((e) => this.resumir(e))
      .sort((a, b) => ordem[a.evento.situacao] - ordem[b.evento.situacao] || (a.evento.situacao === "encerrado" ? b.evento.inicio.localeCompare(a.evento.inicio) : a.evento.inicio.localeCompare(b.evento.inicio)));
  }

  async detalheEvento(id: Id): Promise<DetalheEvento> {
    await this.pronto();
    const e = this.base.eventos.find((x) => x.id === id);
    if (!e) throw new ErroDeRegra("Evento não encontrado.");
    const despesas = this.base.lancamentos.filter((l) => l.eventoId === id && efeito(l).saida !== 0).sort((a, b) => b.data.localeCompare(a.data));
    const rubricaDe = (l: Lancamento) => l.rubrica ?? rubricaPorDescricao(l.descricao, e.orcamento.map((o) => o.categoria));
    return {
      ...this.resumir(e),
      gastosPorCategoria: e.orcamento.map((o) => ({
        categoria: o.categoria, previsto: o.previsto,
        gasto: despesas.filter((l) => rubricaDe(l) === o.categoria).reduce((s, l) => s + efeito(l).saida, 0),
      })),
      despesas_: despesas.map((l) => ({ ...l, rubrica: rubricaDe(l) })),
    };
  }

  async salvarEvento(id: Id | null, d: DadosEvento, situacao: SituacaoEvento) {
    await this.pronto();
    const p = this.eu();
    this.exigir(editaEventos(p), "Só a secretaria, a equipe de eventos e os pastores editam eventos.");
    if (!d.titulo.trim()) throw new ErroDeRegra("Dê um nome ao evento.");
    if (d.fim < d.inicio) throw new ErroDeRegra("O evento termina antes de começar: confira as datas.");
    const lotes = d.lotes.map((l, i) => ({ ...l, id: `lote-${id ?? "novo"}-${i + 1}` }));
    if (id) {
      const e = this.base.eventos.find((x) => x.id === id);
      if (!e) throw new ErroDeRegra("Evento não encontrado.");
      Object.assign(e, { ...d, lotes, situacao });
      this.gravar();
      return e;
    }
    const e: Evento = { ...d, lotes, id: this.id("ev"), igrejaId: this.base.igreja.id, situacao, centroId: "cc-eventos", presentesContados: null };
    this.base.eventos.push(e);
    this.gravar();
    return e;
  }

  async inscricoes(eventoId: Id, busca?: string) {
    await this.pronto();
    this.exigir(editaEventos(this.eu()) || fazCheckIn(this.eu()) || veTesouraria(this.eu()), "As inscrições são da equipe do evento.");
    return this.base.inscricoes
      .filter((i) => i.eventoId === eventoId && i.situacao !== "cancelada" && (!busca || contem(i.nome, busca)))
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }

  async checkIn(eventoId: Id, codigo: string): Promise<ResultadoCheckIn> {
    await this.pronto();
    this.exigir(fazCheckIn(this.eu()), "O check-in é da equipe do evento.");
    const limpo = codigo.trim().toUpperCase();
    const i = this.base.inscricoes.find((x) => x.eventoId === eventoId && (x.codigo === limpo || x.id === codigo));
    if (!i) return { ok: false, mensagem: "Ingresso não encontrado neste evento.", inscricao: null };
    if (i.situacao !== "confirmada") return { ok: false, mensagem: "Pagamento ainda não confirmado.", inscricao: i };
    if (i.autorizacao === "pendente") return { ok: false, mensagem: "Falta a autorização do responsável.", inscricao: i };
    if (i.checkInEm) return { ok: false, mensagem: "Este ingresso já entrou.", inscricao: i };
    i.checkInEm = this.carimbo();
    this.gravar();
    return { ok: true, mensagem: "Entrada válida", inscricao: i };
  }

  async desfazerCheckIn(inscricaoId: Id) {
    await this.pronto();
    this.exigir(fazCheckIn(this.eu()), "O check-in é da equipe do evento.");
    const i = this.base.inscricoes.find((x) => x.id === inscricaoId);
    if (i) i.checkInEm = null;
    this.gravar();
  }

  async confirmarPagamentoInscricao(inscricaoId: Id) {
    await this.pronto();
    const p = this.eu();
    this.exigir(veTesouraria(p) || editaEventos(p), "Só a tesouraria, a secretaria ou a equipe do evento confirmam pagamentos.");
    const i = this.base.inscricoes.find((x) => x.id === inscricaoId);
    if (!i) throw new ErroDeRegra("Inscrição não encontrada.");
    if (i.situacao !== "aguardando_pagamento") throw new ErroDeRegra("Esta inscrição não está aguardando pagamento.");
    i.situacao = "confirmada";
    i.pagoEm = this.carimbo();
    this.gravar();
  }

  async marcarAutorizacao(inscricaoId: Id, autorizacao: Inscricao["autorizacao"], autorizadoPor: string | null) {
    await this.pronto();
    this.exigir(editaEventos(this.eu()), "Só a equipe do evento muda a autorização.");
    const i = this.base.inscricoes.find((x) => x.id === inscricaoId);
    if (i) Object.assign(i, { autorizacao, autorizadoPor });
    this.gravar();
  }

  // ------------------------------------------------------------ pessoas (painel)

  async pessoas(f: FiltroPessoas): Promise<Pagina<LinhaPessoa>> {
    await this.pronto();
    this.exigir(cuidaDePessoas(this.eu()) || veTesouraria(this.eu()), "O cadastro é da secretaria e dos pastores.");
    const lista = this.base.pessoas
      .filter((x) => x.situacao !== "inativo" || f.situacao === "inativo")
      .filter((x) => (!f.situacao || x.situacao === f.situacao) && (!f.busca || contem(x.nome, f.busca) || (x.telefone ?? "").includes(f.busca.replace(/\D/g, "") || "§")))
      .sort((a, b) => (b.papeis.length - a.papeis.length) || a.nome.localeCompare(b.nome, "pt-BR"));
    const porPagina = f.porPagina ?? 20;
    const pagina = f.pagina ?? 1;
    return {
      itens: lista.slice((pagina - 1) * porPagina, pagina * porPagina).map((pessoa) => ({ pessoa, celula: this.base.celulas.find((c) => c.id === pessoa.celulaId)?.nome.replace("Célula ", "") ?? null })),
      total: lista.length, pagina, porPagina,
    };
  }

  async contagemPessoas(): Promise<ContagemPessoas> {
    await this.pronto();
    const ps = this.base.pessoas.filter((x) => x.situacao !== "inativo");
    const vistos = new Map<string, number>();
    for (const x of ps) {
      const chave = x.telefone ?? x.nome.toLowerCase();
      vistos.set(chave, (vistos.get(chave) ?? 0) + 1);
    }
    return {
      total: ps.length,
      membros: ps.filter((x) => x.situacao === "membro").length,
      frequentadores: ps.filter((x) => x.situacao === "frequentador").length,
      visitantes90Dias: ps.filter((x) => x.situacao === "visitante" && diasEntre(dataISO(x.criadoEm), HOJE_DEMO) <= 90).length,
      duplicados: [...vistos.values()].filter((n) => n > 1).length,
    };
  }

  async salvarPessoa(id: Id | null, d: DadosPessoa) {
    await this.pronto();
    const p = this.eu();
    this.exigir(cuidaDePessoas(p), "Só a secretaria e os pastores mudam o cadastro.");
    if (!d.nome.trim()) throw new ErroDeRegra("Escreva o nome.");
    const telefone = d.telefone ? normalizarTelefone(d.telefone) : null;
    if (d.telefone && !telefone) throw new ErroDeRegra("Confira o celular, com DDD.");
    if (telefone && this.base.pessoas.some((x) => x.telefone === telefone && x.id !== id)) throw new ErroDeRegra("Já existe uma pessoa com este celular.");
    if (d.papeis && !p.papeis.includes("pastor") && !p.papeis.includes("admin")) throw new ErroDeRegra("Só pastores mudam papéis.");
    if (id) {
      const x = this.base.pessoas.find((y) => y.id === id);
      if (!x) throw new ErroDeRegra("Pessoa não encontrada.");
      Object.assign(x, { ...d, nome: d.nome.trim(), telefone, papeis: d.papeis ?? x.papeis });
      this.gravar();
      return x;
    }
    const nova: Pessoa = {
      id: this.id("p"), igrejaId: this.base.igreja.id, nome: d.nome.trim(), telefone, email: d.email ?? null, nascimento: d.nascimento ?? null,
      bairro: d.bairro ?? null, situacao: d.situacao, membroDesde: d.situacao === "membro" ? HOJE_DEMO : null, etapaTrilha: d.etapaTrilha ?? null,
      familiaId: null, ultimaPresenca: null, papeis: d.papeis ?? [], celulaId: d.celulaId ?? null, temConta: false, criadoEm: this.carimbo(), contatadoEm: null,
    };
    this.base.pessoas.push(nova);
    this.gravar();
    return nova;
  }

  async marcarContato(pessoaId: Id) {
    await this.pronto();
    this.exigir(cuidaDePessoas(this.eu()) || this.eu().papeis.includes("lider_celula"), "Só a liderança registra contatos.");
    const x = this.base.pessoas.find((y) => y.id === pessoaId);
    if (x) x.contatadoEm = this.carimbo();
    this.gravar();
  }

  async celulas() {
    await this.pronto();
    const p = this.eu();
    return this.base.celulas.map((c) => this.celula(c, p));
  }

  // ------------------------------------------------------------ relatórios

  async relatorioFinanceiro(de: string, ate: string): Promise<RelatorioFinanceiro> {
    await this.pronto();
    this.exigir(veTesouraria(this.eu()), "Relatórios financeiros são da tesouraria e dos pastores.");
    const ls = this.base.lancamentos.filter((l) => l.data.slice(0, 7) >= de && l.data.slice(0, 7) <= ate);
    const t = totais(ls);
    const total = saldos(this.base.contas, this.base.lancamentos, HOJE_DEMO).reduce((s, x) => s + x.saldo, 0);
    const saidasComNota = ls.filter((l) => l.tipo === "saida" && efeito(l).saida > 0);
    return {
      periodo: { de, ate }, ...t, saldoNasContas: total,
      resultadoMensal: serieMensal(this.base.lancamentos, ate, 12),
      entradasPorOrigem: agrupar(ls, "entrada", "categoria", this.base.categorias),
      saidasPorCentro: agrupar(ls, "saida", "centro", this.base.centros),
      prestacao: { total: ls.filter((l) => efeito(l).entrada || efeito(l).saida).length, comNota: saidasComNota.filter((l) => l.comprovante).length, semNota: semNota(ls) },
    };
  }

  async planilhaContador(de: string, ate: string) {
    await this.pronto();
    this.exigir(veTesouraria(this.eu()), "A planilha é da tesouraria.");
    return planilha(this.base.lancamentos.filter((l) => l.data.slice(0, 7) >= de && l.data.slice(0, 7) <= ate && l.situacao !== "aguardando_pagamento" && l.situacao !== "recusado"), this.base);
  }
}

/** Liga a despesa à linha do orçamento do evento pelo nome, quando ela não veio marcada. */
export function rubricaPorDescricao(descricao: string, rubricas: string[]): string | null {
  const d = descricao.toLowerCase();
  const pistas: Record<string, string[]> = {
    Local: ["chácara", "chacara", "local", "sítio"],
    "Alimentação": ["aliment", "comida", "lanche", "refei"],
    Transporte: ["ônibus", "onibus", "transporte", "van"],
    Material: ["pulseira", "crachá", "cracha", "material", "camiseta"],
    "Som e mídia": ["som", "mídia", "midia", "telão", "projetor"],
  };
  for (const r of rubricas) if ((pistas[r] ?? [r.toLowerCase()]).some((x) => d.includes(x))) return r;
  return null;
}

export function planilha(ls: Lancamento[], nomes: { categorias: { id: string; nome: string }[]; centros: { id: string; nome: string }[]; contas: { id: string; nome: string }[] }) {
  const cab = ["Data", "Tipo", "Descrição", "Detalhe", "Categoria", "Centro de custo", "Conta", "Valor", "Situação", "Nota", "Estorno de"];
  const nome = (lista: { id: string; nome: string }[], id: string | null) => lista.find((x) => x.id === id)?.nome ?? "";
  const valor = (c: number) => (c / 100).toFixed(2).replace(".", ",");
  const esc = (s: string) => (/[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const linhas = [...ls]
    .sort((a, b) => a.data.localeCompare(b.data))
    .map((l) => [
      l.data.split("-").reverse().join("/"), l.tipo, l.descricao, l.detalhe ?? "", nome(nomes.categorias, l.categoriaId), nome(nomes.centros, l.centroId),
      nome(nomes.contas, l.contaId), valor(l.tipo === "saida" ? -l.valor : l.valor), l.situacao, l.comprovante?.nome ?? "", l.estornoDeId ?? "",
    ].map(esc).join(";"));
  return `﻿${[cab.join(";"), ...linhas].join("\r\n")}`;
}

export { somarMeses };
