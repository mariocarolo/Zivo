"use client";

import { EMPRESA, PESSOAS } from "@/lib/records";
import { useApp } from "./contexto";

/** Tela de abertura: contexto, cenário atual, a demonstração e as duas pessoas. */
export function Intro() {
  const { iniciar } = useApp();
  return (
    <main id="conteudo" tabIndex={-1} className="intro">
      <div className="intro-texto">
        <h1>Como acompanhar o desempenho de ~1.000 pessoas de forma contínua e eficiente?</h1>

        <section className="intro-secao" aria-labelledby="intro-contexto">
          <h2 id="intro-contexto">Contexto</h2>
          <p>
            A {EMPRESA} é uma empresa brasileira de tecnologia com cerca de 1.000 funcionários que desenvolve um sistema de gestão de compras para empresas na América
            Latina. O RH usa um HRIS básico, e o dia a dia acontece no Slack e no Google Workspace.
          </p>
        </section>

        <section className="intro-secao" aria-labelledby="intro-cenario">
          <h2 id="intro-cenario">Cenário atual</h2>
          <p>
            A avaliação de desempenho acontece duas vezes por ano, para todos ao mesmo tempo. Os gestores param o trabalho por uma semana e preenchem formulários longos para
            10 a 15 liderados. Como resultado, o modelo atual cria alguns efeitos:
          </p>
          <ul className="intro-efeitos">
            <li>
              <strong>Gestores</strong> precisam concentrar todas as avaliações em poucos dias. Como resultado, entregam feedback genérico e feito com pressa.
            </li>
            <li>
              <strong>Colaboradores</strong> recebem feedback atrasado e desconectado do trabalho atual. Quando o feedback chega, as situações que deram origem a ele já
              aconteceram há meses.
            </li>
            <li>
              <strong>A liderança</strong> só tem a visão completa de desempenho, riscos e potencial quando o ciclo termina. Dessa forma, as decisões sobre pessoas dependem
              do calendário.
            </li>
          </ul>
        </section>

        <section className="intro-secao" aria-labelledby="intro-proposta">
          <h2 id="intro-proposta">Nossa proposta</h2>
          <p>Substituir o ciclo semestral de avaliação por um acompanhamento contínuo de desempenho, baseado em situações reais do trabalho.</p>
          <p>
            A IA identifica oportunidades de desenvolvimento, oferece orientações e acompanha sua aplicação. Além dos resultados quantitativos, considera o contexto e os
            comportamentos demonstrados pelos colaboradores.
          </p>
          <p>
            Os gestores concentram sua atenção nas decisões que exigem julgamento humano. Promoções e remuneração permanecem em processos formais, sustentados pelas
            evidências acumuladas ao longo do tempo.
          </p>
        </section>

        <section className="intro-secao" aria-labelledby="intro-demo">
          <h2 id="intro-demo">Demo</h2>
          <p>Vamos acompanhar algumas semanas de trabalho de João para entender como essa experiência poderia ser diferente com a Zivo.</p>
        </section>

        <button type="button" className="botao botao-principal intro-acao" onClick={iniciar}>
          Conhecer a Demo <span aria-hidden="true">→</span>
        </button>
      </div>

      <ul className="intro-pessoas" aria-label="Quem você vai acompanhar">
        <li>
          <span className="intro-avatar" aria-hidden="true">
            J
          </span>
          <p>
            <strong>João</strong>
            <span>
              {PESSOAS.joao.cargo} da {EMPRESA}
            </span>
          </p>
          <p>Executa e acompanha as etapas da implantação do sistema de compras em dois clientes: o Cliente A e o Cliente B.</p>
        </li>
        <li>
          <span className="intro-avatar intro-avatar-maria" aria-hidden="true">
            M
          </span>
          <p>
            <strong>Maria</strong>
            <span>
              {PESSOAS.maria.cargo} da {EMPRESA}
            </span>
          </p>
          <p>
            Lidera uma equipe de {PESSOAS.maria.diretos} pessoas, incluindo o João. Hoje, planeja as implantações e combina os cronogramas com os clientes.
          </p>
        </li>
      </ul>
    </main>
  );
}
