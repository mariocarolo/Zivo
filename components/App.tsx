"use client";

import { useState } from "react";
import { LIMITES } from "@/lib/ai/tipos";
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
    <Gaveta aberta={aberta} aoFechar={aoFechar} titulo="Sobre esta demonstração" sobretitulo="Protótipo para o caso “Rethinking Performance Management”">
      <h3>O que é fictício</h3>
      <p>
        Tudo. A ABC Software, a Aurora, a Bossa, o João, a Maria, os outros colaboradores, as outras equipes e os clientes da visão da liderança não existem. E-mails,
        cronogramas, medições e estatísticas foram criados para a demonstração. O Slack e o editor de e-mail são simulações: nada é enviado a ninguém.
      </p>

      <h3>A aposta</h3>
      <p>
        Gestão de desempenho é aumentar continuamente a capacidade das pessoas de decidir bem e assumir responsabilidade com autonomia crescente. O agente dá feedback
        enquanto ainda dá para agir, separa resultado de comportamento, distingue o que a pessoa fez sozinha do que fez com apoio e, quando não há nada útil a dizer, fica
        em silêncio. Delegar, promover e remunerar continuam sendo decisões humanas.
      </p>

      <h3>O que cada coisa é</h3>
      <ul>
        <li>
          <strong>IA ao vivo, em três pontos:</strong> a leitura do registro que você anexa na Aurora, a revisão do e-mail ao Bruno e o registro do que o e-mail enviado
          diz. Nenhuma outra tela chama o modelo, e navegar, trocar de perspectiva ou abrir uma gaveta não gera chamada.
        </li>
        <li>
          <strong>Respostas gravadas (IA Inativa):</strong> quando o modelo não responde, valem só o exemplo de terça-feira, 25/08, e o e-mail sugerido, com respostas
          gravadas em 12/12/2026, fora deste site, por um modelo que recebeu as mesmas instruções e entradas. Aparecem sempre marcadas como gravadas. O selo no topo diz em
          qual modo você está.
        </li>
        <li>
          <strong>Regra em código:</strong> o modelo extrai fatos e redige a explicação. A conclusão (se a leitura muda, como o envio é classificado, a conta dos
          indicadores) é calculada por regras fixas. Quando o modelo e a regra divergem, vale a leitura mais conservadora.
        </li>
        <li>
          <strong>Fatos da Aurora em um só lugar:</strong> depois da leitura do registro, tudo o que a demonstração diz sobre a Aurora é texto fixo escolhido por esses
          fatos. O modelo que revisa o e-mail da Bossa recebe os mesmos fatos e não escreve sobre a Aurora; se escrever, ou se atribuir causa ao atraso, a frase é retirada
          por uma validação em código.
        </li>
        <li>
          <strong>Conteúdo predefinido e condicional:</strong> as dicas do painel do João, a visão da equipe, o relatório da Maria, a recomendação de delegação, a visão
          da liderança, a proposta de processo e as medidas do piloto. São textos fixos, escolhidos conforme as evidências da sua sessão. Não são gerados por IA.
        </li>
      </ul>

      <h3>Acesso e privacidade</h3>
      <ul>
        <li>O agente lê e-mail e agenda de trabalho, Slack, cronogramas dos projetos e o cadastro de RH. A exportação de uso do produto é uma fonte fictícia a mais.</li>
        <li>O agente não lê WhatsApp nem canais pessoais. Um registro de fora só entra se o João anexar, e ele vê antes o texto exato que irá para a Maria.</li>
        <li>A Maria e a liderança nunca veem o arquivo, a citação nem o texto da conversa pessoal: só um resumo, marcado como registro enviado pelo colaborador.</li>
        <li>O agente lê o conteúdo de um registro; não autentica remetente, destinatário nem entrega.</li>
        <li>As referências por senioridade existem só no relatório da gestora. O João vê resultados, compromissos, metas dos projetos e dicas.</li>
        <li>Rascunhos, observações de tom e registros que não mudaram a leitura não chegam à Maria.</li>
      </ul>

      <h3>Seus dados nesta página</h3>
      <ul>
        <li>O que você anexa e escreve fica só neste navegador. O servidor não guarda arquivos nem rascunhos, e nenhum visitante vê a sessão de outro.</li>
        <li>O conteúdo é enviado ao modelo de IA apenas para gerar a resposta. Não anexe dados reais ou sigilosos.</li>
        <li>
          Limites: {LIMITES.evidenciasPorSessao} registros e {LIMITES.revisoesPorSessao} revisões por sessão. Formatos: {LIMITES.formatos}.
        </li>
      </ul>

      <h3>Limites do protótipo</h3>
      <ul>
        <li>As datas da Bossa são fixas. O e-mail que você escreve muda o registro do comportamento, não o resultado do projeto.</li>
        <li>Dois eventos só avançam depois de uma ação: anexar um registro na Aurora e simular o envio do e-mail na Bossa. “Evento anterior” não apaga o que você fez.</li>
        <li>Se você voltar e mudar as evidências depois da decisão da Maria, a decisão deixa de valer até ser reconfirmada.</li>
        <li>Com poucos marcos, um atraso muda muito o percentual. A amostra é pequena e o relatório diz isso.</li>
        <li>O aumento de uso veio depois do segundo treinamento, e 8 dos 12 atrasos coincidiram com a fila da Engenharia. Em nenhum dos dois casos os dados provam a causa.</li>
        <li>A adoção mostra só a Bossa. O início de uso da Aurora fica fora das 12 semanas.</li>
      </ul>
    </Gaveta>
  );
}

function Casca() {
  const { s, pronto, ir, reiniciar } = useApp();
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
            <strong>ABC Software</strong>
            <span>Performance contínua · dados fictícios</span>
          </p>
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
          <button type="button" className="botao botao-quieto" onClick={() => setSobre(true)}>
            Sobre a demonstração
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
          <main id="conteudo" tabIndex={-1} className={`conteudo conteudo-${aba}`}>
            {aba === "slack" ? <Slack /> : persona === "joao" ? <PainelJoao /> : persona === "maria" ? <PainelMaria /> : <PainelLideranca />}
          </main>
        </>
      )}

      <footer className="rodape">
        <p>Protótipo de recrutamento com dados fictícios. A ABC Software, a Aurora e a Bossa não existem. Nenhum e-mail ou mensagem real é enviado.</p>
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
