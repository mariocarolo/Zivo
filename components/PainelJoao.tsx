"use client";

import type { ReactNode } from "react";
import { dataCurta, dataExtensa, diasUteisEntre, pct } from "@/lib/datas";
import { dicas, type Dica } from "@/lib/dicas";
import { aceite, adocao, prazos, type Fracao } from "@/lib/kpi";
import { HABILITADOS_BOSSA, KPIS, PESSOAS, type Cliente, type FonteId, type KpiId } from "@/lib/records";
import { leituraAurora, momento } from "@/lib/sessao";
import { feedbackAurora, focoJoao, observacoes, observamos, projetos, type Observacao } from "@/lib/textos";
import { Fonte, Fontes } from "./base";
import { useApp } from "./contexto";

/** Meta combinada com o cliente Bossa. É um alvo operacional do projeto, não uma referência por senioridade. */
const META_BOSSA = KPIS.adocao.metas.pleno;

const NOME: Record<Cliente, string> = { aurora: "Aurora", bossa: "Bossa" };

function PorProjeto({ por, vazio }: { por: Partial<Record<Cliente, Fracao>>; vazio: (c: Cliente) => string | null }) {
  return (
    <ul className="por-projeto">
      {(["aurora", "bossa"] as Cliente[]).map((c) => {
        const f = por[c];
        const semDado = f ? null : vazio(c);
        if (!f && !semDado) return null;
        return (
          <li key={c}>
            <span>{NOME[c]}</span>
            {f ? (
              <span>
                {f.num} de {f.den} · {pct(f.num, f.den)}
              </span>
            ) : (
              <span className="por-projeto-espera">{semDado}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Historico({ lista }: { lista: Observacao[] }) {
  if (!lista.length) return <p className="nota">Nenhum registro ainda.</p>;
  return (
    <ul className="observacoes">
      {[...lista].reverse().map((o) => (
        <li key={o.id}>
          <p>{o.texto}</p>
          <Fontes ids={o.fontes} />
        </li>
      ))}
    </ul>
  );
}

function Indicador({
  kpi,
  valor,
  legenda,
  espera,
  comparacao,
  observado,
  dica,
  children,
}: {
  kpi: KpiId;
  valor: string | null;
  legenda: string;
  espera?: string;
  comparacao: ReactNode;
  observado: string | null;
  dica?: Dica;
  children: ReactNode;
}) {
  const id = `indicador-${kpi}`;
  return (
    <article className="indicador" aria-labelledby={id}>
      <h4 id={id}>{KPIS[kpi].nome}</h4>
      {valor ? (
        <p className="indicador-valor">
          <strong>{valor}</strong>
          <span>{legenda}</span>
        </p>
      ) : (
        <p className="indicador-valor indicador-espera">
          <strong>{espera}</strong>
          <span>{legenda}</span>
        </p>
      )}
      {comparacao}
      {observado && (
        <div className="observamos">
          <h5>O que observamos</h5>
          <p>{observado}</p>
        </div>
      )}
      {dica && (
        <div className="dica">
          <h5>Dica para a próxima implantação</h5>
          <p>{dica.texto}</p>
          <p className="nota">{dica.base}</p>
        </div>
      )}
      <details className="indicador-detalhes">
        <summary>Ver evidências e histórico</summary>
        <p className="nota">{KPIS[kpi].definicao}</p>
        {children}
      </details>
    </article>
  );
}

export function PainelJoao() {
  const { s, hoje, ir } = useApp();
  const m = momento(s);
  const obs = observacoes(s, "joao");
  const curto = observamos(s);
  const dica = dicas(s);
  const foco = focoJoao(s);
  const p = prazos(hoje);
  const a = aceite(hoje);
  const u = adocao(hoje);
  const leitura = leituraAurora(s);
  const atrasados = p.marcos.filter((x) => !x.naData);
  const devolvidas = a.entregas.filter((e) => !e.aceitaNaPrimeira);
  const bossaComecou = hoje >= "2026-09-08";
  const fontesPrazos: FonteId[] = (["aurora", "bossa"] as const).filter((c) => p.porCliente[c]).map((c) => (c === "aurora" ? "cronograma-aurora" : "cronograma-bossa"));
  const fontesAceite: FonteId[] = (["aurora", "bossa"] as const).filter((c) => a.porCliente[c]).map((c) => (c === "aurora" ? "entregas-aurora" : "entregas-bossa"));

  return (
    <div className="painel painel-joao">
      <header className="saudacao">
        <h2>Bom dia, João.</h2>
        <p>
          {PESSOAS.joao.cargo} · {dataExtensa(hoje)} <Fonte id="rh-joao" rotulo="Cadastro no sistema de RH" />
        </p>
      </header>

      <div className="painel-abertura">
        <section aria-labelledby="projetos-titulo">
          <h3 id="projetos-titulo">Seus projetos</h3>
          <ul className="projetos">
            {projetos(s).map((x) => (
              <li key={x.cliente}>
                <p className="projeto-nome">{x.nome}</p>
                <p>{x.situacao}</p>
                {x.compromissos.length > 0 && (
                  <>
                    <p className="projeto-rotulo">Próximos compromissos</p>
                    <ul>
                      {x.compromissos.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </>
                )}
                {(x.cliente === "aurora" || bossaComecou) && <Fontes ids={[x.cliente === "aurora" ? "cronograma-aurora" : "cronograma-bossa"]} rotulo="Cronograma" />}
              </li>
            ))}
          </ul>
        </section>

        <section className="foco" aria-labelledby="foco-titulo">
          <h3 id="foco-titulo">Seu próximo foco</h3>
          <p>{foco.texto}</p>
          {foco.conversa && (
            <button type="button" className="botao" onClick={() => ir("joao", "slack")}>
              {foco.conversa}
            </button>
          )}
        </section>
      </div>

      <section aria-labelledby="implantacoes-titulo">
        <h3 id="implantacoes-titulo">Como estão suas implantações</h3>
        <div className="indicadores">
          <Indicador
            kpi="prazos"
            valor={p.den ? pct(p.num, p.den) : null}
            legenda={`${p.num} de ${p.den} marcos na data combinada`}
            comparacao={<PorProjeto por={p.porCliente} vazio={(c) => (c === "bossa" ? (bossaComecou ? "Aguardando primeiro marco." : "Começa em 08/09.") : null)} />}
            observado={curto.prazos}
            dica={dica.prazos}
          >
            {atrasados.map((x) => (
              <p key={x.id} className="destaque-registro">
                <strong>{x.nome} (Aurora):</strong> combinado para {dataCurta(x.combinado)}, aconteceu em {dataCurta(x.realizado)}, {diasUteisEntre(x.combinado, x.realizado)}{" "}
                dias úteis depois. Vale a data original; a remarcação fica registrada com o motivo.
              </p>
            ))}
            {m >= 0 && leitura !== "inicial" && (
              <details className="antes-depois">
                <summary>O que mudou com o registro que você anexou</summary>
                <p>
                  <strong>Antes:</strong> {feedbackAurora("inicial").texto}
                </p>
                <p>
                  <strong>Agora:</strong> {feedbackAurora(leitura).texto}
                </p>
              </details>
            )}
            <Historico lista={obs.filter((o) => o.kpi === "prazos")} />
            <Fontes ids={fontesPrazos} rotulo="Evidência" />
          </Indicador>

          <Indicador
            kpi="aceite"
            valor={a.den ? pct(a.num, a.den) : null}
            legenda={`${a.num} de ${a.den} ${a.den === 1 ? "entrega aceita" : "entregas aceitas"} na primeira revisão`}
            comparacao={<PorProjeto por={a.porCliente} vazio={(c) => (c === "bossa" ? (bossaComecou ? "Aguardando primeira entrega." : "Começa em 08/09.") : null)} />}
            observado={curto.aceite}
            dica={dica.aceite}
          >
            {devolvidas.map((e) => (
              <div key={e.id} className="destaque-registro">
                <p>
                  <strong>{e.nome} (Aurora):</strong> devolvido em {dataCurta(e.revisao)}. {e.devolucao!.motivo}
                </p>
                <p>Requisito original ({e.devolucao!.origemRequisito}):</p>
                <blockquote>{e.devolucao!.requisitoOriginal}</blockquote>
              </div>
            ))}
            <Historico lista={obs.filter((o) => o.kpi === "aceite")} />
            <Fontes ids={fontesAceite} rotulo="Evidência" />
          </Indicador>

          <Indicador
            kpi="adocao"
            valor={u.estado === "medido" ? pct(u.atual.num, u.atual.den) : null}
            espera={u.estado === "aguardando" ? "Aguardando início do uso." : "Ainda sem medição."}
            legenda={
              u.estado === "medido"
                ? `${u.atual.num} de ${u.atual.den} pessoas habilitadas enviaram um pedido de compra real`
                : u.estado === "medindo"
                  ? `A primeira medição de 14 dias fecha em ${dataCurta(u.fechaEm)}.`
                  : "Nenhum cliente seu começou a usar o sistema."
            }
            comparacao={
              u.estado === "medido" ? (
                <>
                  <ul className="medicoes" aria-label="Medições de 14 dias na Bossa">
                    {u.janelas.map((j, i) => (
                      <li key={j.id}>
                        <span className="medicao-rotulo">{i + 1}ª medição</span>
                        <span className="medicao-barra" aria-hidden="true">
                          <span className="medicao-cheio" style={{ width: `${j.valor}%` }} />
                          <span className="medicao-meta" style={{ left: `${META_BOSSA}%` }} />
                        </span>
                        <span className="medicao-valor">
                          {j.num} de {j.den} · {pct(j.num, j.den)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="nota">Meta acordada para a Bossa: {META_BOSSA}%. O traço marca a meta.</p>
                </>
              ) : (
                <p className="nota">Conta quem envia pelo menos um pedido de compra real. Login não conta.</p>
              )
            }
            observado={curto.adocao}
            dica={dica.adocao}
          >
            {u.estado === "medido" && (
              <p className="nota">
                Base: {HABILITADOS_BOSSA} pessoas habilitadas na Bossa. O acompanhamento segue por seis meses, em medições de 14 dias. A Aurora começa a usar o sistema depois
                destas 12 semanas.
              </p>
            )}
            <Historico lista={obs.filter((o) => o.kpi === "adocao")} />
            {u.estado === "medido" && <Fontes ids={["uso-bossa", "emails-bossa-uso", "convite-treinamento"]} rotulo="Evidência" />}
          </Indicador>
        </div>
      </section>
    </div>
  );
}
