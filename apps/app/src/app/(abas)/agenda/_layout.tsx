import { Stack } from "expo-router";
import { useCabecalho } from "@/ui/cabecalho";

export default function LayoutAgenda() {
  const cabecalho = useCabecalho();
  return (
    <Stack screenOptions={cabecalho}>
      <Stack.Screen name="index" options={{ headerShown: false, title: "Agenda" }} />
    </Stack>
  );
}
