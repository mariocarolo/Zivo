"use client";

import { useEffect, useRef, useState } from "react";
import { dataCurta } from "@/lib/datas";
import { LIMITE_DA_DELEGACAO, NIVEIS, efeitosDaDecisao, recomendacao } from "@/lib/delegacao";
import { ROTULO_CATEGORIA, equipe, type Categoria, type Membro } from "@/lib/equipe";
import { KPIS, NIVEL_ROTULO, PESSOAS, type KpiId, type Nivel } from "@/lib/records";
import { PASSO_DECISAO, baseDaDecisao, decisaoDesatualizada, decisaoVigente, type DecisaoMaria, type NivelDelegacao } from "@/lib/sessao";
import { relatorioMaria, type LinhaRelatorio } from "@/lib/textos";
import { Fonte, Fontes, Situacao } from "./base";
import { useApp } from "./contexto";

const NIVEIS_ORDEM: Nivel[] = ["junior", "pleno", "senior"];
const KPIS_ORDEM: KpiId[] = ["prazos", "aceite", "adocao"];
const ORDEM_DELEGACAO: NivelDelegacao[] = ["autonomia", "pauta_previa", "conjunta"];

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

function total(n: number, c: Categoria) {
  return `${n} ${n === 1 ? ROTULO_CATEGORIA[c].um : ROTULO_CATEGORIA[c].varios}`;
}

/** A decisão de delegação: recomendação, escolhas e o que muda depois. */
function Escolhas() {
  const { s, mudar } = useApp();
  const r = recomendacao(s);
  const vigente = decisaoVigente(s);
  const desatualizada = decisaoDesatualizada(s);
  const efeito = efeitosDaDecisao(s);
  const [escolha, setEscolha] = useState<DecisaoMaria["escolha"]>(desatualizada && s.decisao ? s.decisao.escolha : r.nivel);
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
            <dt>{vigente.escolha === "nao_delegar" ? "Próximo passo" : "Seu acompanhamento"}</dt>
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
      {ORDEM_DELEGACAO.map((n) => (
        <label key={n} className="escolha">
          <input type="radio" name="delegacao" checked={escolha === n} onChange={() => setEscolha(n)} />
          <span>
            <strong>{NIVEIS[n].curto}</strong>
            {n === r.nivel && <span className="etiqueta">Recomendado</span>}
          </span>
        </label>
      ))}
      <label className="escolha">
        <input type="radio" name="delegacao" checked={escolha === "nao_delegar"} onChange={() => setEscolha("nao_delegar")} />
        <span>
          <strong>Não delegar agora</strong>
        </span>
      </label>
      {escolha === "nao_delegar" && <p className="nota">{r.seNaoDelegar}</p>}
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
      <p className="nota">A decisão é sua. O agente reúne os registros e não delega, promove nem altera remuneração. {LIMITE_DA_DELEGACAO}</p>
    </fieldset>
  );
}

