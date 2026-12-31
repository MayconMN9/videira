/** Você: perfil, contribuições, área da liderança (por papel), privacidade e dados, sair. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { temRecibo, dataISO, contasParaLembrar,
  type Finalidade, type Preferencias, NOME_PAPEL, cuidaDePessoas, dataCompleta, fazCheckIn, hora, iniciais, pedeDespesa, podeAprovar,
  reais, temGestao, veTesouraria,
} from "@videira/dados";
import * as Sharing from "expo-sharing";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { mensagem, useRepo } from "@/lib/consultas";
import { reiniciarDemonstracao } from "@/lib/repositorio";
import { useSessao } from "@/lib/sessao";
import { Avatar, Botao, Carregando, Cartao, Erro, Grupo, IconeLinha, Interruptor, Linha, Nota, Secao, Segmentado, Selo, Tela, Texto, Vazio } from "@/ui";
import { avisar, confirmar } from "@/ui/dialogo";

const SITUACAO = { membro: "Membro", frequentador: "Frequentador", visitante: "Visitante", inativo: "Inativo" } as const;

export function Voce() {
  const repo = useRepo();
  const qc = useQueryClient();
  const { sessao } = useSessao();
  const pessoa = sessao?.pessoa;
  const tesouraria = pessoa ? veTesouraria(pessoa) : false;
  const celula = useQuery({ queryKey: ["minha-celula"], queryFn: () => repo.minhaCelula(), enabled: Boolean(pessoa) });
  const despesas = useQuery({ queryKey: ["despesas-para-aprovar"], queryFn: () => repo.despesasParaAprovar(), enabled: tesouraria });
  const contas = useQuery({ queryKey: ["contas-a-pagar"], queryFn: () => repo.contasAPagar(), enabled: tesouraria });
  const lembrar = contasParaLembrar(contas.data ?? [], dataISO(repo.agora()));
  const familia = useQuery({ queryKey: ["familia"], queryFn: () => repo.familia(), enabled: Boolean(pessoa) });
  const lideradas = useQuery({ queryKey: ["celulas-que-lidero"], queryFn: () => repo.celulasQueLidero(), enabled: Boolean(pessoa?.papeis.length) });
  if (!pessoa) return <Tela><Carregando /></Tela>;
  const minhasAprovacoes = (despesas.data ?? []).filter((d) => podeAprovar(pessoa, d.lancamento).pode).length;
  const lidero = (lideradas.data?.length ?? 0) > 0;
  const enviaAviso = lidero || pessoa.papeis.some((p) => ["pastor", "secretaria", "comunicacao", "admin"].includes(p));
  const demo = repo.modo === "demo";

  return (
    <Tela>
      <Cartao style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <Avatar iniciais={iniciais(pessoa.nome)} tamanho={60} />
        <View style={{ flex: 1, gap: 2 }}>
          <Texto estilo="title3">{pessoa.nome}</Texto>
          <Texto estilo="subheadline" cor="labelSecondary">
            {SITUACAO[pessoa.situacao]}{celula.data ? ` · ${celula.data.celula.nome}` : ""}
          </Texto>
          {pessoa.papeis.length ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
              {pessoa.papeis.map((p) => <Selo key={p} texto={NOME_PAPEL[p]} tom="sucesso" />)}
            </View>
          ) : null}
        </View>
      </Cartao>

      <Grupo>
        <Linha titulo="Contribuir" inicio={<IconeLinha ios="heart.fill" android="volunteer_activism" tom="magenta" />} onPress={() => router.push("/contribuir")} />
        <Linha titulo="Minhas contribuições" inicio={<IconeLinha ios="list.bullet.rectangle.fill" android="receipt_long" />} onPress={() => router.push("/voce/contribuicoes")} />
        <Linha titulo="Meus ingressos" inicio={<IconeLinha ios="ticket.fill" android="confirmation_number" tom="magenta" />} ultima onPress={() => router.push("/ingressos")} />
      </Grupo>

      <Secao titulo="Minha família">
        <Grupo>
          <Linha
            titulo={familia.data ? familia.data.pessoas.map((p) => p.nome).join(", ") : "Família não cadastrada"}
            subtitulo={familia.data ? `Responsável: ${familia.data.pessoas.find((p) => p.id === familia.data?.responsavelId)?.nome ?? "—"}` : "Peça à secretaria para juntar a sua família."}
            inicio={<IconeLinha ios="figure.2.and.child.holdinghands" android="family_restroom" />}
            seta={false}
            ultima
          />
        </Grupo>
      </Secao>

      {temGestao(pessoa) ? (
        <Secao titulo="Liderança">
          <Grupo>
            {tesouraria ? (
              <>
                <Linha titulo="Tesouraria" subtitulo="Entradas, saídas e saldos do mês" inicio={<IconeLinha ios="building.columns.fill" android="account_balance" />} onPress={() => router.push("/voce/tesouraria")} />
                <Linha titulo="Contas a pagar" subtitulo={lembrar.length ? "Atrasadas ou vencem em até 7 dias" : "Nada vencendo nesta semana"} inicio={<IconeLinha ios="calendar.badge.clock" android="event_upcoming" tom="azul" />} contador={lembrar.length} onPress={() => router.push("/voce/contas")} />
                <Linha titulo="Aprovar despesas" inicio={<IconeLinha ios="checkmark.seal.fill" android="task_alt" tom="ambar" />} contador={minhasAprovacoes} onPress={() => router.push("/voce/aprovar")} />
              </>
            ) : null}
            {pedeDespesa(pessoa) ? (
              <Linha titulo="Pedir uma despesa" subtitulo="Com a foto da nota" inicio={<IconeLinha ios="camera.fill" android="photo_camera" tom="azul" />} onPress={() => router.push("/voce/despesa")} />
            ) : null}
            {lidero || cuidaDePessoas(pessoa) ? (
              <Linha titulo="Chamada da célula" inicio={<IconeLinha ios="checklist" android="checklist" />} onPress={() => router.push("/voce/chamada")} />
            ) : null}
            {enviaAviso ? (
              <Linha titulo="Enviar aviso" inicio={<IconeLinha ios="megaphone.fill" android="campaign" tom="ambar" />} onPress={() => router.push("/voce/aviso")} />
            ) : null}
            {fazCheckIn(pessoa) ? (
              <Linha titulo="Check-in de eventos" inicio={<IconeLinha ios="qrcode.viewfinder" android="qr_code_scanner" tom="magenta" />} onPress={() => router.push("/voce/checkin")} />
            ) : null}
          </Grupo>
          <Texto estilo="footnote" cor="labelSecondary" style={{ paddingHorizontal: 16 }}>
            Lançamentos, relatórios e o cadastro completo ficam no painel, no computador.
          </Texto>
        </Secao>
      ) : null}

      <Secao titulo="Conta">
        <Grupo>
          <Linha titulo="Privacidade e dados" inicio={<IconeLinha ios="lock.fill" android="lock" tom="cinza" />} onPress={() => router.push("/voce/privacidade")} />
          <Linha
            titulo="Sair"
            destrutiva
            seta={false}
            ultima
            onPress={async () => {
              if (await confirmar({ titulo: "Sair do app?", texto: "Para entrar de novo, é só usar o seu celular.", botao: "Sair" })) await repo.sair();
            }}
          />
        </Grupo>
      </Secao>

      {demo ? (
        <Secao titulo="Demonstração">
          <Grupo>
            <Linha titulo="Entrar como outra pessoa" subtitulo="Pastor, tesouraria, secretaria, equipe de eventos" inicio={<IconeLinha ios="person.2.fill" android="switch_account" tom="cinza" />} onPress={() => repo.sair()} />
            <Linha
              titulo="Recomeçar a demonstração"
              subtitulo="Volta os dados de exemplo ao início"
              inicio={<IconeLinha ios="arrow.counterclockwise" android="restart_alt" tom="cinza" />}
              ultima
              onPress={async () => {
                if (await confirmar({ titulo: "Recomeçar?", texto: "Tudo o que você fez na demonstração será desfeito.", botao: "Recomeçar" })) {
                  await reiniciarDemonstracao();
                  await qc.invalidateQueries();
                }
              }}
            />
          </Grupo>
        </Secao>
      ) : null}

      <Texto estilo="footnote" cor="labelSecondary" style={{ textAlign: "center", marginTop: 8 }}>
        Videira Goianira · app 1.0{demo ? " · demonstração" : ""}
      </Texto>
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
                  subtitulo={`${deOutro(l) ? `Feito por ${nomes.data?.pessoas.find((p) => p.id === l.contribuinteId)?.nome ?? "um familiar"} · ` : ""}${dataCompleta(l.data)}${l.forma === "pix" ? " · Pix" : l.forma === "dinheiro" ? " · Dinheiro" : ""}`}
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
          <Texto estilo="footnote" cor="labelSecondary" style={{ paddingHorizontal: 16 }}>
            Toque numa contribuição para abrir o recibo. Só você, a tesouraria e os pastores veem as suas contribuições. O dízimo da família aparece também para os seus familiares e conta só no total de quem fez. Pix que você gerou e não pagou não contam no total.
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
      <Texto cor="labelSecondary" style={{ paddingHorizontal: 4 }}>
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
          {erro ? <Texto estilo="footnote" cor="statusDanger" style={{ paddingHorizontal: 16 }}>{erro}</Texto> : null}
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
