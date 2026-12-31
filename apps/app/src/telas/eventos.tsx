/** Eventos: página do evento com inscrição, meu ingresso (QR), lista de ingressos e o check-in da equipe. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type Inscricao, type ResultadoCheckIn, dataCurta, dataISO, fazCheckIn, hora, imagemDoEvento, intervalo, plural, reais,
} from "@videira/dados";
import { raio } from "@videira/tokens";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Linking, Platform, Pressable, Share, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { mensagem, useRepo } from "@/lib/consultas";
import { usePessoa, useSessao } from "@/lib/sessao";
import {
  BlocoData, Botao, Campo, Carregando, Cartao, Chips, Erro, Grupo, Icone, Interruptor, Linha, Nota, Segmentado, Selo, Tela, Texto, Vazio,
} from "@/ui";
import { Imagem } from "@/ui/imagem";
import { Folhas } from "@/ui/movimento";
import { SERIF_FORTE, useCores } from "@/ui/tema";
import { QrDoPix } from "./contribuir";
import { VoltarSobreImagem } from "./inicio";

function SituacaoIngresso({ i }: { i: Inscricao }) {
  if (i.checkInEm) return <Selo texto={`Entrou às ${hora(i.checkInEm)}`} tom="sucesso" />;
  if (i.situacao === "confirmada") return <Selo texto="Confirmado" tom="sucesso" />;
  if (i.situacao === "aguardando_pagamento") return <Selo texto="Falta pagar o Pix" tom="atencao" />;
  if (i.situacao === "lista_espera") return <Selo texto="Lista de espera" tom="info" />;
  return <Selo texto="Cancelada" />;
}

// ------------------------------------------------------------------ página do evento

export function EventoDetalhe() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const repo = useRepo();
  const qc = useQueryClient();
  const { sessao } = useSessao();
  const c = useCores();
  const q = useQuery({ queryKey: ["evento", id, sessao?.pessoa.id ?? null], queryFn: () => repo.evento(id) });
  const [respostas, setRespostas] = useState<Record<string, string>>({});
  const [aceitoSaude, setAceitoSaude] = useState(false);
  const [preenchendo, setPreenchendo] = useState(false);
  const baixo = useSafeAreaInsets().bottom;
  const [erro, setErro] = useState<string | null>(null);
  const inscrever = useMutation({
    mutationFn: () => repo.inscrever(id, respostas),
    onSuccess: (ing) => {
      void qc.invalidateQueries();
      router.replace({ pathname: "/ingresso/[id]", params: { id: ing.inscricao.id, nova: "1" } });
    },
    onError: (e) => setErro(mensagem(e)),
  });

  if (q.isLoading) return <Tela><Carregando /></Tela>;
  if (q.error || !q.data) return <Tela><Erro erro={q.error} tentarDeNovo={() => q.refetch()} /></Tela>;
  const { evento: e, vagasRestantes, minhaInscricao } = q.data;
  const agora = repo.agora();
  const hoje = dataISO(agora);
  const lote = e.lotes.find((l) => !l.valeAte || l.valeAte >= hoje) ?? null;
  const preco = lote?.preco ?? 0;
  const encerradas = Boolean(e.inscricoesAte && hoje > e.inscricoesAte);
  const lotado = vagasRestantes === 0;
  const passou = new Date(e.fim).getTime() < new Date(agora).getTime();
  const perguntasSensiveis = e.perguntas.filter((p) => p.sensivel);
  const respondeuSaude = perguntasSensiveis.some((p) => (respostas[p.id] ?? "").trim());
  const faltaResposta = e.perguntas.some((p) => !p.sensivel && p.tipo === "lista" && !respostas[p.id]);
  const quando = `${intervalo(e.inicio, e.fim)}, ${hora(e.inicio)}`;

  const abertas = !passou && !minhaInscricao && e.exigeInscricao && !encerradas && !(lotado && !e.listaEspera);
  const temPerguntas = e.perguntas.length > 0;
  const recado = passou ? "Este evento já aconteceu." : !e.exigeInscricao ? "Não precisa de inscrição. É só chegar!" : encerradas ? `Inscrições encerradas em ${dataCurta(e.inscricoesAte as string)}.` : lotado && !e.listaEspera ? "As vagas acabaram." : null;
  const detalhes = [
    e.idadeMin !== null && e.idadeMax !== null ? `De ${e.idadeMin} a ${e.idadeMax} anos` : e.idadeMin !== null ? `A partir de ${e.idadeMin} anos` : e.idadeMax !== null ? `Até ${e.idadeMax} anos` : null,
    abertas && vagasRestantes !== null ? (lotado ? "Lista de espera aberta" : plural(vagasRestantes, "vaga", "vagas")) : null,
    abertas && e.inscricoesAte ? `inscrições até ${dataCurta(e.inscricoesAte)}` : null,
  ].filter(Boolean).join(", ").replace(/^i/, "I");

  return (
    <View style={{ flex: 1, backgroundColor: c.bgBase }}>
      <Tela contentInsetAdjustmentBehavior="never" contentContainerStyle={{ padding: 0, gap: 0, paddingBottom: 160 }}>
        <Imagem valor={imagemDoEvento(e)} style={{ width: "100%", aspectRatio: 1.15 }} />
        <View style={{ padding: 24, gap: 18 }}>
          <Text accessibilityRole="header" style={{ fontFamily: SERIF_FORTE, fontSize: 32, lineHeight: 40, color: c.labelPrimary }}>{e.titulo}</Text>
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: "row", gap: 14 }}>
              <Icone ios="calendar" android="calendar_month" tamanho={24} cor={c.tint} />
              <Texto style={{ flex: 1 }}>{quando}</Texto>
            </View>
            <Pressable disabled={!e.endereco} accessibilityRole={e.endereco ? "link" : undefined} onPress={() => Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(e.endereco ?? "")}`)} style={{ flexDirection: "row", gap: 14 }}>
              <Icone ios="mappin.and.ellipse" android="location_on" tamanho={24} cor={c.tint} />
              <View style={{ flex: 1 }}>
                <Texto>{e.local}</Texto>
                {e.endereco ? <Texto estilo="subheadline" cor="tint">{e.endereco}</Texto> : e.exigeInscricao && !minhaInscricao && !passou ? <Texto estilo="subheadline" cor="labelSecondary">Endereço completo depois da inscrição</Texto> : null}
              </View>
            </Pressable>
          </View>
          <Texto style={{ fontSize: 18, lineHeight: 28 }}>{e.descricao}</Texto>
          {e.observacaoChegada ? <Texto cor="labelSecondary">{e.observacaoChegada}</Texto> : null}
          {detalhes ? <Texto estilo="subheadline" cor="labelSecondary">{detalhes}</Texto> : null}

          {abertas && sessao && preenchendo ? (
            <View style={{ gap: 18, marginTop: 8 }}>
              <Texto estilo="title3">Para a sua inscrição</Texto>
              {e.perguntas.map((p) =>
                p.tipo === "lista" && p.opcoes?.length ? (
                  <View key={p.id} style={{ gap: 8 }}>
                    <Texto estilo="headline">{p.rotulo}</Texto>
                    <Chips rotulo={p.rotulo} valor={respostas[p.id] ?? ""} aoMudar={(v) => setRespostas({ ...respostas, [p.id]: v })} opcoes={p.opcoes.map((o) => ({ valor: o, nome: o }))} />
                  </View>
                ) : (
                  <Campo key={p.id} rotulo={p.rotulo} value={respostas[p.id] ?? ""} onChangeText={(t) => setRespostas({ ...respostas, [p.id]: t })} multiline={p.sensivel} ajuda={p.sensivel ? "Só a equipe do evento vê, e apagamos depois." : undefined} />
                ),
              )}
              {respondeuSaude ? <Interruptor rotulo="Autorizo usar esta informação de saúde durante o evento" valor={aceitoSaude} aoMudar={setAceitoSaude} ultima /> : null}
            </View>
          ) : null}
          <Botao
            titulo="Compartilhar"
            variante="simples"
            style={{ alignSelf: "flex-start" }}
            icone={<Icone ios="square.and.arrow.up" android="share" tamanho={20} cor={c.tint} />}
            onPress={() => Share.share({ message: `${e.titulo}\n${quando}\n${e.local}` }).catch(() => undefined)}
          />
        </View>
      </Tela>
      <VoltarSobreImagem para={sessao ? "/agenda" : "/explorar"} />
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: c.bgBase, borderTopWidth: 1, borderTopColor: c.separator }}>
        <View style={{ width: "100%", maxWidth: 640, alignSelf: "center", paddingHorizontal: 20, paddingTop: 14, paddingBottom: Math.max(18, baixo + 8), gap: 8 }}>
          {erro ? <Texto estilo="subheadline" cor="statusDanger">{erro}</Texto> : null}
          {minhaInscricao && !passou ? (
            <Botao titulo={minhaInscricao.situacao === "aguardando_pagamento" ? "Pagar minha inscrição" : "Ver meu ingresso"} bloco onPress={() => router.push({ pathname: "/ingresso/[id]", params: { id: minhaInscricao.id } })} />
          ) : recado ? (
            <Texto estilo="headline" style={{ textAlign: "center", paddingVertical: 8 }}>{recado}</Texto>
          ) : !sessao ? (
            <Botao titulo="Entrar para se inscrever" bloco onPress={() => router.push("/telefone")} />
          ) : (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
              <View>
                <Texto estilo="title3">{preco ? reais(preco) : "Gratuito"}</Texto>
                {preco && lote?.valeAte ? <Texto estilo="footnote" cor="labelSecondary">até {dataCurta(lote.valeAte)}</Texto> : null}
              </View>
              <Botao
                titulo={temPerguntas && !preenchendo ? "Quero ir" : lotado ? "Entrar na espera" : preco ? "Ir para o Pix" : "Confirmar"}
                bloco
                style={{ flex: 1 }}
                carregando={inscrever.isPending}
                disabled={preenchendo && (faltaResposta || (respondeuSaude && !aceitoSaude))}
                onPress={() => (temPerguntas && !preenchendo ? setPreenchendo(true) : inscrever.mutate())}
              />
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

// ------------------------------------------------------------------ ingressos

export function MeusIngressos() {
  const repo = useRepo();
  const q = useQuery({ queryKey: ["meus-ingressos"], queryFn: () => repo.meusIngressos() });
  const agora = new Date(repo.agora()).getTime();
  if (q.isLoading) return <Tela><Carregando /></Tela>;
  if (q.error) return <Tela><Erro erro={q.error} tentarDeNovo={() => q.refetch()} /></Tela>;
  const lista = q.data ?? [];
  const proximos = lista.filter((i) => new Date(i.evento.fim).getTime() >= agora);
  const passados = lista.filter((i) => new Date(i.evento.fim).getTime() < agora).reverse();
  const grupo = (itens: typeof lista) => (
    <Grupo>
      {itens.map((i, n) => (
        <Linha
          key={i.inscricao.id}
          titulo={i.evento.titulo}
          subtitulo={
            <View style={{ gap: 4, alignItems: "flex-start" }}>
              <Texto estilo="footnote" cor="labelSecondary">{intervalo(i.evento.inicio, i.evento.fim)}</Texto>
              <SituacaoIngresso i={i.inscricao} />
            </View>
          }
          inicio={<Imagem valor={imagemDoEvento(i.evento)} style={{ width: 72, height: 72, borderRadius: raio.md }} />}
          ultima={n === itens.length - 1}
          onPress={() => router.push({ pathname: "/ingresso/[id]", params: { id: i.inscricao.id } })}
        />
      ))}
    </Grupo>
  );
  return (
    <Tela>
      {!lista.length ? <Vazio titulo="Nenhum ingresso ainda" texto="Quando você se inscrever num evento, o ingresso aparece aqui." /> : null}
      {proximos.length ? grupo(proximos) : null}
      {passados.length ? (
        <>
          <Texto estilo="title3" style={{ marginTop: 20 }}>Já aconteceram</Texto>
          {grupo(passados)}
        </>
      ) : null}
    </Tela>
  );
}

export function Ingresso() {
  const { id = "", nova } = useLocalSearchParams<{ id: string; nova?: string }>();
  const repo = useRepo();
  const qc = useQueryClient();
  const pessoa = usePessoa();
  const c = useCores();
  const q = useQuery({ queryKey: ["meus-ingressos"], queryFn: () => repo.meusIngressos() });
  const [copiado, setCopiado] = useState(false);
  const pagar = useMutation({
    mutationFn: async () => {
      await new Promise((r) => setTimeout(r, 1000));
      await repo.simularInscricaoPaga?.(id);
    },
    onSuccess: () => qc.invalidateQueries(),
  });
  if (q.isLoading) return <Tela><Carregando /></Tela>;
  if (q.error) return <Tela><Erro erro={q.error} tentarDeNovo={() => q.refetch()} /></Tela>;
  const ing = q.data?.find((x) => x.inscricao.id === id);
  if (!ing) return <Tela><Vazio titulo="Ingresso não encontrado" /></Tela>;
  const { inscricao: i, evento: e } = ing;
  return (
    <Tela>
      {nova && i.situacao === "confirmada" ? (
        <View style={{ alignItems: "center", gap: 10, paddingTop: 36, paddingBottom: 20 }}>
          <Folhas alcance={96}><Icone ios="checkmark.circle.fill" android="check_circle" tamanho={64} cor={c.tint} /></Folhas>
          <Text accessibilityRole="header" style={{ fontFamily: SERIF_FORTE, fontSize: 28, lineHeight: 36, color: c.labelPrimary, textAlign: "center" }}>Sua vaga está garantida</Text>
        </View>
      ) : null}
      <Cartao style={{ padding: 0, gap: 0, overflow: "hidden" }}>
        <Imagem valor={imagemDoEvento(e)} style={{ width: "100%", aspectRatio: 2.3 }} />
        <View style={{ padding: 20, gap: 4 }}>
          <Text style={{ fontFamily: SERIF_FORTE, fontSize: 24, lineHeight: 31, color: c.labelPrimary }}>{e.titulo}</Text>
          <Texto estilo="subheadline" cor="labelSecondary">{intervalo(e.inicio, e.fim)}, {hora(e.inicio)}</Texto>
          <Texto estilo="subheadline" cor="labelSecondary">{e.endereco ?? e.local}</Texto>
          <View style={{ height: 20 }} />
        {i.situacao === "confirmada" ? (
          <View style={{ alignItems: "center", gap: 10 }}>
            <View style={{ backgroundColor: "#ffffff", padding: 14, borderRadius: raio.lg }} accessible accessibilityLabel={`QR code do ingresso ${i.codigo}`}>
              <QRCode value={i.codigo} size={220} backgroundColor="#ffffff" color="#000000" ecl="M" />
            </View>
            <Text selectable style={{ fontSize: 24, fontWeight: "700", letterSpacing: 2, color: c.labelPrimary, fontVariant: ["tabular-nums"] }}>{i.codigo}</Text>
            <Texto estilo="headline">{i.nome}</Texto>
            {i.checkInEm ? <Selo texto={`Entrada registrada às ${hora(i.checkInEm)}`} tom="sucesso" /> : <Texto estilo="subheadline" cor="labelSecondary">Mostre este código na entrada.</Texto>}
          </View>
        ) : i.situacao === "aguardando_pagamento" && ing.pixCopiaECola ? (
          <View style={{ gap: 12 }}>
            <Texto estilo="headline">Falta pagar o Pix: {reais(i.valor)}</Texto>
            <QrDoPix valor={ing.pixCopiaECola} tamanho={180} />
            <Botao
              titulo={copiado ? "Código copiado" : "Copiar código Pix"}
              bloco
              icone={<Icone ios={copiado ? "checkmark" : "doc.on.doc"} android={copiado ? "check" : "content_copy"} tamanho={18} cor={c.labelOnPrimary} />}
              onPress={async () => {
                await Clipboard.setStringAsync(ing.pixCopiaECola as string);
                setCopiado(true);
                if (Platform.OS !== "web") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }}
            />
            {repo.simularInscricaoPaga ? (
              <Botao titulo={pagar.isPending ? "Esperando o banco…" : "Já paguei"} variante="tingida" bloco carregando={pagar.isPending} onPress={() => pagar.mutate()} />
            ) : (
              <Texto estilo="subheadline" cor="labelSecondary">Depois de pagar, a tesouraria confirma e o QR do ingresso aparece aqui.</Texto>
            )}
          </View>
        ) : i.situacao === "lista_espera" ? (
          <Nota>Você está na lista de espera. Se abrir uma vaga, a equipe avisa você.</Nota>
        ) : (
          <Nota>Esta inscrição foi cancelada.</Nota>
        )}
        </View>
      </Cartao>
      {i.autorizacao === "pendente" ? (
        <Nota tom="atencao">Falta a autorização do responsável. Leve o termo assinado no dia, ou peça para ele falar com a secretaria.</Nota>
      ) : null}
      {pessoa && fazCheckIn(pessoa) ? (
        <Botao titulo="Abrir o check-in deste evento" variante="simples" style={{ alignSelf: "flex-start" }} onPress={() => router.push({ pathname: "/checkin/[id]", params: { id: e.id } })} />
      ) : null}
    </Tela>
  );
}

// ------------------------------------------------------------------ check-in (equipe)

export function EventosParaCheckIn() {
  const repo = useRepo();
  const q = useQuery({ queryKey: ["eventos"], queryFn: () => repo.eventos() });
  const agora = new Date(repo.agora()).getTime();
  const lista = (q.data ?? []).filter((e) => e.exigeInscricao && new Date(e.fim).getTime() >= agora);
  return (
    <Tela>
      <Texto cor="labelSecondary">Leia o QR do ingresso na entrada ou procure a pessoa pelo nome.</Texto>
      {q.isLoading ? <Carregando /> : q.error ? <Erro erro={q.error} tentarDeNovo={() => q.refetch()} /> : lista.length ? (
        <Grupo>
          {lista.map((e, n) => (
            <Linha
              key={e.id}
              titulo={e.titulo}
              subtitulo={`${intervalo(e.inicio, e.fim)}, ${e.local}`}
              inicio={<BlocoData momento={e.inicio} mes />}
              ultima={n === lista.length - 1}
              onPress={() => router.push({ pathname: "/checkin/[id]", params: { id: e.id } })}
            />
          ))}
        </Grupo>
      ) : (
        <Vazio titulo="Nenhum evento com inscrição" texto="Os eventos com inscrição aparecem aqui no dia." />
      )}
    </Tela>
  );
}

export function CheckIn() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const repo = useRepo();
  const qc = useQueryClient();
  const c = useCores();
  const [modo, setModo] = useState<"camera" | "nome">(Platform.OS === "web" ? "nome" : "camera");
  const [busca, setBusca] = useState("");
  const [resultado, setResultado] = useState<ResultadoCheckIn | null>(null);
  const [permissao, pedirPermissao] = useCameraPermissions();
  const travado = useRef(false);
  const evento = useQuery({ queryKey: ["evento", id, "equipe"], queryFn: () => repo.evento(id) });
  const todos = useQuery({ queryKey: ["inscricoes", id, ""], queryFn: () => repo.inscricoes(id) });
  const filtrados = useQuery({ queryKey: ["inscricoes", id, busca], queryFn: () => repo.inscricoes(id, busca), enabled: modo === "nome" });
  const desfazer = useMutation({ mutationFn: (inscricaoId: string) => repo.desfazerCheckIn(inscricaoId), onSuccess: () => qc.invalidateQueries({ queryKey: ["inscricoes", id] }) });

  useEffect(() => {
    if (!resultado) return;
    const t = setTimeout(() => {
      setResultado(null);
      travado.current = false;
    }, 2400);
    return () => clearTimeout(t);
  }, [resultado]);

  async function ler(codigo: string) {
    if (travado.current) return;
    travado.current = true;
    const r = await repo.checkIn(id, codigo).catch((e): ResultadoCheckIn => ({ ok: false, mensagem: mensagem(e), inscricao: null }));
    setResultado(r);
    if (Platform.OS !== "web") void Haptics.notificationAsync(r.ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
    void qc.invalidateQueries({ queryKey: ["inscricoes", id] });
  }

  const confirmadas = (todos.data ?? []).filter((i) => i.situacao === "confirmada");
  const entraram = confirmadas.filter((i) => i.checkInEm).length;
  const escuro = modo === "camera";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: escuro ? "#000000" : c.bgGrouped }} edges={["top", "bottom"]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 17, fontWeight: "600", color: escuro ? "#ffffff" : c.labelPrimary }} numberOfLines={1}>{evento.data?.evento.titulo ?? "Check-in"}</Text>
          <Text style={{ fontSize: 13, color: escuro ? "#d0d0d0" : c.labelSecondary }}>{entraram} de {confirmadas.length} confirmados já entraram</Text>
        </View>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Fechar o check-in"
          style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: escuro ? "#333333" : c.fillControl }}
        >
          <Icone ios="xmark" android="close" tamanho={18} cor={escuro ? "#ffffff" : c.labelSecondary} />
        </Pressable>
      </View>
      <View style={{ paddingBottom: 8 }}>
        <Segmentado rotulo="Como dar entrada" valor={modo} aoMudar={setModo} opcoes={[{ valor: "camera", nome: "Ler o QR" }, { valor: "nome", nome: "Buscar pelo nome" }]} />
      </View>

      {modo === "camera" ? (
        <View style={{ flex: 1 }}>
          {!permissao ? <Carregando /> : !permissao.granted ? (
            <View style={{ padding: 24, gap: 12 }}>
              <Text style={{ color: "#ffffff", fontSize: 17 }}>Para ler os ingressos, o app precisa usar a câmera.</Text>
              {permissao.canAskAgain ? <Botao titulo="Permitir a câmera" onPress={() => pedirPermissao()} /> : <Botao titulo="Abrir os ajustes" onPress={() => Linking.openSettings()} />}
              <Botao titulo="Buscar pelo nome" variante="tingida" onPress={() => setModo("nome")} />
            </View>
          ) : (
            <CameraView
              style={{ flex: 1 }}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
              onBarcodeScanned={resultado ? undefined : ({ data }) => void ler(data)}
            >
              <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }} pointerEvents="none">
                <View style={{ width: 240, height: 240, borderRadius: 28, borderWidth: 4, borderColor: "#ffffff" }} />
                <Text style={{ color: "#ffffff", fontSize: 17, marginTop: 16, fontWeight: "600" }}>Aponte para o QR do ingresso</Text>
              </View>
            </CameraView>
          )}
        </View>
      ) : (
        <Tela>
          <Campo rotulo="Nome ou código" placeholder="Ex.: Rafael ou VG-7Q4K-2M" value={busca} onChangeText={setBusca} autoCorrect={false} />
          {filtrados.isLoading ? <Carregando /> : (
            <Grupo>
              {(filtrados.data ?? []).slice(0, 40).map((i, n, lista) => (
                <Linha
                  key={i.id}
                  titulo={i.nome}
                  subtitulo={<SituacaoIngresso i={i} />}
                  ultima={n === lista.length - 1}
                  seta={false}
                  acao={
                    i.checkInEm ? (
                      <Botao titulo="Desfazer" variante="simples" onPress={() => desfazer.mutate(i.id)} />
                    ) : i.situacao === "confirmada" ? (
                      <Botao titulo="Dar entrada" variante="tingida" onPress={() => void ler(i.id)} />
                    ) : null
                  }
                />
              ))}
            </Grupo>
          )}
        </Tela>
      )}

      {resultado ? (
        <View
          accessibilityLiveRegion="assertive"
          accessibilityRole="alert"
          style={{
            position: "absolute", left: 16, right: 16, bottom: 32, borderRadius: raio.xl, padding: 20, gap: 6, alignItems: "center",
            backgroundColor: resultado.ok ? c.fillPrimary : c.fillDanger,
          }}
        >
          <Icone ios={resultado.ok ? "checkmark.circle.fill" : "xmark.octagon.fill"} android={resultado.ok ? "check_circle" : "cancel"} tamanho={44} cor="#ffffff" />
          <Text style={{ color: "#ffffff", fontSize: 22, fontWeight: "700", textAlign: "center" }}>{resultado.mensagem}</Text>
          {resultado.inscricao ? (
            <Text style={{ color: "#ffffff", fontSize: 17, textAlign: "center" }}>
              {resultado.inscricao.nome}{resultado.inscricao.idade !== null ? `, ${resultado.inscricao.idade} anos` : ""}
            </Text>
          ) : null}
        </View>
      ) : null}
    </SafeAreaView>
  );
}
