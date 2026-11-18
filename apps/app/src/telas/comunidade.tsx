/** Comunidade: a minha célula, encontrar uma célula e os próximos eventos. */
import { useMutation, useQuery } from "@tanstack/react-query";
import { type Celula, type Encontro, type Evento, diaDataEHora, horaDeHorario, intervalo, mascararTelefone, nomes, plural, primeiroNome } from "@videira/dados";
import { router } from "expo-router";
import { useState } from "react";
import { Linking, View } from "react-native";
import { mensagem, useRecarregar, useRepo } from "@/lib/consultas";
import { usePessoa } from "@/lib/sessao";
import { BlocoData, Botao, Campo, Carregando, Cartao, Chips, Erro, Grupo, Icone, IconeLinha, Kicker, Linha, Nota, Secao, Selo, Tela, Texto, Vazio } from "@/ui";
import { useCores } from "@/ui/tema";

export const depois = (a: string, b: string) => new Date(a).getTime() > new Date(b).getTime();

export function quandoSeEncontra(c: Pick<Celula, "diaSemana" | "horario">) {
  return `${nomes.DIAS_SEM_FEIRA[c.diaSemana]}, ${horaDeHorario(c.horario)}`;
}

export function nomesDosLideres(c: Celula) {
  const n = c.lideres.map((l) => primeiroNome(l.nome));
  return n.length > 1 ? `${n.slice(0, -1).join(", ")} e ${n[n.length - 1]}` : (n[0] ?? "");
}

/** O cartão da célula, com o próximo encontro e o botão de confirmar presença. */
export function CartaoCelula({ celula, proximo, compacto = false }: { celula: Celula; proximo: Encontro | null; compacto?: boolean }) {
  const repo = useRepo();
  const recarregar = useRecarregar();
  const c = useCores();
  const [erro, setErro] = useState<string | null>(null);
  const presenca = useMutation({
    mutationFn: (vou: boolean) => repo.confirmarPresenca((proximo as Encontro).id, vou),
    onSuccess: () => {
      setErro(null);
      void recarregar();
    },
    onError: (e) => setErro(mensagem(e)),
  });
  const pessoa = usePessoa();
  const lidero = Boolean(pessoa && celula.lideres.some((l) => l.id === pessoa.id));
  const local = proximo?.local ?? celula.endereco;
  return (
    <Cartao>
      <Kicker icone={<Icone ios="person.3.fill" android="groups" tamanho={16} cor={c.tint} />}>{lidero ? "A célula que você lidera" : "Sua célula"}</Kicker>
      <Texto estilo="title3">{celula.nome}</Texto>
      <Texto estilo="subheadline" cor="labelSecondary">
        {quandoSeEncontra(celula)} · {celula.publico}{lidero ? ` · ${plural(celula.totalMembros, "participante", "participantes")}` : ` · com ${nomesDosLideres(celula)}`}
      </Texto>
      {proximo ? (
        <View style={{ marginTop: 10, gap: 2 }}>
          <Texto estilo="headline">{diaDataEHora(proximo.inicio)}</Texto>
          {local ? <Texto estilo="subheadline">{local}</Texto> : null}
          {proximo.estudoTitulo && !compacto ? <Texto estilo="subheadline" cor="labelSecondary">Estudo: {proximo.estudoTitulo}</Texto> : null}
          {proximo.estudoResumo && !compacto ? <Texto estilo="footnote" cor="labelSecondary">{proximo.estudoResumo}</Texto> : null}
          <Texto estilo="footnote" cor="labelSecondary">{plural(proximo.confirmados, "pessoa confirmou", "pessoas confirmaram")}</Texto>
        </View>
      ) : (
        <Texto estilo="subheadline" cor="labelSecondary" style={{ marginTop: 8 }}>Ainda sem encontro marcado.</Texto>
      )}
      {lidero ? (
        <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
          <Botao
            titulo="Fazer a chamada"
            icone={<Icone ios="checklist" android="checklist" tamanho={18} cor={c.labelOnPrimary} />}
            onPress={() => router.push("/voce/chamada")}
          />
        </View>
      ) : proximo ? (
        <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
          {proximo.euConfirmei ? (
            <>
              <Selo texto="Você confirmou presença" tom="sucesso" />
              <Botao titulo="Desfazer" variante="simples" carregando={presenca.isPending} onPress={() => presenca.mutate(false)} />
            </>
          ) : (
            <Botao
              titulo="Confirmar presença"
              carregando={presenca.isPending}
              icone={<Icone ios="checkmark" android="check" tamanho={18} cor={c.labelOnPrimary} />}
              onPress={() => presenca.mutate(true)}
            />
          )}
          {celula.whatsappGrupo && !compacto ? (
            <Botao
              titulo="Grupo no WhatsApp"
              variante="tingida"
              icone={<Icone ios="message.fill" android="chat" tamanho={18} cor={c.tint} />}
              onPress={() => Linking.openURL(celula.whatsappGrupo as string)}
            />
          ) : null}
        </View>
      ) : null}
      {erro ? <Texto estilo="footnote" cor="statusDanger">{erro}</Texto> : null}
    </Cartao>
  );
}

