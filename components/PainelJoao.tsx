"use client";

import type { ReactNode } from "react";
import { dataCurta, pct, pontos } from "@/lib/datas";
import { dicas } from "@/lib/dicas";
import { adocao, prazos } from "@/lib/kpi";
import { CLIENTES, EMPRESA, ETAPAS, KPIS, META_ADOCAO, PESSOAS, nomeDaEtapa, prazoDaEtapa, type Cliente, type FonteId, type KpiId } from "@/lib/records";
import { envio, momento } from "@/lib/sessao";
import { focoJoao, observamos, projetos, type Projeto } from "@/lib/textos";
import { Fonte, Fontes } from "./base";
import { useApp } from "./contexto";

/** As etapas do projeto, uma marca por etapa: concluída no prazo, concluída com atraso ou ainda por vir. */
function Etapas({ cliente, hoje }: { cliente: Cliente; hoje: string }) {
  const etapas = ETAPAS.filter((e) => e.cliente === cliente);
  const estado = (e: (typeof etapas)[number]) => (e.realizado > hoje ? "futura" : e.realizado <= prazoDaEtapa(e) ? "ok" : "atraso");
  return (
    <ol className="etapas-marcas" aria-label={`Etapas do ${CLIENTES[cliente].nome}`}>
      {etapas.map((e) => {
        const st = estado(e);
        const legenda = `${nomeDaEtapa(e)}: ${st === "futura" ? `prazo em ${dataCurta(prazoDaEtapa(e))}` : st === "ok" ? "concluída dentro do prazo" : `concluída em ${dataCurta(e.realizado)}, prazo em ${dataCurta(prazoDaEtapa(e))}`}`;
        return (
          <li key={e.id} className={`etapa etapa-${st}`} title={legenda}>
            <span className="so-leitor">{legenda}</span>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Um projeto: progresso (etapas concluídas, do total do projeto) e pontualidade (das etapas com prazo
 * já vencido, quantas saíram dentro dele). São contas diferentes, as duas na data do evento.
 */
function CartaoProjeto({ x, hoje }: { x: Projeto; hoje: string }) {
  const id = `projeto-${x.cliente}`;
  return (
    <article className="cartao cartao-projeto" aria-labelledby={id}>
      <header className="projeto-topo">
        <h3 id={id}>{x.nome}</h3>
        <p className="cartao-situacao">{x.situacao}</p>
      </header>
      <Etapas cliente={x.cliente} hoje={hoje} />
      <p className="projeto-numeros">
        <span>
          <strong>
            {x.concluidas}/{x.total}
          </strong>{" "}
          etapas concluídas
        </span>
        {x.noPrazo ? (
          <span>
            <strong>
              {x.noPrazo.num}/{x.noPrazo.den}
            </strong>{" "}
            etapas concluídas dentro do prazo
          </span>
        ) : (
          <span className="projeto-vazio">Nenhuma etapa com prazo vencido até aqui</span>
        )}
      </p>
      <div className="projeto-rodape">
        {x.proximos.length > 0 && (
          <details className="proximos">
            <summary>Próximos compromissos</summary>
            <ul className="cartao-lista">
              {x.proximos.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </details>
        )}
        {x.comecou && <Fonte id={x.fonte} rotulo="Ver cronograma" />}
      </div>
    </article>
  );
}

function Indicador({
  kpi,
  valor,
  variacao,
  legenda,
  espera,
  detalhe,
  observado,
  dica,
  fontes,
}: {
  kpi: KpiId;
  valor: string | null;
  variacao?: string | null;
  legenda: string;
  /** Uma linha que explica a espera, quando ainda não há medição. */
  espera?: string;
  detalhe?: ReactNode;
  observado: string | null;
  dica?: string;
  fontes: FonteId[];
}) {
  const id = `indicador-${kpi}`;
  return (
    <article className="cartao indicador" aria-labelledby={id}>
      <h3 id={id}>{KPIS[kpi].nome}</h3>
      <p className="indicador-definicao">{KPIS[kpi].definicao}</p>
      {valor ? (
        <p className="indicador-valor">
          <strong>{valor}</strong>
          {variacao && <span className="indicador-variacao">{variacao}</span>}
          <span>{legenda}</span>
        </p>
      ) : (
        <p className="indicador-valor indicador-espera">
          <strong>Aguardando medição</strong>
          {espera && <span>{espera}</span>}
        </p>
      )}
      {detalhe}
      {observado && (
        <div className="observamos">
          <h4>O que observamos</h4>
          <p>{observado}</p>
        </div>
      )}
      {dica && (
        <div className="dica">
          <h4>Dica</h4>
          <p>{dica}</p>
        </div>
      )}
      <Fontes ids={fontes} />
    </article>
  );
}

export function PainelJoao() {
  const { s, hoje, ir } = useApp();
  const m = momento(s);
  const curto = observamos(s);
  const dica = dicas(s);
  const foco = focoJoao(s);
  const p = prazos(hoje);
  const u = adocao(hoje);

  // O cronograma de cada cliente tem uma entrada só, no cartão do projeto. Aqui ficam as outras evidências.
  const fontesPrazos: FonteId[] = [...(m >= 0 ? (["emails-cliente-a"] as FonteId[]) : []), ...(m >= 3 && envio(s) ? (["email-cliente-b-enviado"] as FonteId[]) : [])];

  return (
    <div className="painel painel-joao">
      <header className="joao-topo">
        <div className="joao-quem">
          <h2>João</h2>
          <p className="joao-cargo">
            {PESSOAS.joao.cargo} · {EMPRESA}
          </p>
          <p className="joao-responsabilidades">
            <span>Responsabilidades:</span> {PESSOAS.joao.responsabilidades} A {PESSOAS.joao.gestora} planeja as implantações e combina os cronogramas com os clientes.
          </p>
        </div>
        <section className="joao-foco" aria-labelledby="foco-titulo">
          <h3 id="foco-titulo">Seu próximo foco</h3>
          <p>{foco.texto}</p>
          {foco.conversa && (
            <button type="button" className="botao" onClick={() => ir("joao", "slack")}>
              {foco.conversa}
            </button>
          )}
        </section>
      </header>

      <div className="grade-2 projetos">
        {projetos(s).map((x) => (
          <CartaoProjeto key={x.cliente} x={x} hoje={hoje} />
        ))}
      </div>

      <div className="grade-2 indicadores">
        <Indicador
          kpi="prazos"
          valor={p.den ? pct(p.num, p.den) : null}
          legenda={`${p.num}/${p.den} etapas concluídas dentro do prazo${p.porCliente.b ? ", nos dois clientes" : ""}`}
          observado={curto.prazos}
          dica={dica.prazos}
          fontes={fontesPrazos}
        />

        <Indicador
          kpi="adocao"
          valor={u.estado === "medido" ? pct(u.atual.num, u.atual.den) : null}
          variacao={u.estado === "medido" && u.variacaoPontos !== null ? pontos(u.variacaoPontos) : null}
          espera={u.estado === "medindo" ? `A primeira medição fecha em ${dataCurta(u.fechaEm)}.` : "A primeira medição fecha 14 dias depois de o Cliente B começar a usar o sistema."}
          legenda={u.estado === "medido" ? `${u.atual.num}/${u.atual.den} usuários habilitados fizeram um pedido de compra real` : ""}
          detalhe={
            u.estado === "medido" ? (
              <>
                <ul className="medicoes" aria-label="Medições de 14 dias no Cliente B">
                  {u.janelas.map((j, i) => (
                    <li key={j.id}>
                      <span className="medicao-rotulo">
                        {i + 1}ª medição · {dataCurta(j.fim)}
                      </span>
                      <span className="medicao-barra" aria-hidden="true">
                        <span className="medicao-cheio" style={{ width: `${j.valor}%` }} />
                        <span className="medicao-meta" style={{ left: `${META_ADOCAO}%` }} />
                      </span>
                      <span className="medicao-valor">
                        {j.num}/{j.den} · {pct(j.num, j.den)}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="indicador-meta">Meta acordada com o Cliente B: {META_ADOCAO}%.</p>
              </>
            ) : null
          }
          observado={curto.adocao}
          dica={dica.adocao}
          fontes={u.estado === "medido" ? ["emails-adocao", "uso-cliente-b"] : []}
        />
      </div>
    </div>
  );
}
