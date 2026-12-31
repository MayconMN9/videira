/** Peças do painel: botões, campos, selos, folhas e tabelas, só com as cores dos tokens. */
import { CircleCheck, CircleExclamationPoint, Info, TriangleExclamationPoint, X } from "lucide-react";
import { Dialog, Switch } from "radix-ui";
import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { useId } from "react";
import { cn } from "@/lib/utils";

// ------------------------------------------------------------------ botões

type Variante = "primaria" | "tingida" | "simples" | "perigo" | "perigo-suave" | "contorno";

const VARIANTES: Record<Variante, string> = {
  primaria: "bg-primaria text-sobre-primaria hover:bg-primaria-pressionada",
  tingida: "bg-tint-suave text-tint shadow-[inset_0_0_0_1px_var(--border-card)] hover:brightness-95",
  simples: "bg-transparent text-tint hover:bg-tint-suave px-2",
  perigo: "bg-perigo text-sobre-perigo hover:brightness-95",
  "perigo-suave": "bg-erro-suave text-erro hover:brightness-95",
  contorno: "bg-superficie text-texto shadow-[inset_0_0_0_1px_var(--border-control)] hover:bg-superficie-2",
};

export function Botao({
  variante = "contorno",
  pequeno = false,
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; pequeno?: boolean }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-[filter,background-color] disabled:cursor-not-allowed disabled:bg-controle disabled:text-desligado disabled:shadow-none",
        pequeno ? "min-h-9 px-3.5 text-[15px]" : "min-h-11 px-5 text-[15px]",
        VARIANTES[variante],
        className,
      )}
      {...props}
    />
  );
}

// ------------------------------------------------------------------ campos

export function Campo({
  rotulo,
  ajuda,
  erro,
  children,
  className,
  id,
}: { rotulo: string; ajuda?: ReactNode; erro?: string | null; children: (id: string) => ReactNode; className?: string; id?: string }) {
  const gerado = useId();
  const campoId = id ?? gerado;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={campoId} className="text-[13px] leading-[18px] font-semibold text-texto-2">
        {rotulo}
      </label>
      {children(campoId)}
      {erro ? (
        <p className="flex items-center gap-1 text-[13px] leading-[18px] text-erro" role="alert">
          <CircleExclamationPoint className="size-3.5 shrink-0" aria-hidden />
          {erro}
        </p>
      ) : ajuda ? (
        <p className="text-[13px] leading-[18px] text-texto-2">{ajuda}</p>
      ) : null}
    </div>
  );
}

const CLASSE_CONTROLE =
  "min-h-11 w-full rounded-md border border-borda bg-superficie-2 px-3 text-[15px] text-texto placeholder:text-texto-3 aria-[invalid=true]:border-2 aria-[invalid=true]:border-erro";

export function Entrada({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(CLASSE_CONTROLE, className)} {...props} />;
}

export function Selecao({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(CLASSE_CONTROLE, "pr-8", className)} {...props}>
      {children}
    </select>
  );
}

export function AreaTexto({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(CLASSE_CONTROLE, "min-h-24 py-2.5 leading-[22px]", className)} {...props} />;
}

export function Interruptor({ rotulo, ajuda, marcado, aoMudar, desligado }: { rotulo: string; ajuda?: string; marcado: boolean; aoMudar: (v: boolean) => void; desligado?: boolean }) {
  const id = useId();
  return (
    <div className="flex min-h-12 items-center gap-3">
      <label htmlFor={id} className="flex-1 text-[15px] leading-5">
        {rotulo}
        {ajuda ? <span className="block text-[13px] leading-[18px] text-texto-2">{ajuda}</span> : null}
      </label>
      <Switch.Root
        id={id}
        checked={marcado}
        onCheckedChange={aoMudar}
        disabled={desligado}
        className="relative inline-flex h-[31px] w-[51px] shrink-0 items-center rounded-full bg-controle p-0.5 shadow-[inset_0_0_0_1px_var(--border-control)] data-[state=checked]:bg-primaria data-[state=checked]:shadow-none disabled:opacity-60"
      >
        <Switch.Thumb className="block size-[27px] rounded-full bg-[var(--neutro-0)] shadow-[0_1px_3px_rgba(0,0,0,.25)] transition-transform data-[state=checked]:translate-x-5" />
      </Switch.Root>
    </div>
  );
}

/** Escolha entre poucas opções, como Entrada | Saída | Transferência. */
export function Segmentado<T extends string>({ rotulo, opcoes, valor, aoMudar }: { rotulo: string; opcoes: { valor: T; nome: string }[]; valor: T; aoMudar: (v: T) => void }) {
  return (
    <div role="group" aria-label={rotulo} className="flex gap-0.5 rounded-md bg-controle p-0.5">
      {opcoes.map((o) => (
        <button
          key={o.valor}
          type="button"
          aria-pressed={valor === o.valor}
          onClick={() => aoMudar(o.valor)}
          className="min-h-10 flex-1 rounded-[10px] px-3 text-[15px] aria-pressed:bg-superficie aria-pressed:font-semibold aria-pressed:shadow-[inset_0_0_0_1px_var(--border-card)]"
        >
          {o.nome}
        </button>
      ))}
    </div>
  );
}

