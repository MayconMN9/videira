/** Componentes do app, só com tokens do Design System. Toque mínimo de 44 pt, texto que cresce com a fonte do sistema. */
import { diaCurto, iniciais, mesCurto, mesISO, partes } from "@videira/dados";
import { type Cores, medida, raio, tipografia } from "@videira/tokens";
import { SymbolView } from "expo-symbols";
import { type ReactNode, useEffect, useRef } from "react";
import {
  ActivityIndicator, Animated, Platform, Pressable, type PressableProps, ScrollView, StyleSheet, type ScrollViewProps, Text, TextInput,
  type TextInputProps, type TextProps, View, type ViewProps, type ViewStyle,
} from "react-native";
import { vibrar } from "@/lib/vibrar";
import { Toque, useMenosMovimento } from "./movimento";
import { type EstiloTexto, SERIF, SERIF_FORTE, useCores, useEscuro } from "./tema";

// ------------------------------------------------------------------ texto e ícone

export function Texto({ estilo = "body", cor = "labelPrimary", style, ...props }: TextProps & { estilo?: EstiloTexto; cor?: keyof Cores }) {
  const c = useCores();
  const t = tipografia[estilo];
  const serif = t.familia === "serif";
  return (
    <Text
      style={[
        { fontSize: t.fontSize, lineHeight: t.lineHeight, color: c[cor] },
        serif ? { fontFamily: Number(t.fontWeight) >= 600 ? SERIF_FORTE : SERIF } : { fontWeight: t.fontWeight as "400" },
        style,
      ]}
      maxFontSizeMultiplier={2}
      {...props}
    />
  );
}

/** Ícone do sistema: SF Symbols no iPhone, Material Symbols no Android e na web. */
export function Icone({ ios, android, tamanho = 20, cor }: { ios: string; android: string; tamanho?: number; cor?: string }) {
  const c = useCores();
  return (
    <SymbolView
      name={{ ios, android, web: android } as never}
      size={tamanho}
      tintColor={cor ?? c.labelPrimary}
      fallback={<View style={{ width: tamanho, height: tamanho }} />}
    />
  );
}

// ------------------------------------------------------------------ telas e cartões

export function Tela({ children, style, contentContainerStyle, ...props }: ScrollViewProps & { children: ReactNode }) {
  const c = useCores();
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      style={[{ flex: 1, backgroundColor: c.bgBase }, style]}
      contentContainerStyle={[{ padding: 20, paddingTop: 8, paddingBottom: Platform.OS === "web" ? 112 : 40, gap: 16, width: "100%", maxWidth: 640, alignSelf: "center" }, contentContainerStyle]}
      {...props}
    >
      {children}
    </ScrollView>
  );
}

/** Fundo de um bloco que precisa se destacar da página branca (ou preta, no escuro). */
export function useSuperficie() {
  const c = useCores();
  return useEscuro() ? c.bgElevated : c.bgGrouped;
}

/** Título das cinco abas, com uma ação no canto quando faz falta. */
export function Topo({ titulo, acao }: { titulo: string; acao?: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48, marginTop: 20 }}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.6} style={{ flex: 1, fontFamily: SERIF_FORTE, fontSize: 32, lineHeight: 40, color: useCores().labelPrimary }}>{titulo}</Text>
      {acao}
    </View>
  );
}

export function Cartao({ children, style, ...props }: ViewProps & { children: ReactNode }) {
  const fundo = useSuperficie();
  return (
    <View style={[{ backgroundColor: fundo, borderRadius: raio.lg, padding: 18, gap: 4 }, style]} {...props}>
      {children}
    </View>
  );
}

export function Secao({ titulo, children, acao }: { titulo: string; children: ReactNode; acao?: ReactNode }) {
  return (
    <View style={{ gap: 10, marginTop: 20 }}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Texto estilo="title3" style={{ flex: 1 }} accessibilityRole="header">
          {titulo}
        </Texto>
        {acao}
      </View>
      {children}
    </View>
  );
}

export function Kicker({ children, cor = "tint", icone }: { children: ReactNode; cor?: keyof Cores; icone?: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 4 }}>
      {icone}
      <Texto estilo="footnote" cor={cor} style={{ fontWeight: "600" }}>
        {children}
      </Texto>
    </View>
  );
}

// ------------------------------------------------------------------ botões

type VarianteBotao = "primaria" | "tingida" | "simples" | "perigo" | "perigo-suave";

