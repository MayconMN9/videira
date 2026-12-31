/** Início: o aviso que importa, o próximo culto, o versículo do dia, a célula e atalhos. E a lista de avisos. */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type Aviso, contasParaLembrar, dataISO, dataPorExtenso, prazoDaConta, podeAprovar, primeiroNome, quandoProximo, veTesouraria } from "@videira/dados";
import { Stack, router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, RefreshControl, View } from "react-native";
import { useRepo } from "@/lib/consultas";
import { usePessoa } from "@/lib/sessao";
import { Botao, Carregando, Cartao, Erro, Grupo, Icone, IconeLinha, Kicker, Linha, Secao, Selo, Tela, Texto, Vazio } from "@/ui";
import { CartaoAviso } from "@/ui/aviso";
import { useCores } from "@/ui/tema";
import { CartaoCelula } from "./comunidade";

function PendenciasDaLideranca() {
  const repo = useRepo();
  const pessoa = usePessoa();
  const tesouraria = pessoa ? veTesouraria(pessoa) : false;
  const lider = Boolean(pessoa?.papeis.includes("lider_celula"));
  const despesas = useQuery({ queryKey: ["despesas-para-aprovar"], queryFn: () => repo.despesasParaAprovar(), enabled: tesouraria });
  const contas = useQuery({ queryKey: ["contas-a-pagar"], queryFn: () => repo.contasAPagar(), enabled: tesouraria });
  const hoje = dataISO(repo.agora());
  const lembrar = contasParaLembrar(contas.data ?? [], hoje);
  if (!pessoa || (!tesouraria && !lider)) return null;
  const minhas = (despesas.data ?? []).filter((d) => podeAprovar(pessoa, d.lancamento).pode).length;
  return (
    <Secao titulo="Liderança">
      <Grupo>
        {tesouraria && lembrar[0] ? (
          <Linha
            titulo={`${lembrar.length} ${lembrar.length === 1 ? "conta vencendo" : "contas vencendo"}`}
            subtitulo={`${lembrar[0].descricao}: ${prazoDaConta(lembrar[0], hoje).texto.toLowerCase()}`}
            inicio={<IconeLinha ios="calendar.badge.clock" android="event_upcoming" tom="azul" />}
            contador={lembrar.length}
            onPress={() => router.push("/voce/contas")}
          />
        ) : null}
        {tesouraria ? (
          <Linha
            titulo="Despesas para aprovar"
            subtitulo={minhas ? "Esperando a sua decisão" : "Nada esperando por você"}
            inicio={<IconeLinha ios="checkmark.seal.fill" android="task_alt" tom="ambar" />}
            contador={minhas}
            ultima={!lider}
            onPress={() => router.push("/voce/aprovar")}
          />
        ) : null}
        {lider ? (
          <Linha
            titulo="Chamada da célula"
            subtitulo="Marque quem veio no encontro"
            inicio={<IconeLinha ios="checklist" android="checklist" />}
            ultima
            onPress={() => router.push("/voce/chamada")}
          />
        ) : null}
      </Grupo>
    </Secao>
  );
}

