import { describe, expect, test } from "bun:test";
import { dividirParcelas, porExtenso,
  CODIGO_DEMO, HOJE_DEMO, MES_DEMO, RepositorioDemo, crc16, criarExemplo, dataPorExtenso, diaEHora, doMes, hora, iniciais, intervalo,
  lerPix, lerReais, mascararReais, mascararTelefone, normalizarTelefone, pixCopiaECola, pixValido, podeAprovar, quando, reais,
  reaisComSinal, saldos, telefone, telefoneMascarado, totais, LIVROS, capituloVizinho, lerReferencia, referenciaHumana, tituloDoCapitulo,
} from "../src";

const R = (v: string) => v.replace(/ /g, " ").replace(/−/g, "-");

describe("formato", () => {
  test("dinheiro", () => {
    expect(R(reais(189_000))).toBe("R$ 1.890,00");
    expect(R(reais(18_650))).toBe("R$ 186,50");
    expect(R(reaisComSinal(348_000, "entrada"))).toBe("+ R$ 3.480,00");
    expect(R(reaisComSinal(112_640, "saida"))).toBe("- R$ 1.126,40");
    expect(lerReais("R$ 1.890,00")).toBe(189_000);
    expect(lerReais("186,4")).toBe(18_640);
    expect(lerReais("1.890")).toBe(189_000);
    expect(mascararReais("18640").valor).toBe(18_640);
  });

  test("datas no fuso da igreja", () => {
    expect(dataPorExtenso("2026-11-18")).toBe("Quarta-feira, 18 de novembro");
    expect(hora("2026-11-18T19:30:00-03:00")).toBe("19h30");
    expect(hora("2026-11-20T23:00:00Z")).toBe("20h");
    expect(diaEHora("2026-11-20T20:00:00-03:00")).toBe("Sexta, 20h");
    expect(intervalo("2027-02-13T19:00:00-03:00", "2027-02-15T16:00:00-03:00")).toBe("13 a 15 de fevereiro");
    expect(quando("2026-11-18T19:10:00-03:00", "2026-11-18T19:42:00-03:00")).toBe("agora");
    expect(quando("2026-11-17T11:00:00-03:00", "2026-11-18T19:42:00-03:00")).toBe("ontem");
    expect(quando("2026-11-16T09:30:00-03:00", "2026-11-18T19:42:00-03:00")).toBe("há 2 dias");
  });

  test("telefone e nomes", () => {
    expect(normalizarTelefone("(62) 9 9999-7735")).toBe("5562999997735");
    expect(telefone("5562999997735")).toBe("(62) 9 9999-7735");
    expect(telefoneMascarado("5562998124410")).toBe("(62) 9 ••••-4410");
    expect(mascararTelefone("62999997735")).toBe("(62) 9 9999-7735");
    expect(iniciais("Pr. Marcos Oliveira")).toBe("MO");
    expect(iniciais("Ana Beatriz Rocha")).toBe("AR");
  });
});

describe("Pix copia e cola", () => {
  test("CRC16 confere com o valor de referência", () => {
    expect(crc16("123456789")).toBe("29B1");
  });

  test("código traz a chave, o valor e o recebedor", () => {
    const codigo = pixCopiaECola({ chave: "financeiro@videiragoianira.org.br", nomeRecebedor: "Igreja Videira Goiânira", cidade: "Goianira", valor: 15_000, txid: "VG123" });
    expect(pixValido(codigo)).toBe(true);
    const c = lerPix(codigo);
    expect(c["54"]).toBe("150.00");
    expect(c["59"]).toBe("IGREJA VIDEIRA GOIANIRA");
    expect(c["58"]).toBe("BR");
    expect(c["26"]).toContain("br.gov.bcb.pix");
    expect(pixValido(`${codigo.slice(0, -1)}0`)).toBe(codigo.endsWith("0"));
  });
});