export function Botao({
  titulo,
  variante = "primaria",
  bloco = false,
  carregando = false,
  icone,
  style,
  disabled,
  ...props
}: PressableProps & { titulo: string; variante?: VarianteBotao; bloco?: boolean; carregando?: boolean; icone?: ReactNode; style?: ViewStyle }) {
  const c = useCores();
  const fundo = { primaria: c.fillPrimary, tingida: c.tintSoft, simples: "transparent", perigo: c.fillDanger, "perigo-suave": c.statusDangerSoft }[variante];
  const texto = { primaria: c.labelOnPrimary, tingida: c.tint, simples: c.tint, perigo: c.labelOnDanger, "perigo-suave": c.statusDanger }[variante];
  const desligado = disabled || carregando;
  return (
    <Toque
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(desligado), busy: carregando }}
      disabled={desligado}
      style={({ pressed }) => [
        {
          minHeight: bloco ? medida.buttonHeight : medida.touchMin,
          borderRadius: 999,
          paddingHorizontal: variante === "simples" ? 8 : 20,
          backgroundColor: desligado ? c.fillControl : pressed && variante === "primaria" ? c.fillPrimaryPressed : fundo,
          opacity: pressed && variante !== "primaria" ? 0.7 : 1,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          alignSelf: bloco ? "stretch" : "auto",
        },
        style,
      ]}
      {...props}
    >
      {carregando ? <ActivityIndicator color={texto} /> : icone}
      <Texto estilo="headline" style={{ color: desligado ? c.labelDisabled : texto, textAlign: "center" }}>
        {titulo}
      </Texto>
    </Toque>
  );
}

// ------------------------------------------------------------------ listas

export function Grupo({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  // Lista direto na página, só com linhas finas. Vira bloco quando a tela pede um fundo.
  return <View style={[style?.backgroundColor ? { borderRadius: raio.lg, overflow: "hidden", paddingHorizontal: 16 } : null, style]}>{children}</View>;
}

export function Linha({
  titulo,
  subtitulo,
  valor,
  inicio,
  contador,
  seta = true,
  ultima = false,
  destrutiva = false,
  onPress,
  direita,
  acao,
}: {
  titulo: string;
  subtitulo?: ReactNode;
  valor?: string;
  inicio?: ReactNode;
  contador?: number;
  seta?: boolean;
  ultima?: boolean;
  destrutiva?: boolean;
  onPress?: () => void;
  direita?: ReactNode;
  /** Botão próprio da linha. Fica fora do toque da linha, para o leitor de tela achar os dois. */
  acao?: ReactNode;
}) {
  const c = useCores();
  const linha = (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={[titulo, typeof subtitulo === "string" ? subtitulo : null, valor, contador ? `${contador} pendentes` : null].filter(Boolean).join(", ")}
      style={({ pressed }) => ({ flex: acao ? 1 : undefined, minHeight: medida.rowMinHeight, flexDirection: "row", alignItems: "center", gap: 14, opacity: pressed ? 0.55 : 1 })}
    >
      {inicio}
      <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 14, borderBottomWidth: ultima || acao ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.separator, minHeight: 56 }}>
        <View style={{ flex: 1 }}>
          <Texto style={destrutiva ? { color: c.statusDanger, fontWeight: "600" } : undefined}>{titulo}</Texto>
          {subtitulo ? typeof subtitulo === "string" ? <Texto estilo="footnote" cor="labelSecondary">{subtitulo}</Texto> : subtitulo : null}
        </View>
        {valor ? <Texto estilo="subheadline" cor="labelSecondary">{valor}</Texto> : null}
        {contador ? <Contador n={contador} /> : null}
        {direita}
        {seta && onPress && !acao ? <Icone ios="chevron.right" android="chevron_right" tamanho={14} cor={c.iconSubtle} /> : null}
      </View>
    </Pressable>
  );
  if (!acao) return linha;
  return <View style={{ flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: ultima ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.separator }}>{linha}{acao}</View>;
}

export function Contador({ n }: { n: number }) {
  const c = useCores();
  return (
    <View style={{ minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 999, backgroundColor: c.fillPrimary, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: c.labelOnPrimary, fontSize: 13, fontWeight: "700" }}>{n}</Text>
    </View>
  );
}

export function Avatar({ iniciais, tamanho = 36, magenta = false }: { iniciais: string; tamanho?: number; magenta?: boolean }) {
  const c = useCores();
  return (
    <View accessible={false} style={{ width: tamanho, height: tamanho, borderRadius: tamanho / 2, backgroundColor: magenta ? c.accentMagentaSoft : c.tintSoft, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: magenta ? c.labelPrimary : c.tint, fontWeight: "700", fontSize: tamanho > 44 ? 20 : 13 }}>{iniciais}</Text>
    </View>
  );
}

// ------------------------------------------------------------------ selos, chips, campos

export type TomSelo = "sucesso" | "atencao" | "erro" | "info" | "neutro";

