/** Abas na web (para testar no navegador): barra flutuante com ícone e nome, no estilo do app. */
import { useQuery } from "@tanstack/react-query";
import { TabList, TabSlot, TabTrigger, type TabTriggerSlotProps, Tabs } from "expo-router/ui";
import { Pressable, Text, View } from "react-native";
import { useRepo } from "@/lib/consultas";
import { Icone } from "@/ui";
import { useCores } from "@/ui/tema";

function BotaoAba({ titulo, icone, badge = 0, isFocused, ref: _ref, ...props }: TabTriggerSlotProps & { titulo: string; icone: string; badge?: number }) {
  const c = useCores();
  const cor = isFocused ? c.tint : c.labelSecondary;
  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: Boolean(isFocused) }}
      accessibilityLabel={badge ? `${titulo}, ${badge} novos` : titulo}
      style={{ flex: 1, minHeight: 52, alignItems: "center", justifyContent: "center", gap: 2, borderRadius: 999, backgroundColor: isFocused ? c.tintSoft : "transparent" }}
    >
      <View>
        <Icone ios="" android={icone} tamanho={24} cor={cor} />
        {badge ? (
          <View style={{ position: "absolute", top: -4, right: -10, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: c.fillPrimary, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: c.labelOnPrimary, fontSize: 11, fontWeight: "700" }}>{badge}</Text>
          </View>
        ) : null}
      </View>
      <Text style={{ fontSize: 11, lineHeight: 13, color: cor, fontWeight: isFocused ? "600" : "500" }}>{titulo}</Text>
    </Pressable>
  );
}

export default function AbasWeb() {
  const c = useCores();
  const repo = useRepo();
  const inicio = useQuery({ queryKey: ["inicio"], queryFn: () => repo.inicio() });
  return (
    <Tabs>
      <TabSlot />
      <TabList
        style={{
          position: "absolute", left: 12, right: 12, bottom: 12, maxWidth: 520, alignSelf: "center", marginHorizontal: "auto",
          flexDirection: "row", gap: 4, padding: 6, borderRadius: 999, backgroundColor: c.bgElevated,
          borderWidth: 1, borderColor: c.separator, boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
        }}
      >
        <TabTrigger name="(inicio)" href="/" asChild>
          <BotaoAba titulo="Início" icone="home" badge={inicio.data?.avisosNaoLidos ?? 0} />
        </TabTrigger>
        <TabTrigger name="biblia" href="/biblia" asChild>
          <BotaoAba titulo="Bíblia" icone="menu_book" />
        </TabTrigger>
        <TabTrigger name="comunidade" href="/comunidade" asChild>
          <BotaoAba titulo="Comunidade" icone="groups" />
        </TabTrigger>
        <TabTrigger name="agenda" href="/agenda" asChild>
          <BotaoAba titulo="Agenda" icone="calendar_month" />
        </TabTrigger>
        <TabTrigger name="voce" href="/voce" asChild>
          <BotaoAba titulo="Você" icone="account_circle" />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}
