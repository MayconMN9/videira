/** Início: o que a igreja quer contar (com imagem), um toque para o que se usa toda semana e o versículo do dia. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type Aviso, contasParaLembrar, dataISO, diaRelativo, diasEntre, hora, imagemDoAviso, momentoAoVivo, podeAprovar, primeiroNome, quando, saudacao, veTesouraria,
} from "@videira/dados";
import { raio } from "@videira/tokens";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from "react";
import { Platform, Pressable, RefreshControl, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { compartilharCartao } from "@/lib/cartao";
import { mensagem, useRecarregar, useRepo } from "@/lib/consultas";
import { usePessoa } from "@/lib/sessao";
import { Botao, Carregando, Erro, Icone, Linha, Tela, Texto, Topo, Vazio, useSuperficie } from "@/ui";
import { vibrar } from "@/lib/vibrar";
import { ARTE_VIDEIRA, Imagem } from "@/ui/imagem";
import { Espera, Folhas, Pulo, Toque } from "@/ui/movimento";
import { SERIF_FORTE, useCores } from "@/ui/tema";

/** Quantas coisas esperam por quem lidera: despesas para aprovar e contas vencendo. */
export function usePendencias() {
  const repo = useRepo();
  const pessoa = usePessoa();
  const tesouraria = pessoa ? veTesouraria(pessoa) : false;
  const despesas = useQuery({ queryKey: ["despesas-para-aprovar"], queryFn: () => repo.despesasParaAprovar(), enabled: tesouraria });
  const contas = useQuery({ queryKey: ["contas-a-pagar"], queryFn: () => repo.contasAPagar(), enabled: tesouraria });
  const aprovar = pessoa ? (despesas.data ?? []).filter((d) => podeAprovar(pessoa, d.lancamento).pode).length : 0;
  const vencendo = contasParaLembrar((contas.data ?? []).filter((l) => l.situacao === "aprovado"), dataISO(repo.agora())).length;
  return { aprovar, vencendo, total: aprovar + vencendo };
}

function Sino({ novos }: { novos: number }) {
  const c = useCores();
  return (
    <Pressable
      onPress={() => router.push("/avisos")}
      accessibilityRole="button"
      accessibilityLabel={novos ? `Avisos, ${novos} novos` : "Avisos"}
      hitSlop={6}
      style={({ pressed }) => ({ width: 44, height: 44, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.5 : 1 })}
    >
      <Icone ios="bell" android="notifications" tamanho={26} cor={c.labelPrimary} />
      {novos ? <View style={{ position: "absolute", top: 8, right: 9, width: 11, height: 11, borderRadius: 6, backgroundColor: c.accentMagenta, borderWidth: 2, borderColor: c.bgBase }} /> : null}
    </Pressable>
  );
}

const abrirAviso = (a: Aviso) => router.push({ pathname: "/aviso/[id]", params: { id: a.id } });

/** Selo só quando muda o que a pessoa faz: urgente, ou recado da própria célula. */
function Etiqueta({ aviso }: { aviso: Aviso }) {
  const c = useCores();
  const texto = aviso.tipo === "urgente" ? "Urgente" : aviso.publico === "celula" ? "Sua célula" : null;
  if (!texto) return null;
  return (
    <View style={{ position: "absolute", left: 14, top: 14, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: aviso.tipo === "urgente" ? c.fillDanger : c.bgBase }}>
      <Text style={{ fontSize: 13, fontWeight: "700", color: aviso.tipo === "urgente" ? c.labelOnDanger : c.labelPrimary }}>{texto}</Text>
    </View>
  );
}

