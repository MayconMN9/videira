/** Liderança no celular: tesouraria do mês, aprovar despesas, pedir despesa com foto, chamada da célula e enviar aviso. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type Aviso, type Lancamento, type PublicoAviso, type TipoAviso, LIMITE_SEM_PASTOR, cuidaDePessoas, dataCurta, dataISO, dataPorExtenso,
  hora, mascararReais, mascararTelefone, mesISO, mesPorExtenso, podeAprovar, podeEnviarAviso, prazoDaConta, precisaDoPastor, reais, somarDias, somarMeses,
} from "@videira/dados";
import { raio } from "@videira/tokens";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Linking, Platform, TextInput, View } from "react-native";
import { mensagem, useRepo } from "@/lib/consultas";
import { usePessoa } from "@/lib/sessao";
import {
  Botao, Campo, Carregando, Cartao, Chips, Erro, Grupo, Icone, Kicker, Linha, Nota, Secao, Segmentado, Selo, Tela, Texto, Vazio,
} from "@/ui";
import { CartaoAviso } from "@/ui/aviso";
import { avisar, confirmar } from "@/ui/dialogo";
import { useCores } from "@/ui/tema";

const vibrar = () => {
  if (Platform.OS !== "web") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
};

const maiuscula = (t: string) => `${t.charAt(0).toUpperCase()}${t.slice(1)}`;

/** Barra de quanto do orçamento já foi usado. */
function BarraDeUso({ usado, previsto, rotulo }: { usado: number; previsto: number; rotulo: string }) {
  const c = useCores();
  const fracao = previsto > 0 ? usado / previsto : 0;
  const passou = fracao > 1;
  return (
    <View style={{ gap: 4 }} accessible accessibilityLabel={`${rotulo}: ${reais(usado)} de ${reais(previsto)}`}>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: c.fillControl, overflow: "hidden" }}>
        <View style={{ width: `${Math.min(100, Math.round(fracao * 100))}%`, height: 8, borderRadius: 4, backgroundColor: passou ? c.statusDanger : fracao > 0.85 ? c.statusWarning : c.tint }} />
      </View>
      <Texto estilo="footnote" cor="labelSecondary">
        {rotulo}: {reais(usado)} de {reais(previsto)}{passou ? " · passou do previsto" : ""}
      </Texto>
    </View>
  );
}

// ------------------------------------------------------------------ tesouraria

