import { Stack } from "expo-router";
import { useCabecalho } from "@/ui/cabecalho";

export const unstable_settings = { initialRouteName: "boas-vindas" };

export default function LayoutEntrar() {
  const cabecalho = useCabecalho();
  return (
    <Stack screenOptions={cabecalho}>
      <Stack.Screen name="boas-vindas" options={{ headerShown: false, title: "Videira Goianira" }} />
      <Stack.Screen name="telefone" options={{ title: "Entrar" }} />
      <Stack.Screen name="codigo" options={{ title: "Código" }} />
      <Stack.Screen name="consentimento" options={{ title: "Antes de começar" }} />
      <Stack.Screen name="visitante" options={{ title: "Primeira vez aqui?" }} />
      <Stack.Screen name="explorar" options={{ title: "Explorar" }} />
      <Stack.Screen name="celulas" options={{ title: "Encontrar uma célula" }} />
    </Stack>
  );
}