export function Selo({ texto, tom = "neutro" }: { texto: string; tom?: TomSelo }) {
  const c = useCores();
  const [fundo, cor] = {
    sucesso: [c.tintSoft, c.statusSuccess],
    atencao: [c.statusWarningSoft, c.statusWarning],
    erro: [c.statusDangerSoft, c.statusDanger],
    info: [c.statusInfoSoft, c.statusInfo],
    neutro: [c.fillControl, c.labelSecondary],
  }[tom];
  return (
    <View style={{ alignSelf: "flex-start", backgroundColor: fundo, borderRadius: raio.sm, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text style={{ color: cor, fontSize: 13, lineHeight: 18, fontWeight: "600" }}>{texto}</Text>
    </View>
  );
}

export function Chips<T extends string>({ opcoes, valor, aoMudar, rotulo }: { opcoes: { valor: T; nome: string }[]; valor: T; aoMudar: (v: T) => void; rotulo: string }) {
  const c = useCores();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={rotulo} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
      {opcoes.map((o) => {
        const ativo = o.valor === valor;
        return (
          <Pressable
            key={o.valor}
            onPress={() => aoMudar(o.valor)}
            accessibilityRole="button"
            accessibilityState={{ selected: ativo }}
            style={{ minHeight: medida.touchMin, justifyContent: "center", paddingHorizontal: 18, borderRadius: 999, backgroundColor: ativo ? c.labelPrimary : c.fillControl }}
          >
            <Text style={{ fontSize: 15, color: ativo ? c.bgBase : c.labelPrimary, fontWeight: ativo ? "600" : "400" }}>{o.nome}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Segmentado<T extends string>({ opcoes, valor, aoMudar, rotulo }: { opcoes: { valor: T; nome: string }[]; valor: T; aoMudar: (v: T) => void; rotulo: string }) {
  const c = useCores();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={rotulo} style={{ flexDirection: "row", gap: 2, padding: 2, borderRadius: 12, backgroundColor: c.fillControl }}>
      {opcoes.map((o) => {
        const ativo = o.valor === valor;
        return (
          <Pressable
            key={o.valor}
            onPress={() => aoMudar(o.valor)}
            accessibilityRole="radio"
            aria-checked={ativo}
            style={{ flex: 1, minHeight: medida.touchMin, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: ativo ? c.bgElevated : "transparent" }}
          >
            <Text style={{ fontSize: 15, color: c.labelPrimary, fontWeight: ativo ? "600" : "400" }}>{o.nome}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Campo({ rotulo, ajuda, erro, style, ...props }: TextInputProps & { rotulo: string; ajuda?: string; erro?: string | null }) {
  const c = useCores();
  return (
    <View style={{ gap: 6 }}>
      <Texto estilo="footnote" cor="labelSecondary" style={{ fontWeight: "600" }}>
        {rotulo}
      </Texto>
      <TextInput
        accessibilityLabel={rotulo}
        placeholderTextColor={c.labelTertiary}
        style={[
          { minHeight: medida.touchMin, borderRadius: raio.md, borderWidth: erro ? 2 : 1, borderColor: erro ? c.statusDanger : c.borderControl, backgroundColor: c.bgElevated, paddingHorizontal: 14, fontSize: 17, color: c.labelPrimary },
          props.multiline ? { minHeight: 88, paddingTop: 10, textAlignVertical: "top" } : null,
          style,
        ]}
        {...props}
      />
      {erro ? <Texto estilo="footnote" cor="statusDanger">{erro}</Texto> : ajuda ? <Texto estilo="footnote" cor="labelSecondary">{ajuda}</Texto> : null}
    </View>
  );
}

/** Linha que liga e desliga. A linha toda é o botão, não só a bolinha. */
export function Interruptor({ rotulo, ajuda, valor, aoMudar, ultima = false }: { rotulo: string; ajuda?: string; valor: boolean; aoMudar: (v: boolean) => void; ultima?: boolean }) {
  const c = useCores();
  const v = useRef(new Animated.Value(valor ? 1 : 0)).current;
  const menos = useMenosMovimento();
  useEffect(() => {
    if (menos) v.setValue(valor ? 1 : 0);
    else Animated.spring(v, { toValue: valor ? 1 : 0, speed: 24, bounciness: 5, useNativeDriver: Platform.OS !== "web" }).start();
  }, [v, valor, menos]);
  return (
    <Pressable
      onPress={() => { vibrar("leve"); aoMudar(!valor); }}
      accessibilityRole="switch"
      aria-checked={valor}
      accessibilityLabel={ajuda ? `${rotulo}. ${ajuda}` : rotulo}
      style={{ minHeight: medida.rowMinHeight, flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 14, borderBottomWidth: ultima ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.separator }}
    >
      <View style={{ flex: 1 }}>
        <Texto>{rotulo}</Texto>
        {ajuda ? <Texto estilo="footnote" cor="labelSecondary">{ajuda}</Texto> : null}
      </View>
      <View style={{ width: 52, height: 32, borderRadius: 16, padding: 3, backgroundColor: valor ? c.fillPrimary : c.borderControl }}>
        <Animated.View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: "#ffffff", transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, 20] }) }] }} />
      </View>
    </Pressable>
  );
}

/** Quem vai: rostos sobrepostos, para ver gente e não número. */
export function Pessoas({ nomes, total }: { nomes: string[]; total: number }) {
  const c = useCores();
  const mais = total - nomes.length;
  const bola = { width: 44, height: 44, borderRadius: 22, borderWidth: 3, borderColor: c.bgBase, alignItems: "center", justifyContent: "center" } as const;
  return (
    <View accessible={false} style={{ flexDirection: "row" }}>
      {nomes.map((n, i) => (
        <View key={n} style={[bola, { marginLeft: i ? -12 : 0, backgroundColor: i % 2 ? c.accentMagentaSoft : c.tintSoft }]}>
          <Text style={{ fontSize: 14, fontWeight: "700", color: i % 2 ? c.labelPrimary : c.tint }}>{iniciais(n)}</Text>
        </View>
      ))}
      {mais > 0 ? <View style={[bola, { marginLeft: nomes.length ? -12 : 0, backgroundColor: c.fillControl }]}><Text style={{ fontSize: 14, fontWeight: "700", color: c.labelPrimary }}>+{mais}</Text></View> : null}
    </View>
  );
}

// ------------------------------------------------------------------ estados

export function Carregando() {
  const c = useCores();
  return (
    <View style={{ padding: 32, alignItems: "center" }} accessibilityLabel="Carregando">
      <ActivityIndicator color={c.tint} />
    </View>
  );
}

export function Erro({ erro, tentarDeNovo }: { erro: unknown; tentarDeNovo?: () => void }) {
  const c = useCores();
  return (
    <View accessibilityRole="alert" style={{ backgroundColor: c.statusDangerSoft, borderRadius: raio.md, padding: 14, gap: 8 }}>
      <Texto>{erro instanceof Error ? erro.message : "Algo deu errado."}</Texto>
      {tentarDeNovo ? <Botao titulo="Tentar de novo" variante="tingida" onPress={tentarDeNovo} style={{ alignSelf: "flex-start" }} /> : null}
    </View>
  );
}

export function Nota({ children, tom = "info" }: { children: ReactNode; tom?: "info" | "atencao" | "sucesso" }) {
  const c = useCores();
  const fundo = { info: c.statusInfoSoft, atencao: c.statusWarningSoft, sucesso: c.tintSoft }[tom];
  return (
    <View style={{ backgroundColor: fundo, borderRadius: raio.md, padding: 12 }}>
      <Texto estilo="subheadline">{children}</Texto>
    </View>
  );
}

export function Vazio({ titulo, texto }: { titulo: string; texto?: string }) {
  return (
    <View style={{ padding: 24, alignItems: "center", gap: 4 }}>
      <Texto estilo="headline" style={{ textAlign: "center" }}>{titulo}</Texto>
      {texto ? <Texto estilo="subheadline" cor="labelSecondary" style={{ textAlign: "center" }}>{texto}</Texto> : null}
    </View>
  );
}

/** Bloco com o dia, para listas de agenda e eventos: “Qua 18”. */
export function BlocoData({ momento, mes = false }: { momento: string; mes?: boolean }) {
  const c = useCores();
  return (
    <View accessible={false} style={{ width: 48, alignItems: "center", backgroundColor: c.tintSoft, borderRadius: raio.sm, paddingVertical: 4 }}>
      <Text style={{ color: c.tint, fontSize: 12, lineHeight: 16, fontWeight: "600" }}>{mes ? mesCurto(mesISO(momento)) : diaCurto(momento)}</Text>
      <Text style={{ color: c.tint, fontSize: 20, lineHeight: 24, fontWeight: "700" }}>{partes(momento).dia}</Text>
    </View>
  );
}

export type TomIcone = "verde" | "magenta" | "azul" | "ambar" | "vermelho" | "cinza";

/** Ícone no começo de uma linha: um traço só, sem quadradinho colorido, para a palavra ser lida primeiro. */
export function IconeLinha({ ios, android, tom = "cinza" }: { ios: string; android: string; tom?: TomIcone }) {
  const c = useCores();
  return (
    <View accessible={false} style={{ width: 26, alignItems: "center" }}>
      <Icone ios={ios} android={android} tamanho={24} cor={tom === "vermelho" ? c.statusDanger : c.labelSecondary} />
    </View>
  );
}
