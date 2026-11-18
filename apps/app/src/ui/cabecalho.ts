/** Cabeçalho das telas empilhadas: título grande no iPhone, cores do tema, “Voltar” em português. */
import { Platform } from "react-native";
import { useCores } from "./tema";

export function useCabecalho() {
  const c = useCores();
  return {
    headerShown: true,
    headerTintColor: c.tint,
    headerTitleStyle: { color: c.labelPrimary },
    headerLargeTitleStyle: { color: c.labelPrimary },
    headerShadowVisible: false,
    headerLargeTitleShadowVisible: false,
    headerStyle: { backgroundColor: c.bgGrouped },
    headerBackButtonDisplayMode: "minimal" as const,
    headerBackTitle: "Voltar",
    contentStyle: { backgroundColor: c.bgGrouped },
  };
}

/** Título grande só no iPhone; no Android e na web, o título normal. */
export const tituloGrande = Platform.OS === "ios";
