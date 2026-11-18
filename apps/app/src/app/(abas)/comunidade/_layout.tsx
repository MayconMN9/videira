import { Stack } from "expo-router";
import { tituloGrande, useCabecalho } from "@/ui/cabecalho";

export default function LayoutComunidade() {
  const cabecalho = useCabecalho();
  return (
    <Stack screenOptions={cabecalho}>
      <Stack.Screen name="index" options={{ title: "Comunidade", headerLargeTitle: tituloGrande }} />
      <Stack.Screen name="celulas" options={{ title: "Encontrar uma célula" }} />
    </Stack>
  );
}
