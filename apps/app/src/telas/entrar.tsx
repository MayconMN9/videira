/** Entrar: boas-vindas, celular, código, consentimento (LGPD), visitante e explorar sem conta. */
import { useQuery } from "@tanstack/react-query";
import { CODIGO_DEMO, type Canal, dataISO, hora, iniciais, mascararTelefone, somarDias, VERSAO_TERMO } from "@videira/dados";
import { Link, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { mensagem, useRepo } from "@/lib/consultas";
import { Avatar, BlocoData, Botao, Campo, Cartao, Grupo, Icone, Interruptor, Linha, Nota, Segmentado, Selo, Tela, Texto } from "@/ui";
import { avisar } from "@/ui/dialogo";
import { useCores } from "@/ui/tema";

function Marca() {
  const c = useCores();
  return (
    <View style={{ alignItems: "center", gap: 12 }}>
      <View style={{ width: 88, height: 88, borderRadius: 24, backgroundColor: c.fillPrimary, alignItems: "center", justifyContent: "center" }}>
        <Icone ios="leaf.fill" android="eco" tamanho={44} cor={c.labelOnPrimary} />
      </View>
      <View style={{ alignItems: "center" }}>
        <Texto estilo="largeTitle">Videira</Texto>
        <Texto estilo="title3" cor="labelSecondary">Goianira</Texto>
      </View>
    </View>
  );
}

export function BoasVindas() {
  const repo = useRepo();
  const [erro, setErro] = useState<string | null>(null);
  const exemplos = repo.pessoasDeExemplo?.() ?? [];
  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
      <Tela contentContainerStyle={{ padding: 24, paddingBottom: 40, gap: 24, flexGrow: 1, justifyContent: "center" }}>
        <Marca />
        <Texto estilo="body" cor="labelSecondary" style={{ textAlign: "center" }}>
          Avisos, Bíblia, sua célula e os eventos da igreja num lugar só.
        </Texto>
        <View style={{ gap: 12 }}>
          <Botao titulo="Entrar" bloco onPress={() => router.push("/telefone")} />
          <Botao titulo="Primeira vez aqui?" variante="tingida" bloco onPress={() => router.push("/visitante")} />
          <Botao titulo="Explorar sem conta" variante="simples" bloco onPress={() => router.push("/explorar")} />
        </View>
        {repo.modo === "demo" && exemplos.length ? (
          <View style={{ gap: 8 }}>
            <Texto estilo="footnote" cor="labelSecondary" style={{ paddingHorizontal: 16 }}>Demonstração: entre como</Texto>
            <Grupo>
              {exemplos.map((p, i) => (
                <Linha
                  key={p.id}
                  titulo={p.nome}
                  subtitulo={p.descricao}
                  ultima={i === exemplos.length - 1}
                  inicio={<Avatar iniciais={iniciais(p.nome)} />}
                  onPress={() => repo.entrarComo?.(p.id).catch((e) => setErro(mensagem(e)))}
                />
              ))}
            </Grupo>
            {erro ? <Texto cor="statusDanger">{erro}</Texto> : null}
          </View>
        ) : null}
        <Texto estilo="footnote" cor="labelSecondary" style={{ textAlign: "center" }}>
          Ao continuar, você concorda com os Termos de uso e a Política de privacidade.
        </Texto>
      </Tela>
    </SafeAreaView>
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
      <Texto cor="labelSecondary" style={{ paddingHorizontal: 4 }}>
        {nomeConhecido ? `Olá, ${nomeConhecido.split(" ")[0]}! ` : ""}A igreja vai guardar alguns dados seus. Você escolhe o que compartilhar.
      </Texto>
      {precisaNome ? <Campo rotulo="Seu nome" value={nome} onChangeText={setNome} textContentType="name" autoComplete="name" placeholder="Nome e sobrenome" /> : null}
      <View style={{ gap: 6 }}>
        <Texto estilo="footnote" cor="labelSecondary" style={{ paddingHorizontal: 16 }}>Necessário para a conta</Texto>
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
        <Texto estilo="footnote" cor="labelSecondary" style={{ paddingHorizontal: 16 }}>Opcional, você decide</Texto>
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
          <Texto cor="tint" style={{ fontWeight: "600" }}>Já sou membro · Entrar</Texto>
        </Pressable>
      </Link>
    </Tela>
  );
}

export function Explorar() {
  const repo = useRepo();
  const hoje = dataISO(repo.agora());
  const agenda = useQuery({ queryKey: ["agenda-publica", hoje], queryFn: () => repo.agenda(hoje, somarDias(hoje, 30)) });
  return (
    <Tela>
      <Texto cor="labelSecondary" style={{ paddingHorizontal: 4 }}>Cultos e eventos da Videira Goianira. Para se inscrever ou contribuir, entre com o seu celular.</Texto>
      <Grupo>
        {(agenda.data ?? []).slice(0, 8).map((a, i, lista) => (
          <Linha
            key={a.id}
            titulo={a.titulo}
            subtitulo={`${hora(a.inicio)} · ${a.local}${a.observacao ? ` · ${a.observacao}` : ""}`}
            ultima={i === lista.length - 1}
            inicio={<BlocoData momento={a.inicio} />}
            onPress={a.eventoId ? () => router.push({ pathname: "/evento/[id]", params: { id: a.eventoId as string } }) : undefined}
            direita={a.tipo === "evento" ? <Selo texto="Evento" tom="info" /> : undefined}
          />
        ))}
      </Grupo>
      <Cartao>
        <Texto estilo="headline">Encontre uma célula perto de você</Texto>
        <Texto estilo="subheadline" cor="labelSecondary">Grupos pequenos que se encontram nas casas durante a semana.</Texto>
        <Botao titulo="Encontrar uma célula" variante="tingida" style={{ alignSelf: "flex-start", marginTop: 8 }} onPress={() => router.push("/celulas")} />
      </Cartao>
      <Botao titulo="Entrar" bloco onPress={() => router.push("/telefone")} />
    </Tela>
  );
}
