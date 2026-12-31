import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  NOME_PAPEL, cuidaDePessoas, dataISO, diasEntre, iniciais, mascararTelefone, plural, telefone, telefoneMascarado,
  type DadosPessoa, type Papel, type Pessoa, type SituacaoPessoa,
} from "@videira/dados";
import { Plus, Search, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { Aviso, Avatar, Botao, Cabecalho, CaixaErro, Campo, Carregando, Chips, Entrada, Folha, Kpi, Paginacao, Selecao, Selo, Tabela, Vazio, td, th } from "@/componentes/ui";
import { PessoaBusca } from "@/componentes/PessoaBusca";
import { mensagem, useRecarregar, useRepo } from "@/lib/consultas";
import { useSessao } from "@/lib/sessao";
import { cn } from "@/lib/utils";

interface Busca {
  situacao?: SituacaoPessoa;
  busca?: string;
  pagina?: number;
  id?: string;
  novo?: boolean;
}

export const Route = createFileRoute("/_painel/membros")({
  validateSearch: (s: Record<string, unknown>): Busca => ({
    situacao: ["membro", "frequentador", "visitante", "inativo"].includes(String(s.situacao)) ? (s.situacao as SituacaoPessoa) : undefined,
    busca: typeof s.busca === "string" ? s.busca : undefined,
    pagina: typeof s.pagina === "number" ? s.pagina : undefined,
    id: typeof s.id === "string" ? s.id : undefined,
    novo: s.novo === true || s.novo === "true" ? true : undefined,
  }),
  component: Membros,
});

const NOME_SITUACAO: Record<SituacaoPessoa, string> = { membro: "Membro", frequentador: "Frequentador", visitante: "Visitante", inativo: "Inativo" };
const ETAPAS = ["Primeira visita", "Integração", "Batismo", "Membro", "Liderança"];

function haQuanto(momento: string | null, agora: string) {
  if (!momento) return "—";
  const dias = diasEntre(dataISO(momento), dataISO(agora));
  if (dias <= 0) return "Hoje";
  if (dias === 1) return "Ontem";
  if (dias < 7) return `Há ${dias} dias`;
  if (dias < 30) return `Há ${plural(Math.round(dias / 7), "semana", "semanas")}`;
  return `Há ${plural(Math.round(dias / 30), "mês", "meses")}`;
}

function Membros() {
  const repo = useRepo();
  const busca = Route.useSearch();
  const navegar = useNavigate({ from: "/membros" });
  const { sessao } = useSessao();
  const [texto, setTexto] = useState(busca.busca ?? "");
  const mudar = (novo: Partial<Busca>) => void navegar({ search: (a: Busca) => ({ ...a, pagina: undefined, ...novo }) });

  useEffect(() => {
    const t = setTimeout(() => {
      if ((busca.busca ?? "") !== texto) mudar({ busca: texto || undefined });
    }, 350);
    return () => clearTimeout(t);
    // biome-ignore lint/correctness/useExhaustiveDependencies: só reage ao que se digita
  }, [texto]);

  const filtro = { situacao: busca.situacao, busca: busca.busca, pagina: busca.pagina ?? 1, porPagina: 20 };
  const lista = useQuery({ queryKey: ["pessoas", filtro], queryFn: () => repo.pessoas(filtro) });
  const contagem = useQuery({ queryKey: ["contagem-pessoas"], queryFn: () => repo.contagemPessoas() });
  const visitantes = busca.situacao === "visitante";
  const podeEditar = sessao ? cuidaDePessoas(sessao.pessoa) : false;
  const recarregar = useRecarregar();
  const contato = useMutation({ mutationFn: (id: string) => repo.marcarContato(id), onSuccess: () => void recarregar() });

  return (
    <div className="flex flex-col gap-6">
      <Cabecalho
        titulo={visitantes ? "Visitantes" : "Membros"}
        subtitulo={`Cadastro da ${sessao?.igreja.nomeCurto ?? "igreja"}${repo.modo === "demo" ? " · dados de exemplo" : ""}`}
        acoes={podeEditar ? (
          <>
            <Botao disabled title="Em breve: importar uma planilha do cadastro antigo"><Upload className="size-4" aria-hidden />Importar planilha</Botao>
            <Botao variante="primaria" onClick={() => mudar({ novo: true, id: undefined })}><Plus className="size-4" aria-hidden />Novo cadastro</Botao>
          </>
        ) : null}
      />

      {contagem.data ? (
        <div className="flex flex-wrap gap-4">
          <Kpi rotulo="Pessoas no cadastro" valor={contagem.data.total} />
          <Kpi rotulo="Membros" valor={contagem.data.membros} />
          <Kpi rotulo="Frequentadores" valor={contagem.data.frequentadores} />
          <Kpi rotulo="Visitantes nos últimos 90 dias" valor={contagem.data.visitantes90Dias} />
        </div>
      ) : null}

      <section className="cartao flex flex-col gap-4 p-5" aria-label="Lista de pessoas">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-[1_1_300px]">
            <label htmlFor="busca-pessoa" className="sr-only">Buscar pessoa</label>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-icone" aria-hidden />
            <Entrada id="busca-pessoa" type="search" placeholder="Buscar por nome ou celular" value={texto} onChange={(e) => setTexto(e.target.value)} className="rounded-full pl-9" />
          </div>
          <Chips
            rotulo="Situação"
            valor={busca.situacao ?? "todos"}
            aoMudar={(v) => mudar({ situacao: v === "todos" ? undefined : (v as SituacaoPessoa) })}
            opcoes={[{ valor: "todos", nome: "Todos" }, { valor: "membro", nome: "Membros" }, { valor: "frequentador", nome: "Frequentadores" }, { valor: "visitante", nome: "Visitantes" }]}
          />
          {contagem.data?.duplicados ? <Selo tom="info">{plural(contagem.data.duplicados, "cadastro duplicado", "cadastros duplicados")}</Selo> : null}
        </div>

        {lista.error ? <CaixaErro erro={lista.error} tentarDeNovo={() => void lista.refetch()} /> : null}
        {lista.isLoading ? <Carregando linhas={8} /> : lista.data?.itens.length ? (
          <>
            <Tabela rotulo="Pessoas">
              <thead>
                <tr>
                  <th className={th}>Pessoa</th>
                  <th className={th}>Situação</th>
                  <th className={th}>Célula</th>
                  <th className={th}>Etapa da trilha</th>
                  <th className={th}>Papel</th>
                  <th className={th}>{visitantes ? "Contato" : "Última presença"}</th>
                </tr>
              </thead>
              <tbody>
                {lista.data.itens.map(({ pessoa: p, celula }) => (
                  <tr key={p.id} className={cn("cursor-pointer hover:bg-superficie-2", busca.id === p.id && "bg-tint-suave")} onClick={() => mudar({ id: p.id, novo: undefined })}>
                    <td className={td}>
                      <span className="flex items-center gap-3">
                        <Avatar iniciais={iniciais(p.nome)} />
                        <span>
                          <button type="button" className="block text-left font-semibold" onClick={(e) => { e.stopPropagation(); mudar({ id: p.id, novo: undefined }); }}>{p.nome}</button>
                          <span className="numeros block text-[13px] text-texto-2">{telefoneMascarado(p.telefone)}</span>
                        </span>
                      </span>
                    </td>
                    <td className={td}>{NOME_SITUACAO[p.situacao]}</td>
                    <td className={td}>{celula ?? <span className="text-texto-2">Sem célula</span>}</td>
                    <td className={td}>{p.etapaTrilha ?? "—"}</td>
                    <td className={td}>{p.papeis.map((x) => NOME_PAPEL[x]).join(", ") || "—"}</td>
                    <td className={cn(td, "whitespace-nowrap")}>
                      {p.situacao === "visitante" ? (
                        p.contatadoEm ? <Selo tom="sucesso">Contato feito</Selo> : (
                          <Botao pequeno variante="tingida" onClick={(e) => { e.stopPropagation(); contato.mutate(p.id); }}>Marcar contato</Botao>
                        )
                      ) : haQuanto(p.ultimaPresenca, repo.agora())}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Tabela>
            <Paginacao pagina={lista.data.pagina} porPagina={lista.data.porPagina} total={lista.data.total} nome="pessoas" aoMudar={(pg) => void navegar({ search: (a: Busca) => ({ ...a, pagina: pg }) })} />
            <p className="text-[13px] text-texto-2">O celular aparece completo só na ficha, para a secretaria.</p>
          </>
        ) : <Vazio titulo="Ninguém encontrado" texto="Mude a busca ou o filtro." />}
      </section>

      <Ficha aberta={Boolean(busca.id || busca.novo)} id={busca.id ?? null} aoFechar={() => mudar({ id: undefined, novo: undefined })} podeEditar={podeEditar} />
    </div>
  );
}

function Ficha({ aberta, id, aoFechar, podeEditar }: { aberta: boolean; id: string | null; aoFechar: () => void; podeEditar: boolean }) {
  const repo = useRepo();
  const recarregar = useRecarregar();
  const { sessao } = useSessao();
  const celulas = useQuery({ queryKey: ["celulas"], queryFn: () => repo.celulas() });
  const pessoa = useQuery({
    queryKey: ["pessoa", id],
    queryFn: async () => (await repo.pessoas({ porPagina: 1000 })).itens.find((x) => x.pessoa.id === id)?.pessoa ?? null,
    enabled: Boolean(id),
  });
  const vazio: DadosPessoa = { nome: "", telefone: "", situacao: "frequentador", celulaId: null, etapaTrilha: "Integração", nascimento: null, bairro: null, papeis: [] };
  const [d, setD] = useState<DadosPessoa>(vazio);
  const [erro, setErro] = useState<string | null>(null);
  const p: Pessoa | null | undefined = id ? pessoa.data : null;
  const mudaPapeis = sessao?.pessoa.papeis.some((x) => x === "pastor" || x === "admin") ?? false;

  useEffect(() => {
    setErro(null);
    if (p) setD({ nome: p.nome, telefone: p.telefone ? telefone(p.telefone) : "", situacao: p.situacao, celulaId: p.celulaId, etapaTrilha: p.etapaTrilha, nascimento: p.nascimento, bairro: p.bairro, papeis: p.papeis });
    else if (!id) setD(vazio);
    // biome-ignore lint/correctness/useExhaustiveDependencies: recarrega quando muda a pessoa aberta
  }, [p?.id, id, aberta]);

  const salvar = useMutation({
    mutationFn: () => repo.salvarPessoa(id, { ...d, papeis: mudaPapeis ? d.papeis : undefined }),
    onSuccess: () => {
      void recarregar();
      aoFechar();
    },
    onError: (e) => setErro(mensagem(e)),
  });
  const set = (x: Partial<DadosPessoa>) => setD((v) => ({ ...v, ...x }));
  const PAPEIS: Papel[] = ["pastor", "secretaria", "tesouraria", "lider_celula", "equipe_evento", "comunicacao"];

  return (
    <Folha
      aberta={aberta}
      aoFechar={aoFechar}
      titulo={id ? (p?.nome ?? "Ficha") : "Novo cadastro"}
      descricao={p ? `${NOME_SITUACAO[p.situacao]}${p.temConta ? " · usa o app" : " · ainda sem conta no app"}` : "A pessoa entra no app com este celular."}
      rodape={podeEditar ? <Botao variante="primaria" onClick={() => salvar.mutate()} disabled={salvar.isPending}>{id ? "Salvar ficha" : "Cadastrar"}</Botao> : null}
    >
      {id && pessoa.isLoading ? <Carregando /> : (
        <fieldset disabled={!podeEditar} className="m-0 flex flex-col gap-4 border-0 p-0">
          <legend className="sr-only">Dados da pessoa</legend>
          <Campo rotulo="Nome">{(cid) => <Entrada id={cid} value={d.nome} onChange={(e) => set({ nome: e.target.value })} autoComplete="off" />}</Campo>
          <Campo rotulo="Celular (WhatsApp)">{(cid) => <Entrada id={cid} inputMode="tel" value={d.telefone ?? ""} onChange={(e) => set({ telefone: mascararTelefone(e.target.value) })} placeholder="(62) 9 0000-0000" />}</Campo>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Situação">
              {(cid) => (
                <Selecao id={cid} value={d.situacao} onChange={(e) => set({ situacao: e.target.value as SituacaoPessoa })}>
                  {(Object.keys(NOME_SITUACAO) as SituacaoPessoa[]).map((s) => <option key={s} value={s}>{NOME_SITUACAO[s]}</option>)}
                </Selecao>
              )}
            </Campo>
            <Campo rotulo="Etapa da trilha">
              {(cid) => (
                <Selecao id={cid} value={d.etapaTrilha ?? ""} onChange={(e) => set({ etapaTrilha: e.target.value || null })}>
                  <option value="">—</option>
                  {ETAPAS.map((x) => <option key={x} value={x}>{x}</option>)}
                </Selecao>
              )}
            </Campo>
          </div>
          <Campo rotulo="Célula">
            {(cid) => (
              <Selecao id={cid} value={d.celulaId ?? ""} onChange={(e) => set({ celulaId: e.target.value || null })}>
                <option value="">Sem célula</option>
                {celulas.data?.map((c) => <option key={c.id} value={c.id}>{c.nome} · {c.publico}</option>)}
              </Selecao>
            )}
          </Campo>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Nascimento">{(cid) => <Entrada id={cid} type="date" value={d.nascimento ?? ""} onChange={(e) => set({ nascimento: e.target.value || null })} />}</Campo>
            <Campo rotulo="Bairro">{(cid) => <Entrada id={cid} value={d.bairro ?? ""} onChange={(e) => set({ bairro: e.target.value || null })} />}</Campo>
          </div>
          {id && p ? <FamiliaDaFicha pessoa={p} podeEditar={podeEditar} /> : <p className="text-[13px] text-texto-2">Depois de cadastrar, abra a ficha para juntar a família.</p>}
          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0" disabled={!mudaPapeis || !podeEditar}>
            <legend className="mb-1 text-[13px] font-semibold text-texto-2">Papéis na liderança</legend>
            {PAPEIS.map((x) => (
              <label key={x} className="flex min-h-11 items-center gap-3 text-[15px]">
                <input type="checkbox" className="size-5 accent-[var(--fill-primary)]" checked={d.papeis?.includes(x) ?? false} onChange={(e) => set({ papeis: e.target.checked ? [...(d.papeis ?? []), x] : (d.papeis ?? []).filter((y) => y !== x) })} />
                {NOME_PAPEL[x]}
              </label>
            ))}
            {!mudaPapeis ? <p className="text-[13px] text-texto-2">Só pastores mudam papéis.</p> : null}
          </fieldset>
          {p?.situacao === "visitante" && !p.contatadoEm ? <Aviso tom="atencao">Esta pessoa ainda não recebeu contato. Mande as boas-vindas pelo WhatsApp e marque na lista.</Aviso> : null}
          {erro ? <CaixaErro erro={new Error(erro)} /> : null}
        </fieldset>
      )}
    </Folha>
  );
}

/** Família: um responsável e quem faz parte. É o que permite o dízimo da família. Cada mudança já grava. */
function FamiliaDaFicha({ pessoa, podeEditar }: { pessoa: Pessoa; podeEditar: boolean }) {
  const repo = useRepo();
  const recarregar = useRecarregar();
  const q = useQuery({ queryKey: ["familia", pessoa.id], queryFn: () => repo.familia(pessoa.id) });
  const [erro, setErro] = useState<string | null>(null);
  const salvar = useMutation({
    mutationFn: ({ responsavel, ids }: { responsavel: string; ids: string[] }) => repo.salvarFamilia(responsavel, ids),
    onSuccess: () => { setErro(null); void recarregar(); },
    onError: (e) => setErro(mensagem(e)),
  });
  const f = q.data;
  const responsavel = f?.responsavelId ?? pessoa.id;
  const ids = f?.pessoas.map((x) => x.id) ?? [pessoa.id];
  return (
    <section className="flex flex-col gap-2" aria-label="Família">
      <h3 className="text-[13px] font-semibold text-texto-2">Família</h3>
      {f ? (
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {f.pessoas.map((x) => (
            <li key={x.id} className="flex min-h-11 flex-wrap items-center gap-2 rounded-md bg-superficie-2 px-3 py-1 text-[15px]">
              <span className="flex-1">{x.nome}</span>
              {x.id === responsavel ? <Selo tom="sucesso">Responsável</Selo> : podeEditar ? (
                <>
                  <Botao pequeno onClick={() => salvar.mutate({ responsavel: x.id, ids })}>Tornar responsável</Botao>
                  <Botao pequeno onClick={() => salvar.mutate({ responsavel, ids: ids.filter((y) => y !== x.id) })}>Tirar</Botao>
                </>
              ) : null}
            </li>
          ))}
        </ul>
      ) : <p className="text-[15px] text-texto-2">Sem família cadastrada.</p>}
      {podeEditar ? <PessoaBusca rotulo="Juntar alguém" excluir={ids} aoEscolher={(x) => x && salvar.mutate({ responsavel, ids: [...ids, x.id] })} /> : null}
      {erro ? <CaixaErro erro={new Error(erro)} /> : null}
    </section>
  );
}