function SituacaoEvento({ evento, inscrito, agora }: { evento: Evento; inscrito: boolean; agora: string }) {
  if (inscrito) return <Selo texto="Inscrito" tom="sucesso" />;
  if (!evento.exigeInscricao) return null;
  if (evento.inscricoesAte && evento.inscricoesAte < agora.slice(0, 10)) return <Selo texto="Inscrições encerradas" />;
  return <Selo texto="Inscrições abertas" tom="info" />;
}

export function LinhaEvento({ evento, inscrito, agora, ultima }: { evento: Evento; inscrito: boolean; agora: string; ultima: boolean }) {
  return (
    <Linha
      titulo={evento.titulo}
      subtitulo={
        <View style={{ gap: 4, alignItems: "flex-start" }}>
          <Texto estilo="footnote" cor="labelSecondary">{intervalo(evento.inicio, evento.fim)} · {evento.local}</Texto>
          <SituacaoEvento evento={evento} inscrito={inscrito} agora={agora} />
        </View>
      }
      inicio={<BlocoData momento={evento.inicio} mes />}
      ultima={ultima}
      onPress={() => router.push({ pathname: "/evento/[id]", params: { id: evento.id } })}
    />
  );
}

export function Comunidade() {
  const repo = useRepo();
  const agora = repo.agora();
  const celula = useQuery({ queryKey: ["minha-celula"], queryFn: () => repo.minhaCelula() });
  const eventos = useQuery({ queryKey: ["eventos"], queryFn: () => repo.eventos() });
  const ingressos = useQuery({ queryKey: ["meus-ingressos"], queryFn: () => repo.meusIngressos() });
  const inscritoEm = new Set((ingressos.data ?? []).map((i) => i.evento.id));
  const futuros = (eventos.data ?? []).filter((e) => depois(e.fim, agora));
  const ativos = (ingressos.data ?? []).filter((i) => depois(i.evento.fim, agora)).length;
  return (
    <Tela>
      {celula.isLoading ? <Carregando /> : celula.error ? <Erro erro={celula.error} tentarDeNovo={() => celula.refetch()} /> : celula.data ? (
        <CartaoCelula celula={celula.data.celula} proximo={celula.data.proximo} />
      ) : (
        <Cartao>
          <Texto estilo="headline">Você ainda não está numa célula</Texto>
          <Texto estilo="subheadline" cor="labelSecondary">Grupos pequenos que se encontram nas casas durante a semana, para conversar, orar e estudar a Bíblia juntos.</Texto>
          <Botao titulo="Encontrar uma célula" style={{ alignSelf: "flex-start", marginTop: 8 }} onPress={() => router.push("/comunidade/celulas")} />
        </Cartao>
      )}
      {celula.data ? <Botao titulo="Conhecer outras células" variante="simples" style={{ alignSelf: "flex-start" }} onPress={() => router.push("/comunidade/celulas")} /> : null}

      {ativos ? (
        <Grupo>
          <Linha
            titulo="Meus ingressos"
            inicio={<IconeLinha ios="ticket.fill" android="confirmation_number" tom="magenta" />}
            contador={ativos}
            ultima
            onPress={() => router.push("/ingressos")}
          />
        </Grupo>
      ) : null}

      <Secao titulo="Próximos eventos">
        {eventos.isLoading ? <Carregando /> : eventos.error ? <Erro erro={eventos.error} tentarDeNovo={() => eventos.refetch()} /> : futuros.length ? (
          <Grupo>
            {futuros.map((e, i) => (
              <LinhaEvento key={e.id} evento={e} inscrito={inscritoEm.has(e.id)} agora={agora} ultima={i === futuros.length - 1} />
            ))}
          </Grupo>
        ) : (
          <Vazio titulo="Nenhum evento marcado" texto="Quando a igreja publicar um evento, ele aparece aqui." />
        )}
      </Secao>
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
      <Texto cor="labelSecondary" style={{ paddingHorizontal: 4 }}>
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
            <Cartao key={cel.id}>
              <Texto estilo="headline">{cel.nome}</Texto>
              <Texto estilo="subheadline">{quandoSeEncontra(cel)} · {cel.bairro}</Texto>
              <Texto estilo="footnote" cor="labelSecondary">
                {cel.publico} · com {nomesDosLideres(cel)} · {plural(cel.totalMembros, "participante", "participantes")}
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
            </Cartao>
          );
        })
      ) : (
        <Vazio titulo="Nenhuma célula com esse filtro" texto="Tente outro bairro ou escolha “Todas”." />
      )}
    </Tela>
  );
}
