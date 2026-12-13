"use client";

import { useEffect, useRef, useState } from "react";
import { dataCurta } from "@/lib/datas";
import { LIMITE_DA_DECISAO, NIVEIS, NIVEL_ATUAL, ORDEM_NIVEIS, TITULO_DA_DECISAO, efeitosDaDecisao, recomendacao } from "@/lib/delegacao";
import { equipe, type JoaoNaEquipe } from "@/lib/equipe";
import { KPIS, NIVEL_ROTULO, PESSOAS, ROTULO_DO_REGISTRO, type Nivel } from "@/lib/records";
import { PASSO_DECISAO, type NivelAtuacao } from "@/lib/sessao";
import { QUINZENA_ABERTA, posicaoDoJoao, referencias, relatorioMaria, type Referencia } from "@/lib/textos";
import { Fontes, Situacao } from "./base";
import { useApp } from "./contexto";
import { TotaisEquipe } from "./Equipe";

const NIVEIS_ORDEM: Nivel[] = ["junior", "pleno", "senior"];

function marca(j: JoaoNaEquipe): { tipo: "ok" | "atencao" | "neutro"; texto: string } {
  if (j.decisaoPendente) return { tipo: "atencao", texto: "Decisão pendente" };
  if (j.categoria === "prontos") return { tipo: "ok", texto: "Ampliação aprovada" };
  return { tipo: "neutro", texto: "Em acompanhamento" };
}

/**
 * A decisão da Maria: três níveis de atuação para a próxima implantação, um deles
 * recomendado. A escolha é dela, pode ser alterada, e não muda o cargo do João.
 */
function Escolhas() {
  const { s, mudar } = useApp();
  const r = recomendacao(s);
  const efeito = efeitosDaDecisao(s);
  const [escolha, setEscolha] = useState<NivelAtuacao>(s.decisao?.escolha ?? r?.nivel ?? "junior");
  const [alterando, setAlterando] = useState(false);
  if (!r) return null;

  if (efeito && !alterando) {
    return (
      <div className="decisao-registro" role="status">
        <p>
          <strong>Decisão registrada. {efeito.titulo}</strong>
        </p>
        <dl className="fatos">
          <div>
            <dt>Mensagem ao João no Slack</dt>
            <dd>{efeito.paraJoao}</dd>
          </div>
          <div>
            <dt>Seu acompanhamento</dt>
            <dd>{efeito.acompanhamento}</dd>
          </div>
        </dl>
        <p className="nota">{LIMITE_DA_DECISAO}</p>
        <button
          type="button"
          className="botao"
          onClick={() => {
            setEscolha(efeito.escolha);
            setAlterando(true);
          }}
        >
          Alterar decisão
        </button>
      </div>
    );
  }

  return (
    <fieldset className="escolhas">
      <legend>{TITULO_DA_DECISAO}</legend>
      <p className="nota">{NIVEL_ATUAL}</p>
      {ORDEM_NIVEIS.map((n) => (
        <label key={n} className="escolha">
          <input type="radio" name="nivel-de-atuacao" value={n} checked={escolha === n} onChange={() => setEscolha(n)} />
          <span>
            <strong>{NIVEIS[n].rotulo}</strong>
            {n === r.nivel && <span className="etiqueta">Recomendado</span>}
            <span className="escolha-detalhe">{NIVEIS[n].descricao}</span>
          </span>
        </label>
      ))}
      <div className="linha-botoes">
        <button
          type="button"
          className="botao botao-principal"
          onClick={() => {
            mudar((x) => ({ ...x, decisao: { escolha, em: Date.now() } }));
            setAlterando(false);
          }}
        >
          {alterando ? "Registrar nova decisão" : "Registrar decisão"}
        </button>
        {alterando && (
          <button type="button" className="botao" onClick={() => setAlterando(false)}>
            Cancelar
          </button>
        )}
      </div>
      <p className="nota">A decisão é sua. {LIMITE_DA_DECISAO}</p>
    </fieldset>
  );
}

function alcancou(r: Referencia, n: Nivel): string {
  if (r.valor === null) return "Aguardando medição";
  return r.valor >= KPIS[r.kpi].metas[n] ? "Alcançada" : "Não alcançada";
}

