/** Compartilhar o versículo como imagem, no celular: fotografa o cartão que está na tela. */
import * as Sharing from "expo-sharing";
import type { ComponentRef, RefObject } from "react";
import type { View } from "react-native";
import { captureRef } from "react-native-view-shot";

export interface Cartao { texto: string; referencia: string; arte: unknown }

export async function compartilharCartao(alvo: RefObject<ComponentRef<typeof View> | null>, _cartao: Cartao): Promise<void> {
  const uri = await captureRef(alvo, { format: "jpg", quality: 0.92, width: 1080, height: 1350 });
  await Sharing.shareAsync(uri, { mimeType: "image/jpeg", dialogTitle: "Compartilhar versículo" });
}
