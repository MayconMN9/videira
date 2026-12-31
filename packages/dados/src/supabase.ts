/**
 * Fonte Supabase: o banco de verdade. As regras ficam no servidor (políticas de linha e funções);
 * aqui só se busca, se grava e se converte de snake_case para os tipos do domínio.
 */
import { contasParaLembrar, montarRecibo, prazoDaConta, temRecibo } from "./contas";
import type { SupabaseClient } from "@supabase/supabase-js";
import { agrupar, doMes, efeito, paraAprovar, pixParaConciliar, semNota, serieMensal, totais, usoDoOrcamento, vencimentos } from "./calculos";
import { planilha, rubricaPorDescricao } from "./demo";
import { abrirReferencia, tituloDoCapitulo } from "./biblia";
import { TRECHOS_BIBLIA } from "./exemplo";
import { dataISO, diasEntre, normalizarTelefone, somarDias, somarMeses } from "./formato";
import { pixCopiaECola } from "./pix";
import { veTesouraria, podeAprovar } from "./regras";
import type {
  Cadastro, Canal, ContagemPessoas, Contribuicao, DadosEvento, DadosLancamento, DadosPessoa, DespesaParaAprovar,
  DetalheEvento, FiltroLancamentos, FiltroPessoas, Ingresso, InicioMembro, LinhaPessoa, NovaContribuicao, NovoAviso, Pagina,
  PedidoDespesa, RelatorioFinanceiro, Repositorio, ResultadoCheckIn, ResultadoCodigo, ResumoEvento, ResumoTesouraria, VisaoGeral,
} from "./repositorio";
import type {
  Aviso, Autorizacao, CapituloBiblia, Categoria, Celula, CentroCusto, Consentimento, Conta, Encontro, Evento, Id, Igreja,
  ContaFixa, Familia, Inscricao, ItemAgenda, ItemChamada, Lancamento, Marcador, Orcamento, Papel, Pessoa, Preferencias, PublicoAviso, Sessao,
  SituacaoEvento, Versiculo,
} from "./tipos";

// biome-ignore lint/suspicious/noExplicitAny: linhas vindas do banco
type Linha = Record<string, any>;

export interface OpcoesSupabase {
  cliente: SupabaseClient;
  igrejaId: Id;
}

export function criarRepositorioSupabase(opcoes: OpcoesSupabase): Repositorio {
  return new RepositorioSupabase(opcoes);
}

const PADRAO: Preferencias = { diretorio: true, aniversario: false, fotos: false, avisosWhatsapp: false, avisosPush: true };

function traduzir(erro: { message: string; code?: string }): Error {
  if (/row-level security/i.test(erro.message) || erro.code === "42501") return new Error("Você não tem permissão para isso.");
  if (/duplicate key/i.test(erro.message)) return new Error("Já existe um cadastro com esses dados.");
  if (/JWT|token/i.test(erro.message)) return new Error("Sua sessão expirou. Entre de novo.");
  if (/Failed to fetch|NetworkError|network/i.test(erro.message)) return new Error("Sem conexão com o servidor. Confira a internet.");
  return new Error(erro.message);
}

async function ok<T>(promessa: PromiseLike<{ data: T; error: { message: string; code?: string } | null }>): Promise<T> {
  const { data, error } = await promessa;
  if (error) throw traduzir(error);
  return data;
}

async function um(promessa: PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>): Promise<Linha> {
  const dados = await ok(promessa);
  if (!dados) throw new Error("Registro não encontrado.");
  return dados as Linha;
}

const hm = (t: string | null) => (t ? String(t).slice(0, 5) : "00:00");

// ------------------------------------------------------------------ conversões

function pessoaDe(r: Linha, papeis: Papel[] = []): Pessoa {
  return {
    id: r.id, igrejaId: r.igreja_id, nome: r.nome, telefone: r.telefone, email: r.email, nascimento: r.nascimento, bairro: r.bairro,
    situacao: r.situacao, membroDesde: r.membro_desde, etapaTrilha: r.etapa_trilha, familiaId: r.familia_id,
    ultimaPresenca: r.ultima_presenca, papeis, celulaId: r.celula_id, temConta: Boolean(r.usuario_id), criadoEm: r.criado_em,
    contatadoEm: r.contatado_em,
  };
}

function igrejaDe(r: Linha): Igreja {
  return {
    id: r.id, nome: r.nome, nomeCurto: r.nome_curto, cidade: r.cidade, uf: r.uf, cnpj: r.cnpj, endereco: r.endereco,
    chavePix: r.chave_pix, nomeRecebedorPix: r.nome_recebedor_pix, cidadePix: r.cidade_pix, fuso: r.fuso,
  };
}

function lancamentoDe(r: Linha): Lancamento {
  return {
    id: r.id, igrejaId: r.igreja_id, tipo: r.tipo, valor: Number(r.valor), data: r.data, descricao: r.descricao, detalhe: r.detalhe,
    categoriaId: r.categoria_id, centroId: r.centro_id, contaId: r.conta_id, contaDestinoId: r.conta_destino_id, situacao: r.situacao,
    forma: r.forma, comprovante: r.comprovante_caminho ? { nome: r.comprovante_nome ?? "nota", caminho: r.comprovante_caminho, tamanho: r.comprovante_tamanho === null ? null : Number(r.comprovante_tamanho) } : null,
    contribuinteId: r.contribuinte_id, eventoId: r.evento_id, reembolsarParaId: r.reembolsar_para_id, estornoDeId: r.estorno_de_id,
    estornadoEm: r.estornado_em, criadoPorId: r.criado_por_id, criadoEm: r.criado_em, aprovadoPorId: r.aprovado_por_id,
    aprovadoEm: r.aprovado_em, recusaMotivo: r.recusa_motivo, txid: r.txid, rubrica: r.rubrica,
    vencimento: r.vencimento, pagoEm: r.pago_em, serieId: r.serie_id, parcela: r.parcela, totalParcelas: r.total_parcelas, contaFixaId: r.conta_fixa_id,
    competencia: r.competencia, emFamilia: Boolean(r.em_familia), familiaIds: r.familia_ids, familiares: r.familiares,
  };
}

function eventoDe(r: Linha, lotes: Linha[] = [], endereco: string | null = null): Evento {
  return {
    id: r.id, igrejaId: r.igreja_id, titulo: r.titulo, capa: imagemDe(r.capa), publico: r.publico, descricao: r.descricao, inicio: r.inicio, fim: r.fim,
    local: r.local, endereco, observacaoChegada: r.observacao_chegada, idadeMin: r.idade_min, idadeMax: r.idade_max, vagas: r.vagas,
    inscricoesAte: r.inscricoes_ate, exigeInscricao: r.exige_inscricao, situacao: r.situacao, mostrarNaAgenda: r.mostrar_na_agenda,
    centroId: r.centro_id, listaEspera: r.lista_espera, aceitaPix: r.aceita_pix, aceitaCartao: r.aceita_cartao,
    perguntas: r.perguntas ?? [], orcamento: (r.orcamento ?? []).map((o: Linha) => ({ categoria: o.categoria, previsto: Number(o.previsto) })),
    presentesContados: r.presentes_contados,
    lotes: lotes.filter((l) => l.evento_id === r.id).sort((a, b) => a.ordem - b.ordem).map((l) => ({ id: l.id, nome: l.nome, preco: Number(l.preco), valeAte: l.vale_ate })),
  };
}

