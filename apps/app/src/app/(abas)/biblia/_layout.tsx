import { Stack } from "expo-router";
import { useCabecalho } from "@/ui/cabecalho";

export default function LayoutBiblia() {
  const cabecalho = useCabecalho();
  return (
    <Stack screenOptions={cabecalho}>
      <Stack.Screen name="index" options={{ headerShown: false, title: "Bíblia" }} />
      <Stack.Screen name="livro/[codigo]" options={{ title: "" }} />
      <Stack.Screen name="[ref]" options={{ title: "" }} />
    </Stack>
  );
}
