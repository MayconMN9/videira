import { Stack } from "expo-router";
import { useCabecalho } from "@/ui/cabecalho";

/** Quem chega por um link ou notificação também encontra o “Voltar”. */
export const unstable_settings = { initialRouteName: "index" };

export default function LayoutInicio() {
  const cabecalho = useCabecalho();
  return (
    <Stack screenOptions={cabecalho}>
      <Stack.Screen name="index" options={{ headerShown: false, title: "Início" }} />
      <Stack.Screen name="aviso/[id]" options={{ headerShown: false, title: "Aviso" }} />
      <Stack.Screen name="versiculo" options={{ headerShown: false, title: "Versículo do dia" }} />
      <Stack.Screen name="avisos" options={{ title: "Avisos" }} />
    </Stack>
  );
}
