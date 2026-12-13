"use client";

import type { ReactNode } from "react";
import { dataLongaMaiuscula } from "@/lib/datas";
import { LIMITE_DA_DECISAO, efeitosDaDecisao } from "@/lib/delegacao";
import { DICA_NA_CONVERSA, dicas } from "@/lib/dicas";
import { ROTULO_CATEGORIA, equipe, type Categoria } from "@/lib/equipe";
import { ROTULO_DO_REGISTRO, fatosClienteA, orientacao, resumoParaMaria } from "@/lib/fatos";
import { EMPRESA, SUGESTAO_CLIENTE_B } from "@/lib/records";
import { PASSOS, PASSO_CLIENTE_B, leituraCasoA, podeAnexar, podeEscrever, rascunhoInicial, type Sessao } from "@/lib/sessao";
import { CONVERSA, PERGUNTA_CLIENTE_A, QUINZENA_ABERTA, SEM_RELACAO_COM_EMAIL, TESTE_CONTINUA, emailAoBruno, feedbackClienteA, resumoDaDecisao } from "@/lib/textos";
import { Fonte } from "./base";
import { useApp } from "./contexto";
import { EditorEmail } from "./EditorEmail";
import { AnexarEvidencia, AnexoDoJoao, RespostaDoAgente } from "./Evidencia";

/** Nome do agente no Slack: é o aplicativo da Zivo instalado no espaço de trabalho da Z Software. */
const AGENTE = "Zivo";

function Mensagem({ de, quando, children }: { de: "agente" | "joao" | "maria"; quando: string; children: ReactNode }) {
  const nome = de === "agente" ? AGENTE : de === "joao" ? "João" : "Maria";
  return (
    <article className={`msg msg-${de}`}>
      <span className="msg-avatar" aria-hidden="true">
        {nome[0]}
      </span>
      <div className="msg-corpo">
        <p className="msg-cabeca">
          <strong>{nome}</strong>
          {de === "agente" && <span className="msg-app">APP</span>}
          <span className="msg-hora">{quando}</span>
        </p>
        {children}
      </div>
    </article>
  );
}

