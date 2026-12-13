"use client";

import { useEffect, useRef, useState } from "react";
import { dataCurta } from "@/lib/datas";
import { LIMITE_DA_DECISAO, NIVEIS, NIVEL_ATUAL_PARA_MARIA, ORDEM_NIVEIS, efeitosDaDecisao, recomendacao } from "@/lib/delegacao";
import { ROTULO_CATEGORIA, SEM_INTERVENCAO, equipe, type Categoria } from "@/lib/equipe";
import { ROTULO_DO_REGISTRO } from "@/lib/fatos";
import { KPIS, KPIS_ORDEM, NIVEL_ROTULO, PESSOAS, type Nivel } from "@/lib/records";
import { PASSO_DECISAO, baseDaDecisao, decisaoDesatualizada, decisaoVigente, type NivelAutonomia } from "@/lib/sessao";
import { QUINZENA_ABERTA, relatorioMaria, type LinhaRelatorio } from "@/lib/textos";
import { Fontes, Situacao } from "./base";
import { useApp } from "./contexto";

const NIVEIS_ORDEM: Nivel[] = ["junior", "pleno", "senior"];

const ROTULO: Record<LinhaRelatorio["situacao"], { tipo: "ok" | "atencao" | "neutro"; texto: string }> = {
  abaixo: { tipo: "atencao", texto: "Abaixo da referência de pleno" },
  na_referencia: { tipo: "ok", texto: "Na referência de pleno" },
  sem_medida: { tipo: "neutro", texto: "Sem medição ainda" },
};

const MARCA: Record<Categoria, { tipo: "ok" | "atencao" | "neutro"; texto: string }> = {
  decisao: { tipo: "atencao", texto: "Decisão pendente" },
  acompanhamento: { tipo: "neutro", texto: "Em acompanhamento" },
  sem_intervencao: { tipo: "ok", texto: "Sem intervenção" },
};

/** A decisão de autonomia: quatro opções, uma recomendada, e o que muda depois. A decisão é da Maria. */
function Escolhas() {
  const { s, mudar } = useApp();
  const r = recomendacao(s);
  const vigente = decisaoVigente(s);
  const desatualizada = decisaoDesatualizada(s);
  const efeito = efeitosDaDecisao(s);
  const [escolha, setEscolha] = useState<NivelAutonomia>(desatualizada && s.decisao ? s.decisao.escolha : r.nivel);
  const [revendo, setRevendo] = useState(false);

  const registrar = () => {
    mudar((x) => ({ ...x, decisao: { escolha, base: baseDaDecisao(x), em: Date.now() } }));
    setRevendo(false);
  };

  if (vigente && efeito && !revendo) {
    return (
      <div className="decisao-registro" role="status">
        <p>
          <strong>{efeito.titulo}</strong>
        </p>
        <dl className="fatos">
          <div>
            <dt>O João foi avisado no Slack</dt>
            <dd>{efeito.paraJoao}</dd>
          </div>
          <div>
            <dt>{vigente.escolha === "manter" ? "Próximo passo" : "Seu acompanhamento"}</dt>
            <dd>{efeito.acompanhamento}</dd>
          </div>
        </dl>
        <button
          type="button"
          className="botao botao-quieto"
          onClick={() => {
            setEscolha(vigente.escolha);
            setRevendo(true);
          }}
        >
          Rever decisão
        </button>
      </div>
    );
  }

  return (
    <fieldset className="escolhas">
      <legend>Sua decisão</legend>
      {desatualizada && (
        <p className="aviso" role="status">
          As evidências mudaram depois da sua decisão anterior. A recomendação foi recalculada e a decisão precisa ser reconfirmada. Enquanto isso, nada foi comunicado ao João.
        </p>
      )}
      <p className="nota">{NIVEL_ATUAL_PARA_MARIA}</p>
      {ORDEM_NIVEIS.map((n) => (
        <label key={n} className="escolha">
          <input type="radio" name="autonomia" checked={escolha === n} onChange={() => setEscolha(n)} />
          <span>
            <strong>{NIVEIS[n].curto}.</strong>
            {n === r.nivel && <span className="etiqueta">Recomendado</span>}
            {escolha === n && <span className="escolha-detalhe">{n === "manter" ? r.seManter : NIVEIS[n].detalhe}</span>}
          </span>
        </label>
      ))}
      <div className="linha-botoes">
        <button type="button" className="botao botao-principal" onClick={registrar}>
          {desatualizada ? "Reconfirmar decisão" : escolha === r.nivel ? "Aceitar a recomendação" : "Registrar decisão"}
        </button>
        {revendo && (
          <button type="button" className="botao" onClick={() => setRevendo(false)}>
            Cancelar
          </button>
        )}
      </div>
      <p className="nota">A decisão é sua. {LIMITE_DA_DECISAO}</p>
    </fieldset>
  );
}

