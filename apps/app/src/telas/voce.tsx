/** Você: perfil, contribuições, área da liderança (por papel), privacidade e dados, sair. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { temRecibo,
  type Finalidade, type Preferencias, NOME_PAPEL, cuidaDePessoas, dataCompleta, fazCheckIn, hora, iniciais, pedeDespesa,
  reais, temGestao, veTesouraria,
} from "@videira/dados";
import * as Sharing from "expo-sharing";
import { raio } from "@videira/tokens";
import { type Href, router } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { mensagem, useRepo } from "@/lib/consultas";
import { reiniciarDemonstracao } from "@/lib/repositorio";
import { useSessao } from "@/lib/sessao";
import { Avatar, Botao, Carregando, Cartao, Erro, Grupo, Icone, IconeLinha, Interruptor, Linha, Nota, Secao, Segmentado, Selo, Tela, Texto, Vazio } from "@/ui";
import { avisar, confirmar } from "@/ui/dialogo";
import { SERIF_FORTE, useCores } from "@/ui/tema";
import { usePendencias } from "./inicio";

const SITUACAO = { membro: "Membro", frequentador: "Frequentador", visitante: "Visitante", inativo: "Inativo" } as const;

export function Voce() {
  const repo = useRepo();
  const c = useCores();
  const pessoa = useSessao().sessao?.pessoa;
  const celula = useQuery({ queryKey: ["minha-celula"], queryFn: () => repo.minhaCelula(), enabled: Boolean(pessoa) });
  const familia = useQuery({ queryKey: ["familia"], queryFn: () => repo.familia(), enabled: Boolean(pessoa) });
  const pendencias = usePendencias();
  const qc = useQueryClient();
  if (!pessoa) return <Tela><Carregando /></Tela>;
  const parentes = (familia.data?.pessoas ?? []).filter((p) => p.id !== pessoa.id).map((p) => p.nome);
  return (
    <Tela>
      <View style={{ alignItems: "center", gap: 12, paddingVertical: 20 }}>
        <Avatar iniciais={iniciais(pessoa.nome)} tamanho={92} />
        <View style={{ alignItems: "center", gap: 2 }}>
          <Text accessibilityRole="header" style={{ fontFamily: SERIF_FORTE, fontSize: 26, lineHeight: 34, color: c.labelPrimary, textAlign: "center" }}>{pessoa.nome}</Text>
          <Texto cor="labelSecondary">{pessoa.papeis.length ? pessoa.papeis.map((p, i) => (i ? NOME_PAPEL[p].toLowerCase() : NOME_PAPEL[p])).join(", ") : (celula.data?.celula.nome ?? SITUACAO[pessoa.situacao])}</Texto>
        </View>
      </View>
      {temGestao(pessoa) ? (
        <Pressable
          onPress={() => router.push("/voce/gestao")}
          accessibilityRole="button"
          accessibilityLabel={`Gestão${pendencias.total ? `, ${pendencias.total} tarefas` : ""}`}
          style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 14, padding: 18, borderRadius: raio.xl, backgroundColor: c.tintSoft, opacity: pressed ? 0.7 : 1 })}
        >
          <View style={{ flex: 1 }}>
            <Texto estilo="title3" style={{ color: c.tint }}>Gestão</Texto>
            <Texto estilo="subheadline">{pendencias.total ? `${pendencias.total} ${pendencias.total === 1 ? "tarefa espera" : "tarefas esperam"} por você` : "Ferramentas da liderança"}</Texto>
          </View>
          <Icone ios="arrow.right" android="arrow_forward" tamanho={24} cor={c.tint} />
        </Pressable>
      ) : null}
      <View>
        <Linha titulo="Minhas contribuições" inicio={<IconeLinha ios="heart" android="favorite" />} onPress={() => router.push("/voce/contribuicoes")} />
        <Linha titulo="Meus ingressos" inicio={<IconeLinha ios="ticket" android="confirmation_number" />} onPress={() => router.push("/ingressos")} />
        <Linha titulo="Família" subtitulo={parentes.length ? parentes.join(", ") : "Peça à secretaria para juntar a sua"} inicio={<IconeLinha ios="figure.2.and.child.holdinghands" android="family_restroom" />} />
        <Linha titulo="Privacidade e dados" inicio={<IconeLinha ios="lock" android="lock" />} onPress={() => router.push("/voce/privacidade")} />
        <Linha
          titulo="Sair"
          seta={false}
          ultima
          inicio={<IconeLinha ios="rectangle.portrait.and.arrow.right" android="logout" />}
          onPress={async () => {
            if (await confirmar({ titulo: "Sair do app?", texto: "Para entrar de novo, é só usar o seu celular.", botao: "Sair" })) await repo.sair();
          }}
        />
      </View>
      {repo.modo === "demo" ? (
        <View style={{ flexDirection: "row", justifyContent: "center", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
          <Botao titulo="Trocar de pessoa" variante="simples" onPress={() => repo.sair()} />
          <Botao
            titulo="Recomeçar os exemplos"
            variante="simples"
            onPress={async () => {
              if (await confirmar({ titulo: "Recomeçar?", texto: "Tudo o que você fez na demonstração será desfeito.", botao: "Recomeçar" })) {
                await reiniciarDemonstracao();
                await qc.invalidateQueries();
              }
            }}
          />
        </View>
      ) : null}
    </Tela>
  );
}

/** Gestão: primeiro o que espera por mim, depois as ferramentas do meu papel. */
export function Gestao() {
  const repo = useRepo();
  const c = useCores();
  const pessoa = useSessao().sessao?.pessoa;
  const { aprovar, vencendo, total } = usePendencias();
  const lideradas = useQuery({ queryKey: ["celulas-que-lidero"], queryFn: () => repo.celulasQueLidero(), enabled: Boolean(pessoa?.papeis.length) });
  if (!pessoa) return <Tela><Carregando /></Tela>;
  if (!temGestao(pessoa)) return <Tela><Vazio titulo="Esta área é da liderança" /></Tela>;
  const tesouraria = veTesouraria(pessoa);
  const lidero = (lideradas.data?.length ?? 0) > 0;
  const avisa = lidero || pessoa.papeis.some((p) => ["pastor", "secretaria", "comunicacao", "admin"].includes(p));
  const ferramentas: { nome: string; ios: string; android: string; para: Href; conta?: number }[] = [
    ...(avisa ? [{ nome: "Novo aviso", ios: "megaphone", android: "campaign", para: "/voce/aviso" as const }] : []),
    ...(lidero || cuidaDePessoas(pessoa) ? [{ nome: "Chamada", ios: "checklist", android: "checklist", para: "/voce/chamada" as const }] : []),
    ...(fazCheckIn(pessoa) ? [{ nome: "Check-in", ios: "qrcode.viewfinder", android: "qr_code_scanner", para: "/voce/checkin" as const }] : []),
    ...(tesouraria ? [
      { nome: "Tesouraria", ios: "building.columns", android: "account_balance", para: "/voce/tesouraria" as const },
      { nome: "Contas a pagar", ios: "calendar.badge.clock", android: "event_upcoming", para: "/voce/contas" as const },
    ] : []),
    ...(pedeDespesa(pessoa) ? [{ nome: "Pedir despesa", ios: "camera", android: "photo_camera", para: "/voce/despesa" as const }] : []),
  ];
  return (
    <Tela>
      {tesouraria ? (
        <View>
          <Texto estilo="title3">{total ? "Esperando por você" : "Tudo em dia"}</Texto>
          {total ? (
            <View style={{ marginTop: 4 }}>
              {aprovar ? <Linha titulo={aprovar === 1 ? "1 despesa para aprovar" : `${aprovar} despesas para aprovar`} ultima={!vencendo} onPress={() => router.push("/voce/aprovar")} /> : null}
              {vencendo ? <Linha titulo={vencendo === 1 ? "1 conta vence nesta semana" : `${vencendo} contas vencem nesta semana`} ultima onPress={() => router.push("/voce/contas")} /> : null}
            </View>
          ) : <Texto cor="labelSecondary">Nada para aprovar e nenhuma conta vencendo.</Texto>}
        </View>
      ) : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: tesouraria ? 16 : 0, rowGap: 28 }}>
        {ferramentas.map((f) => (
          <Pressable key={f.nome} onPress={() => router.push(f.para)} accessibilityRole="button" style={({ pressed }) => ({ width: "33.33%", alignItems: "center", gap: 10, opacity: pressed ? 0.6 : 1 })}>
            <View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: c.tintSoft, alignItems: "center", justifyContent: "center" }}>
              <Icone ios={f.ios} android={f.android} tamanho={30} cor={c.tint} />
            </View>
            <Texto estilo="footnote" style={{ fontWeight: "600", textAlign: "center" }}>{f.nome}</Texto>
          </Pressable>
        ))}
      </View>
    </Tela>
  );
}

