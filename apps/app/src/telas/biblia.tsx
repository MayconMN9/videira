/** Bíblia: versículo do dia, livros e capítulos, leitor com tamanho de letra, fundo sépia e marcadores. */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LIVROS, type Marcador, abrirReferencia, capituloVizinho, lerReferencia, livro, referenciaHumana, tituloDoCapitulo,
} from "@videira/dados";
import { raio, tipografia } from "@videira/tokens";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, Share, Text, TextInput, View } from "react-native";
import { mensagem, useRepo } from "@/lib/consultas";
import { Botao, Carregando, Erro, Icone, Secao, Segmentado, Tela, Texto, Topo, useSuperficie } from "@/ui";
import { Imagem } from "@/ui/imagem";
import { SERIF, SERIF_FORTE, useCores } from "@/ui/tema";

const CHAVE_ULTIMO = "videira-biblia-ultimo";
const CHAVE_LEITURA = "videira-biblia-leitura";
const CORES: Marcador["cor"][] = ["amarelo", "verde", "azul", "rosa", "laranja"];
const NOME_COR: Record<Marcador["cor"], string> = { amarelo: "Amarelo", verde: "Verde", azul: "Azul", rosa: "Rosa", laranja: "Laranja" };
const TAMANHOS = [0.85, 1, 1.15, 1.3, 1.5];

function useCorDoMarcador() {
  const c = useCores();
  return (cor: Marcador["cor"], sepia = false) => {
    const nome = `highlight${sepia ? "Sepia" : ""}${cor[0]?.toUpperCase()}${cor.slice(1)}` as keyof typeof c;
    return c[nome] ?? c.statusWarningSoft;
  };
}

