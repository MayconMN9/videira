/** Achar uma pessoa do cadastro pelo nome e escolher. */
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useRepo } from "@/lib/consultas";
import { Botao, Campo, Entrada } from "./ui";

export function PessoaBusca({ rotulo, ajuda, escolhida, aoEscolher, excluir = [] }: {
  rotulo: string; ajuda?: string; escolhida?: { id: string; nome: string } | null; aoEscolher: (p: { id: string; nome: string } | null) => void; excluir?: string[];
}) {
  const repo = useRepo();
  const [texto, setTexto] = useState("");
  const q = useQuery({ queryKey: ["achar-pessoa", texto], queryFn: () => repo.pessoas({ busca: texto, porPagina: 6 }), enabled: texto.trim().length >= 2 });
  if (escolhida) {
    return (
      <div className="flex items-center gap-3 rounded-md bg-superficie-2 px-3 py-2">
        <span className="min-w-0 flex-1"><span className="block text-[13px] text-texto-2">{rotulo}</span><span className="block text-[15px] font-semibold">{escolhida.nome}</span></span>
        <Botao pequeno onClick={() => aoEscolher(null)}>Trocar</Botao>
      </div>
    );
  }
  const achadas = (q.data?.itens ?? []).filter((x) => !excluir.includes(x.pessoa.id));
  return (
    <div className="flex flex-col gap-2">
      <Campo rotulo={rotulo} ajuda={ajuda}>
        {(id) => <Entrada id={id} type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Digite o nome" autoComplete="off" />}
      </Campo>
      {texto.trim().length >= 2 && q.data ? (
        achadas.length ? (
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {achadas.map(({ pessoa }) => (
              <li key={pessoa.id}>
                <button type="button" className="min-h-11 w-full rounded-md bg-superficie-2 px-3 text-left text-[15px] hover:bg-controle" onClick={() => { aoEscolher({ id: pessoa.id, nome: pessoa.nome }); setTexto(""); }}>{pessoa.nome}</button>
              </li>
            ))}
          </ul>
        ) : <p className="text-[13px] text-texto-2">Ninguém com esse nome no cadastro.</p>
      ) : null}
    </div>
  );
}
