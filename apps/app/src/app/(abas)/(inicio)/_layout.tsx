import { Stack } from "expo-router";
import { useCabecalho } from "@/ui/cabecalho";

export default function LayoutInicio() {
  const cabecalho = useCabecalho();
  return (
    <Stack screenOptions={cabecalho}>
      <Stack.Screen name="index" options={{ headerShown: false, title: "Início" }} />
      <Stack.Screen name="aviso/[id]" options={{ headerShown: false, title: "Aviso" }} />
      <Stack.Screen name="avisos" options={{ title: "Avisos" }} />
    </Stack>
  );
}
