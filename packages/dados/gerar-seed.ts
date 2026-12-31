/**
 * Gera supabase/seed.sql com os mesmos dados de exemplo da demonstração (src/exemplo.ts).
 * Rode com: bun run seed
 * Os ids legíveis ("p-rafael") viram UUIDs fixos, sempre os mesmos.
 */
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { criarExemplo } from "./src/exemplo";

const base = criarExemplo();

function uuid(id: string): string {
  const h = createHash("sha1").update(`videira:${id}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((Number.parseInt(h.slice(16, 18), 16) & 0x3f) | 0x80).toString(16)}${h.slice(18, 20)}-${h.slice(20, 32)}`;
}

type Valor = string | number | boolean | null | undefined | { json: unknown } | { id: string | null };

function sql(v: Valor): string {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "object" && "json" in v) return `'${JSON.stringify(v.json).replace(/'/g, "''")}'::jsonb`;
  if (typeof v === "object" && "id" in v) return v.id ? `'${uuid(v.id)}'` : "null";
  return `'${String(v).replace(/'/g, "''")}'`;
}

const id = (x: string | null) => ({ id: x });

function inserir(tabela: string, colunas: string[], linhas: Valor[][]): string {
  if (!linhas.length) return "";
  const partes: string[] = [];
  for (let i = 0; i < linhas.length; i += 200) {
    const bloco = linhas.slice(i, i + 200).map((l) => `  (${l.map(sql).join(", ")})`).join(",\n");
    partes.push(`insert into public.${tabela} (${colunas.join(", ")}) values\n${bloco};\n`);
  }
  return partes.join("\n");
}

const ig = base.igreja;
const IG = id(ig.id);
const chavesCategoria: Record<string, string> = { "cat-dizimos": "dizimos", "cat-ofertas": "ofertas", "cat-campanhas": "campanhas", "cat-eventos-in": "eventos", "cat-loja": "loja" };
const chavesCentro: Record<string, string> = { "cc-igreja": "igreja", "cc-missoes": "missoes", "cc-eventos": "eventos", "cc-templo": "templo" };

