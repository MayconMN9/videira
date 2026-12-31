/** Resposta na mão. Nada no navegador. */
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

export function vibrar(tipo: "leve" | "sucesso" = "sucesso") {
  if (Platform.OS === "web") return;
  void (tipo === "leve" ? Haptics.selectionAsync() : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)).catch(() => undefined);
}
