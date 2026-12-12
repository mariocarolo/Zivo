"use client";

import type { ReactNode } from "react";
import { dataComDia, dataCurta, diaLongoMes, diaMes, diaSemanaLongo, hora, pct } from "@/lib/datas";
import { LIMITE_DA_DELEGACAO, efeitosDaDecisao } from "@/lib/delegacao";
import { ROTULO_CATEGORIA, equipe, type Categoria } from "@/lib/equipe";
import { ORIGEM_DO_REGISTRO, auroraEmUmaFrase, auroraParaBossa, fatosAurora, resumoParaMaria } from "@/lib/fatos";
import { EMAILS_AURORA, HABILITADOS_BOSSA, JANELAS_USO, PLANILHAS, SUGESTAO_BOSSA, TREINAMENTOS } from "@/lib/records";
import { PASSOS, PASSO_BOSSA, leituraAurora, momento, podeAnexar, podeEscrever, rascunhoInicial, situacaoBossa, type Sessao } from "@/lib/sessao";
import { feedbackAurora, resumoDaDecisao } from "@/lib/textos";
import { Fonte, Fontes } from "./base";
import { useApp } from "./contexto";
import { EditorEmail } from "./EditorEmail";
import { AnexarEvidencia, AnexoDoJoao, RespostaDoAgente } from "./Evidencia";

const pA = PLANILHAS.aurora;
const pB = PLANILHAS.bossa;
const [e1, e2, e3] = EMAILS_AURORA;

