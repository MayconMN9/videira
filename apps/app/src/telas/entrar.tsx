/** Entrar: boas-vindas, celular, código, consentimento (LGPD), visitante e explorar sem conta. */
import { useQuery } from "@tanstack/react-query";
import { CODIGO_DEMO, type Canal, dataISO, hora, imagemDoEvento, iniciais, intervalo, mascararTelefone, somarDias, VERSAO_TERMO } from "@videira/dados";
import { raio } from "@videira/tokens";
import { Link, router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { mensagem, useRepo } from "@/lib/consultas";
import { Avatar, BlocoData, Botao, Campo, Grupo, Interruptor, Linha, Nota, Secao, Segmentado, Tela, Texto } from "@/ui";
import { CartaoEvento } from "./agenda";
import { avisar } from "@/ui/dialogo";
import { Imagem } from "@/ui/imagem";
import { useMenosMovimento } from "@/ui/movimento";
import { SERIF_FORTE, useCores } from "@/ui/tema";

export function BoasVindas() {
  const repo = useRepo();
  const [erro, setErro] = useState<string | null>(null);
  const [demo, setDemo] = useState(false);
  // A videira chega devagar, uma vez só, na abertura.
  const zoom = useRef(new Animated.Value(1.14)).current;
  const menos = useMenosMovimento();
  useEffect(() => {
    if (menos) zoom.setValue(1);
    else Animated.timing(zoom, { toValue: 1, duration: 2200, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== "web" }).start();
  }, [zoom, menos]);
  const { bottom, top } = useSafeAreaInsets();
  const exemplos = repo.pessoasDeExemplo?.() ?? [];
  const c = useCores();
  return (
    <View style={{ flex: 1, backgroundColor: "#062A19", overflow: "hidden" }}>
      <Animated.View style={{ position: "absolute", top: 0, left: 0, right: 0, height: "76%", transform: [{ scale: zoom }] }}>
        <Imagem valor="arte:videira" style={{ width: "100%", height: "100%" }} />
      </Animated.View>
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(6,42,25,0.38)" }} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "flex-end", paddingTop: top + 220 }} showsVerticalScrollIndicator={false}>
        <View style={{ width: "100%", maxWidth: 520, alignSelf: "center", paddingHorizontal: 28, paddingBottom: 28, gap: 6 }}>
          <Text accessibilityRole="header" style={{ fontFamily: SERIF_FORTE, fontSize: 44, lineHeight: 52, color: "#ffffff" }}>Videira Goianira</Text>
          <Text style={{ fontSize: 18, lineHeight: 26, color: "#DDF2E4" }}>A sua igreja, a sua célula e a Palavra, todos os dias.</Text>
        </View>
        <View style={{ backgroundColor: c.bgBase, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 24, paddingTop: 28, paddingBottom: bottom + 24 }}>
          <View style={{ width: "100%", maxWidth: 480, alignSelf: "center", gap: 12 }}>
            <Botao titulo="Entrar" bloco onPress={() => router.push("/telefone")} />
            <Botao titulo="É a minha primeira vez" variante="tingida" bloco onPress={() => router.push("/visitante")} />
            <Botao titulo="Só quero conhecer" variante="simples" bloco onPress={() => router.push("/explorar")} />
            {repo.modo === "demo" && exemplos.length ? (
              <View style={{ borderTopWidth: 1, borderTopColor: c.separator, paddingTop: 8 }}>
                {demo ? (
                  exemplos.map((p, i) => (
                    <Linha key={p.id} titulo={p.nome} subtitulo={p.descricao} ultima={i === exemplos.length - 1} inicio={<Avatar iniciais={iniciais(p.nome)} />} onPress={() => repo.entrarComo?.(p.id).catch((e) => setErro(mensagem(e)))} />
                  ))
                ) : (
                  <Botao titulo="Testar com uma pessoa de exemplo" variante="simples" bloco onPress={() => setDemo(true)} />
                )}
                {erro ? <Texto cor="statusDanger">{erro}</Texto> : null}
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

export function Telefone() {
  const repo = useRepo();
  const [telefone, setTelefone] = useState("");
  const [canal, setCanal] = useState<Canal>("whatsapp");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const pronto = telefone.replace(/\D/g, "").length >= 10;
  async function enviar() {
    setErro(null);
    setOcupado(true);
    try {
      await repo.enviarCodigo(telefone, canal);
      router.push({ pathname: "/codigo", params: { telefone, canal } });
    } catch (e) {
      setErro(mensagem(e));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <Tela contentContainerStyle={{ padding: 20, gap: 20 }}>
      <Texto cor="labelSecondary">Use o número do seu celular. Vamos mandar um código: não precisa de senha.</Texto>
      <Campo
        rotulo="Celular"
        value={telefone}
        onChangeText={(t) => setTelefone(mascararTelefone(t))}
        placeholder="(62) 9 0000-0000"
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        erro={erro}
        autoFocus
      />
      <View style={{ gap: 6 }}>
        <Texto estilo="footnote" cor="labelSecondary" style={{ fontWeight: "600" }}>Receber o código pelo</Texto>
        <Segmentado rotulo="Receber o código pelo" valor={canal} aoMudar={setCanal} opcoes={[{ valor: "whatsapp", nome: "WhatsApp" }, { valor: "sms", nome: "SMS" }]} />
      </View>
      <Botao titulo="Enviar código" bloco disabled={!pronto} carregando={ocupado} onPress={enviar} />
      {repo.modo === "demo" ? <Nota>Na demonstração, use um celular de exemplo, como (62) 9 9999-7735 (Rafael), e o código {CODIGO_DEMO}.</Nota> : null}
      <Texto estilo="footnote" cor="labelSecondary" style={{ textAlign: "center" }}>Trocou de número? Fale com a secretaria da igreja.</Texto>
    </Tela>
  );
}

export function Codigo() {
  const repo = useRepo();
  const { telefone = "", canal = "whatsapp" } = useLocalSearchParams<{ telefone: string; canal: Canal }>();
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [espera, setEspera] = useState(45);
  useEffect(() => {
    const t = setInterval(() => setEspera((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);
  async function confirmar(valor = codigo) {
    setErro(null);
    setOcupado(true);
    try {
      const r = await repo.confirmarCodigo(telefone, valor);
      if (r.precisaConsentimento) router.replace({ pathname: "/consentimento", params: { nome: r.nomeConhecido ?? "" } });
    } catch (e) {
      setErro(mensagem(e));
    } finally {
      setOcupado(false);
    }
  }
  async function reenviar(c: Canal) {
    try {
      await repo.enviarCodigo(telefone, c);
      setEspera(45);
    } catch (e) {
      setErro(mensagem(e));
    }
  }
  return (
    <Tela contentContainerStyle={{ padding: 20, gap: 20 }}>
      <Texto estilo="title2">Digite o código</Texto>
      <Texto cor="labelSecondary">Mandamos 6 números pelo {canal === "sms" ? "SMS" : "WhatsApp"} para {telefone}.</Texto>
      <Campo
        rotulo="Código de 6 números"
        value={codigo}
        onChangeText={(t) => {
          const d = t.replace(/\D/g, "").slice(0, 6);
          setCodigo(d);
          if (d.length === 6) void confirmar(d);
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={6}
        erro={erro}
        autoFocus
        style={{ fontSize: 28, letterSpacing: 12, textAlign: "center", fontVariant: ["tabular-nums"] }}
        ajuda={repo.modo === "demo" ? `Na demonstração, o código é ${CODIGO_DEMO}.` : "No iPhone, o código aparece sozinho acima do teclado."}
      />
      <Botao titulo="Continuar" bloco disabled={codigo.length !== 6} carregando={ocupado} onPress={() => confirmar()} />
      <View style={{ flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <Botao titulo={espera ? `Reenviar em 0:${String(espera).padStart(2, "0")}` : "Reenviar código"} variante="simples" disabled={espera > 0} onPress={() => reenviar(canal)} />
        <Botao titulo="Receber por SMS" variante="simples" disabled={espera > 0} onPress={() => reenviar("sms")} />
      </View>
      <Botao titulo="Trocar número" variante="simples" onPress={() => router.back()} />
    </Tela>
  );
}

export function Consentimento() {
  const repo = useRepo();
  const { nome: nomeConhecido = "" } = useLocalSearchParams<{ nome: string }>();
  const [nome, setNome] = useState("");
  const [aceito, setAceito] = useState(false);
  const [prefs, setPrefs] = useState({ diretorio: true, aniversario: false, fotos: false, avisosWhatsapp: false, avisosPush: true });
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const precisaNome = !nomeConhecido;
  async function criar() {
    setErro(null);
    setOcupado(true);
    try {
      await repo.concluirCadastro({ nome: nomeConhecido || nome, preferencias: prefs });
    } catch (e) {
      setErro(mensagem(e));
      setOcupado(false);
    }
  }
  return (
    <Tela>
      <Texto cor="labelSecondary">
        {nomeConhecido ? `Olá, ${nomeConhecido.split(" ")[0]}! ` : ""}A igreja vai guardar alguns dados seus. Você escolhe o que compartilhar.
      </Texto>
      {precisaNome ? <Campo rotulo="Seu nome" value={nome} onChangeText={setNome} textContentType="name" autoComplete="name" placeholder="Nome e sobrenome" /> : null}
      <View style={{ gap: 6 }}>
        <Texto estilo="footnote" cor="labelSecondary">Necessário para a conta</Texto>
        <Grupo>
          <View style={{ padding: 16, paddingBottom: 4 }}>
            <Texto estilo="subheadline">
              Seu nome, seu celular e o seu vínculo com a Videira Goianira. Esse vínculo é um dado sensível pela LGPD: só a secretaria e os líderes da sua célula veem.
            </Texto>
          </View>
          <Interruptor rotulo="Concordo com o uso desses dados" valor={aceito} aoMudar={setAceito} ultima />
        </Grupo>
      </View>
      <View style={{ gap: 6 }}>
        <Texto estilo="footnote" cor="labelSecondary">Opcional, você decide</Texto>
        <Grupo>
          <Interruptor rotulo="Mostrar meu aniversário" ajuda="Só para a sua célula" valor={prefs.aniversario} aoMudar={(v) => setPrefs({ ...prefs, aniversario: v })} />
          <Interruptor rotulo="Aparecer nas fotos" ajuda="Álbuns de cultos e eventos" valor={prefs.fotos} aoMudar={(v) => setPrefs({ ...prefs, fotos: v })} />
          <Interruptor rotulo="Avisos no celular" ajuda="Você escolhe os tipos depois" valor={prefs.avisosPush} aoMudar={(v) => setPrefs({ ...prefs, avisosPush: v })} />
          <Interruptor rotulo="Avisos pelo WhatsApp" valor={prefs.avisosWhatsapp} aoMudar={(v) => setPrefs({ ...prefs, avisosWhatsapp: v })} ultima />
        </Grupo>
      </View>
      <Botao
        titulo="Ler a Política de privacidade"
        variante="simples"
        onPress={() => avisar("Política de privacidade", `A igreja usa seus dados para cuidar de você e organizar a comunidade. Você pode baixar uma cópia ou excluir a conta quando quiser, em Você › Privacidade e dados. Versão ${VERSAO_TERMO}.`)}
      />
      {erro ? <Texto cor="statusDanger">{erro}</Texto> : null}
      <Botao titulo="Criar minha conta" bloco disabled={!aceito || (precisaNome && !nome.trim())} carregando={ocupado} onPress={criar} />
      <Texto estilo="footnote" cor="labelSecondary" style={{ textAlign: "center" }}>Mude quando quiser em Você › Privacidade e dados.</Texto>
    </Tela>
  );
}

export function Visitante() {
  const repo = useRepo();
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [aceita, setAceita] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pronto, setPronto] = useState(false);
  if (pronto) {
    return (
      <Tela contentContainerStyle={{ padding: 24, gap: 16 }}>
        <Texto estilo="title1">Obrigado, {nome.split(" ")[0]}!</Texto>
        <Texto cor="labelSecondary">Alguém da Videira Goianira vai chamar você no WhatsApp para dar as boas-vindas e contar sobre as células.</Texto>
        <Botao titulo="Encontrar uma célula" bloco onPress={() => router.push("/celulas")} />
        <Botao titulo="Ver a agenda" variante="tingida" bloco onPress={() => router.push("/explorar")} />
      </Tela>
    );
  }
  return (
    <Tela contentContainerStyle={{ padding: 20, gap: 16 }}>
      <Texto estilo="title1">Que bom ter você aqui</Texto>
      <Texto cor="labelSecondary">Deixe seu nome e WhatsApp para receber as boas-vindas. Leva menos de um minuto e não precisa de senha.</Texto>
      <Campo rotulo="Seu nome" value={nome} onChangeText={setNome} placeholder="Ex.: Maria da Silva" textContentType="name" autoComplete="name" />
      <Campo rotulo="WhatsApp" value={telefone} onChangeText={(t) => setTelefone(mascararTelefone(t))} placeholder="(62) 9 0000-0000" keyboardType="phone-pad" />
      <Grupo>
        <Interruptor rotulo="Aceito que a Videira Goianira fale comigo pelo WhatsApp para dar boas-vindas e me convidar para uma célula." valor={aceita} aoMudar={setAceita} ultima />
      </Grupo>
      {erro ? <Texto cor="statusDanger">{erro}</Texto> : null}
      <Botao
        titulo="Enviar"
        bloco
        carregando={ocupado}
        disabled={!nome.trim() || telefone.replace(/\D/g, "").length < 10 || !aceita}
        onPress={async () => {
          setErro(null);
          setOcupado(true);
          try {
            await repo.registrarVisitante({ nome, telefone, aceitaContato: aceita });
            setPronto(true);
          } catch (e) {
            setErro(mensagem(e));
          } finally {
            setOcupado(false);
          }
        }}
      />
      <Link href="/telefone" asChild>
        <Pressable accessibilityRole="link" style={{ minHeight: 44, alignItems: "center", justifyContent: "center" }}>
          <Texto cor="tint" style={{ fontWeight: "600" }}>Já sou membro</Texto>
        </Pressable>
      </Link>
    </Tela>
  );
}

export function Explorar() {
  const repo = useRepo();
  const hoje = dataISO(repo.agora());
  const agenda = useQuery({ queryKey: ["agenda-publica", hoje], queryFn: () => repo.agenda(hoje, somarDias(hoje, 6)) });
  const eventos = useQuery({ queryKey: ["eventos"], queryFn: () => repo.eventos() });
  const futuros = (eventos.data ?? []).filter((e) => new Date(e.fim).getTime() > new Date(repo.agora()).getTime());
  return (
    <Tela>
      <Secao titulo="Nesta semana">
        <View>
          {(agenda.data ?? []).map((a, i, lista) => (
            <Linha key={a.id} titulo={a.titulo} subtitulo={a.local} valor={hora(a.inicio)} ultima={i === lista.length - 1} inicio={<BlocoData momento={a.inicio} />} />
          ))}
        </View>
      </Secao>
      <Secao titulo="Eventos">
        <View style={{ gap: 28 }}>
          {futuros.map((e) => <CartaoEvento key={e.id} id={e.id} titulo={e.titulo} imagem={imagemDoEvento(e)} detalhe={intervalo(e.inicio, e.fim)} />)}
        </View>
      </Secao>
      <Secao titulo="Células perto de você">
        <Imagem valor="arte:celula" style={{ width: "100%", aspectRatio: 1.9, borderRadius: raio.xl }} />
        <Texto cor="labelSecondary">Grupos pequenos que se encontram nas casas durante a semana.</Texto>
        <Botao titulo="Encontrar uma célula" variante="tingida" bloco onPress={() => router.push("/celulas")} />
      </Secao>
      <Botao titulo="Entrar" bloco style={{ marginTop: 16 }} onPress={() => router.push("/telefone")} />
    </Tela>
  );
}
