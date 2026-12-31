/** Comunidade: a minha célula, com um botão só, e encontrar uma célula. */
import { useMutation, useQuery } from "@tanstack/react-query";
import { type Celula, diaDataEHora, horaDeHorario, lerReferencia, mascararTelefone, nomes, plural, primeiroNome } from "@videira/dados";
import { raio } from "@videira/tokens";
import { router } from "expo-router";
import { useState } from "react";
import { Linking, View } from "react-native";
import { mensagem, useRecarregar, useRepo } from "@/lib/consultas";
import { usePessoa } from "@/lib/sessao";
import { Botao, Campo, Carregando, Chips, Erro, Icone, IconeLinha, Linha, Nota, Pessoas, Selo, Tela, Texto, Topo, Vazio } from "@/ui";
import { vibrar } from "@/lib/vibrar";
import { Imagem } from "@/ui/imagem";
import { Folhas } from "@/ui/movimento";
import { useCores } from "@/ui/tema";

export function quandoSeEncontra(c: Pick<Celula, "diaSemana" | "horario">) {
  return `${nomes.DIAS_SEM_FEIRA[c.diaSemana]}, ${horaDeHorario(c.horario)}`;
}

export function nomesDosLideres(c: Celula) {
  const n = c.lideres.map((l) => primeiroNome(l.nome));
  return n.length > 1 ? `${n.slice(0, -1).join(", ")} e ${n[n.length - 1]}` : (n[0] ?? "");
}

export function Comunidade() {
  const repo = useRepo();
  const recarregar = useRecarregar();
  const c = useCores();
  const pessoa = usePessoa();
  const q = useQuery({ queryKey: ["minha-celula"], queryFn: () => repo.minhaCelula() });
  const presenca = useMutation({ mutationFn: (vou: boolean) => repo.confirmarPresenca(q.data?.proximo?.id ?? "", vou), onSuccess: () => void recarregar() });
  if (q.isLoading) return <Tela><Topo titulo="Comunidade" /><Carregando /></Tela>;
  if (q.error) return <Tela><Topo titulo="Comunidade" /><Erro erro={q.error} tentarDeNovo={() => q.refetch()} /></Tela>;
  if (!q.data) {
    return (
      <Tela>
        <Topo titulo="Comunidade" />
        <Imagem valor="arte:celula" style={{ width: "100%", aspectRatio: 1.3, borderRadius: raio.xl }} />
        <Texto estilo="title2" style={{ marginTop: 8 }}>Encontre a sua célula</Texto>
        <Texto cor="labelSecondary">Grupos pequenos que se encontram nas casas para conversar, orar e estudar a Bíblia.</Texto>
        <Botao titulo="Ver as células" bloco onPress={() => router.push("/comunidade/celulas")} />
      </Tela>
    );
  }
  const { celula, proximo } = q.data;
  const lidero = Boolean(pessoa && celula.lideres.some((l) => l.id === pessoa.id));
  const local = proximo?.local ?? celula.endereco;
  return (
    <Tela>
      <Topo titulo={celula.nome} />
      <Imagem valor="arte:celula" style={{ width: "100%", aspectRatio: 1.6, borderRadius: raio.xl }} />
      {proximo ? (
        <View style={{ gap: 16, marginTop: 4 }}>
          <View style={{ gap: 4 }}>
            <Texto estilo="title2">{diaDataEHora(proximo.inicio)}</Texto>
            {local ? <Texto cor="labelSecondary">{local.replace(" · ", ", ")}</Texto> : null}
          </View>
          {lidero ? (
            <Botao titulo="Fazer a chamada" bloco onPress={() => router.push("/voce/chamada")} />
          ) : proximo.euConfirmei ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 50 }}>
              {presenca.isSuccess ? <Folhas alcance={64}><Icone ios="checkmark.circle.fill" android="check_circle" tamanho={30} cor={c.tint} /></Folhas> : <Icone ios="checkmark.circle.fill" android="check_circle" tamanho={30} cor={c.tint} />}
              <Texto estilo="headline" style={{ flex: 1 }}>Você vai</Texto>
              <Botao titulo="Não vou mais" variante="simples" carregando={presenca.isPending} onPress={() => presenca.mutate(false)} />
            </View>
          ) : (
            <Botao titulo="Eu vou" bloco carregando={presenca.isPending} onPress={() => { vibrar(); presenca.mutate(true); }} />
          )}
          {proximo.confirmados ? (
            <View accessible accessibilityLabel={`${plural(proximo.confirmados, "pessoa vai", "pessoas vão")}. Líderes: ${nomesDosLideres(celula)}`} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Pessoas nomes={celula.lideres.slice(0, 2).map((l) => l.nome)} total={proximo.confirmados} />
              <View style={{ flex: 1 }}>
                <Texto>{plural(proximo.confirmados, "pessoa vai", "pessoas vão")}</Texto>
                <Texto estilo="footnote" cor="labelSecondary">Com {nomesDosLideres(celula)}</Texto>
              </View>
            </View>
          ) : null}
          {presenca.error ? <Texto estilo="footnote" cor="statusDanger">{mensagem(presenca.error)}</Texto> : null}
        </View>
      ) : <Texto cor="labelSecondary">Ainda sem encontro marcado.</Texto>}
      <View style={{ marginTop: 4 }}>
        {proximo?.estudoTitulo ? <Linha titulo={proximo.estudoTitulo} subtitulo={proximo.estudoResumo ? `Estudo: ${proximo.estudoResumo.split("·")[0]?.trim()}` : "Estudo da semana"} inicio={<IconeLinha ios="book" android="menu_book" />} onPress={() => { const r = lerReferencia(proximo.estudoResumo?.split("·")[0]?.trim() ?? ""); router.push(r ? { pathname: "/biblia/[ref]", params: { ref: r.capitulo } } : "/biblia"); }} /> : null}
        {celula.whatsappGrupo ? <Linha titulo="Grupo no WhatsApp" inicio={<IconeLinha ios="message" android="chat" />} onPress={() => Linking.openURL(celula.whatsappGrupo as string)} /> : null}
        <Linha titulo="Outras células" inicio={<IconeLinha ios="map" android="explore" />} ultima onPress={() => router.push("/comunidade/celulas")} />
      </View>
    </Tela>
  );
}

