import { Stack } from "expo-router";
import { tituloGrande, useCabecalho } from "@/ui/cabecalho";

export default function LayoutInicio() {
  const cabecalho = useCabecalho();
  return (
    <Stack screenOptions={cabecalho}>
      <Stack.Screen name="index" options={{ title: "Início", headerLargeTitle: tituloGrande }} />
      <Stack.Screen name="avisos" options={{ title: "Avisos" }} />
    </Stack>
  );
}
