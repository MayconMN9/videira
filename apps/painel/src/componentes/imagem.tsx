/** Imagem de aviso ou evento: ilustração pronta da igreja ou foto enviada, e o seletor das duas. */
import acampamento from "@videira/artes/acampamento.jpg";
import batismo from "@videira/artes/batismo.jpg";
import casais from "@videira/artes/casais.jpg";
import ceia from "@videira/artes/ceia.jpg";
import celula from "@videira/artes/celula.jpg";
import chuva from "@videira/artes/chuva.jpg";
import culto from "@videira/artes/culto.jpg";
import folhas from "@videira/artes/folhas.jpg";
import mulheres from "@videira/artes/mulheres.jpg";
import palavra from "@videira/artes/palavra.jpg";
import videira from "@videira/artes/videira.jpg";
import { ARTES, arteDe, type IdArte } from "@videira/dados";
import { ImagePlus } from "lucide-react";
import { useRef, useState } from "react";
import { mensagem, useRepo } from "@/lib/consultas";

const FONTES: Record<IdArte, string> = { acampamento, batismo, casais, ceia, celula, chuva, culto, folhas, mulheres, palavra, videira };

export function Imagem({ valor, className }: { valor: string; className?: string }) {
  const arte = arteDe(valor);
  const endereco = arte ? FONTES[arte] : valor.startsWith("arte:") ? FONTES.folhas : valor;
  return <img src={endereco} alt="" loading="lazy" className={`block bg-controle object-cover ${className ?? ""}`} />;
}

async function reduzir(arquivo: File): Promise<string> {
  const uri = URL.createObjectURL(arquivo);
  try {
    const img = await new Promise<HTMLImageElement>((ok, falhou) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => falhou(new Error("Não deu para abrir esta foto. Tente outra."));
      i.src = uri;
    });
    const escala = Math.min(1, 1200 / Math.max(img.width, img.height));
    const tela = document.createElement("canvas");
    tela.width = Math.round(img.width * escala);
    tela.height = Math.round(img.height * escala);
    tela.getContext("2d")?.drawImage(img, 0, 0, tela.width, tela.height);
    return tela.toDataURL("image/jpeg", 0.75);
  } finally {
    URL.revokeObjectURL(uri);
  }
}

export function EscolherImagem({ valor, aoMudar }: { valor: string; aoMudar: (v: string) => void }) {
  const repo = useRepo();
  const arquivo = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  async function enviar(f: File | undefined) {
    if (!f) return;
    setEnviando(true);
    setErro(null);
    try {
      aoMudar(await repo.enviarImagem({ nome: f.name, tipo: "image/jpeg", dados: await reduzir(f) }));
    } catch (e) {
      setErro(mensagem(e));
    } finally {
      setEnviando(false);
    }
  }
  return (
    <div className="flex flex-col gap-3">
      <Imagem valor={valor} className="aspect-[16/10] w-full rounded-xl" />
      <div className="grid grid-cols-6 gap-2" role="group" aria-label="Escolher a imagem">
        <button type="button" disabled={enviando} onClick={() => arquivo.current?.click()} className="col-span-2 flex items-center justify-center gap-2 rounded-lg bg-tint-suave text-[15px] font-semibold text-tint">
          <ImagePlus className="size-5" aria-hidden />{enviando ? "Enviando…" : "Usar foto"}
        </button>
        {ARTES.map((a) => (
          <button key={a.id} type="button" aria-label={a.nome} title={a.nome} aria-pressed={valor === `arte:${a.id}`} onClick={() => aoMudar(`arte:${a.id}`)} className={`overflow-hidden rounded-lg ${valor === `arte:${a.id}` ? "outline-3 outline-offset-2 outline-tint" : ""}`}>
            <Imagem valor={`arte:${a.id}`} className="aspect-square w-full" />
          </button>
        ))}
      </div>
      <input ref={arquivo} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" aria-label="Foto" onChange={(e) => { void enviar(e.target.files?.[0]); e.target.value = ""; }} />
      {erro ? <p role="alert" className="text-[13px] text-erro">{erro}</p> : null}
    </div>
  );
}