const partes: string[] = [
  "-- Gerado por packages/dados/gerar-seed.ts a partir de src/exemplo.ts. Não edite à mão: rode `bun run seed`.",
  "-- Dados de EXEMPLO (novembro de 2026), iguais aos da demonstração. Não rode na igreja de verdade.",
  "",
  "select set_config('videira.semente', 'sim', false);",
  "",
  inserir("igrejas", ["id", "nome", "nome_curto", "cidade", "uf", "cnpj", "endereco", "chave_pix", "nome_recebedor_pix", "cidade_pix", "fuso"], [
    [IG, ig.nome, ig.nomeCurto, ig.cidade, ig.uf, ig.cnpj, ig.endereco, ig.chavePix, ig.nomeRecebedorPix, ig.cidadePix, ig.fuso],
  ]),
  inserir("celulas", ["id", "igreja_id", "nome", "publico", "dia_semana", "horario", "bairro", "endereco", "whatsapp_grupo"],
    base.celulas.map((c) => [id(c.id), IG, c.nome, c.publico, c.diaSemana, c.horario, c.bairro, c.endereco, c.whatsappGrupo])),
  inserir("familias", ["id", "igreja_id"], base.familias.map((f) => [id(f.id), IG])),
  inserir("pessoas", ["id", "igreja_id", "nome", "telefone", "email", "nascimento", "bairro", "situacao", "membro_desde", "etapa_trilha", "celula_id", "ultima_presenca", "contatado_em", "criado_em", "familia_id"],
    base.pessoas.map((p) => [id(p.id), IG, p.nome, p.telefone, p.email, p.nascimento, p.bairro, p.situacao, p.membroDesde, p.etapaTrilha, id(p.celulaId), p.ultimaPresenca, p.contatadoEm, p.criadoEm, id(p.familiaId)])),
  ...base.familias.map((f) => `update public.familias set responsavel_id = ${sql(id(f.responsavelId))} where id = ${sql(id(f.id))};\n`),
  inserir("papeis_pessoa", ["pessoa_id", "igreja_id", "papel"], base.pessoas.flatMap((p) => p.papeis.map((papel) => [id(p.id), IG, papel]))),
  inserir("preferencias", ["pessoa_id", "diretorio", "aniversario", "fotos", "avisos_whatsapp", "avisos_push"],
    Object.entries(base.preferencias).map(([pid, x]) => [id(pid), x.diretorio, x.aniversario, x.fotos, x.avisosWhatsapp, x.avisosPush])),
  inserir("consentimentos", ["pessoa_id", "igreja_id", "finalidade", "aceito", "versao_termo", "registrado_em"],
    Object.entries(base.consentimentos).flatMap(([pid, lista]) => lista.map((c) => [id(pid), IG, c.finalidade, c.aceito, c.versaoTermo, c.registradoEm]))),
  inserir("celula_lideres", ["celula_id", "pessoa_id", "igreja_id"], base.celulas.flatMap((c) => c.lideresIds.map((l) => [id(c.id), id(l), IG]))),
  inserir("encontros", ["id", "igreja_id", "celula_id", "data", "horario", "local", "estudo_titulo", "estudo_resumo", "chamada_feita_em"],
    base.encontros.map((e) => [id(e.id), IG, id(e.celulaId), e.data, e.horario, e.local, e.estudoTitulo, e.estudoResumo, e.presentesIds ? `${e.data}T23:00:00-03:00` : null])),
  inserir("presencas", ["encontro_id", "pessoa_id", "igreja_id", "confirmou", "presente", "visitante"],
    base.encontros.flatMap((e) => {
      const celula = base.celulas.find((c) => c.id === e.celulaId);
      const membros = base.pessoas.filter((p) => p.celulaId === e.celulaId && !celula?.lideresIds.includes(p.id)).map((p) => p.id);
      const linhas: Valor[][] = membros
        .filter((m) => e.presentesIds !== null || e.confirmadosIds.includes(m))
        .map((m) => [id(e.id), id(m), IG, e.confirmadosIds.includes(m), e.presentesIds ? e.presentesIds.includes(m) : null, false]);
      for (const v of e.visitantesIds) linhas.push([id(e.id), id(v), IG, false, e.presentesIds ? true : null, true]);
      return linhas;
    })),
  inserir("contas", ["id", "igreja_id", "nome", "tipo", "saldo_inicial"], base.contas.map((c) => [id(c.id), IG, c.nome, c.tipo, c.saldoInicial])),
  inserir("categorias", ["id", "igreja_id", "nome", "tipo", "chave"], base.categorias.map((c) => [id(c.id), IG, c.nome, c.tipo, chavesCategoria[c.id] ?? null])),
  inserir("centros_custo", ["id", "igreja_id", "nome", "chave"], base.centros.map((c) => [id(c.id), IG, c.nome, chavesCentro[c.id] ?? null])),
  inserir("orcamentos", ["igreja_id", "mes", "categoria_id", "previsto"], base.orcamentos.map((o) => [IG, o.mes, id(o.categoriaId), o.previsto])),
  inserir("eventos", ["id", "igreja_id", "titulo", "publico", "descricao", "inicio", "fim", "local", "observacao_chegada", "idade_min", "idade_max", "vagas", "inscricoes_ate", "exige_inscricao", "situacao", "mostrar_na_agenda", "centro_id", "lista_espera", "aceita_pix", "aceita_cartao", "perguntas", "orcamento", "presentes_contados"],
    base.eventos.map((e) => [id(e.id), IG, e.titulo, e.publico, e.descricao, e.inicio, e.fim, e.local, e.observacaoChegada, e.idadeMin, e.idadeMax, e.vagas, e.inscricoesAte, e.exigeInscricao, e.situacao, e.mostrarNaAgenda, id(e.centroId), e.listaEspera, e.aceitaPix, e.aceitaCartao, { json: e.perguntas }, { json: e.orcamento }, e.presentesContados])),
  inserir("eventos_enderecos", ["evento_id", "igreja_id", "endereco"], base.eventos.filter((e) => e.endereco).map((e) => [id(e.id), IG, e.endereco])),
  inserir("evento_lotes", ["id", "evento_id", "igreja_id", "nome", "preco", "vale_ate", "ordem"],
    base.eventos.flatMap((e) => e.lotes.map((l, i) => [id(l.id), id(e.id), IG, l.nome, l.preco, l.valeAte, i + 1]))),
  inserir("inscricoes", ["id", "igreja_id", "evento_id", "pessoa_id", "nome", "idade", "valor", "situacao", "autorizacao", "autorizado_por", "respostas", "codigo", "check_in_em", "criado_em", "pago_em"],
    base.inscricoes.map((i) => [id(i.id), IG, id(i.eventoId), id(i.pessoaId), i.nome, i.idade, i.valor, i.situacao, i.autorizacao, i.autorizadoPor, { json: i.respostas }, i.codigo, i.checkInEm, i.criadoEm, i.pagoEm])),
  inserir("contas_fixas", ["id", "igreja_id", "descricao", "detalhe", "dia", "inicio", "fim", "categoria_id", "centro_id", "conta_id", "forma", "valor_aprovado", "aprovado_por_id", "criado_por_id"],
    base.contasFixas.map((c) => [id(c.id), IG, c.descricao, c.detalhe, c.dia, c.inicio, c.fim, id(c.categoriaId), id(c.centroId), id(c.contaId), c.forma, c.valorAprovado, id(c.aprovadoPorId), id(c.criadoPorId)])),
  inserir("contas_fixas_valores", ["conta_fixa_id", "igreja_id", "a_partir", "valor"], base.contasFixas.flatMap((c) => c.valores.map((v) => [id(c.id), IG, v.aPartir, v.valor]))),
  inserir("lancamentos", ["id", "igreja_id", "tipo", "valor", "data", "descricao", "detalhe", "categoria_id", "centro_id", "conta_id", "conta_destino_id", "situacao", "forma", "comprovante_nome", "comprovante_caminho", "comprovante_tamanho", "contribuinte_id", "evento_id", "reembolsar_para_id", "estorno_de_id", "estornado_em", "criado_por_id", "criado_em", "aprovado_por_id", "aprovado_em", "recusa_motivo", "txid", "rubrica", "vencimento", "conta_fixa_id", "competencia"],
    [...base.lancamentos].sort((a, b) => Number(Boolean(a.estornoDeId)) - Number(Boolean(b.estornoDeId))).map((l) => [
      id(l.id), IG, l.tipo, l.valor, l.data, l.descricao, l.detalhe, id(l.categoriaId), id(l.centroId), id(l.contaId), id(l.contaDestinoId), l.situacao, l.forma,
      l.comprovante?.nome ?? null, l.comprovante ? `${uuid(ig.id)}/${l.comprovante.nome}` : null, l.comprovante?.tamanho ?? null,
      id(l.contribuinteId), id(l.eventoId), id(l.reembolsarParaId), id(l.estornoDeId), l.estornadoEm, id(l.criadoPorId), l.criadoEm, id(l.aprovadoPorId), l.aprovadoEm, l.recusaMotivo, l.txid, l.rubrica, l.vencimento, id(l.contaFixaId ?? null), l.competencia,
    ])),
  inserir("historico", ["igreja_id", "tabela", "registro_id", "acao", "autor_id", "autor_nome", "em"],
    Object.entries(base.historico).flatMap(([lid, h]) => h.map((r) => [IG, "lancamentos", id(lid), r.acao, id(base.pessoas.find((p) => p.nome === r.autor)?.id ?? null), r.autor, r.em]))),
  inserir("avisos", ["id", "igreja_id", "tipo", "titulo", "texto", "imagem", "publico", "celula_id", "grupo", "evento_id", "autor_id", "autor_nome", "origem", "publicado_em"],
    base.avisos.map((a) => [id(a.id), IG, a.tipo, a.titulo, a.texto, a.imagem, a.publico, id(a.celulaId), a.grupo, id(a.eventoId), id(a.autorId), a.autorNome, a.origem, a.publicadoEm])),
  inserir("avisos_lidos", ["aviso_id", "pessoa_id", "igreja_id"], base.avisos.flatMap((a) => a.lidoPor.map((p) => [id(a.id), id(p), IG]))),
  inserir("agenda", ["id", "igreja_id", "tipo", "titulo", "inicio", "fim", "local", "observacao"],
    base.agenda.map((a) => [id(a.id), IG, a.tipo, a.titulo, a.inicio, a.fim, a.local, a.observacao])),
  inserir("marcadores", ["id", "pessoa_id", "igreja_id", "referencia", "texto", "cor", "criado_em"],
    Object.entries(base.marcadores).flatMap(([pid, ms]) => ms.map((m) => [id(m.id), id(pid), IG, m.referencia, m.texto, m.cor, m.criadoEm]))),
  `insert into public.versiculos_do_dia (igreja_id, data, referencia, texto, versao, capitulo)
select ${sql(IG)}, d::date, 'Salmos 23.1', 'O Senhor é o meu pastor; nada me faltará.', 'ARA', 'PSA.23'
from generate_series(date '2026-11-01', date '2027-03-31', interval '1 day') d;
`,
  "select set_config('videira.semente', 'nao', false);",
  "",
];

const destino = join(import.meta.dir, "..", "..", "supabase", "seed.sql");
writeFileSync(destino, partes.filter(Boolean).join("\n"));
console.log(`seed.sql gerado: ${base.pessoas.length} pessoas, ${base.lancamentos.length} lançamentos, ${base.inscricoes.length} inscrições.`);
console.log(`Igreja de exemplo: ${uuid(ig.id)}`);
