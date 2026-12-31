/** Contas a pagar no celular (com o lembrete de vencimento) e o recibo da contribuição. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type Lancamento, dataCompleta, dataISO, lancaNaTesouraria, nomeDaParcela, prazoDaConta, reais, reciboHtml, somarDias,
} from "@videira/dados";
import * as Print from "expo-print";
import { useLocalSearchParams } from "expo-router";
import * as Sharing from "expo-sharing";
import { useState } from "react";
import { Platform, View } from "react-native";
import { mensagem, useRepo } from "@/lib/consultas";
import { usePessoa } from "@/lib/sessao";
import { Botao, Carregando, Cartao, Chips, Erro, Grupo, Linha, Nota, Secao, Selo, Tela, Texto, Vazio } from "@/ui";
import { avisar } from "@/ui/dialogo";

export function ContasAPagar() {
  const repo = useRepo();
  const qc = useQueryClient();
  const pessoa = usePessoa();
  const hoje = dataISO(repo.agora());
  const q = useQuery({ queryKey: ["contas-a-pagar"], queryFn: () => repo.contasAPagar() });
  const contas = useQuery({ queryKey: ["contas"], queryFn: () => repo.contas() });
  const [aberta, setAberta] = useState<string | null>(null);
  const [data, setData] = useState(hoje);
  const [conta, setConta] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState<string | null>(null);
  const pagar = useMutation({
    mutationFn: (l: Lancamento) => repo.marcarPaga(l.id, { data, contaId: conta || null }),
    onSuccess: (_, l) => {
      setFeito(`Paga: ${l.descricao}, ${reais(l.valor)}.`);
      setAberta(null);
      setErro(null);
      void qc.invalidateQueries();
    },
    onError: (e) => setErro(mensagem(e)),
  });
  const paga = pessoa ? lancaNaTesouraria(pessoa) : false;
  const grupos = [
    { nome: "Atrasadas", itens: (q.data ?? []).filter((l) => prazoDaConta(l, hoje).prazo === "atrasada") },
    { nome: "Vencem em até 7 dias", itens: (q.data ?? []).filter((l) => ["hoje", "semana"].includes(prazoDaConta(l, hoje).prazo)) },
    { nome: "Mais para a frente", itens: (q.data ?? []).filter((l) => prazoDaConta(l, hoje).prazo === "depois") },
  ].filter((g) => g.itens.length);
  return (
    <Tela>
      {feito ? <Nota tom="sucesso">{feito}</Nota> : null}
      {q.isLoading ? <Carregando /> : q.error ? <Erro erro={q.error} tentarDeNovo={() => q.refetch()} /> : grupos.length ? grupos.map((g) => (
        <Secao key={g.nome} titulo={`${g.nome} · ${reais(g.itens.reduce((s, l) => s + l.valor, 0))}`}>
          <View style={{ gap: 10 }}>
            {g.itens.map((l) => {
              const p = prazoDaConta(l, hoje);
              return (
                <Cartao key={l.id}>
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <Texto estilo="headline" style={{ flex: 1 }}>{l.descricao}</Texto>
                    <Texto estilo="headline" style={{ fontVariant: ["tabular-nums"] }}>{reais(l.valor)}</Texto>
                  </View>
                  {nomeDaParcela(l) ? <Texto estilo="footnote" cor="labelSecondary">{nomeDaParcela(l)}</Texto> : null}
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
                    <Selo texto={p.texto} tom={p.prazo === "atrasada" ? "erro" : p.prazo === "depois" ? "neutro" : "atencao"} />
                    {l.situacao === "para_aprovar" ? <Selo texto="Espera aprovação" tom="info" /> : null}
                  </View>
                  {paga && l.situacao === "aprovado" ? (
                    aberta === l.id ? (
                      <View style={{ gap: 10, marginTop: 12 }}>
                        <Texto estilo="footnote" cor="labelSecondary">Que dia foi paga?</Texto>
                        <Chips rotulo="Dia do pagamento" valor={data} aoMudar={setData} opcoes={[0, 1, 2, 3, 4].map((n) => ({ valor: somarDias(hoje, -n), nome: n === 0 ? "Hoje" : n === 1 ? "Ontem" : dataCompleta(somarDias(hoje, -n)).slice(0, 5) }))} />
                        <Texto estilo="footnote" cor="labelSecondary">De qual conta saiu?</Texto>
                        <Chips rotulo="Conta" valor={conta} aoMudar={setConta} opcoes={(contas.data ?? []).map((c) => ({ valor: c.id, nome: c.nome }))} />
                        {erro ? <Texto estilo="footnote" cor="statusDanger">{erro}</Texto> : null}
                        <View style={{ flexDirection: "row", gap: 8 }}>
                          <Botao titulo="Confirmar" disabled={!conta} carregando={pagar.isPending} onPress={() => pagar.mutate(l)} />
                          <Botao titulo="Cancelar" variante="simples" onPress={() => setAberta(null)} />
                        </View>
                      </View>
                    ) : (
                      <Botao titulo="Marcar como paga" variante="tingida" style={{ alignSelf: "flex-start", marginTop: 10 }} onPress={() => { setAberta(l.id); setData(hoje); setConta(l.contaId ?? ""); setErro(null); }} />
                    )
                  ) : null}
                </Cartao>
              );
            })}
          </View>
        </Secao>
      )) : <Vazio titulo="Nenhuma conta em aberto" />}
      <Texto estilo="footnote" cor="labelSecondary" style={{ paddingHorizontal: 16 }}>
        Para lançar uma conta, parcelar ou reajustar uma conta mensal, use o painel.
      </Texto>
    </Tela>
  );
}

export function TelaRecibo() {
  const repo = useRepo();
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const q = useQuery({ queryKey: ["recibo", id], queryFn: () => repo.recibo(id) });
  const r = q.data;
  const baixar = useMutation({
    mutationFn: async () => {
      if (!r) return;
      if (Platform.OS === "web") {
        const janela = window.open("", "_blank");
        if (!janela) throw new Error("O navegador bloqueou a janela do recibo. Permita janelas deste site.");
        janela.document.write(reciboHtml(r));
        janela.document.close();
        janela.print();
        return;
      }
      const { uri } = await Print.printToFileAsync({ html: reciboHtml(r) });
      await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: "Recibo", UTI: "com.adobe.pdf" });
    },
    onError: (e) => avisar("Não deu para gerar o recibo", mensagem(e)),
  });
  return (
    <Tela>
      {q.isLoading ? <Carregando /> : q.error ? <Erro erro={q.error} tentarDeNovo={() => q.refetch()} /> : r ? (
        <>
          <Cartao>
            <Texto estilo="headline">{r.igreja.nome}</Texto>
            <Texto estilo="footnote" cor="labelSecondary">CNPJ {r.igreja.cnpj} · {r.igreja.cidade}</Texto>
            <Texto estilo="largeTitle" style={{ fontVariant: ["tabular-nums"], marginTop: 12 }}>{reais(r.valor)}</Texto>
            <Texto estilo="subheadline" cor="labelSecondary">{r.extenso}</Texto>
          </Cartao>
          <Grupo>
            <Linha titulo="Recebemos de" subtitulo={r.contribuinte} seta={false} />
            {r.familiares.length ? <Linha titulo="Corresponde também a" subtitulo={r.familiares.join(", ")} seta={false} /> : null}
            <Linha titulo="Referente a" valor={r.tipo} seta={false} />
            <Linha titulo="Data" valor={dataCompleta(r.data)} seta={false} />
            <Linha titulo="Forma" valor={r.forma} seta={false} />
            <Linha titulo="Número" subtitulo={r.numero} seta={false} ultima />
          </Grupo>
          {r.familiares.length ? <Texto estilo="footnote" cor="labelSecondary" style={{ paddingHorizontal: 16 }}>O valor é um só, da família toda. Não é por pessoa.</Texto> : null}
          <Botao titulo="Salvar ou imprimir em PDF" bloco carregando={baixar.isPending} onPress={() => baixar.mutate()} />
        </>
      ) : null}
    </Tela>
  );
}
