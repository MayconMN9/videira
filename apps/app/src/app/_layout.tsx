import { Literata_400Regular, Literata_600SemiBold, useFonts } from "@expo-google-fonts/literata";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { ProvedorSessao, useSessao } from "@/lib/sessao";
import { useCabecalho } from "@/ui/cabecalho";
import { ProvedorTema, useCores, useEscuro } from "@/ui/tema";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function Raiz() {
  const [cliente] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }));
  const [fontes] = useFonts({ Literata_400Regular, Literata_600SemiBold });
  return (
    <QueryClientProvider client={cliente}>
      <ProvedorTema>
        <ProvedorSessao>
          <Navegacao fontesProntas={fontes} />
        </ProvedorSessao>
      </ProvedorTema>
    </QueryClientProvider>
  );
}

function Navegacao({ fontesProntas }: { fontesProntas: boolean }) {
  const { carregando, sessao } = useSessao();
  const c = useCores();
  const cabecalho = useCabecalho();
  const escuro = useEscuro();
  useEffect(() => {
    if (!carregando && fontesProntas) SplashScreen.hideAsync().catch(() => undefined);
  }, [carregando, fontesProntas]);
  if (carregando) return null;
  const base = escuro ? DarkTheme : DefaultTheme;
  const tema = { ...base, colors: { ...base.colors, primary: c.tint, background: c.bgBase, card: c.bgElevated, text: c.labelPrimary, border: c.separator, notification: c.fillPrimary } };
  return (
    <ThemeProvider value={tema}>
      <StatusBar style={escuro ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bgBase } }}>
        <Stack.Protected guard={Boolean(sessao)} redirectTo="/boas-vindas">
          <Stack.Screen name="(abas)" />
          <Stack.Screen name="contribuir" options={{ presentation: "formSheet", sheetAllowedDetents: [0.85, 1], sheetGrabberVisible: true, sheetCornerRadius: 28, contentStyle: { backgroundColor: c.bgElevated } }} />
          <Stack.Screen name="ingresso/[id]" options={{ ...cabecalho, title: "Meu ingresso" }} />
          <Stack.Screen name="ingressos" options={{ ...cabecalho, title: "Meus ingressos" }} />
          <Stack.Screen name="checkin/[id]" options={{ presentation: "fullScreenModal" }} />
        </Stack.Protected>
        <Stack.Protected guard={!sessao} redirectTo="/">
          <Stack.Screen name="(entrar)" />
        </Stack.Protected>
        <Stack.Screen name="evento/[id]" options={{ headerShown: false, title: "Evento" }} />
      </Stack>
    </ThemeProvider>
  );
}
