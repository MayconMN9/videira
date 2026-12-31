/** Abas na web: barra embaixo no celular, coluna à esquerda no computador. */
import { useQuery } from "@tanstack/react-query";
import { TabList, TabSlot, TabTrigger, type TabTriggerSlotProps, Tabs } from "expo-router/ui";
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import { useRepo } from "@/lib/consultas";
import { Icone } from "@/ui";
import { useCores } from "@/ui/tema";

function BotaoAba({ titulo, icone, lateral = false, badge = 0, isFocused, ref: _ref, ...props }: TabTriggerSlotProps & { titulo: string; icone: string; lateral?: boolean; badge?: number }) {
  const c = useCores();
  const cor = isFocused ? c.tint : c.labelSecondary;
  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      aria-selected={Boolean(isFocused)}
      accessibilityLabel={badge ? `${titulo}, ${badge} novos` : titulo}
      style={{ flex: lateral ? undefined : 1, maxWidth: 120, minHeight: lateral ? 72 : 48, alignItems: "center", justifyContent: "center", gap: 3 }}
    >
      <View>
        <Icone ios="" android={icone} tamanho={24} cor={cor} />
        {badge ? (
          <View style={{ position: "absolute", top: -5, right: -11, minWidth: 19, height: 19, paddingHorizontal: 4, borderRadius: 9, backgroundColor: c.fillPrimary, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: c.labelOnPrimary, fontSize: 12, fontWeight: "700" }}>{badge}</Text>
          </View>
        ) : null}
      </View>
      <Text style={{ fontSize: 12, lineHeight: 15, letterSpacing: -0.1, color: cor, fontWeight: isFocused ? "600" : "500" }}>{titulo}</Text>
    </Pressable>
  );
}

export default function AbasWeb() {
  const c = useCores();
  const repo = useRepo();
  const inicio = useQuery({ queryKey: ["inicio"], queryFn: () => repo.inicio() });
  const lateral = useWindowDimensions().width >= 900;
  return (
    <Tabs style={{ flex: 1, flexDirection: lateral ? "row-reverse" : "column" }}>
      <TabSlot style={{ flex: 1 }} />
      <TabList
        accessibilityRole="tablist"
        accessibilityLabel="Principal"
        style={lateral ? { width: 104, flexDirection: "column", justifyContent: "center", gap: 4, backgroundColor: c.bgBase, borderRightWidth: 1, borderRightColor: c.separator } : {
          position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", justifyContent: "center", paddingTop: 8, paddingBottom: 12,
          backgroundColor: c.bgBase, borderTopWidth: 1, borderTopColor: c.separator,
        }}
      >
        <TabTrigger name="(inicio)" href="/" asChild>
          <BotaoAba lateral={lateral} titulo="Início" icone="home" badge={inicio.data?.avisosNaoLidos ?? 0} />
        </TabTrigger>
        <TabTrigger name="biblia" href="/biblia" asChild>
          <BotaoAba lateral={lateral} titulo="Bíblia" icone="menu_book" />
        </TabTrigger>
        <TabTrigger name="comunidade" href="/comunidade" asChild>
          <BotaoAba lateral={lateral} titulo="Comunidade" icone="groups" />
        </TabTrigger>
        <TabTrigger name="agenda" href="/agenda" asChild>
          <BotaoAba lateral={lateral} titulo="Agenda" icone="calendar_month" />
        </TabTrigger>
        <TabTrigger name="voce" href="/voce" asChild>
          <BotaoAba lateral={lateral} titulo="Você" icone="account_circle" />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}