export function Tesouraria() {
  const repo = useRepo();
  const mesAtual = mesISO(repo.agora());
  const [mes, setMes] = useState(mesAtual);
  const q = useQuery({ queryKey: ["tesouraria", mes], queryFn: () => repo.resumoTesouraria(mes) });
  const d = q.data;
  const total = (d?.saldos ?? []).reduce((s, x) => s + x.saldo, 0);
  return (
    <Tela>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Botao titulo="‹" variante="tingida" accessibilityLabel="Mês anterior" onPress={() => setMes(somarMeses(mes, -1))} />
        <Texto estilo="headline" style={{ flex: 1, textAlign: "center" }} accessibilityRole="header">{maiuscula(mesPorExtenso(mes))}</Texto>
        <Botao titulo="›" variante="tingida" accessibilityLabel="Próximo mês" disabled={mes >= mesAtual} onPress={() => setMes(somarMeses(mes, 1))} />
      </View>
      {q.isLoading ? <Carregando /> : q.error ? <Erro erro={q.error} tentarDeNovo={() => q.refetch()} /> : d ? (
        <>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Cartao style={{ flex: 1 }}>
              <Texto estilo="footnote" cor="labelSecondary">Entradas</Texto>
              <Texto estilo="title3" style={{ fontVariant: ["tabular-nums"] }} adjustsFontSizeToFit numberOfLines={1}>{reais(d.entradas)}</Texto>
            </Cartao>
            <Cartao style={{ flex: 1 }}>
              <Texto estilo="footnote" cor="labelSecondary">Saídas</Texto>
              <Texto estilo="title3" style={{ fontVariant: ["tabular-nums"] }} adjustsFontSizeToFit numberOfLines={1}>{reais(d.saidas)}</Texto>
            </Cartao>
          </View>
          <Cartao>
            <Texto estilo="footnote" cor="labelSecondary">Resultado do mês</Texto>
            <Texto estilo="title1" style={{ fontVariant: ["tabular-nums"] }}>{reais(d.resultado)}</Texto>
            <Selo texto={d.resultado >= 0 ? "Entrou mais do que saiu" : "Saiu mais do que entrou"} tom={d.resultado >= 0 ? "sucesso" : "atencao"} />
          </Cartao>

          {d.paraAprovar.quantidade ? (
            <Grupo>
              <Linha
                titulo={`${d.paraAprovar.quantidade} ${d.paraAprovar.quantidade === 1 ? "despesa espera" : "despesas esperam"} aprovação`}
                subtitulo={`${reais(d.paraAprovar.total)} · ${d.paraAprovar.queEuPossoAprovar ? `${d.paraAprovar.queEuPossoAprovar} com você` : "nenhuma com você"}`}
                contador={d.paraAprovar.queEuPossoAprovar}
                ultima
                onPress={() => router.push("/voce/aprovar")}
              />
            </Grupo>
          ) : null}

          <Secao titulo="Saldo nas contas hoje">
            <Grupo>
              {d.saldos.map((s) => (
                <Linha key={s.conta.id} titulo={s.conta.nome} valor={reais(s.saldo)} seta={false} />
              ))}
              <Linha titulo="Total" valor={reais(total)} seta={false} ultima />
            </Grupo>
          </Secao>

          <Grupo>
            <Linha
              titulo="Contas a pagar"
              subtitulo={d.vencimentos[0] ? `${d.vencimentos[0].descricao}: ${prazoDaConta(d.vencimentos[0], dataISO(repo.agora())).texto.toLowerCase()}` : "Nada vencendo nos próximos dias"}
              contador={d.vencimentos.length}
              ultima
              onPress={() => router.push("/voce/contas")}
            />
          </Grupo>
          <Texto estilo="footnote" cor="labelSecondary" style={{ paddingHorizontal: 16 }}>
            Para lançar entradas, conferir o extrato e tirar relatórios, use o painel no computador.
          </Texto>
        </>
      ) : null}
    </Tela>
  );
}

// ------------------------------------------------------------------ aprovar despesas

