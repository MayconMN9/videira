/** Criar e editar evento: informações, data e local, inscrição, ingressos e vagas, orçamento e publicação. */
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { imagemDoEvento, intervalo, lerReais, momento, partes, reais, type DadosEvento, type Evento, type PerguntaInscricao, type SituacaoEvento } from "@videira/dados";
import { Plus, X } from "lucide-react";
import { type ReactNode, useState } from "react";
import { mensagem, useRecarregar, useRepo } from "@/lib/consultas";
import { useSessao } from "@/lib/sessao";
import { AreaTexto, Botao, Campo, CaixaErro, Cartao, Chips, Entrada, Interruptor, Selecao, Selo } from "./ui";
import { EscolherImagem, Imagem } from "./imagem";
import { perguntar } from "@/lib/perguntar";

const PUBLICOS = ["Toda a igreja", "Jovens", "Casais", "Mulheres", "Homens", "Kids", "Liderança"];

function paraCampo(valor: string, fuso: string) {
  const p = partes(valor, fuso);
  const d = (n: number) => String(n).padStart(2, "0");
  return `${p.ano}-${d(p.mes)}-${d(p.dia)}T${d(p.hora)}:${d(p.minuto)}`;
}

function deCampo(valor: string, fuso: string) {
  const [data, hora] = valor.split("T");
  return momento(data ?? "", hora ?? "00:00", fuso);
}

export function novoEvento(hoje: string, fuso: string): DadosEvento {
  return {
    titulo: "", publico: "Toda a igreja", descricao: "", inicio: momento(hoje, "19:30", fuso), fim: momento(hoje, "21:30", fuso),
    local: "Templo", endereco: null, observacaoChegada: null, idadeMin: null, idadeMax: null, vagas: null, inscricoesAte: null,
    exigeInscricao: true, mostrarNaAgenda: true, listaEspera: false, aceitaPix: true, aceitaCartao: false, perguntas: [], lotes: [], orcamento: [],
  };
}

export function dadosDe(e: Evento): DadosEvento {
  const { id: _i, igrejaId: _g, situacao: _s, centroId: _c, presentesContados: _p, lotes, ...resto } = e;
  return { ...resto, lotes: lotes.map(({ id: _l, ...x }) => x) };
}

function Secao({ titulo, children, id }: { titulo: string; children: ReactNode; id: string }) {
  return (
    <Cartao aria-labelledby={id} className="flex flex-col gap-4">
      <h2 id={id} className="text-[20px] leading-[25px] font-semibold">{titulo}</h2>
      {children}
    </Cartao>
  );
}