function Destaques({ avisos }: { avisos: Aviso[] }) {
  const c = useCores();
  const { width } = useWindowDimensions();
  const [pagina, setPagina] = useState(0);
  const rolo = useRef<ComponentRef<typeof ScrollView>>(null);
  const largura = Math.min(width, 640) - 40;
  const passo = largura + 12;
  return (
    <View style={{ gap: 14 }}>
      <ScrollView
        ref={rolo}
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={passo}
        onScroll={(e) => setPagina(Math.max(0, Math.min(avisos.length - 1, Math.round(e.nativeEvent.contentOffset.x / passo))))}
        scrollEventThrottle={32}
        style={{ marginHorizontal: width >= 900 ? 0 : -20 }}
        contentContainerStyle={{ gap: 12, paddingHorizontal: width >= 900 ? 0 : 20 }}
      >
        {avisos.map((a) => (
          <Toque key={a.id} onPress={() => abrirAviso(a)} accessibilityRole="button" accessibilityLabel={`${a.titulo}. ${a.texto}`} style={{ width: largura, gap: 12 }}>
            <View>
              <Imagem valor={imagemDoAviso(a)} style={{ width: "100%", aspectRatio: 1.42, borderRadius: raio.xl }} />
              <Etiqueta aviso={a} />
            </View>
            <Text numberOfLines={2} maxFontSizeMultiplier={1.6} style={{ fontFamily: SERIF_FORTE, fontSize: 23, lineHeight: 30, color: c.labelPrimary }}>{a.titulo}</Text>
          </Toque>
        ))}
      </ScrollView>
      {avisos.length > 1 ? (
        <View style={{ flexDirection: "row", alignItems: "center", minHeight: width >= 900 ? 44 : undefined }}>
          <View style={{ flex: 1, flexDirection: "row", gap: 6 }} accessible={false}>
            {avisos.map((a, i) => <View key={a.id} style={{ width: i === pagina ? 20 : 7, height: 7, borderRadius: 4, backgroundColor: i === pagina ? c.tint : c.separator }} />)}
          </View>
          {/* No computador não dá para arrastar com o dedo: setas. */}
          {width >= 900 ? ([[-1, "chevron_left", "Aviso anterior"], [1, "chevron_right", "Próximo aviso"]] as const).map(([n, icone, nome]) => {
            const desligado = pagina + n < 0 || pagina + n >= avisos.length;
            return (
              <Pressable key={n} disabled={desligado} accessibilityRole="button" accessibilityLabel={nome} onPress={() => rolo.current?.scrollTo({ x: (pagina + n) * passo, animated: true })} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center", opacity: desligado ? 0.25 : 1 }}>
                <Icone ios={n < 0 ? "chevron.left" : "chevron.right"} android={icone} tamanho={26} cor={c.labelPrimary} />
              </Pressable>
            );
          }) : null}
        </View>
      ) : null}
    </View>
  );
}

function Atalho({ titulo, ios, android, forte = false, onPress }: { titulo: string; ios: string; android: string; forte?: boolean; onPress: () => void }) {
  const c = useCores();
  const fundo = useSuperficie();
  return (
    <Toque afunda={0.92} onPress={onPress} accessibilityRole="button" style={{ flex: 1, alignItems: "center", gap: 8 }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", backgroundColor: forte ? c.fillPrimary : fundo }}>
        <Icone ios={ios} android={android} tamanho={28} cor={forte ? c.labelOnPrimary : c.tint} />
      </View>
      <Texto estilo="footnote" style={{ fontWeight: "600", textAlign: "center" }}>{titulo}</Texto>
    </Toque>
  );
}

/** Uma hora da agenda. Hoje e na hora, a linha conta o que está acontecendo. */
export function LinhaDeHorario({ inicio, fim, titulo, detalhe, ultima, onPress, acao }: { inicio: string; fim?: string | null; titulo: string; detalhe?: string | null; ultima?: boolean; onPress?: () => void; acao?: ReactNode }) {
  const c = useCores();
  const agora = useRepo().agora();
  const m = momentoAoVivo(inicio, fim ?? null, agora);
  return (
    <Linha
      titulo={titulo}
      subtitulo={m ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          {m.agora ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.accentMagenta }} /> : null}
          <Texto estilo="footnote" cor="tint" style={{ fontWeight: "600" }}>{m.texto}</Texto>
        </View>
      ) : detalhe ?? undefined}
      inicio={
        <View style={{ width: 66 }}>
          <Texto estilo="headline">{hora(inicio)}</Texto>
          <Texto estilo="footnote" cor="labelSecondary">{diaRelativo(inicio, agora)}</Texto>
        </View>
      }
      ultima={ultima}
      onPress={onPress}
      acao={acao}
    />
  );
}

function Vai() {
  const c = useCores();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44 }}>
      <Icone ios="checkmark.circle.fill" android="check_circle" tamanho={22} cor={c.tint} />
      <Texto estilo="headline" cor="tint">Você vai</Texto>
    </View>
  );
}

/** O Início em branco, já no lugar certo, para nada pular quando chega. */
function EsperaDoInicio() {
  const { width } = useWindowDimensions();
  const largura = Math.min(width, 640) - 40;
  return (
    <View accessible accessibilityLabel="Carregando" style={{ gap: 14 }}>
      <Espera altura={largura / 1.42} canto={raio.xl} />
      <Espera altura={26} largura="72%" />
      <View style={{ flexDirection: "row", justifyContent: "space-around", marginTop: 20 }}>
        {[0, 1, 2].map((i) => <Espera key={i} altura={64} largura={64} canto={32} />)}
      </View>
      <Espera altura={52} style={{ marginTop: 20 }} />
      <Espera altura={52} />
    </View>
  );
}