function inscricaoDe(r: Linha): Inscricao {
  return {
    id: r.id, eventoId: r.evento_id, pessoaId: r.pessoa_id, nome: r.nome, idade: r.idade, valor: Number(r.valor), situacao: r.situacao,
    autorizacao: r.autorizacao, autorizadoPor: r.autorizado_por, respostas: r.respostas ?? {}, codigo: r.codigo, checkInEm: r.check_in_em,
    criadoEm: r.criado_em, pagoEm: r.pago_em,
  };
}

/** No banco fica "arte:culto" ou o caminho no balde público; o app recebe um endereço que abre. */
let enderecoDaImagem: (caminho: string) => string = (c) => c;
const imagemDe = (v: string | null) => (!v || v.startsWith("arte:") ? v : enderecoDaImagem(v));
const caminhoDaImagem = (v: string | null | undefined) => (!v ? null : v.startsWith("arte:") ? v : (v.split("/imagens/").pop() ?? null));

function avisoDe(r: Linha, lido: boolean): Aviso {
  return {
    id: r.id, igrejaId: r.igreja_id, tipo: r.tipo, titulo: r.titulo, texto: r.texto, imagem: imagemDe(r.imagem), publico: r.publico, celulaId: r.celula_id,
    grupo: r.grupo, eventoId: r.evento_id, autorId: r.autor_id, autorNome: r.autor_nome, origem: r.origem, publicadoEm: r.publicado_em, lido,
  };
}

function celulaDe(j: Linha): Celula {
  return {
    id: j.id, igrejaId: j.igreja_id, nome: j.nome, publico: j.publico, diaSemana: j.dia_semana, horario: hm(j.horario), bairro: j.bairro,
    endereco: j.endereco ?? null, whatsappGrupo: j.whatsapp_grupo ?? null, lideres: j.lideres ?? [], totalMembros: Number(j.total_membros ?? 0),
  };
}

function encontroDe(j: Linha, fuso: string): Encontro {
  const horario = hm(j.horario);
  return {
    id: j.id, celulaId: j.celula_id, data: j.data, inicio: `${j.data}T${horario}:00${fuso === "America/Manaus" ? "-04:00" : "-03:00"}`,
    local: j.local, estudoTitulo: j.estudo_titulo, estudoResumo: j.estudo_resumo, confirmados: Number(j.confirmados ?? 0),
    euConfirmei: Boolean(j.eu_confirmei), chamadaFeita: Boolean(j.chamada_feita),
  };
}

// ------------------------------------------------------------------ fonte

export class RepositorioSupabase implements Repositorio {
  readonly modo = "supabase" as const;
  private db: SupabaseClient;
  private igrejaId: Id;
  private cacheIgreja: Igreja | null = null;
  private cacheSessao: Sessao | null = null;
  private telefonePendente: string | null = null;

  constructor({ cliente, igrejaId }: OpcoesSupabase) {
    this.db = cliente;
    this.igrejaId = igrejaId;
    enderecoDaImagem = (caminho) => cliente.storage.from("imagens").getPublicUrl(caminho).data.publicUrl;
  }

  agora() {
    return new Date().toISOString();
  }

  private async hoje() {
    return dataISO(this.agora(), (await this.igreja()).fuso);
  }

  // -------------------------------------------------------------- sessão

  private async carregarSessao(): Promise<Sessao | null> {
    const { data } = await this.db.auth.getSession();
    if (!data.session) {
      this.cacheSessao = null;
      return null;
    }
    const linha = await ok(this.db.from("pessoas").select("*").eq("igreja_id", this.igrejaId).eq("usuario_id", data.session.user.id).maybeSingle());
    if (!linha) {
      this.cacheSessao = null;
      return null;
    }
    const papeis = await ok(this.db.from("papeis_pessoa").select("papel").eq("pessoa_id", linha.id));
    this.cacheSessao = { usuarioId: data.session.user.id, pessoa: pessoaDe(linha, (papeis ?? []).map((p: Linha) => p.papel)), igreja: await this.igreja() };
    return this.cacheSessao;
  }

  private async eu(): Promise<Pessoa> {
    const s = this.cacheSessao ?? (await this.carregarSessao());
    if (!s) throw new Error("Entre na sua conta para continuar.");
    return s.pessoa;
  }

  async sessao() {
    return this.carregarSessao();
  }

  aoMudarSessao(ouvir: (s: Sessao | null) => void) {
    const { data } = this.db.auth.onAuthStateChange((evento) => {
      if (evento === "INITIAL_SESSION") return;
      // Fora do callback: o Supabase pede para não chamar o banco dentro dele.
      setTimeout(() => {
        void this.carregarSessao().then(ouvir).catch(() => ouvir(null));
      }, 0);
    });
    return () => data.subscription.unsubscribe();
  }

  async enviarCodigo(telefone: string, canal: Canal) {
    const t = normalizarTelefone(telefone);
    if (!t) throw new Error("Confira o número: DDD e celular, como (62) 9 9999-7735.");
    this.telefonePendente = t;
    await ok(this.db.auth.signInWithOtp({ phone: `+${t}`, options: { channel: canal } }));
  }

  async confirmarCodigo(telefone: string, codigo: string): Promise<ResultadoCodigo> {
    const t = normalizarTelefone(telefone) ?? this.telefonePendente;
    if (!t) throw new Error("Peça um código novo.");
    await ok(this.db.auth.verifyOtp({ phone: `+${t}`, token: codigo.replace(/\D/g, ""), type: "sms" }));
    const r = (await ok(this.db.rpc("vincular_conta", { p_igreja: this.igrejaId }))) as Linha;
    if (!r.precisa_consentimento) await this.carregarSessao();
    return { precisaConsentimento: Boolean(r.precisa_consentimento), nomeConhecido: r.nome ?? null };
  }

  async concluirCadastro({ nome, preferencias }: Cadastro) {
    await ok(this.db.rpc("concluir_cadastro", { p_igreja: this.igrejaId, p_nome: nome, p_preferencias: preferencias }));
    await this.carregarSessao();
  }

  async sair() {
    this.cacheSessao = null;
    await this.db.auth.signOut();
  }

  async igreja() {
    if (!this.cacheIgreja) this.cacheIgreja = igrejaDe(await um(this.db.from("igrejas").select("*").eq("id", this.igrejaId).single()));
    return this.cacheIgreja;
  }

  // -------------------------------------------------------------- membro

  async inicio(): Promise<InicioMembro> {
    const hoje = await this.hoje();
    const [avisos, agenda, versiculo, celula, ingressos] = await Promise.all([
      this.avisos(), this.agenda(hoje, somarDias(hoje, 14)), this.versiculoDoDia(), this.minhaCelula(), this.meusIngressos(),
    ]);
    const naoLidos = avisos.filter((a) => !a.lido);
    const agora = this.agora();
    return {
      avisoDestaque: naoLidos.find((a) => a.tipo !== "informativo") ?? naoLidos[0] ?? null,
      avisosNaoLidos: naoLidos.length,
      proximoCulto: agenda.find((x) => x.tipo === "culto" && new Date(x.fim ?? x.inicio) > new Date(agora)) ?? null,
      versiculo,
      minhaCelula: celula,
      ingressosAtivos: ingressos.filter((i) => i.inscricao.situacao === "confirmada" && new Date(i.evento.fim) > new Date(agora)).length,
    };
  }