function Dia({ data }: { data: string }) {
  return (
    <p className="dia">
      <span>{dataLongaMaiuscula(data)}</span>
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Conversa do João: cada evento mostra só as mensagens dele           */
/* ------------------------------------------------------------------ */

/** Evento 2: a pergunta do agente, o registro que o João anexa e a conclusão. */
function ConversaClienteA({ s }: { s: Sessao }) {
  const { abrirFonte } = useApp();
  return (
    <>
      <Dia data="2026-09-03" />
      <Mensagem de="agente" quando="09h02">
        <p>{PERGUNTA_CLIENTE_A.abertura}</p>
        <ul>
          {PERGUNTA_CLIENTE_A.emails.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
        <p>{PERGUNTA_CLIENTE_A.pergunta}</p>
        <div className="linha-botoes">
          <button type="button" className="botao" onClick={() => abrirFonte("emails-cliente-a")}>
            Ver os 3 e-mails
          </button>
          <Fonte id="cronograma-a" />
        </div>
      </Mensagem>

      {s.evidencias.map((e, i) => (
        <div key={e.id} className="troca">
          <Mensagem de="joao" quando="agora">
            <AnexoDoJoao e={e} />
          </Mensagem>
          <Mensagem de="agente" quando="agora">
            <RespostaDoAgente e={e} ultima={i === s.evidencias.length - 1} />
          </Mensagem>
        </div>
      ))}

      {podeAnexar(s) && (
        <div className="compositor">
          <AnexarEvidencia />
        </div>
      )}
    </>
  );
}

/** Evento 3: uma única mensagem, no fechamento da quinzena. */
function ConversaFechamento({ s }: { s: Sessao }) {
  const f = fatosClienteA(s);
  const fb = feedbackClienteA(leituraCasoA(s));
  return (
    <>
      <Dia data="2026-09-04" />
      <Mensagem de="agente" quando="17h30">
        <p>João, a quinzena fechou hoje. Sobre o teste do Cliente A, ficou registrado:</p>
        <blockquote>
          <strong>{fb.titulo}</strong> {fb.texto} {TESTE_CONTINUA}
        </blockquote>
        <p>A Maria recebeu este resumo:</p>
        <blockquote>{resumoParaMaria(f)}</blockquote>
        <p className="conversa-dica">
          <strong>Dica:</strong> {DICA_NA_CONVERSA[orientacao(f)]}
        </p>
      </Mensagem>
    </>
  );
}

/** Evento 4: o prazo do Cliente B, a sugestão de e-mail e, depois do envio, o que ficou registrado. */
function ConversaClienteB({ s }: { s: Sessao }) {
  const { abrirEditor, abrirFonte, mudar } = useApp();
  const env = s.rascunho.enviado;
  const intocado = s.rascunho.salvo === null && s.rascunho.corpo.trim() === SUGESTAO_CLIENTE_B;
  const dica = dicas(s).prazos;
  return (
    <>
      <Dia data="2026-09-14" />
      <Mensagem de="agente" quando="09h15">
        <p>{CONVERSA.clienteB.prazo}</p>
        <p>{CONVERSA.clienteB.sugestao}</p>
        <div className="linha-botoes">
          {podeEscrever(s) && (
            <button type="button" className="botao botao-principal" onClick={() => abrirEditor(true)}>
              {intocado ? "Abrir o e-mail sugerido" : "Continuar o e-mail"}
            </button>
          )}
          <Fonte id="cronograma-b" />
        </div>
      </Mensagem>
      {env && (
        <>
          <Mensagem de="joao" quando="10h20">
            <p>E-mail enviado ao Bruno (envio simulado).</p>
            <div className="enviado">
              <p className="enviado-assunto">{env.assunto}</p>
              <p className="enviado-corpo">{env.corpo}</p>
            </div>
            <button type="button" className="link" onClick={() => abrirFonte("email-cliente-b-enviado")}>
              Abrir o e-mail enviado
            </button>
          </Mensagem>
          <Mensagem de="agente" quando="10h21">
            <p>
              {CONVERSA.clienteB.enviado} {emailAoBruno(s, "joao")}
            </p>
            {dica && (
              <p className="conversa-dica">
                <strong>Dica:</strong> {dica.texto}
              </p>
            )}
          </Mensagem>
          <Dia data="2026-09-21" />
          <Mensagem de="agente" quando="16h10">
            <p>{CONVERSA.clienteB.resultado}</p>
            <p className="nota">{SEM_RELACAO_COM_EMAIL}</p>
            {s.passo === PASSO_CLIENTE_B && (
              <button
                type="button"
                className="link"
                onClick={() => {
                  mudar((x) => ({ ...x, rascunho: rascunhoInicial() }));
                  abrirEditor(true);
                }}
              >
                Refazer o e-mail (apaga este envio)
              </button>
            )}
          </Mensagem>
        </>
      )}
    </>
  );
}

/** Evento 5: a primeira medição e a iniciativa que o João já havia tomado. */
function ConversaAdocao() {
  const { abrirFonte } = useApp();
  return (
    <>
      <Dia data="2026-10-16" />
      <Mensagem de="agente" quando="17h05">
        <p>{CONVERSA.adocao}</p>
        <div className="linha-botoes">
          <button type="button" className="botao" onClick={() => abrirFonte("emails-adocao")}>
            Ver o e-mail e a resposta do Bruno
          </button>
          <button type="button" className="botao" onClick={() => abrirFonte("uso-cliente-b")}>
            Ver os dados de utilização
          </button>
        </div>
      </Mensagem>
    </>
  );
}

/** Eventos 6 e 7: a segunda medição e, se houver, a decisão da Maria. */
function ConversaSegundaMedicao({ s }: { s: Sessao }) {
  const { abrirFonte } = useApp();
  const efeito = efeitosDaDecisao(s);
  return (
    <>
      <Dia data="2026-10-30" />
      <Mensagem de="agente" quando="17h05">
        <p>{CONVERSA.segundaMedicao}</p>
        <div className="linha-botoes">
          <button type="button" className="botao" onClick={() => abrirFonte("uso-cliente-b")}>
            Ver as duas medições
          </button>
        </div>
      </Mensagem>
      {efeito && (
        <Mensagem de="agente" quando="18h40">
          <p>A Maria registrou uma decisão. {efeito.paraJoao}</p>
          <p className="nota">{LIMITE_DA_DECISAO}</p>
        </Mensagem>
      )}
    </>
  );
}

function ConversaJoao() {
  const { s } = useApp();
  switch (PASSOS[s.passo].id) {
    case "inicio":
      return <p className="nota slack-nota">Nenhuma mensagem do agente até aqui. Ele só escreve ao João quando há algo específico e útil para dizer.</p>;
    case "clienteA":
      return <ConversaClienteA s={s} />;
    case "equipe":
      return <ConversaFechamento s={s} />;
    case "clienteB":
      return <ConversaClienteB s={s} />;
    case "adocao":
      return <ConversaAdocao />;
    default:
      return <ConversaSegundaMedicao s={s} />;
  }
}

/* ------------------------------------------------------------------ */
/* Conversa da Maria                                                   */
/* ------------------------------------------------------------------ */

function ConversaMaria() {
  const { s, ir, verRelatorio } = useApp();
  const v = equipe(s);
  if (v.quinzenaAberta) return <p className="nota slack-nota">{QUINZENA_ABERTA}</p>;
  const decisao = resumoDaDecisao(s);
  const partes = (["decisao", "acompanhamento", "sem_intervencao"] as Categoria[])
    .filter((c) => v.totais[c] > 0)
    .map((c) => `${v.totais[c]} ${v.totais[c] === 1 ? ROTULO_CATEGORIA[c].um : ROTULO_CATEGORIA[c].varios}`);
  const usaRegistro = fatosClienteA(s).origemDoRegistro !== null && s.passo < PASSO_CLIENTE_B;
  return (
    <>
      <Dia data={v.ate} />
      <Mensagem de="agente" quando="17h30">
        <p>
          Maria, o resumo da sua equipe de {v.pessoas} colaboradores: {partes.join(" e ")}.
        </p>
        <p>
          <strong>João:</strong> {v.joao.situacao} {v.joao.categoria !== "sem_intervencao" && <>Ação: {v.joao.acao.charAt(0).toLowerCase() + v.joao.acao.slice(1)}.</>}
        </p>
        {usaRegistro && <p className="nota">{ROTULO_DO_REGISTRO}</p>}
        {decisao && !v.joao.situacao.startsWith(decisao.slice(0, 20)) && <p>{decisao}</p>}
        <div className="linha-botoes">
          <button
            type="button"
            className="botao"
            onClick={() => {
              verRelatorio(null);
              ir("maria", "painel");
            }}
          >
            Abrir a visão da equipe
          </button>
        </div>
      </Mensagem>
    </>
  );
}

export function Slack() {
  const { s, editorAberto } = useApp();
  const joao = s.persona === "joao";
  const noEditor = joao && editorAberto && podeEscrever(s);
  return (
    <div className="slack">
      <aside className="slack-lateral" aria-label="Simulação do Slack">
        <p className="slack-espaco">{EMPRESA}</p>
        <p className="slack-secao">Apps</p>
        <p className="slack-canal" aria-current="page">
          <span className="slack-canal-marca" aria-hidden="true" />
          {AGENTE}
        </p>
        <p className="slack-aviso">Simulação. Nenhuma mensagem sai deste navegador.</p>
      </aside>
      <section className="slack-conversa" aria-label={`Conversa privada de ${joao ? "João" : "Maria"} com o agente ${AGENTE}`}>
        <header className="slack-topo">
          <h2>
            {AGENTE} <span className="msg-app">APP</span>
          </h2>
          <p>Conversa privada {joao ? "do João" : "da Maria"} com o agente</p>
        </header>
        {noEditor ? (
          <EditorEmail />
        ) : (
          <div className="slack-mensagens" role="log" aria-label="Mensagens">
            {joao ? <ConversaJoao /> : <ConversaMaria />}
          </div>
        )}
      </section>
    </div>
  );
}