function Mensagem({ de, quando, children }: { de: "agente" | "joao" | "maria"; quando: string; children: ReactNode }) {
  const nome = de === "agente" ? "People OS" : de === "joao" ? "João" : "Maria";
  return (
    <article className={`msg msg-${de}`}>
      <span className="msg-avatar" aria-hidden="true">
        {de === "agente" ? "P" : nome[0]}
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
      <span>{dataComDia(data)}</span>
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Conversa do João                                                    */
/* ------------------------------------------------------------------ */

function GrupoAurora({ s }: { s: Sessao }) {
  const { abrirFonte } = useApp();
  const fb = feedbackAurora(leituraAurora(s));
  return (
    <>
      <Dia data="2026-09-03" />
      <Mensagem de="agente" quando="09h02">
        <p>
          João, o teste de funcionamento do ABC Software em Aurora aconteceu ontem ({diaLongoMes(pA.testeRealizado)}). O combinado com o André (time de compras da Aurora) era{" "}
          {diaLongoMes(pA.testeCombinado)}. Li o cronograma e os três e-mails que você mandou a ele sobre a planilha de fornecedores, que era essencial para o teste. O que
          encontrei:
        </p>
        <ul>
          <li>
            1º e-mail ({diaLongoMes(e1.quando)}, {hora(e1.quando)}): o prazo para envio dos dados do cliente ({diaMes(pA.prazo)}, às {hora(pA.prazo)}) é mencionado de forma
            clara.
          </li>
          <li>
            2º e-mail ({diaLongoMes(e2.quando)}, {hora(e2.quando)}): e-mail de follow-up oferecendo ajuda com formatação.
          </li>
          <li>
            3º e-mail ({diaLongoMes(e3.quando)}, {hora(e3.quando)}): e-mail de follow-up enviado ~2h após o prazo original, com explicação detalhada sobre o impacto no time
            de Engenharia ao atrasar o envio dos dados.
          </li>
        </ul>
        <p>
          A planilha com dados do cliente chegou na {diaLongoMes(pA.recebida)}, às {hora(pA.recebida)}. A Engenharia importou na{" "}
          {diaSemanaLongo(pA.importacaoFeita)} ({diaMes(pA.importacaoFeita)}) e o teste foi na {diaSemanaLongo(pA.testeRealizado)} ({diaMes(pA.testeRealizado)}).
        </p>
        <div className="linha-botoes">
          <button type="button" className="botao" onClick={() => abrirFonte("emails-aurora")}>
            Ver os 3 e-mails
          </button>
          <Fonte id="cronograma-aurora" />
        </div>
      </Mensagem>
      <Mensagem de="agente" quando="09h02">
        <p>
          Antes de registrar isso, uma pergunta: você explicou ao André o que dependia do prazo antes de quinta ao meio-dia, por outro canal? Eu leio o e-mail, o Slack e o
          cronograma do projeto. Se houve uma mensagem em outro lugar, anexe aqui.
        </p>
        <p className="nota">Esta conversa é só sua.</p>
      </Mensagem>

      {s.evidencias.map((e) => (
        <div key={e.id} className="troca">
          <Mensagem de="joao" quando="agora">
            <AnexoDoJoao e={e} />
          </Mensagem>
          <Mensagem de="agente" quando="agora">
            <RespostaDoAgente e={e} />
          </Mensagem>
        </div>
      ))}

      {podeAnexar(s) && (
        <div className="compositor">
          <AnexarEvidencia />
        </div>
      )}

      {s.evidencias.length > 0 && <ParaAMaria s={s} />}

      {momento(s) >= 1 && (
        <>
          <Dia data="2026-09-04" />
          <Mensagem de="agente" quando="17h30">
            <p>A quinzena fechou hoje. Com os registros que tenho, este é o feedback sobre a Aurora:</p>
            <blockquote>
              <strong>{fb.titulo}.</strong> {fb.texto}
            </blockquote>
            <p>
              A Maria recebe o resultado (3 de 4 marcos na data) e o resumo acima, sem o seu anexo.
              {momento(s) === 1 && " Se você anexar outro registro agora, o resumo muda antes de ela ler."}
            </p>
          </Mensagem>
        </>
      )}
    </>
  );
}

/** O que sai desta conversa privada: o texto exato que a Maria vai ler, e um jeito de discordar. */
function ParaAMaria({ s }: { s: Sessao }) {
  const { mudar } = useApp();
  const f = fatosAurora(s);
  const editavel = podeAnexar(s);
  return (
    <aside className="para-maria" aria-labelledby="para-maria-titulo">
      <h3 id="para-maria-titulo">O que será registrado no relatório da Maria</h3>
      <blockquote>{resumoParaMaria(f)}</blockquote>
      <p className="nota">
        O arquivo que você anexou e o texto da conversa ficam só com você. A Maria lê este resumo
        {f.origemDoAviso || f.leitura === "so_prazo" ? ", com a indicação de que é um registro enviado por você, não verificado nos sistemas da empresa." : "."}
      </p>
      {s.contestada ? (
        <p className="para-maria-contestada" role="status">
          <strong>Você sinalizou que a interpretação está incorreta.</strong> O agente não muda a leitura sozinho: a Maria vê que você discorda e o ponto fica em aberto até vocês
          conversarem.{" "}
          {editavel && (
            <button type="button" className="link" onClick={() => mudar((x) => ({ ...x, contestada: false }))}>
              Retirar a sinalização
            </button>
          )}
        </p>
      ) : (
        editavel && (
          <button type="button" className="botao botao-quieto" onClick={() => mudar((x) => ({ ...x, contestada: true }))}>
            A interpretação está incorreta
          </button>
        )
      )}
    </aside>
  );
}

function notaDoEnvio(s: Sessao): string {
  const env = s.rascunho.enviado;
  if (!env) return "";
  const base =
    env.ponto === "independente"
      ? "Registrei o envio. O e-mail diz o que depende do prazo, e isso já estava no seu texto antes de qualquer sugestão minha."
      : env.ponto === "com_apoio"
        ? "Registrei o envio. O e-mail diz o que depende do prazo. Essa explicação entrou depois da revisão, então registro como aplicado com apoio."
        : env.ponto === "sugerido"
          ? "Registrei o envio. O e-mail diz o prazo e o que depende dele. O texto partiu da sugestão que eu preparei, então registro como aplicado com apoio."
        : "Registrei o envio. O e-mail enviado não explica o que depende do prazo. Registro só isso, sem concluir nada sobre o resultado.";
  const prazo =
    env.fatos.prazo === "incorreto"
      ? ` O e-mail cita ${env.fatos.data_citada ? `“${env.fatos.data_citada}”` : "outra data"} como prazo. O cronograma diz ${dataComDia(pB.prazo)}, às ${hora(pB.prazo)}.`
      : env.fatos.prazo === "ausente"
        ? " O e-mail não diz até quando a planilha deve chegar."
        : "";
  return base + prazo;
}

function GrupoBossaPrazo({ s }: { s: Sessao }) {
  const { abrirEditor, abrirFonte, mudar } = useApp();
  const lembrete = auroraParaBossa(fatosAurora(s));
  const env = s.rascunho.enviado;
  const intocado = s.rascunho.salvo === null && s.rascunho.corpo.trim() === SUGESTAO_BOSSA;
  return (
    <>
      <Dia data="2026-09-14" />
      <Mensagem de="agente" quando="09h15">
        <p>
          João, na Bossa a planilha de fornecedores do Bruno vence na {dataComDia(pB.prazo)}, às {hora(pB.prazo)}. A Engenharia reservou a{" "}
          {dataComDia(pB.importacaoReservada)} para importar, e o teste está marcado para {dataComDia(pB.testeCombinado)}.
        </p>
        <p>{lembrete}</p>
        <p>Preparei uma sugestão de e-mail ao Bruno. Você pode enviar como está, ajustar ou apagar e escrever o seu.</p>
        <blockquote className="sugestao-email">{SUGESTAO_BOSSA}</blockquote>
        <div className="linha-botoes">
          {podeEscrever(s) && (
            <button type="button" className="botao botao-principal" onClick={() => abrirEditor(true)}>
              {intocado ? "Abrir o e-mail sugerido" : "Continuar o e-mail"}
            </button>
          )}
          <Fonte id="cronograma-bossa" />
        </div>
        {podeEscrever(s) && !intocado && <p className="nota">Há um rascunho neste navegador. Ele ainda não foi enviado.</p>}
      </Mensagem>
      {env && (
        <>
          <Mensagem de="joao" quando="10h20">
            <p>E-mail enviado ao Bruno (envio simulado).</p>
            <div className="enviado">
              <p className="enviado-assunto">{env.assunto}</p>
              <p className="enviado-corpo">{env.corpo}</p>
            </div>
            <button type="button" className="link" onClick={() => abrirFonte("email-bossa-enviado")}>
              Abrir o e-mail enviado
            </button>
          </Mensagem>
          <Mensagem de="agente" quando="10h21">
            <p>{notaDoEnvio(s)}</p>
            <p className="nota">O rascunho, a revisão e a observação de tom ficam só com você.</p>
            {s.passo === PASSO_BOSSA && (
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

function GrupoBossaTeste({ s }: { s: Sessao }) {
  const sit = situacaoBossa(s);
  const aurora = auroraEmUmaFrase(fatosAurora(s));
  const texto =
    sit === "independente"
      ? `${aurora} Na Bossa, o seu e-mail de 14/09 já dizia o que dependia do prazo, e você escreveu isso sem sugestão minha. Registrei como aplicado sem apoio.`
      : sit === "com_apoio"
        ? `${aurora} Na Bossa, o e-mail de 14/09 explicou o que dependia do prazo depois da minha revisão. O seu primeiro rascunho não trazia a explicação. Registrei como aplicado com apoio.`
        : sit === "sugerido"
          ? `${aurora} Na Bossa, o e-mail de 14/09 dizia o prazo e o que dependia dele, e ficou no registro do projeto. O texto partiu da minha sugestão, então registrei como aplicado com apoio.`
          : sit === "ausente"
            ? `${aurora} Na Bossa, o e-mail de 14/09 não dizia o que dependia do prazo. Registrei como não aplicado nesta entrega.`
            : "Não encontrei e-mail seu ao Bruno sobre a planilha na semana do prazo. Não tenho como dizer se o ponto foi aplicado.";
  return (
    <>
      <Dia data="2026-09-21" />
      <Mensagem de="agente" quando="16h10">
        <p>
          O teste da Bossa aconteceu hoje, na data combinada. O Bruno enviou a planilha na {dataComDia(pB.recebida)}, às {hora(pB.recebida)}, e a Engenharia importou na
          sexta.
        </p>
        <p>{texto}</p>
        <p className="nota">
          Resultado e comunicação ficam registrados separadamente: os registros não mostram se o Bruno cumpriu o prazo por causa do e-mail. A dica para a próxima implantação
          está no seu painel.
        </p>
        <Fontes ids={sit !== "nao_enviado" ? ["cronograma-bossa", "email-bossa-enviado"] : ["cronograma-bossa"]} />
      </Mensagem>
    </>
  );
}

function GrupoUso() {
  return (
    <>
      <Dia data="2026-10-02" />
      <Mensagem de="agente" quando="17h00">
        <p>
          A Bossa começou a usar o sistema hoje, na data combinada. Foram 4 de 4 marcos na data e 3 de 3 entregas aceitas na primeira revisão.
        </p>
        <p>
          Daqui em diante acompanho quantas das {HABILITADOS_BOSSA} pessoas habilitadas enviam pelo menos um pedido de compra real. Login não conta. A primeira medição de 14
          dias fecha em {dataCurta(JANELAS_USO[0].fim)}.
        </p>
        <Fontes ids={["cronograma-bossa", "entregas-bossa"]} />
      </Mensagem>
    </>
  );
}

function GrupoAdocao1() {
  const { abrirFonte } = useApp();
  const j = JANELAS_USO[0];
  return (
    <>
      <Dia data="2026-10-16" />
      <Mensagem de="agente" quando="17h05">
        <p>
          A primeira medição fechou: {j.enviaramPedido} das {HABILITADOS_BOSSA} pessoas habilitadas enviaram um pedido de compra ({pct(j.enviaramPedido, HABILITADOS_BOSSA)}).
          A meta acordada com a Bossa é 75%.
        </p>
        <p>
          Você já tinha visto o uso baixo na terça, 13/10, e escrito ao Bruno antes de eu avisar. Registrei assim: você investigou por conta própria, descobriu que Operações
          e Comercial estavam na convenção de vendas no dia do treinamento e marcou uma segunda turma para {dataCurta(TREINAMENTOS.segundo.quando)}.
        </p>
        <div className="linha-botoes">
          <button type="button" className="botao" onClick={() => abrirFonte("emails-bossa-uso")}>
            Ver o e-mail e a resposta
          </button>
          <button type="button" className="botao" onClick={() => abrirFonte("convite-treinamento")}>
            Ver o convite
          </button>
          <button type="button" className="botao" onClick={() => abrirFonte("uso-bossa")}>
            Ver a exportação de uso
          </button>
        </div>
      </Mensagem>
    </>
  );
}

function GrupoAdocao2({ s }: { s: Sessao }) {
  const { abrirFonte } = useApp();
  const [a, b] = JANELAS_USO;
  const efeito = efeitosDaDecisao(s);
  return (
    <>
      <Dia data="2026-10-30" />
      <Mensagem de="agente" quando="17h05">
        <p>
          Segunda medição: {b.enviaramPedido} de {HABILITADOS_BOSSA} ({pct(b.enviaramPedido, HABILITADOS_BOSSA)}). Na primeira eram {a.enviaramPedido} (
          {pct(a.enviaramPedido, HABILITADOS_BOSSA)}). São 44 pontos percentuais a mais.
        </p>
        <p>
          O aumento veio depois da segunda turma, em que {TREINAMENTOS.segundo.presentes} dos {TREINAMENTOS.segundo.convidados} convidados participaram. Os dados não mostram
          quanto do aumento se deve ao treinamento.
        </p>
        <div className="linha-botoes">
          <button type="button" className="botao" onClick={() => abrirFonte("uso-bossa")}>
            Ver as duas medições
          </button>
          <Fonte id="convite-treinamento" />
        </div>
      </Mensagem>
      {efeito && (
        <Mensagem de="agente" quando="18h40">
          <p>A Maria registrou uma decisão. {efeito.paraJoao}</p>
          <p className="nota">{LIMITE_DA_DELEGACAO}</p>
        </Mensagem>
      )}
    </>
  );
}

function ConversaJoao() {
  const { s } = useApp();
  const m = momento(s);
  const grupos: { desde: number; no: ReactNode; titulo: string }[] = [
    { desde: 0, titulo: "Aurora, semana 4", no: <GrupoAurora s={s} /> },
    { desde: 2, titulo: "Bossa, semana 6", no: <GrupoBossaPrazo s={s} /> },
    { desde: 3, titulo: "Bossa, semana 7", no: <GrupoBossaTeste s={s} /> },
    { desde: 5, titulo: "Bossa, semana 8", no: <GrupoUso /> },
    { desde: 5, titulo: "Bossa, semana 10", no: <GrupoAdocao1 /> },
    { desde: 6, titulo: "Bossa, semana 12", no: <GrupoAdocao2 s={s} /> },
  ].filter((g) => m >= g.desde);
  if (!grupos.length) {
    return (
      <p className="nota slack-nota">
        Nenhuma mensagem do agente até aqui. Ele só escreve ao João quando há algo específico e útil para dizer; em uma semana sem novidade, fica em silêncio.
      </p>
    );
  }
  // Na Bossa, o pedido de 14/09 e o resultado de 21/09 fazem parte do mesmo evento e ficam à vista juntos.
  const visiveis = s.passo === PASSO_BOSSA && m === 3 ? 2 : 1;
  const atuais = grupos.slice(-visiveis);
  const antigos = grupos.slice(0, -visiveis);
  return (
    <>
      {antigos.length > 0 && (
        <details className="anteriores">
          <summary>Mensagens anteriores ({antigos.map((g) => g.titulo).join("; ")})</summary>
          {antigos.map((g) => (
            <div key={g.titulo}>{g.no}</div>
          ))}
        </details>
      )}
      {atuais.map((g) => (
        <div key={g.titulo}>{g.no}</div>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Conversa da Maria                                                   */
/* ------------------------------------------------------------------ */

function ConversaMaria() {
  const { s, ir, verRelatorio } = useApp();
  const v = equipe(s);
  const joao = v.membros.find((x) => x.id === "joao")!;
  const decisao = resumoDaDecisao(s);
  const partes = (["decisao", "acompanhamento", "sem_intervencao"] as Categoria[]).map((c) => `${v.totais[c]} ${v.totais[c] === 1 ? ROTULO_CATEGORIA[c].um : ROTULO_CATEGORIA[c].varios}`);
  const usaRegistro = fatosAurora(s).origemDoAviso !== null;
  return (
    <>
      <Dia data={v.ate} />
      <Mensagem de="agente" quando="17h30">
        <p>
          Maria, o resumo da equipe está no seu painel: {partes.join(", ")}.
        </p>
        <p>
          <strong>João:</strong> {joao.situacao}
          {joao.categoria !== "sem_intervencao" && ` Ação: ${joao.acao.charAt(0).toLowerCase()}${joao.acao.slice(1)}.`}
        </p>
        {decisao && <p>{decisao}</p>}
        {usaRegistro && momento(s) >= 1 && <p className="nota">{ORIGEM_DO_REGISTRO} Você recebe o resumo, não o conteúdo.</p>}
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
      {v.quinzenaAberta && (
        <p className="nota slack-nota">
          A quinzena ainda está aberta. O agente só avisa você quando ela fecha. A conversa dele com o João sobre um evento desta semana é privada.
        </p>
      )}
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
        <p className="slack-espaco">ABC Software</p>
        <p className="slack-secao">Apps</p>
        <p className="slack-canal" aria-current="page">
          <span className="slack-canal-marca" aria-hidden="true" />
          People OS
        </p>
        <p className="slack-aviso">Simulação. Nenhuma mensagem sai deste navegador para o Slack ou para o e-mail de ninguém.</p>
      </aside>
      <section className="slack-conversa" aria-label={`Conversa privada de ${joao ? "João" : "Maria"} com o agente People OS`}>
        <header className="slack-topo">
          <h2>
            People OS <span className="msg-app">APP</span>
          </h2>
          <p>
            Conversa privada {joao ? "do João" : "da Maria"} com o agente · {PASSOS[s.passo].semanas.toLowerCase()}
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
