"use client";

import { dataCurta, diasUteisEntre, pct } from "@/lib/datas";
import { aceite, adocao, prazos } from "@/lib/kpi";
import { HABILITADOS_BOSSA, KPIS, NIVEL_ROTULO, PESSOAS, type FonteId, type KpiId, type Nivel } from "@/lib/records";
import { PASSOS, leituraAurora } from "@/lib/sessao";
import { entradasJoao, feedbackAurora, observacoes, type Observacao } from "@/lib/textos";
import { Fonte, Fontes, Situacao } from "./base";
import { useApp } from "./contexto";

const NIVEIS: Nivel[] = ["junior", "pleno", "senior"];

function Escada({ kpi }: { kpi: KpiId }) {
  const def = KPIS[kpi];
  const igual = def.metas.junior === def.metas.pleno && def.metas.pleno === def.metas.senior;
  return (
    <div className="tabela-rolagem">
      <table className="tabela escada">
        <caption className="so-leitor">Referência e comportamento esperado por nível em {def.nome}</caption>
        <thead>
          <tr>
            <th scope="col">Nível</th>
            <th scope="col">Referência</th>
            <th scope="col">Comportamento esperado</th>
          </tr>
        </thead>
        <tbody>
          {NIVEIS.map((n) => (
            <tr key={n} className={n === PESSOAS.joao.nivel ? "escada-atual" : undefined}>
              <th scope="row">
                {NIVEL_ROTULO[n]}
                {n === PESSOAS.joao.nivel && <span className="escada-voce"> (seu nível)</span>}
              </th>
              <td data-rotulo="Referência">{def.metas[n]}%</td>
              <td data-rotulo="Esperado">{def.comportamentos[n]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {igual && <p className="nota">Na Bossa, a referência de adoção é a mesma para todos os níveis. O que muda por nível é o comportamento esperado.</p>}
    </div>
  );
}

function Observada({ o }: { o: Observacao }) {
  return (
    <li>
      <p>{o.texto}</p>
      {o.citacao && (
        <blockquote>
          {o.citacao}
          <footer>Trecho do registro anexado, citado pelo modelo</footer>
        </blockquote>
      )}
      <Fontes ids={o.fontes} />
    </li>
  );
}

/** O registro mais recente fica à vista; os anteriores, recolhidos. */
function Observadas({ lista, vazio }: { lista: Observacao[]; vazio: string }) {
  if (!lista.length) return <p className="nota">{vazio}</p>;
  const [recente, ...anteriores] = [...lista].reverse();
  return (
    <>
      <ul className="observacoes">
        <Observada o={recente} />
      </ul>
      {anteriores.length > 0 && (
        <details className="antes-depois">
          <summary>Registros anteriores ({anteriores.length})</summary>
          <ul className="observacoes">
            {anteriores.map((o) => (
              <Observada key={o.id} o={o} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

function Fracao({ num, den, sufixo }: { num: number; den: number; sufixo: string }) {
  return (
    <p className="fracao">
      <span className="fracao-numero">
        {num} de {den}
      </span>
      <span className="fracao-pct">{pct(num, den)}</span>
      <span className="fracao-sufixo">{sufixo}</span>
    </p>
  );
}

function Referencia({ valor, meta }: { valor: number; meta: number }) {
  return valor >= meta ? (
    <Situacao tipo="ok">Na referência de pleno ({meta}%)</Situacao>
  ) : (
    <Situacao tipo="atencao">Abaixo da referência de pleno ({meta}%)</Situacao>
  );
}

export function PainelJoao() {
  const { s, hoje, ir } = useApp();
  const passo = PASSOS[s.passo];
  const entradas = entradasJoao(s);
  const obs = observacoes(s, "joao");
  const p = prazos(hoje);
  const a = aceite(hoje);
  const u = adocao(hoje);
  const leitura = leituraAurora(s);
  const atrasados = p.marcos.filter((m) => !m.naData);
  const devolvidas = a.entregas.filter((e) => !e.aceitaNaPrimeira);
  const clientes = (["aurora", "bossa"] as const).filter((c) => p.porCliente[c]);
  const fontesPrazos: FonteId[] = clientes.map((c) => (c === "aurora" ? "cronograma-aurora" : "cronograma-bossa"));
  const fontesAceite: FonteId[] = (["aurora", "bossa"] as const).filter((c) => a.porCliente[c]).map((c) => (c === "aurora" ? "entregas-aurora" : "entregas-bossa"));

  return (
    <div className="painel">
      <header className="painel-topo">
        <h2>Painel do João</h2>
        <p>
          {PESSOAS.joao.cargo} na ABC Software. Situação na semana {passo.semana}, em {dataCurta(hoje)}. Os valores são ilustrativos.{" "}
          <Fonte id="rh-joao" rotulo="Cadastro no sistema de RH" />
        </p>
      </header>

      <dl className="entradas">
        <div>
          <dt>Sua contribuição</dt>
          <dd>{entradas.contribuicao}</dd>
        </div>
        <div>
          <dt>Seu foco</dt>
          <dd>
            {entradas.foco}
            {s.passo <= 1 && (
              <>
                {" "}
                <button type="button" className="link" onClick={() => ir("joao", "slack")}>
                  Ver a conversa com o agente
                </button>
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>Sua próxima oportunidade</dt>
          <dd>{entradas.oportunidade}</dd>
        </div>
      </dl>

      <section className="kpi" aria-labelledby="kpi-prazos">
        <header className="kpi-topo">
          <h3 id="kpi-prazos">{KPIS.prazos.nome}</h3>
          <p>{KPIS.prazos.definicao}</p>
        </header>
        <div className="kpi-colunas">
          <div>
            <h4>Quantitativo</h4>
            <Fracao num={p.num} den={p.den} sufixo="marcos na data combinada" />
            <p>
              <Referencia valor={p.valor} meta={KPIS.prazos.metas.pleno} />
            </p>
            <ul className="por-cliente">
              {clientes.map((c) => (
                <li key={c}>
                  {c === "aurora" ? "Aurora" : "Bossa"}: {p.porCliente[c]!.num} de {p.porCliente[c]!.den}
                </li>
              ))}
            </ul>
            {atrasados.map((m) => (
              <p key={m.id} className="destaque-registro">
                <strong>{m.nome} (Aurora):</strong> combinado para {dataCurta(m.combinado)}, aconteceu em {dataCurta(m.realizado)},{" "}
                {diasUteisEntre(m.combinado, m.realizado)} dias úteis depois. A remarcação fica registrada com o motivo e não muda a conta.
              </p>
            ))}
            {p.den < p.minimoParaMeta && p.num < p.den && (
              <p className="nota">
                Com {p.den} marcos, um único atraso deixa o resultado em {pct(p.num, p.den)}. A referência de {KPIS.prazos.metas.pleno}% só volta a ser alcançável com{" "}
                {p.minimoParaMeta} marcos ({p.minimoParaMeta - 1} de {p.minimoParaMeta}). A amostra ainda é pequena para comparar com a referência.
              </p>
            )}
            <Fontes ids={fontesPrazos} rotulo="Evidência" />
          </div>
          <div>
            <h4>Comportamento</h4>
            <Observadas lista={obs.filter((o) => o.kpi === "prazos")} vazio="Nenhum comportamento registrado ainda." />
            {leitura !== "inicial" && (
              <details className="antes-depois">
                <summary>O que mudou com o registro anexado</summary>
                <p>
                  <strong>Antes:</strong> {feedbackAurora("inicial").texto}
                </p>
                <p>
                  <strong>Agora:</strong> {feedbackAurora(leitura).texto}
                </p>
              </details>
            )}
            <Escada kpi="prazos" />
          </div>
        </div>
      </section>

      <section className="kpi" aria-labelledby="kpi-aceite">
        <header className="kpi-topo">
          <h3 id="kpi-aceite">{KPIS.aceite.nome}</h3>
          <p>{KPIS.aceite.definicao}</p>
        </header>
        <div className="kpi-colunas">
          <div>
            <h4>Quantitativo</h4>
            <Fracao num={a.num} den={a.den} sufixo="entregas aceitas na primeira revisão" />
            <p>
              <Referencia valor={a.valor} meta={KPIS.aceite.metas.pleno} />
            </p>
            <ul className="por-cliente">
              {(["aurora", "bossa"] as const)
                .filter((c) => a.porCliente[c])
                .map((c) => (
                  <li key={c}>
                    {c === "aurora" ? "Aurora" : "Bossa"}: {a.porCliente[c]!.num} de {a.porCliente[c]!.den}
                  </li>
                ))}
            </ul>
            {devolvidas.map((e) => (
              <div key={e.id} className="destaque-registro">
                <p>
                  <strong>{e.nome} (Aurora):</strong> devolvido em {dataCurta(e.revisao)}. {e.devolucao!.motivo}
                </p>
                <p>Requisito original ({e.devolucao!.origemRequisito}):</p>
                <blockquote>{e.devolucao!.requisitoOriginal}</blockquote>
              </div>
            ))}
            <Fontes ids={fontesAceite} rotulo="Evidência" />
          </div>
          <div>
            <h4>Comportamento</h4>
            <Observadas lista={obs.filter((o) => o.kpi === "aceite")} vazio="Nenhum comportamento registrado ainda." />
            <Escada kpi="aceite" />
          </div>
        </div>
      </section>

      <section className="kpi" aria-labelledby="kpi-adocao">
        <header className="kpi-topo">
          <h3 id="kpi-adocao">{KPIS.adocao.nome}</h3>
          <p>{KPIS.adocao.definicao}</p>
        </header>
        <div className="kpi-colunas">
          <div>
            <h4>Quantitativo</h4>
            {u.estado === "aguardando" && (
              <>
                <p className="fracao">
                  <span className="fracao-numero fracao-espera">Aguardando início do uso</span>
                </p>
                <p className="nota">
                  Nenhum cliente do João começou a usar o sistema. Depois do início, o uso é acompanhado por seis meses, em medições de 14 dias. Referência da Bossa: 75% das{" "}
                  {HABILITADOS_BOSSA} pessoas habilitadas.
                </p>
              </>
            )}
            {u.estado === "medindo" && (
              <>
                <p className="fracao">
                  <span className="fracao-numero fracao-espera">Medição em andamento</span>
                </p>
                <p className="nota">
                  A Bossa começou a usar em 02/10. A primeira medição de 14 dias fecha em {dataCurta(u.fechaEm)}. O acompanhamento segue por seis meses. Referência da Bossa: 75%
                  das {HABILITADOS_BOSSA} pessoas habilitadas.
                </p>
              </>
            )}
            {u.estado === "medido" && (
              <>
                <Fracao num={u.atual.num} den={u.atual.den} sufixo="pessoas habilitadas enviaram um pedido de compra real" />
                <p>
                  <Referencia valor={u.atual.valor} meta={KPIS.adocao.metas.pleno} />
                  {u.variacaoPontos !== null && (
                    <span className="variacao">
                      {" "}
                      {u.variacaoPontos > 0 ? "+" : ""}
                      {String(u.variacaoPontos).replace(".", ",")} pontos percentuais sobre a medição anterior
                    </span>
                  )}
                </p>
                <ul className="medicoes" aria-label="Medições de 14 dias">
                  {u.janelas.map((j, i) => (
                    <li key={j.id}>
                      <span className="medicao-rotulo">
                        {i + 1}ª medição, {dataCurta(j.inicio)} a {dataCurta(j.fim)}
                      </span>
                      <span className="medicao-barra" aria-hidden="true">
                        <span className="medicao-cheio" style={{ width: `${j.valor}%` }} />
                        <span className="medicao-meta" style={{ left: `${KPIS.adocao.metas.pleno}%` }} />
                      </span>
                      <span className="medicao-valor">
                        {j.num} de {j.den} ({pct(j.num, j.den)})
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="nota">O traço marca a referência de 75%. O acompanhamento segue por seis meses, em medições de 14 dias. Estas são as primeiras.</p>
              </>
            )}
            {u.estado !== "aguardando" && <Fontes ids={s.passo >= 5 ? ["uso-bossa", "emails-bossa-uso", "convite-treinamento"] : ["uso-bossa"]} rotulo="Evidência" />}
          </div>
          <div>
            <h4>Comportamento</h4>
            <Observadas
              lista={obs.filter((o) => o.kpi === "adocao")}
              vazio={u.estado === "aguardando" ? "Sem uso para observar ainda." : "Nenhum comportamento registrado ainda."}
            />
            <Escada kpi="adocao" />
          </div>
        </div>
      </section>
    </div>
  );
}
