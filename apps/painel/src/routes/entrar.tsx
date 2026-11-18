import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CODIGO_DEMO, mascararTelefone, type Canal } from "@videira/dados";
import { Church } from "lucide-react";
import { useEffect, useState } from "react";
import { Avatar, Aviso, Botao, Campo, CaixaErro, Entrada, Segmentado } from "@/componentes/ui";
import { mensagem, useRepo } from "@/lib/consultas";
import { useSessao } from "@/lib/sessao";

export const Route = createFileRoute("/entrar")({ component: Entrar });

function Entrar() {
  const repo = useRepo();
  const navegar = useNavigate();
  const { sessao } = useSessao();
  const [telefone, setTelefone] = useState("");
  const [canal, setCanal] = useState<Canal>("whatsapp");
  const [codigo, setCodigo] = useState("");
  const [etapa, setEtapa] = useState<"telefone" | "codigo">("telefone");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [semConta, setSemConta] = useState(false);

  useEffect(() => {
    if (sessao) void navegar({ to: "/" });
  }, [sessao, navegar]);

  async function agir(acao: () => Promise<void>) {
    setErro(null);
    setOcupado(true);
    try {
      await acao();
    } catch (e) {
      setErro(mensagem(e));
    } finally {
      setOcupado(false);
    }
  }

  const exemplos = (repo.pessoasDeExemplo?.() ?? []).filter((p) => p.id !== "p-rafael");

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[440px] flex-col justify-center gap-6 px-4 py-10">
      <div className="flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-md bg-primaria text-sobre-primaria" aria-hidden>
          <Church className="size-6" />
        </span>
        <div>
          <h1 className="text-[28px] leading-[34px] font-bold">Painel da igreja</h1>
          <p className="text-[15px] text-texto-2">Videira Goianira · secretaria, tesouraria e pastores</p>
        </div>
      </div>

      {repo.modo === "demo" && exemplos.length ? (
        <section className="cartao flex flex-col gap-3 p-5" aria-labelledby="demo-titulo">
          <h2 id="demo-titulo" className="text-[17px] font-semibold">Demonstração: entre como</h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {exemplos.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => agir(async () => {
                    await repo.entrarComo?.(p.id);
                    await navegar({ to: "/" });
                  })}
                  className="flex min-h-14 w-full items-center gap-3 rounded-md bg-superficie-2 px-3 text-left hover:bg-controle"
                >
                  <Avatar iniciais={p.nome.split(" ").filter((x) => !/^Pr\.?$/.test(x)).map((x) => x[0]).slice(0, 2).join("")} />
                  <span className="flex-1">
                    <span className="block text-[15px] font-semibold">{p.nome}</span>
                    <span className="block text-[13px] text-texto-2">{p.descricao}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="cartao flex flex-col gap-4 p-5" aria-labelledby="entrar-titulo">
        <h2 id="entrar-titulo" className="text-[17px] font-semibold">{repo.modo === "demo" ? "Ou entre pelo celular" : "Entrar pelo celular"}</h2>
        {etapa === "telefone" ? (
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void agir(async () => {
                await repo.enviarCodigo(telefone, canal);
                setEtapa("codigo");
              });
            }}
          >
            <Campo rotulo="Celular" ajuda="Vamos mandar um código: não precisa de senha.">
              {(id) => (
                <Entrada id={id} inputMode="tel" autoComplete="tel-national" placeholder="(62) 9 0000-0000" value={telefone} onChange={(e) => setTelefone(mascararTelefone(e.target.value))} required />
              )}
            </Campo>
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold text-texto-2">Receber o código pelo</span>
              <Segmentado rotulo="Receber o código pelo" valor={canal} aoMudar={setCanal} opcoes={[{ valor: "whatsapp", nome: "WhatsApp" }, { valor: "sms", nome: "SMS" }]} />
            </div>
            <Botao type="submit" variante="primaria" disabled={ocupado || telefone.replace(/\D/g, "").length < 10}>
              Enviar código
            </Botao>
          </form>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void agir(async () => {
                const r = await repo.confirmarCodigo(telefone, codigo);
                if (r.precisaConsentimento) {
                  setSemConta(true);
                  return;
                }
                await navegar({ to: "/" });
              });
            }}
          >
            <p className="text-[15px] text-texto-2">Mandamos 6 números para {telefone}.</p>
            <Campo rotulo="Código de 6 números" ajuda={repo.modo === "demo" ? `Na demonstração, o código é ${CODIGO_DEMO}.` : undefined}>
              {(id) => (
                <Entrada id={id} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))} className="numeros tracking-[0.3em]" required />
              )}
            </Campo>
            <div className="flex flex-wrap gap-3">
              <Botao type="submit" variante="primaria" disabled={ocupado || codigo.length !== 6} className="flex-1">
                Entrar
              </Botao>
              <Botao variante="simples" onClick={() => { setEtapa("telefone"); setCodigo(""); }}>
                Trocar número
              </Botao>
            </div>
          </form>
        )}
        {semConta ? (
          <Aviso tom="atencao">
            Este celular ainda não tem conta. Crie a conta pelo app da igreja, aceitando os termos, e peça à secretaria o seu papel na liderança.
          </Aviso>
        ) : null}
        {erro ? <CaixaErro erro={new Error(erro)} /> : null}
      </section>
    </main>
  );
}