export function Inicio() {
  const repo = useRepo();
  const recarregar = useRecarregar();
  const pessoa = usePessoa();
  const c = useCores();
  const agora = repo.agora();
  const q = useQuery({ queryKey: ["inicio"], queryFn: () => repo.inicio() });
  const avisos = useQuery({ queryKey: ["avisos"], queryFn: () => repo.avisos() });
  const pendencias = usePendencias();
  const d = q.data;
  const celula = d?.minhaCelula;
  const encontro = celula?.proximo;
  const lidero = Boolean(pessoa && celula?.celula.lideres.some((l) => l.id === pessoa.id));
  const vou = useMutation({ mutationFn: () => repo.confirmarPresenca(encontro?.id ?? "", true), onSuccess: () => void recarregar() });
  const recentes = (avisos.data ?? []).filter((a) => diasEntre(dataISO(a.publicadoEm), dataISO(agora)) <= 14);
  // Urgente novo vem primeiro; depois os não lidos; no máximo quatro, para ninguém precisar caçar.
  const peso = (a: Aviso) => (a.lido ? 2 : a.tipo === "urgente" ? 0 : 1);
  const destaques = [...recentes].sort((a, b) => peso(a) - peso(b) || b.publicadoEm.localeCompare(a.publicadoEm)).slice(0, 4);

  return (
    <Tela refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void recarregar()} tintColor={c.tint} />}>
      <Topo titulo={pessoa ? `${saudacao(agora)}, ${primeiroNome(pessoa.nome)}` : "Início"} acao={<Sino novos={d?.avisosNaoLidos ?? 0} />} />
      {pendencias.total ? (
        <Toque
          onPress={() => router.push("/voce/gestao")}
          accessibilityRole="button"
          style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 26, backgroundColor: c.tintSoft}}
        >
          <Texto estilo="headline" style={{ flex: 1, color: c.tint }}>{pendencias.total === 1 ? "1 tarefa espera por você" : `${pendencias.total} tarefas esperam por você`}</Texto>
          <Icone ios="arrow.right" android="arrow_forward" tamanho={20} cor={c.tint} />
        </Toque>
      ) : null}
      {q.isLoading || avisos.isLoading ? <EsperaDoInicio /> : q.error ? <Erro erro={q.error} tentarDeNovo={() => q.refetch()} /> : d ? (
        <>
          {destaques.length ? <Destaques avisos={destaques} /> : null}

          <View style={{ flexDirection: "row", marginTop: 16 }}>
            <Atalho titulo="Contribuir" ios="heart.fill" android="favorite" forte onPress={() => router.push("/contribuir")} />
            <Atalho titulo="Minha célula" ios="person.3" android="groups" onPress={() => router.push("/comunidade")} />
            {d.ingressosAtivos ? <Atalho titulo="Ingressos" ios="ticket" android="confirmation_number" onPress={() => router.push("/ingressos")} /> : <Atalho titulo="Eventos" ios="star" android="event" onPress={() => router.push("/agenda")} />}
          </View>

          <View style={{ marginTop: 12 }}>
            {d.proximoCulto ? (
              <LinhaDeHorario inicio={d.proximoCulto.inicio} fim={d.proximoCulto.fim} titulo={d.proximoCulto.titulo} detalhe={d.proximoCulto.observacao ?? d.proximoCulto.local} ultima={!encontro} onPress={() => router.push("/agenda")} />
            ) : null}
            {celula && encontro ? (
              <LinhaDeHorario
                inicio={encontro.inicio}
                titulo={celula.celula.nome}
                detalhe={encontro.local?.split(" · ")[0]}
                ultima
                onPress={() => router.push(lidero ? "/voce/chamada" : "/comunidade")}
                acao={lidero ? undefined : encontro.euConfirmei ? (
                  vou.isSuccess ? <Folhas alcance={54}><Vai /></Folhas> : <Vai />
                ) : <Botao titulo="Eu vou" variante="tingida" carregando={vou.isPending} onPress={() => { vibrar(); vou.mutate(); }} />}
              />
            ) : null}
          </View>

          {d.versiculo ? (
            <Toque
              afunda={0.985}
              accessibilityRole="button"
              accessibilityLabel={`Versículo do dia. ${d.versiculo.texto} ${d.versiculo.referencia}`}
              onPress={() => router.push("/versiculo")}
              style={{ marginTop: 8, borderRadius: raio.xl, overflow: "hidden" }}
            >
              <Imagem valor="arte:videira" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
              <View style={{ paddingHorizontal: 24, paddingTop: 210, paddingBottom: 24, gap: 10, backgroundColor: "rgba(6,42,25,0.28)" }}>
                <Text maxFontSizeMultiplier={1.5} style={{ fontFamily: SERIF_FORTE, fontSize: 25, lineHeight: 34, color: "#ffffff" }}>{d.versiculo.texto}</Text>
                <Text style={{ fontSize: 15, color: "#DDF2E4" }}>{d.versiculo.referencia} ({d.versiculo.versao})</Text>
              </View>
            </Toque>
          ) : null}
        </>
      ) : null}
    </Tela>
  );
}

