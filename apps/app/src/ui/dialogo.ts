/** Perguntas e avisos rápidos: Alert no celular; confirm/alert do navegador na web (o Alert não funciona lá). */
import { Alert, Platform } from "react-native";

export function confirmar({ titulo, texto, botao, destrutivo = false }: { titulo: string; texto: string; botao: string; destrutivo?: boolean }): Promise<boolean> {
  if (Platform.OS === "web") return Promise.resolve(window.confirm(`${titulo}\n\n${texto}`));
  return new Promise((resolve) => {
    Alert.alert(
      titulo,
      texto,
      [
        { text: "Cancelar", style: "cancel", onPress: () => resolve(false) },
        { text: botao, style: destrutivo ? "destructive" : "default", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

export function avisar(titulo: string, texto: string) {
  if (Platform.OS === "web") window.alert(`${titulo}\n\n${texto}`);
  else Alert.alert(titulo, texto);
}
