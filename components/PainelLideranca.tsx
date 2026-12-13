"use client";

import { ATRASOS, PROPOSTA, lideranca } from "@/lib/lideranca";
import { medidasPiloto, type MedidaPiloto } from "@/lib/textos";
import { Fontes } from "./base";
import { useApp } from "./contexto";

const OBJETIVOS: MedidaPiloto["objetivo"][] = ["Experiência do colaborador", "Eficiência operacional", "Qualidade das decisões sobre pessoas"];

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const numero = (n: number) => ["Nenhum", "Um", "Dois", "Três", "Quatro", "Cinco"][n] ?? String(n);

/** Perspectiva de CEO e CHRO: poucos sinais agregados, um padrão organizacional e como medir o piloto. */
export function PainelLideranca() {
  const { s, mudar } = useApp();
  const v = lideranca(s);
  const t = v.total;
  const medidas = medidasPiloto(s);
  const a = v.aplicacao;

  return (
    <div className="painel painel-lideranca">
      <header className="painel-topo">
        <h2>Implantação: visão da liderança</h2>
        <p>
          <span className="privado">CEO e CHRO</span> {t.pessoas} pessoas em {v.equipes.length} equipes, situação em 30/Out. Dados agregados, sem ranking e sem nota.
        </p>
      </header>

      <ul className="lideranca-sinais" aria-label="Sinais da área">
        <li>
          <p className="sinal-rotulo">Prontidão para mais responsabilidade</p>
          <p className="sinal-valor">{t.autonomia}</p>
          <p>
            {t.autonomia === 1 ? "proposta de mais autonomia aguarda" : "propostas de mais autonomia aguardam"} a decisão do gestor.
            {v.autonomiasDecididas > 0 && ` ${plural(v.autonomiasDecididas, "ampliação de autonomia já foi decidida", "ampliações de autonomia já foram decididas")} nesta quinzena.`}
          </p>
        </li>
        <li>
          <p className="sinal-rotulo">Onde uma intervenção é recomendada</p>
          <p className="sinal-valor">{t.desenvolvimento}</p>
          <p>{t.desenvolvimento === 1 ? "conversa de desenvolvimento recomendada" : "conversas de desenvolvimento recomendadas"}, por dificuldade recorrente depois de orientação.</p>
        </li>
        <li>
          <p className="sinal-rotulo">Decisões de gestão pendentes</p>
          <p className="sinal-valor">{t.decisao}</p>
          <p>
            em {v.equipes.filter((e) => e.decisao > 0).length} das {v.equipes.length} equipes. Outras {t.acompanhamento} situações estão em acompanhamento, sem pedir decisão.
          </p>
        </li>
        <li>
          <p className="sinal-rotulo">Progresso depois do feedback</p>
          <p className="sinal-valor">
            {a.aplicaram} de {a.total}
          </p>
          <p>
            colaboradores aplicaram o feedback na oportunidade comparável seguinte.{" "}
            {a.aindaApresentam === 1 ? "Um ainda apresenta" : `${numero(a.aindaApresentam)} ainda apresentam`} a dificuldade e{" "}
            {a.semEvidencia === 1 ? "um não tem" : `${numero(a.semEvidencia).toLowerCase()} não têm`} evidências suficientes para uma conclusão.
          </p>
        </li>
        <li>
          <p className="sinal-rotulo">Evidência insuficiente</p>
          <p className="sinal-valor">{t.semEvidencia}</p>
          <p>{t.semEvidencia === 1 ? "pessoa em acompanhamento ainda sem" : "pessoas em acompanhamento ainda sem"} evidência para qualquer conclusão. Nenhuma ação é sugerida.</p>
        </li>
      </ul>

      <details className="lideranca-equipes">
        <summary>Ver por equipe</summary>
        <div className="tabela-rolagem">
          <table className="tabela">
            <thead>
              <tr>
                <th scope="col">Equipe</th>
                <th scope="col">Pessoas</th>
                <th scope="col">Decisões pendentes</th>
                <th scope="col">Em acompanhamento</th>
                <th scope="col">Sem intervenção</th>
              </tr>
            </thead>
            <tbody>
              {[...v.equipes, t].map((e) => (
                <tr key={e.gestor} className={e === t ? "tabela-total" : undefined}>
                  <th scope="row">{e === t ? "Total" : `Equipe de ${e.gestor}`}</th>
                  <td data-rotulo="Pessoas">{e.pessoas}</td>
                  <td data-rotulo="Decisões pendentes">{e.decisao}</td>
                  <td data-rotulo="Em acompanhamento">{e.acompanhamento}</td>
                  <td data-rotulo="Sem intervenção">{e.semIntervencao}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="nota">A linha da Maria é a mesma visão que ela vê. A tabela mostra onde há decisões esperando, não um ranking de equipes.</p>
      </details>

      <section className="gargalo" aria-labelledby="gargalo-titulo">
        <h3 id="gargalo-titulo">Um padrão que não é de uma pessoa só</h3>
        <p className="decisao-proposta">{PROPOSTA.padrao}</p>
        <p>{PROPOSTA.ressalva}</p>
        <p>
          <strong>Recomendação:</strong> {PROPOSTA.recomendacao}
        </p>
        <details>
          <summary>Ver os {ATRASOS.length} atrasos de implantação</summary>
          <div className="tabela-rolagem">
            <table className="tabela">
              <thead>
                <tr>
                  <th scope="col">Cliente</th>
                  <th scope="col">Equipe</th>
                  <th scope="col">Etapa atrasada</th>
                  <th scope="col">Dias úteis</th>
                  <th scope="col">Aguardava importação pela Engenharia</th>
                </tr>
              </thead>
              <tbody>
                {ATRASOS.map((x) => (
                  <tr key={x.cliente}>
                    <th scope="row">{x.cliente}</th>
                    <td data-rotulo="Equipe">{x.gestor}</td>
                    <td data-rotulo="Etapa">{x.etapa}</td>
                    <td data-rotulo="Dias úteis">{x.diasUteis}</td>
                    <td data-rotulo="Aguardava a Engenharia">{x.aguardavaEngenharia ? "Sim" : "Não"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="nota">
            São os {v.atrasos.total} atrasos de etapas mais recentes da área, somando as {v.equipes.length} equipes: um conjunto de projetos, não de pessoas. O do Cliente A é
            o do João.
          </p>
          <Fontes ids={["fila-engenharia"]} />
        </details>

        <div className="proposta">
          <h4>Proposta do agente</h4>
          <p>{PROPOSTA.proposta}</p>
          <dl className="fatos">
            <div>
              <dt>Quem decide</dt>
              <dd>{PROPOSTA.decisao}</dd>
            </div>
            <div>
              <dt>Como acompanhar</dt>
              <dd>{PROPOSTA.metrica}</dd>
            </div>
          </dl>
          {s.proposta ? (
            <p className="decisao-registro" role="status">
              <strong>Proposta encaminhada para validação.</strong> Ação simulada: nada foi enviado.{" "}
              <button type="button" className="link" onClick={() => mudar((x) => ({ ...x, proposta: false }))}>
                Desfazer
              </button>
            </p>
          ) : (
            <div className="linha-botoes">
              <button type="button" className="botao botao-principal" onClick={() => mudar((x) => ({ ...x, proposta: true }))}>
                Encaminhar proposta para validação
              </button>
              <span className="nota">Ação simulada.</span>
            </div>
          )}
        </div>
      </section>

      <section className="piloto" aria-labelledby="piloto-titulo">
        <h3 id="piloto-titulo">Como um piloto mediria o resultado</h3>
        <p className="nota">
          Cinco medidas, em três objetivos, comparadas com o processo semestral atual. A demonstração acompanha um caso só: mostra o mecanismo, não prova o efeito.
        </p>
        <div className="piloto-objetivos">
          {OBJETIVOS.map((o) => (
            <div key={o}>
              <h4>{o}</h4>
              {medidas
                .filter((m) => m.objetivo === o)
                .map((m) => (
                  <details key={m.id} className="medida">
                    <summary>{m.nome}</summary>
                    <dl className="fatos">
                      <div>
                        <dt>O que mede</dt>
                        <dd>{m.oQue}</dd>
                      </div>
                      <div>
                        <dt>Por que importa</dt>
                        <dd>{m.porQue}</dd>
                      </div>
                      <div>
                        <dt>Comparação com o processo atual</dt>
                        <dd>{m.comparacao}</dd>
                      </div>
                      <div>
                        <dt>No caso do João</dt>
                        <dd>{m.nesteCaso}</dd>
                      </div>
                    </dl>
                  </details>
                ))}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
