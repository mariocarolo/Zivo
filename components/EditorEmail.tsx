"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LIMITES, type RespostaAvaliacao, type RespostaRevisao } from "@/lib/ai/tipos";
import { chamar } from "@/lib/api";
import {
  AVALIACAO_DA_REVISAO,
  AVALIACAO_DA_SUGESTAO,
  avaliarLocal,
  diferencas,
  mesmoTexto,
  origemDoTexto,
  type Avaliacao,
  type Origem,
} from "@/lib/email";
import { AGENTE, DESTINATARIO_BRUNO, REMETENTE_JOAO, SUGESTAO_CLIENTE_B } from "@/lib/records";
import { ASSUNTO, comEnvio } from "@/lib/sessao";
import { Fonte } from "./base";
import { useApp } from "./contexto";

/**
 * O e-mail do João ao Bruno (Evento 4), a única interação com IA ao vivo da demonstração.
 *
 * Regras da tela:
 *  - o texto é editável o tempo todo, com ou sem revisão ao vivo;
 *  - a revisão só acontece quando o João pede, e vale só para o texto exato que ela leu;
 *  - o que é enviado é sempre o texto que o João escolheu, sem troca silenciosa;
 *  - se a revisão ao vivo falha, editar e enviar continuam funcionando, e nada é
 *    apresentado como se fosse uma revisão ao vivo.
 */

interface Falha {
  texto: string;
  /** A revisão está desligada ou sem configuração: tentar de novo não adianta. */
  semServico: boolean;
}

/** Comparação palavra a palavra, montada no navegador a partir de texto simples. Nada aqui é HTML do modelo ou do visitante. */
function Diferencas({ antes, depois }: { antes: string; depois: string }) {
  const partes = useMemo(() => diferencas(antes, depois), [antes, depois]);
  return (
    <div className="diff" aria-label="Seu rascunho comparado com a versão revisada">
      {partes.map((p, i) =>
        p.tipo === "entra" ? (
          <ins key={i}>
            <span className="so-leitor"> [incluído: </span>
            {p.texto}
            <span className="so-leitor">] </span>
          </ins>
        ) : p.tipo === "sai" ? (
          <del key={i}>
            <span className="so-leitor"> [retirado: </span>
            {p.texto}
            <span className="so-leitor">] </span>
          </del>
        ) : (
          <span key={i}>{p.texto}</span>
        ),
      )}
    </div>
  );
}