/** Encontrar uma célula: funciona com ou sem conta (quem não tem conta deixa nome e WhatsApp). */
export function AcharCelula() {
  const repo = useRepo();
  const pessoa = usePessoa();
  const c = useCores();
  const [publico, setPublico] = useState("Todas");
  const [bairro, setBairro] = useState("");
  const [aberta, setAberta] = useState<string | null>(null);
  const [contato, setContato] = useState({ nome: "", telefone: "" });
  const [enviadas, setEnviadas] = useState<string[]>([]);
  const [erro, setErro] = useState<{ id: string; texto: string } | null>(null);
  const lista = useQuery({ queryKey: ["buscar-celulas", publico, bairro], queryFn: () => repo.buscarCelulas({ bairro: bairro.trim() || undefined, publico }) });
  const pedir = useMutation({
    mutationFn: (cel: Celula) => repo.quereConhecerCelula(cel.id, pessoa ? undefined : contato),
    onSuccess: (_, cel) => {
      setEnviadas((x) => [...x, cel.id]);
      setAberta(null);
      setErro(null);
    },
    onError: (e, cel) => setErro({ id: cel.id, texto: mensagem(e) }),
  });
  return (
    <Tela>
      <Texto cor="labelSecondary">
        Grupos pequenos que se encontram nas casas durante a semana. Escolha uma e o líder chama você no WhatsApp.
      </Texto>
      <Chips
        rotulo="Público da célula"
        valor={publico}
        aoMudar={setPublico}
        opcoes={["Todas", "Jovens", "Casais", "Adultos", "Mulheres"].map((v) => ({ valor: v, nome: v }))}
      />
      <Campo rotulo="Bairro" placeholder="Ex.: Setor Sul" value={bairro} onChangeText={setBairro} returnKeyType="search" />
      {lista.isLoading ? <Carregando /> : lista.error ? <Erro erro={lista.error} tentarDeNovo={() => lista.refetch()} /> : lista.data?.length ? (
        lista.data.map((cel) => {
          const minha = pessoa?.celulaId === cel.id;
          return (
            <View key={cel.id} style={{ gap: 2, paddingBottom: 22, borderBottomWidth: 1, borderBottomColor: c.separator }}>
              <Texto estilo="headline">{cel.nome}</Texto>
              <Texto estilo="subheadline">{quandoSeEncontra(cel)}, {cel.bairro}</Texto>
              <Texto estilo="footnote" cor="labelSecondary">
                {cel.publico}, com {nomesDosLideres(cel)}
              </Texto>
              <View style={{ marginTop: 10, gap: 10 }}>
                {minha ? (
                  <Selo texto="Sua célula" tom="sucesso" />
                ) : enviadas.includes(cel.id) ? (
                  <Nota tom="sucesso">Pedido enviado. {nomesDosLideres(cel)} vão chamar você no WhatsApp.</Nota>
                ) : aberta === cel.id && !pessoa ? (
                  <View style={{ gap: 10 }}>
                    <Campo rotulo="Seu nome" value={contato.nome} onChangeText={(t) => setContato({ ...contato, nome: t })} textContentType="name" />
                    <Campo rotulo="WhatsApp" value={contato.telefone} onChangeText={(t) => setContato({ ...contato, telefone: mascararTelefone(t) })} keyboardType="phone-pad" placeholder="(62) 9 0000-0000" />
                    <Texto estilo="footnote" cor="labelSecondary">Seu nome e WhatsApp vão só para os líderes desta célula.</Texto>
                    <Botao
                      titulo="Enviar para os líderes"
                      bloco
                      carregando={pedir.isPending}
                      disabled={!contato.nome.trim() || contato.telefone.replace(/\D/g, "").length < 10}
                      onPress={() => pedir.mutate(cel)}
                    />
                  </View>
                ) : (
                  <Botao
                    titulo="Quero conhecer"
                    variante="tingida"
                    style={{ alignSelf: "flex-start" }}
                    carregando={pedir.isPending && pedir.variables?.id === cel.id}
                    icone={<Icone ios="hand.wave.fill" android="waving_hand" tamanho={18} cor={c.tint} />}
                    onPress={() => (pessoa ? pedir.mutate(cel) : setAberta(cel.id))}
                  />
                )}
                {erro?.id === cel.id ? <Texto estilo="footnote" cor="statusDanger">{erro.texto}</Texto> : null}
              </View>
            </View>
          );
        })
      ) : (
        <Vazio titulo="Nenhuma célula com esse filtro" texto="Tente outro bairro ou escolha “Todas”." />
      )}
    </Tela>
  );
}