export function BibliaInicio() {
  const repo = useRepo();
  const c = useCores();
  const corDoMarcador = useCorDoMarcador();
  const [testamento, setTestamento] = useState<"antigo" | "novo">("novo");
  const [busca, setBusca] = useState("");
  const [erroBusca, setErroBusca] = useState<string | null>(null);
  const [ultimo, setUltimo] = useState<string | null>(null);
  const fundo = useSuperficie();
  const continuar = ultimo && abrirReferencia(ultimo) ? ultimo : null;
  const marcadores = useQuery({ queryKey: ["marcadores"], queryFn: () => repo.marcadores() });
  useEffect(() => {
    AsyncStorage.getItem(CHAVE_ULTIMO).then(setUltimo).catch(() => undefined);
  }, []);

  function abrir(texto: string) {
    const r = lerReferencia(texto);
    if (!r) {
      setErroBusca("Não reconheci essa referência. Tente “João 3.16” ou “Sl 23”.");
      return;
    }
    setErroBusca(null);
    router.push({ pathname: "/biblia/[ref]", params: r.versiculo ? { ref: r.capitulo, v: String(r.versiculo) } : { ref: r.capitulo } });
  }

  return (
    <Tela>
      <Topo titulo="Bíblia" />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 52, borderRadius: 999, paddingHorizontal: 18, backgroundColor: fundo }}>
        <Icone ios="magnifyingglass" android="search" tamanho={22} cor={c.labelSecondary} />
        <TextInput
          accessibilityLabel="Ir para uma passagem"
          placeholder="João 3.16"
          placeholderTextColor={c.labelTertiary}
          value={busca}
          onChangeText={(t) => { setBusca(t); setErroBusca(null); }}
          returnKeyType="go"
          autoCorrect={false}
          onSubmitEditing={() => abrir(busca)}
          style={{ flex: 1, minHeight: 52, fontSize: 17, color: c.labelPrimary, ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : {}) }}
        />
        {busca.trim() ? <Pressable onPress={() => abrir(busca)} accessibilityRole="button" accessibilityLabel="Abrir" hitSlop={10}><Icone ios="arrow.right" android="arrow_forward" tamanho={24} cor={c.tint} /></Pressable> : null}
      </View>
      {erroBusca ? <Texto estilo="footnote" cor="statusDanger">{erroBusca}</Texto> : null}

      <Pressable
        onPress={() => router.push({ pathname: "/biblia/[ref]", params: { ref: continuar ?? "PSA.23" } })}
        accessibilityRole="button"
        style={({ pressed }) => ({ marginTop: 8, opacity: pressed ? 0.85 : 1 })}
      >
        <Imagem valor="arte:palavra" style={{ width: "100%", aspectRatio: 1.9, borderRadius: raio.xl }} />
        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 14 }}>
          <View style={{ flex: 1 }}>
            <Texto estilo="subheadline" cor="labelSecondary">{ultimo && continuar ? "Continuar a leitura" : "Leitura de hoje"}</Texto>
            <Text style={{ fontFamily: SERIF_FORTE, fontSize: 24, lineHeight: 32, color: c.labelPrimary }}>{tituloDoCapitulo(continuar ?? "PSA.23")}</Text>
          </View>
          <Icone ios="arrow.right" android="arrow_forward" tamanho={26} cor={c.tint} />
        </View>
      </Pressable>

      {marcadores.data?.length ? (
        <Secao titulo="Marcados">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
            {marcadores.data.slice(0, 8).map((m) => (
              <Pressable key={m.id} onPress={() => abrir(m.referencia)} accessibilityRole="button" style={({ pressed }) => ({ width: 230, minHeight: 130, borderRadius: raio.lg, padding: 16, justifyContent: "space-between", gap: 10, backgroundColor: corDoMarcador(m.cor), opacity: pressed ? 0.8 : 1 })}>
                <Text numberOfLines={3} style={{ fontFamily: SERIF, fontSize: 17, lineHeight: 25, color: c.labelPrimary }}>{m.texto}</Text>
                <Text style={{ fontSize: 13, fontWeight: "600", color: c.labelPrimary }}>{m.referencia}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </Secao>
      ) : null}

      <Secao titulo="Livros">
        <Segmentado rotulo="Testamento" valor={testamento} aoMudar={setTestamento} opcoes={[{ valor: "antigo", nome: "Antigo" }, { valor: "novo", nome: "Novo" }]} />
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {LIVROS.filter((l) => l.testamento === testamento).map((l) => (
            <Pressable
              key={l.codigo}
              accessibilityRole="button"
              onPress={() => (l.capitulos === 1 ? router.push({ pathname: "/biblia/[ref]", params: { ref: `${l.codigo}.1` } }) : router.push({ pathname: "/biblia/livro/[codigo]", params: { codigo: l.codigo } }))}
              style={({ pressed }) => ({ width: "50%", minHeight: 50, justifyContent: "center", opacity: pressed ? 0.5 : 1 })}
            >
              <Texto numberOfLines={1} style={l.nome.length > 14 ? { fontSize: 16, letterSpacing: -0.3 } : undefined}>{l.nome}</Texto>
            </Pressable>
          ))}
        </View>
      </Secao>
    </Tela>
  );
}

export function Livro() {
  const { codigo = "" } = useLocalSearchParams<{ codigo: string }>();
  const c = useCores();
  const fundo = useSuperficie();
  const l = livro(codigo);
  if (!l) return <Tela><Erro erro={new Error("Livro não encontrado.")} /></Tela>;
  return (
    <>
      <Stack.Screen options={{ title: l.nome, headerTitle: "" }} />
      <Tela>
        <Text accessibilityRole="header" style={{ fontFamily: SERIF_FORTE, fontSize: 32, lineHeight: 40, color: c.labelPrimary }}>{l.nome}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", margin: -4 }}>
          {Array.from({ length: l.capitulos }, (_, i) => i + 1).map((n) => (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityLabel={`${l.nome}, capítulo ${n}`}
              onPress={() => router.push({ pathname: "/biblia/[ref]", params: { ref: `${l.codigo}.${n}` } })}
              style={{ width: "20%", padding: 4 }}
            >
              {({ pressed }) => (
                <View style={{ height: 56, borderRadius: raio.lg, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? c.tintSoft : fundo }}>
                  <Text style={{ fontSize: 18, fontWeight: "600", color: c.labelPrimary, fontVariant: ["tabular-nums"] }}>{n}</Text>
                </View>
              )}
            </Pressable>
          ))}
        </View>
      </Tela>
    </>
  );
}

interface Leitura {
  tamanho: number;
  sepia: boolean;
}

export function Leitor() {
  const { ref = "PSA.23", v } = useLocalSearchParams<{ ref: string; v?: string }>();
  const repo = useRepo();
  const qc = useQueryClient();
  const c = useCores();
  const corDoMarcador = useCorDoMarcador();
  const [leitura, setLeitura] = useState<Leitura>({ tamanho: 1, sepia: false });
  const [opcoes, setOpcoes] = useState(false);
  const [selecionado, setSelecionado] = useState<number | null>(v ? Number(v) : null);
  const [aviso, setAviso] = useState<string | null>(null);
  const cap = useQuery({ queryKey: ["capitulo", ref], queryFn: () => repo.capitulo(ref) });
  const marcadores = useQuery({ queryKey: ["marcadores"], queryFn: () => repo.marcadores() });
  const marcar = useMutation({
    mutationFn: (cor: Marcador["cor"]) => {
      const verso = cap.data?.versiculos.find((x) => x.numero === selecionado);
      return repo.salvarMarcador({ referencia: referenciaHumana(ref, selecionado), texto: verso?.texto ?? "", cor });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["marcadores"] });
      if (Platform.OS !== "web") void Haptics.selectionAsync();
      setSelecionado(null);
    },
    onError: (e) => setAviso(mensagem(e)),
  });

  useEffect(() => {
    AsyncStorage.setItem(CHAVE_ULTIMO, ref).catch(() => undefined);
    setSelecionado(v ? Number(v) : null);
  }, [ref, v]);
  useEffect(() => {
    AsyncStorage.getItem(CHAVE_LEITURA)
      .then((t) => t && setLeitura({ tamanho: 1, sepia: false, ...JSON.parse(t) }))
      .catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 2500);
    return () => clearTimeout(t);
  }, [aviso]);
  function mudarLeitura(nova: Leitura) {
    setLeitura(nova);
    AsyncStorage.setItem(CHAVE_LEITURA, JSON.stringify(nova)).catch(() => undefined);
  }

  // Versículos marcados neste capítulo.
  const marcas = new Map<number, Marcador["cor"]>();
  for (const m of marcadores.data ?? []) {
    const r = lerReferencia(m.referencia);
    if (r?.capitulo === ref && r.versiculo) marcas.set(r.versiculo, m.cor);
  }

  const fundo = leitura.sepia ? c.readingSepiaBg : c.readingBg;
  const corTexto = leitura.sepia ? c.readingSepiaText : c.readingText;
  const corNumero = leitura.sepia ? c.readingSepiaVerse : c.readingVerse;
  const corpo = tipografia.readingBody;
  const anterior = capituloVizinho(ref, -1);
  const seguinte = capituloVizinho(ref, 1);
  const verso = cap.data?.versiculos.find((x) => x.numero === selecionado);
  const citacao = verso ? `“${verso.texto}” ${referenciaHumana(ref, verso.numero)} (${cap.data?.versao ?? "ARA"})` : "";

  return (
    <View style={{ flex: 1, backgroundColor: fundo }}>
      <Stack.Screen
        options={{
          title: tituloDoCapitulo(ref),
          headerTitle: "",
          headerStyle: { backgroundColor: fundo },
          headerRight: () => (
            <Pressable
              onPress={() => setOpcoes((x) => !x)}
              accessibilityRole="button"
              accessibilityLabel="Tamanho da letra e cor do fundo"
              hitSlop={8}
              style={{ minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}
            >
              <Icone ios="textformat.size" android="format_size" tamanho={22} cor={c.tint} />
            </Pressable>
          ),
        }}
      />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 12, paddingBottom: 160, gap: 16, maxWidth: 720, width: "100%", alignSelf: "center" }}>
        {opcoes ? (
          <View style={{ backgroundColor: c.bgElevated, borderRadius: raio.lg, padding: 14, gap: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Texto style={{ flex: 1 }}>Tamanho da letra</Texto>
              <Botao titulo="A−" variante="tingida" disabled={leitura.tamanho <= (TAMANHOS[0] ?? 0.85)} onPress={() => mudarLeitura({ ...leitura, tamanho: TAMANHOS[Math.max(0, TAMANHOS.indexOf(leitura.tamanho) - 1)] ?? 1 })} accessibilityLabel="Diminuir a letra" />
              <Botao titulo="A+" variante="tingida" disabled={leitura.tamanho >= (TAMANHOS[TAMANHOS.length - 1] ?? 1.5)} onPress={() => mudarLeitura({ ...leitura, tamanho: TAMANHOS[Math.min(TAMANHOS.length - 1, TAMANHOS.indexOf(leitura.tamanho) + 1)] ?? 1 })} accessibilityLabel="Aumentar a letra" />
            </View>
            <Segmentado
              rotulo="Fundo da leitura"
              valor={leitura.sepia ? "sepia" : "padrao"}
              aoMudar={(x) => mudarLeitura({ ...leitura, sepia: x === "sepia" })}
              opcoes={[{ valor: "padrao", nome: "Padrão" }, { valor: "sepia", nome: "Sépia" }]}
            />
          </View>
        ) : null}

        {cap.isLoading ? <Carregando /> : cap.error ? <Erro erro={cap.error} tentarDeNovo={() => cap.refetch()} /> : cap.data ? (
          <>
            <View>
              <Text style={{ fontFamily: SERIF_FORTE, fontSize: 32 * leitura.tamanho, lineHeight: 42 * leitura.tamanho, color: corTexto }} accessibilityRole="header">
                {cap.data.titulo}
              </Text>
              {cap.data.subtitulo ? (
                <Text style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 16 * leitura.tamanho, lineHeight: 24 * leitura.tamanho, color: corNumero, marginTop: 4 }}>{cap.data.subtitulo}</Text>
              ) : null}
            </View>
                        {cap.data.versiculos.length ? (
              <Text style={{ fontFamily: SERIF, fontSize: corpo.fontSize * leitura.tamanho, lineHeight: corpo.lineHeight * leitura.tamanho, color: corTexto }} maxFontSizeMultiplier={1.6}>
                {cap.data.versiculos.map((x) => {
                  const marca = marcas.get(x.numero);
                  const ativo = selecionado === x.numero;
                  return (
                    <Text
                      key={x.numero}
                      onPress={() => setSelecionado(ativo ? null : x.numero)}
                      // Na web, "button" vira bloco e quebra a linha; "link" corre junto com o texto.
                      accessibilityRole={Platform.OS === "web" ? "link" : "button"}
                      accessibilityLabel={`Versículo ${x.numero}. ${x.texto}`}
                      style={{
                        backgroundColor: marca ? corDoMarcador(marca, leitura.sepia) : undefined,
                        textDecorationLine: ativo ? "underline" : "none",
                        textDecorationStyle: "dotted",
                        textDecorationColor: corNumero,
                      }}
                    >
                      <Text style={{ fontSize: 13 * leitura.tamanho, fontWeight: "700", color: corNumero }}>{x.numero}{"\u00a0\u202f"}</Text>
                      {x.texto}{" "}
                    </Text>
                  );
                })}
              </Text>
            ) : null}
            <Texto estilo="footnote" cor="labelSecondary">{cap.data.versao === "ARA" ? "Almeida Revista e Atualizada (ARA)" : cap.data.versao}</Texto>
            {cap.data.aviso ? <Texto estilo="footnote" cor="labelSecondary">{cap.data.aviso}</Texto> : null}
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              {anterior ? <Botao titulo={`‹ ${tituloDoCapitulo(anterior)}`} variante="tingida" onPress={() => router.replace({ pathname: "/biblia/[ref]", params: { ref: anterior } })} /> : <View />}
              {seguinte ? <Botao titulo={`${tituloDoCapitulo(seguinte)} ›`} variante="tingida" onPress={() => router.replace({ pathname: "/biblia/[ref]", params: { ref: seguinte } })} /> : null}
            </View>
          </>
        ) : null}
      </ScrollView>

      {verso ? (
        <View
          style={{
            position: "absolute", left: 12, right: 12, bottom: Platform.OS === "web" ? 96 : 24, backgroundColor: c.bgElevated, borderRadius: raio.xl,
            padding: 14, gap: 12, borderWidth: 1, borderColor: c.separator, boxShadow: "0 8px 24px rgba(0,0,0,0.16)", maxWidth: 560, alignSelf: "center",
          }}
        >
          <Texto estilo="subheadline" style={{ fontWeight: "600" }}>{referenciaHumana(ref, verso.numero)}</Texto>
          <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }} accessibilityRole="radiogroup" accessibilityLabel="Cor do marcador">
            {CORES.map((cor) => (
              <Pressable
                key={cor}
                onPress={() => marcar.mutate(cor)}
                accessibilityRole="button"
                accessibilityLabel={`Marcar de ${NOME_COR[cor].toLowerCase()}`}
                style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: corDoMarcador(cor, leitura.sepia), borderWidth: marcas.get(verso.numero) === cor ? 3 : 1, borderColor: marcas.get(verso.numero) === cor ? c.tint : c.separator }}
              />
            ))}
          </View>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            <Botao
              titulo="Copiar"
              variante="tingida"
              icone={<Icone ios="doc.on.doc" android="content_copy" tamanho={18} cor={c.tint} />}
              onPress={async () => {
                await Clipboard.setStringAsync(citacao);
                if (Platform.OS !== "web") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setAviso("Versículo copiado.");
                setSelecionado(null);
              }}
            />
            <Botao
              titulo="Compartilhar"
              variante="tingida"
              icone={<Icone ios="square.and.arrow.up" android="share" tamanho={18} cor={c.tint} />}
              onPress={() => Share.share({ message: citacao }).catch(() => undefined)}
            />
            <Botao titulo="Fechar" variante="simples" onPress={() => setSelecionado(null)} />
          </View>
        </View>
      ) : aviso ? (
        <Pressable
          onPress={() => setAviso(null)}
          accessibilityLiveRegion="polite"
          style={{ position: "absolute", left: 24, right: 24, bottom: Platform.OS === "web" ? 96 : 24, backgroundColor: c.labelPrimary, borderRadius: raio.md, padding: 12, alignItems: "center" }}
        >
          <Text style={{ color: c.bgBase, fontSize: 15 }}>{aviso}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
