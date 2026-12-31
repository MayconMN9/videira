/** Compartilhar o versículo como imagem, no navegador: desenha o cartão e abre o compartilhar, ou baixa. */
import type { ComponentRef, RefObject } from "react";
import type { View } from "react-native";

export interface Cartao { texto: string; referencia: string; arte: unknown }

function endereco(arte: unknown): string {
  if (typeof arte === "string") return arte;
  const a = arte as { uri?: string; default?: { uri?: string } };
  return a?.uri ?? a?.default?.uri ?? "";
}

export async function compartilharCartao(_alvo: RefObject<ComponentRef<typeof View> | null>, { texto, referencia, arte }: Cartao): Promise<void> {
  const img = await new Promise<HTMLImageElement>((ok, falhou) => {
    const i = new window.Image();
    i.onload = () => ok(i);
    i.onerror = () => falhou(new Error("Não deu para montar a imagem."));
    i.src = endereco(arte);
  });
  const L = 1080, A = 1350, M = 96;
  const tela = document.createElement("canvas");
  tela.width = L; tela.height = A;
  const p = tela.getContext("2d");
  if (!p) throw new Error("Não deu para montar a imagem.");
  const e = Math.max(L / img.width, A / img.height);
  p.drawImage(img, (L - img.width * e) / 2, 0, img.width * e, img.height * e);
  const sombra = p.createLinearGradient(0, A * 0.2, 0, A);
  sombra.addColorStop(0, "rgba(6,42,25,0.1)");
  sombra.addColorStop(0.55, "rgba(6,42,25,0.78)");
  sombra.addColorStop(1, "rgba(6,42,25,0.96)");
  p.fillStyle = sombra;
  p.fillRect(0, 0, L, A);
  const corpo = texto.length > 220 ? 46 : texto.length > 120 ? 56 : 72;
  const linha = corpo * 1.34;
  p.font = `${corpo}px Literata_600SemiBold, Georgia, serif`;
  const linhas: string[] = [];
  let atual = "";
  for (const palavra of texto.split(" ")) {
    const teste = atual ? `${atual} ${palavra}` : palavra;
    if (p.measureText(teste).width > L - M * 2 && atual) { linhas.push(atual); atual = palavra; } else atual = teste;
  }
  linhas.push(atual);
  p.fillStyle = "#ffffff";
  let y = A - 250 - (linhas.length - 1) * linha;
  for (const l of linhas) { p.fillText(l, M, y); y += linha; }
  p.fillStyle = "#DDF2E4";
  p.font = "500 36px Inter, system-ui, sans-serif";
  p.fillText(referencia, M, A - 170);
  p.font = "34px Literata_600SemiBold, Georgia, serif";
  p.fillStyle = "#ffffff";
  p.fillText("Videira Goianira", M, A - 88);
  const blob = await new Promise<Blob | null>((ok) => tela.toBlob(ok, "image/jpeg", 0.92));
  if (!blob) throw new Error("Não deu para montar a imagem.");
  const arquivo = new File([blob], "versiculo-videira.jpg", { type: "image/jpeg" });
  if (navigator.canShare?.({ files: [arquivo] })) {
    await navigator.share({ files: [arquivo] }).catch((x: Error) => { if (x.name !== "AbortError") throw x; });
    return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = arquivo.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