/** Uma seção só, recolhida: os resultados disponíveis na data, as três referências de cada indicador e o comportamento observado. */
function Senioridade() {
  const { s } = useApp();
  const linhas = referencias(s);
  const pos = posicaoDoJoao(s);
  return (
    <details className="relatorio-detalhes senioridade">
      <summary>Desempenho e referências por senioridade</summary>
      <p className="nota">Visível só para a gestão. Valores ilustrativos. Os indicadores informam a decisão; não mudam o cargo nem definem a prontidão sozinhos.</p>
      <p className="posicao">
        {pos.cargo}
        {pos.proxima && <> {pos.proxima}</>}
      </p>
      {linhas.map((l) => (
        <section key={l.kpi} className="referencia" aria-label={l.nome}>
          <h5>{l.nome}</h5>
          <p className="referencia-resultado">
            <span>Resultado:</span> {l.resultado ?? "Aguardando medição"}
            {l.alcanca && l.alcanca !== "abaixo" && <Situacao tipo="ok">Alcança a referência de {NIVEL_ROTULO[l.alcanca]}</Situacao>}
            {l.alcanca === "abaixo" && <Situacao tipo="atencao">Abaixo da referência de {NIVEL_ROTULO.junior}</Situacao>}
          </p>
          <div className="tabela-rolagem">
            <table className="tabela escada">
              <thead>
                <tr>
                  <th scope="col">Nível</th>
                  <th scope="col">Referência</th>
                  <th scope="col">Resultado do João</th>
                  <th scope="col">Comportamento esperado</th>
                </tr>
              </thead>
              <tbody>
                {NIVEIS_ORDEM.map((n) => (
                  <tr key={n} className={n === PESSOAS.joao.nivel ? "escada-atual" : undefined}>
                    <th scope="row">
                      {NIVEL_ROTULO[n]}
                      {n === PESSOAS.joao.nivel && <span className="escada-voce"> (cargo do João)</span>}
                    </th>
                    <td data-rotulo="Referência">{KPIS[l.kpi].metas[n]}%</td>
                    <td data-rotulo="Resultado do João">{alcancou(l, n)}</td>
                    <td data-rotulo="Esperado">{KPIS[l.kpi].comportamentos[n]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="referencia-observado">
            <span>Comportamento observado:</span>{" "}
            {l.observado ? (
              <>
                {l.observado.texto} <Situacao tipo="neutro">Referência de {NIVEL_ROTULO[l.observado.nivel]}</Situacao>
              </>
            ) : (
              "Evidência insuficiente até aqui."
            )}
          </p>
        </section>
      ))}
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

      <section className="recomendacao" aria-label={rel.titulo}>
        <h4>{rel.titulo}</h4>
        <p className="decisao-proposta">{rel.acao}</p>

        <h4>Por quê</h4>
        <ul className="observacoes">
          {rel.porQue.map((p, i) => (
            <li key={i}>
              <p>{p.texto}</p>
              {p.registro && <p className="registro-rotulo">{ROTULO_DO_REGISTRO}</p>}
              <Fontes ids={p.fontes} rotulo="Evidências" />
            </li>
          ))}
        </ul>

        {rel.contexto && (
          <aside className="contexto">
            <h4>Contexto fora do controle do João</h4>
            <p>{rel.contexto.texto}</p>
            <Fontes ids={[rel.contexto.fonte]} rotulo="Evidência" />
          </aside>
        )}

        {rel.temDecisao && <Escolhas />}
      </section>

      <Senioridade />
    </article>
  );
}

export function PainelMaria() {
  const { s, relatorioAberto, verRelatorio } = useApp();
  const v = equipe(s);
  const aberto = relatorioAberto ?? s.passo === PASSO_DECISAO;
  const alvo = useRef<HTMLDivElement>(null);
  const rolar = useRef(false);
  const j = v.joao;
  const m = marca(j);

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
            {v.pessoas} colaboradores · situação em {dataCurta(v.ate)}
          </p>
        </header>

        <TotaisEquipe v={v} />

        {v.quinzenaAberta && <p className="aviso">{QUINZENA_ABERTA}</p>}

        <ul className="equipe-lista">
          <li className={j.decisaoPendente ? "membro membro-decisao" : "membro"}>
            <div className="membro-quem">
              <p className="membro-nome">João</p>
              <Situacao tipo={m.tipo}>{m.texto}</Situacao>
            </div>
            <div className="membro-situacao">
              <p>{j.situacao}</p>
              {j.usaRegistro && <p className="registro-rotulo">{ROTULO_DO_REGISTRO}</p>}
            </div>
            <p className="membro-acao">
              <span>Ação:</span> {j.acao}
            </p>
            <button
              type="button"
              className={j.decisaoPendente && !aberto ? "botao botao-principal" : "botao"}
              aria-expanded={aberto}
              onClick={() => {
                rolar.current = !aberto;
                verRelatorio(!aberto);
              }}
            >
              {aberto ? "Fechar detalhes" : "Ver detalhes"}
            </button>
          </li>
          <li className="membro membro-demais">
            <div className="membro-quem">
              <p className="membro-nome">Demais {v.pessoas - 1} colaboradores</p>
            </div>
            <p className="membro-situacao">Aparecem só nos totais acima. A demonstração acompanha o caso do João.</p>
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
