import { Stack } from "expo-router";
import { useCabecalho } from "@/ui/cabecalho";

/** Quem chega por um link ou notificação também encontra o “Voltar”. */
export const unstable_settings = { initialRouteName: "index" };

export default function LayoutComunidade() {
  const cabecalho = useCabecalho();
  return (
    <Stack screenOptions={cabecalho}>
      <Stack.Screen name="index" options={{ headerShown: false, title: "Comunidade" }} />
      <Stack.Screen name="celulas" options={{ title: "Encontrar uma célula" }} />
    </Stack>
  );
}
