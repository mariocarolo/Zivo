"use client";

import { dataCurta } from "@/lib/datas";
import { IMPACTO_ESPERADO, lideranca } from "@/lib/lideranca";
import { useApp } from "./contexto";
import { TotaisEquipe } from "./Equipe";

/** Perspectiva de CEO e CHRO: só a equipe de dez pessoas da Maria, em números, e o impacto esperado. */
export function PainelLideranca() {
  const { s } = useApp();
  const v = lideranca(s);
  return (
    <div className="painel painel-lideranca">
      <header className="painel-topo">
        <h2>Equipe da Maria: visão da liderança</h2>
        <p>
          <span className="privado">CEO e CHRO</span> {v.equipe.pessoas} pessoas, situação em {dataCurta(v.equipe.ate)}. Dados agregados, sem ranking e sem nota individual.
        </p>
      </header>

      <section className="retrato" aria-label="Retrato da equipe">
        <TotaisEquipe v={v.equipe} />
        {v.progresso && <p className="progresso-linha">{v.progresso}</p>}
      </section>

      <section className="impacto" aria-labelledby="impacto-titulo">
        <h3 id="impacto-titulo">Impacto esperado</h3>
        <ul className="impacto-cartoes">
          {IMPACTO_ESPERADO.map((x) => (
            <li key={x.publico}>
              <h4>{x.publico}</h4>
              <p>{x.texto}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
