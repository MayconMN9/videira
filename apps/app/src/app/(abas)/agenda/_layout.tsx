import { Stack } from "expo-router";
import { tituloGrande, useCabecalho } from "@/ui/cabecalho";

export default function LayoutAgenda() {
  const cabecalho = useCabecalho();
  return (
    <Stack screenOptions={cabecalho}>
      <Stack.Screen name="index" options={{ title: "Agenda", headerLargeTitle: tituloGrande }} />
    </Stack>
  );
}
