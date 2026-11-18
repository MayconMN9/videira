/** As cinco abas do membro, com a barra nativa (iPhone e Android). Na web, veja _layout.web.tsx. */
import { useQuery } from "@tanstack/react-query";
import { NativeTabs } from "expo-router/native-tabs";
import { Platform } from "react-native";
import { useRepo } from "@/lib/consultas";
import { useCores } from "@/ui/tema";

export const unstable_settings = { initialRouteName: "(inicio)" };

export default function Abas() {
  const c = useCores();
  const repo = useRepo();
  const inicio = useQuery({ queryKey: ["inicio"], queryFn: () => repo.inicio() });
  const naoLidos = inicio.data?.avisosNaoLidos ?? 0;
  return (
    <NativeTabs
      tintColor={c.tint}
      badgeBackgroundColor={c.fillPrimary}
      {...(Platform.OS === "android" ? { backgroundColor: c.bgElevated, indicatorColor: c.tintSoft, iconColor: { default: c.labelSecondary, selected: c.tint } } : {})}
    >
      <NativeTabs.Trigger name="(inicio)">
        <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} md="home" />
        <NativeTabs.Trigger.Label>Início</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Badge hidden={!naoLidos}>{String(naoLidos)}</NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="biblia">
        <NativeTabs.Trigger.Icon sf={{ default: "book", selected: "book.fill" }} md="menu_book" />
        <NativeTabs.Trigger.Label>Bíblia</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="comunidade">
        <NativeTabs.Trigger.Icon sf={{ default: "person.3", selected: "person.3.fill" }} md="groups" />
        <NativeTabs.Trigger.Label>Comunidade</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="agenda">
        <NativeTabs.Trigger.Icon sf="calendar" md="calendar_month" />
        <NativeTabs.Trigger.Label>Agenda</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="voce">
        <NativeTabs.Trigger.Icon sf={{ default: "person.crop.circle", selected: "person.crop.circle.fill" }} md="account_circle" />
        <NativeTabs.Trigger.Label>Você</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
