/** Cores do tema atual: claro ou escuro pelo sistema, e alto contraste quando a pessoa liga “Aumentar contraste”. */
import { type Cores, cores, escolherTema, tipografia } from "@videira/tokens";
import { createContext, type ReactNode, use, useEffect, useState } from "react";
import { AccessibilityInfo, Platform, useColorScheme } from "react-native";

const Contexto = createContext<{ c: Cores; escuro: boolean }>({ c: cores("light"), escuro: false });

export function ProvedorTema({ children }: { children: ReactNode }) {
  const esquema = useColorScheme();
  const [contraste, setContraste] = useState(false);
  useEffect(() => {
    const info = AccessibilityInfo as unknown as {
      isDarkerSystemColorsEnabled?: () => Promise<boolean>;
      isHighTextContrastEnabled?: () => Promise<boolean>;
    };
    const ler = Platform.OS === "ios" ? info.isDarkerSystemColorsEnabled : info.isHighTextContrastEnabled;
    ler?.().then(setContraste).catch(() => undefined);
    const evento = Platform.OS === "ios" ? "darkerSystemColorsChanged" : "highTextContrastChanged";
    const sub = AccessibilityInfo.addEventListener(evento as "change", (v: boolean) => setContraste(Boolean(v)));
    return () => sub?.remove();
  }, []);
  const escuro = esquema === "dark";
  return <Contexto value={{ c: cores(escolherTema(escuro, contraste)), escuro }}>{children}</Contexto>;
}

export const useCores = () => use(Contexto).c;
export const useEscuro = () => use(Contexto).escuro;

export type EstiloTexto = keyof typeof tipografia;
export const SERIF = "Literata_400Regular";
export const SERIF_FORTE = "Literata_600SemiBold";