describe("dados de exemplo fecham com as telas", () => {
  const base = criarExemplo();
  const nov = doMes(base.lancamentos, MES_DEMO);

  test("tesouraria de novembro", () => {
    const t = totais(nov);
    expect(t.entradas).toBe(4_892_000);
    expect(t.saidas).toBe(4_231_000);
    expect(t.resultado).toBe(661_000);
  });

  test("saldos das contas hoje", () => {
    const s = Object.fromEntries(saldos(base.contas, base.lancamentos, HOJE_DEMO).map((x) => [x.conta.id, x.saldo]));
    expect(s["conta-banco"]).toBe(2_431_000);
    expect(s["conta-pix"]).toBe(592_000);
    expect(s["conta-caixa"]).toBe(125_000);
    for (const c of base.contas) expect(c.saldoInicial).toBeGreaterThanOrEqual(0);
  });

  test("três despesas esperando aprovação, R$ 2.340,00", () => {
    const pendentes = base.lancamentos.filter((l) => l.situacao === "para_aprovar");
    expect(pendentes.length).toBe(3);
    expect(pendentes.reduce((s, l) => s + l.valor, 0)).toBe(234_000);
  });

  test("acampamento: 82 de 120, 6 aguardando, Rafael com o ingresso VG-7Q4K-2M", () => {
    const ins = base.inscricoes.filter((i) => i.eventoId === "ev-acampamento");
    expect(ins.length).toBe(82);
    expect(ins.filter((i) => i.situacao === "aguardando_pagamento").length).toBe(6);
    expect(ins.find((i) => i.pessoaId === "p-rafael")?.codigo).toBe("VG-7Q4K-2M");
  });

  test("contribuições do Rafael em 2026: R$ 1.990,00 em 23", () => {
    const r = base.lancamentos.filter((l) => l.contribuinteId === "p-rafael" && l.data.startsWith("2026"));
    expect(r.length).toBe(23);
    expect(r.reduce((s, l) => s + l.valor, 0)).toBe(199_000);
  });
});

describe("regras", () => {
  const ana = { id: "p-ana", papeis: ["tesouraria" as const] };
  const marcos = { id: "p-marcos", papeis: ["pastor" as const] };
  const cadeiras = { situacao: "para_aprovar" as const, criadoPorId: "p-ana", valor: 189_000, tipo: "saida" as const };

  test("quem lança não aprova", () => {
    expect(podeAprovar(ana, cadeiras).pode).toBe(false);
  });
  test("acima de R$ 1.000,00 só pastor", () => {
    expect(podeAprovar({ id: "p-x", papeis: ["tesouraria"] }, cadeiras).pode).toBe(false);
    expect(podeAprovar(marcos, cadeiras).pode).toBe(true);
  });
  test("abaixo, a tesouraria aprova o que outra pessoa lançou", () => {
    expect(podeAprovar(ana, { ...cadeiras, criadoPorId: "p-thiago", valor: 28_000 }).pode).toBe(true);
  });
});