  async agenda(de: string, ate: string): Promise<ItemAgenda[]> {
    const fim = somarDias(ate, 1);
    const [itens, eventos] = await Promise.all([
      ok(this.db.from("agenda").select("*").eq("igreja_id", this.igrejaId).gte("inicio", de).lt("inicio", fim).order("inicio")),
      ok(this.db.from("eventos").select("*").eq("igreja_id", this.igrejaId).eq("situacao", "publicado").eq("mostrar_na_agenda", true).gte("inicio", de).lt("inicio", fim)),
    ]);
    return [
      ...(itens ?? []).map((r: Linha) => ({ id: r.id, tipo: r.tipo, titulo: r.titulo, inicio: r.inicio, fim: r.fim, local: r.local, observacao: r.observacao, eventoId: null })),
      ...(eventos ?? []).map((e: Linha) => ({ id: `ag-${e.id}`, tipo: "evento" as const, titulo: e.titulo, inicio: e.inicio, fim: e.fim, local: e.local, observacao: e.publico, eventoId: e.id })),
    ].sort((a, b) => a.inicio.localeCompare(b.inicio));
  }

  async avisos(): Promise<Aviso[]> {
    const p = await this.eu();
    const [linhas, lidos] = await Promise.all([
      ok(this.db.from("avisos").select("*").eq("igreja_id", this.igrejaId).lte("publicado_em", this.agora()).order("publicado_em", { ascending: false }).limit(100)),
      ok(this.db.from("avisos_lidos").select("aviso_id").eq("pessoa_id", p.id)),
    ]);
    const vistos = new Set((lidos ?? []).map((l: Linha) => l.aviso_id));
    return (linhas ?? []).map((r: Linha) => avisoDe(r, vistos.has(r.id)));
  }

  async marcarAvisosLidos(ids: Id[]) {
    if (ids.length) await ok(this.db.rpc("marcar_avisos_lidos", { p_ids: ids }));
  }

  async versiculoDoDia(): Promise<Versiculo | null> {
    const r = await ok(this.db.from("versiculos_do_dia").select("*").eq("igreja_id", this.igrejaId).eq("data", await this.hoje()).maybeSingle());
    return r ? { referencia: r.referencia, texto: r.texto, versao: r.versao, capitulo: r.capitulo } : null;
  }

  async capitulo(referencia: string): Promise<CapituloBiblia> {
    // A versão licenciada (YouVersion Platform) entra por uma Edge Function com a chave no servidor.
    // Enquanto ela não existe, mostra o trecho de exemplo e avisa.
    const { data, error } = await this.db.functions.invoke("biblia", { body: { referencia } });
    if (!error && data?.versiculos) return data as CapituloBiblia;
    if (!abrirReferencia(referencia)) throw new Error("Capítulo não encontrado.");
    const t = TRECHOS_BIBLIA[referencia];
    return {
      referencia, titulo: t?.titulo ?? tituloDoCapitulo(referencia), subtitulo: t?.subtitulo ?? null, versao: "ARA", versiculos: t?.versiculos ?? [],
      aviso: "A Bíblia completa aparece quando a versão licenciada (YouVersion) estiver ligada no servidor.",
    };
  }

  async marcadores(): Promise<Marcador[]> {
    const p = await this.eu();
    const linhas = await ok(this.db.from("marcadores").select("*").eq("pessoa_id", p.id).order("criado_em", { ascending: false }));
    return (linhas ?? []).map((r: Linha) => ({ id: r.id, referencia: r.referencia, texto: r.texto, cor: r.cor, criadoEm: r.criado_em }));
  }

  async salvarMarcador(m: Omit<Marcador, "id" | "criadoEm">) {
    const p = await this.eu();
    const r = await um(this.db.from("marcadores").upsert({ pessoa_id: p.id, igreja_id: this.igrejaId, referencia: m.referencia, texto: m.texto, cor: m.cor }, { onConflict: "pessoa_id,referencia" }).select().single());
    return { id: r.id, referencia: r.referencia, texto: r.texto, cor: r.cor, criadoEm: r.criado_em };
  }

  private async comoContribuicao(l: Lancamento): Promise<Contribuicao> {
    const ig = await this.igreja();
    return {
      lancamento: l,
      pixCopiaECola: pixCopiaECola({ chave: ig.chavePix, nomeRecebedor: ig.nomeRecebedorPix, cidade: ig.cidadePix, valor: l.valor, txid: l.txid ?? undefined }),
      recebedor: { nome: ig.nome, cnpj: ig.cnpj, cidade: `${ig.cidade}, ${ig.uf}` },
    };
  }

  async contribuir({ categoria, valor, campanha, emFamilia }: NovaContribuicao) {
    const r = await ok(this.db.rpc("contribuir", { p_igreja: this.igrejaId, p_categoria: categoria, p_valor: valor, p_campanha: campanha ?? null, p_em_familia: Boolean(emFamilia) }));
    return this.comoContribuicao(lancamentoDe(r as Linha));
  }

  async contribuicao(id: Id) {
    return this.comoContribuicao(lancamentoDe(await um(this.db.from("lancamentos").select("*").eq("id", id).single())));
  }

  async minhasContribuicoes(ano: number) {
    const p = await this.eu();
    const linhas = await ok(this.db.from("lancamentos").select("*").eq("tipo", "entrada").is("estorno_de_id", null).or(`contribuinte_id.eq.${p.id},and(familia_ids.cs.{${p.id}},situacao.neq.aguardando_pagamento)`).gte("data", `${ano}-01-01`).lte("data", `${ano}-12-31`).neq("situacao", "cancelado").order("data", { ascending: false }).order("criado_em", { ascending: false }));
    return (linhas ?? []).map(lancamentoDe);
  }

  // -------------------------------------------------------------- família e recibo

  async recibo(id: Id) {
    const l = lancamentoDe(await um(this.db.from("lancamentos").select("*").eq("id", id).single()));
    if (!temRecibo(l)) throw new Error("O recibo sai quando o pagamento é confirmado.");
    const nome = await ok(this.db.rpc("nome_no_recibo", { p_lancamento: id }));
    return montarRecibo(l, String(nome ?? ""), await this.igreja());
  }

  async familia(pessoaId?: Id): Promise<Familia | null> {
    const f = (await ok(this.db.rpc("ver_familia", { p_igreja: this.igrejaId, p_pessoa: pessoaId ?? null }))) as Linha | null;
    return f ? { id: f.id, responsavelId: f.responsavel_id, pessoas: f.pessoas } : null;
  }

  async salvarFamilia(responsavelId: Id, pessoas: Id[]) {
    await ok(this.db.rpc("salvar_familia", { p_responsavel: responsavelId, p_pessoas: pessoas }));
  }

  // -------------------------------------------------------------- eventos

  private async lotes(ids: Id[]): Promise<Linha[]> {
    if (!ids.length) return [];
    return (await ok(this.db.from("evento_lotes").select("*").in("evento_id", ids))) ?? [];
  }

  async eventos() {
    const linhas = (await ok(this.db.from("eventos").select("*").eq("igreja_id", this.igrejaId).eq("situacao", "publicado").eq("mostrar_na_agenda", true).order("inicio"))) ?? [];
    const lotes = await this.lotes(linhas.map((e: Linha) => e.id));
    return linhas.map((e: Linha) => eventoDe(e, lotes));
  }

  async evento(id: Id) {
    const sessao = this.cacheSessao ?? (await this.carregarSessao());
    const [linha, lotes, endereco, vagas, minha] = await Promise.all([
      ok(this.db.from("eventos").select("*").eq("id", id).single()),
      this.lotes([id]),
      ok(this.db.from("eventos_enderecos").select("endereco").eq("evento_id", id).maybeSingle()),
      ok(this.db.rpc("vagas_restantes", { p_evento: id })),
      sessao ? ok(this.db.from("inscricoes").select("*").eq("evento_id", id).eq("pessoa_id", sessao.pessoa.id).neq("situacao", "cancelada").maybeSingle()) : Promise.resolve(null),
    ]);
    return {
      evento: eventoDe(linha, lotes, (endereco as Linha | null)?.endereco ?? null),
      vagasRestantes: (vagas as number | null) ?? null,
      minhaInscricao: minha ? inscricaoDe(minha as Linha) : null,
    };
  }

