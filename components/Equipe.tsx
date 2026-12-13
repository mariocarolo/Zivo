"use client";

import { CATEGORIAS, ROTULO_CATEGORIA, type VisaoEquipe } from "@/lib/equipe";

/**
 * A equipe da Maria em quatro categorias que não se sobrepõem. É o mesmo componente
 * na visão da gestora e na visão da liderança, com os mesmos números.
 */
export function TotaisEquipe({ v }: { v: VisaoEquipe }) {
  return (
    <ul className="categorias" aria-label={`Equipe de ${v.pessoas} pessoas, por situação`}>
      {CATEGORIAS.map((c) => (
        <li key={c} className={`categoria categoria-${c}`}>
          <p className="categoria-numero">{v.totais[c]}</p>
          <p className="categoria-rotulo">{ROTULO_CATEGORIA[c]}</p>
          <p className="categoria-detalhe">{v.detalhe[c]}</p>
        </li>
      ))}
    </ul>
  );
}
