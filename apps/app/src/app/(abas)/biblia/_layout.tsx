import { Stack } from "expo-router";
import { useCabecalho } from "@/ui/cabecalho";

/** Quem chega por um link ou notificação também encontra o “Voltar”. */
export const unstable_settings = { initialRouteName: "index" };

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