  private async ingresso(i: Inscricao, eventos?: Evento[]): Promise<Ingresso> {
    const evento = eventos?.find((e) => e.id === i.eventoId) ?? (await this.evento(i.eventoId)).evento;
    const ig = await this.igreja();
    return {
      inscricao: i, evento,
      pixCopiaECola: i.situacao === "aguardando_pagamento"
        ? pixCopiaECola({ chave: ig.chavePix, nomeRecebedor: ig.nomeRecebedorPix, cidade: ig.cidadePix, valor: i.valor, txid: i.codigo.replace(/-/g, "") })
        : null,
    };
  }

  async inscrever(eventoId: Id, respostas: Record<string, string>) {
    const r = await ok(this.db.rpc("inscrever_evento", { p_evento: eventoId, p_respostas: respostas }));
    return this.ingresso(inscricaoDe(r as Linha));
  }

  async meusIngressos() {
    const p = await this.eu();
    const linhas = (await ok(this.db.from("inscricoes").select("*").eq("pessoa_id", p.id).neq("situacao", "cancelada"))) ?? [];
    if (!linhas.length) return [];
    const ids = [...new Set(linhas.map((l: Linha) => l.evento_id as string))];
    const [evs, lotes, enderecos] = await Promise.all([
      ok(this.db.from("eventos").select("*").in("id", ids)),
      this.lotes(ids),
      ok(this.db.from("eventos_enderecos").select("*").in("evento_id", ids)),
    ]);
    const eventos = (evs ?? []).map((e: Linha) => eventoDe(e, lotes, (enderecos ?? []).find((x: Linha) => x.evento_id === e.id)?.endereco ?? null));
    const lista = await Promise.all(linhas.map((l: Linha) => this.ingresso(inscricaoDe(l), eventos)));
    return lista.sort((a, b) => a.evento.inicio.localeCompare(b.evento.inicio));
  }

  // -------------------------------------------------------------- células

  async minhaCelula() {
    const r = (await ok(this.db.rpc("minha_celula", { p_igreja: this.igrejaId }))) as Linha | null;
    if (!r?.celula) return null;
    const fuso = (await this.igreja()).fuso;
    return { celula: celulaDe(r.celula), proximo: r.proximo ? encontroDe(r.proximo, fuso) : null };
  }

  async confirmarPresenca(encontroId: Id, vou: boolean) {
    await ok(this.db.rpc("confirmar_presenca", { p_encontro: encontroId, p_vou: vou }));
  }

  async buscarCelulas({ bairro, publico }: { bairro?: string; publico?: string }) {
    const r = (await ok(this.db.rpc("buscar_celulas", { p_igreja: this.igrejaId, p_bairro: bairro ?? null, p_publico: publico ?? null }))) as Linha[];
    return (r ?? []).map(celulaDe);
  }

  async quereConhecerCelula(celulaId: Id, contato?: { nome: string; telefone: string }) {
    await ok(this.db.rpc("quero_conhecer_celula", { p_celula: celulaId, p_nome: contato?.nome ?? null, p_telefone: contato?.telefone ?? null }));
  }

  async registrarVisitante(d: { nome: string; telefone: string; aceitaContato: boolean }) {
    await ok(this.db.rpc("registrar_visitante", { p_igreja: this.igrejaId, p_nome: d.nome, p_telefone: d.telefone, p_aceita: d.aceitaContato }));
  }

  // -------------------------------------------------------------- privacidade

  async preferencias(): Promise<Preferencias> {
    const p = await this.eu();
    const r = await ok(this.db.from("preferencias").select("*").eq("pessoa_id", p.id).maybeSingle());
    return r ? { diretorio: r.diretorio, aniversario: r.aniversario, fotos: r.fotos, avisosWhatsapp: r.avisos_whatsapp, avisosPush: r.avisos_push } : PADRAO;
  }

  async salvarPreferencias(p: Preferencias) {
    await ok(this.db.rpc("salvar_preferencias", { p_igreja: this.igrejaId, p_preferencias: p }));
  }

  async consentimentos(): Promise<Consentimento[]> {
    const p = await this.eu();
    const linhas = await ok(this.db.from("consentimentos").select("*").eq("pessoa_id", p.id).order("registrado_em", { ascending: false }));
    return (linhas ?? []).map((r: Linha) => ({ finalidade: r.finalidade, aceito: r.aceito, versaoTermo: r.versao_termo, registradoEm: r.registrado_em }));
  }

  async exportarMeusDados() {
    return JSON.stringify(await ok(this.db.rpc("exportar_meus_dados", { p_igreja: this.igrejaId })), null, 2);
  }

  async excluirConta() {
    await ok(this.db.rpc("excluir_minha_conta", { p_igreja: this.igrejaId }));
    this.cacheSessao = null;
    await this.db.auth.signOut();
  }

  // -------------------------------------------------------------- tesouraria

  private async lancamentosEntre(de: string, ate: string): Promise<Lancamento[]> {
    const todos: Lancamento[] = [];
    for (let i = 0; ; i += 1000) {
      const bloco = (await ok(this.db.from("lancamentos").select("*").eq("igreja_id", this.igrejaId).gte("data", de).lte("data", ate).range(i, i + 999))) ?? [];
      todos.push(...bloco.map(lancamentoDe));
      if (bloco.length < 1000) break;
    }
    return todos;
  }

  private ultimoDia(mes: string) {
    return somarDias(`${somarMeses(mes, 1)}-01`, -1);
  }

  async contas(): Promise<Conta[]> {
    const linhas = await ok(this.db.from("contas").select("*").eq("igreja_id", this.igrejaId).eq("ativa", true).order("nome"));
    return (linhas ?? []).map((r: Linha) => ({ id: r.id, nome: r.nome, tipo: r.tipo, saldoInicial: Number(r.saldo_inicial) }));
  }

  private async saldos() {
    const [contas, linhas] = await Promise.all([this.contas(), ok(this.db.rpc("saldos_contas", { p_igreja: this.igrejaId }))]);
    return contas.map((conta) => ({ conta, saldo: Number((linhas as Linha[]).find((l) => l.conta_id === conta.id)?.saldo ?? conta.saldoInicial) }));
  }

  async resumoTesouraria(mes: string): Promise<ResumoTesouraria> {
    const p = await this.eu();
    const hoje = await this.hoje();
    const [doMesAtual, pendentes, futuros, saldos] = await Promise.all([
      this.lancamentosEntre(`${mes}-01`, this.ultimoDia(mes)),
      ok(this.db.from("lancamentos").select("*").eq("igreja_id", this.igrejaId).eq("situacao", "para_aprovar")),
      ok(this.db.from("lancamentos").select("*").eq("igreja_id", this.igrejaId).eq("tipo", "saida").eq("situacao", "aprovado").is("estornado_em", null).lte("data", somarDias(hoje, 10))),
      this.saldos(),
    ]);
    const lp = paraAprovar((pendentes ?? []).map(lancamentoDe));
    return {
      mes, ...totais(doMesAtual),
      paraAprovar: { quantidade: lp.length, total: lp.reduce((s, l) => s + l.valor, 0), queEuPossoAprovar: lp.filter((l) => podeAprovar(p, l).pode).length },
      saldos,
      vencimentos: vencimentos((futuros ?? []).map(lancamentoDe), hoje),
    };
  }