export function AprovarDespesas() {
  const repo = useRepo();
  const qc = useQueryClient();
  const pessoa = usePessoa();
  const q = useQuery({ queryKey: ["despesas-para-aprovar"], queryFn: () => repo.despesasParaAprovar() });
  const [recusando, setRecusando] = useState<string | null>(null);
  const [motivo, setMotivo] = useState("");
  const [feito, setFeito] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const aprovar = useMutation({
    mutationFn: (l: Lancamento) => repo.aprovar(l.id),
    onSuccess: (_, l) => {
      vibrar();
      setFeito(`Aprovada: ${l.descricao}, ${reais(l.valor)}.`);
      setErro(null);
      void qc.invalidateQueries();
    },
    onError: (e) => setErro(mensagem(e)),
  });
  const recusar = useMutation({
    mutationFn: (l: Lancamento) => repo.recusar(l.id, motivo),
    onSuccess: (_, l) => {
      setFeito(`Recusada: ${l.descricao}. Quem pediu vai ver o motivo.`);
      setRecusando(null);
      setMotivo("");
      setErro(null);
      void qc.invalidateQueries();
    },
    onError: (e) => setErro(mensagem(e)),
  });

  async function verNota(caminho: string) {
    const url = await repo.urlDoComprovante(caminho).catch(() => null);
    if (url) await Linking.openURL(url);
    else avisar("Nota", "Na demonstração não há arquivo de verdade. Com o servidor ligado, a foto da nota abre aqui.");
  }

  if (!pessoa || q.isLoading) return <Tela><Carregando /></Tela>;
  if (q.error) return <Tela><Erro erro={q.error} tentarDeNovo={() => q.refetch()} /></Tela>;
  const lista = q.data ?? [];
  return (
    <Tela>
      <Texto estilo="footnote" cor="labelSecondary" style={{ paddingHorizontal: 4 }}>
        Quem pede não aprova. Até {reais(LIMITE_SEM_PASTOR)}, a tesouraria ou um pastor aprova; acima disso, só um pastor.
      </Texto>
      {feito ? <Nota tom="sucesso">{feito}</Nota> : null}
      {erro ? <Nota tom="atencao">{erro}</Nota> : null}
      {!lista.length ? <Vazio titulo="Nada para aprovar" texto="Quando alguém pedir uma despesa, ela aparece aqui." /> : null}
      {lista.map((d) => {
        const l = d.lancamento;
        const decisao = podeAprovar(pessoa, l);
        return (
          <Cartao key={l.id} style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <Texto estilo="headline">{l.descricao}</Texto>
                <Texto estilo="subheadline" cor="labelSecondary">{[d.categoria, d.centro].filter(Boolean).join(" · ") || "Sem categoria"}</Texto>
              </View>
              <Texto estilo="title3" style={{ fontVariant: ["tabular-nums"] }}>{reais(l.valor)}</Texto>
            </View>
            <Texto estilo="footnote" cor="labelSecondary">
              {l.totalParcelas ? `Em ${l.totalParcelas} parcelas, a primeira em ${dataCurta(l.data)}. ` : l.contaFixaId ? "Todo mês, até encerrar. " : ""}Pedido por {d.pedidoPor} · {dataCurta(l.data)}{l.reembolsarParaId ? " · reembolso por Pix" : ""}
            </Texto>
            {l.detalhe ? <Texto estilo="subheadline">{l.detalhe}</Texto> : null}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {precisaDoPastor(l.valor) ? <Selo texto="Acima de R$ 1.000,00: precisa de pastor" tom="atencao" /> : null}
              {!l.comprovante ? <Selo texto="Sem nota" tom="erro" /> : null}
            </View>
            {d.orcamento ? (
              <BarraDeUso usado={d.orcamento.usado + l.valor} previsto={d.orcamento.previsto} rotulo={`${d.orcamento.categoria} no mês, contando esta`} />
            ) : null}
            {l.comprovante ? (
              <Botao titulo="Ver a nota" variante="simples" style={{ alignSelf: "flex-start" }} onPress={() => verNota((l.comprovante as { caminho: string }).caminho)} />
            ) : null}
            {decisao.pode ? (
              recusando === l.id ? (
                <View style={{ gap: 8 }}>
                  <Campo rotulo="Por que recusar?" value={motivo} onChangeText={setMotivo} placeholder="Ex.: Falta a nota fiscal" multiline />
                  <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                    <Botao titulo="Recusar despesa" variante="perigo" disabled={!motivo.trim()} carregando={recusar.isPending} onPress={() => recusar.mutate(l)} />
                    <Botao titulo="Cancelar" variante="simples" onPress={() => setRecusando(null)} />
                  </View>
                </View>
              ) : (
                <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                  <Botao titulo="Aprovar" carregando={aprovar.isPending && aprovar.variables?.id === l.id} onPress={() => aprovar.mutate(l)} />
                  <Botao titulo="Recusar" variante="perigo-suave" onPress={() => { setRecusando(l.id); setMotivo(""); }} />
                </View>
              )
            ) : (
              <Nota>{decisao.motivo}</Nota>
            )}
          </Cartao>
        );
      })}
    </Tela>
  );
}

// ------------------------------------------------------------------ pedir despesa

interface Foto {
  uri: string;
  nome: string;
  tipo: string;
}