export function MinhasContribuicoes() {
  const repo = useRepo();
  const anoAtual = Number(repo.agora().slice(0, 4));
  const [ano, setAno] = useState(anoAtual);
  const q = useQuery({ queryKey: ["minhas-contribuicoes", ano], queryFn: () => repo.minhasContribuicoes(ano) });
  const lista = q.data ?? [];
  const eu = useSessao().sessao?.pessoa.id;
  const deOutro = (l: (typeof lista)[number]) => l.contribuinteId !== eu;
  const nomes = useQuery({ queryKey: ["familia"], queryFn: () => repo.familia() });
  const confirmadas = lista.filter((l) => !deOutro(l) && l.situacao !== "aguardando_pagamento" && l.situacao !== "recusado");
  const total = confirmadas.reduce((s, l) => s + l.valor, 0);
  return (
    <Tela>
      <Segmentado rotulo="Ano" valor={String(ano)} aoMudar={(v) => setAno(Number(v))} opcoes={[anoAtual, anoAtual - 1].map((a) => ({ valor: String(a), nome: String(a) }))} />
      {q.isLoading ? <Carregando /> : q.error ? <Erro erro={q.error} tentarDeNovo={() => q.refetch()} /> : (
        <>
          <Cartao>
            <Texto estilo="footnote" cor="labelSecondary">Total em {ano}</Texto>
            <Texto estilo="largeTitle" style={{ fontVariant: ["tabular-nums"] }}>{reais(total)}</Texto>
            <Texto estilo="subheadline" cor="labelSecondary">{confirmadas.length} {confirmadas.length === 1 ? "contribuição" : "contribuições"} confirmadas</Texto>
          </Cartao>
          {lista.length ? (
            <Grupo>
              {lista.map((l, i) => (
                <Linha
                  key={l.id}
                  titulo={l.emFamilia ? `${l.descricao} da família` : l.descricao}
                  subtitulo={`${deOutro(l) ? `Feito por ${nomes.data?.pessoas.find((p) => p.id === l.contribuinteId)?.nome ?? "um familiar"}, ` : ""}${dataCompleta(l.data)}${l.forma === "pix" ? ", Pix" : l.forma === "dinheiro" ? ", dinheiro" : ""}`}
                  direita={
                    <View style={{ alignItems: "flex-end", gap: 4 }}>
                      <Texto estilo="headline" style={{ fontVariant: ["tabular-nums"] }}>{reais(l.valor)}</Texto>
                      {l.situacao === "aguardando_pagamento" ? <Selo texto="Pix não pago" tom="atencao" /> : null}
                    </View>
                  }
                  onPress={temRecibo(l) ? () => router.push({ pathname: "/voce/recibo/[id]", params: { id: l.id } }) : undefined}
                  ultima={i === lista.length - 1}
                />
              ))}
            </Grupo>
          ) : (
            <Vazio titulo={`Nenhuma contribuição em ${ano}`} />
          )}
          <Texto estilo="footnote" cor="labelSecondary">
            Toque para abrir o recibo. Só você, a tesouraria e os pastores veem. O dízimo da família aparece também para os seus familiares.
          </Texto>
        </>
      )}
    </Tela>
  );
}

