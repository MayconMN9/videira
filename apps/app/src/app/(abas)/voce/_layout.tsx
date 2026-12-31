import { Stack } from "expo-router";
import { useCabecalho } from "@/ui/cabecalho";

/** Quem chega por um link ou notificação também encontra o “Voltar”. */
export const unstable_settings = { initialRouteName: "index" };

export default function LayoutVoce() {
  const cabecalho = useCabecalho();
  return (
    <Stack screenOptions={cabecalho}>
      <Stack.Screen name="index" options={{ headerShown: false, title: "Você" }} />
      <Stack.Screen name="gestao" options={{ title: "Gestão" }} />
      <Stack.Screen name="contribuicoes" options={{ title: "Minhas contribuições" }} />
      <Stack.Screen name="privacidade" options={{ title: "Privacidade e dados" }} />
      <Stack.Screen name="tesouraria" options={{ title: "Tesouraria" }} />
      <Stack.Screen name="contas" options={{ title: "Contas a pagar" }} />
      <Stack.Screen name="recibo/[id]" options={{ title: "Recibo" }} />
      <Stack.Screen name="aprovar" options={{ title: "Aprovar despesas" }} />
      <Stack.Screen name="despesa" options={{ title: "Pedir uma despesa" }} />
      <Stack.Screen name="chamada" options={{ title: "Chamada da célula" }} />
      <Stack.Screen name="aviso" options={{ title: "Enviar aviso" }} />
      <Stack.Screen name="checkin" options={{ title: "Check-in de eventos" }} />
    </Stack>
  );
}
