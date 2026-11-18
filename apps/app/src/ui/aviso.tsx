import { type Aviso, quando } from "@videira/dados";
import { raio } from "@videira/tokens";
import { Pressable, View } from "react-native";
import { Icone, Texto } from "./index";
import { useCores } from "./tema";

const NOME = { informativo: "Informativo", importante: "Importante", urgente: "Urgente" } as const;

/** Cartão de aviso: amarelo para importante, vermelho para urgente, branco para informativo. */
export function CartaoAviso({ aviso, agora, onPress, resumo = false, extra }: { aviso: Aviso; agora: string; onPress?: () => void; resumo?: boolean; extra?: React.ReactNode }) {
  const c = useCores();
  const fundo = { informativo: c.bgElevated, importante: c.statusWarningSoft, urgente: c.statusDangerSoft }[aviso.tipo];
  const cor = { informativo: c.statusInfo, importante: c.statusWarning, urgente: c.statusDanger }[aviso.tipo];
  const icone = { informativo: ["info.circle.fill", "info"], importante: ["exclamationmark.triangle.fill", "warning"], urgente: ["exclamationmark.circle.fill", "error"] }[aviso.tipo];
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : "summary"}
      style={({ pressed }) => ({ backgroundColor: fundo, borderRadius: raio.lg, padding: 16, gap: 2, opacity: pressed ? 0.8 : 1 })}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2 }}>
        <Icone ios={icone[0] as string} android={icone[1] as string} tamanho={16} cor={cor} />
        <Texto estilo="footnote" style={{ color: cor, fontWeight: "600", flex: 1 }}>
          {aviso.publico === "celula" ? "Sua célula" : NOME[aviso.tipo]}
        </Texto>
        {resumo && onPress ? <Icone ios="chevron.right" android="chevron_right" tamanho={14} cor={c.iconSubtle} /> : null}
      </View>
      <Texto estilo="headline">{aviso.titulo}</Texto>
      <Texto estilo="subheadline" numberOfLines={resumo ? 2 : undefined}>{aviso.texto}</Texto>
      {!resumo ? <Texto estilo="footnote" cor="labelSecondary" style={{ marginTop: 6 }}>{aviso.origem ?? aviso.autorNome} · {quando(aviso.publicadoEm, agora)}</Texto> : null}
      {extra}
    </Pressable>
  );
}