const NOME_FINALIDADE: Record<Finalidade, string> = {
  conta: "Conta no app",
  diretorio: "Aparecer na lista de membros",
  aniversario: "Mostrar o aniversário",
  fotos: "Aparecer nas fotos",
  avisosWhatsapp: "Avisos pelo WhatsApp",
  avisosPush: "Avisos no celular",
  saude_evento: "Informação de saúde em evento",
};

export function Privacidade() {
  const repo = useRepo();
  const qc = useQueryClient();
  const prefs = useQuery({ queryKey: ["preferencias"], queryFn: () => repo.preferencias() });
  const historico = useQuery({ queryKey: ["consentimentos"], queryFn: () => repo.consentimentos() });
  const [local, setLocal] = useState<Preferencias | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    if (prefs.data && !local) setLocal(prefs.data);
  }, [prefs.data, local]);
  const salvar = useMutation({
    mutationFn: (p: Preferencias) => repo.salvarPreferencias(p),
    onSuccess: () => {
      setErro(null);
      void qc.invalidateQueries({ queryKey: ["consentimentos"] });
      void qc.invalidateQueries({ queryKey: ["preferencias"] });
    },
    onError: (e) => {
      setErro(mensagem(e));
      setLocal(prefs.data ?? null);
    },
  });
  const exportar = useMutation({
    mutationFn: async () => {
      const json = await repo.exportarMeusDados();
      if (Platform.OS === "web") {
        const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = "meus-dados-videira.json";
        a.click();
        URL.revokeObjectURL(url);
        return;
      }
      const { File, Paths } = await import("expo-file-system");
      const arquivo = new File(Paths.cache, "meus-dados-videira.json");
      if (arquivo.exists) arquivo.delete();
      arquivo.create();
      await arquivo.write(json);
      await Sharing.shareAsync(arquivo.uri, { mimeType: "application/json", dialogTitle: "Meus dados da Videira", UTI: "public.json" });
    },
    onError: (e) => avisar("Não deu para gerar o arquivo", mensagem(e)),
  });
  const excluir = useMutation({ mutationFn: () => repo.excluirConta(), onError: (e) => avisar("Não deu para excluir", mensagem(e)) });

  function mudar(chave: keyof Preferencias, valor: boolean) {
    if (!local) return;
    const nova = { ...local, [chave]: valor };
    setLocal(nova);
    salvar.mutate(nova);
  }

  return (
    <Tela>
      <Texto cor="labelSecondary">
        Seu nome e celular servem para a sua conta. Que você faz parte da igreja é um dado sensível pela LGPD: só a secretaria, os pastores e os líderes da sua célula veem.
      </Texto>
      {prefs.isLoading || !local ? <Carregando /> : (
        <Secao titulo="Você escolhe">
          <Grupo>
            <Interruptor rotulo="Aparecer na lista de membros" ajuda="Outros membros podem achar você" valor={local.diretorio} aoMudar={(v) => mudar("diretorio", v)} />
            <Interruptor rotulo="Mostrar meu aniversário" ajuda="Só para a sua célula" valor={local.aniversario} aoMudar={(v) => mudar("aniversario", v)} />
            <Interruptor rotulo="Aparecer nas fotos" ajuda="Álbuns de cultos e eventos" valor={local.fotos} aoMudar={(v) => mudar("fotos", v)} />
            <Interruptor rotulo="Avisos no celular" valor={local.avisosPush} aoMudar={(v) => mudar("avisosPush", v)} />
            <Interruptor rotulo="Avisos pelo WhatsApp" valor={local.avisosWhatsapp} aoMudar={(v) => mudar("avisosWhatsapp", v)} ultima />
          </Grupo>
          {erro ? <Texto estilo="footnote" cor="statusDanger">{erro}</Texto> : null}
        </Secao>
      )}

      <Secao titulo="Seus dados">
        <Grupo>
          <Linha
            titulo="Baixar uma cópia dos meus dados"
            subtitulo="Arquivo com tudo o que a igreja guarda sobre você"
            inicio={<IconeLinha ios="arrow.down.doc.fill" android="download" />}
            onPress={() => exportar.mutate()}
          />
          <Linha
            titulo="Excluir minha conta"
            subtitulo="Contribuições ficam com a tesouraria, como a lei manda"
            destrutiva
            seta={false}
            ultima
            onPress={async () => {
              const ok = await confirmar({
                titulo: "Excluir a conta?",
                texto: "Seu acesso, preferências e marcadores serão apagados. As contribuições continuam nos registros da tesouraria, como a lei exige. Isso não dá para desfazer.",
                botao: "Excluir",
                destrutivo: true,
              });
              if (ok) excluir.mutate();
            }}
          />
        </Grupo>
        {exportar.isPending || excluir.isPending ? <Carregando /> : null}
      </Secao>

      <Secao titulo="Histórico do que você autorizou">
        {historico.isLoading ? <Carregando /> : historico.data?.length ? (
          <Grupo>
            {historico.data.slice(0, 30).map((h, i, lista) => (
              <Linha
                key={`${h.finalidade}-${h.registradoEm}-${i}`}
                titulo={NOME_FINALIDADE[h.finalidade] ?? h.finalidade}
                subtitulo={`${dataCompleta(h.registradoEm)}, ${hora(h.registradoEm)} · termo ${h.versaoTermo}`}
                direita={<Selo texto={h.aceito ? "Sim" : "Não"} tom={h.aceito ? "sucesso" : "neutro"} />}
                seta={false}
                ultima={i === lista.length - 1}
              />
            ))}
          </Grupo>
        ) : (
          <Nota>Nada registrado ainda.</Nota>
        )}
      </Secao>
      <Botao titulo="Política de privacidade" variante="simples" style={{ alignSelf: "flex-start" }} onPress={() => avisar("Política de privacidade", "A igreja usa seus dados para cuidar de você e organizar a comunidade. Ninguém de fora recebe seus dados. Dúvidas: fale com a secretaria.")} />
    </Tela>
  );
}