export function Chips<T extends string>({ rotulo, opcoes, valor, aoMudar }: { rotulo: string; opcoes: { valor: T; nome: string }[]; valor: T; aoMudar: (v: T) => void }) {
  return (
    <div role="group" aria-label={rotulo} className="flex flex-wrap gap-2">
      {opcoes.map((o) => (
        <button
          key={o.valor}
          type="button"
          aria-pressed={valor === o.valor}
          onClick={() => aoMudar(o.valor)}
          className="min-h-9 rounded-full bg-controle px-4 text-[15px] shadow-[inset_0_0_0_1px_var(--border-card)] aria-pressed:bg-tint-suave aria-pressed:font-semibold aria-pressed:text-tint"
        >
          {o.nome}
        </button>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ selos e cartões

export type TomSelo = "sucesso" | "atencao" | "erro" | "info" | "neutro";

const SELO: Record<TomSelo, string> = {
  sucesso: "bg-tint-suave text-sucesso",
  atencao: "bg-atencao-suave text-atencao",
  erro: "bg-erro-suave text-erro",
  info: "bg-info-suave text-info",
  neutro: "bg-controle text-texto-2",
};

const ICONE_SELO = { sucesso: CircleCheck, atencao: TriangleExclamationPoint, erro: CircleExclamationPoint, info: Info, neutro: null };

export function Selo({ tom = "neutro", children, className }: { tom?: TomSelo; children: ReactNode; className?: string }) {
  const Icone = ICONE_SELO[tom];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-[13px] leading-[18px] font-semibold whitespace-nowrap", SELO[tom], className)}>
      {Icone ? <Icone className="size-3.5 shrink-0" aria-hidden /> : null}
      {children}
    </span>
  );
}

export function Cartao({ children, className, ...props }: { children: ReactNode; className?: string } & HTMLAttributes<HTMLElement>) {
  return (
    <section className={cn("cartao p-5", className)} {...props}>
      {children}
    </section>
  );
}

export function Kpi({ rotulo, valor, detalhe, tom }: { rotulo: string; valor: ReactNode; detalhe?: ReactNode; tom?: "sucesso" | "atencao" }) {
  return (
    <div className="cartao flex min-w-0 flex-1 basis-[160px] flex-col gap-1 p-4 sm:basis-56 sm:p-5">
      <span className="text-[13px] leading-[18px] text-texto-2">{rotulo}</span>
      <span className="numeros text-[22px] leading-[28px] font-bold sm:text-[28px] sm:leading-[34px]">{valor}</span>
      {detalhe ? <span className={cn("text-[13px] leading-[18px]", tom === "atencao" ? "text-atencao" : tom === "sucesso" ? "text-sucesso" : "text-texto-2")}>{detalhe}</span> : null}
    </div>
  );
}

export function Avatar({ iniciais, className }: { iniciais: string; className?: string }) {
  return (
    <span aria-hidden className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-tint-suave text-[13px] font-semibold text-tint", className)}>
      {iniciais}
    </span>
  );
}

// ------------------------------------------------------------------ estados

export function Carregando({ linhas = 3 }: { linhas?: number }) {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-live="polite">
      <span className="sr-only">Carregando…</span>
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="h-12 animate-pulse rounded-md bg-controle" />
      ))}
    </div>
  );
}

export function CaixaErro({ erro, tentarDeNovo }: { erro: unknown; tentarDeNovo?: () => void }) {
  const texto = erro instanceof Error ? erro.message : "Algo deu errado.";
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-md bg-erro-suave p-4 text-[15px] text-texto">
      <CircleExclamationPoint className="size-5 shrink-0 text-erro" aria-hidden />
      <span className="flex-1">{texto}</span>
      {tentarDeNovo ? (
        <Botao pequeno onClick={tentarDeNovo}>
          Tentar de novo
        </Botao>
      ) : null}
    </div>
  );
}

export function Vazio({ titulo, texto, acao }: { titulo: string; texto?: string; acao?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <p className="text-[17px] font-semibold">{titulo}</p>
      {texto ? <p className="max-w-md text-[15px] text-texto-2">{texto}</p> : null}
      {acao}
    </div>
  );
}