// ------------------------------------------------------------------ lista e página do aviso

export function Avisos() {
  const repo = useRepo();
  const c = useCores();
  const agora = repo.agora();
  const q = useQuery({ queryKey: ["avisos"], queryFn: () => repo.avisos() });
  if (q.isLoading) return <Tela><Carregando /></Tela>;
  if (q.error) return <Tela><Erro erro={q.error} tentarDeNovo={() => q.refetch()} /></Tela>;
  const lista = q.data ?? [];
  return (
    <Tela contentContainerStyle={{ gap: 4 }}>
      {!lista.length ? <Vazio titulo="Nenhum aviso por enquanto" texto="Os avisos da igreja e da sua célula aparecem aqui." /> : null}
      {[{ nome: "Novos", itens: lista.filter((a) => !a.lido) }, { nome: "Já vistos", itens: lista.filter((a) => a.lido) }].filter((g) => g.itens.length).map((g, n) => (
        <View key={g.nome} style={{ marginTop: n ? 24 : 0 }}>
          {n || lista.some((a) => !a.lido) ? <Texto estilo="title3" accessibilityRole="header" style={{ marginBottom: 4 }}>{g.nome}</Texto> : null}
          {g.itens.map((a) => (
            <Toque key={a.id} onPress={() => abrirAviso(a)} accessibilityRole="button" accessibilityLabel={`${a.lido ? "" : "Novo. "}${a.tipo === "urgente" ? "Urgente. " : ""}${a.titulo}`} style={{ flexDirection: "row", gap: 16, paddingVertical: 12, alignItems: "center" }}>
              <Imagem valor={imagemDoAviso(a)} style={{ width: 96, height: 96, borderRadius: raio.lg }} />
              <View style={{ flex: 1, gap: 4 }}>
                {a.tipo === "urgente" ? <Texto estilo="footnote" cor="statusDanger" style={{ fontWeight: "700" }}>Urgente</Texto> : null}
                <Texto estilo="headline" numberOfLines={3} style={{ fontWeight: a.lido ? "400" : "600" }}>{a.titulo}</Texto>
                <Texto estilo="footnote" cor="labelSecondary">{a.origem ?? a.autorNome}, {quando(a.publicadoEm, agora)}</Texto>
              </View>
              {!a.lido ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.accentMagenta }} /> : null}
            </Toque>
          ))}
        </View>
      ))}
    </Tela>
  );
}

/** Botão redondo de voltar sobre a imagem, nas páginas com foto no topo. */
export function VoltarSobreImagem({ para }: { para: "/" | "/avisos" | "/agenda" | "/explorar" }) {
  const c = useCores();
  const topo = useSafeAreaInsets().top;
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace(para))}
      accessibilityRole="button"
      accessibilityLabel="Voltar"
      style={{ position: "absolute", top: topo + 12, left: 16, width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: c.bgBase }}
    >
      <Icone ios="chevron.left" android="arrow_back" tamanho={22} cor={c.labelPrimary} />
    </Pressable>
  );
}

