/** Moldura do painel: menu lateral (vira gaveta no celular), pessoa logada, tema e saída. */
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { NOME_PAPEL, contasParaLembrar, dataISO, cuidaDePessoas, editaEventos, iniciais, podeAprovar, temGestao, veTesouraria, type Pessoa } from "@videira/dados";
import { CalendarClock, CalendarDays, ChartColumn, Church, House, ListChecks, LogOut, Megaphone, Menu, Monitor, Moon, RotateCcw, Sun, UserPlus, Users, Wallet, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { type ReactNode, useEffect, useState } from "react";
import { useRepo } from "@/lib/consultas";
import { reiniciarDemonstracao } from "@/lib/repositorio";
import { useSessao } from "@/lib/sessao";
import { guardarPreferencia, lerPreferencia, type Preferencia } from "@/lib/tema";
import { cn } from "@/lib/utils";
import { Avatar, Botao, Carregando } from "./ui";
import { perguntar } from "@/lib/perguntar";

interface Item {
  para: string;
  busca?: Record<string, string>;
  nome: string;
  Icone: typeof House;
  contador?: number;
  rotuloContador?: string;
}

function itensDo(p: Pessoa, aprovacoes: number, vencendo: number): { secao: string | null; itens: Item[] }[] {
  const grupos: { secao: string | null; itens: Item[] }[] = [{ secao: null, itens: [{ para: "/", nome: "Visão geral", Icone: House }] }];
  if (cuidaDePessoas(p) || veTesouraria(p)) {
    grupos.push({
      secao: "Pessoas",
      itens: [
        { para: "/membros", nome: "Membros", Icone: Users },
        { para: "/membros", busca: { situacao: "visitante" }, nome: "Visitantes", Icone: UserPlus },
      ],
    });
  }
  if (veTesouraria(p)) {
    grupos.push({
      secao: "Tesouraria",
      itens: [
        { para: "/lancamentos", nome: "Lançamentos", Icone: Wallet },
        { para: "/contas", nome: "Contas a pagar", Icone: CalendarClock, contador: vencendo, rotuloContador: "vencendo" },
        { para: "/lancamentos", busca: { situacao: "para_aprovar" }, nome: "Aprovações", Icone: ListChecks, contador: aprovacoes },
      ],
    });
  }
  if (editaEventos(p) || veTesouraria(p)) grupos.push({ secao: "Eventos", itens: [{ para: "/eventos", nome: "Eventos", Icone: CalendarDays }] });
  const comunicacao: Item[] = [];
  if (p.papeis.some((x) => ["pastor", "secretaria", "comunicacao", "admin"].includes(x))) comunicacao.push({ para: "/avisos", nome: "Avisos", Icone: Megaphone });
  if (veTesouraria(p)) comunicacao.push({ para: "/relatorios", nome: "Relatórios", Icone: ChartColumn });
  if (comunicacao.length) grupos.push({ secao: "Comunicação e números", itens: comunicacao });
  return grupos;
}

function Navegacao({ pessoa, aoNavegar }: { pessoa: Pessoa; aoNavegar?: () => void }) {
  const repo = useRepo();
  const { data: pendentes } = useQuery({
    queryKey: ["aprovacoes-menu"],
    queryFn: () => repo.despesasParaAprovar(),
    enabled: veTesouraria(pessoa),
  });
  const aprovacoes = (pendentes ?? []).filter((d) => podeAprovar(pessoa, d.lancamento).pode).length;
  const { data: contas } = useQuery({ queryKey: ["contas-a-pagar"], queryFn: () => repo.contasAPagar(), enabled: veTesouraria(pessoa) });
  const vencendo = contasParaLembrar(contas ?? [], dataISO(repo.agora())).length;
  return (
    <nav aria-label="Painel" className="flex flex-col gap-5">
      {itensDo(pessoa, aprovacoes, vencendo).map((g) => (
        <div key={g.secao ?? "inicio"} className="flex flex-col gap-0.5">
          {g.secao ? <p className="px-3 pb-1 text-[13px] leading-[18px] text-texto-2">{g.secao}</p> : null}
          {g.itens.map((i) => (
            <Link
              key={`${i.para}${JSON.stringify(i.busca ?? {})}`}
              to={i.para}
              search={i.busca ?? {}}
              onClick={aoNavegar}
              activeOptions={{ exact: true, includeSearch: true }}
              className="flex min-h-11 items-center gap-3 rounded-md px-3 text-[15px] text-texto no-underline hover:bg-controle data-[status=active]:bg-tint-suave data-[status=active]:font-semibold data-[status=active]:text-tint"
            >
              <i.Icone className="size-5 shrink-0" aria-hidden />
              <span className="flex-1">{i.nome}</span>
              {i.contador ? (
                <span className="numeros min-w-[22px] rounded-full bg-primaria px-1.5 text-center text-[13px] leading-[22px] font-bold text-sobre-primaria" aria-label={`${i.contador} ${i.rotuloContador ?? "para aprovar"}`}>
                  {i.contador}
                </span>
              ) : null}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}

function Rodape({ pessoa }: { pessoa: Pessoa }) {
  const repo = useRepo();
  const navegar = useNavigate();
  const [tema, setTema] = useState<Preferencia>("sistema");
  useEffect(() => setTema(lerPreferencia()), []);
  const temas: { valor: Preferencia; nome: string; Icone: typeof Sun }[] = [
    { valor: "sistema", nome: "Igual ao sistema", Icone: Monitor },
    { valor: "claro", nome: "Claro", Icone: Sun },
    { valor: "escuro", nome: "Escuro", Icone: Moon },
  ];
  return (
    <div className="flex flex-col gap-3 border-t border-separador pt-4">
      <div className="flex items-center gap-3 px-1">
        <Avatar iniciais={iniciais(pessoa.nome)} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold">{pessoa.nome}</p>
          <p className="truncate text-[13px] text-texto-2">{pessoa.papeis.map((x) => NOME_PAPEL[x]).join(" · ") || "Membro"}</p>
        </div>
      </div>
      <div role="group" aria-label="Tema" className="flex gap-0.5 rounded-md bg-controle p-0.5">
        {temas.map((t) => (
          <button
            key={t.valor}
            type="button"
            aria-pressed={tema === t.valor}
            aria-label={t.nome}
            title={t.nome}
            onClick={() => {
              setTema(t.valor);
              guardarPreferencia(t.valor);
            }}
            className="grid min-h-9 flex-1 place-items-center rounded-[10px] aria-pressed:bg-superficie aria-pressed:shadow-[inset_0_0_0_1px_var(--border-card)]"
          >
            <t.Icone className="size-4" aria-hidden />
          </button>
        ))}
      </div>
      {repo.modo === "demo" ? (
        <Botao pequeno variante="simples" className="justify-start" onClick={async () => {
          if (await perguntar("Voltar todos os dados de exemplo ao começo? O que você mudou na demonstração some.", "Voltar ao começo")) {
            await reiniciarDemonstracao();
            location.reload();
          }
        }}>
          <RotateCcw className="size-4" aria-hidden />
          Recomeçar a demonstração
        </Botao>
      ) : null}
      <Botao pequeno variante="simples" className="justify-start" onClick={async () => {
        await repo.sair();
        void navegar({ to: "/entrar" });
      }}>
        <LogOut className="size-4" aria-hidden />
        Sair
      </Botao>
    </div>
  );
}

export function Moldura({ children }: { children: ReactNode }) {
  const { carregando, sessao } = useSessao();
  const navegar = useNavigate();
  const repo = useRepo();
  const [gaveta, setGaveta] = useState(false);

  useEffect(() => {
    if (!carregando && !sessao) void navegar({ to: "/entrar" });
  }, [carregando, sessao, navegar]);

  if (carregando || !sessao) {
    return (
      <div className="mx-auto max-w-md p-10">
        <Carregando />
      </div>
    );
  }

  const pessoa = sessao.pessoa;
  if (!temGestao(pessoa)) {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-4 p-10 text-center">
        <h1 className="text-[28px] font-bold">O painel é para a liderança</h1>
        <p className="text-[15px] text-texto-2">
          {pessoa.nome}, a sua conta não tem papel de liderança. Use o app da igreja no celular, ou peça à secretaria para incluir o seu papel.
        </p>
        <Botao variante="tingida" onClick={() => void repo.sair()}>
          Sair
        </Botao>
      </div>
    );
  }

  const marca = (
    <div className="flex items-center gap-3 px-1">
      <span className="grid size-10 place-items-center rounded-md bg-primaria text-sobre-primaria" aria-hidden>
        <Church className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[17px] leading-[22px] font-semibold">{sessao.igreja.nomeCurto}</p>
        <p className="text-[13px] text-texto-2">Painel da igreja</p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="nao-imprimir sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-6 overflow-y-auto border-r border-separador bg-superficie p-4 lg:flex">
        {marca}
        <div className="flex-1">
          <Navegacao pessoa={pessoa} />
        </div>
        <Rodape pessoa={pessoa} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="nao-imprimir sticky top-0 z-30 flex items-center gap-3 border-b border-separador bg-superficie px-4 py-2 lg:hidden">
          <Dialog.Root open={gaveta} onOpenChange={setGaveta}>
            <Dialog.Trigger asChild>
              <button type="button" aria-label="Abrir o menu" className="grid size-11 place-items-center rounded-full bg-controle">
                <Menu className="size-5" aria-hidden />
              </button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-40 bg-veu" />
              <Dialog.Content className="fixed inset-y-0 left-0 z-50 flex w-[300px] max-w-[85vw] flex-col gap-6 overflow-y-auto bg-superficie p-4 outline-none">
                <Dialog.Title className="sr-only">Menu do painel</Dialog.Title>
                <Dialog.Description className="sr-only">Páginas do painel da igreja</Dialog.Description>
                <div className="flex items-center justify-between">
                  {marca}
                  <Dialog.Close asChild>
                    <button type="button" aria-label="Fechar o menu" className="grid size-11 place-items-center rounded-full bg-controle">
                      <X className="size-5" aria-hidden />
                    </button>
                  </Dialog.Close>
                </div>
                <div className="flex-1">
                  <Navegacao pessoa={pessoa} aoNavegar={() => setGaveta(false)} />
                </div>
                <Rodape pessoa={pessoa} />
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          <p className="flex-1 truncate text-[17px] font-semibold">{sessao.igreja.nomeCurto}</p>
        </div>

        {repo.modo === "demo" ? (
          <p className="nao-imprimir bg-info-suave px-4 py-2 text-center text-[13px] leading-[18px] text-texto">
            Demonstração com dados de exemplo. O relógio está parado em 18 de novembro de 2026. Nada sai deste navegador.
          </p>
        ) : null}

        <main className={cn("mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-8 sm:py-8")}>{children}</main>
      </div>
    </div>
  );
}
