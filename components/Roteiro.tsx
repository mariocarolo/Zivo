"use client";

import { dataLongaMaiuscula } from "@/lib/datas";
import { CAPITULOS, PASSOS, TOTAL_EVENTOS, ULTIMO_PASSO, hojeDe, travaDoPasso } from "@/lib/sessao";
import { useApp } from "./contexto";

const LUGAR = { joao: "Painel do João", maria: "Painel da Maria", lideranca: "Visão da liderança" } as const;

/** A linha do tempo da demonstração: três capítulos, sete eventos e o passo 5.1, um de cada vez, sem mostrar o que ainda não aconteceu. */
export function Roteiro() {
  const { s, avancar, voltar, ir } = useApp();
  const passo = PASSOS[s.passo];
  const primeiro = s.passo === 0;
  const ultimo = s.passo === ULTIMO_PASSO;
  const noLugar = s.persona === passo.onde.persona && s.aba === passo.onde.aba;
  const trava = travaDoPasso(s);
  const destino = passo.onde.aba === "slack" ? `Slack ${passo.onde.persona === "joao" ? "do João" : "da Maria"}` : LUGAR[passo.onde.persona];

  return (
    <section className="roteiro" aria-label="Roteiro da demonstração">
      <ol className="trilho">
        {PASSOS.map((p, i) => {
          const estado = i < s.passo ? "feito" : i === s.passo ? "atual" : "futuro";
          const abre = i === 0 || PASSOS[i - 1].capitulo !== p.capitulo;
          return (
            <li key={p.id} className={`trilho-item trilho-${estado}${abre ? " trilho-abre" : ""}`} aria-current={estado === "atual" ? "step" : undefined}>
              <span className="trilho-capitulo">{abre ? `${p.capitulo}. ${CAPITULOS[p.capitulo - 1]}` : ""}</span>
              <span className="trilho-marca" aria-hidden="true" />
              <span className="trilho-nome">{estado === "futuro" ? <span className="so-leitor">Evento ainda não revelado</span> : p.curto}</span>
            </li>
          );
        })}
      </ol>

      <div className="roteiro-corpo">
        <div className="roteiro-texto">
          <p className="roteiro-quando">
            <span className="roteiro-capitulo">
              Capítulo {passo.capitulo}: {CAPITULOS[passo.capitulo - 1]} ·{" "}
            </span>
            Evento {passo.numero}/{TOTAL_EVENTOS} · {passo.semanas} · {dataLongaMaiuscula(hojeDe(s))}
          </p>
          <h1>{passo.titulo}</h1>
          <p className="roteiro-guia">{passo.subtitulo}</p>
        </div>
        <div className="roteiro-acoes">
          <div className="roteiro-navegacao">
            {!noLugar && (
              <button type="button" className="botao" onClick={() => ir(passo.onde.persona, passo.onde.aba)}>
                Voltar ao {destino}
              </button>
            )}
            {!primeiro && (
              <button type="button" className="botao" onClick={voltar}>
                <span aria-hidden="true">←</span> Evento anterior
              </button>
            )}
            {!ultimo && (
              <button type="button" className="botao botao-principal" disabled={!!trava} aria-describedby={trava ? "roteiro-trava" : undefined} onClick={avancar}>
                Próximo evento <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
          {trava && !ultimo && (
            <p id="roteiro-trava" className="roteiro-trava" role="status">
              {trava}
            </p>
          )}
          {ultimo && <p className="roteiro-fim">Último evento. Para testar outras escolhas, volte um evento ou reinicie.</p>}
        </div>
      </div>
    </section>
  );
}
