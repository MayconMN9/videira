/** Contribuir por Pix: escolhe o tipo e o valor, confere quem recebe, copia o código e acompanha a confirmação. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type Contribuicao, type NovaContribuicao, mascararReais, reais } from "@videira/dados";
import { raio } from "@videira/tokens";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { usePessoa } from "@/lib/sessao";
import { mensagem, useRepo } from "@/lib/consultas";
import { Botao, Carregando, Cartao, Grupo, Icone, Interruptor, Kicker, Nota, Segmentado, Texto } from "@/ui";
import { useCores } from "@/ui/tema";

const NOME: Record<NovaContribuicao["categoria"], string> = { dizimo: "Dízimo", oferta: "Oferta", campanha: "Missões" };

function Topo({ titulo }: { titulo: string }) {
  const c = useCores();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 }}>
      <Texto estilo="title2" style={{ flex: 1 }} accessibilityRole="header">{titulo}</Texto>
      <Pressable
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel="Fechar"
        hitSlop={8}
        style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: c.fillControl }}
      >
        <Icone ios="xmark" android="close" tamanho={18} cor={c.labelSecondary} />
      </Pressable>
    </View>
  );
}

/** QR code sempre em fundo branco, para o leitor do banco funcionar também no tema escuro. */
export function QrDoPix({ valor, tamanho = 200 }: { valor: string; tamanho?: number }) {
  return (
    <View style={{ alignSelf: "center", backgroundColor: "#ffffff", padding: 14, borderRadius: raio.lg }} accessible accessibilityLabel="QR code do Pix. Se preferir, use o botão de copiar o código.">
      <QRCode value={valor} size={tamanho} backgroundColor="#ffffff" color="#000000" ecl="M" />
    </View>
  );
}