export function EditorEvento({ id, inicial, situacao }: { id: string | null; inicial: DadosEvento; situacao: SituacaoEvento }) {
  const repo = useRepo();
  const recarregar = useRecarregar();
  const navegar = useNavigate();
  const { sessao } = useSessao();
  const fuso = sessao?.igreja.fuso ?? "America/Sao_Paulo";
  const [d, setD] = useState<DadosEvento>(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const set = (p: Partial<DadosEvento>) => setD((x) => ({ ...x, ...p }));
  const num = (v: string) => (v.trim() === "" ? null : Math.max(0, Math.round(Number(v))));

  const salvar = useMutation({
    mutationFn: (s: SituacaoEvento) => repo.salvarEvento(id, d, s),
    onSuccess: async (e) => {
      await recarregar();
      await navegar({ to: e.situacao === "rascunho" ? "/eventos/$id/editar" : "/eventos/$id", params: { id: e.id } });
    },
    onError: (e) => setErro(mensagem(e)),
  });

  const precoAtual = d.lotes[0]?.preco ?? 0;
  const setPergunta = (i: number, p: Partial<PerguntaInscricao>) => set({ perguntas: d.perguntas.map((x, j) => (j === i ? { ...x, ...p } : x)) });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Selo tom={situacao === "publicado" ? "sucesso" : "neutro"}>{situacao === "publicado" ? "Inscrições abertas" : situacao === "encerrado" ? "Encerrado" : "Rascunho"}</Selo>
        <span className="flex-1" />
        {situacao !== "publicado" ? (
          <Botao onClick={() => salvar.mutate("rascunho")} disabled={salvar.isPending}>Salvar rascunho</Botao>
        ) : (
          <Botao onClick={async () => { if (await perguntar("Encerrar o evento? Ele sai da Agenda do app e não recebe mais inscrições.", "Encerrar")) salvar.mutate("encerrado"); }} disabled={salvar.isPending}>
            Encerrar evento
          </Botao>
        )}
        <Botao variante="primaria" onClick={() => salvar.mutate("publicado")} disabled={salvar.isPending}>
          {situacao === "publicado" ? "Publicar alterações" : "Publicar"}
        </Botao>
      </div>
      {erro ? <CaixaErro erro={new Error(erro)} /> : null}

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[2_1_520px] flex-col gap-6">
          <Secao titulo="Informações" id="sec-info">
            <EscolherImagem valor={imagemDoEvento(d)} aoMudar={(v) => set({ capa: v })} />
            <Campo rotulo="Nome do evento">{(cid) => <Entrada id={cid} value={d.titulo} onChange={(e) => set({ titulo: e.target.value })} placeholder="Ex.: Acampamento de Jovens" />}</Campo>
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold text-texto-2">Público</span>
              <Chips rotulo="Público" valor={d.publico} aoMudar={(v) => set({ publico: v })} opcoes={PUBLICOS.map((p) => ({ valor: p, nome: p }))} />
            </div>
            <Campo rotulo="Descrição">{(cid) => <AreaTexto id={cid} value={d.descricao} onChange={(e) => set({ descricao: e.target.value })} />}</Campo>
          </Secao>

          <Secao titulo="Data e local" id="sec-data">
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo rotulo="Começa">{(cid) => <Entrada id={cid} type="datetime-local" value={paraCampo(d.inicio, fuso)} onChange={(e) => e.target.value && set({ inicio: deCampo(e.target.value, fuso) })} />}</Campo>
              <Campo rotulo="Termina">{(cid) => <Entrada id={cid} type="datetime-local" value={paraCampo(d.fim, fuso)} onChange={(e) => e.target.value && set({ fim: deCampo(e.target.value, fuso) })} />}</Campo>
            </div>
            <Campo rotulo="Local">{(cid) => <Entrada id={cid} value={d.local} onChange={(e) => set({ local: e.target.value })} placeholder="Ex.: Chácara em Goianira" />}</Campo>
            <Campo rotulo="Endereço" ajuda="Aparece só para quem se inscreveu.">{(cid) => <Entrada id={cid} value={d.endereco ?? ""} onChange={(e) => set({ endereco: e.target.value || null })} placeholder="Rua, número e bairro" />}</Campo>
            <Campo rotulo="Como chegar (opcional)">{(cid) => <Entrada id={cid} value={d.observacaoChegada ?? ""} onChange={(e) => set({ observacaoChegada: e.target.value || null })} placeholder="Ex.: Ônibus sai do templo às 18h" />}</Campo>
          </Secao>

          <Secao titulo="Inscrição" id="sec-inscricao">
            <Interruptor rotulo="Pede inscrição" ajuda="Desligado: o evento só aparece na Agenda, sem lista." marcado={d.exigeInscricao} aoMudar={(v) => set({ exigeInscricao: v })} />
            {d.exigeInscricao ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Campo rotulo="Idade mínima">{(cid) => <Entrada id={cid} inputMode="numeric" value={d.idadeMin ?? ""} onChange={(e) => set({ idadeMin: num(e.target.value) })} />}</Campo>
                  <Campo rotulo="Idade máxima">{(cid) => <Entrada id={cid} inputMode="numeric" value={d.idadeMax ?? ""} onChange={(e) => set({ idadeMax: num(e.target.value) })} />}</Campo>
                </div>
                <p className="text-[13px] text-texto-2">Menores de 18 anos precisam da autorização do responsável no app. Isso fica sempre ligado.</p>
                <div className="flex flex-col gap-3">
                  <h3 className="text-[15px] font-semibold">Perguntas da inscrição</h3>
                  {d.perguntas.map((p, i) => (
                    <div key={p.id} className="flex flex-col gap-3 rounded-md bg-superficie-2 p-3">
                      <div className="flex items-end gap-2">
                        <Campo rotulo="Pergunta" className="flex-1">{(cid) => <Entrada id={cid} value={p.rotulo} onChange={(e) => setPergunta(i, { rotulo: e.target.value })} />}</Campo>
                        <button type="button" aria-label={`Tirar a pergunta ${p.rotulo || i + 1}`} onClick={() => set({ perguntas: d.perguntas.filter((_, j) => j !== i) })} className="grid size-11 place-items-center rounded-full bg-controle"><X className="size-4" aria-hidden /></button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Campo rotulo="Tipo de resposta">
                          {(cid) => (
                            <Selecao id={cid} value={p.tipo} onChange={(e) => setPergunta(i, { tipo: e.target.value as PerguntaInscricao["tipo"] })}>
                              <option value="lista">Lista de opções</option>
                              <option value="texto">Texto livre</option>
                            </Selecao>
                          )}
                        </Campo>
                        {p.tipo === "lista" ? (
                          <Campo rotulo="Opções, separadas por vírgula">{(cid) => <Entrada id={cid} value={(p.opcoes ?? []).join(", ")} onChange={(e) => setPergunta(i, { opcoes: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} />}</Campo>
                        ) : null}
                      </div>
                      <Interruptor rotulo="Dado de saúde" ajuda="Pede consentimento, fica só com a equipe e é apagado depois do evento." marcado={Boolean(p.sensivel)} aoMudar={(v) => setPergunta(i, { sensivel: v })} />
                    </div>
                  ))}
                  <Botao variante="tingida" pequeno className="self-start" onClick={() => set({ perguntas: [...d.perguntas, { id: `p${Date.now().toString(36)}`, rotulo: "", tipo: "texto" }] })}>
                    <Plus className="size-4" aria-hidden />Adicionar pergunta
                  </Botao>
                </div>
              </>
            ) : null}
          </Secao>

          {d.exigeInscricao ? (
            <Secao titulo="Ingressos e vagas" id="sec-ingressos">
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo rotulo="Vagas" ajuda="Em branco: sem limite.">{(cid) => <Entrada id={cid} inputMode="numeric" value={d.vagas ?? ""} onChange={(e) => set({ vagas: num(e.target.value) || null })} />}</Campo>
                <Campo rotulo="Inscrições até">{(cid) => <Entrada id={cid} type="date" value={d.inscricoesAte ?? ""} onChange={(e) => set({ inscricoesAte: e.target.value || null })} />}</Campo>
              </div>
              <div className="flex flex-col gap-2">
                <h3 className="text-[15px] font-semibold">Lotes</h3>
                <p className="text-[13px] text-texto-2">Sem lote, o evento é gratuito. Vale o primeiro lote ainda no prazo.</p>
                {d.lotes.map((l, i) => (
                  <div key={i} className="flex flex-wrap items-end gap-2">
                    <Campo rotulo="Lote" className="flex-[1_1_140px]">{(cid) => <Entrada id={cid} value={l.nome} onChange={(e) => set({ lotes: d.lotes.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)) })} />}</Campo>
                    <Campo rotulo="Preço" className="flex-[1_1_120px]">{(cid) => <Entrada id={cid} inputMode="decimal" defaultValue={(l.preco / 100).toFixed(2).replace(".", ",")} onBlur={(e) => set({ lotes: d.lotes.map((x, j) => (j === i ? { ...x, preco: lerReais(e.target.value) ?? 0 } : x)) })} className="numeros" />}</Campo>
                    <Campo rotulo="Vale até" className="flex-[1_1_150px]">{(cid) => <Entrada id={cid} type="date" value={l.valeAte ?? ""} onChange={(e) => set({ lotes: d.lotes.map((x, j) => (j === i ? { ...x, valeAte: e.target.value || null } : x)) })} />}</Campo>
                    <button type="button" aria-label={`Tirar o ${l.nome || "lote"}`} onClick={() => set({ lotes: d.lotes.filter((_, j) => j !== i) })} className="grid size-11 place-items-center rounded-full bg-controle"><X className="size-4" aria-hidden /></button>
                  </div>
                ))}
                <Botao variante="tingida" pequeno className="self-start" onClick={() => set({ lotes: [...d.lotes, { nome: `${d.lotes.length + 1}º lote`, preco: 0, valeAte: d.inscricoesAte }] })}>
                  <Plus className="size-4" aria-hidden />Adicionar lote
                </Botao>
              </div>
              <Interruptor rotulo="Pagamento por Pix" marcado={d.aceitaPix} aoMudar={(v) => set({ aceitaPix: v })} />
              <Interruptor rotulo="Pagamento por cartão" ajuda="Precisa do provedor de pagamento ligado no servidor." marcado={d.aceitaCartao} aoMudar={(v) => set({ aceitaCartao: v })} />
              <Interruptor rotulo="Lista de espera quando lotar" marcado={d.listaEspera} aoMudar={(v) => set({ listaEspera: v })} />
            </Secao>
          ) : null}

          <Secao titulo="Orçamento do evento" id="sec-orcamento">
            <p className="text-[13px] text-texto-2">As despesas lançadas na tesouraria com este evento entram nestas linhas.</p>
            {d.orcamento.map((o, i) => (
              <div key={i} className="flex flex-wrap items-end gap-2">
                <Campo rotulo="Linha" className="flex-[2_1_180px]">{(cid) => <Entrada id={cid} value={o.categoria} onChange={(e) => set({ orcamento: d.orcamento.map((x, j) => (j === i ? { ...x, categoria: e.target.value } : x)) })} placeholder="Ex.: Alimentação" />}</Campo>
                <Campo rotulo="Previsto" className="flex-[1_1_120px]">{(cid) => <Entrada id={cid} inputMode="decimal" defaultValue={(o.previsto / 100).toFixed(2).replace(".", ",")} onBlur={(e) => set({ orcamento: d.orcamento.map((x, j) => (j === i ? { ...x, previsto: lerReais(e.target.value) ?? 0 } : x)) })} className="numeros" />}</Campo>
                <button type="button" aria-label={`Tirar a linha ${o.categoria || i + 1}`} onClick={() => set({ orcamento: d.orcamento.filter((_, j) => j !== i) })} className="grid size-11 place-items-center rounded-full bg-controle"><X className="size-4" aria-hidden /></button>
              </div>
            ))}
            <Botao variante="tingida" pequeno className="self-start" onClick={() => set({ orcamento: [...d.orcamento, { categoria: "", previsto: 0 }] })}>
              <Plus className="size-4" aria-hidden />Adicionar linha
            </Botao>
          </Secao>

          <Secao titulo="Publicação" id="sec-publicacao">
            <Interruptor rotulo="Mostrar na Agenda do app" marcado={d.mostrarNaAgenda} aoMudar={(v) => set({ mostrarNaAgenda: v })} />
            <p className="text-[13px] text-texto-2">Para avisar a igreja, envie um aviso em Comunicação › Avisos depois de publicar.</p>
          </Secao>
        </div>

        <aside className="sticky top-6 flex min-w-0 flex-[1_1_300px] flex-col gap-3" aria-label="Como aparece no app">
          <h2 className="text-[15px] font-semibold text-texto-2">Como aparece no app</h2>
          <div className="cartao flex flex-col gap-1 overflow-hidden p-4">
            <Imagem valor={imagemDoEvento(d)} className="-mx-4 -mt-4 mb-3 aspect-[1.15] w-[calc(100%+2rem)] max-w-none" />
            <span className="text-[17px] leading-[22px] font-semibold">{d.titulo || "Nome do evento"}</span>
            <span className="text-[15px] text-texto-2">{intervalo(d.inicio, d.fim, fuso)}, {d.local || "Local"}</span>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="numeros text-[17px] font-semibold">{precoAtual > 0 ? reais(precoAtual) : "Gratuito"}</span>
              <span className="inline-flex min-h-9 items-center rounded-full bg-primaria px-4 text-[15px] font-semibold text-sobre-primaria" aria-hidden>
                {d.exigeInscricao ? "Quero ir" : "Ver na Agenda"}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
