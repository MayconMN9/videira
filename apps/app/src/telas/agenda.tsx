/** Agenda: a semana num olhar e os eventos com imagem. O que se repete toda semana não enche a tela. */
import { useQuery } from "@tanstack/react-query";
import { type ItemAgenda, dataISO, diaCurto, diasEntre, hora, imagemDoEvento, intervalo, partes, somarDias } from "@videira/dados";
import { raio } from "@videira/tokens";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, Text, View } from "react-native";
import { useRepo } from "@/lib/consultas";
import { Carregando, Erro, Icone, Linha, Secao, Tela, Texto, Topo, Vazio } from "@/ui";
import { Imagem } from "@/ui/imagem";
import { SERIF_FORTE, useCores } from "@/ui/tema";

export function CartaoEvento({ id, titulo, imagem, detalhe, inscrito = false }: { id: string; titulo: string; imagem: string; detalhe: string; inscrito?: boolean }) {
  const c = useCores();
  return (
    <Pressable onPress={() => router.push({ pathname: "/evento/[id]", params: { id } })} accessibilityRole="button" accessibilityLabel={`${titulo}, ${detalhe}${inscrito ? ", você está inscrito" : ""}`} style={({ pressed }) => ({ gap: 10, opacity: pressed ? 0.85 : 1 })}>
      <Imagem valor={imagem} style={{ width: "100%", aspectRatio: 1.9, borderRadius: raio.xl }} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: SERIF_FORTE, fontSize: 20, lineHeight: 27, color: c.labelPrimary }}>{titulo}</Text>
          <Texto estilo="subheadline" cor="labelSecondary">{detalhe}</Texto>
        </View>
        {inscrito ? <Icone ios="checkmark.circle.fill" android="check_circle" tamanho={26} cor={c.tint} /> : null}
      </View>
    </Pressable>
  );
}

export function Agenda() {
  const repo = useRepo();
  const c = useCores();
  const agora = repo.agora();
  const hoje = dataISO(agora);
  const [semana, setSemana] = useState(0);
  const [dia, setDia] = useState<string | null>(null);
  const inicio = somarDias(hoje, semana * 7);
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(inicio, i));
  const q = useQuery({ queryKey: ["agenda", inicio], queryFn: () => repo.agenda(inicio, dias[6] ?? inicio) });
  const eventos = useQuery({ queryKey: ["eventos"], queryFn: () => repo.eventos() });
  const ingressos = useQuery({ queryKey: ["meus-ingressos"], queryFn: () => repo.meusIngressos() });
  const inscrito = new Set((ingressos.data ?? []).map((i) => i.evento.id));
  const itens = (q.data ?? []).filter((a) => !dia || dataISO(a.inicio) === dia);
  const temAlgo = new Set((q.data ?? []).map((a) => dataISO(a.inicio)));
  const futuros = (eventos.data ?? []).filter((e) => new Date(e.fim).getTime() > new Date(agora).getTime());
  const nomeDia = (d: string) => { const n = diasEntre(hoje, d); return n === 0 ? "Hoje" : n === 1 ? "Amanhã" : `${diaCurto(d)}, ${partes(`${d}T12:00:00-03:00`).dia}`; };
  const abrir = (a: ItemAgenda) => a.eventoId ? () => router.push({ pathname: "/evento/[id]", params: { id: a.eventoId as string } }) : a.tipo === "celulas" ? () => router.push("/comunidade") : undefined;
  const mudar = (n: number) => { setSemana(semana + n); setDia(null); };
  return (
    <Tela refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={c.tint} />}>
      <Topo
        titulo="Agenda"
        acao={
          <View style={{ flexDirection: "row" }}>
            {([[-1, "chevron.left", "chevron_left", "Semana anterior"], [1, "chevron.right", "chevron_right", "Próxima semana"]] as const).map(([n, ios, android, nome]) => {
              const desligado = n < 0 ? semana === 0 : semana >= 8;
              return (
                <Pressable key={n} disabled={desligado} onPress={() => mudar(n)} accessibilityRole="button" accessibilityLabel={nome} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center", opacity: desligado ? 0.25 : 1 }}>
                  <Icone ios={ios} android={android} tamanho={26} cor={c.labelPrimary} />
                </Pressable>
              );
            })}
          </View>
        }
      />
      <View style={{ flexDirection: "row" }} accessibilityRole="radiogroup" accessibilityLabel="Dia">
        {dias.map((d) => {
          const ativo = dia === d;
          return (
            <Pressable key={d} onPress={() => setDia(ativo ? null : d)} accessibilityRole="radio" accessibilityState={{ checked: ativo }} accessibilityLabel={nomeDia(d)} style={{ flex: 1, alignItems: "center", gap: 6, paddingVertical: 4 }}>
              <Text style={{ fontSize: 13, color: c.labelSecondary }}>{diaCurto(d)}</Text>
              <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: ativo ? c.fillPrimary : d === hoje ? c.tintSoft : "transparent" }}>
                <Text style={{ fontSize: 18, fontWeight: "600", color: ativo ? c.labelOnPrimary : d === hoje ? c.tint : c.labelPrimary }}>{partes(`${d}T12:00:00-03:00`).dia}</Text>
              </View>
              <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: temAlgo.has(d) ? c.tint : "transparent" }} />
            </Pressable>
          );
        })}
      </View>
      {q.isLoading ? <Carregando /> : q.error ? <Erro erro={q.error} tentarDeNovo={() => q.refetch()} /> : itens.length ? (
        <View>
          {itens.map((a, i) => (
            <Linha
              key={a.id}
              titulo={a.titulo}
              subtitulo={[a.local, a.tipo === "evento" ? null : a.observacao].filter(Boolean).join(", ")}
              inicio={
                <View style={{ width: 66 }}>
                  <Texto estilo="headline">{hora(a.inicio)}</Texto>
                  <Texto estilo="footnote" cor="labelSecondary">{nomeDia(dataISO(a.inicio))}</Texto>
                </View>
              }
              ultima={i === itens.length - 1}
              onPress={abrir(a)}
            />
          ))}
        </View>
      ) : <Vazio titulo={dia ? "Nada marcado neste dia" : "Nada marcado nesta semana"} />}
      {futuros.length ? (
        <Secao titulo="Eventos">
          <View style={{ gap: 28 }}>
            {futuros.map((e) => <CartaoEvento key={e.id} id={e.id} titulo={e.titulo} imagem={imagemDoEvento(e)} detalhe={intervalo(e.inicio, e.fim)} inscrito={inscrito.has(e.id)} />)}
          </View>
        </Secao>
      ) : null}
    </Tela>
  );
}