describe("contas, família e recibo", () => {
  const conta = { tipo: "saida" as const, valor: 0, data: "2026-11-30", descricao: "Teste", contaId: "conta-banco", categoriaId: "cat-manutencao", centroId: "cc-templo" };

  test("parcelas somam o total e respeitam o fim do mês", () => {
    const p = dividirParcelas(100_000, 3, "2026-12-31");
    expect(p.map((x) => x.valor)).toEqual([33_334, 33_333, 33_333]);
    expect(p.map((x) => x.vencimento)).toEqual(["2026-12-31", "2027-01-31", "2027-02-28"]);
  });

  test("parcelar não escapa do pastor; uma aprovação vale para todas; pagar desconta do saldo", async () => {
    const repo = new RepositorioDemo({ pessoaInicial: "p-ana" });
    const [primeira] = await repo.lancarParcelado({ ...conta, valor: 120_000, data: "2026-11-18" }, 3);
    const id = primeira?.id ?? "";
    expect(repo.marcarPaga(id, { data: "2026-11-18" })).rejects.toThrow(/espera aprovação/);
    await repo.entrarComo("p-marcos");
    const pendente = (await repo.despesasParaAprovar()).filter((d) => d.lancamento.serieId);
    expect(pendente.map((d) => d.lancamento.valor)).toEqual([120_000]);
    await repo.aprovar(id);
    await repo.entrarComo("p-ana");
    expect((await repo.contasAPagar()).filter((l) => l.serieId && l.situacao === "aprovado").length).toBe(3);
    const banco = async () => (await repo.resumoTesouraria(MES_DEMO)).saldos.find((s) => s.conta.id === "conta-banco")?.saldo ?? 0;
    const antes = await banco();
    await repo.marcarPaga(id, { data: "2026-11-18" });
    expect(await banco()).toBe(antes - 40_000);
    await repo.reabrirConta(id);
    expect(await banco()).toBe(antes);
  });

  test("aluguel vem todo mês; o aumento não mexe no que passou", async () => {
    const repo = new RepositorioDemo({ pessoaInicial: "p-ana" });
    const aluguel = async () => (await repo.contasAPagar()).filter((l) => l.contaFixaId === "cf-aluguel");
    expect((await aluguel()).map((l) => l.data)).toEqual(["2026-11-20", "2026-12-20"]);
    await repo.reajustarContaFixa("cf-aluguel", 520_000, "2026-12-01");
    expect((await aluguel()).map((l) => [l.valor, l.situacao])).toEqual([[480_000, "aprovado"], [520_000, "para_aprovar"]]);
    await repo.encerrarContaFixa("cf-aluguel", "2026-11-30");
    expect((await aluguel()).length).toBe(1);
  });

  test("dízimo da família: um valor só, com recibo para quem fez e para o familiar", async () => {
    const repo = new RepositorioDemo({ pessoaInicial: "p-rafael" });
    const { lancamento: l } = await repo.contribuir({ categoria: "dizimo", valor: 5_000, emFamilia: true });
    expect(repo.recibo(l.id)).rejects.toThrow(/confirmado/);
    await repo.simularPixPago(l.id);
    await repo.entrarComo("p-anaclara");
    expect((await repo.minhasContribuicoes(2026)).map((x) => x.valor)).toEqual([5_000]);
    const r = await repo.recibo(l.id);
    expect([r.contribuinte, r.familiares, r.valor, r.extenso]).toEqual(["Rafael Souza", ["Ana Clara Souza"], 5_000, "cinquenta reais"]);
    await repo.entrarComo("p-carla");
    expect(repo.recibo(l.id)).rejects.toThrow(/não encontrada/);
  });

  test("todo dízimo lançado tem uma pessoa", async () => {
    const repo = new RepositorioDemo({ pessoaInicial: "p-ana" });
    const d = { tipo: "entrada" as const, valor: 5_000, data: "2026-11-18", descricao: "Dízimo", categoriaId: "cat-dizimos", contaId: "conta-caixa" };
    expect(repo.salvarLancamento(null, d)).rejects.toThrow(/Todo dízimo/);
    expect((await repo.salvarLancamento(null, { ...d, contribuinteId: "p-rafael" })).contribuinteId).toBe("p-rafael");
  });

  test("valor por extenso", () => {
    expect([100, 101, 125_050, 110_000, 200_100, 10_000, 100_000_000].map(porExtenso)).toEqual([
      "um real", "um real e um centavo", "mil duzentos e cinquenta reais e cinquenta centavos", "mil e cem reais", "dois mil e um reais", "cem reais", "um milhão de reais",
    ]);
  });
});

describe("fonte de demonstração", () => {
  test("entrar pelo celular, contribuir e ver o Pix confirmado", async () => {
    const repo = new RepositorioDemo();
    await repo.enviarCodigo("(62) 9 9999-7735", "whatsapp");
    expect(repo.confirmarCodigo("(62) 9 9999-7735", "000000")).rejects.toThrow();
    const r = await repo.confirmarCodigo("(62) 9 9999-7735", CODIGO_DEMO);
    expect(r.precisaConsentimento).toBe(false);
    expect((await repo.sessao())?.pessoa.nome).toBe("Rafael Souza");
    const c = await repo.contribuir({ categoria: "dizimo", valor: 15_000 });
    expect(c.lancamento.situacao).toBe("aguardando_pagamento");
    expect(pixValido(c.pixCopiaECola)).toBe(true);
    await repo.simularPixPago(c.lancamento.id);
    expect((await repo.contribuicao(c.lancamento.id)).lancamento.situacao).toBe("conciliado");
  });

  test("membro não vê a tesouraria; o pastor aprova as cadeiras", async () => {
    const repo = new RepositorioDemo({ pessoaInicial: "p-rafael" });
    expect(repo.resumoTesouraria(MES_DEMO)).rejects.toThrow();
    await repo.entrarComo("p-ana");
    expect(repo.aprovar("l-p01")).rejects.toThrow(/Quem lança não aprova/);
    await repo.entrarComo("p-marcos");
    const resumo = await repo.resumoTesouraria(MES_DEMO);
    expect(resumo.paraAprovar.queEuPossoAprovar).toBe(3);
    await repo.aprovar("l-p01");
    const depois = await repo.resumoTesouraria(MES_DEMO);
    expect(depois.saidas).toBe(4_231_000 + 189_000);
  });

  test("estorno não apaga: cria o lançamento contrário", async () => {
    const repo = new RepositorioDemo({ pessoaInicial: "p-ana" });
    const antes = await repo.resumoTesouraria(MES_DEMO);
    await repo.estornar("l-s09", "Valor lançado errado");
    const depois = await repo.resumoTesouraria(MES_DEMO);
    expect(depois.saidas).toBe(antes.saidas - 64_000);
    expect(repo.estornar("l-s09", "de novo")).rejects.toThrow(/já foi estornado/);
  });

  test("chamada da Raiz: Bruna com três faltas seguidas e João Pedro visitante", async () => {
    const repo = new RepositorioDemo({ pessoaInicial: "p-marcos" });
    const { itens } = await repo.chamada("cel-raiz");
    expect(itens.find((i) => i.nome === "Bruna Duarte")?.faltasSeguidas).toBe(3);
    expect(itens.find((i) => i.visitante)?.nome).toBe("João Pedro");
    expect(itens.filter((i) => !i.visitante).length).toBe(14);
  });

  test("aviso urgente só sai de pastor", async () => {
    const repo = new RepositorioDemo({ pessoaInicial: "p-helena" });
    expect(repo.enviarAviso({ tipo: "urgente", titulo: "Teste", texto: "Teste", publico: "todos" })).rejects.toThrow(/pastores/);
    const a = await repo.enviarAviso({ tipo: "importante", titulo: "Teste", texto: "Teste", publico: "todos" });
    expect(a.tipo).toBe("importante");
  });
});

