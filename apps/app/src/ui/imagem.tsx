/** Imagem de aviso ou evento: foto enviada ou uma das ilustrações da Videira. */
import { type IdArte, arteDe } from "@videira/dados";
import { Image, type ImageStyle } from "expo-image";
import type { StyleProp } from "react-native";

const ARTE: Record<IdArte, number> = {
  folhas: require("@videira/artes/folhas.jpg"),
  culto: require("@videira/artes/culto.jpg"),
  ceia: require("@videira/artes/ceia.jpg"),
  celula: require("@videira/artes/celula.jpg"),
  palavra: require("@videira/artes/palavra.jpg"),
  batismo: require("@videira/artes/batismo.jpg"),
  acampamento: require("@videira/artes/acampamento.jpg"),
  casais: require("@videira/artes/casais.jpg"),
  mulheres: require("@videira/artes/mulheres.jpg"),
  chuva: require("@videira/artes/chuva.jpg"),
  videira: require("@videira/artes/videira.jpg"),
};

export function Imagem({ valor, style, descricao }: { valor: string; style?: StyleProp<ImageStyle>; descricao?: string }) {
  const arte = arteDe(valor);
  const fonte = arte ? ARTE[arte] : valor.startsWith("arte:") ? ARTE.folhas : { uri: valor };
  return <Image source={fonte} style={style} contentFit="cover" transition={150} accessible={Boolean(descricao)} accessibilityLabel={descricao} />;
}
