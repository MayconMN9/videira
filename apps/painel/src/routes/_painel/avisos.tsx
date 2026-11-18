import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { podeEnviarAviso, quando, type NovoAviso, type TipoAviso } from "@videira/dados";
import { Plus } from "lucide-react";
import { useState } from "react";
import { AreaTexto, Aviso, Botao, Cabecalho, CaixaErro, Campo, Carregando, Entrada, Folha, Segmentado, Selecao, Selo, Vazio } from "@/componentes/ui";
import { mensagem, useRecarregar, useRepo } from "@/lib/consultas";
import { useSessao } from "@/lib/sessao";

export const Route = createFileRoute("/_painel/avisos")({
  validateSearch: (s: Record<string, unknown>): { novo?: boolean } => ({ novo: s.novo === true || s.novo === "true" ? true : undefined }),
  component: Avisos,
});

const TOM = { informativo: "info", importante: "atencao", urgente: "erro" } as const;
const NOME = { informativo: "Informativo", importante: "Importante", urgente: "Urgente" } as const;

function Avisos() {
  const repo = useRepo();
  const { novo } = Route.useSearch();
  const navegar = useNavigate({ from: "/avisos" });
  const lista = useQuery({ queryKey: ["avisos"], queryFn: () => repo.avisos() });
  return (
    <div className="flex flex-col gap-6">
      <Cabecalho
        titulo="Avisos"
        subtitulo={`O que a igreja vê no Início do app${repo.modo === "demo" ? " · dados de exemplo" : ""}`}
        acoes={<Botao variante="primaria" onClick={() => void navegar({ search: { novo: true } })}><Plus className="size-4" aria-hidden />Novo aviso</Botao>}
      />
      {lista.error ? <CaixaErro erro={lista.error} /> : null}
      {lista.isLoading ? <Carregando /> : lista.data?.length ? (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {lista.data.map((a) => (
            <li key={a.id} className="cartao flex flex-col gap-1 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Selo tom={TOM[a.tipo]}>{NOME[a.tipo]}</Selo>
                <span className="text-[13px] text-texto-2">{a.publico === "todos" ? "Toda a igreja" : a.publico === "celula" ? "Uma célula" : a.grupo}</span>
              </div>
              <h2 className="text-[17px] font-semibold">{a.titulo}</h2>
              <p className="text-[15px]">{a.texto}</p>
              <p className="text-[13px] text-texto-2">{a.origem ?? a.autorNome} · {quando(a.publicadoEm, repo.agora())}</p>
            </li>
          ))}
        </ul>
      ) : <Vazio titulo="Nenhum aviso ainda" />}
      <NovoAvisoFolha aberta={Boolean(novo)} aoFechar={() => void navegar({ search: {} })} />
    </div>
  );
}

function NovoAvisoFolha({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const repo = useRepo();
  const recarregar = useRecarregar();
  const { sessao } = useSessao();
  const celulas = useQuery({ queryKey: ["celulas"], queryFn: () => repo.celulas(), enabled: aberta });
  const eventos = useQuery({ queryKey: ["eventos-publicados"], queryFn: () => repo.eventos(), enabled: aberta });
  const [a, setA] = useState<NovoAviso>({ tipo: "importante", titulo: "", texto: "", publico: "todos", celulaId: null, grupo: null, eventoId: null });
  const [erro, setErro] = useState<string | null>(null);
  const alcance = useQuery({ queryKey: ["alcance", a.publico, a.celulaId, a.grupo], queryFn: () => repo.alcanceDoAviso(a.publico, a.celulaId, a.grupo), enabled: aberta });
  const set = (x: Partial<NovoAviso>) => setA((v) => ({ ...v, ...x }));
  const enviar = useMutation({
    mutationFn: () => repo.enviarAviso(a),
    onSuccess: () => {
      void recarregar();
      setA({ tipo: "importante", titulo: "", texto: "", publico: "todos", celulaId: null, grupo: null, eventoId: null });
      aoFechar();
    },
    onError: (e) => setErro(mensagem(e)),
  });
  const decisao = sessao ? podeEnviarAviso(sessao.pessoa, a.tipo, a.publico, a.publico === "celula") : { pode: false };

  return (
    <Folha
      aberta={aberta}
      aoFechar={aoFechar}
      titulo="Novo aviso"
      descricao="Aparece no Início do app e chega como notificação para quem deixou ligado."
      rodape={<Botao variante="primaria" onClick={() => enviar.mutate()} disabled={enviar.isPending || !a.titulo.trim() || !a.texto.trim()}>Enviar{alcance.data !== undefined ? ` para ${alcance.data} pessoas` : ""}</Botao>}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-texto-2">Tipo</span>
          <Segmentado rotulo="Tipo" valor={a.tipo} aoMudar={(v: TipoAviso) => set({ tipo: v })} opcoes={[{ valor: "informativo", nome: "Informativo" }, { valor: "importante", nome: "Importante" }, { valor: "urgente", nome: "Urgente" }]} />
          <p className="text-[13px] text-texto-2">Urgente toca mesmo no modo silencioso. Use só para mudança de última hora.</p>
        </div>
        <Campo rotulo="Para quem">
          {(cid) => (
            <Selecao id={cid} value={a.publico === "celula" ? `celula:${a.celulaId}` : a.publico === "grupo" ? `grupo:${a.grupo}` : "todos"} onChange={(e) => {
              const [tipo, valor] = e.target.value.split(":");
              if (tipo === "celula") set({ publico: "celula", celulaId: valor ?? null, grupo: null });
              else if (tipo === "grupo") set({ publico: "grupo", grupo: valor ?? null, celulaId: null });
              else set({ publico: "todos", celulaId: null, grupo: null });
            }}>
              <option value="todos">Toda a igreja</option>
              <optgroup label="Grupos">
                {["Jovens", "Casais", "Mulheres", "Liderança"].map((g) => <option key={g} value={`grupo:${g}`}>{g}</option>)}
              </optgroup>
              <optgroup label="Uma célula">
                {celulas.data?.map((c) => <option key={c.id} value={`celula:${c.id}`}>{c.nome}</option>)}
              </optgroup>
            </Selecao>
          )}
        </Campo>
        <Campo rotulo="Título" ajuda="Até 60 letras.">{(cid) => <Entrada id={cid} maxLength={60} value={a.titulo} onChange={(e) => set({ titulo: e.target.value })} />}</Campo>
        <Campo rotulo="Texto">{(cid) => <AreaTexto id={cid} value={a.texto} onChange={(e) => set({ texto: e.target.value })} />}</Campo>
        <Campo rotulo="Ligar a um evento (opcional)">
          {(cid) => (
            <Selecao id={cid} value={a.eventoId ?? ""} onChange={(e) => set({ eventoId: e.target.value || null })}>
              <option value="">Nenhum</option>
              {eventos.data?.map((ev) => <option key={ev.id} value={ev.id}>{ev.titulo}</option>)}
            </Selecao>
          )}
        </Campo>
        {!decisao.pode && "motivo" in decisao && decisao.motivo ? <Aviso tom="atencao">{decisao.motivo}</Aviso> : null}
        {erro ? <CaixaErro erro={new Error(erro)} /> : null}
      </div>
    </Folha>
  );
}
