/** Agenda: cultos, células e eventos dos próximos dois meses, dia a dia. */
import { useQuery } from "@tanstack/react-query";
import { type ItemAgenda, type TipoAgenda, dataISO, dataPorExtenso, diasEntre, hora, somarDias } from "@videira/dados";
import { router } from "expo-router";
import { useState } from "react";
import { RefreshControl, View } from "react-native";
import { useRepo } from "@/lib/consultas";
import { Carregando, Chips, Erro, Grupo, IconeLinha, Linha, type TomIcone, Tela, Texto, Vazio } from "@/ui";
import { useCores } from "@/ui/tema";

type Filtro = "tudo" | "culto" | "celulas" | "evento";

const ICONE: Record<TipoAgenda, { ios: string; android: string; tom: TomIcone }> = {
  culto: { ios: "building.columns.fill", android: "church", tom: "verde" },
  celulas: { ios: "person.3.fill", android: "groups", tom: "azul" },
  evento: { ios: "star.fill", android: "event", tom: "magenta" },
  curso: { ios: "graduationcap.fill", android: "school", tom: "ambar" },
};

function tituloDoDia(dia: string, hoje: string) {
  const n = diasEntre(hoje, dia);
  if (n === 0) return `Hoje · ${dataPorExtenso(dia)}`;
  if (n === 1) return `Amanhã · ${dataPorExtenso(dia)}`;
  return dataPorExtenso(dia);
}

export function Agenda() {
  const repo = useRepo();
  const c = useCores();
  const agora = repo.agora();
  const hoje = dataISO(agora);
  const [filtro, setFiltro] = useState<Filtro>("tudo");
  const q = useQuery({ queryKey: ["agenda", hoje], queryFn: () => repo.agenda(hoje, somarDias(hoje, 60)) });
  const itens = (q.data ?? []).filter((a) => (filtro === "tudo" || a.tipo === filtro) && new Date(a.fim ?? a.inicio).getTime() >= new Date(agora).getTime());
  const dias = new Map<string, ItemAgenda[]>();
  for (const a of itens) {
    const d = dataISO(a.inicio);
    dias.set(d, [...(dias.get(d) ?? []), a]);
  }
  return (
    <Tela refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={c.tint} />}>
      <Chips
        rotulo="Mostrar"
        valor={filtro}
        aoMudar={setFiltro}
        opcoes={[
          { valor: "tudo", nome: "Tudo" },
          { valor: "culto", nome: "Cultos" },
          { valor: "celulas", nome: "Células" },
          { valor: "evento", nome: "Eventos" },
        ]}
      />
      {q.isLoading ? <Carregando /> : q.error ? <Erro erro={q.error} tentarDeNovo={() => q.refetch()} /> : dias.size ? (
        [...dias.entries()].map(([dia, lista]) => (
          <View key={dia} style={{ gap: 6, marginTop: 6 }}>
            <Texto estilo="footnote" cor="labelSecondary" style={{ paddingHorizontal: 16, fontWeight: "600" }} accessibilityRole="header">
              {tituloDoDia(dia, hoje)}
            </Texto>
            <Grupo>
              {lista.map((a, i) => {
                const icone = ICONE[a.tipo];
                return (
                  <Linha
                    key={a.id}
                    titulo={a.titulo}
                    subtitulo={[`${hora(a.inicio)}${a.fim && dataISO(a.fim) === dia ? ` às ${hora(a.fim)}` : ""}`, a.local, a.observacao].filter(Boolean).join(" · ")}
                    inicio={<IconeLinha ios={icone.ios} android={icone.android} tom={icone.tom} />}
                    ultima={i === lista.length - 1}
                    onPress={
                      a.eventoId
                        ? () => router.push({ pathname: "/evento/[id]", params: { id: a.eventoId as string } })
                        : a.tipo === "celulas"
                          ? () => router.push("/comunidade")
                          : undefined
                    }
                  />
                );
              })}
            </Grupo>
          </View>
        ))
      ) : (
        <Vazio titulo="Nada marcado" texto="Não há nada desse tipo nos próximos dois meses." />
      )}
    </Tela>
  );
}
