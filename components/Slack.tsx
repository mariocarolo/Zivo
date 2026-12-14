"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { dataLongaMaiuscula } from "@/lib/datas";
import { LIMITE_PARA_JOAO, efeitosDaDecisao, recomendacao } from "@/lib/delegacao";
import { dicas } from "@/lib/dicas";
import { CATEGORIAS, ROTULO_CATEGORIA, equipe } from "@/lib/equipe";
import { AGENTE, EMAILS_CLIENTE_A, EMPRESA, ROTULO_DO_REGISTRO, SUGESTAO_CLIENTE_B } from "@/lib/records";
import { PASSOS, PASSO_CLIENTE_A, PASSO_CLIENTE_B, podeEscrever, refazerEmail, registroEnviado, type Sessao } from "@/lib/sessao";
import { CONVERSA, LEITURA_LOCAL, PERGUNTA_CLIENTE_A, QUINZENA_ABERTA, RESPOSTA_CLIENTE_A, RESUMO_CLIENTE_A, SEM_RELACAO_COM_EMAIL, feedbackDoEnvio } from "@/lib/textos";
import { Fonte } from "./base";
import { useApp } from "./contexto";
import { EditorEmail } from "./EditorEmail";
import { Captura, CompositorRegistro } from "./Registro";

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
/* Conversa do João: cada evento mostra só o que já aconteceu          */
/* ------------------------------------------------------------------ */

/**
 * Cliente A: a pergunta do People OS, o arquivo que o João envia e a resposta.
 * A resposta é texto fixo: não há leitura de imagem nem chamada de IA aqui.
 */
function ConversaClienteA({ s }: { s: Sessao }) {
  const { abrirFonte } = useApp();
  const enviado = registroEnviado(s);
  return (
    <>
      <Dia data="2026-09-03" />
      <Mensagem de="agente" quando="09h02">
        {PERGUNTA_CLIENTE_A.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <div className="linha-botoes">
          <button type="button" className="botao" onClick={() => abrirFonte("emails-cliente-a")}>
            Ver os {EMAILS_CLIENTE_A.length} e-mails
          </button>
        </div>
      </Mensagem>

      {enviado && (
        <>
          <Mensagem de="joao" quando="09h14">
            <p>Avisei o André por WhatsApp na terça, 25/Ago. Segue a captura da mensagem.</p>
            <Captura onde="mensagem" />
            <p className="nota">Este arquivo fica só nesta conversa. A Maria não tem acesso a ele.</p>
          </Mensagem>
          <Mensagem de="agente" quando="09h15">
            <p>{RESPOSTA_CLIENTE_A.analise}</p>
            <p>
              <strong>{RESPOSTA_CLIENTE_A.dicaRotulo}</strong> {RESPOSTA_CLIENTE_A.dica}
            </p>
          </Mensagem>
        </>
      )}

      {s.passo === PASSO_CLIENTE_A && <CompositorRegistro />}
    </>
  );
}

/** Evento 3: a conversa do dia anterior e um aviso curto no fechamento da quinzena. */
function ConversaFechamento({ s }: { s: Sessao }) {
  return (
    <>
      <ConversaClienteA s={s} />
      <Dia data="2026-09-04" />
      <Mensagem de="agente" quando="17h30">
        <p>João, a quinzena fechou hoje. A Maria recebeu este resumo sobre o Cliente A:</p>
        <blockquote>{RESUMO_CLIENTE_A}</blockquote>
        <p className="nota">Ela não recebe a captura nem o texto da sua conversa com o André.</p>
      </Mensagem>
    </>
  );
}

/** Evento 4: a sugestão de e-mail e, depois do envio, a cópia do que foi enviado e o que ele comunicou. */
function ConversaClienteB({ s }: { s: Sessao }) {
  const { abrirEditor, abrirFonte, mudar } = useApp();
  const env = s.rascunho.enviado;
  const intocado = s.rascunho.corpo === SUGESTAO_CLIENTE_B;
  const dica = dicas(s).prazos;
  const alvo = useRef<HTMLDivElement>(null);
  const em = env?.em;

  // Logo depois do envio, a tela mostra a cópia do e-mail enviado.
  useEffect(() => {
    if (em && Date.now() - em < 3000) alvo.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [em]);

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
          <div ref={alvo} className="troca">
            <Mensagem de="joao" quando="10h20">
              <p>E-mail enviado ao Bruno (envio simulado).</p>
              <div className="enviado" aria-label="Cópia do e-mail enviado, somente leitura">
                <p className="enviado-assunto">{env.assunto}</p>
                <p className="enviado-corpo">{env.corpo}</p>
              </div>
            </Mensagem>
            <Mensagem de="agente" quando="10h21">
              <p>{feedbackDoEnvio(env)}</p>
              {env.avaliacao.fonte === "local" && <p className="nota">{LEITURA_LOCAL}</p>}
              {dica && (
                <p>
                  <strong>Dica:</strong> {dica}
                </p>
              )}
              <div className="linha-botoes">
                <button type="button" className="botao" onClick={() => abrirFonte("email-cliente-b-enviado")}>
                  Abrir o e-mail enviado
                </button>
              </div>
            </Mensagem>
          </div>
          <Dia data="2026-09-21" />
          <Mensagem de="agente" quando="16h10">
            <p>{CONVERSA.clienteB.resultado}</p>
            <p className="nota">{SEM_RELACAO_COM_EMAIL}</p>
            {s.passo === PASSO_CLIENTE_B && (
              <button
                type="button"
                className="link"
                onClick={() => {
                  mudar(refazerEmail);
                  abrirEditor(true);
                }}
              >
                Refazer o e-mail (apaga este envio{s.decisao ? " e a decisão registrada pela Maria" : ""})
              </button>
            )}
          </Mensagem>
        </>
      )}
    </>
  );
}