export function PaginaDoAviso() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const repo = useRepo();
  const qc = useQueryClient();
  const c = useCores();
  const q = useQuery({ queryKey: ["avisos"], queryFn: () => repo.avisos() });
  const a = q.data?.find((x) => x.id === id);
  const marcado = useRef(false);
  useEffect(() => {
    if (!a || a.lido || marcado.current) return;
    marcado.current = true;
    repo.marcarAvisosLidos([a.id]).then(() => qc.invalidateQueries()).catch(() => undefined);
  }, [a, repo, qc]);
  if (q.isLoading) return <Tela><Carregando /></Tela>;
  if (!a) return <Tela><Stack.Screen options={{ headerShown: true }} /><Vazio titulo="Este aviso não está mais disponível" /></Tela>;
  return (
    <View style={{ flex: 1, backgroundColor: c.bgBase }}>
      <Tela contentInsetAdjustmentBehavior="never" contentContainerStyle={{ padding: 0, gap: 0 }}>
        <Imagem valor={imagemDoAviso(a)} style={{ width: "100%", aspectRatio: 1.15 }} />
        <View style={{ padding: 24, gap: 14 }}>
          {a.tipo === "urgente" ? <Texto estilo="headline" cor="statusDanger">Urgente</Texto> : null}
          <Text accessibilityRole="header" style={{ fontFamily: SERIF_FORTE, fontSize: 30, lineHeight: 38, color: c.labelPrimary }}>{a.titulo}</Text>
          <Texto style={{ fontSize: 18, lineHeight: 28 }}>{a.texto}</Texto>
          <Texto estilo="footnote" cor="labelSecondary">{a.origem ?? a.autorNome}, {quando(a.publicadoEm, repo.agora())}{new Date(a.publicadoEm).getTime() < new Date(repo.agora()).getTime() - 86_400_000 ? "" : `, ${hora(a.publicadoEm)}`}</Texto>
          {a.eventoId ? <Botao titulo="Ver o evento" bloco style={{ marginTop: 8 }} onPress={() => router.push({ pathname: "/evento/[id]", params: { id: a.eventoId as string } })} /> : null}
        </View>
      </Tela>
      <VoltarSobreImagem para="/avisos" />
    </View>
  );
}

/** O versículo do dia em tela cheia, para ler com calma e mandar para alguém. */
export function VersiculoDoDia() {
  const repo = useRepo();
  const c = useCores();
  const cartao = useRef<ComponentRef<typeof View>>(null);
  const { bottom, top } = useSafeAreaInsets();
  const [montando, setMontando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["versiculo"], queryFn: () => repo.versiculoDoDia() });
  const v = q.data;
  async function mandar() {
    if (!v) return;
    setMontando(true);
    setErro(null);
    try {
      await compartilharCartao(cartao, { texto: v.texto, referencia: `${v.referencia} (${v.versao})`, arte: ARTE_VIDEIRA });
      vibrar();
    } catch (e) {
      setErro(mensagem(e));
    } finally {
      setMontando(false);
    }
  }
  return (
    <View style={{ flex: 1, backgroundColor: "#062A19", overflow: "hidden" }}>
      <View ref={cartao} collapsable={false} style={{ flex: 1, backgroundColor: "#062A19", justifyContent: "flex-end" }}>
        <Imagem valor="arte:videira" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(6,42,25,0.5)" }} />
        {v ? (
          <Pulo style={{ width: "100%", maxWidth: 640, alignSelf: "center", paddingHorizontal: 28, paddingBottom: 64, paddingTop: top + 80, gap: 16 }}>
            <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={{ fontFamily: SERIF_FORTE, fontSize: v.texto.length > 160 ? 26 : 38, lineHeight: v.texto.length > 160 ? 37 : 50, color: "#ffffff" }}>{v.texto}</Text>
            <Text style={{ fontSize: 17, color: "#DDF2E4" }}>{v.referencia} ({v.versao})</Text>
          </Pulo>
        ) : null}
      </View>
      <View style={{ marginTop: -32, borderTopLeftRadius: 32, borderTopRightRadius: 32, backgroundColor: c.bgBase, paddingHorizontal: 24, paddingTop: 24, paddingBottom: Platform.OS === "web" ? 92 : bottom + 16 }}>
        <View style={{ width: "100%", maxWidth: 480, alignSelf: "center", gap: 8 }}>
          {erro ? <Texto accessibilityRole="alert" cor="statusDanger" style={{ textAlign: "center" }}>{erro}</Texto> : null}
          <Botao titulo="Enviar como imagem" bloco carregando={montando} disabled={!v} icone={<Icone ios="square.and.arrow.up" android="share" tamanho={20} cor={c.labelOnPrimary} />} onPress={mandar} />
          <Botao titulo="Ler o capítulo" variante="simples" bloco onPress={() => router.push({ pathname: "/biblia/[ref]", params: { ref: v?.capitulo ?? "PSA.23" } })} />
        </View>
      </View>
      <VoltarSobreImagem para="/" />
    </View>
  );
}