export function Aviso({ tom = "info", children }: { tom?: "info" | "atencao" | "erro" | "sucesso"; children: ReactNode }) {
  const Icone = { info: Info, atencao: TriangleExclamationPoint, erro: CircleExclamationPoint, sucesso: CircleCheck }[tom];
  const cor = { info: "text-info", atencao: "text-atencao", erro: "text-erro", sucesso: "text-sucesso" }[tom];
  const fundo = { info: "bg-info-suave", atencao: "bg-atencao-suave", erro: "bg-erro-suave", sucesso: "bg-tint-suave" }[tom];
  return (
    <div className={cn("flex gap-2.5 rounded-md p-3.5 text-[15px] leading-5", fundo)}>
      <Icone className={cn("mt-0.5 size-4 shrink-0", cor)} aria-hidden />
      <div className="flex-1">{children}</div>
    </div>
  );
}

// ------------------------------------------------------------------ folha lateral e diálogo

export function Folha({
  aberta,
  aoFechar,
  titulo,
  descricao,
  children,
  rodape,
}: { aberta: boolean; aoFechar: () => void; titulo: string; descricao?: ReactNode; children: ReactNode; rodape?: ReactNode }) {
  return (
    <Dialog.Root open={aberta} onOpenChange={(v) => !v && aoFechar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-veu" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[520px] flex-col bg-superficie shadow-[var(--shadow-floating)] outline-none">
          <div className="flex items-start gap-3 border-b border-separador px-5 py-4">
            <div className="flex-1">
              <Dialog.Title className="text-[20px] leading-[25px] font-semibold">{titulo}</Dialog.Title>
              {descricao ? <Dialog.Description className="mt-1 text-[15px] text-texto-2">{descricao}</Dialog.Description> : <Dialog.Description className="sr-only">{titulo}</Dialog.Description>}
            </div>
            <Dialog.Close asChild>
              <button type="button" aria-label="Fechar" className="grid size-11 place-items-center rounded-full bg-controle text-texto">
                <X className="size-5" aria-hidden />
              </button>
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
          {rodape ? <div className="flex flex-wrap gap-3 border-t border-separador px-5 py-4">{rodape}</div> : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Dialogo({
  aberto,
  aoFechar,
  titulo,
  children,
  rodape,
}: { aberto: boolean; aoFechar: () => void; titulo: string; children: ReactNode; rodape?: ReactNode }) {
  return (
    <Dialog.Root open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-veu" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[90vh] w-[calc(100%-32px)] max-w-[480px] -translate-x-1/2 -translate-y-1/2 flex-col rounded-lg bg-superficie shadow-[var(--shadow-floating)] outline-none">
          <Dialog.Title className="px-5 pt-5 text-[20px] leading-[25px] font-semibold">{titulo}</Dialog.Title>
          <Dialog.Description className="sr-only">{titulo}</Dialog.Description>
          <div className="overflow-y-auto px-5 py-4">{children}</div>
          {rodape ? <div className="flex flex-wrap justify-end gap-3 px-5 pb-5">{rodape}</div> : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// ------------------------------------------------------------------ tabelas

export function Tabela({ children, rotulo, compacta = false }: { children: ReactNode; rotulo: string; compacta?: boolean }) {
  return (
    <div className="relative -mx-1 overflow-x-auto px-1" role="region" aria-label={rotulo} tabIndex={0}>
      <table className={cn("w-full border-collapse text-left text-[15px] leading-5", compacta ? "min-w-[360px]" : "min-w-[640px]")}>{children}</table>
    </div>
  );
}

export const th = "border-b border-separador px-3 py-2.5 text-[13px] leading-[18px] font-semibold text-texto-2";
export const td = "border-b border-separador px-3 py-3 align-middle";

export function Paginacao({ pagina, porPagina, total, aoMudar, nome }: { pagina: number; porPagina: number; total: number; aoMudar: (p: number) => void; nome: string }) {
  const ultima = Math.max(1, Math.ceil(total / porPagina));
  const ate = Math.min(total, pagina * porPagina);
  return (
    <div className="flex flex-wrap items-center gap-3 pt-4 text-[15px] text-texto-2">
      <span className="flex-1">
        {total === 0 ? `Nenhum ${nome}` : `${(pagina - 1) * porPagina + 1}–${ate} de ${total} ${nome}`}
      </span>
      <Botao pequeno disabled={pagina <= 1} onClick={() => aoMudar(pagina - 1)}>
        Anterior
      </Botao>
      <Botao pequeno disabled={pagina >= ultima} onClick={() => aoMudar(pagina + 1)}>
        Próxima
      </Botao>
    </div>
  );
}

export function Cabecalho({ titulo, subtitulo, acoes }: { titulo: string; subtitulo?: ReactNode; acoes?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end gap-4">
      <div className="min-w-0 flex-1">
        <h1 className="text-[34px] leading-[41px] font-bold">{titulo}</h1>
        {subtitulo ? <p className="mt-1 text-[15px] text-texto-2">{subtitulo}</p> : null}
      </div>
      {acoes ? <div className="nao-imprimir flex flex-wrap gap-3">{acoes}</div> : null}
    </header>
  );
}