function Linha({ linha }: { linha: LinhaRelatorio }) {
  const [recente, ...anteriores] = linha.observacoes;
  return (
    <section className="relatorio-linha" aria-label={linha.nome}>
      <div className="relatorio-resultado">
        <h5>{linha.nome}</h5>
        <p className="fracao">
          <span className="fracao-numero">{linha.resultado}</span>
          {linha.percentual && <span className="fracao-pct">{linha.percentual}</span>}
        </p>
        <p className="nota">{linha.denominador}</p>
        {linha.amostra && <p className="nota">{linha.amostra}</p>}
      </div>
      <div className="relatorio-comportamento">
        {recente ? (
          <ul className="observacoes">
            <li>
              <p>{recente.texto}</p>
              <Fontes ids={recente.fontes} />
            </li>
          </ul>
        ) : (
          <p className="nota">Nenhum comportamento registrado ainda.</p>
        )}
        {anteriores.length > 0 && (
          <details className="antes-depois">
            <summary>Histórico ({anteriores.length})</summary>
            <ul className="observacoes">
              {anteriores.map((o) => (
                <li key={o.id}>
                  <p>{o.texto}</p>
                  <Fontes ids={o.fontes} />
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </section>
  );
}

function Senioridade({ linhas }: { linhas: LinhaRelatorio[] }) {
  return (
    <details className="senioridade">
      <summary>Referências internas por senioridade</summary>
      <p className="nota">Visível só para a gestão. O João não vê estas tabelas nem a posição dele frente a elas. Valores ilustrativos.</p>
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
          <h3 id="relatorio-titulo">Relatório do João</h3>
          <p className="nota">
            {PESSOAS.joao.cargo} · situação em {dataCurta(rel.ate)} · valores ilustrativos
          </p>
        </div>
        <button type="button" className="botao botao-quieto" onClick={aoFechar}>
          Fechar relatório
        </button>
      </header>

      <section className="recomendacao" aria-label="Recomendação">
        <h4>{rel.temDecisao ? "Recomendação do agente" : "Ação recomendada"}</h4>
        <p className="decisao-proposta">{rel.acao}</p>

        <div className="recomendacao-colunas">
          <div>
            <h4>Por quê</h4>
            <ul className="observacoes">
              {rel.porQue.map((p, i) => (
                <li key={i}>
                  <p>{p.texto}</p>
                  <Fontes ids={p.fontes} />
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>O que ainda é incerto</h4>
            <ul className="lista-simples incertezas">
              {rel.incertezas.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        </div>

        {rel.temDecisao ? <Escolhas key={baseDaDecisao(s)} /> : <p className="nota">Nenhuma decisão é pedida a você agora.</p>}
      </section>

      <details className="relatorio-detalhes">
        <summary>Indicadores, comportamentos observados e histórico</summary>
        {rel.linhas.map((l) => (
          <Linha key={l.kpi} linha={l} />
        ))}
        {rel.contexto && (
          <aside className="contexto">
            <h5>Contexto fora do controle do João</h5>
            <p>{rel.contexto.texto}</p>
            <Fontes ids={[rel.contexto.fonte]} rotulo="Fonte" />
          </aside>
        )}
        <Senioridade linhas={rel.linhas} />
      </details>

      <p className="nota painel-rodape">
        O que não chega a você: os rascunhos do João, as observações de tom que o agente faz a ele e o conteúdo de registros pessoais que ele anexa. Desses registros você
        recebe só um resumo.
      </p>
    </article>
  );
}

function LinhaEquipe({ m, aoAbrir, aberto }: { m: Membro; aoAbrir?: () => void; aberto?: boolean }) {
  return (
    <li className={`membro membro-${m.categoria}`}>
      <div className="membro-quem">
        <p className="membro-nome">{m.nome}</p>
        <Situacao tipo={MARCA[m.categoria].tipo}>{MARCA[m.categoria].texto}</Situacao>
      </div>
      <p className="membro-situacao">{m.situacao}</p>
      <p className="membro-acao">
        {m.categoria !== "sem_intervencao" && (
          <>
            <span>Ação:</span> {m.acao}
          </>
        )}
      </p>
      {aoAbrir ? (
        <button type="button" className={m.categoria === "decisao" && !aberto ? "botao botao-principal" : "botao"} aria-expanded={!!aberto} onClick={aoAbrir}>
          {aberto ? "Relatório aberto" : m.categoria === "decisao" ? m.acao : "Abrir relatório"}
        </button>
      ) : (
        <span className="membro-exemplo">Exemplo fictício, sem relatório nesta demonstração</span>
      )}
    </li>
  );
}

export function PainelMaria() {
  const { s, relatorioAberto, verRelatorio } = useApp();
  const v = equipe(s);
  const aberto = relatorioAberto ?? s.passo === PASSO_DECISAO;
  const alvo = useRef<HTMLDivElement>(null);
  const rolar = useRef(false);
  const destaque = v.membros.filter((m) => m.categoria !== "sem_intervencao" || m.id === "joao");
  const demais = v.membros.filter((m) => !destaque.includes(m));

  useEffect(() => {
    if (aberto && rolar.current) alvo.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    rolar.current = false;
  }, [aberto]);

  return (
    <div className={aberto ? "painel painel-maria com-relatorio" : "painel painel-maria"}>
      <section className="equipe" aria-labelledby="equipe-titulo">
        <header className="painel-topo">
          <h2 id="equipe-titulo">Minha equipe</h2>
          <p>
            <span className="privado">Privado da Maria</span> Quem precisa da minha atenção e qual decisão preciso tomar? Situação em {dataCurta(v.ate)}.
          </p>
        </header>

        <ul className="equipe-totais" aria-label="Resumo da equipe">
          <li>
            <strong>{v.membros.length}</strong> colaboradores
          </li>
          {(["decisao", "acompanhamento", "sem_intervencao"] as Categoria[]).map((c) => (
            <li key={c} className={c === "decisao" && v.totais[c] === 0 ? undefined : `total-${c}`}>
              <strong>{v.totais[c]}</strong> {total(v.totais[c], c).replace(/^\d+ /, "")}
            </li>
          ))}
        </ul>

        {v.quinzenaAberta && (
          <p className="aviso">
            A quinzena ainda está aberta. O agente está conferindo com o João os registros de um evento desta semana e só traz o resumo a você quando ela fecha. O que ele
            anexar muda o que você vai ler.
          </p>
        )}

        <ul className="equipe-lista">
          {destaque.map((m) =>
            m.id === "joao" ? (
              <LinhaEquipe
                key={m.id}
                m={m}
                aberto={aberto}
                aoAbrir={() => {
                  rolar.current = !aberto;
                  verRelatorio(!aberto);
                }}
              />
            ) : (
              <LinhaEquipe key={m.id} m={m} />
            ),
          )}
        </ul>

        {demais.length > 0 && (
          <details className="equipe-demais">
            <summary>
              Demais {demais.length} colaboradores: nenhuma intervenção necessária neste momento
            </summary>
            <p className="nota">{demais.map((m) => m.nome).join(", ")}. Colaboradores fictícios, sem relatório nesta demonstração.</p>
          </details>
        )}
      </section>

      {aberto && (
        <div ref={alvo} className="relatorio-area">
          <RelatorioJoao aoFechar={() => verRelatorio(false)} />
        </div>
      )}
    </div>
  );
}
