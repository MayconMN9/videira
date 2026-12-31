/** Cabeçalho das telas empilhadas: título grande no iPhone, cores do tema, “Voltar” em português. */
import { SERIF_FORTE, useCores } from "./tema";

export function useCabecalho() {
  const c = useCores();
  return {
    headerShown: true,
    headerTintColor: c.tint,
    headerTitleStyle: { color: c.labelPrimary, fontFamily: SERIF_FORTE, fontSize: 19 },
    headerLargeTitleStyle: { color: c.labelPrimary, fontFamily: SERIF_FORTE },
    headerShadowVisible: false,
    headerLargeTitleShadowVisible: false,
    headerStyle: { backgroundColor: c.bgBase },
    headerBackButtonDisplayMode: "minimal" as const,
    headerBackTitle: "Voltar",
    contentStyle: { backgroundColor: c.bgBase },
  };
}