  async nomesDePessoas(ids: Id[]) {
    const unicos = [...new Set(ids.filter(Boolean))];
    if (!unicos.length) return {};
    const linhas = (await ok(this.db.from("pessoas").select("id, nome").in("id", unicos))) ?? [];
    return Object.fromEntries(linhas.map((r: Linha) => [r.id, r.nome]));
  }

  async despesasParaAprovar(): Promise<DespesaParaAprovar[]> {
    const [linhas, categorias, centros] = await Promise.all([
      ok(this.db.from("lancamentos").select("*").eq("igreja_id", this.igrejaId).eq("situacao", "para_aprovar")),
      this.categorias(), this.centros(),
    ]);
    const pendentes = paraAprovar((linhas ?? []).map(lancamentoDe));
    const nomes = await this.nomesDePessoas(pendentes.map((l) => l.criadoPorId ?? ""));
    const meses = [...new Set(pendentes.map((l) => l.data.slice(0, 7)))];
    const usados = new Map<string, Lancamento[]>();
    const orcamentos: Orcamento[] = [];
    for (const mes of meses) {
      usados.set(mes, await this.lancamentosEntre(`${mes}-01`, this.ultimoDia(mes)));
      orcamentos.push(...(await this.orcamentos(mes)));
    }
    return pendentes.map((l) => {
      const mes = l.data.slice(0, 7);
      const uso = l.categoriaId ? usoDoOrcamento(usados.get(mes) ?? [], orcamentos, l.categoriaId, mes) : null;
      const categoria = categorias.find((c) => c.id === l.categoriaId)?.nome ?? null;
      return {
        lancamento: l, categoria, centro: centros.find((c) => c.id === l.centroId)?.nome ?? null,
        pedidoPor: nomes[l.criadoPorId ?? ""] ?? "—", orcamento: uso && categoria ? { categoria, ...uso } : null,
      };
    });
  }

  async aprovar(id: Id) {
    await ok(this.db.rpc("aprovar_lancamento", { p_id: id }));
  }

  async recusar(id: Id, motivo: string) {
    await ok(this.db.rpc("recusar_lancamento", { p_id: id, p_motivo: motivo }));
  }

  private async enviarArquivo(nome: string, tipo: string, dados: Blob | ArrayBuffer | string) {
    const caminho = `${this.igrejaId}/${Date.now()}-${nome.replace(/[^\w.\-]+/g, "-")}`;
    const corpo = typeof dados === "string" ? await (await fetch(dados)).blob() : dados;
    await ok(this.db.storage.from("comprovantes").upload(caminho, corpo, { contentType: tipo, upsert: false }));
    const tamanho = corpo instanceof ArrayBuffer ? corpo.byteLength : (corpo as Blob).size;
    return { caminho, tamanho };
  }

  async pedirDespesa(d: PedidoDespesa) {
    const arquivo = d.comprovante ? await this.enviarArquivo(d.comprovante.nome, d.comprovante.tipo, d.comprovante.dados) : null;
    const r = await ok(this.db.rpc("pedir_despesa", {
      p_igreja: this.igrejaId, p_valor: d.valor, p_data: d.data, p_descricao: d.descricao, p_detalhe: d.detalhe ?? null,
      p_categoria: d.categoriaId, p_centro: d.centroId, p_quem_pagou: d.quemPagou,
      p_comprovante_nome: d.comprovante?.nome ?? null, p_comprovante_caminho: arquivo?.caminho ?? null, p_comprovante_tamanho: arquivo?.tamanho ?? null,
    }));
    return lancamentoDe(r as Linha);
  }

  async categorias(): Promise<Categoria[]> {
    const linhas = await ok(this.db.from("categorias").select("*").eq("igreja_id", this.igrejaId).order("nome"));
    return (linhas ?? []).map((r: Linha) => ({ id: r.id, nome: r.nome, tipo: r.tipo, chave: r.chave }));
  }

  async centros(): Promise<CentroCusto[]> {
    const linhas = await ok(this.db.from("centros_custo").select("*").eq("igreja_id", this.igrejaId).eq("ativo", true).order("nome"));
    return (linhas ?? []).map((r: Linha) => ({ id: r.id, nome: r.nome }));
  }

  async orcamentos(mes: string): Promise<Orcamento[]> {
    const linhas = await ok(this.db.from("orcamentos").select("*").eq("igreja_id", this.igrejaId).eq("mes", mes));
    return (linhas ?? []).map((r: Linha) => ({ mes: r.mes, categoriaId: r.categoria_id, previsto: Number(r.previsto) }));
  }

  // -------------------------------------------------------------- células (líder)

  async celulasQueLidero() {
    const p = await this.eu();
    const ids = ((await ok(this.db.from("celula_lideres").select("celula_id").eq("pessoa_id", p.id))) ?? []).map((r: Linha) => r.celula_id);
    if (!ids.length) return [];
    return (await this.buscarCelulas({})).filter((c) => ids.includes(c.id));
  }

  async chamada(celulaId: Id) {
    const r = (await ok(this.db.rpc("lista_chamada", { p_celula: celulaId }))) as Linha;
    const fuso = (await this.igreja()).fuso;
    const itens: ItemChamada[] = (r.itens ?? []).map((i: Linha) => ({
      pessoaId: i.pessoa_id, nome: i.nome, visitante: i.visitante, presente: i.presente, faltasSeguidas: Number(i.faltas_seguidas ?? 0), observacao: i.observacao,
    }));
    return { encontro: encontroDe(r.encontro, fuso), itens };
  }

  async salvarChamada(encontroId: Id, presentes: Id[], visitantes: { nome: string; telefone?: string }[]) {
    await ok(this.db.rpc("salvar_chamada", { p_encontro: encontroId, p_presentes: presentes, p_visitantes: visitantes }));
  }

  async alcanceDoAviso(publico: PublicoAviso, celulaId?: Id | null, grupo?: string | null) {
    return Number(await ok(this.db.rpc("alcance_aviso", { p_igreja: this.igrejaId, p_publico: publico, p_celula: celulaId ?? null, p_grupo: grupo ?? null })));
  }

  async enviarImagem({ nome, tipo, dados }: { nome: string; tipo: string; dados: Blob | string }) {
    const corpo = typeof dados === "string" ? await (await fetch(dados)).blob() : dados;
    const caminho = `${this.igrejaId}/${Date.now()}-${nome.replace(/[^\w.-]+/g, "-")}`;
    await ok(this.db.storage.from("imagens").upload(caminho, corpo, { contentType: tipo, upsert: false }));
    return enderecoDaImagem(caminho);
  }

  async enviarAviso(a: NovoAviso) {
    const r = await ok(this.db.from("avisos").insert({
      igreja_id: this.igrejaId, tipo: a.tipo, titulo: a.titulo.trim(), texto: a.texto.trim(), imagem: caminhoDaImagem(a.imagem), publico: a.publico,
      celula_id: a.celulaId ?? null, grupo: a.grupo ?? null, evento_id: a.eventoId ?? null, publicado_em: a.agendadoPara ?? null,
    }).select().single());
    await this.marcarAvisosLidos([r.id]);
    return avisoDe(r, true);
  }

  // -------------------------------------------------------------- painel

