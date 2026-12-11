"use client";

import { useState } from "react";
import { dataComDia } from "@/lib/datas";
import { PASSOS, PASSO_BOSSA_PRAZO, ULTIMO_PASSO } from "@/lib/sessao";
import { useApp } from "./contexto";

const CURTO: Record<(typeof PASSOS)[number]["id"], string> = {
  aurora: "Teste da Aurora",
  quinzena: "Relatório da quinzena",
  "bossa-prazo": "Planilha da Bossa",
  "bossa-teste": "Teste da Bossa",
  "bossa-uso": "Início do uso",
  "adocao-1": "1ª medição de uso",
  "adocao-2": "2ª medição e decisão",
};

const LUGAR = { joao: "do João", maria: "da Maria" } as const;
const ABA = { painel: "Painel", slack: "Slack" } as const;

/** A linha do tempo da demonstração: sete eventos, um de cada vez, sem mostrar o que ainda não aconteceu. */
export function Roteiro() {
  const { s, avancar, ir, abrirEditor } = useApp();
  const [confirmar, setConfirmar] = useState(false);
  const passo = PASSOS[s.passo];
  const ultimo = s.passo === ULTIMO_PASSO;
  const noLugar = s.persona === passo.onde.persona && s.aba === passo.onde.aba;
  const semEnvio = s.passo === PASSO_BOSSA_PRAZO && !s.rascunho.enviado;

  const proximo = () => {
    if (semEnvio && !confirmar) {
      setConfirmar(true);
      return;
    }
    setConfirmar(false);
    avancar();
  };

  return (
    <section className="roteiro" aria-label="Roteiro da demonstração">
      <ol className="trilho">
        {PASSOS.map((p, i) => {
          const estado = i < s.passo ? "feito" : i === s.passo ? "atual" : "futuro";
          return (
            <li key={p.id} className={`trilho-item trilho-${estado}`} aria-current={estado === "atual" ? "step" : undefined}>
              <span className="trilho-marca" aria-hidden="true" />
              <span className="trilho-semana">Semana {p.semana}</span>
              <span className="trilho-nome">{estado === "futuro" ? <span className="so-leitor">Evento ainda não revelado</span> : CURTO[p.id]}</span>
            </li>
          );
        })}
      </ol>

      <div className="roteiro-corpo">
        <div className="roteiro-texto">
          <h1>{passo.titulo}</h1>
          <p className="roteiro-quando">
            Evento {s.passo + 1} de {PASSOS.length} · semana {passo.semana} · {dataComDia(passo.hoje)}
          </p>
          <p className="roteiro-guia">{passo.guia}</p>
        </div>
        <div className="roteiro-acoes">
          {!noLugar && (
            <button type="button" className="botao" onClick={() => ir(passo.onde.persona, passo.onde.aba)}>
              Ir para o {ABA[passo.onde.aba]} {LUGAR[passo.onde.persona]}
            </button>
          )}
          {!ultimo && (
            <button type="button" className="botao botao-principal" onClick={proximo}>
              Próximo evento <span aria-hidden="true">→</span>
            </button>
          )}
          {ultimo && <p className="roteiro-fim">Este é o último evento. Para refazer com outras escolhas, use Reiniciar demonstração.</p>}
        </div>
      </div>

      {confirmar && semEnvio && (
        <div className="confirmacao" role="alertdialog" aria-labelledby="confirma-titulo" aria-describedby="confirma-texto">
          <p id="confirma-titulo">
            <strong>Você ainda não simulou o envio do e-mail ao Bruno.</strong>
          </p>
          <p id="confirma-texto">
            Se avançar agora, fica registrado que não houve e-mail do João sobre a planilha. Rascunho salvo não conta como comunicação.
          </p>
          <div className="linha-botoes">
            <button
              type="button"
              className="botao botao-principal"
              onClick={() => {
                setConfirmar(false);
                ir("joao", "slack");
                abrirEditor(true);
              }}
            >
              Voltar ao e-mail
            </button>
            <button type="button" className="botao" onClick={proximo}>
              Avançar sem enviar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