export function PedirDespesa() {
  const repo = useRepo();
  const qc = useQueryClient();
  const c = useCores();
  const hoje = dataISO(repo.agora());
  const categorias = useQuery({ queryKey: ["categorias"], queryFn: () => repo.categorias() });
  const centros = useQuery({ queryKey: ["centros"], queryFn: () => repo.centros() });
  const [valor, setValor] = useState(0);
  const [descricao, setDescricao] = useState("");
  const [detalhe, setDetalhe] = useState("");
  const [data, setData] = useState(hoje);
  const [categoriaId, setCategoriaId] = useState("");
  const [centroId, setCentroId] = useState("");
  const [quemPagou, setQuemPagou] = useState<"igreja" | "eu">("igreja");
  const [foto, setFoto] = useState<Foto | null>(null);
  const [enviado, setEnviado] = useState<Lancamento | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const enviar = useMutation({
    mutationFn: async () => {
      let comprovante = null;
      if (foto) {
        const resposta = await fetch(foto.uri);
        comprovante = { nome: foto.nome, tipo: foto.tipo, dados: await resposta.arrayBuffer() };
      }
      return repo.pedirDespesa({ valor, data, descricao, detalhe: detalhe.trim() || null, categoriaId, centroId, quemPagou, comprovante });
    },
    onSuccess: (l) => {
      vibrar();
      setEnviado(l);
      setErro(null);
      void qc.invalidateQueries();
    },
    onError: (e) => setErro(mensagem(e)),
  });

  async function escolherFoto(camera: boolean) {
    const permissao = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissao.granted) {
      avisar("Sem permissão", camera ? "Libere a câmera para o app nos ajustes do celular." : "Libere as fotos para o app nos ajustes do celular.");
      return;
    }
    const opcoes: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.6 };
    const r = camera ? await ImagePicker.launchCameraAsync(opcoes) : await ImagePicker.launchImageLibraryAsync(opcoes);
    const a = r.canceled ? null : r.assets[0];
    if (a) setFoto({ uri: a.uri, nome: a.fileName ?? `nota-${Date.now()}.jpg`, tipo: a.mimeType ?? "image/jpeg" });
  }

  function recomecar() {
    setValor(0);
    setDescricao("");
    setDetalhe("");
    setData(hoje);
    setCategoriaId("");
    setCentroId("");
    setQuemPagou("igreja");
    setFoto(null);
    setEnviado(null);
  }

  if (enviado) {
    return (
      <Tela contentContainerStyle={{ alignItems: "center", padding: 24, gap: 12 }}>
        <Icone ios="checkmark.circle.fill" android="check_circle" tamanho={64} cor={c.statusSuccess} />
        <Texto estilo="title2" style={{ textAlign: "center" }}>Pedido enviado</Texto>
        <Texto cor="labelSecondary" style={{ textAlign: "center" }}>
          {enviado.descricao}, {reais(enviado.valor)}.{" "}
          {precisaDoPastor(enviado.valor) ? "Como passa de R$ 1.000,00, um pastor precisa aprovar." : "A tesouraria vai olhar e aprovar."}
          {enviado.reembolsarParaId ? " Depois de aprovado, o reembolso vai por Pix para você." : ""}
        </Texto>
        <Botao titulo="Pedir outra despesa" bloco onPress={recomecar} />
        <Botao titulo="Voltar" variante="simples" onPress={() => router.back()} />
      </Tela>
    );
  }

  const dias = Array.from({ length: 7 }, (_, i) => somarDias(hoje, -i));
  const pronto = valor > 0 && descricao.trim() && categoriaId && centroId;
  return (
    <Tela>
      <View style={{ gap: 6 }}>
        <Texto estilo="footnote" cor="labelSecondary" style={{ fontWeight: "600" }}>Valor</Texto>
        <TextInput
          accessibilityLabel="Valor da despesa"
          value={valor ? reais(valor) : ""}
          onChangeText={(t) => setValor(mascararReais(t).valor)}
          placeholder="R$ 0,00"
          placeholderTextColor={c.labelTertiary}
          keyboardType="number-pad"
          style={{
            fontSize: 28, lineHeight: 34, fontWeight: "700", color: c.labelPrimary, minHeight: 56, borderRadius: raio.md,
            borderWidth: 1, borderColor: c.borderControl, backgroundColor: c.bgElevated, paddingHorizontal: 14, fontVariant: ["tabular-nums"],
          }}
        />
      </View>
      <Campo rotulo="O que foi comprado?" value={descricao} onChangeText={setDescricao} placeholder="Ex.: Lanche da célula" />
      <View style={{ gap: 6 }}>
        <Texto estilo="footnote" cor="labelSecondary" style={{ fontWeight: "600" }}>Data da compra</Texto>
        <Chips rotulo="Data da compra" valor={data} aoMudar={setData} opcoes={dias.map((d, i) => ({ valor: d, nome: i === 0 ? "Hoje" : i === 1 ? "Ontem" : dataCurta(d) }))} />
      </View>
      <View style={{ gap: 6 }}>
        <Texto estilo="footnote" cor="labelSecondary" style={{ fontWeight: "600" }}>Tipo de gasto</Texto>
        {categorias.isLoading ? <Carregando /> : (
          <Chips rotulo="Tipo de gasto" valor={categoriaId} aoMudar={setCategoriaId} opcoes={(categorias.data ?? []).filter((x) => x.tipo === "saida").map((x) => ({ valor: x.id, nome: x.nome }))} />
        )}
      </View>
      <View style={{ gap: 6 }}>
        <Texto estilo="footnote" cor="labelSecondary" style={{ fontWeight: "600" }}>Para qual área?</Texto>
        {centros.isLoading ? <Carregando /> : (
          <Chips rotulo="Área" valor={centroId} aoMudar={setCentroId} opcoes={(centros.data ?? []).map((x) => ({ valor: x.id, nome: x.nome }))} />
        )}
      </View>
      <View style={{ gap: 6 }}>
        <Texto estilo="footnote" cor="labelSecondary" style={{ fontWeight: "600" }}>Quem pagou?</Texto>
        <Segmentado rotulo="Quem pagou" valor={quemPagou} aoMudar={setQuemPagou} opcoes={[{ valor: "igreja", nome: "A igreja vai pagar" }, { valor: "eu", nome: "Eu paguei" }]} />
        {quemPagou === "eu" ? <Texto estilo="footnote" cor="labelSecondary">Depois de aprovado, você recebe o reembolso por Pix.</Texto> : null}
      </View>

      <Cartao style={{ gap: 10 }}>
        <Kicker icone={<Icone ios="doc.text.image" android="receipt_long" tamanho={16} cor={c.tint} />}>Nota fiscal ou recibo</Kicker>
        {foto ? (
          <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
            <Image source={{ uri: foto.uri }} style={{ width: 84, height: 112, borderRadius: raio.sm, backgroundColor: c.fillControl }} accessibilityLabel="Foto da nota" />
            <View style={{ flex: 1, gap: 6 }}>
              <Texto estilo="subheadline" numberOfLines={2}>{foto.nome}</Texto>
              <Botao titulo="Remover" variante="simples" style={{ alignSelf: "flex-start" }} onPress={() => setFoto(null)} />
            </View>
          </View>
        ) : (
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            {Platform.OS !== "web" ? (
              <Botao titulo="Fotografar a nota" variante="tingida" icone={<Icone ios="camera.fill" android="photo_camera" tamanho={18} cor={c.tint} />} onPress={() => escolherFoto(true)} />
            ) : null}
            <Botao titulo="Escolher imagem" variante="tingida" icone={<Icone ios="photo.on.rectangle" android="image" tamanho={18} cor={c.tint} />} onPress={() => escolherFoto(false)} />
          </View>
        )}
        {!foto ? <Texto estilo="footnote" cor="labelSecondary">Sem a nota, a despesa pode ser recusada.</Texto> : null}
      </Cartao>
      <Campo rotulo="Observação (se precisar)" value={detalhe} onChangeText={setDetalhe} multiline placeholder="Ex.: Comprado no mercado do bairro para o encontro de sexta" />
      {erro ? <Texto cor="statusDanger">{erro}</Texto> : null}
      <Botao titulo="Enviar para aprovação" bloco disabled={!pronto} carregando={enviar.isPending} onPress={() => enviar.mutate()} />
      <Texto estilo="footnote" cor="labelSecondary" style={{ textAlign: "center" }}>
        Quem pede não aprova. Até R$ 1.000,00 a tesouraria aprova; acima, um pastor.
      </Texto>
    </Tela>
  );
}