  async visaoGeral(mes: string): Promise<VisaoGeral> {
    const hoje = await this.hoje();
    const inicio6 = `${somarMeses(mes, -5)}-01`;
    const [lancs, pendentes, pessoas, encontros, eventos] = await Promise.all([
      this.lancamentosEntre(inicio6, this.ultimoDia(mes)),
      ok(this.db.from("lancamentos").select("*").eq("igreja_id", this.igrejaId).eq("situacao", "para_aprovar")),
      ok(this.db.from("pessoas").select("id, situacao, ultima_presenca, membro_desde, criado_em, contatado_em").eq("igreja_id", this.igrejaId).neq("situacao", "inativo")),
      ok(this.db.from("encontros").select("celula_id").eq("igreja_id", this.igrejaId).not("chamada_feita_em", "is", null).gt("data", somarDias(hoje, -7)).lte("data", hoje)),
      this.resumoEventos(),
    ]);
    const financas = veTesouraria(await this.eu());
    const vencendo = financas ? contasParaLembrar(await this.contasAPagar(), hoje) : [];
    const ps = (pessoas ?? []) as Linha[];
    const membros = ps.filter((x) => x.situacao === "membro");
    const visitantes = ps.filter((x) => x.situacao === "visitante" && diasEntre(dataISO(x.criado_em), hoje) <= 30);
    const lp = paraAprovar((pendentes ?? []).map(lancamentoDe));
    const { count: totalCelulas } = await this.db.from("celulas").select("id", { count: "exact", head: true }).eq("igreja_id", this.igrejaId).eq("ativa", true);
    return {
      mes,
      membrosAtivos: membros.filter((x) => x.ultima_presenca && diasEntre(dataISO(x.ultima_presenca), hoje) <= 30).length,
      membrosNovosNoMes: membros.filter((x) => String(x.membro_desde ?? "").startsWith(mes)).length,
      celulas: { total: totalCelulas ?? 0, comChamadaNaSemana: new Set((encontros ?? []).map((e: Linha) => e.celula_id)).size },
      financeiro: totais(doMes(lancs, mes)),
      visitantes: { novos: visitantes.length, semContato: visitantes.filter((x) => !x.contatado_em).length },
      serie: serieMensal(lancs, mes, 6).map(({ mes: m, entradas, saidas }) => ({ mes: m, entradas, saidas })),
      pendencias: {
        despesasParaAprovar: { quantidade: lp.length, total: lp.reduce((s, l) => s + l.valor, 0) },
        visitantesSemContato: visitantes.filter((x) => !x.contatado_em).length,
        contasVencendo: { quantidade: vencendo.length, total: vencendo.reduce((s, l) => s + l.valor, 0), atrasadas: vencendo.filter((l) => prazoDaConta(l, hoje).prazo === "atrasada").length },
        semNota: semNota(doMes(lancs, mes)).length,
        pixParaConciliar: pixParaConciliar(lancs).length,
      },
      proximosEventos: eventos.filter((r) => r.evento.situacao !== "encerrado" && r.evento.situacao !== "cancelado").slice(0, 3),
      ultimosLancamentos: lancs.filter((l) => l.data <= hoje && l.situacao !== "aguardando_pagamento").sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm)).slice(0, 5),
    };
  }

  async lancamentos(f: FiltroLancamentos): Promise<Pagina<Lancamento>> {
    const porPagina = f.porPagina ?? 20;
    const pagina = f.pagina ?? 1;
    let q = this.db.from("lancamentos").select("*", { count: "exact" }).eq("igreja_id", this.igrejaId).neq("situacao", "aguardando_pagamento");
    if (f.mes) q = q.gte("data", `${f.mes}-01`).lte("data", this.ultimoDia(f.mes));
    if (f.contaId) q = q.or(`conta_id.eq.${f.contaId},conta_destino_id.eq.${f.contaId}`);
    if (f.centroId) q = q.eq("centro_id", f.centroId);
    if (f.categoriaId) q = q.eq("categoria_id", f.categoriaId);
    if (f.situacao) q = q.eq("situacao", f.situacao);
    if (f.semNota) q = q.eq("tipo", "saida").is("comprovante_caminho", null).is("estorno_de_id", null).in("situacao", ["aprovado", "pago", "conciliado"]);
    if (f.busca?.trim()) {
      const b = f.busca.trim().replace(/[%,()]/g, " ");
      q = q.or(`descricao.ilike.%${b}%,detalhe.ilike.%${b}%`);
    }
    const { data, error, count } = await q.order("data", { ascending: false }).order("criado_em", { ascending: false }).range((pagina - 1) * porPagina, pagina * porPagina - 1);
    if (error) throw traduzir(error);
    return { itens: (data ?? []).map(lancamentoDe), total: count ?? 0, pagina, porPagina };
  }

  async lancamento(id: Id) {
    const [l, h] = await Promise.all([
      ok(this.db.from("lancamentos").select("*").eq("id", id).single()),
      ok(this.db.from("historico").select("*").eq("registro_id", id).order("em")),
    ]);
    return { lancamento: lancamentoDe(l), historico: (h ?? []).map((r: Linha) => ({ em: r.em, autor: r.autor_nome, acao: r.acao })) };
  }

  async salvarLancamento(id: Id | null, d: DadosLancamento) {
    const linha = {
      tipo: d.tipo, valor: d.valor, data: d.data, descricao: d.descricao.trim(), detalhe: d.detalhe ?? null, categoria_id: d.categoriaId ?? null,
      centro_id: d.centroId ?? null, conta_id: d.contaId ?? null, conta_destino_id: d.contaDestinoId ?? null, forma: d.forma ?? null, evento_id: d.eventoId ?? null,
      vencimento: d.tipo === "saida" ? d.data : null, pago_em: d.tipo === "saida" ? (d.pagoEm ?? null) : null,
      ...(id ? {} : { contribuinte_id: d.tipo === "entrada" ? (d.contribuinteId ?? null) : null, em_familia: d.tipo === "entrada" && Boolean(d.contribuinteId && d.emFamilia) }),
    };
    const r = id
      ? await um(this.db.from("lancamentos").update(linha).eq("id", id).select().single())
      : await um(this.db.from("lancamentos").insert({ ...linha, igreja_id: this.igrejaId, situacao: d.tipo === "saida" ? "para_aprovar" : "pago" }).select().single());
    return lancamentoDe(r);
  }

  private dadosDaConta(d: DadosLancamento) {
    return {
      p_igreja: this.igrejaId, p_valor: d.valor, p_vencimento: d.data, p_descricao: d.descricao, p_detalhe: d.detalhe ?? null, p_categoria: d.categoriaId ?? null,
      p_centro: d.centroId ?? null, p_conta: d.contaId ?? null, p_forma: d.forma ?? null,
    };
  }

  async contasAPagar() {
    await ok(this.db.rpc("gerar_contas_do_mes", { p_igreja: this.igrejaId }));
    const linhas = await ok(this.db.from("lancamentos").select("*").eq("igreja_id", this.igrejaId).eq("tipo", "saida").in("situacao", ["aprovado", "para_aprovar"]).is("pago_em", null).is("estornado_em", null).is("estorno_de_id", null).order("data").order("descricao").limit(1000));
    return (linhas ?? []).map(lancamentoDe);
  }

  async marcarPaga(id: Id, { data, contaId }: { data: string; contaId?: Id | null }) {
    await ok(this.db.rpc("marcar_paga", { p_id: id, p_data: data, p_conta: contaId ?? null }));
  }

  async reabrirConta(id: Id) {
    await ok(this.db.rpc("reabrir_conta", { p_id: id }));
  }

  async lancarParcelado(d: DadosLancamento, parcelas: number) {
    return ((await ok(this.db.rpc("lancar_parcelado", { ...this.dadosDaConta(d), p_parcelas: parcelas }))) as Linha[]).map(lancamentoDe);
  }

  async contasFixas(): Promise<ContaFixa[]> {
    const linhas = await ok(this.db.from("contas_fixas").select("*, valores:contas_fixas_valores(a_partir, valor)").eq("igreja_id", this.igrejaId).or(`fim.is.null,fim.gte.${await this.hoje()}`).order("dia"));
    return (linhas ?? []).map((r: Linha) => ({
      id: r.id, descricao: r.descricao, detalhe: r.detalhe, dia: r.dia, inicio: r.inicio, fim: r.fim, categoriaId: r.categoria_id, centroId: r.centro_id, contaId: r.conta_id, forma: r.forma,
      valores: r.valores.map((v: Linha) => ({ aPartir: v.a_partir, valor: Number(v.valor) })), valorAprovado: r.valor_aprovado === null ? null : Number(r.valor_aprovado),
      aprovadoPorId: r.aprovado_por_id, criadoPorId: r.criado_por_id,
    }));
  }

  async criarContaFixa(d: DadosLancamento) {
    await ok(this.db.rpc("criar_conta_fixa", this.dadosDaConta(d)));
  }

  async reajustarContaFixa(id: Id, valor: number, aPartir: string) {
    await ok(this.db.rpc("reajustar_conta_fixa", { p_id: id, p_valor: valor, p_a_partir: aPartir }));
  }

  async encerrarContaFixa(id: Id, ultimoDia: string) {
    await ok(this.db.rpc("encerrar_conta_fixa", { p_id: id, p_ultimo: ultimoDia }));
  }

  async estornar(id: Id, motivo: string) {
    return lancamentoDe((await ok(this.db.rpc("estornar_lancamento", { p_id: id, p_motivo: motivo }))) as Linha);
  }

  async conciliar(id: Id) {
    await ok(this.db.from("lancamentos").update({ situacao: "conciliado" }).eq("id", id));
  }

  async anexarComprovante(id: Id, arquivo: { nome: string; tipo: string; dados: Blob | ArrayBuffer | string }) {
    const { caminho, tamanho } = await this.enviarArquivo(arquivo.nome, arquivo.tipo, arquivo.dados);
    await ok(this.db.from("lancamentos").update({ comprovante_nome: arquivo.nome, comprovante_caminho: caminho, comprovante_tamanho: tamanho }).eq("id", id));
  }

  async urlDoComprovante(caminho: string) {
    const { data, error } = await this.db.storage.from("comprovantes").createSignedUrl(caminho, 120);
    return error ? null : data.signedUrl;
  }

  // -------------------------------------------------------------- eventos (painel)

  private resumir(e: Evento, ins: Linha[], despesas: Lancamento[]): ResumoEvento {
    const doEvento = ins.filter((i) => i.evento_id === e.id);
    return {
      evento: e,
      inscritos: doEvento.filter((i) => i.situacao === "confirmada" || i.situacao === "aguardando_pagamento").length,
      aguardandoPagamento: doEvento.filter((i) => i.situacao === "aguardando_pagamento").length,
      presentes: e.presentesContados ?? doEvento.filter((i) => i.check_in_em).length,
      receita: doEvento.filter((i) => i.situacao === "confirmada").reduce((s, i) => s + Number(i.valor), 0),
      despesas: despesas.filter((l) => l.eventoId === e.id).reduce((s, l) => s + efeito(l).saida, 0),
    };
  }

  private async dadosEventos(ids?: Id[]) {
    let q = this.db.from("eventos").select("*").eq("igreja_id", this.igrejaId);
    if (ids) q = q.in("id", ids);
    const linhas = (await ok(q)) ?? [];
    const todos = linhas.map((e: Linha) => e.id as string);
    if (!todos.length) return { eventos: [] as Evento[], ins: [] as Linha[], despesas: [] as Lancamento[] };
    const [lotes, enderecos, ins, despesas] = await Promise.all([
      this.lotes(todos),
      ok(this.db.from("eventos_enderecos").select("*").in("evento_id", todos)),
      ok(this.db.from("inscricoes").select("evento_id, situacao, valor, check_in_em").in("evento_id", todos)),
      ok(this.db.from("lancamentos").select("*").in("evento_id", todos)),
    ]);
    return {
      eventos: linhas.map((e: Linha) => eventoDe(e, lotes, (enderecos ?? []).find((x: Linha) => x.evento_id === e.id)?.endereco ?? null)),
      ins: (ins ?? []) as Linha[],
      despesas: (despesas ?? []).map(lancamentoDe),
    };
  }

  async resumoEventos() {
    const { eventos, ins, despesas } = await this.dadosEventos();
    const ordem: Record<SituacaoEvento, number> = { publicado: 0, rascunho: 1, encerrado: 2, cancelado: 3 };
    return eventos
      .map((e) => this.resumir(e, ins, despesas))
      .sort((a, b) => ordem[a.evento.situacao] - ordem[b.evento.situacao] || (a.evento.situacao === "encerrado" ? b.evento.inicio.localeCompare(a.evento.inicio) : a.evento.inicio.localeCompare(b.evento.inicio)));
  }

  async detalheEvento(id: Id): Promise<DetalheEvento> {
    const { eventos, ins, despesas } = await this.dadosEventos([id]);
    const e = eventos[0];
    if (!e) throw new Error("Evento não encontrado.");
    const doEvento = despesas.filter((l) => l.eventoId === id && efeito(l).saida !== 0).sort((a, b) => b.data.localeCompare(a.data));
    const rubricas = e.orcamento.map((o) => o.categoria);
    const comRubrica = doEvento.map((l) => ({ ...l, rubrica: l.rubrica ?? rubricaPorDescricao(l.descricao, rubricas) }));
    return {
      ...this.resumir(e, ins, despesas),
      gastosPorCategoria: e.orcamento.map((o) => ({ categoria: o.categoria, previsto: o.previsto, gasto: comRubrica.filter((l) => l.rubrica === o.categoria).reduce((s, l) => s + efeito(l).saida, 0) })),
      despesas_: comRubrica,
    };
  }

  async salvarEvento(id: Id | null, d: DadosEvento, situacao: SituacaoEvento) {
    const linha = {
      titulo: d.titulo.trim(), capa: caminhoDaImagem(d.capa), publico: d.publico, descricao: d.descricao, inicio: d.inicio, fim: d.fim, local: d.local,
      observacao_chegada: d.observacaoChegada, idade_min: d.idadeMin, idade_max: d.idadeMax, vagas: d.vagas, inscricoes_ate: d.inscricoesAte,
      exige_inscricao: d.exigeInscricao, mostrar_na_agenda: d.mostrarNaAgenda, lista_espera: d.listaEspera, aceita_pix: d.aceitaPix,
      aceita_cartao: d.aceitaCartao, perguntas: d.perguntas, orcamento: d.orcamento, situacao, atualizado_em: new Date().toISOString(),
    };
    const r = id
      ? await um(this.db.from("eventos").update(linha).eq("id", id).select().single())
      : await um(this.db.from("eventos").insert({ ...linha, igreja_id: this.igrejaId, criado_por_id: (await this.eu()).id }).select().single());
    await ok(this.db.from("evento_lotes").delete().eq("evento_id", r.id));
    if (d.lotes.length) {
      await ok(this.db.from("evento_lotes").insert(d.lotes.map((l, i) => ({ evento_id: r.id, igreja_id: this.igrejaId, nome: l.nome, preco: l.preco, vale_ate: l.valeAte, ordem: i + 1 }))));
    }
    if (d.endereco?.trim()) await ok(this.db.from("eventos_enderecos").upsert({ evento_id: r.id, igreja_id: this.igrejaId, endereco: d.endereco.trim() }));
    else await ok(this.db.from("eventos_enderecos").delete().eq("evento_id", r.id));
    return (await this.dadosEventos([r.id])).eventos[0] as Evento;
  }

  async inscricoes(eventoId: Id, busca?: string) {
    let q = this.db.from("inscricoes").select("*").eq("evento_id", eventoId).neq("situacao", "cancelada");
    if (busca?.trim()) q = q.ilike("nome", `%${busca.trim()}%`);
    return ((await ok(q.order("nome"))) ?? []).map(inscricaoDe);
  }

  async checkIn(eventoId: Id, codigo: string): Promise<ResultadoCheckIn> {
    const r = (await ok(this.db.rpc("fazer_check_in", { p_evento: eventoId, p_codigo: codigo }))) as Linha;
    const ins = r.inscricao_id ? inscricaoDe(await um(this.db.from("inscricoes").select("*").eq("id", r.inscricao_id).single())) : null;
    return { ok: Boolean(r.ok), mensagem: r.mensagem, inscricao: ins };
  }

  async desfazerCheckIn(inscricaoId: Id) {
    await ok(this.db.rpc("desfazer_check_in", { p_inscricao: inscricaoId }));
  }

  async confirmarPagamentoInscricao(inscricaoId: Id) {
    await ok(this.db.rpc("confirmar_inscricao", { p_inscricao: inscricaoId }));
  }

  async marcarAutorizacao(inscricaoId: Id, autorizacao: Autorizacao, autorizadoPor: string | null) {
    await ok(this.db.from("inscricoes").update({ autorizacao, autorizado_por: autorizadoPor }).eq("id", inscricaoId));
  }

  // -------------------------------------------------------------- pessoas (painel)

  async pessoas(f: FiltroPessoas): Promise<Pagina<LinhaPessoa>> {
    const porPagina = f.porPagina ?? 20;
    const pagina = f.pagina ?? 1;
    let q = this.db.from("pessoas").select("*", { count: "exact" }).eq("igreja_id", this.igrejaId);
    q = f.situacao ? q.eq("situacao", f.situacao) : q.neq("situacao", "inativo");
    if (f.busca?.trim()) {
      const b = f.busca.trim().replace(/[%,()]/g, " ");
      const digitos = b.replace(/\D/g, "");
      q = digitos.length >= 4 ? q.or(`nome.ilike.%${b}%,telefone.ilike.%${digitos}%`) : q.ilike("nome", `%${b}%`);
    }
    const { data, error, count } = await q.order("nome").range((pagina - 1) * porPagina, pagina * porPagina - 1);
    if (error) throw traduzir(error);
    const linhas = (data ?? []) as Linha[];
    const ids = linhas.map((r) => r.id as string);
    const [papeis, celulas] = await Promise.all([
      ids.length ? ok(this.db.from("papeis_pessoa").select("pessoa_id, papel").in("pessoa_id", ids)) : Promise.resolve([]),
      this.celulas(),
    ]);
    return {
      itens: linhas.map((r) => ({
        pessoa: pessoaDe(r, ((papeis ?? []) as Linha[]).filter((p) => p.pessoa_id === r.id).map((p) => p.papel)),
        celula: celulas.find((c) => c.id === r.celula_id)?.nome.replace("Célula ", "") ?? null,
      })),
      total: count ?? 0, pagina, porPagina,
    };
  }

  async contagemPessoas(): Promise<ContagemPessoas> {
    const hoje = await this.hoje();
    const linhas = ((await ok(this.db.from("pessoas").select("nome, telefone, situacao, criado_em").eq("igreja_id", this.igrejaId).neq("situacao", "inativo"))) ?? []) as Linha[];
    const vistos = new Map<string, number>();
    for (const x of linhas) {
      const chave = x.telefone ?? String(x.nome).toLowerCase();
      vistos.set(chave, (vistos.get(chave) ?? 0) + 1);
    }
    return {
      total: linhas.length,
      membros: linhas.filter((x) => x.situacao === "membro").length,
      frequentadores: linhas.filter((x) => x.situacao === "frequentador").length,
      visitantes90Dias: linhas.filter((x) => x.situacao === "visitante" && diasEntre(dataISO(x.criado_em), hoje) <= 90).length,
      duplicados: [...vistos.values()].filter((n) => n > 1).length,
    };
  }

  async salvarPessoa(id: Id | null, d: DadosPessoa) {
    const telefone = d.telefone ? normalizarTelefone(d.telefone) : null;
    if (d.telefone && !telefone) throw new Error("Confira o celular, com DDD.");
    const linha = {
      nome: d.nome.trim(), telefone, email: d.email ?? null, nascimento: d.nascimento ?? null, bairro: d.bairro ?? null, situacao: d.situacao,
      celula_id: d.celulaId ?? null, etapa_trilha: d.etapaTrilha ?? null,
    };
    const r = id
      ? await um(this.db.from("pessoas").update(linha).eq("id", id).select().single())
      : await um(this.db.from("pessoas").insert({ ...linha, igreja_id: this.igrejaId }).select().single());
    if (d.papeis) {
      const atuais = ((await ok(this.db.from("papeis_pessoa").select("papel").eq("pessoa_id", r.id))) ?? []).map((x: Linha) => x.papel as Papel);
      const tirar = atuais.filter((p) => !d.papeis?.includes(p));
      const dar = d.papeis.filter((p) => !atuais.includes(p));
      if (tirar.length) await ok(this.db.from("papeis_pessoa").delete().eq("pessoa_id", r.id).in("papel", tirar));
      if (dar.length) await ok(this.db.from("papeis_pessoa").insert(dar.map((papel) => ({ pessoa_id: r.id, igreja_id: this.igrejaId, papel }))));
    }
    return pessoaDe(r, d.papeis ?? []);
  }

  async marcarContato(pessoaId: Id) {
    await ok(this.db.rpc("marcar_contato", { p_pessoa: pessoaId }));
  }

  async celulas(): Promise<Celula[]> {
    return this.buscarCelulas({});
  }

  // -------------------------------------------------------------- relatórios

  async relatorioFinanceiro(de: string, ate: string): Promise<RelatorioFinanceiro> {
    const inicio = somarMeses(ate, -11) < de ? somarMeses(ate, -11) : de;
    const [todos, categorias, centros, saldos] = await Promise.all([
      this.lancamentosEntre(`${inicio}-01`, this.ultimoDia(ate)), this.categorias(), this.centros(), this.saldos(),
    ]);
    const ls = todos.filter((l) => l.data.slice(0, 7) >= de && l.data.slice(0, 7) <= ate);
    const saidas = ls.filter((l) => l.tipo === "saida" && efeito(l).saida > 0);
    return {
      periodo: { de, ate }, ...totais(ls), saldoNasContas: saldos.reduce((s, x) => s + x.saldo, 0),
      resultadoMensal: serieMensal(todos, ate, 12),
      entradasPorOrigem: agrupar(ls, "entrada", "categoria", categorias),
      saidasPorCentro: agrupar(ls, "saida", "centro", centros),
      prestacao: { total: ls.filter((l) => efeito(l).entrada || efeito(l).saida).length, comNota: saidas.filter((l) => l.comprovante).length, semNota: semNota(ls) },
    };
  }

  async planilhaContador(de: string, ate: string) {
    const [ls, categorias, centros, contas] = await Promise.all([
      this.lancamentosEntre(`${de}-01`, this.ultimoDia(ate)), this.categorias(), this.centros(), this.contas(),
    ]);
    return planilha(ls.filter((l) => l.situacao !== "aguardando_pagamento" && l.situacao !== "recusado"), { categorias, centros, contas });
  }
}
