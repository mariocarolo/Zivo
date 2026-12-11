"use client";

import { dataCurta } from "@/lib/datas";
import { PESSOAS } from "@/lib/records";
import { ULTIMO_PASSO } from "@/lib/sessao";
import { QUINZENAS, decisao, medidasPiloto, quinzenasDisponiveis, relatorio, type LinhaRelatorio } from "@/lib/textos";
import { Fonte, Fontes, Situacao } from "./base";
import { useApp } from "./contexto";

const ROTULO: Record<LinhaRelatorio["situacao"], { tipo: "ok" | "atencao" | "neutro"; texto: string }> = {
  abaixo: { tipo: "atencao", texto: "Abaixo da referência" },
  na_referencia: { tipo: "ok", texto: "Na referência" },
  sem_medida: { tipo: "neutro", texto: "Sem medição ainda" },
};

function Linha({ linha }: { linha: LinhaRelatorio }) {
  const r = ROTULO[linha.situacao];
  return (
    <section className="relatorio-linha" aria-label={linha.nome}>
      <div className="relatorio-resultado">
        <h4>{linha.nome}</h4>
        <p className="fracao">
          <span className="fracao-numero">{linha.resultado}</span>
          {linha.percentual && <span className="fracao-pct">{linha.percentual}</span>}
        </p>
        <p>
          <Situacao tipo={r.tipo}>{r.texto}</Situacao>
        </p>
        <p className="nota">{linha.denominador}</p>
        <p className="nota">{linha.referencia}</p>
      </div>
      <div className="relatorio-comportamento">
        <h5>Comportamento observado na quinzena</h5>
        {linha.observacoes.length ? (
          <ul className="observacoes">
            {linha.observacoes.map((o) => (
              <li key={o.id}>
                <p>{o.texto}</p>
                {o.citacao && (
                  <blockquote>
                    {o.citacao}
                    <footer>Trecho do registro que o João anexou, citado pelo modelo</footer>
                  </blockquote>
                )}
                <Fontes ids={o.fontes} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="nota">{linha.semNovidade ?? "Nada a observar nesta quinzena."}</p>
        )}
      </div>
    </section>
  );
}

function BlocoDecisao() {
  const { s, mudar } = useApp();
  const d = decisao(s);
  const m = medidasPiloto(s);
  const decidir = (delegou: boolean) => mudar((x) => ({ ...x, decisao: { delegou, em: Date.now() } }));

  return (
    <>
      <section className="decisao" aria-labelledby="decisao-titulo">
        <h3 id="decisao-titulo">Sua decisão: o que delegar ao João</h3>
        <p className="decisao-proposta">{d.proposta}</p>
        <h4>O que os registros mostram</h4>
        <ul className="observacoes">
          {d.porQue.map((p, i) => (
            <li key={i}>
              <p>{p.texto}</p>
              <Fontes ids={p.fontes} />
            </li>
          ))}
        </ul>
        <h4>O que continua com você</h4>
        <p>{d.revisao}</p>
        {d.atencao && <p>{d.atencao}</p>}
        <p className="nota">{d.limite}</p>

        {s.decisao ? (
          <div className="decisao-registro" role="status">
            <p>
              <strong>{s.decisao.delegou ? "Você delegou a reunião inicial ao João." : "Você decidiu não delegar agora."}</strong>{" "}
              {s.decisao.delegou
                ? "O João foi avisado no Slack. O agente acompanha o plano que sair da reunião e traz o resultado no relatório seguinte."
                : "Nada muda para o João. O agente volta ao assunto na próxima entrega comparável."}
            </p>
            <button type="button" className="botao botao-quieto" onClick={() => mudar((x) => ({ ...x, decisao: null }))}>
              Rever decisão
            </button>
          </div>
        ) : (
          <div className="linha-botoes">
            <button type="button" className="botao botao-principal" onClick={() => decidir(true)}>
              Delegar a reunião inicial ao João
            </button>
            <button type="button" className="botao" onClick={() => decidir(false)}>
              Não delegar agora
            </button>
          </div>
        )}
        <p className="nota">A decisão é sua. O agente reúne os registros e não delega, promove nem altera remuneração.</p>
      </section>

      <section className="piloto" aria-labelledby="piloto-titulo">
        <h3 id="piloto-titulo">Como um piloto mediria este caso</h3>
        <dl className="fatos">
          <div>
            <dt>Tempo até o feedback útil</dt>
            <dd>{m.tempo}</dd>
          </div>
          <div>
            <dt>Aplicou na entrega comparável seguinte?</dt>
            <dd>{m.aplicou}</dd>
          </div>
        </dl>
        <p className="nota">
          Em um piloto, as duas medidas seriam acompanhadas para toda a equipe e comparadas com o ciclo atual. Um caso só, como este, mostra o mecanismo e não prova o
          efeito.
        </p>
      </section>
    </>
  );
}

export function PainelMaria() {
  const { s, quinzena, verQuinzena } = useApp();
  const disponiveis = quinzenasDisponiveis(s.passo);
  const q = quinzena && disponiveis.includes(quinzena) ? quinzena : disponiveis[disponiveis.length - 1];
  const rel = relatorio(q, s);
  const proxima = QUINZENAS.find((x) => !disponiveis.includes(x.q));
  const aberta = s.passo === 0;

  return (
    <div className="painel">
      <header className="painel-topo">
        <h2>Relatório quinzenal sobre o João</h2>
        <p>
          <span className="privado">Privado da Maria. O João não vê esta tela.</span> A cada 15 dias você recebe um relatório como este para cada uma das{" "}
          {PESSOAS.maria.diretos} pessoas da equipe. A demonstração mostra o do João. <Fonte id="rh-joao" rotulo="Cadastro no sistema de RH" />
        </p>
      </header>

      <nav className="quinzenas" aria-label="Relatórios recebidos">
        {disponiveis.map((n) => {
          const per = QUINZENAS[n - 1];
          return (
            <button key={n} type="button" className={n === q ? "quinzena quinzena-atual" : "quinzena"} aria-pressed={n === q} onClick={() => verQuinzena(n)}>
              {dataCurta(per.inicio)} a {dataCurta(per.fim)}
            </button>
          );
        })}
      </nav>

      {aberta && proxima && (
        <p className="aviso">
          A quinzena de {dataCurta(proxima.inicio)} a {dataCurta(proxima.fim)} ainda está aberta. O relatório sobre o teste da Aurora chega no próximo evento. O que o João
          anexar na conversa com o agente muda o texto que você vai receber.
        </p>
      )}

      <article className="relatorio" aria-labelledby="relatorio-titulo">
        <h3 id="relatorio-titulo">Quinzena de {rel.periodo}</h3>
        <p className="nota">Resultados acumulados até {dataCurta(QUINZENAS[q - 1].fim)}. Valores ilustrativos.</p>
        {rel.linhas.map((l) => (
          <Linha key={l.kpi} linha={l} />
        ))}
        {rel.contexto && (
          <aside className="contexto">
            <h4>Contexto, sem ação pedida a você</h4>
            <p>{rel.contexto.texto}</p>
            <Fontes ids={[rel.contexto.fonte]} rotulo="Fonte" />
          </aside>
        )}
      </article>

      {rel.temDecisao && s.passo === ULTIMO_PASSO && <BlocoDecisao />}

      <p className="nota painel-rodape">
        O que não chega a você: os rascunhos do João, as observações de tom que o agente faz a ele e os registros anexados que não mudaram a leitura do caso.
      </p>
    </div>
  );
}
