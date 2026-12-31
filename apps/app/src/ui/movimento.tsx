/** Movimento que responde ao toque: nada se mexe sozinho, e quem pede menos movimento no celular não vê nenhum. */
import { type ReactNode, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, type PressableProps, type StyleProp, View, type ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useCores } from "./tema";

const nativo = Platform.OS !== "web";
const PressableAnimado = Animated.createAnimatedComponent(Pressable);

export function useMenosMovimento() {
  const [menos, setMenos] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setMenos).catch(() => undefined);
    const s = AccessibilityInfo.addEventListener("reduceMotionChanged", setMenos);
    return () => s?.remove();
  }, []);
  return menos;
}

/** Botão ou cartão que afunda um pouco sob o dedo e volta. */
export function Toque({ style, afunda = 0.97, onPressIn, onPressOut, ...props }: Omit<PressableProps, "style"> & { style?: StyleProp<ViewStyle> | ((e: { pressed: boolean }) => StyleProp<ViewStyle>); afunda?: number }) {
  const escala = useRef(new Animated.Value(1)).current;
  const [apertado, setApertado] = useState(false);
  const menos = useMenosMovimento();
  const ir = (v: number) => Animated.spring(escala, { toValue: menos ? 1 : v, speed: 40, bounciness: v === 1 ? 6 : 0, useNativeDriver: nativo }).start();
  return (
    <PressableAnimado
      {...props}
      onPressIn={(e) => { setApertado(true); ir(afunda); onPressIn?.(e); }}
      onPressOut={(e) => { setApertado(false); ir(1); onPressOut?.(e); }}
      style={[typeof style === "function" ? style({ pressed: apertado }) : style, { transform: [{ scale: escala }] }]}
    />
  );
}

/** Aparece com um pulo curto. Para a confirmação que acabou de acontecer. */
export function Pulo({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  const menos = useMenosMovimento();
  useEffect(() => {
    if (menos) v.setValue(1);
    else Animated.spring(v, { toValue: 1, speed: 12, bounciness: 14, useNativeDriver: nativo }).start();
  }, [v, menos]);
  return <Animated.View style={[style, { opacity: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1], extrapolate: "clamp" }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] }]}>{children}</Animated.View>;
}

const FOLHA = "M12 22 C11.7 19.6 11.8 18.4 12 17.2 C10 19 6.6 19.4 4.4 17.8 C5.4 16.6 5.4 15.8 4.6 14.8 C2.8 14 1.6 12.2 1.4 9.6 C3.4 10 4.6 9.6 5.6 8.6 C5 6.4 5.6 4.4 7.4 2.8 C8.4 4.6 9.4 5.2 10.6 5 C10.8 3.4 11.2 2.2 12 1 C12.8 2.2 13.2 3.4 13.4 5 C14.6 5.2 15.6 4.6 16.6 2.8 C18.4 4.4 19 6.4 18.4 8.6 C19.4 9.6 20.6 10 22.6 9.6 C22.4 12.2 21.2 14 19.4 14.8 C18.6 15.8 18.6 16.6 19.6 17.8 C17.4 19.4 14 19 12.6 17.2 C12.5 18.6 12.6 20 12.9 22 Z";

/** Folhas da videira que se abrem em volta de uma conquista: presença, inscrição, contribuição. Uma vez só. */
export function Folhas({ children, alcance = 92 }: { children: ReactNode; alcance?: number }) {
  const c = useCores();
  const v = useRef(new Animated.Value(0)).current;
  const menos = useMenosMovimento();
  useEffect(() => {
    if (!menos) Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.out(Easing.cubic), useNativeDriver: nativo }).start();
  }, [v, menos]);
  const cores = [c.fillPrimary, c.accentMagenta, c.tint];
  return (
    <View style={{ alignItems: "center", justifyContent: "center" }}>
      {menos ? null : Array.from({ length: 12 }, (_, i) => {
        const angulo = (i / 12) * Math.PI * 2 + (i % 2 ? 0.2 : 0);
        const longe = alcance * (i % 2 ? 1 : 0.74);
        const tamanho = i % 3 ? 20 : 30;
        return (
          <Animated.View
            key={i}
            pointerEvents="none"
            style={{
              position: "absolute",
              opacity: v.interpolate({ inputRange: [0, 0.12, 0.65, 1], outputRange: [0, 1, 1, 0] }),
              transform: [
                { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(angulo) * longe] }) },
                { translateY: v.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, Math.sin(angulo) * longe, Math.sin(angulo) * longe + 14] }) },
                { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ["0deg", `${i % 2 ? 150 : -150}deg`] }) },
              ],
            }}
          >
            <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24"><Path d={FOLHA} fill={cores[i % 3]} /></Svg>
          </Animated.View>
        );
      })}
      <Pulo>{children}</Pulo>
    </View>
  );
}

/** Lugar guardado enquanto carrega, já no formato do que vem. Evita a tela pular. */
export function Espera({ altura, largura = "100%", canto = 12, style }: { altura: number; largura?: number | `${number}%`; canto?: number; style?: StyleProp<ViewStyle> }) {
  const c = useCores();
  const v = useRef(new Animated.Value(0.5)).current;
  const menos = useMenosMovimento();
  useEffect(() => {
    if (menos) return;
    const a = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: nativo }),
      Animated.timing(v, { toValue: 0.5, duration: 700, useNativeDriver: nativo }),
    ]));
    a.start();
    return () => a.stop();
  }, [v, menos]);
  return <Animated.View accessible={false} style={[{ height: altura, width: largura, borderRadius: canto, backgroundColor: c.fillControl, opacity: v }, style]} />;
}