/** Evento 5: a primeira medição e a iniciativa que o João já havia tomado. Uma única ação de evidência. */
function ConversaAdocao() {
  const { abrirFonte } = useApp();
  return (
    <>
      <Dia data="2026-10-16" />
      <Mensagem de="agente" quando="17h05">
        {CONVERSA.adocao.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <div className="linha-botoes">
          <button type="button" className="botao" onClick={() => abrirFonte("emails-adocao")}>
            Ver o e-mail e a resposta do Bruno
          </button>
        </div>
      </Mensagem>
    </>
  );
}

/**
 * Evento 5.1 em diante: a mensagem da segunda medição, uma vez só. Nos Eventos 6 e 7,
 * a mesma mensagem continua na conversa e, se a Maria já decidiu, vem a decisão depois dela.
 */
function ConversaSegundaMedicao({ s }: { s: Sessao }) {
  const efeito = efeitosDaDecisao(s);
  return (
    <>
      <Dia data="2026-10-30" />
      <Mensagem de="agente" quando="17h05">
        {CONVERSA.segundaMedicao.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <div className="linha-botoes">
          <Fonte id="uso-cliente-b" rotulo="Ver as duas medições" />
        </div>
      </Mensagem>
      {efeito && (
        <Mensagem de="agente" quando="18h40">
          <p>{efeito.paraJoao}</p>
          <p className="nota">{LIMITE_PARA_JOAO}</p>
        </Mensagem>
      )}
    </>
  );
}

function ConversaJoao() {
  const { s } = useApp();
  switch (PASSOS[s.passo].id) {
    case "inicio":
      return <p className="nota slack-nota">Nenhuma mensagem do {AGENTE} até aqui. Ele só escreve ao João quando há algo específico e útil para dizer.</p>;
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
  const j = v.joao;
  const r = j.decisaoPendente ? recomendacao(s) : null;
  return (
    <>
      <Dia data={v.ate} />
      <Mensagem de="agente" quando="17h30">
        <p>Maria, o resumo da sua equipe de {v.pessoas} colaboradores:</p>
        <ul>
          {CATEGORIAS.map((c) => (
            <li key={c}>
              {ROTULO_CATEGORIA[c]}: {v.totais[c]}
            </li>
          ))}
        </ul>
        <p>
          <strong>João:</strong> {j.situacao} {j.acao}
        </p>
        {j.usaRegistro && <p className="nota">{ROTULO_DO_REGISTRO}</p>}
        {r && <p>{r.texto}</p>}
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
        <p className="slack-aviso">Simulação. Nenhuma mensagem real é enviada.</p>
      </aside>
      <section className="slack-conversa" aria-label={`Conversa privada de ${joao ? "João" : "Maria"} com o ${AGENTE}`}>
        <header className="slack-topo">
          <h2>
            {AGENTE} <span className="msg-app">APP</span>
          </h2>
          <p>
            Conversa privada {joao ? "do João" : "da Maria"} com o {AGENTE}
          </p>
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