// ------------------------------------------------------------------ chamada da célula

export function Chamada() {
  const repo = useRepo();
  const qc = useQueryClient();
  const pessoa = usePessoa();
  const c = useCores();
  const cuida = pessoa ? cuidaDePessoas(pessoa) : false;
  const celulas = useQuery({
    queryKey: ["celulas-chamada", cuida],
    queryFn: async () => {
      const minhas = await repo.celulasQueLidero();
      return minhas.length ? minhas : cuida ? repo.celulas() : [];
    },
  });
  const [celulaId, setCelulaId] = useState<string | null>(null);
  const escolhida = celulaId ?? celulas.data?.[0]?.id ?? null;
  const ch = useQuery({ queryKey: ["chamada", escolhida], queryFn: () => repo.chamada(escolhida as string), enabled: Boolean(escolhida) });
  const [presentes, setPresentes] = useState<Set<string>>(new Set());
  const [novos, setNovos] = useState<{ nome: string; telefone?: string }[]>([]);
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [salvo, setSalvo] = useState(false);
  const encontroId = ch.data?.encontro.id;
  useEffect(() => {
    if (!ch.data) return;
    setPresentes(new Set(ch.data.itens.filter((i) => i.presente).map((i) => i.pessoaId)));
    setNovos([]);
    setSalvo(false);
    // Só quando muda o encontro: o resto é o que o líder marcou.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encontroId]);
  const salvar = useMutation({
    mutationFn: () => repo.salvarChamada(encontroId as string, [...presentes], novos),
    onSuccess: () => {
      vibrar();
      setSalvo(true);
      void qc.invalidateQueries();
    },
  });

  if (celulas.isLoading) return <Tela><Carregando /></Tela>;
  if (!celulas.data?.length) return <Tela><Vazio titulo="Nenhuma célula com você" texto="A chamada é dos líderes de cada célula." /></Tela>;
  const itens = ch.data?.itens ?? [];
  const membros = itens.filter((i) => !i.visitante);
  const visitantes = itens.filter((i) => i.visitante);
  const total = presentes.size + novos.length;
  const alternar = (id: string) => {
    const novo = new Set(presentes);
    if (novo.has(id)) novo.delete(id);
    else novo.add(id);
    setPresentes(novo);
    setSalvo(false);
  };
  const linha = (i: (typeof itens)[number], ultima: boolean) => {
    const marcado = presentes.has(i.pessoaId);
    return (
      <Linha
        key={i.pessoaId}
        titulo={i.nome}
        subtitulo={i.visitante ? (i.observacao ?? "Visitante") : i.faltasSeguidas >= 2 && !marcado ? "Que tal mandar uma mensagem?" : undefined}
        inicio={<Icone ios={marcado ? "checkmark.circle.fill" : "circle"} android={marcado ? "check_circle" : "radio_button_unchecked"} tamanho={26} cor={marcado ? c.tint : c.iconSubtle} />}
        direita={i.visitante ? <Selo texto="Visitante" tom="info" /> : i.faltasSeguidas >= 2 ? <Selo texto={`${i.faltasSeguidas} faltas seguidas`} tom="atencao" /> : undefined}
        seta={false}
        ultima={ultima}
        onPress={() => alternar(i.pessoaId)}
      />
    );
  };
  return (
    <Tela>
      {celulas.data.length > 1 ? (
        <Chips rotulo="Célula" valor={escolhida ?? ""} aoMudar={setCelulaId} opcoes={celulas.data.map((x) => ({ valor: x.id, nome: x.nome }))} />
      ) : null}
      {ch.isLoading ? <Carregando /> : ch.error ? <Erro erro={ch.error} tentarDeNovo={() => ch.refetch()} /> : ch.data ? (
        <>
          <Cartao>
            <Kicker icone={<Icone ios="person.3.fill" android="groups" tamanho={16} cor={c.tint} />}>{celulas.data.find((x) => x.id === escolhida)?.nome}</Kicker>
            <Texto estilo="headline">{dataPorExtenso(ch.data.encontro.data)}, {hora(ch.data.encontro.inicio)}</Texto>
            {ch.data.encontro.estudoTitulo ? <Texto estilo="subheadline" cor="labelSecondary">Estudo: {ch.data.encontro.estudoTitulo}</Texto> : null}
            <Texto estilo="subheadline" style={{ marginTop: 6 }}>{total} {total === 1 ? "presente" : "presentes"} de {membros.length + visitantes.length + novos.length}</Texto>
            {ch.data.encontro.chamadaFeita ? <Selo texto="Chamada já enviada · dá para corrigir" tom="sucesso" /> : null}
          </Cartao>
          <Secao titulo="Quem veio? Toque para marcar">
            <Grupo>{membros.map((i, n) => linha(i, n === membros.length - 1))}</Grupo>
          </Secao>
          {visitantes.length || novos.length ? (
            <Secao titulo="Visitantes">
              <Grupo>
                {visitantes.map((i, n) => linha(i, n === visitantes.length - 1 && !novos.length))}
                {novos.map((v, n) => (
                  <Linha
                    key={`${v.nome}-${n}`}
                    titulo={v.nome}
                    subtitulo={v.telefone ? `WhatsApp ${v.telefone}` : "Sem telefone"}
                    inicio={<Icone ios="checkmark.circle.fill" android="check_circle" tamanho={26} cor={c.tint} />}
                    direita={<Botao titulo="Tirar" variante="simples" onPress={() => setNovos(novos.filter((_, k) => k !== n))} />}
                    seta={false}
                    ultima={n === novos.length - 1}
                  />
                ))}
              </Grupo>
            </Secao>
          ) : null}
          <Cartao style={{ gap: 10 }}>
            <Texto estilo="headline">Veio alguém novo?</Texto>
            <Campo rotulo="Nome do visitante" value={nome} onChangeText={setNome} textContentType="name" />
            <Campo rotulo="WhatsApp (se a pessoa quiser)" value={telefone} onChangeText={(t) => setTelefone(mascararTelefone(t))} keyboardType="phone-pad" placeholder="(62) 9 0000-0000" />
            <Botao
              titulo="Adicionar visitante"
              variante="tingida"
              disabled={!nome.trim()}
              style={{ alignSelf: "flex-start" }}
              onPress={() => {
                setNovos([...novos, { nome: nome.trim(), telefone: telefone || undefined }]);
                setNome("");
                setTelefone("");
                setSalvo(false);
              }}
            />
            <Texto estilo="footnote" cor="labelSecondary">Peça licença antes de anotar o telefone. A secretaria chama para dar as boas-vindas.</Texto>
          </Cartao>
          {salvo ? <Nota tom="sucesso">Chamada salva. Os visitantes já aparecem para a secretaria dar as boas-vindas.</Nota> : null}
          {salvar.error ? <Texto cor="statusDanger">{mensagem(salvar.error)}</Texto> : null}
          <Botao titulo="Salvar chamada" bloco carregando={salvar.isPending} onPress={() => salvar.mutate()} />
        </>
      ) : null}
    </Tela>
  );
}

// ------------------------------------------------------------------ enviar aviso

const GRUPOS = ["Jovens", "Casais", "Mulheres", "Adultos", "Liderança"];

export function EnviarAviso() {
  const repo = useRepo();
  const qc = useQueryClient();
  const pessoa = usePessoa();
  const papeis = pessoa?.papeis ?? [];
  const geral = papeis.some((p) => ["pastor", "secretaria", "comunicacao", "admin"].includes(p));
  const cuida = pessoa ? cuidaDePessoas(pessoa) : false;
  const lideradas = useQuery({ queryKey: ["celulas-que-lidero"], queryFn: () => repo.celulasQueLidero() });
  const todas = useQuery({ queryKey: ["celulas"], queryFn: () => repo.celulas(), enabled: cuida });
  const opcoesCelula = (lideradas.data?.length ? lideradas.data : todas.data) ?? [];
  const [tipo, setTipo] = useState<TipoAviso>("informativo");
  const [publico, setPublico] = useState<PublicoAviso>(geral ? "todos" : "celula");
  const [celulaId, setCelulaId] = useState<string | null>(null);
  const [grupo, setGrupo] = useState("Jovens");
  const [titulo, setTitulo] = useState("");
  const [texto, setTexto] = useState("");
  const [enviado, setEnviado] = useState<{ aviso: Aviso; alcance: number } | null>(null);
  const celula = celulaId ?? opcoesCelula[0]?.id ?? null;
  const alvoCelula = publico === "celula" ? celula : null;
  const alvoGrupo = publico === "grupo" ? grupo : null;
  const alcance = useQuery({ queryKey: ["alcance", publico, alvoCelula, alvoGrupo], queryFn: () => repo.alcanceDoAviso(publico, alvoCelula, alvoGrupo) });
  const lider = Boolean(alvoCelula && lideradas.data?.some((x) => x.id === alvoCelula));
  const decisao = pessoa ? podeEnviarAviso(pessoa, tipo, publico, lider) : { pode: false, motivo: "" };
  const enviar = useMutation({
    mutationFn: () => repo.enviarAviso({ tipo, titulo, texto, publico, celulaId: alvoCelula, grupo: alvoGrupo }),
    onSuccess: (aviso) => {
      vibrar();
      setEnviado({ aviso, alcance: alcance.data ?? 0 });
      void qc.invalidateQueries();
    },
  });

  if (!pessoa) return <Tela><Carregando /></Tela>;
  if (enviado) {
    return (
      <Tela>
        <Nota tom="sucesso">Aviso enviado para {enviado.alcance} {enviado.alcance === 1 ? "pessoa" : "pessoas"}.</Nota>
        <CartaoAviso aviso={enviado.aviso} agora={repo.agora()} />
        <Botao titulo="Escrever outro aviso" variante="tingida" onPress={() => { setEnviado(null); setTitulo(""); setTexto(""); setTipo("informativo"); }} />
      </Tela>
    );
  }
  const previa: Aviso = {
    id: "previa", igrejaId: "", tipo, titulo: titulo || "Título do aviso", texto: texto || "O texto do aviso aparece aqui.", publico, celulaId: alvoCelula, grupo: alvoGrupo,
    eventoId: null, autorId: pessoa.id, autorNome: pessoa.nome, origem: null, publicadoEm: repo.agora(), lido: false,
  };
  const opcoesPublico: { valor: PublicoAviso; nome: string }[] = [
    ...(geral ? [{ valor: "todos" as const, nome: "Toda a igreja" }] : []),
    ...(opcoesCelula.length ? [{ valor: "celula" as const, nome: "Uma célula" }] : []),
    ...(geral ? [{ valor: "grupo" as const, nome: "Um grupo" }] : []),
  ];
  return (
    <Tela>
      <View style={{ gap: 6 }}>
        <Texto estilo="footnote" cor="labelSecondary" style={{ fontWeight: "600" }}>Tipo</Texto>
        <Segmentado rotulo="Tipo do aviso" valor={tipo} aoMudar={setTipo} opcoes={[{ valor: "informativo", nome: "Informativo" }, { valor: "importante", nome: "Importante" }, { valor: "urgente", nome: "Urgente" }]} />
        <Texto estilo="footnote" cor="labelSecondary">
          {tipo === "urgente" ? "Urgente toca mesmo no silencioso. Use só para emergências." : tipo === "importante" ? "Importante aparece em destaque no Início." : "Informativo entra na lista de avisos."}
        </Texto>
      </View>
      <View style={{ gap: 6 }}>
        <Texto estilo="footnote" cor="labelSecondary" style={{ fontWeight: "600" }}>Para quem</Texto>
        <Chips rotulo="Para quem" valor={publico} aoMudar={setPublico} opcoes={opcoesPublico} />
        {publico === "celula" && opcoesCelula.length > 1 ? (
          <Chips rotulo="Qual célula" valor={celula ?? ""} aoMudar={setCelulaId} opcoes={opcoesCelula.map((x) => ({ valor: x.id, nome: x.nome }))} />
        ) : null}
        {publico === "grupo" ? <Chips rotulo="Qual grupo" valor={grupo} aoMudar={setGrupo} opcoes={GRUPOS.map((g) => ({ valor: g, nome: g }))} /> : null}
        <Texto estilo="footnote" cor="labelSecondary">
          {alcance.data !== undefined ? `Vai para ${alcance.data} ${alcance.data === 1 ? "pessoa" : "pessoas"} com o app.` : " "}
        </Texto>
      </View>
      <Campo rotulo="Título" value={titulo} onChangeText={setTitulo} maxLength={70} placeholder="Ex.: Culto de domingo com Santa Ceia" />
      <Campo rotulo="Texto" value={texto} onChangeText={setTexto} maxLength={400} multiline ajuda={`${texto.length} de 400 letras`} />
      <Secao titulo="Como vai aparecer">
        <CartaoAviso aviso={previa} agora={repo.agora()} />
      </Secao>
      {!decisao.pode ? <Nota tom="atencao">{decisao.motivo}</Nota> : null}
      {enviar.error ? <Texto cor="statusDanger">{mensagem(enviar.error)}</Texto> : null}
      <Botao
        titulo={tipo === "urgente" ? "Enviar aviso urgente" : "Enviar aviso"}
        variante={tipo === "urgente" ? "perigo" : "primaria"}
        bloco
        disabled={!decisao.pode || !titulo.trim() || !texto.trim()}
        carregando={enviar.isPending}
        onPress={async () => {
          if (tipo === "urgente" && !(await confirmar({ titulo: "Enviar aviso urgente?", texto: `Vai tocar mesmo no silencioso de ${alcance.data ?? 0} pessoas.`, botao: "Enviar", destrutivo: true }))) return;
          enviar.mutate();
        }}
      />
    </Tela>
  );
}
