"use client";

import type { ReactNode } from "react";
import { dataCurta, dataLongaMaiuscula, pct, pontos } from "@/lib/datas";
import { dicas, type Dica } from "@/lib/dicas";
import { adocao, prazos } from "@/lib/kpi";
import { CLIENTES, ETAPAS, INICIO_CLIENTE_B, KPIS, META_ADOCAO, PESSOAS, nomeDaEtapa, prazoDaEtapa, type Cliente, type FonteId, type KpiId } from "@/lib/records";
import { fatosClienteA } from "@/lib/fatos";
import { momento } from "@/lib/sessao";
import { focoJoao, observamos, projetos, type Projeto } from "@/lib/textos";
import { Fontes } from "./base";
import { useApp } from "./contexto";

/** As dez etapas do projeto, uma marca por etapa: concluída no prazo, concluída com atraso ou ainda por vir. */
function Etapas({ cliente, hoje }: { cliente: Cliente; hoje: string }) {
  const etapas = ETAPAS.filter((e) => e.cliente === cliente);
  const estado = (e: (typeof etapas)[number]) => (e.realizado > hoje ? "futura" : e.realizado <= prazoDaEtapa(e) ? "ok" : "atraso");
  const feitas = etapas.filter((e) => e.realizado <= hoje).length;
  return (
    <div className="etapas">
      <ol className="etapas-marcas" aria-label={`Etapas do ${CLIENTES[cliente].nome}: ${feitas} de ${etapas.length} concluídas`}>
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
      <p className="etapas-legenda">
        {feitas} de {etapas.length} etapas concluídas
      </p>
    </div>
  );
}

function CartaoProjeto({ x, hoje }: { x: Projeto; hoje: string }) {
  const id = `projeto-${x.cliente}`;
  const comecou = x.cliente === "a" || hoje >= INICIO_CLIENTE_B;
  return (
    <article className="cartao cartao-projeto" aria-labelledby={id}>
      <h3 id={id}>{x.nome}</h3>
      <p className="cartao-situacao">{x.situacao}</p>
      {comecou && (
        <>
          <Etapas cliente={x.cliente} hoje={hoje} />
          {x.etapas && (
            <p className="cartao-linha">
              <strong>
                {x.etapas.num} de {x.etapas.den}
              </strong>{" "}
              etapas com prazo vencido concluídas dentro do prazo.
            </p>
          )}
          {x.proximos.length > 0 && (
            <>
              <h4>Próximos compromissos</h4>
              <ul className="cartao-lista">
                {x.proximos.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </>
          )}
          <Fontes ids={[x.fonte]} />
        </>
      )}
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
  espera?: string;
  detalhe?: ReactNode;
  observado: string | null;
  dica?: Dica;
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
          <strong>{espera}</strong>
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
          <p>{dica.texto}</p>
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
  const comecouB = hoje >= INICIO_CLIENTE_B;

  // Uma lista de fontes por cartão, sem repetição: só o que sustenta o que o cartão diz.
  const fontesPrazos: FonteId[] =
    m >= 3
      ? ["cronograma-a", "cronograma-b", ...(s.rascunho.enviado ? (["email-cliente-b-enviado"] as FonteId[]) : [])]
      : m >= 0
        ? ["cronograma-a", "emails-cliente-a", ...(fatosClienteA(s).origemDoRegistro ? (["evidencia-anexada"] as FonteId[]) : [])]
        : ["cronograma-a"];

  return (
    <div className="painel painel-joao">
      <header className="saudacao">
        <h2>Bom dia, João.</h2>
        <p>
          {PESSOAS.joao.cargo} · {dataLongaMaiuscula(hoje)}
        </p>
      </header>

      <div className="grade-3">
        {projetos(s).map((x) => (
          <CartaoProjeto key={x.cliente} x={x} hoje={hoje} />
        ))}
        <article className="cartao foco" aria-labelledby="foco-titulo">
          <h3 id="foco-titulo">Seu próximo foco</h3>
          <p>{foco.texto}</p>
          {foco.conversa && (
            <button type="button" className="botao" onClick={() => ir("joao", "slack")}>
              {foco.conversa}
            </button>
          )}
        </article>
      </div>

      <div className="grade-2">
        <Indicador
          kpi="prazos"
          valor={p.den ? pct(p.num, p.den) : null}
          legenda={`${p.num} de ${p.den} etapas concluídas dentro do prazo`}
          detalhe={
            <ul className="por-projeto">
              {(["a", "b"] as Cliente[]).map((c) => {
                const f = p.porCliente[c];
                return (
                  <li key={c}>
                    <span>{CLIENTES[c].nome}</span>
                    {f ? (
                      <span>
                        {f.num} de {f.den} · {pct(f.num, f.den)}
                      </span>
                    ) : (
                      <span className="por-projeto-espera">{comecouB ? "Nenhuma etapa venceu ainda." : `Começa em ${dataCurta(INICIO_CLIENTE_B)}.`}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          }
          observado={curto.prazos}
          dica={dica.prazos}
          fontes={fontesPrazos}
        />

        <Indicador
          kpi="adocao"
          valor={u.estado === "medido" ? pct(u.atual.num, u.atual.den) : null}
          variacao={u.estado === "medido" && u.variacaoPontos !== null ? pontos(u.variacaoPontos) : null}
          espera={u.estado === "aguardando" ? "Aguardando início do uso." : u.estado === "medindo" ? `Primeira medição em ${dataCurta(u.fechaEm)}.` : undefined}
          legenda={u.estado === "medido" ? `${u.atual.num} de ${u.atual.den} usuários habilitados realizaram um pedido de compra.` : ""}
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
                        {j.num} de {j.den} · {pct(j.num, j.den)}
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