test("todo ingresso tem código único", () => {
  const base = criarExemplo();
  const codigos = base.inscricoes.map((i) => i.codigo);
  expect(codigos.every((c) => /^VG-[A-Z0-9]{4}-[A-Z0-9]{2}$/.test(c))).toBe(true);
  expect(new Set(codigos).size).toBe(codigos.length);
});

describe("Bíblia", () => {
  test("66 livros e 1.189 capítulos", () => {
    expect(LIVROS.length).toBe(66);
    expect(LIVROS.reduce((s, l) => s + l.capitulos, 0)).toBe(1189);
  });

  test("títulos, vizinhos e referências escritas por gente", () => {
    expect(tituloDoCapitulo("PSA.23")).toBe("Salmo 23");
    expect(tituloDoCapitulo("1CO.13")).toBe("1 Coríntios 13");
    expect(capituloVizinho("MAL.4", 1)).toBe("MAT.1");
    expect(capituloVizinho("GEN.1", -1)).toBeNull();
    expect(capituloVizinho("REV.22", 1)).toBeNull();
    expect(lerReferencia("Salmos 23.1")).toEqual({ capitulo: "PSA.23", versiculo: 1 });
    expect(lerReferencia("Jo 3:16")).toEqual({ capitulo: "JHN.3", versiculo: 16 });
    expect(lerReferencia("Jó 1")).toEqual({ capitulo: "JOB.1", versiculo: null });
    expect(lerReferencia("1 coríntios 13")).toEqual({ capitulo: "1CO.13", versiculo: null });
    expect(lerReferencia("Filipenses 4.13")).toEqual({ capitulo: "PHP.4", versiculo: 13 });
    expect(lerReferencia("ex 20")).toEqual({ capitulo: "EXO.20", versiculo: null });
    expect(lerReferencia("Salmos 151")).toBeNull();
    expect(referenciaHumana("PSA.23", 1)).toBe("Salmos 23.1");
  });

  test("capítulo sem texto na demonstração vem com título certo e aviso", async () => {
    const repo = new RepositorioDemo({ pessoaInicial: "p-rafael" });
    const c = await repo.capitulo("GEN.1");
    expect(c.titulo).toBe("Gênesis 1");
    expect(c.versiculos.length).toBe(0);
    expect(c.aviso).toBeTruthy();
    expect(repo.capitulo("XYZ.1")).rejects.toThrow(/não encontrado/);
  });
});

test("pagamento da inscrição: a equipe confirma, o membro não", async () => {
  const equipe = new RepositorioDemo({ pessoaInicial: "p-bruno" });
  const pendente = (await equipe.inscricoes("ev-acampamento")).find((i) => i.situacao === "aguardando_pagamento");
  expect(pendente).toBeTruthy();
  await equipe.confirmarPagamentoInscricao(pendente!.id);
  const depois = (await equipe.inscricoes("ev-acampamento")).find((i) => i.id === pendente!.id);
  expect(depois?.situacao).toBe("confirmada");
  expect(depois?.pagoEm).toBeTruthy();
  expect(equipe.confirmarPagamentoInscricao(pendente!.id)).rejects.toThrow(/não está aguardando/);
  const membro = new RepositorioDemo({ pessoaInicial: "p-rafael" });
  expect(membro.confirmarPagamentoInscricao(pendente!.id)).rejects.toThrow(/Só a tesouraria/);
});
