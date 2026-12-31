/** Cabeçalho das telas empilhadas: cores do tema e “Voltar” do tamanho de um dedo. */
import { router } from "expo-router";
import { Platform, Pressable } from "react-native";
import { Icone } from "./index";
import { SERIF_FORTE, useCores } from "./tema";

export function useCabecalho() {
  const c = useCores();
  return {
    headerShown: true,
    // No celular vale o voltar do sistema, com o gesto. Na web o padrão é pequeno demais.
    ...(Platform.OS === "web" ? {
      headerLeft: () => (
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} accessibilityRole="button" accessibilityLabel="Voltar" style={{ width: 44, height: 44, marginLeft: 8, alignItems: "center", justifyContent: "center" }}>
          <Icone ios="chevron.left" android="arrow_back" tamanho={24} cor={c.labelPrimary} />
        </Pressable>
      ),
    } : {}),
    headerTintColor: c.tint,
    headerTitleStyle: { color: c.labelPrimary, fontFamily: SERIF_FORTE, fontSize: 20 },
    headerLargeTitleStyle: { color: c.labelPrimary, fontFamily: SERIF_FORTE },
    headerShadowVisible: false,
    headerLargeTitleShadowVisible: false,
    headerStyle: { backgroundColor: c.bgBase },
    headerBackButtonDisplayMode: "minimal" as const,
    headerBackTitle: "Voltar",
    contentStyle: { backgroundColor: c.bgBase },
  };
}
