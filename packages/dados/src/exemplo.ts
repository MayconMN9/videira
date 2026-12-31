/**
 * Dados de exemplo: os mesmos nomes, valores e datas das telas desenhadas.
 * O relógio da demonstração fica parado em quarta-feira, 18/11/2026, 19h42.
 * Este arquivo também gera o supabase/seed.sql (bun run seed), para o banco começar igual.
 */
import { saldos } from "./calculos";
import { momento, somarDias, somarMeses } from "./formato";
import type { ContaFixa,
  Aviso, Categoria, CentroCusto, Conta, Consentimento, Evento, Id, Igreja, Inscricao, ItemAgenda, Lancamento,
  Marcador, Orcamento, Papel, Pessoa, Preferencias, RegistroHistorico, SituacaoPessoa,
} from "./tipos";

export const AGORA_DEMO = "2026-11-18T19:42:00-03:00";
export const HOJE_DEMO = "2026-11-18";
export const MES_DEMO = "2026-11";

export interface CelulaBase {
  id: Id;
  nome: string;
  publico: string;
  diaSemana: number;
  horario: string;
  bairro: string;
  endereco: string;
  whatsappGrupo: string | null;
  lideresIds: Id[];
}

export interface EncontroBase {
  id: Id;
  celulaId: Id;
  data: string;
  horario: string;
  local: string | null;
  estudoTitulo: string | null;
  estudoResumo: string | null;
  confirmadosIds: Id[];
  /** null: a chamada ainda não foi feita. */
  presentesIds: Id[] | null;
  visitantesIds: Id[];
}

export interface AvisoBase extends Omit<Aviso, "lido"> {
  lidoPor: Id[];
}

export interface PedidoCelula {
  id: Id;
  celulaId: Id;
  pessoaId: Id | null;
  nome: string;
  telefone: string;
  criadoEm: string;
}

export interface Base {
  igreja: Igreja;
  pessoas: Pessoa[];
  preferencias: Record<Id, Preferencias>;
  consentimentos: Record<Id, Consentimento[]>;
  celulas: CelulaBase[];
  encontros: EncontroBase[];
  pedidosCelula: PedidoCelula[];
  contas: Conta[];
  categorias: Categoria[];
  centros: CentroCusto[];
  orcamentos: Orcamento[];
  lancamentos: Lancamento[];
  historico: Record<Id, RegistroHistorico[]>;
  eventos: Evento[];
  inscricoes: Inscricao[];
  avisos: AvisoBase[];
  agenda: ItemAgenda[];
  marcadores: Record<Id, Marcador[]>;
  contasFixas: ContaFixa[];
  familias: { id: Id; responsavelId: Id }[];
}

const IGREJA_ID = "igreja-goianira";

// ------------------------------------------------------------------ pessoas

interface OpcoesPessoa {
  telefone?: string;
  situacao?: SituacaoPessoa;
  celulaId?: Id | null;
  papeis?: Papel[];
  etapa?: string | null;
  nascimento?: string | null;
  bairro?: string | null;
  membroDesde?: string | null;
  ultimaPresenca?: string | null;
  criadoEm?: string;
  contatadoEm?: string | null;
  temConta?: boolean;
}

function pessoa(id: Id, nome: string, o: OpcoesPessoa = {}): Pessoa {
  const situacao = o.situacao ?? "membro";
  return {
    id,
    igrejaId: IGREJA_ID,
    nome,
    telefone: o.telefone ?? null,
    email: null,
    nascimento: o.nascimento ?? null,
    bairro: o.bairro ?? null,
    situacao,
    membroDesde: o.membroDesde ?? (situacao === "membro" ? "2019-04-07" : null),
    etapaTrilha: o.etapa ?? (situacao === "membro" ? "Membro" : null),
    familiaId: null,
    ultimaPresenca: o.ultimaPresenca ?? null,
    papeis: o.papeis ?? [],
    celulaId: o.celulaId ?? null,
    temConta: o.temConta ?? Boolean(o.telefone),
    criadoEm: o.criadoEm ?? "2024-02-10T10:00:00-03:00",
    contatadoEm: o.contatadoEm ?? null,
  };
}

const NOMES = [
  "Alice", "Arthur", "Beatriz", "Bernardo", "Camila", "Caio", "Davi", "Elisa", "Enzo", "Gabriela", "Heitor", "Helena",
  "Isabela", "Isaque", "Júlio", "Kaique", "Laura", "Leonardo", "Lívia", "Manuela", "Mariana", "Miguel", "Nicolas",
  "Olívia", "Pedro", "Rebeca", "Samuel", "Sofia", "Tiago", "Valentina", "Vinícius", "Yasmin",
];
const SOBRENOMES = [
  "Almeida", "Barbosa", "Cardoso", "Carvalho", "Correia", "Dias", "Farias", "Gomes", "Lopes", "Machado", "Melo",
  "Moraes", "Nascimento", "Pereira", "Pinto", "Ramos", "Ribeiro", "Rodrigues", "Santos", "Silva", "Teixeira", "Vieira",
];

