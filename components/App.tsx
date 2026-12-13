"use client";

import { useState } from "react";
import { LIMITES } from "@/lib/ai/tipos";
import { dataCurta } from "@/lib/datas";
import { GRAVADA_EM } from "@/lib/gravadas";
import { EMPRESA } from "@/lib/records";
import { PASSO_LIDERANCA, type Aba, type Persona } from "@/lib/sessao";
import { Gaveta } from "./base";
import { Provedor, useApp } from "./contexto";
import { SeloIA } from "./Evidencia";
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

function Sobre({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  return (
    <Gaveta aberta={aberta} aoFechar={aoFechar} titulo="Sobre a demonstração" sobretitulo="Protótipo para o caso “Rethinking Performance Management”">
      <h3>O que é fictício</h3>
      <p>
        Tudo. A {EMPRESA}, o Cliente A, o Cliente B, o João, a Maria, as outras equipes e todos os números foram criados para a demonstração. A {EMPRESA} é a empresa
        fictícia que usa a solução; a Zivo é quem fornece a solução. O Slack e o editor de e-mail são simulações: nada é enviado a ninguém.
      </p>

      <h3>Como o desempenho é avaliado</h3>
      <ul>
        <li>O agente dá feedback enquanto ainda dá para agir e separa o resultado do projeto do comportamento da pessoa.</li>
        <li>
          Usar o agente não conta contra ninguém. O e-mail ao Bruno é avaliado só pelo conteúdo que o cliente recebeu: escrever sozinho, aceitar a sugestão ou editar a
          sugestão levam à mesma avaliação.
        </li>
        <li>Iniciativas que o agente não sugeriu, como a do João no treinamento presencial, entram no registro com as fontes.</li>
        <li>Quanta autonomia dar, promover e remunerar continuam sendo decisões humanas.</li>
      </ul>

      <h3>IA Ativa e IA Inativa</h3>
      <ul>
        <li>
          <strong>IA ao vivo, em três pontos:</strong> a leitura do registro anexado no Cliente A, a revisão do e-mail ao Bruno e a leitura do e-mail enviado. Nenhuma
          outra tela chama o modelo.
        </li>
        <li>
          <strong>IA Inativa:</strong> é a configuração atual desta publicação, escolhida de propósito. Valem só o exemplo de terça-feira, 25/Ago, e o e-mail de exemplo, com
          respostas gravadas em {dataCurta(GRAVADA_EM)}, fora deste site, por um modelo que recebeu as mesmas instruções e entradas. Elas aparecem marcadas como “Resposta
          gravada”.
        </li>
        <li>
          <strong>Regra em código:</strong> o modelo extrai fatos. As conclusões (o que o registro muda, como o e-mail é avaliado, as contas dos indicadores) saem de
          regras fixas, e os textos de conclusão são predefinidos. Se o modelo e a regra divergem, vale a conclusão mais conservadora.
        </li>
        <li>
          <strong>Conteúdo predefinido:</strong> dicas, visão da equipe, recomendação de autonomia, visão da liderança e medidas do piloto são textos fixos, escolhidos
          conforme as evidências da sua sessão. Não são gerados por IA.
        </li>
      </ul>

      <h3>Acesso e privacidade</h3>
      <ul>
        <li>O agente lê e-mail de trabalho, Slack e os cronogramas dos projetos. A exportação de uso do produto é uma fonte fictícia a mais.</li>
        <li>O agente não lê canais pessoais. Um registro de fora só entra se o João anexar, e ele vê antes o resumo que irá para a Maria.</li>
        <li>A Maria e a liderança nunca veem o arquivo nem o texto da conversa: só o resumo, marcado como registro apresentado pelo colaborador.</li>
        <li>O agente lê o conteúdo de um registro; não autentica remetente, destinatário nem entrega.</li>
        <li>Referências por senioridade existem só no relatório da gestora.</li>
      </ul>

      <h3>Seus dados nesta página</h3>
      <ul>
        <li>O que você anexa e escreve fica só neste navegador. O servidor não guarda arquivos nem rascunhos, e nenhum visitante vê a sessão de outro.</li>
        <li>Com a IA ativa, o conteúdo é enviado ao modelo apenas para gerar a resposta. Não anexe dados reais ou sigilosos.</li>
        <li>
          Limites: {LIMITES.evidenciasPorSessao} registros e {LIMITES.revisoesPorSessao} revisões por sessão. Formatos: {LIMITES.formatos}.
        </li>
      </ul>

      <h3>Limites do protótipo</h3>
      <ul>
        <li>As datas do Cliente B são fixas. O e-mail enviado muda o registro do comportamento, não o resultado do projeto.</li>
        <li>Dois eventos pedem uma ação antes de avançar: anexar um registro no Cliente A e simular o envio do e-mail no Cliente B.</li>
        <li>Se você voltar e mudar as evidências depois da decisão da Maria, a decisão precisa ser reconfirmada.</li>
        <li>A utilização subiu depois do comunicado do Cliente B, e 8 dos 12 atrasos coincidiram com a fila da Engenharia. Em nenhum dos dois casos os dados provam a causa.</li>
      </ul>
    </Gaveta>
  );
}

function Casca() {
  const { s, pronto, ir, reiniciar, aviso } = useApp();
  const [sobre, setSobre] = useState(false);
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

        <div className="topo-acoes">
          <SeloIA />
          <button type="button" className="botao botao-quieto" aria-label="Sobre a demonstração" onClick={() => setSobre(true)}>
            {emCena ? "Sobre" : "Sobre a demonstração"}
          </button>
          {emCena && (
            <button type="button" className="botao botao-quieto" onClick={() => setReinicio(true)}>
              Reiniciar
            </button>
          )}
        </div>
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
        <p>Protótipo de recrutamento com dados fictícios. A {EMPRESA}, o Cliente A e o Cliente B não existem. Nenhum e-mail ou mensagem real é enviado.</p>
      </footer>

      <GavetaFontes />
      <Sobre aberta={sobre} aoFechar={() => setSobre(false)} />
      <Gaveta aberta={reinicio} aoFechar={() => setReinicio(false)} titulo="Reiniciar demonstração?" estreita>
        <p>A demonstração volta à tela de abertura. Os registros que você anexou, o rascunho do e-mail e as decisões são apagados deste navegador.</p>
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
