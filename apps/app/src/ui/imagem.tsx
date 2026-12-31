/** Imagem de aviso ou evento: foto enviada ou uma das ilustrações da Videira. */
import { type IdArte, arteDe } from "@videira/dados";
import { Image } from "expo-image";
import { type StyleProp, View, type ViewStyle } from "react-native";
import { useCores } from "./tema";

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

export const ARTE_VIDEIRA = ARTE.videira;

export function Imagem({ valor, style, descricao }: { valor: string; style?: StyleProp<ViewStyle>; descricao?: string }) {
  const arte = arteDe(valor);
  const fonte = arte ? ARTE[arte] : valor.startsWith("arte:") ? ARTE.folhas : { uri: valor };
  // Sem descrição, é enfeite: o leitor de tela pula.
  return (
    <View style={[{ overflow: "hidden", backgroundColor: useCores().fillControl }, style]} aria-hidden={!descricao}>
      <Image source={fonte} style={{ width: "100%", height: "100%" }} contentFit="cover" transition={200} accessible={Boolean(descricao)} alt={descricao} />
    </View>
  );
}
