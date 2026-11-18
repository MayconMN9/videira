/** Eventos: página do evento com inscrição, meu ingresso (QR), lista de ingressos e o check-in da equipe. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type Inscricao, type ResultadoCheckIn, dataCurta, dataISO, fazCheckIn, hora, intervalo, plural, reais,
} from "@videira/dados";
import { raio } from "@videira/tokens";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Linking, Platform, Pressable, Share, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { SafeAreaView } from "react-native-safe-area-context";
import { mensagem, useRepo } from "@/lib/consultas";
import { usePessoa, useSessao } from "@/lib/sessao";
import {
  BlocoData, Botao, Campo, Carregando, Cartao, Chips, Erro, Grupo, Icone, Interruptor, Kicker, Linha, Nota, Segmentado, Selo, Tela, Texto, Vazio,
} from "@/ui";
import { useCores } from "@/ui/tema";
import { QrDoPix } from "./contribuir";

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
  const [erro, setErro] = useState<string | null>(null);
  const inscrever = useMutation({
    mutationFn: () => repo.inscrever(id, respostas),
    onSuccess: (ing) => {
      void qc.invalidateQueries();
      router.replace({ pathname: "/ingresso/[id]", params: { id: ing.inscricao.id } });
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

  return (
    <>
      <Stack.Screen options={{ title: "Evento" }} />
      <Tela>
        <View style={{ gap: 4, paddingHorizontal: 4 }}>
          <Kicker cor="accentMagenta">{e.publico}</Kicker>
          <Texto estilo="title1">{e.titulo}</Texto>
        </View>
        <Grupo>
          <Linha titulo={quando} inicio={<Icone ios="calendar" android="calendar_month" cor={c.tint} />} />
          <Linha
            titulo={e.local}
            subtitulo={e.endereco ?? (minhaInscricao ? undefined : "O endereço completo aparece para quem se inscreve.")}
            inicio={<Icone ios="mappin.and.ellipse" android="location_on" cor={c.tint} />}
            onPress={e.endereco ? () => Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(e.endereco as string)}`) : undefined}
          />
          {e.exigeInscricao ? (
            <Linha
              titulo={preco ? `${reais(preco)}${lote?.nome ? ` · ${lote.nome}` : ""}` : "Gratuito"}
              subtitulo={lote?.valeAte && preco ? `Este valor vale até ${dataCurta(lote.valeAte)}` : undefined}
              inicio={<Icone ios="ticket" android="confirmation_number" cor={c.tint} />}
            />
          ) : null}
          {e.idadeMin !== null || e.idadeMax !== null ? (
            <Linha
              titulo={e.idadeMin !== null && e.idadeMax !== null ? `De ${e.idadeMin} a ${e.idadeMax} anos` : e.idadeMin !== null ? `A partir de ${e.idadeMin} anos` : `Até ${e.idadeMax} anos`}
              inicio={<Icone ios="person.2" android="group" cor={c.tint} />}
            />
          ) : null}
          {vagasRestantes !== null ? (
            <Linha
              titulo={lotado ? (e.listaEspera ? "Vagas esgotadas · lista de espera aberta" : "Vagas esgotadas") : plural(vagasRestantes, "vaga restante", "vagas restantes")}
              subtitulo={e.inscricoesAte ? `Inscrições até ${dataCurta(e.inscricoesAte)}` : undefined}
              inicio={<Icone ios="chair" android="event_seat" cor={c.tint} />}
              ultima
            />
          ) : null}
        </Grupo>
        <Texto style={{ paddingHorizontal: 4 }}>{e.descricao}</Texto>
        {e.observacaoChegada ? <Nota>{e.observacaoChegada}</Nota> : null}

        {passou ? (
          <Nota>Este evento já aconteceu.</Nota>
        ) : minhaInscricao ? (
          <Cartao>
            <Kicker icone={<Icone ios="checkmark.circle.fill" android="check_circle" tamanho={16} cor={c.tint} />}>Você está inscrito</Kicker>
            <SituacaoIngresso i={minhaInscricao} />
            <Botao titulo="Ver meu ingresso" style={{ alignSelf: "flex-start", marginTop: 8 }} onPress={() => router.push({ pathname: "/ingresso/[id]", params: { id: minhaInscricao.id } })} />
          </Cartao>
        ) : !e.exigeInscricao ? (
          <Nota tom="sucesso">Não precisa de inscrição. É só chegar!</Nota>
        ) : encerradas ? (
          <Nota>As inscrições encerraram em {dataCurta(e.inscricoesAte as string)}.</Nota>
        ) : lotado && !e.listaEspera ? (
          <Nota>As vagas acabaram.</Nota>
        ) : !sessao ? (
          <Cartao>
            <Texto estilo="headline">Para se inscrever, entre com o seu celular</Texto>
            <Texto estilo="subheadline" cor="labelSecondary">Leva um minuto e não precisa de senha.</Texto>
            <Botao titulo="Entrar" style={{ alignSelf: "flex-start", marginTop: 8 }} onPress={() => router.push("/telefone")} />
          </Cartao>
        ) : (
          <Cartao style={{ gap: 12 }}>
            <Texto estilo="headline">Inscrição</Texto>
            {e.perguntas.map((p) =>
              p.tipo === "lista" && p.opcoes?.length ? (
                <View key={p.id} style={{ gap: 6 }}>
                  <Texto estilo="footnote" cor="labelSecondary" style={{ fontWeight: "600" }}>{p.rotulo}</Texto>
                  <Chips rotulo={p.rotulo} valor={respostas[p.id] ?? ""} aoMudar={(v) => setRespostas({ ...respostas, [p.id]: v })} opcoes={p.opcoes.map((o) => ({ valor: o, nome: o }))} />
                </View>
              ) : (
                <Campo
                  key={p.id}
                  rotulo={p.rotulo}
                  value={respostas[p.id] ?? ""}
                  onChangeText={(t) => setRespostas({ ...respostas, [p.id]: t })}
                  multiline={p.sensivel}
                  ajuda={p.sensivel ? "Só a equipe do evento vê. A informação é apagada depois do evento." : undefined}
                />
              ),
            )}
            {respondeuSaude ? (
              <Grupo style={{ backgroundColor: c.bgElevated2 }}>
                <Interruptor rotulo="Autorizo a equipe a usar essa informação de saúde só durante o evento" valor={aceitoSaude} aoMudar={setAceitoSaude} ultima />
              </Grupo>
            ) : null}
            {erro ? <Texto cor="statusDanger">{erro}</Texto> : null}
            <Botao
              titulo={lotado ? "Entrar na lista de espera" : preco ? `Inscrever-me · ${reais(preco)}` : "Confirmar inscrição"}
              bloco
              carregando={inscrever.isPending}
              disabled={faltaResposta || (respondeuSaude && !aceitoSaude)}
              onPress={() => inscrever.mutate()}
            />
            {preco ? <Texto estilo="footnote" cor="labelSecondary">O pagamento é por Pix, na tela seguinte. A vaga fica guardada para você.</Texto> : null}
          </Cartao>
        )}
        <Botao
          titulo="Compartilhar"
          variante="simples"
          icone={<Icone ios="square.and.arrow.up" android="share" tamanho={18} cor={c.tint} />}
          style={{ alignSelf: "flex-start" }}
          onPress={() => Share.share({ message: `${e.titulo} — ${quando} · ${e.local}` }).catch(() => undefined)}
        />
      </Tela>
    </>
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
              <Texto estilo="footnote" cor="labelSecondary">{intervalo(i.evento.inicio, i.evento.fim)} · {i.evento.local}</Texto>
              <SituacaoIngresso i={i.inscricao} />
            </View>
          }
          inicio={<BlocoData momento={i.evento.inicio} mes />}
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
          <Texto estilo="footnote" cor="labelSecondary" style={{ paddingHorizontal: 16, marginTop: 8 }}>Eventos que já passaram</Texto>
          {grupo(passados)}
        </>
      ) : null}
    </Tela>
  );
}

export function Ingresso() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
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
      <Cartao style={{ gap: 6, alignItems: "stretch" }}>
        <Kicker cor="accentMagenta">{e.publico}</Kicker>
        <Texto estilo="title2">{e.titulo}</Texto>
        <Texto estilo="subheadline">{intervalo(e.inicio, e.fim)}, {hora(e.inicio)} · {e.local}</Texto>
        {e.endereco ? <Texto estilo="footnote" cor="labelSecondary">{e.endereco}</Texto> : null}
        <View style={{ height: 1, backgroundColor: c.separator, marginVertical: 10 }} />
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
      <Texto cor="labelSecondary" style={{ paddingHorizontal: 4 }}>Leia o QR do ingresso na entrada ou procure a pessoa pelo nome.</Texto>
      {q.isLoading ? <Carregando /> : q.error ? <Erro erro={q.error} tentarDeNovo={() => q.refetch()} /> : lista.length ? (
        <Grupo>
          {lista.map((e, n) => (
            <Linha
              key={e.id}
              titulo={e.titulo}
              subtitulo={`${intervalo(e.inicio, e.fim)} · ${e.local}`}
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
      <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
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
                  direita={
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
