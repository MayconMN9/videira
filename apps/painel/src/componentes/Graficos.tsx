/**
 * Gráficos simples em HTML: barras finas com ponta arredondada presa à linha de base,
 * legenda quando há duas séries, rótulos em cor de texto, dica ao passar o mouse ou focar,
 * e sempre o botão "Ver em tabela".
 */
import { mesCurto, mesPorExtenso, milReais, reais } from "@videira/dados";
import { type ReactNode, useState } from "react";
import { cn } from "@/lib/utils";
import { th, td } from "./ui";

function escala(max: number): number[] {
  if (max <= 0) return [0];
  const bruto = max / 3;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * potencia).find((p) => p >= bruto) ?? bruto;
  return [0, passo, passo * 2, passo * 3];
}

function Moldura({ titulo, resumo, legenda, tabela, children }: { titulo: string; resumo: string; legenda?: ReactNode; tabela: ReactNode; children: ReactNode }) {
  const [verTabela, setVerTabela] = useState(false);
  return (
    <figure className="m-0 flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <figcaption className="flex-1 text-[17px] leading-[22px] font-semibold">{titulo}</figcaption>
        {legenda}
        <button type="button" onClick={() => setVerTabela((v) => !v)} className="nao-imprimir min-h-9 rounded-full px-3 text-[15px] font-semibold text-tint hover:bg-tint-suave" aria-pressed={verTabela}>
          {verTabela ? "Ver gráfico" : "Ver em tabela"}
        </button>
      </div>
      {verTabela ? tabela : <div role="img" aria-label={resumo}>{children}</div>}
    </figure>
  );
}

function Legenda({ itens }: { itens: { nome: string; cor: string }[] }) {
  return (
    <ul className="m-0 flex list-none gap-4 p-0 text-[13px] text-texto-2">
      {itens.map((i) => (
        <li key={i.nome} className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block size-2.5 rounded-[3px]" style={{ background: i.cor }} />
          {i.nome}
        </li>
      ))}
    </ul>
  );
}

