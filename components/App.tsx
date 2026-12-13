"use client";

import { useState } from "react";
import { EMPRESA } from "@/lib/records";
import { PASSO_LIDERANCA, type Aba, type Persona } from "@/lib/sessao";
import { Gaveta } from "./base";
import { Provedor, useApp } from "./contexto";
import { GavetaFontes } from "./GavetaFontes";
import { Intro } from "./Intro";
import { PainelJoao } from "./PainelJoao";
import { PainelLideranca } from "./PainelLideranca";
import { PainelMaria } from "./PainelMaria";
import { Roteiro } from "./Roteiro";
import { Slack } from "./Slack";

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: "painel", rotulo: "Painel" },
  { id: "slack", rotulo: "Slack" },
];

const PERSONAS: { id: Persona; nome: string; papel: string }[] = [
  { id: "joao", nome: "João", papel: "analista" },
  { id: "maria", nome: "Maria", papel: "gestora" },
  { id: "lideranca", nome: "Liderança", papel: "CEO e CHRO" },
];

function Casca() {
  const { s, pronto, ir, reiniciar, aviso } = useApp();
  const [reinicio, setReinicio] = useState(false);
  const naLideranca = s.passo === PASSO_LIDERANCA;
  // A visão da liderança só existe no último evento. Fora dele, vale a da Maria.
  const persona: Persona = s.persona === "lideranca" && !naLideranca ? "maria" : s.persona;
  const aba: Aba = persona === "lideranca" ? "painel" : s.aba;
  const emCena = pronto && !s.intro;

  return (
    <>
      <a className="pular" href="#conteudo">
        Ir para o conteúdo
      </a>
      <header className={emCena ? "topo" : "topo topo-intro"}>
        <div className="topo-marca">
          <span className="marca-quadrado" aria-hidden="true" />
          <p>
            <strong>{EMPRESA}</strong>
            {!emCena && <span>Performance contínua</span>}
          </p>
          <span className="marca-zivo">
            <span className="marca-zivo-rotulo">com</span>
            {/* Logo oficial, sem alteração: o arquivo é exibido inteiro, em escala, e a moldura mostra só a área do nome. */}
            <span className="logo-zivo">
              <img src="/zivo-logo.png" alt="Zivo" width={600} height={600} />
            </span>
          </span>
        </div>

        {emCena && (
          <>
            <nav className="abas" aria-label="Telas">
              {ABAS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className="aba"
                  aria-current={aba === a.id ? "page" : undefined}
                  disabled={persona === "lideranca" && a.id === "slack"}
                  onClick={() => ir(persona, a.id)}
                >
                  {a.rotulo}
                </button>
              ))}
            </nav>

            <div className="perspectiva" role="group" aria-label="Você está vendo como">
              <span className="perspectiva-rotulo">Você está vendo como</span>
              <span className="perspectiva-opcoes">
                {PERSONAS.filter((p) => p.id !== "lideranca" || naLideranca).map((p) => (
                  <button key={p.id} type="button" className="perspectiva-opcao" aria-pressed={persona === p.id} onClick={() => ir(p.id, aba)}>
                    {p.nome} <span>({p.papel})</span>
                  </button>
                ))}
              </span>
            </div>
          </>
        )}

        {emCena && (
          <div className="topo-acoes">
            <button type="button" className="botao botao-quieto" onClick={() => setReinicio(true)}>
              Reiniciar
            </button>
          </div>
        )}
      </header>

      {!pronto ? (
        <main id="conteudo" className="conteudo carregando" aria-busy="true">
          <p>Abrindo a demonstração.</p>
        </main>
      ) : s.intro ? (
        <Intro />
      ) : (
        <>
          <Roteiro />
          {aviso && (
            <p className="aviso-passageiro" role="status">
              <span aria-hidden="true">✓</span> {aviso}
            </p>
          )}
          <main id="conteudo" tabIndex={-1} className={`conteudo conteudo-${aba}`}>
            {aba === "slack" ? <Slack /> : persona === "joao" ? <PainelJoao /> : persona === "maria" ? <PainelMaria /> : <PainelLideranca />}
          </main>
        </>
      )}

      <footer className="rodape">
        <p>Protótipo com dados fictícios. As mensagens e os envios são simulados.</p>
      </footer>

      <GavetaFontes />
      <Gaveta aberta={reinicio} aoFechar={() => setReinicio(false)} titulo="Reiniciar demonstração?" estreita>
        <p>A demonstração volta à tela de abertura. O arquivo enviado, o e-mail ao Bruno e a decisão da Maria são apagados deste navegador.</p>
        <div className="linha-botoes">
          <button
            type="button"
            className="botao botao-principal"
            onClick={() => {
              reiniciar();
              setReinicio(false);
            }}
          >
            Reiniciar
          </button>
          <button type="button" className="botao" onClick={() => setReinicio(false)}>
            Cancelar
          </button>
        </div>
      </Gaveta>
    </>
  );
}

export function App() {
  return (
    <Provedor>
      <Casca />
    </Provedor>
  );
}
