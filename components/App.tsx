"use client";

import { useState } from "react";
import { LIMITES } from "@/lib/ai/tipos";
import type { Aba, Persona } from "@/lib/sessao";
import { Gaveta } from "./base";
import { Provedor, useApp } from "./contexto";
import { SeloIA } from "./Evidencia";
import { GavetaFontes } from "./GavetaFontes";
import { PainelJoao } from "./PainelJoao";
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
];

function Sobre({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  return (
    <Gaveta aberta={aberta} aoFechar={aoFechar} titulo="Sobre esta demonstração" sobretitulo="Protótipo para o caso “Rethinking Performance Management”">
      <h3>O que é fictício</h3>
      <p>
        Tudo. A ABC Software, a Aurora, a Bossa, o João, a Maria, o André e o Bruno não existem. Os e-mails, cronogramas, medições de uso e valores de referência foram
        criados para a demonstração. O Slack e o editor de e-mail são simulações: nada é enviado a ninguém.
      </p>

      <h3>A aposta</h3>
      <p>
        O feedback deve chegar quando a pessoa ainda pode agir. O agente lê um evento de trabalho, verifica o que estava ao alcance da pessoa, oferece apoio e confere a
        próxima entrega parecida. A gestora decide o que delegar. Promoção e remuneração continuam em um processo formal, com decisão humana.
      </p>

      <h3>O que é IA ao vivo e o que é roteiro</h3>
      <ul>
        <li>
          <strong>IA Ativa (ao vivo):</strong> a leitura do registro que você anexa e a revisão do e-mail ao Bruno chamam um modelo de IA no servidor com o conteúdo real
          que você enviou. O arquivo de exemplo passa pelo mesmo caminho de um arquivo seu, e o que o modelo entende muda o resto da demonstração.
        </li>
        <li>
          <strong>IA Inativa (gravado):</strong> quando o modelo não responde (sem crédito, sem credencial ou serviço fora do ar), a demonstração usa só o exemplo de
          terça-feira, 25/08, e o e-mail sugerido pelo agente, com duas respostas gravadas. Elas foram geradas em 12/12/2026, fora deste site, por um modelo de IA que
          recebeu as mesmas instruções e as mesmas entradas. Aparecem sempre marcadas como gravadas e levam sempre ao mesmo resultado.
        </li>
        <li>O selo no topo da página diz em qual dos dois modos você está.</li>
        <li>
          <strong>Roteiro:</strong> as mensagens fixas do agente, as datas dos projetos e os números. Elas vêm de um único conjunto de registros fictícios.
        </li>
        <li>
          <strong>Regra em código:</strong> o modelo extrai fatos e escreve a explicação. A conclusão (se a leitura muda, o que vai para o relatório, a conta dos indicadores)
          é calculada por regras fixas a partir desses fatos. Quando o modelo e a regra divergem, vale a leitura mais conservadora.
        </li>
      </ul>

      <h3>Premissas de acesso e privacidade</h3>
      <ul>
        <li>O agente lê e-mail e agenda de trabalho, Slack, cronogramas dos projetos e o cadastro de RH. A exportação de uso do produto é uma fonte fictícia a mais.</li>
        <li>O agente não lê WhatsApp nem canais pessoais. Um registro de fora só entra se o João anexar.</li>
        <li>A conversa do João com o agente é privada. A Maria recebe o resumo quinzenal: resultado, comportamento observado e as fontes.</li>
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
        <li>
          Para fins de demonstração, dois eventos só avançam depois de uma ação: anexar um registro na Aurora e simular o envio do e-mail na Bossa. “Evento anterior” volta
          no roteiro sem apagar o que você fez.
        </li>
        <li>Com 8 marcos, um atraso já deixa a gestão de prazos em 87,5%, abaixo da referência de 90%. A amostra é pequena e a tela diz isso.</li>
        <li>O aumento de uso veio depois do segundo treinamento. Os dados não provam que foi por causa dele.</li>
        <li>A adoção mostra só a Bossa. O início de uso da Aurora fica fora das 12 semanas.</li>
      </ul>
    </Gaveta>
  );
}

function Casca() {
  const { s, pronto, ir, reiniciar } = useApp();
  const [sobre, setSobre] = useState(false);
  const [reinicio, setReinicio] = useState(false);

  return (
    <>
      <a className="pular" href="#conteudo">
        Ir para o conteúdo
      </a>
      <header className="topo">
        <div className="topo-marca">
          <span className="marca-quadrado" aria-hidden="true" />
          <p>
            <strong>ABC Software</strong>
            <span>Performance contínua · dados fictícios</span>
          </p>
        </div>

        <nav className="abas" aria-label="Telas">
          {ABAS.map((a) => (
            <button key={a.id} type="button" className="aba" aria-current={s.aba === a.id ? "page" : undefined} onClick={() => ir(s.persona, a.id)}>
              {a.rotulo}
            </button>
          ))}
        </nav>

        <div className="perspectiva" role="group" aria-label="Você está vendo como">
          <span className="perspectiva-rotulo">Você está vendo como</span>
          {PERSONAS.map((p) => (
            <button key={p.id} type="button" className="perspectiva-opcao" aria-pressed={s.persona === p.id} onClick={() => ir(p.id, s.aba)}>
              {p.nome} <span>({p.papel})</span>
            </button>
          ))}
        </div>

        <div className="topo-acoes">
          <SeloIA />
          <button type="button" className="botao botao-quieto" onClick={() => setSobre(true)}>
            Sobre a demonstração
          </button>
          <button type="button" className="botao botao-quieto" onClick={() => setReinicio(true)}>
            Reiniciar demonstração
          </button>
        </div>
      </header>

      {pronto ? (
        <>
          <Roteiro />
          <main id="conteudo" tabIndex={-1} className={`conteudo conteudo-${s.aba}`}>
            {s.aba === "slack" ? <Slack /> : s.persona === "joao" ? <PainelJoao /> : <PainelMaria />}
          </main>
        </>
      ) : (
        <main id="conteudo" className="conteudo carregando" aria-busy="true">
          <p>Abrindo a demonstração.</p>
        </main>
      )}

      <footer className="rodape">
        <p>Protótipo de recrutamento com dados fictícios. A ABC Software, a Aurora e a Bossa não existem. Nenhum e-mail ou mensagem real é enviado.</p>
      </footer>

      <GavetaFontes />
      <Sobre aberta={sobre} aoFechar={() => setSobre(false)} />
      <Gaveta aberta={reinicio} aoFechar={() => setReinicio(false)} titulo="Reiniciar demonstração?" estreita>
        <p>A demonstração volta à semana 4. Os registros que você anexou, o rascunho do e-mail e a decisão da Maria são apagados deste navegador.</p>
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
