"use client";

import { PESSOAS } from "@/lib/records";
import { useApp } from "./contexto";

/** Tela de abertura: o problema, as duas pessoas e um único próximo passo. */
export function Intro() {
  const { iniciar } = useApp();
  return (
    <main id="conteudo" tabIndex={-1} className="intro">
      <div className="intro-texto">
        <p className="intro-sobre">Demonstração · dados fictícios</p>
        <h1>Como acompanhar o desempenho de 1.000 pessoas sem esperar seis meses?</h1>
        <p>
          A ABC Software é uma empresa brasileira de tecnologia que desenvolve um sistema de gestão de compras para empresas na América Latina. A cada seis meses, seus gestores
          interrompem parte das atividades para avaliar de 10 a 15 colaboradores individualmente.
        </p>
        <p>Quando o feedback chega, muitas das situações que deram origem à avaliação já aconteceram há meses.</p>
        <p>Vamos acompanhar 12 semanas de trabalho de João para entender como essa experiência poderia ser diferente.</p>
        <button type="button" className="botao botao-principal intro-acao" onClick={iniciar}>
          Conhecer o trabalho do João <span aria-hidden="true">→</span>
        </button>
      </div>
      <ul className="intro-pessoas" aria-label="Quem você vai acompanhar">
        <li>
          <span className="intro-avatar" aria-hidden="true">
            J
          </span>
          <p>
            <strong>João</strong>
            <span>{PESSOAS.joao.cargo}</span>
          </p>
          <p>Conduz a implantação do sistema em dois clientes: a Aurora e, depois, a Bossa.</p>
        </li>
        <li>
          <span className="intro-avatar intro-avatar-maria" aria-hidden="true">
            M
          </span>
          <p>
            <strong>Maria</strong>
            <span>{PESSOAS.maria.cargo}</span>
          </p>
          <p>Lidera {PESSOAS.maria.diretos} pessoas, entre elas o João. É quem decide quanta autonomia ele recebe.</p>
        </li>
      </ul>
    </main>
  );
}
