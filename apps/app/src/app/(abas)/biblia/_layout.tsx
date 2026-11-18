import { Stack } from "expo-router";
import { tituloGrande, useCabecalho } from "@/ui/cabecalho";

export default function LayoutBiblia() {
  const cabecalho = useCabecalho();
  return (
    <Stack screenOptions={cabecalho}>
      <Stack.Screen name="index" options={{ title: "Bíblia", headerLargeTitle: tituloGrande }} />
      <Stack.Screen name="livro/[codigo]" options={{ title: "" }} />
      <Stack.Screen name="[ref]" options={{ title: "" }} />
    </Stack>
  );
}