/** Entradas e saídas por mês: duas barras por mês. */
export function GraficoEntradasSaidas({ serie }: { serie: { mes: string; entradas: number; saidas: number }[] }) {
  const max = Math.max(1, ...serie.flatMap((s) => [s.entradas, s.saidas]));
  const marcas = escala(max);
  const topo = marcas[marcas.length - 1] ?? max;
  const ultimo = serie[serie.length - 1];
  const resumo = ultimo
    ? `Entradas e saídas de ${mesPorExtenso(serie[0]?.mes ?? ultimo.mes)} a ${mesPorExtenso(ultimo.mes)}. Em ${mesPorExtenso(ultimo.mes)}: entradas de ${reais(ultimo.entradas)} e saídas de ${reais(ultimo.saidas)}.`
    : "Sem dados";
  return (
    <Moldura
      titulo={`Entradas e saídas nos últimos ${serie.length} meses`}
      resumo={resumo}
      legenda={<Legenda itens={[{ nome: "Entradas", cor: "var(--chart-1)" }, { nome: "Saídas", cor: "var(--chart-2)" }]} />}
      tabela={
        <table className="w-full border-collapse text-[15px]">
          <thead><tr><th className={th}>Mês</th><th className={cn(th, "text-right")}>Entradas</th><th className={cn(th, "text-right")}>Saídas</th><th className={cn(th, "text-right")}>Resultado</th></tr></thead>
          <tbody>
            {serie.map((s) => (
              <tr key={s.mes}><td className={td}>{mesPorExtenso(s.mes)}</td><td className={cn(td, "numeros text-right")}>{reais(s.entradas)}</td><td className={cn(td, "numeros text-right")}>{reais(s.saidas)}</td><td className={cn(td, "numeros text-right")}>{reais(s.entradas - s.saidas)}</td></tr>
            ))}
          </tbody>
        </table>
      }
    >
      <div className="flex gap-2">
        <div className="relative flex h-52 w-12 shrink-0 flex-col-reverse justify-between text-right text-[12px] text-texto-2" aria-hidden>
          {marcas.map((m) => <span key={m} className="numeros leading-none">{milReais(m)}</span>)}
        </div>
        <div className="relative h-52 flex-1">
          {marcas.map((m) => (
            <div key={m} aria-hidden className={cn("absolute inset-x-0 border-t", m === 0 ? "border-borda" : "border-separador")} style={{ bottom: `${(m / topo) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end justify-around gap-2">
            {serie.map((s) => (
              <div key={s.mes} tabIndex={0} className="group relative flex h-full flex-1 items-end justify-center gap-[2px] outline-none">
                {[{ v: s.entradas, cor: "var(--chart-1)" }, { v: s.saidas, cor: "var(--chart-2)" }].map((b, i) => (
                  <div key={i} className="w-3 max-w-[18px] flex-1 rounded-t-[4px]" style={{ height: `${(Math.max(0, b.v) / topo) * 100}%`, background: b.cor }} />
                ))}
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden w-max -translate-x-1/2 rounded-md bg-superficie p-2.5 text-[13px] leading-[18px] shadow-[var(--shadow-floating)] group-hover:block group-focus:block">
                  <p className="font-semibold">{mesPorExtenso(s.mes)}</p>
                  <p className="numeros">Entradas: {reais(s.entradas)}</p>
                  <p className="numeros">Saídas: {reais(s.saidas)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="ml-14 flex justify-around text-[13px] text-texto-2" aria-hidden>
        {serie.map((s) => <span key={s.mes} className="flex-1 text-center">{mesCurto(s.mes)}</span>)}
      </div>
    </Moldura>
  );
}

/** Resultado mês a mês (entradas menos saídas): barras acima ou abaixo do zero. */
export function GraficoResultado({ serie }: { serie: { mes: string; resultado: number }[] }) {
  const max = Math.max(1, ...serie.map((s) => Math.abs(s.resultado)));
  const positivos = Math.max(0, ...serie.map((s) => s.resultado));
  const negativos = Math.max(0, ...serie.map((s) => -s.resultado));
  const total = positivos + negativos || max;
  const zero = (negativos / total) * 100;
  const ultimo = serie[serie.length - 1];
  const destaque = new Set([
    serie.reduce((a, b) => (b.resultado > a.resultado ? b : a), serie[0] ?? { mes: "", resultado: 0 }).mes,
    serie.reduce((a, b) => (b.resultado < a.resultado ? b : a), serie[0] ?? { mes: "", resultado: 0 }).mes,
    ultimo?.mes,
  ]);
  return (
    <Moldura
      titulo="Resultado mês a mês (entradas menos saídas)"
      resumo={`Resultado dos últimos ${serie.length} meses. Último mês: ${ultimo ? reais(ultimo.resultado) : "sem dados"}.`}
      tabela={
        <table className="w-full border-collapse text-[15px]">
          <thead><tr><th className={th}>Mês</th><th className={cn(th, "text-right")}>Resultado</th></tr></thead>
          <tbody>{serie.map((s) => <tr key={s.mes}><td className={td}>{mesPorExtenso(s.mes)}</td><td className={cn(td, "numeros text-right")}>{reais(s.resultado)}</td></tr>)}</tbody>
        </table>
      }
    >
      <div className="relative h-48">
        <div aria-hidden className="absolute inset-x-0 border-t border-borda" style={{ bottom: `${zero}%` }} />
        <div className="absolute inset-0 flex justify-around gap-1.5">
          {serie.map((s) => {
            const altura = (Math.abs(s.resultado) / total) * 100;
            const acima = s.resultado >= 0;
            return (
              <div key={s.mes} tabIndex={0} className="group relative h-full flex-1 outline-none" title={`${mesPorExtenso(s.mes)}: ${reais(s.resultado)}`}>
                <div
                  className={cn("absolute left-1/2 w-3 max-w-[18px] -translate-x-1/2", acima ? "rounded-t-[4px]" : "rounded-b-[4px]")}
                  style={{ background: "var(--chart-3)", height: `${altura}%`, ...(acima ? { bottom: `${zero}%` } : { top: `${100 - zero}%` }) }}
                />
                {destaque.has(s.mes) ? (
                  <span className="numeros absolute left-1/2 -translate-x-1/2 text-[12px] whitespace-nowrap text-texto-2" style={{ bottom: `calc(${acima ? zero + altura : zero}% + 4px)` }}>
                    {milReais(s.resultado)}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex justify-around text-[13px] text-texto-2" aria-hidden>
        {serie.map((s) => <span key={s.mes} className="flex-1 text-center">{mesCurto(s.mes)}</span>)}
      </div>
      <p className="mt-2 text-[13px] text-texto-2">Valores em reais; “mil” quando passa de mil.</p>
    </Moldura>
  );
}

/** Barras horizontais ordenadas, para origens e centros de custo. */
export function BarrasHorizontais({ titulo, itens, cor = "var(--chart-1)" }: { titulo: string; itens: { nome: string; valor: number }[]; cor?: string }) {
  const max = Math.max(1, ...itens.map((i) => i.valor));
  return (
    <Moldura
      titulo={titulo}
      resumo={`${titulo}: ${itens.slice(0, 3).map((i) => `${i.nome}, ${reais(i.valor)}`).join("; ")}.`}
      tabela={
        <table className="w-full border-collapse text-[15px]">
          <thead><tr><th className={th}>Nome</th><th className={cn(th, "text-right")}>Valor</th></tr></thead>
          <tbody>{itens.map((i) => <tr key={i.nome}><td className={td}>{i.nome}</td><td className={cn(td, "numeros text-right")}>{reais(i.valor)}</td></tr>)}</tbody>
        </table>
      }
    >
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {itens.map((i) => (
          <li key={i.nome} className="flex flex-col gap-1">
            <div className="flex justify-between gap-3 text-[15px]">
              <span>{i.nome}</span>
              <span className="numeros text-texto-2">{reais(i.valor)}</span>
            </div>
            <div className="h-2 rounded-full bg-controle" aria-hidden>
              <div className="h-full rounded-full" style={{ width: `${(i.valor / max) * 100}%`, background: cor }} />
            </div>
          </li>
        ))}
      </ul>
    </Moldura>
  );
}

/** Gasto contra o previsto, para orçamentos. */
export function BarraOrcamento({ nome, gasto, previsto }: { nome: string; gasto: number; previsto: number }) {
  const pct = previsto > 0 ? Math.min(100, (gasto / previsto) * 100) : 0;
  const passou = previsto > 0 && gasto > previsto;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between gap-3 text-[15px]">
        <span>{nome}</span>
        <span className={cn("numeros", passou ? "font-semibold text-erro" : "text-texto-2")}>
          {reais(gasto)} de {reais(previsto)}
        </span>
      </div>
      <div className="h-2 rounded-full bg-controle" role="img" aria-label={`${nome}: ${reais(gasto)} de ${reais(previsto)}${passou ? ", passou do previsto" : ""}`}>
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: passou ? "var(--status-danger)" : "var(--chart-2)" }} />
      </div>
    </div>
  );
}