export function Inicio() {
  const repo = useRepo();
  const pessoa = usePessoa();
  const c = useCores();
  const q = useQuery({ queryKey: ["inicio"], queryFn: () => repo.inicio() });
  const agora = repo.agora();
  const d = q.data;
  return (
    <>
      <Stack.Screen options={{ title: pessoa ? `Olá, ${primeiroNome(pessoa.nome)}` : "Início" }} />
      <Tela refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={c.tint} />}>
        <Texto estilo="subheadline" cor="labelSecondary" style={{ paddingHorizontal: 4 }}>{dataPorExtenso(agora)}</Texto>
        {q.isLoading ? <Carregando /> : q.error ? <Erro erro={q.error} tentarDeNovo={() => q.refetch()} /> : d ? (
          <>
            {d.avisoDestaque ? <CartaoAviso aviso={d.avisoDestaque} agora={agora} resumo onPress={() => router.push("/avisos")} /> : null}
            <Grupo>
              <Linha
                titulo="Avisos"
                subtitulo={d.avisosNaoLidos ? `${d.avisosNaoLidos} ${d.avisosNaoLidos === 1 ? "novo" : "novos"}` : "Tudo lido"}
                inicio={<IconeLinha ios="bell.fill" android="notifications" />}
                contador={d.avisosNaoLidos}
                ultima
                onPress={() => router.push("/avisos")}
              />
            </Grupo>

            {d.proximoCulto ? (
              <Cartao>
                <Kicker icone={<Icone ios="building.columns.fill" android="church" tamanho={16} cor={c.tint} />}>Próximo culto</Kicker>
                <Texto estilo="title3">{d.proximoCulto.titulo}</Texto>
                <Texto estilo="subheadline">{quandoProximo(d.proximoCulto.inicio, agora)} · {d.proximoCulto.local}</Texto>
                {d.proximoCulto.observacao ? <Selo texto={d.proximoCulto.observacao} tom="info" /> : null}
              </Cartao>
            ) : null}

            {d.versiculo ? (
              <Pressable
                accessibilityRole="button"
                accessibilityHint="Abre o capítulo na Bíblia"
                onPress={() => router.push({ pathname: "/biblia/[ref]", params: { ref: d.versiculo?.capitulo ?? "PSA.23" } })}
                style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
              >
                <Cartao>
                  <Kicker icone={<Icone ios="book.fill" android="menu_book" tamanho={16} cor={c.tint} />}>Versículo do dia</Kicker>
                  <Texto estilo="verseFeature">“{d.versiculo.texto}”</Texto>
                  <Texto estilo="footnote" cor="labelSecondary" style={{ marginTop: 6 }}>
                    {d.versiculo.referencia} · {d.versiculo.versao}
                  </Texto>
                </Cartao>
              </Pressable>
            ) : null}

            {d.minhaCelula ? <CartaoCelula celula={d.minhaCelula.celula} proximo={d.minhaCelula.proximo} compacto /> : null}

            <Cartao>
              <Kicker cor="accentMagenta" icone={<Icone ios="heart.fill" android="volunteer_activism" tamanho={16} cor={c.accentMagenta} />}>Contribuir</Kicker>
              <Texto estilo="subheadline">Dízimo e ofertas por Pix, direto para a conta da igreja.</Texto>
              <Botao titulo="Contribuir" style={{ alignSelf: "flex-start", marginTop: 8 }} onPress={() => router.push("/contribuir")} />
            </Cartao>

            {d.ingressosAtivos ? (
              <Grupo>
                <Linha
                  titulo="Meus ingressos"
                  inicio={<IconeLinha ios="ticket.fill" android="confirmation_number" tom="magenta" />}
                  contador={d.ingressosAtivos}
                  ultima
                  onPress={() => router.push("/ingressos")}
                />
              </Grupo>
            ) : null}

            <PendenciasDaLideranca />
          </>
        ) : null}
      </Tela>
    </>
  );
}

export function Avisos() {
  const repo = useRepo();
  const qc = useQueryClient();
  const agora = repo.agora();
  const q = useQuery({ queryKey: ["avisos"], queryFn: () => repo.avisos() });
  // Guarda quais eram novos ao abrir, para o selo “Novo” não sumir enquanto a pessoa lê.
  const novos = useRef<Set<string> | null>(null);
  const [marcados, setMarcados] = useState(false);
  useEffect(() => {
    if (!q.data || marcados) return;
    const ids = q.data.filter((a) => !a.lido).map((a) => a.id);
    novos.current = new Set(ids);
    setMarcados(true);
    if (ids.length) {
      repo.marcarAvisosLidos(ids).then(() => qc.invalidateQueries({ queryKey: ["inicio"] })).catch(() => undefined);
    }
  }, [q.data, marcados, repo, qc]);
  if (q.isLoading) return <Tela><Carregando /></Tela>;
  if (q.error) return <Tela><Erro erro={q.error} tentarDeNovo={() => q.refetch()} /></Tela>;
  const lista = q.data ?? [];
  const eNovo = (a: Aviso) => (novos.current ? novos.current.has(a.id) : !a.lido);
  const recentes = lista.filter(eNovo);
  const anteriores = lista.filter((a) => !eNovo(a));
  const cartao = (a: Aviso) => (
    <CartaoAviso
      key={a.id}
      aviso={a}
      agora={agora}
      extra={a.eventoId ? (
        <Botao titulo="Ver o evento" variante="tingida" style={{ alignSelf: "flex-start", marginTop: 10 }} onPress={() => router.push({ pathname: "/evento/[id]", params: { id: a.eventoId as string } })} />
      ) : undefined}
    />
  );
  return (
    <Tela>
      {!lista.length ? <Vazio titulo="Nenhum aviso por enquanto" texto="Os avisos da igreja e da sua célula aparecem aqui." /> : null}
      {recentes.length ? (
        <View style={{ gap: 12 }}>
          <Texto estilo="footnote" cor="labelSecondary" style={{ paddingHorizontal: 16 }} accessibilityRole="header">Novos</Texto>
          {recentes.map(cartao)}
        </View>
      ) : null}
      {anteriores.length ? (
        <View style={{ gap: 12, marginTop: recentes.length ? 8 : 0 }}>
          <Texto estilo="footnote" cor="labelSecondary" style={{ paddingHorizontal: 16 }} accessibilityRole="header">Anteriores</Texto>
          {anteriores.map(cartao)}
        </View>
      ) : null}
    </Tela>
  );
}