function Linha({ linha }: { linha: LinhaRelatorio }) {
  return (
    <section className="relatorio-linha" aria-label={linha.nome}>
      <div className="relatorio-resultado">
        <h5>{linha.nome}</h5>
        <p className="fracao">
          <span className="fracao-numero">{linha.resultado}</span>
          {linha.percentual && <span className="fracao-pct">{linha.percentual}</span>}
          {linha.variacao && <span className="fracao-pct">{linha.variacao}</span>}
        </p>
        <p className="nota">{linha.denominador}</p>
      </div>
      <div className="relatorio-comportamento">
        {linha.observacoes.length ? (
          <ul className="observacoes">
            {linha.observacoes.map((o) => (
              <li key={o.id}>
                <p>{o.texto}</p>
                <Fontes ids={o.fontes} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="nota">Nenhum comportamento registrado ainda.</p>
        )}
      </div>
    </section>
  );
}

function Senioridade({ linhas }: { linhas: LinhaRelatorio[] }) {
  return (
    <details className="relatorio-detalhes senioridade">
      <summary>Referências internas por senioridade</summary>
      <p className="nota">Visível só para a gestão. Valores ilustrativos.</p>
      {KPIS_ORDEM.map((k) => {
        const def = KPIS[k];
        const linha = linhas.find((l) => l.kpi === k)!;
        return (
          <div key={k} className="tabela-rolagem">
            <table className="tabela escada">
              <caption>
                {def.nome} <Situacao tipo={ROTULO[linha.situacao].tipo}>{ROTULO[linha.situacao].texto}</Situacao>
              </caption>
              <thead>
                <tr>
                  <th scope="col">Nível</th>
                  <th scope="col">Referência</th>
                  <th scope="col">Comportamento esperado</th>
                </tr>
              </thead>
              <tbody>
                {NIVEIS_ORDEM.map((n) => (
                  <tr key={n} className={n === PESSOAS.joao.nivel ? "escada-atual" : undefined}>
                    <th scope="row">
                      {NIVEL_ROTULO[n]}
                      {n === PESSOAS.joao.nivel && <span className="escada-voce"> (nível do João)</span>}
                    </th>
                    <td data-rotulo="Referência">{def.metas[n]}%</td>
                    <td data-rotulo="Esperado">{def.comportamentos[n]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </details>
  );
}

function RelatorioJoao({ aoFechar }: { aoFechar: () => void }) {
  const { s } = useApp();
  const rel = relatorioMaria(s);
  return (
    <article className="relatorio" aria-labelledby="relatorio-titulo">
      <header className="relatorio-topo">
        <div>
          <h3 id="relatorio-titulo">João</h3>
          <p className="nota">
            {PESSOAS.joao.cargo} · situação em {dataCurta(rel.ate)}
          </p>
        </div>
        <button type="button" className="botao botao-quieto" onClick={aoFechar}>
          Fechar
        </button>
      </header>

      <section className="recomendacao" aria-label="Recomendação">
        <h4>{rel.temDecisao ? "Recomendação" : "Ação recomendada"}</h4>
        <p className="decisao-proposta">{rel.acao}</p>

        <div className="recomendacao-colunas">
          <div>
            <h4>Por quê</h4>
            <ul className="observacoes">
              {rel.porQue.map((p, i) => (
                <li key={i}>
                  <p>{p.texto}</p>
                  {i === 0 && rel.registroDoColaborador && <p className="nota">{ROTULO_DO_REGISTRO}</p>}
                  <Fontes ids={p.fontes} />
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>{!rel.temDecisao ? "O que ainda é incerto" : rel.incertezas.length > 1 ? "Pontos de atenção" : "Ponto de atenção"}</h4>
            <ul className="lista-simples incertezas">
              {rel.incertezas.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        </div>

        {rel.temDecisao && <Escolhas key={baseDaDecisao(s)} />}
      </section>

      <details className="relatorio-detalhes">
        <summary>Indicadores e comportamentos observados</summary>
        {rel.linhas.map((l) => (
          <Linha key={l.kpi} linha={l} />
        ))}
        {rel.contexto && (
          <aside className="contexto">
            <h5>Contexto fora do controle do João</h5>
            <p>{rel.contexto.texto}</p>
            <Fontes ids={[rel.contexto.fonte]} />
          </aside>
        )}
      </details>
      <Senioridade linhas={rel.linhas} />
    </article>
  );
}

export function PainelMaria() {
  const { s, relatorioAberto, verRelatorio } = useApp();
  const v = equipe(s);
  const rel = relatorioMaria(s);
  const aberto = relatorioAberto ?? s.passo === PASSO_DECISAO;
  const alvo = useRef<HTMLDivElement>(null);
  const rolar = useRef(false);
  const j = v.joao;

  useEffect(() => {
    if (aberto && rolar.current) alvo.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    rolar.current = false;
  }, [aberto]);

  return (
    <div className={aberto ? "painel painel-maria com-relatorio" : "painel painel-maria"}>
      <section className="equipe" aria-labelledby="equipe-titulo">
        <header className="painel-topo">
          <h2 id="equipe-titulo">Minha equipe</h2>
          <p>Situação em {dataCurta(v.ate)}</p>
        </header>

        <ul className="equipe-totais" aria-label="Resumo da equipe">
          <li>
            <strong>{v.pessoas}</strong> colaboradores
          </li>
          {(["decisao", "acompanhamento", "sem_intervencao"] as Categoria[])
            .filter((c) => v.totais[c] > 0)
            .map((c) => (
              <li key={c} className={`total-${c}`}>
                <strong>{v.totais[c]}</strong> {v.totais[c] === 1 ? ROTULO_CATEGORIA[c].um : ROTULO_CATEGORIA[c].varios}
              </li>
            ))}
        </ul>

        {v.quinzenaAberta && <p className="aviso">{QUINZENA_ABERTA}</p>}

        <ul className="equipe-lista">
          <li className={`membro membro-${j.categoria}`}>
            <div className="membro-quem">
              <p className="membro-nome">{j.nome}</p>
              <Situacao tipo={MARCA[j.categoria].tipo}>{MARCA[j.categoria].texto}</Situacao>
            </div>
            <div className="membro-situacao">
              <p>{j.situacao}</p>
              {rel.registroDoColaborador && <p className="nota">{ROTULO_DO_REGISTRO}</p>}
            </div>
            <p className="membro-acao">
              <span>Ação:</span> {j.acao}
            </p>
            <button
              type="button"
              className={j.categoria === "decisao" && !aberto ? "botao botao-principal" : "botao"}
              aria-expanded={aberto}
              onClick={() => {
                rolar.current = !aberto;
                verRelatorio(!aberto);
              }}
            >
              {aberto ? "Fechar detalhes" : j.categoria === "decisao" ? "Avaliar agora" : "Ver detalhes"}
            </button>
          </li>
          <li className="membro membro-sem_intervencao membro-demais">
            <div className="membro-quem">
              <p className="membro-nome">Demais {v.demais} colaboradores</p>
            </div>
            <p className="membro-situacao">{SEM_INTERVENCAO}</p>
          </li>
        </ul>
      </section>

      {aberto && (
        <div ref={alvo} className="relatorio-area">
          <RelatorioJoao aoFechar={() => verRelatorio(false)} />
        </div>
      )}
    </div>
  );
}