export function Contribuir() {
  const repo = useRepo();
  const qc = useQueryClient();
  const c = useCores();
  const eu = usePessoa();
  const igreja = useQuery({ queryKey: ["igreja"], queryFn: () => repo.igreja() });
  const [tipo, setTipo] = useState<NovaContribuicao["categoria"]>("dizimo");
  const [valor, setValor] = useState(0);
  const [emFamilia, setEmFamilia] = useState(false);
  const familia = useQuery({ queryKey: ["familia"], queryFn: () => repo.familia() });
  const parentes = (familia.data?.pessoas ?? []).filter((p) => p.id !== eu?.id).map((p) => p.nome);
  const [gerado, setGerado] = useState<Contribuicao | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [esperando, setEsperando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const gerar = useMutation({
    mutationFn: () => repo.contribuir({ categoria: tipo, valor, campanha: tipo === "campanha" ? "Missões" : undefined, emFamilia: tipo === "dizimo" && emFamilia }),
    onSuccess: (r) => {
      setGerado(r);
      setErro(null);
    },
    onError: (e) => setErro(mensagem(e)),
  });

  const id = gerado?.lancamento.id;
  const situacao = useQuery({
    queryKey: ["contribuicao", id],
    queryFn: () => repo.contribuicao(id as string),
    enabled: Boolean(id) && esperando,
    refetchInterval: (q) => (q.state.data?.lancamento.situacao === "aguardando_pagamento" ? 4000 : false),
  });
  const recebido = Boolean(situacao.data && situacao.data.lancamento.situacao !== "aguardando_pagamento");

  useEffect(() => {
    if (!recebido) return;
    if (Platform.OS !== "web") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    void qc.invalidateQueries({ queryKey: ["minhas-contribuicoes"] });
  }, [recebido, qc]);

  async function jaPaguei() {
    if (!id) return;
    setEsperando(true);
    // Na demonstração, faz de conta que o banco confirmou depois de um instante.
    if (repo.simularPixPago) {
      await new Promise((r) => setTimeout(r, 1200));
      await repo.simularPixPago(id).catch(() => undefined);
      void situacao.refetch();
    }
  }

  if (recebido && gerado) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: c.bgElevated }} contentContainerStyle={{ paddingBottom: 40 }}>
        <Topo titulo="Contribuir" />
        <View style={{ padding: 24, alignItems: "center", gap: 12 }}>
          <Icone ios="checkmark.circle.fill" android="check_circle" tamanho={72} cor={c.statusSuccess} />
          <Texto estilo="title1" style={{ textAlign: "center" }}>Recebido. Obrigado!</Texto>
          <Texto cor="labelSecondary" style={{ textAlign: "center" }}>
            {NOME[tipo]} de {reais(gerado.lancamento.valor)} chegou na conta da igreja. {gerado.lancamento.emFamilia ? ` Corresponde a você e a ${(gerado.lancamento.familiares ?? []).join(", ")}.` : ""}
          </Texto>
          <Botao titulo="Ver o recibo" bloco onPress={() => router.dismissTo({ pathname: "/voce/recibo/[id]", params: { id: gerado.lancamento.id } })} />
          <Botao titulo="Ver minhas contribuições" variante="tingida" bloco onPress={() => router.dismissTo("/voce/contribuicoes")} />
          <Botao titulo="Fechar" variante="simples" onPress={() => router.back()} />
        </View>
      </ScrollView>
    );
  }

  if (gerado) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: c.bgElevated }} contentContainerStyle={{ paddingBottom: 40 }}>
        <Topo titulo="Pague com Pix" />
        <View style={{ padding: 16, gap: 14 }}>
          <View style={{ alignItems: "center", gap: 2 }}>
            <Texto estilo="largeTitle" style={{ fontVariant: ["tabular-nums"] }}>{reais(gerado.lancamento.valor)}</Texto>
            <Texto cor="labelSecondary">{NOME[tipo]} para {gerado.recebedor.nome}</Texto>
          </View>
          <QrDoPix valor={gerado.pixCopiaECola} />
          <Botao
            titulo={copiado ? "Código copiado" : "Copiar código Pix"}
            bloco
            icone={<Icone ios={copiado ? "checkmark" : "doc.on.doc"} android={copiado ? "check" : "content_copy"} tamanho={18} cor={c.labelOnPrimary} />}
            onPress={async () => {
              await Clipboard.setStringAsync(gerado.pixCopiaECola);
              setCopiado(true);
              if (Platform.OS !== "web") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }}
          />
          <Texto estilo="subheadline" cor="labelSecondary">
            Abra o app do seu banco, escolha Pix › Copia e cola, cole o código e confira se o nome que aparece é {gerado.recebedor.nome}.
          </Texto>
          {esperando ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, justifyContent: "center" }} accessibilityLiveRegion="polite">
              <Carregando />
              <Texto cor="labelSecondary">Esperando a confirmação do banco…</Texto>
            </View>
          ) : (
            <Botao titulo="Já paguei" variante="tingida" bloco onPress={jaPaguei} />
          )}
          {situacao.error ? <Texto estilo="footnote" cor="statusDanger">{mensagem(situacao.error)}</Texto> : null}
          <Texto estilo="footnote" cor="labelSecondary" style={{ textAlign: "center" }}>
            Este código vale só para este valor. Se mudar de ideia, é só não pagar.
          </Texto>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bgElevated }} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Topo titulo="Contribuir" />
      <View style={{ padding: 16, gap: 16 }}>
        <Segmentado
          rotulo="Tipo de contribuição"
          valor={tipo}
          aoMudar={setTipo}
          opcoes={[{ valor: "dizimo", nome: "Dízimo" }, { valor: "oferta", nome: "Oferta" }, { valor: "campanha", nome: "Missões" }]}
        />
        <View style={{ gap: 6 }}>
          <Texto estilo="footnote" cor="labelSecondary" style={{ fontWeight: "600" }}>Valor</Texto>
          <TextInput
            accessibilityLabel="Valor da contribuição"
            value={valor ? reais(valor) : ""}
            onChangeText={(t) => setValor(mascararReais(t).valor)}
            placeholder="R$ 0,00"
            placeholderTextColor={c.labelTertiary}
            keyboardType="number-pad"
            style={{
              fontSize: 34, lineHeight: 41, fontWeight: "700", color: c.labelPrimary, minHeight: 64, borderRadius: raio.md,
              borderWidth: 1, borderColor: c.borderControl, backgroundColor: c.bgElevated2, paddingHorizontal: 14, fontVariant: ["tabular-nums"],
            }}
          />
        </View>

        {tipo === "dizimo" && familia.data ? (
          <Grupo style={{ backgroundColor: c.bgElevated2 }}>
            <Interruptor
              rotulo="Dízimo da família"
              ajuda={`Um valor só, em seu nome, que corresponde também a ${parentes.join(", ")}.`}
              valor={emFamilia}
              aoMudar={setEmFamilia}
              ultima
            />
          </Grupo>
        ) : null}

        <Cartao style={{ backgroundColor: c.bgElevated2 }}>
          <Kicker icone={<Icone ios="building.columns.fill" android="account_balance" tamanho={16} cor={c.tint} />}>Quem recebe</Kicker>
          {igreja.data ? (
            <>
              <Texto estilo="headline">{igreja.data.nome}</Texto>
              <Texto estilo="subheadline" cor="labelSecondary">CNPJ {igreja.data.cnpj} · {igreja.data.cidade}, {igreja.data.uf}</Texto>
            </>
          ) : <Carregando />}
        </Cartao>
        <Nota tom="atencao">A igreja nunca pede dinheiro por mensagem particular ou vaquinha. Na dúvida, fale com a tesouraria.</Nota>
        {erro ? <Texto cor="statusDanger">{erro}</Texto> : null}
        <Botao titulo="Gerar Pix" bloco disabled={valor < 100} carregando={gerar.isPending} onPress={() => gerar.mutate()} />
        <Texto estilo="footnote" cor="labelSecondary" style={{ textAlign: "center" }}>
          O dinheiro vai direto para a conta da igreja. O app não guarda dados do seu banco.
        </Texto>
      </View>
    </ScrollView>
  );
}