export function EditorEmail() {
  const { s, mudar, abrirEditor } = useApp();
  const campo = useRef<HTMLTextAreaElement>(null);
  const painel = useRef<HTMLElement>(null);
  /** Cada pedido de revisão tem um número. Uma resposta só vale se o número ainda for o atual. */
  const pedido = useRef(0);
  const [ocupado, setOcupado] = useState<"revisao" | "envio" | null>(null);
  const [falha, setFalha] = useState<Falha | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const texto = s.rascunho.corpo;
  const vazio = !texto.trim();
  // A revisão guardada só vale enquanto o rascunho for exatamente o texto que ela leu.
  const rev = s.rascunho.revisao && s.rascunho.revisao.entrada === texto ? s.rascunho.revisao : null;
  const ajuste = rev?.resultado.ajuste ?? null;
  const eASugestao = mesmoTexto(texto, SUGESTAO_CLIENTE_B);
  const semRevisoes = s.uso.revisoes >= LIMITES.revisoesPorSessao;
  const enviando = ocupado === "envio";

  // Quando a revisão (ou a falha) chega, o painel aparece na tela, se ainda não estiver visível (telas estreitas).
  const chegou = rev?.em ?? (falha ? -1 : 0);
  useEffect(() => {
    if (chegou) painel.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [chegou]);

  // Ao sair do editor, qualquer resposta ainda a caminho deixa de valer.
  useEffect(() => () => void pedido.current++, []);

  const escrever = (corpo: string) => {
    pedido.current++; // uma resposta a caminho foi pedida para outro texto: não vale mais
    setOcupado((o) => (o === "revisao" ? null : o));
    setAviso(null);
    setFalha(null);
    mudar((x) => ({ ...x, rascunho: { ...x.rascunho, corpo, revisao: x.rascunho.revisao?.entrada === corpo ? x.rascunho.revisao : null } }));
  };

  const revisar = async () => {
    if (vazio) {
      setAviso("Escreva a mensagem antes de pedir a revisão.");
      campo.current?.focus();
      return;
    }
    if (semRevisoes) {
      setAviso(`Esta demonstração faz até ${LIMITES.revisoesPorSessao} revisões por sessão. Você pode enviar o e-mail ou usar Reiniciar.`);
      return;
    }
    const lido = texto;
    const numero = ++pedido.current;
    setAviso(null);
    setFalha(null);
    setOcupado("revisao");
    const r = await chamar<RespostaRevisao>("/api/revisao", { sessao: s.id, modo: "revisar", corpo: lido });
    if (numero !== pedido.current) return; // o rascunho mudou enquanto a resposta vinha
    setOcupado(null);
    if (!r.ok) {
      setFalha({ texto: r.erro.erro, semServico: r.erro.codigo === "configuracao" });
      return;
    }
    const { avaliacao, ajuste: proposto } = r.dados;
    mudar((x) =>
      // Confere de novo no estado mais recente: a revisão só entra se o texto ainda for o que ela leu.
      x.rascunho.corpo === lido && !x.rascunho.enviado
        ? { ...x, rascunho: { ...x.rascunho, revisao: { entrada: lido, resultado: { avaliacao, ajuste: proposto }, em: Date.now() } }, uso: { revisoes: x.uso.revisoes + 1 } }
        : x,
    );
  };

  const registrar = (corpo: string, origem: Origem, avaliacao: Avaliacao) => {
    pedido.current++;
    mudar((x) => comEnvio(x, corpo, origem, avaliacao));
    abrirEditor(false);
  };

  /**
   * Envia o texto que está no editor. A sugestão original tem conteúdo conhecido; um texto
   * já revisado reaproveita a leitura feita; qualquer outro é lido uma vez aqui, e, se a
   * leitura ao vivo não responder, vale a verificação local, que não confirma na dúvida.
   */
  const enviar = async () => {
    if (vazio) {
      setAviso("Escreva a mensagem antes de enviar.");
      campo.current?.focus();
      return;
    }
    const corpo = texto;
    if (mesmoTexto(corpo, SUGESTAO_CLIENTE_B)) return registrar(corpo, "sugestao", AVALIACAO_DA_SUGESTAO);
    if (rev) return registrar(corpo, origemDoTexto(corpo), rev.resultado.avaliacao);
    pedido.current++;
    setAviso(null);
    setOcupado("envio");
    const r = await chamar<RespostaAvaliacao>("/api/revisao", { sessao: s.id, modo: "avaliar", corpo }, 20_000);
    setOcupado(null);
    registrar(corpo, origemDoTexto(corpo), r.ok ? r.dados.avaliacao : avaliarLocal(corpo));
  };

  /** "Enviar sugestão": o texto revisado, limpo, sem marcação. */
  const enviarSugestao = () => {
    if (ajuste) registrar(ajuste.texto, "revisao", AVALIACAO_DA_REVISAO);
  };

  /** "Enviar meu rascunho": exatamente o que o João escreveu antes da revisão, com a leitura que a revisão fez dele. */
  const enviarRascunho = () => {
    if (rev) registrar(rev.entrada, origemDoTexto(rev.entrada), rev.resultado.avaliacao);
  };

  return (
    <div className="editor">
      <div className="editor-topo">
        <button type="button" className="botao botao-quieto" onClick={() => abrirEditor(false)}>
          <span aria-hidden="true">←</span> Voltar à conversa
        </button>
        <p className="nota">Editor simulado. Nenhum e-mail real é enviado.</p>
      </div>

      <div className="editor-colunas">
        <form
          className="editor-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!ajuste) void enviar();
          }}
        >
          <h3>Novo e-mail</h3>
          <dl className="email-campos">
            <div>
              <dt>De</dt>
              <dd>{REMETENTE_JOAO}</dd>
            </div>
            <div>
              <dt>Para</dt>
              <dd>{DESTINATARIO_BRUNO}</dd>
            </div>
            <div>
              <dt>Assunto</dt>
              <dd>{ASSUNTO}</dd>
            </div>
          </dl>
          <div className="rotulo-linha">
            <label htmlFor="email-corpo" className="rotulo">
              Mensagem
            </label>
            {eASugestao ? (
              <span className="etiqueta">Sugestão do {AGENTE}</span>
            ) : (
              <button type="button" className="link" disabled={enviando} onClick={() => escrever(SUGESTAO_CLIENTE_B)}>
                Restaurar a sugestão original
              </button>
            )}
          </div>
          <textarea
            id="email-corpo"
            ref={campo}
            value={texto}
            rows={12}
            maxLength={LIMITES.emailCaracteres}
            readOnly={enviando}
            placeholder="Escreva ao Bruno com as suas palavras."
            aria-describedby="email-ajuda"
            onChange={(e) => escrever(e.target.value)}
          />
          <p id="email-ajuda" className="nota">
            Clique no texto para editar. Você pode enviar como está, encurtar, ajustar ou escrever o seu. <Fonte id="cronograma-b" />
          </p>

          {aviso && (
            <p className="aviso" role="alert">
              {aviso}
            </p>
          )}

          <div className="linha-botoes">
            <button type="button" className="botao" disabled={!!ocupado || !!rev} onClick={() => void revisar()}>
              Revisar com {AGENTE}
            </button>
            {!ajuste && (
              <button type="submit" className="botao botao-principal" disabled={enviando}>
                {enviando ? "Enviando" : "Enviar"}
              </button>
            )}
          </div>
          {ajuste && <p className="nota">Há uma revisão para este rascunho. Escolha qual versão enviar, ou continue editando.</p>}
        </form>

        <section ref={painel} className="revisao" aria-live="polite" aria-busy={!!ocupado} aria-label={`Revisão do ${AGENTE}`}>
          {ocupado === "revisao" && (
            <div className="pendente" role="status">
              <p>
                <strong>Revisando o rascunho.</strong> O {AGENTE} está conferindo o prazo, o que depende dele e o impacto de um atraso. Costuma levar alguns segundos.
              </p>
              <p className="nota">Você pode continuar editando. Se o texto mudar, esta revisão é descartada.</p>
            </div>
          )}
          {enviando && (
            <p className="pendente" role="status">
              <strong>Enviando.</strong> O texto que você escreveu está sendo conferido antes do registro do envio.
            </p>
          )}

          {!ocupado && falha && (
            <div className="falha" role="alert">
              <h3>A revisão ao vivo não está disponível</h3>
              <p>{falha.texto}</p>
              <p>Seu rascunho está preservado. Você pode continuar editando e enviar normalmente.</p>
              {!falha.semServico && (
                <div className="linha-botoes">
                  <button type="button" className="botao" onClick={() => void revisar()}>
                    Tentar novamente
                  </button>
                </div>
              )}
              {!eASugestao && (
                <div className="sugestao-original">
                  <h4>Sugestão original do {AGENTE}</h4>
                  <p className="nota">Texto escrito antes, igual para todos. Não é uma revisão do seu rascunho.</p>
                  <div className="texto-original">{SUGESTAO_CLIENTE_B}</div>
                  <div className="linha-botoes">
                    <button type="button" className="botao" onClick={() => registrar(SUGESTAO_CLIENTE_B, "sugestao", AVALIACAO_DA_SUGESTAO)}>
                      Enviar a sugestão original
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {!ocupado && !falha && !rev && (
            <>
              <h3>Revisão do {AGENTE}</h3>
              <p>
                Se quiser, peça uma revisão do rascunho antes de enviar. O {AGENTE} confere três pontos do aprendizado do Cliente A: o prazo, o que depende dele e o impacto
                de um atraso.
              </p>
              <p className="nota">A revisão é opcional e só acontece quando você pede.</p>
            </>
          )}

          {!ocupado && !falha && rev && !ajuste && (
            <>
              <h3 className="pronto">
                <span aria-hidden="true">✓</span> O rascunho já cumpre os três critérios
              </h3>
              <p>O e-mail informa o prazo, a dependência da Engenharia e o impacto de um atraso. Não há alteração a sugerir.</p>
            </>
          )}

          {!ocupado && !falha && rev && ajuste && (
            <>
              <h3>Sugestão de revisão</h3>
              <p className="legenda-diff">
                <del>texto retirado</del> <ins>texto incluído</ins>
              </p>
              <Diferencas antes={rev.entrada} depois={ajuste.texto} />
              <h4>Por que sugeri essa alteração?</h4>
              <p>{ajuste.explicacao}</p>
              <div className="linha-botoes">
                <button type="button" className="botao botao-principal" onClick={enviarSugestao}>
                  Enviar sugestão
                </button>
                <button type="button" className="botao" onClick={enviarRascunho}>
                  Enviar meu rascunho
                </button>
              </div>
              <p className="nota">Para mudar o texto, edite a mensagem. A revisão vale só para o rascunho que ela leu.</p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