/** Gerador pseudoaleatório fixo, para os dados saírem sempre iguais. */
function sorteador(semente: number) {
  let s = semente >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

// ------------------------------------------------------------------ montagem

export function criarExemplo(): Base {
  const igreja: Igreja = {
    id: IGREJA_ID,
    nome: "Igreja Videira Goianira",
    nomeCurto: "Videira Goianira",
    cidade: "Goianira",
    uf: "GO",
    cnpj: "00.000.000/0001-00",
    endereco: "Templo da Videira Goianira · Goianira, GO",
    chavePix: "financeiro@videiragoianira.org.br",
    nomeRecebedorPix: "IGREJA VIDEIRA GOIANIRA",
    cidadePix: "GOIANIRA",
    fuso: "America/Sao_Paulo",
  };

  const celulas: CelulaBase[] = [
    { id: "cel-ramos", nome: "Célula Ramos", publico: "Jovens", diaSemana: 5, horario: "20:00", bairro: "Setor Sul", endereco: "Casa da família Oliveira · Setor Sul", whatsappGrupo: "https://chat.whatsapp.com/exemplo-ramos", lideresIds: ["p-thiago", "p-julia"] },
    { id: "cel-fruto", nome: "Célula Fruto", publico: "Casais", diaSemana: 2, horario: "19:30", bairro: "Centro", endereco: "Casa da família Martins · Centro", whatsappGrupo: null, lideresIds: ["p-paulo", "p-renata"] },
    { id: "cel-raiz", nome: "Célula Raiz", publico: "Adultos", diaSemana: 3, horario: "15:00", bairro: "Setor Norte", endereco: "Casa do Pr. Marcos · Setor Norte", whatsappGrupo: "https://chat.whatsapp.com/exemplo-raiz", lideresIds: ["p-marcos"] },
    { id: "cel-semente", nome: "Célula Semente", publico: "Mulheres", diaSemana: 4, horario: "15:00", bairro: "Setor Norte", endereco: "Casa da Sônia · Setor Norte", whatsappGrupo: null, lideresIds: ["p-sonia"] },
  ];

  const pessoas: Pessoa[] = [
    pessoa("p-ana", "Ana Lima", { telefone: "5562998124410", celulaId: "cel-ramos", papeis: ["tesouraria"], etapa: "Liderança", nascimento: "1988-06-14", bairro: "Setor Sul", membroDesde: "2015-03-08", ultimaPresenca: "2026-11-16T20:00:00-03:00" }),
    pessoa("p-marcos", "Pr. Marcos Oliveira", { telefone: "5562999312081", celulaId: "cel-raiz", papeis: ["pastor", "lider_celula"], etapa: "Liderança", nascimento: "1979-01-22", bairro: "Setor Norte", membroDesde: "2009-08-02", ultimaPresenca: "2026-11-18T15:00:00-03:00" }),
    pessoa("p-rafael", "Rafael Souza", { telefone: "5562999997735", celulaId: "cel-ramos", etapa: "Batismo", nascimento: "2001-09-03", bairro: "Setor Sul", membroDesde: "2023-02-12", ultimaPresenca: "2026-11-17T20:00:00-03:00" }),
    pessoa("p-helena", "Helena Costa", { telefone: "5562998770012", papeis: ["secretaria"], etapa: "Liderança", bairro: "Centro", ultimaPresenca: "2026-11-15T18:30:00-03:00" }),
    pessoa("p-thiago", "Thiago Andrade", { telefone: "5562998456621", celulaId: "cel-ramos", papeis: ["lider_celula"], etapa: "Liderança", nascimento: "1994-03-10", bairro: "Setor Sul", ultimaPresenca: "2026-11-13T20:00:00-03:00" }),
    pessoa("p-julia", "Júlia Andrade", { telefone: "5562998456622", celulaId: "cel-ramos", papeis: ["lider_celula"], etapa: "Liderança", nascimento: "1996-07-28", bairro: "Setor Sul", ultimaPresenca: "2026-11-13T20:00:00-03:00" }),
    pessoa("p-paulo", "Paulo Martins", { telefone: "5562997001100", celulaId: "cel-fruto", papeis: ["lider_celula"], etapa: "Liderança", bairro: "Centro", ultimaPresenca: "2026-11-17T19:30:00-03:00" }),
    pessoa("p-renata", "Renata Martins", { telefone: "5562997001101", celulaId: "cel-fruto", papeis: ["lider_celula"], etapa: "Liderança", bairro: "Centro", ultimaPresenca: "2026-11-17T19:30:00-03:00" }),
    pessoa("p-sonia", "Sônia Ribeiro", { telefone: "5562996334455", celulaId: "cel-semente", papeis: ["lider_celula"], etapa: "Liderança", bairro: "Setor Norte", ultimaPresenca: "2026-11-12T15:00:00-03:00" }),
    pessoa("p-bruno", "Bruno Lima", { telefone: "5562995678810", celulaId: "cel-ramos", papeis: ["equipe_evento"], nascimento: "2007-04-02", bairro: "Setor Sul", ultimaPresenca: "2026-11-13T20:00:00-03:00" }),
    pessoa("p-carla", "Carla Mendes", { telefone: "5562998455126", situacao: "frequentador", celulaId: "cel-ramos", etapa: "Integração", nascimento: "2009-05-20", ultimaPresenca: "2026-11-13T20:00:00-03:00" }),
    pessoa("p-anaclara", "Ana Clara Souza", { situacao: "frequentador", celulaId: "cel-ramos", etapa: "Integração", nascimento: "2010-02-11", ultimaPresenca: "2026-11-13T20:00:00-03:00" }),
    pessoa("p-daniel", "Daniel Rocha", { celulaId: "cel-ramos", nascimento: "2004-10-30", ultimaPresenca: "2026-11-13T20:00:00-03:00" }),
    pessoa("p-eduarda", "Eduarda Alves", { situacao: "frequentador", celulaId: "cel-ramos", etapa: "Integração", nascimento: "2011-01-15", ultimaPresenca: "2026-11-13T20:00:00-03:00" }),
    pessoa("p-felipe", "Felipe Costa", { celulaId: "cel-ramos", nascimento: "2002-06-05", ultimaPresenca: "2026-11-06T20:00:00-03:00" }),
    // Célula Raiz (a chamada do Pr. Marcos)
    ...[
      ["p-anabeatriz", "Ana Beatriz Rocha"], ["p-bruna", "Bruna Duarte"], ["p-carlos", "Carlos Henrique Dias"],
      ["p-debora", "Débora Martins"], ["p-elias", "Elias Ferreira"], ["p-fernanda", "Fernanda Queiroz"],
      ["p-gabriel", "Gabriel Nunes"], ["p-igor", "Igor Santana"], ["p-joana", "Joana Prado"],
      ["p-lucas", "Lucas Teixeira"], ["p-lucia", "Lúcia Ferreira"], ["p-marcia", "Márcia Alves"],
      ["p-otavio", "Otávio Brito"], ["p-paula", "Paula Cardoso"],
    ].map(([id, nome]) =>
      pessoa(id as string, nome as string, {
        celulaId: "cel-raiz",
        bairro: "Setor Norte",
        ultimaPresenca: id === "p-lucia" ? "2026-10-28T15:00:00-03:00" : id === "p-bruna" ? "2026-10-21T15:00:00-03:00" : "2026-11-11T15:00:00-03:00",
      }),
    ),
    // Fruto e Semente
    ...["Marcelo Gomes", "Patrícia Gomes", "André Teles", "Luana Teles"].map((nome, i) =>
      pessoa(`p-fruto-${i}`, nome, { celulaId: "cel-fruto", bairro: "Centro", ultimaPresenca: "2026-11-17T19:30:00-03:00" })),
    ...["Rosa Almeida", "Teresa Cunha", "Vera Lúcia Moura", "Cláudia Nogueira", "Simone Batista"].map((nome, i) =>
      pessoa(`p-semente-${i}`, nome, { celulaId: "cel-semente", bairro: "Setor Norte", ultimaPresenca: "2026-11-12T15:00:00-03:00" })),
    // Visitantes recentes, ainda sem contato
    pessoa("p-joao", "João Pedro", { telefone: "5562991230000", situacao: "visitante", etapa: "Primeira visita", temConta: false, criadoEm: "2026-11-18T15:20:00-03:00", ultimaPresenca: "2026-11-18T15:00:00-03:00" }),
    ...[
      ["p-mateus", "Mateus Freitas", "5562992110021", "2026-11-15T19:00:00-03:00"],
      ["p-larissa", "Larissa Campos", "5562992110022", "2026-11-15T19:10:00-03:00"],
      ["p-gustavo", "Gustavo Reis", "5562992110023", "2026-11-11T21:00:00-03:00"],
      ["p-priscila", "Priscila Amaral", "5562992110024", "2026-11-08T18:40:00-03:00"],
    ].map(([id, nome, tel, em]) =>
      pessoa(id as string, nome as string, { telefone: tel as string, situacao: "visitante", etapa: "Primeira visita", temConta: false, criadoEm: em as string })),
    pessoa("p-renan", "Renan Duarte", { telefone: "5562992110030", situacao: "visitante", etapa: "Primeira visita", temConta: false, criadoEm: "2026-10-25T18:30:00-03:00", contatadoEm: "2026-10-27T10:00:00-03:00" }),
  ];

  // Mais gente da igreja, gerada de forma fixa: jovens (acampamento) e adultos (casais, retiro).
  const sortear = sorteador(2027);
  const nomesUsados = new Set(pessoas.map((x) => x.nome));
  const gerar = (quantos: number, anoDe: number, anoAte: number, prefixo: string): Pessoa[] => {
    const lista: Pessoa[] = [];
    while (lista.length < quantos) {
      const nome = `${NOMES[Math.floor(sortear() * NOMES.length)]} ${SOBRENOMES[Math.floor(sortear() * SOBRENOMES.length)]}`;
      if (nomesUsados.has(nome)) continue;
      nomesUsados.add(nome);
      const ano = anoDe + Math.floor(sortear() * (anoAte - anoDe + 1));
      const mes = 1 + Math.floor(sortear() * 12);
      const dia = 1 + Math.floor(sortear() * 28);
      const membro = sortear() < 0.62;
      lista.push(
        pessoa(`p-${prefixo}${String(lista.length + 1).padStart(3, "0")}`, nome, {
          situacao: membro ? "membro" : "frequentador",
          etapa: membro ? "Membro" : "Integração",
          nascimento: `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`,
          ultimaPresenca: sortear() < 0.8 ? "2026-11-15T18:30:00-03:00" : "2026-10-04T18:30:00-03:00",
          membroDesde: membro ? "2021-05-16" : null,
        }),
      );
    }
    return lista;
  };
  const jovens = gerar(80, 1998, 2010, "j");
  const adultos = gerar(70, 1960, 1996, "a");
  pessoas.push(...jovens, ...adultos);

  const preferencias: Record<Id, Preferencias> = {};
  const consentimentos: Record<Id, Consentimento[]> = {};
  for (const x of pessoas) {
    if (!x.temConta) continue;
    preferencias[x.id] = { diretorio: true, aniversario: true, fotos: false, avisosWhatsapp: true, avisosPush: true };
    consentimentos[x.id] = [
      { finalidade: "conta", aceito: true, versaoTermo: "2026-11", registradoEm: "2026-11-02T09:00:00-03:00" },
      { finalidade: "aniversario", aceito: true, versaoTermo: "2026-11", registradoEm: "2026-11-02T09:00:00-03:00" },
      { finalidade: "fotos", aceito: false, versaoTermo: "2026-11", registradoEm: "2026-11-02T09:00:00-03:00" },
      { finalidade: "avisosWhatsapp", aceito: true, versaoTermo: "2026-11", registradoEm: "2026-11-02T09:00:00-03:00" },
    ];
  }

  // ---------------------------------------------------------------- encontros das células
  const membrosDe = (celulaId: Id) => pessoas.filter((x) => x.celulaId === celulaId).map((x) => x.id);
  const raiz = membrosDe("cel-raiz").filter((id) => id !== "p-marcos");
  const ramos = membrosDe("cel-ramos");
  const fruto = membrosDe("cel-fruto");
  const semente = membrosDe("cel-semente");
  const sem = (lista: Id[], ...fora: Id[]) => lista.filter((id) => !fora.includes(id));

  const encontros: EncontroBase[] = [
    // Raiz: a Bruna faltou nos três últimos.
    { id: "enc-raiz-1028", celulaId: "cel-raiz", data: "2026-10-28", horario: "15:00", local: null, estudoTitulo: null, estudoResumo: null, confirmadosIds: [], presentesIds: sem(raiz, "p-bruna"), visitantesIds: [] },
    { id: "enc-raiz-1104", celulaId: "cel-raiz", data: "2026-11-04", horario: "15:00", local: null, estudoTitulo: null, estudoResumo: null, confirmadosIds: [], presentesIds: sem(raiz, "p-bruna", "p-lucia"), visitantesIds: [] },
    { id: "enc-raiz-1111", celulaId: "cel-raiz", data: "2026-11-11", horario: "15:00", local: null, estudoTitulo: null, estudoResumo: null, confirmadosIds: [], presentesIds: sem(raiz, "p-bruna", "p-lucia"), visitantesIds: [] },
    {
      id: "enc-raiz-1118", celulaId: "cel-raiz", data: "2026-11-18", horario: "15:00", local: "Casa do Pr. Marcos · Setor Norte",
      estudoTitulo: "O Senhor é o meu pastor", estudoResumo: "Salmo 23 · 4 perguntas para conversar",
      confirmadosIds: ["p-anabeatriz", "p-carlos", "p-debora", "p-fernanda", "p-gabriel", "p-igor", "p-joana", "p-paula"],
      presentesIds: null, visitantesIds: ["p-joao"],
    },
    { id: "enc-raiz-1125", celulaId: "cel-raiz", data: "2026-11-25", horario: "15:00", local: "Casa do Pr. Marcos · Setor Norte", estudoTitulo: null, estudoResumo: null, confirmadosIds: [], presentesIds: null, visitantesIds: [] },
    // Ramos
    { id: "enc-ramos-1106", celulaId: "cel-ramos", data: "2026-11-06", horario: "20:00", local: "Casa da família Oliveira · Setor Sul", estudoTitulo: null, estudoResumo: null, confirmadosIds: [], presentesIds: sem(ramos, "p-carla"), visitantesIds: [] },
    { id: "enc-ramos-1113", celulaId: "cel-ramos", data: "2026-11-13", horario: "20:00", local: "Casa da família Oliveira · Setor Sul", estudoTitulo: null, estudoResumo: null, confirmadosIds: [], presentesIds: sem(ramos, "p-felipe"), visitantesIds: [] },
    {
      id: "enc-ramos-1120", celulaId: "cel-ramos", data: "2026-11-20", horario: "20:00", local: "Casa da família Oliveira · Setor Sul",
      estudoTitulo: "O Senhor é o meu pastor", estudoResumo: "Salmo 23 · 4 perguntas para conversar",
      confirmadosIds: sem(ramos, "p-rafael"), presentesIds: null, visitantesIds: [],
    },
    // Fruto e Semente
    { id: "enc-fruto-1117", celulaId: "cel-fruto", data: "2026-11-17", horario: "19:30", local: "Casa da família Martins · Centro", estudoTitulo: null, estudoResumo: null, confirmadosIds: [], presentesIds: fruto, visitantesIds: [] },
    { id: "enc-fruto-1124", celulaId: "cel-fruto", data: "2026-11-24", horario: "19:30", local: "Casa da família Martins · Centro", estudoTitulo: "O Senhor é o meu pastor", estudoResumo: "Salmo 23 · 4 perguntas para conversar", confirmadosIds: [], presentesIds: null, visitantesIds: [] },
    { id: "enc-semente-1112", celulaId: "cel-semente", data: "2026-11-12", horario: "15:00", local: "Casa da Sônia · Setor Norte", estudoTitulo: null, estudoResumo: null, confirmadosIds: [], presentesIds: sem(semente, "p-semente-3"), visitantesIds: [] },
    { id: "enc-semente-1119", celulaId: "cel-semente", data: "2026-11-19", horario: "15:00", local: "Casa da Sônia · Setor Norte", estudoTitulo: "O Senhor é o meu pastor", estudoResumo: "Salmo 23 · 4 perguntas para conversar", confirmadosIds: [], presentesIds: null, visitantesIds: [] },
  ];

  // ---------------------------------------------------------------- tesouraria
  const contas: Conta[] = [
    { id: "conta-banco", nome: "Banco · conta corrente", tipo: "banco", saldoInicial: 0 },
    { id: "conta-pix", nome: "Provedor do Pix", tipo: "pix", saldoInicial: 0 },
    { id: "conta-caixa", nome: "Caixa", tipo: "caixa", saldoInicial: 0 },
  ];

  const categorias: Categoria[] = [
    { id: "cat-dizimos", chave: "dizimos", nome: "Dízimos", tipo: "entrada" },
    { id: "cat-ofertas", nome: "Ofertas", tipo: "entrada" },
    { id: "cat-campanhas", nome: "Campanhas", tipo: "entrada" },
    { id: "cat-eventos-in", nome: "Eventos", tipo: "entrada" },
    { id: "cat-loja", nome: "Loja", tipo: "entrada" },
    { id: "cat-pessoal", nome: "Pessoal", tipo: "saida" },
    { id: "cat-aluguel", nome: "Aluguel", tipo: "saida" },
    { id: "cat-consumo", nome: "Consumo", tipo: "saida" },
    { id: "cat-manutencao", nome: "Manutenção", tipo: "saida" },
    { id: "cat-servicos", nome: "Serviços", tipo: "saida" },
    { id: "cat-impostos", nome: "Impostos", tipo: "saida" },
    { id: "cat-missoes", nome: "Missões", tipo: "saida" },
    { id: "cat-acao", nome: "Ação social", tipo: "saida" },
    { id: "cat-eventos-out", nome: "Eventos", tipo: "saida" },
    { id: "cat-ministerios", nome: "Ministérios", tipo: "saida" },
    { id: "cat-material", nome: "Material", tipo: "saida" },
  ];

  const centros: CentroCusto[] = [
    { id: "cc-igreja", nome: "Igreja" },
    { id: "cc-templo", nome: "Templo" },
    { id: "cc-pessoal", nome: "Pessoal" },
    { id: "cc-missoes", nome: "Missões" },
    { id: "cc-acampamento", nome: "Acampamento 2027" },
    { id: "cc-acao", nome: "Ação social" },
    { id: "cc-lideranca", nome: "Liderança" },
    { id: "cc-loja", nome: "Loja" },
    { id: "cc-eventos", nome: "Eventos" },
  ];

  const lancamentos: Lancamento[] = [];
  const historico: Record<Id, RegistroHistorico[]> = {};
  const nomeDe = (id: Id | null) => pessoas.find((x) => x.id === id)?.nome ?? "Sistema";

  interface OpL {
    tipo?: Lancamento["tipo"];
    detalhe?: string | null;
    conta?: Id;
    destino?: Id | null;
    situacao?: Lancamento["situacao"];
    forma?: Lancamento["forma"];
    nota?: string | null | false;
    contribuinte?: Id | null;
    evento?: Id | null;
    criadoPor?: Id;
    criadoEm?: string;
    aprovadoPor?: Id | null;
    reembolsar?: Id | null;
    estornoDe?: Id | null;
    rubrica?: string | null;
  }

  function lanc(id: Id, data: string, descricao: string, valor: number, categoriaId: Id | null, centroId: Id | null, o: OpL = {}): Lancamento {
    const tipo = o.tipo ?? (categorias.find((c) => c.id === categoriaId)?.tipo ?? "saida");
    const criadoEm = o.criadoEm ?? momento(data, "10:00");
    const situacao = o.situacao ?? (tipo === "entrada" ? "conciliado" : "pago");
    const aprovadoPorId = tipo === "saida" && situacao !== "para_aprovar" ? (o.aprovadoPor ?? "p-marcos") : null;
    const nota =
      o.nota === false || tipo !== "saida"
        ? null
        : { nome: o.nota ?? `nota-${id}.pdf`, caminho: `${IGREJA_ID}/${id}.pdf`, tamanho: 180_000 + (valor % 90_000) };
    const l: Lancamento = {
      id, igrejaId: IGREJA_ID, tipo, valor, data, descricao, detalhe: o.detalhe ?? null,
      categoriaId, centroId, contaId: o.conta ?? (tipo === "entrada" ? "conta-pix" : "conta-banco"), contaDestinoId: o.destino ?? null,
      situacao, forma: o.forma ?? (tipo === "entrada" ? "pix" : "transferencia"), comprovante: nota,
      contribuinteId: o.contribuinte ?? null, eventoId: o.evento ?? null, reembolsarParaId: o.reembolsar ?? null,
      estornoDeId: o.estornoDe ?? null, estornadoEm: null, criadoPorId: o.criadoPor ?? "p-ana", criadoEm,
      aprovadoPorId, aprovadoEm: aprovadoPorId ? momento(data, "11:00") : null, recusaMotivo: null, txid: null,
      rubrica: o.rubrica ?? null,
    };
    lancamentos.push(l);
    const h: RegistroHistorico[] = [{ em: criadoEm, autor: nomeDe(l.criadoPorId), acao: "criou" }];
    if (nota) h.push({ em: criadoEm.replace("10:00", "10:02"), autor: nomeDe(l.criadoPorId), acao: "anexou a nota" });
    if (situacao === "para_aprovar") h.push({ em: criadoEm, autor: "Sistema", acao: "pedido de aprovação enviado" });
    if (aprovadoPorId) h.push({ em: l.aprovadoEm as string, autor: nomeDe(aprovadoPorId), acao: "aprovou" });
    historico[id] = h;
    return l;
  }

  // Novembro de 2026: entradas (R$ 48.920,00)
  const caixa = { conta: "conta-caixa", forma: "dinheiro" as const, situacao: "pago" as const };
  lanc("l-n01", "2026-11-01", "Ofertas · culto de domingo", 223_000, "cat-ofertas", "cc-igreja", caixa);
  lanc("l-n02", "2026-11-02", "Dízimos por Pix", 690_000, "cat-dizimos", "cc-igreja", { detalhe: "Semana 1" });
  lanc("l-n03", "2026-11-03", "Inscrições do acampamento", 216_000, "cat-eventos-in", "cc-acampamento", { detalhe: "12 inscrições · Pix", evento: "ev-acampamento" });
  lanc("l-n04", "2026-11-04", "Ofertas · culto de quarta", 100_000, "cat-ofertas", "cc-igreja", caixa);
  lanc("l-n05", "2026-11-05", "Dízimos por Pix", 842_000, "cat-dizimos", "cc-igreja", { detalhe: "Semana 2" });
  lanc("l-n06", "2026-11-06", "Campanha missionária", 98_000, "cat-campanhas", "cc-missoes", { detalhe: "Ofertas pelo app" });
  lanc("l-n07", "2026-11-08", "Ofertas · culto de domingo", 241_000, "cat-ofertas", "cc-igreja", caixa);
  lanc("l-n08", "2026-11-09", "Dízimos em envelope", 315_000, "cat-dizimos", "cc-igreja", { ...caixa, detalhe: "Culto de domingo" });
  lanc("l-n09", "2026-11-09", "Inscrições do acampamento", 180_000, "cat-eventos-in", "cc-acampamento", { detalhe: "10 inscrições · Pix", evento: "ev-acampamento" });
  lanc("l-n10", "2026-11-11", "Ofertas · culto de quarta", 112_000, "cat-ofertas", "cc-igreja", caixa);
  lanc("l-n11", "2026-11-12", "Dízimos por Pix", 632_000, "cat-dizimos", "cc-igreja", { detalhe: "Semana 3" });
  lanc("l-n12", "2026-11-13", "Oferta missionária", 96_000, "cat-campanhas", "cc-missoes", { detalhe: "Campanha oficial · Pix" });
  lanc("l-n13", "2026-11-13", "Missões", 2_000, "cat-campanhas", "cc-missoes", { detalhe: "Campanha oficial", contribuinte: "p-rafael", criadoPor: "p-rafael", criadoEm: "2026-11-13T12:10:00-03:00" });
  lanc("l-n14", "2026-11-14", "Vendas da loja", 69_000, "cat-loja", "cc-loja", { detalhe: "Livros e camisetas" });
  lanc("l-n15", "2026-11-15", "Ofertas · culto de domingo", 216_000, "cat-ofertas", "cc-igreja", caixa);
  lanc("l-n16", "2026-11-15", "Oferta", 3_000, "cat-ofertas", "cc-igreja", { detalhe: "Culto de domingo", contribuinte: "p-rafael", criadoPor: "p-rafael", criadoEm: "2026-11-15T19:05:00-03:00" });
  lanc("l-n17", "2026-11-16", "Dízimos em envelope", 278_000, "cat-dizimos", "cc-igreja", { ...caixa, detalhe: "Culto de domingo" });
  lanc("l-n18", "2026-11-16", "Inscrições do acampamento", 216_000, "cat-eventos-in", "cc-acampamento", { detalhe: "12 inscrições · Pix", evento: "ev-acampamento" });
  lanc("l-n19", "2026-11-18", "Dízimos e ofertas", 348_000, "cat-dizimos", "cc-igreja", { detalhe: "Culto de quarta · Pix", situacao: "pago" });
  lanc("l-n20", "2026-11-18", "Dízimo", 15_000, "cat-dizimos", "cc-igreja", { contribuinte: "p-rafael", criadoPor: "p-rafael", criadoEm: "2026-11-18T19:42:00-03:00" });

  // Novembro de 2026: saídas (R$ 42.310,00) e o que espera aprovação
  lanc("l-s01", "2026-11-02", "Sinal da chácara", 300_000, "cat-eventos-out", "cc-acampamento", { evento: "ev-acampamento", detalhe: "Local do acampamento", nota: "sinal-chacara.pdf", rubrica: "Local" });
  lanc("l-s02", "2026-11-03", "Monitoramento e alarme", 171_000, "cat-servicos", "cc-templo", { forma: "boleto" });
  lanc("l-s03", "2026-11-04", "Material do curso de líderes", 163_350, "cat-material", "cc-lideranca");
  lanc("l-s04", "2026-11-05", "Folha de pagamento", 1_140_000, "cat-pessoal", "cc-pessoal", { detalhe: "Novembro" });
  lanc("l-s05", "2026-11-05", "Encargos", 340_000, "cat-pessoal", "cc-pessoal", { detalhe: "INSS e FGTS", forma: "boleto" });
  lanc("l-s06", "2026-11-05", "Sustento missionário", 400_000, "cat-missoes", "cc-missoes", { detalhe: "Família Pereira · Moçambique" });
  lanc("l-s07", "2026-11-06", "Manutenção do ar-condicionado", 72_000, "cat-manutencao", "cc-templo");
  lanc("l-s08", "2026-11-07", "Cestas básicas", 238_000, "cat-acao", "cc-acao", { detalhe: "Campanha de novembro" });
  lanc("l-s09", "2026-11-08", "Material de limpeza", 64_000, "cat-consumo", "cc-templo");
  lanc("l-s10", "2026-11-10", "Aluguel do som", 65_000, "cat-eventos-out", "cc-acampamento", { detalhe: "Para o acampamento", evento: "ev-acampamento", rubrica: "Som e mídia" });
  lanc("l-s11", "2026-11-10", "Conta de água", 31_260, "cat-consumo", "cc-templo", { forma: "boleto" });
  lanc("l-s12", "2026-11-10", "IPTU", 149_110, "cat-impostos", "cc-templo", { detalhe: "Parcela 11 de 12", forma: "boleto" });
  lanc("l-s13", "2026-11-10", "Material de escritório", 24_000, "cat-material", "cc-templo");
  const duplicado = lanc("l-s14", "2026-11-11", "Material de escritório", 24_000, "cat-material", "cc-templo", { detalhe: "Lançado duas vezes" });
  lanc("l-e01", "2026-11-12", "Estorno de lançamento duplicado", 24_000, "cat-material", "cc-templo", {
    tipo: "entrada", detalhe: "Corrige o lançamento de 11/11", estornoDe: "l-s14", conta: "conta-banco", forma: "transferencia",
  });
  duplicado.estornadoEm = "2026-11-12T10:00:00-03:00";
  historico["l-s14"]?.push({ em: "2026-11-12T10:00:00-03:00", autor: "Ana Lima", acao: "estornou: lançado duas vezes" });
  lanc("l-s15", "2026-11-12", "Oferta para a missão no interior", 150_000, "cat-missoes", "cc-missoes");
  lanc("l-s16", "2026-11-13", "Gás para famílias atendidas", 74_000, "cat-acao", "cc-acao", { conta: "conta-caixa", forma: "dinheiro", nota: false });
  lanc("l-s17", "2026-11-14", "Compra de alimentos", 129_000, "cat-eventos-out", "cc-acampamento", { evento: "ev-acampamento", detalhe: "Para o acampamento", rubrica: "Alimentação" });
  lanc("l-s18", "2026-11-14", "Lanche do encontro de líderes", 18_650, "cat-ministerios", "cc-lideranca", { conta: "conta-caixa", forma: "dinheiro", nota: false, aprovadoPor: "p-ana", criadoPor: "p-helena" });
  lanc("l-s19", "2026-11-14", "Envio de materiais missionários", 90_000, "cat-missoes", "cc-missoes");
  lanc("l-s20", "2026-11-17", "Conta de energia", 112_640, "cat-consumo", "cc-templo", { detalhe: "Novembro", forma: "boleto" });
  lanc("l-s21", "2026-11-20", "Aluguel do salão anexo", 480_000, "cat-aluguel", "cc-templo", { situacao: "aprovado", forma: "boleto", criadoEm: "2026-11-03T09:00:00-03:00" });
  lanc("l-s22", "2026-11-22", "Internet do templo", 18_990, "cat-consumo", "cc-templo", { situacao: "aprovado", forma: "boleto", criadoEm: "2026-11-03T09:05:00-03:00", aprovadoPor: "p-ana", criadoPor: "p-helena" });
  lanc("l-p01", "2026-11-15", "Compra de cadeiras", 189_000, "cat-manutencao", "cc-templo", { detalhe: "20 unidades", situacao: "para_aprovar", nota: "nota-cadeiras.pdf", criadoEm: "2026-11-15T10:42:00-03:00" });
  lanc("l-p02", "2026-11-16", "Lâmpadas para o salão", 17_000, "cat-manutencao", "cc-templo", { detalhe: "12 lâmpadas LED", situacao: "para_aprovar", criadoEm: "2026-11-16T09:15:00-03:00" });
  lanc("l-p03", "2026-11-17", "Reembolso de combustível", 28_000, "cat-ministerios", "cc-lideranca", { detalhe: "Visitas da célula", situacao: "para_aprovar", criadoPor: "p-thiago", reembolsar: "p-thiago", criadoEm: "2026-11-17T21:10:00-03:00" });
  const notaCadeiras = lancamentos.find((x) => x.id === "l-p01");
  if (notaCadeiras?.comprovante) notaCadeiras.comprovante.tamanho = 214_000;

  // Pix e caixa: quanto entrou menos o que saiu direto deles, num mês.
  function movimentoNoMes(contaId: Id, mes: string): number {
    let total = 0;
    for (const l of lancamentos) {
      if (!l.data.startsWith(mes) || !["pago", "conciliado"].includes(l.situacao)) continue;
      if (l.contaId === contaId) total += l.tipo === "entrada" ? l.valor : -l.valor;
      if (l.contaDestinoId === contaId) total += l.valor;
    }
    return total;
  }

  // Meses anteriores (dez/2025 a out/2026), resumidos por mês, com o resultado mês a mês do relatório.
  const resultados: Record<string, number> = {
    "2025-12": 80_000, "2026-01": -120_000, "2026-02": 50_000, "2026-03": 110_000, "2026-04": -60_000, "2026-05": 60_000,
    "2026-06": 90_000, "2026-07": 140_000, "2026-08": 30_000, "2026-09": 750_000, "2026-10": 120_000,
  };
  const variar = sorteador(31);
  for (let i = -11; i <= -1; i++) {
    const mes = somarMeses(MES_DEMO, i);
    const dia = (d: number) => `${mes}-${String(d).padStart(2, "0")}`;
    const v = (base: number, faixa: number) => Math.round((base + (variar() - 0.5) * faixa) / 1000) * 1000;
    const k = mes.replace("-", "");
    const dizimos = v(2_950_000, 300_000);
    const ofertas = v(840_000, 120_000);
    const campanhas = v(150_000, 80_000);
    const loja = v(55_000, 30_000);
    const eventosEntrada = mes === "2026-10" ? 756_000 + 288_000 + 450_000 : mes === "2026-09" ? 240_000 : 0;
    lanc(`h${k}-01`, dia(5), "Dízimos por Pix", Math.round(dizimos * 0.68), "cat-dizimos", "cc-igreja", { detalhe: "Mês inteiro" });
    lanc(`h${k}-02`, dia(12), "Dízimos em envelope", dizimos - Math.round(dizimos * 0.68), "cat-dizimos", "cc-igreja", { ...caixa, detalhe: "Cultos do mês" });
    lanc(`h${k}-03`, dia(14), "Ofertas dos cultos", ofertas, "cat-ofertas", "cc-igreja", caixa);
    lanc(`h${k}-04`, dia(15), "Campanha missionária", campanhas, "cat-campanhas", "cc-missoes");
    lanc(`h${k}-05`, dia(20), "Vendas da loja", loja, "cat-loja", "cc-loja");
    if (mes === "2026-10") {
      lanc(`h${k}-06`, dia(8), "Inscrições do acampamento", 756_000, "cat-eventos-in", "cc-acampamento", { detalhe: "42 inscrições · Pix", evento: "ev-acampamento" });
      lanc(`h${k}-07`, dia(9), "Inscrições do encontro de casais", 288_000, "cat-eventos-in", "cc-eventos", { detalhe: "24 inscrições · Pix", evento: "ev-casais" });
      lanc(`h${k}-08`, dia(2), "Inscrições do retiro de líderes", 450_000, "cat-eventos-in", "cc-eventos", { detalhe: "30 inscrições · Pix", evento: "ev-retiro" });
    }
    if (mes === "2026-09") lanc(`h${k}-08`, dia(25), "Inscrições do retiro de líderes", 240_000, "cat-eventos-in", "cc-eventos", { detalhe: "16 inscrições · Pix", evento: "ev-retiro" });

    // Contribuições do Rafael em 2026 (as que aparecem em Minhas contribuições).
    if (mes >= "2026-01") {
      lanc(`r${k}-d`, dia(18), "Dízimo", 15_000, "cat-dizimos", "cc-igreja", { contribuinte: "p-rafael", criadoPor: "p-rafael", criadoEm: momento(dia(18), "19:30") });
      if (mes >= "2026-02") lanc(`r${k}-o`, dia(11), "Oferta", 3_000, "cat-ofertas", "cc-igreja", { detalhe: "Culto de domingo", contribuinte: "p-rafael", criadoPor: "p-rafael", criadoEm: momento(dia(11), "19:05") });
      if (mes === "2026-06") lanc(`r${k}-m`, dia(13), "Missões", 2_000, "cat-campanhas", "cc-missoes", { detalhe: "Campanha oficial", contribuinte: "p-rafael", criadoPor: "p-rafael", criadoEm: momento(dia(13), "12:00") });
    }

    const entradasMes = lancamentos.filter((l) => l.data.startsWith(mes) && l.tipo === "entrada").reduce((s, l) => s + l.valor, 0);
    const pessoal = 1_480_000;
    const missoes = 640_000;
    const acao = v(280_000, 80_000);
    const lideranca = v(150_000, 60_000);
    const eventosSaida = mes === "2026-10" ? 520_000 : 0;
    const templo = entradasMes - (resultados[mes] ?? 0) - pessoal - missoes - acao - lideranca - eventosSaida;
    lanc(`h${k}-11`, dia(5), "Folha de pagamento e encargos", pessoal, "cat-pessoal", "cc-pessoal");
    lanc(`h${k}-12`, dia(6), "Sustento missionário e ofertas", missoes, "cat-missoes", "cc-missoes");
    lanc(`h${k}-13`, dia(10), "Despesas do templo", templo, "cat-consumo", "cc-templo", { detalhe: "Aluguel, contas e manutenção" });
    lanc(`h${k}-14`, dia(16), "Ação social", acao, "cat-acao", "cc-acao");
    lanc(`h${k}-15`, dia(18), "Ministérios e liderança", lideranca, "cat-ministerios", "cc-lideranca");
    if (eventosSaida) lanc(`h${k}-16`, dia(18), "Retiro de líderes", eventosSaida, "cat-eventos-out", "cc-eventos", { evento: "ev-retiro" });
    if (mes === "2026-10") lanc("h202610-17", "2026-10-08", "Pulseiras e crachás", 30_000, "cat-eventos-out", "cc-acampamento", { evento: "ev-acampamento", rubrica: "Material" });
    for (const [origem, descricao] of [["conta-pix", "Transferência do Pix para o banco"], ["conta-caixa", "Depósito do caixa no banco"]] as const) {
      const liquido = movimentoNoMes(origem, mes);
      if (liquido > 0) lanc(`h${k}-t${origem === "conta-pix" ? 1 : 2}`, dia(28), descricao, liquido, null, null, { tipo: "transferencia", conta: origem, destino: "conta-banco", situacao: "conciliado" });
    }
  }
  // O pulseiras entra no centro do acampamento: sai do templo para o resultado de outubro continuar o mesmo.
  const temploOut = lancamentos.find((l) => l.id === "h202610-13");
  if (temploOut) temploOut.valor -= 30_000;

  // Transferências de novembro: o Pix e o caixa ficam com R$ 5.920 e R$ 1.250 hoje.
  const caixaNov = movimentoNoMes("conta-caixa", MES_DEMO);
  lanc("l-t01", "2026-11-10", "Depósito do caixa no banco", 600_000, null, null, { tipo: "transferencia", conta: "conta-caixa", destino: "conta-banco", situacao: "conciliado", forma: "dinheiro" });
  lanc("l-t03", "2026-11-17", "Depósito do caixa no banco", caixaNov - 600_000 - 125_000, null, null, { tipo: "transferencia", conta: "conta-caixa", destino: "conta-banco", situacao: "conciliado", forma: "dinheiro" });
  lanc("l-t02", "2026-11-17", "Transferência do Pix para o banco", movimentoNoMes("conta-pix", MES_DEMO) - 592_000, null, null, { tipo: "transferencia", conta: "conta-pix", destino: "conta-banco", situacao: "conciliado" });

  // Saldo inicial de cada conta para fechar com os saldos de hoje: banco 24.310, Pix 5.920, caixa 1.250.
  const alvo: Record<Id, number> = { "conta-banco": 2_431_000, "conta-pix": 592_000, "conta-caixa": 125_000 };
  for (const s of saldos(contas, lancamentos, HOJE_DEMO)) s.conta.saldoInicial = (alvo[s.conta.id] ?? 0) - s.saldo;

  for (const x of pessoas) if (x.id === "p-rafael" || x.id === "p-anaclara") x.familiaId = "fam-souza";
  const contasFixas: ContaFixa[] = [
    { id: "cf-aluguel", descricao: "Aluguel do salão anexo", detalhe: null, dia: 20, inicio: "2026-11-20", fim: null, categoriaId: "cat-aluguel", centroId: "cc-templo", contaId: "conta-banco", forma: "boleto", valores: [{ aPartir: "2026-11-20", valor: 480_000 }], valorAprovado: 480_000, aprovadoPorId: "p-marcos", criadoPorId: "p-ana" },
    { id: "cf-internet", descricao: "Internet do templo", detalhe: null, dia: 22, inicio: "2026-11-22", fim: null, categoriaId: "cat-consumo", centroId: "cc-templo", contaId: "conta-banco", forma: "boleto", valores: [{ aPartir: "2026-11-22", valor: 18_990 }], valorAprovado: 18_990, aprovadoPorId: "p-ana", criadoPorId: "p-helena" },
  ];
  for (const cf of contasFixas) {
    const l = lancamentos.find((x) => x.descricao === cf.descricao && x.data === cf.inicio);
    if (l) Object.assign(l, { contaFixaId: cf.id, competencia: cf.inicio.slice(0, 7), vencimento: cf.inicio });
  }

  const orcamentos: Orcamento[] = [
    ["cat-pessoal", 1_500_000], ["cat-aluguel", 480_000], ["cat-consumo", 300_000], ["cat-manutencao", 400_000],
    ["cat-servicos", 200_000], ["cat-impostos", 160_000], ["cat-missoes", 650_000], ["cat-acao", 350_000],
    ["cat-eventos-out", 600_000], ["cat-ministerios", 200_000], ["cat-material", 250_000],
  ].map(([categoriaId, previsto]) => ({ mes: MES_DEMO, categoriaId: categoriaId as string, previsto: previsto as number }));

  // ---------------------------------------------------------------- eventos
  const perguntasAcampamento = [
    { id: "camiseta", rotulo: "Tamanho da camiseta", tipo: "lista" as const, opcoes: ["P", "M", "G", "GG"] },
    { id: "alergia", rotulo: "Alergia ou restrição alimentar", tipo: "texto" as const, sensivel: true },
  ];
  const ev = (e: Partial<Evento> & Pick<Evento, "id" | "titulo" | "publico" | "inicio" | "fim" | "situacao">): Evento => ({
    igrejaId: IGREJA_ID, descricao: "", local: "Templo da Videira Goianira", endereco: null, observacaoChegada: null,
    idadeMin: null, idadeMax: null, vagas: null, inscricoesAte: null, exigeInscricao: true, mostrarNaAgenda: true,
    centroId: "cc-eventos", listaEspera: false, aceitaPix: true, aceitaCartao: false, perguntas: [], lotes: [], orcamento: [],
    presentesContados: null, ...e,
  });

  const eventos: Evento[] = [
    ev({
      id: "ev-acampamento", titulo: "Acampamento de Jovens", publico: "Jovens", situacao: "publicado",
      inicio: "2027-02-13T19:00:00-03:00", fim: "2027-02-15T16:00:00-03:00",
      descricao: "Três dias de louvor, palavra e comunhão. Leve roupa de cama, Bíblia e garrafa de água.",
      local: "Chácara em Goianira", endereco: "Rodovia GO-070, km 12 · Goianira", observacaoChegada: "Ônibus sai do templo às 18h",
      idadeMin: 15, idadeMax: 29, vagas: 120, inscricoesAte: "2027-02-10", centroId: "cc-acampamento", aceitaCartao: true, listaEspera: true,
      perguntas: perguntasAcampamento,
      lotes: [
        { id: "lote-acamp-1", nome: "1º lote", preco: 18_000, valeAte: "2026-12-20" },
        { id: "lote-acamp-2", nome: "2º lote", preco: 22_000, valeAte: "2027-02-10" },
      ],
      orcamento: [
        { categoria: "Local", previsto: 600_000 }, { categoria: "Alimentação", previsto: 540_000 }, { categoria: "Transporte", previsto: 240_000 },
        { categoria: "Material", previsto: 90_000 }, { categoria: "Som e mídia", previsto: 80_000 },
      ],
    }),
    ev({ id: "ev-batismo", titulo: "Batismo nas águas", publico: "Toda a igreja", situacao: "publicado", inicio: "2026-11-29T09:00:00-03:00", fim: "2026-11-29T12:00:00-03:00", descricao: "Para quem já fez a trilha de batismo. Traga roupa clara e uma muda de roupa.", vagas: 40, inscricoesAte: "2026-11-26" }),
    ev({ id: "ev-casais", titulo: "Encontro de Casais", publico: "Casais", situacao: "publicado", inicio: "2027-03-07T19:00:00-03:00", fim: "2027-03-07T22:30:00-03:00", descricao: "Uma noite para o casal: jantar, palavra e conversa.", vagas: 60, inscricoesAte: "2027-03-01", lotes: [{ id: "lote-casais-1", nome: "Casal", preco: 12_000, valeAte: "2027-03-01" }] }),
    ev({ id: "ev-mulheres", titulo: "Conferência de Mulheres", publico: "Mulheres", situacao: "rascunho", inicio: "2027-04-18T09:00:00-03:00", fim: "2027-04-18T17:00:00-03:00", descricao: "", mostrarNaAgenda: false, vagas: 150, lotes: [{ id: "lote-mulheres-1", nome: "1º lote", preco: 6_000, valeAte: "2027-03-31" }] }),
    ev({ id: "ev-louvor", titulo: "Noite de louvor", publico: "Toda a igreja", situacao: "encerrado", inicio: "2026-11-01T19:00:00-03:00", fim: "2026-11-01T21:30:00-03:00", descricao: "Uma noite inteira de louvor.", exigeInscricao: false, presentesContados: 210 }),
    ev({ id: "ev-retiro", titulo: "Retiro de líderes", publico: "Liderança", situacao: "encerrado", inicio: "2026-10-18T08:00:00-03:00", fim: "2026-10-18T18:00:00-03:00", descricao: "Um dia de alinhamento e oração com a liderança.", vagas: 50, lotes: [{ id: "lote-retiro-1", nome: "Único", preco: 15_000, valeAte: "2026-10-15" }] }),
  ];

  const inscricoes: Inscricao[] = [];
  const codigo = (n: number) => {
    const alfa = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    const s = sorteador(n * 7919);
    const x = () => alfa[Math.floor(s() * alfa.length)];
    return `VG-${x()}${x()}${x()}${x()}-${x()}${x()}`;
  };
  const idadeEm = (nascimento: string | null) => (nascimento ? 2026 - Number(nascimento.slice(0, 4)) - (nascimento.slice(5) > "11-18" ? 1 : 0) : null);
  const inscrever = (eventoId: Id, p: Pessoa, o: Partial<Inscricao> = {}) => {
    const n = inscricoes.length + 1;
    inscricoes.push({
      id: `ins-${String(n).padStart(3, "0")}`, eventoId, pessoaId: p.id, nome: p.nome, idade: idadeEm(p.nascimento),
      valor: 0, situacao: "confirmada", autorizacao: "nao_precisa", autorizadoPor: null, respostas: {}, codigo: codigo(n),
      checkInEm: null, criadoEm: "2026-10-20T20:00:00-03:00", pagoEm: null, ...o,
    });
  };
  const porId = (id: Id) => pessoas.find((x) => x.id === id) as Pessoa;
  const camisetas = ["P", "M", "G", "GG"];
  const jovensBase = ["p-rafael", "p-anaclara", "p-bruno", "p-carla", "p-daniel", "p-eduarda", "p-felipe"].map(porId);
  const acampantes = [...jovensBase, ...jovens].slice(0, 82);
  const aguardando = new Set(["p-carla", ...acampantes.slice(-5).map((x) => x.id)]);
  acampantes.forEach((p, i) => {
    const menor = (idadeEm(p.nascimento) ?? 18) < 18;
    const espera = aguardando.has(p.id);
    inscrever("ev-acampamento", p, {
      valor: 18_000,
      situacao: espera ? "aguardando_pagamento" : "confirmada",
      autorizacao: menor ? (p.id === "p-carla" ? "pendente" : "autorizada") : "nao_precisa",
      autorizadoPor: menor && p.id !== "p-carla" ? (i % 2 ? "Autorizada pelo pai" : "Autorizada pela mãe") : null,
      respostas: { camiseta: camisetas[i % 4] as string },
      pagoEm: espera ? null : momento(i < 43 ? "2026-10-08" : "2026-11-09", "20:00"),
      criadoEm: momento(i < 43 ? "2026-10-06" : "2026-11-08", "18:00"),
      ...(p.id === "p-rafael" ? { codigo: "VG-7Q4K-2M" } : {}),
    });
  });
  // Batismo (gratuito), casais (pagos) e retiro (encerrado, com check-in).
  [...jovens.slice(40, 56), ...adultos.slice(0, 15)].forEach((p) => inscrever("ev-batismo", p, { criadoEm: "2026-11-10T19:00:00-03:00" }));
  [...fruto.map(porId), ...adultos.slice(15, 35)].slice(0, 24).forEach((p) =>
    inscrever("ev-casais", p, { valor: 12_000, pagoEm: "2026-10-09T20:00:00-03:00", criadoEm: "2026-10-09T19:00:00-03:00" }));
  const lideres = pessoas.filter((x) => x.papeis.length > 0);
  [...lideres, ...adultos.slice(33, 70)].slice(0, 46).forEach((p, i) =>
    inscrever("ev-retiro", p, { valor: 15_000, pagoEm: "2026-10-02T20:00:00-03:00", criadoEm: "2026-09-25T19:00:00-03:00", checkInEm: i < 44 ? "2026-10-18T08:10:00-03:00" : null }));

  // ---------------------------------------------------------------- avisos e agenda
  const avisos: AvisoBase[] = [
    { id: "av-acampamento", imagem: "arte:acampamento", igrejaId: IGREJA_ID, tipo: "importante", titulo: "Inscrições do acampamento até 31/01", texto: "Restam 38 vagas para o Acampamento de Jovens, de 13 a 15 de fevereiro. Inscreva-se pelo app, em Agenda.", publico: "todos", celulaId: null, grupo: null, eventoId: "ev-acampamento", autorId: "p-marcos", autorNome: "Pr. Marcos Oliveira", origem: null, publicadoEm: "2026-11-18T19:10:00-03:00", lidoPor: [] },
    { id: "av-ceia", imagem: "arte:ceia", igrejaId: IGREJA_ID, tipo: "importante", titulo: "Culto de domingo às 18h30", texto: "Horário especial de Santa Ceia.", publico: "todos", celulaId: null, grupo: null, eventoId: null, autorId: "p-helena", autorNome: "Helena Costa", origem: "Secretaria da igreja", publicadoEm: "2026-11-17T11:00:00-03:00", lidoPor: [] },
    { id: "av-ramos", imagem: "arte:celula", igrejaId: IGREJA_ID, tipo: "informativo", titulo: "Célula Ramos nesta sexta", texto: "Encontro na casa da família Oliveira, às 20h. Traga um lanche para partilhar.", publico: "celula", celulaId: "cel-ramos", grupo: null, eventoId: null, autorId: "p-julia", autorNome: "Júlia Andrade", origem: null, publicadoEm: "2026-11-16T09:30:00-03:00", lidoPor: ["p-rafael", "p-ana"] },
    { id: "av-chuva", imagem: "arte:chuva", igrejaId: IGREJA_ID, tipo: "urgente", titulo: "Culto de quarta no salão anexo", texto: "Por causa da chuva, o culto de hoje será no salão anexo.", publico: "todos", celulaId: null, grupo: null, eventoId: null, autorId: "p-marcos", autorNome: "Pr. Marcos Oliveira", origem: null, publicadoEm: "2026-11-11T16:40:00-03:00", lidoPor: ["p-rafael", "p-ana", "p-helena"] },
  ];

  const agenda: ItemAgenda[] = [];
  for (let semana = -2; semana <= 6; semana++) {
    const quarta = somarDias("2026-11-18", semana * 7);
    const sexta = somarDias(quarta, 2);
    const domingo = somarDias(quarta, 4);
    agenda.push(
      { id: `cul-qua-${quarta}`, tipo: "culto", titulo: "Culto de quarta", inicio: momento(quarta, "19:30"), fim: momento(quarta, "21:00"), local: "Templo", observacao: null, eventoId: null },
      { id: `cel-${sexta}`, tipo: "celulas", titulo: "Células nas casas", inicio: momento(sexta, "20:00"), fim: null, local: "Em vários bairros", observacao: null, eventoId: null },
      { id: `cul-dom-${domingo}`, tipo: "culto", titulo: "Culto da família", inicio: momento(domingo, "18:30"), fim: momento(domingo, "20:30"), local: "Templo", observacao: domingo === "2026-11-22" ? "Santa Ceia" : null, eventoId: null },
    );
  }

  const marcadores: Record<Id, Marcador[]> = {
    "p-rafael": [
      { id: "m-1", referencia: "Salmos 23.1", texto: "O Senhor é o meu pastor; nada me faltará.", cor: "amarelo", criadoEm: "2026-11-10T07:00:00-03:00" },
      { id: "m-2", referencia: "João 15.5", texto: "Eu sou a videira, vós, os ramos.", cor: "verde", criadoEm: "2026-10-22T07:00:00-03:00" },
      { id: "m-3", referencia: "Filipenses 4.13", texto: "Tudo posso naquele que me fortalece.", cor: "azul", criadoEm: "2026-09-30T07:00:00-03:00" },
    ],
  };

  return {
    igreja, pessoas, preferencias, consentimentos, celulas, encontros, pedidosCelula: [], contas, categorias, centros,
    orcamentos, lancamentos, historico, eventos, inscricoes, avisos, agenda, marcadores, contasFixas,
    familias: [{ id: "fam-souza", responsavelId: "p-rafael" }],
  };
}

/** Trechos curtos da ARA para a demonstração. O texto completo vem da versão licenciada pelo servidor. */
export const TRECHOS_BIBLIA: Record<string, { titulo: string; subtitulo: string | null; versiculos: { numero: number; texto: string }[] }> = {
  "PSA.23": {
    titulo: "Salmo 23",
    subtitulo: "Salmo de Davi",
    versiculos: [
      { numero: 1, texto: "O Senhor é o meu pastor; nada me faltará." },
      { numero: 2, texto: "Ele me faz repousar em pastos verdejantes." },
    ],
  },
  "JHN.15": { titulo: "João 15", subtitulo: null, versiculos: [{ numero: 5, texto: "Eu sou a videira, vós, os ramos." }] },
  "PHP.4": { titulo: "Filipenses 4", subtitulo: null, versiculos: [{ numero: 13, texto: "Tudo posso naquele que me fortalece." }] },
};

export const PESSOAS_DE_EXEMPLO = [
  { id: "p-rafael", nome: "Rafael Souza", descricao: "Membro da Célula Ramos" },
  { id: "p-marcos", nome: "Pr. Marcos Oliveira", descricao: "Pastor e líder da Célula Raiz" },
  { id: "p-ana", nome: "Ana Lima", descricao: "Tesouraria" },
  { id: "p-helena", nome: "Helena Costa", descricao: "Secretaria" },
  { id: "p-bruno", nome: "Bruno Lima", descricao: "Equipe de eventos" },
];
