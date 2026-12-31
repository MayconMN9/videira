import { Stack } from "expo-router";
import { useCabecalho } from "@/ui/cabecalho";

export default function LayoutComunidade() {
  const cabecalho = useCabecalho();
  return (
    <Stack screenOptions={cabecalho}>
      <Stack.Screen name="index" options={{ headerShown: false, title: "Comunidade" }} />
      <Stack.Screen name="celulas" options={{ title: "Encontrar uma célula" }} />
    </Stack>
  );
}
