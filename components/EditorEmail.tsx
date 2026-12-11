"use client";

import { useMemo, useRef, useState } from "react";
import { LIMITES, type FonteRevisao, type RespostaRegistro, type RespostaRevisao } from "@/lib/ai/tipos";
import { chamar } from "@/lib/api";
import { diferencas } from "@/lib/diferencas";
import type { FonteId } from "@/lib/records";
import { classificarPonto, leituraAurora, type Envio } from "@/lib/sessao";
import { Fonte } from "./base";
import { useApp } from "./contexto";
import { Vivo } from "./Evidencia";

const FONTE_DA_MUDANCA: Record<FonteRevisao, { id: FonteId; rotulo: string }> = {
  cronograma_planilha: { id: "cronograma-bossa", rotulo: "Cronograma da Bossa: prazo da planilha" },
  cronograma_importacao: { id: "cronograma-bossa", rotulo: "Cronograma da Bossa: importação pela Engenharia" },
  cronograma_teste: { id: "cronograma-bossa", rotulo: "Cronograma da Bossa: data do teste" },
  papel_do_bruno: { id: "cronograma-bossa", rotulo: "Cronograma da Bossa: quem envia a planilha" },
  aprendizado_aurora: { id: "emails-aurora", rotulo: "E-mails da Aurora: o que faltou dizer" },
};

interface Falha {
  texto: string;
  detalhe?: string;
  repetir: () => void;
  rotulo: string;
}

function Diferencas({ antes, depois }: { antes: string; depois: string }) {
  const partes = useMemo(() => diferencas(antes, depois), [antes, depois]);
  return (
    <div className="diff" aria-label="E-mail proposto, com o que sai e o que entra marcados">
      {partes.map((p, i) =>
        p.tipo === "entra" ? (
          <ins key={i}>
            <span className="so-leitor"> [entra: </span>
            {p.texto}
            <span className="so-leitor">] </span>
          </ins>
        ) : p.tipo === "sai" ? (
          <del key={i}>
            <span className="so-leitor"> [sai: </span>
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
  const [ocupado, setOcupado] = useState<"revisao" | "envio" | null>(null);
  const [falha, setFalha] = useState<Falha | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const r = s.rascunho;
  const rev = r.revisao;
  const texto = r.corpo;
  const limpo = texto.trim();
  const igualOriginal = !!rev && limpo === rev.entrada.trim();
  const igualSugestao = !!rev && limpo === rev.resultado.email_proposto.trim();
  const mudouDesdeRevisao = !!rev && !igualOriginal && !igualSugestao;
  const naoSalvo = r.salvo !== texto;
  const semRevisoes = s.uso.revisoes >= LIMITES.revisoesPorSessao;

  const escrever = (corpo: string) => {
    setAviso(null);
    mudar((x) => ({ ...x, rascunho: { ...x.rascunho, corpo } }));
  };

  const revisar = async () => {
    if (!limpo) {
      setAviso("Escreva o e-mail antes de pedir a revisão.");
      return;
    }
    if (semRevisoes) {
      setAviso(`Esta demonstração faz até ${LIMITES.revisoesPorSessao} revisões por sessão. Use Reiniciar demonstração para continuar testando.`);
      return;
    }
    setFalha(null);
    setOcupado("revisao");
    const enviado = texto;
    const resp = await chamar<RespostaRevisao>("/api/revisao", { sessao: s.id, modo: "revisar", leitura: leituraAurora(s), corpo: enviado });
    setOcupado(null);
    if (!resp.ok) {
      setFalha({ texto: resp.erro.erro, detalhe: resp.erro.detalhe, repetir: () => void revisar(), rotulo: "Tentar a revisão de novo" });
      return;
    }
    mudar((x) => ({
      ...x,
      rascunho: {
        ...x.rascunho,
        revisao: { entrada: enviado, resultado: resp.dados.revisao, modelo: resp.dados.modelo, ms: resp.dados.ms, em: Date.now() },
        primeira: x.rascunho.primeira ?? resp.dados.revisao.original,
        dispensada: false,
      },
      uso: { ...x.uso, revisoes: x.uso.revisoes + 1 },
    }));
  };

  const salvar = () => {
    if (!limpo) {
      setAviso("Escreva o e-mail antes de salvar o rascunho.");
      return;
    }
    const primeiraVez = r.salvo === null;
    mudar((x) => ({ ...x, rascunho: { ...x.rascunho, salvo: x.rascunho.corpo } }));
    setAviso(primeiraVez ? null : "Rascunho salvo. Nenhuma nova revisão foi feita.");
    // A revisão automática acontece só no primeiro salvamento. Depois disso, só quando o João pedir.
    if (primeiraVez) void revisar();
  };

  const aplicar = () => {
    if (!rev) return;
    const proposto = rev.resultado.email_proposto;
    mudar((x) => ({ ...x, rascunho: { ...x.rascunho, corpo: proposto, salvo: proposto, dispensada: false } }));
    setAviso("Sugestão aplicada ao rascunho. O e-mail ainda não foi enviado.");
  };

  const manter = () => {
    if (!rev) return;
    mudar((x) => ({ ...x, rascunho: { ...x.rascunho, corpo: rev.entrada, salvo: rev.entrada, dispensada: true } }));
    setAviso("Você manteve o texto original. O e-mail ainda não foi enviado.");
  };

  const enviar = async () => {
    if (!limpo) {
      setAviso("Escreva o e-mail antes de simular o envio.");
      return;
    }
    setFalha(null);
    let fatos = igualOriginal ? rev!.resultado.original : igualSugestao ? rev!.resultado.proposto : null;
    const caminho: Envio["caminho"] = igualOriginal ? "original" : igualSugestao ? "sugestao" : rev ? "editado" : "sem_revisao";
    if (!fatos) {
      // O texto enviado não é nenhum dos dois que o modelo já leu: uma chamada para registrar o que ele diz.
      setOcupado("envio");
      const resp = await chamar<RespostaRegistro>("/api/revisao", { sessao: s.id, modo: "registrar", leitura: leituraAurora(s), corpo: texto });
      setOcupado(null);
      if (!resp.ok) {
        setFalha({ texto: resp.erro.erro, detalhe: resp.erro.detalhe, repetir: () => void enviar(), rotulo: "Tentar o envio de novo" });
        return;
      }
      fatos = resp.dados.fatos;
    }
    const registrado = fatos;
    mudar((x) => ({
      ...x,
      rascunho: {
        ...x.rascunho,
        salvo: x.rascunho.corpo,
        enviado: {
          assunto: x.rascunho.assunto,
          corpo: x.rascunho.corpo.trim(),
          em: Date.now(),
          fatos: registrado,
          caminho,
          ponto: classificarPonto(registrado, x.rascunho.primeira, !!x.rascunho.revisao),
        },
      },
    }));
    abrirEditor(false);
  };

  const res = rev?.resultado;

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
            salvar();
          }}
        >
          <h3>Novo e-mail</h3>
          <dl className="email-campos">
            <div>
              <dt>De</dt>
              <dd>João · ABC Software</dd>
            </div>
            <div>
              <dt>Para</dt>
              <dd>Bruno · Compras da Bossa</dd>
            </div>
            <div>
              <dt>
                <label htmlFor="email-assunto">Assunto</label>
              </dt>
              <dd>
                <input
                  id="email-assunto"
                  type="text"
                  value={r.assunto}
                  maxLength={160}
                  onChange={(e) => mudar((x) => ({ ...x, rascunho: { ...x.rascunho, assunto: e.target.value } }))}
                />
              </dd>
            </div>
          </dl>
          <label htmlFor="email-corpo" className="rotulo">
            Mensagem
          </label>
          <textarea
            id="email-corpo"
            ref={campo}
            value={texto}
            rows={11}
            maxLength={LIMITES.emailCaracteres}
            placeholder="Escreva ao Bruno com as suas palavras."
            aria-describedby="email-ajuda"
            onChange={(e) => escrever(e.target.value)}
          />
          <p id="email-ajuda" className="nota">
            {r.salvo === null
              ? "A revisão acontece uma vez, quando você salva o rascunho. Nada é analisado enquanto você digita."
              : naoSalvo
                ? "Há alterações não salvas. Salvar de novo não dispara outra revisão."
                : "Rascunho salvo neste navegador."}{" "}
            <Fonte id="cronograma-bossa" />
          </p>

          {aviso && (
            <p className="aviso" role="status">
              {aviso}
            </p>
          )}
          {falha && (
            <div className="falha" role="alert">
              <p>
                <strong>{falha.texto}</strong>
              </p>
              {falha.detalhe && <p className="falha-detalhe">{falha.detalhe}</p>}
              <p>Seu rascunho está preservado e nada foi enviado.</p>
              <button type="button" className="botao" onClick={falha.repetir}>
                {falha.rotulo}
              </button>
            </div>
          )}

          <div className="linha-botoes">
            <button type="submit" className={rev ? "botao" : "botao botao-principal"} disabled={!!ocupado}>
              Salvar rascunho
            </button>
            {(mudouDesdeRevisao || (r.salvo !== null && !rev)) && (
              <button type="button" className="botao" disabled={!!ocupado || semRevisoes} onClick={() => void revisar()}>
                Revisar novamente
              </button>
            )}
            <button type="button" className={rev ? "botao botao-principal" : "botao"} disabled={!!ocupado} onClick={() => void enviar()}>
              Simular envio
            </button>
          </div>
          <p className="nota">Só o envio simulado conta como o que o João comunicou ao Bruno. Salvar ou aceitar uma sugestão não conta.</p>
        </form>

        <section className="revisao" aria-live="polite" aria-busy={!!ocupado} aria-label="Revisão do rascunho">
          {ocupado === "revisao" && (
            <p className="pendente" role="status">
              <strong>Lendo o rascunho.</strong> O modelo de IA está comparando o seu texto com o cronograma da Bossa. Costuma levar de 5 a 20 segundos.
            </p>
          )}
          {ocupado === "envio" && (
            <p className="pendente" role="status">
              <strong>Registrando o envio.</strong> O modelo está lendo o texto final para registrar o que ele diz ao Bruno.
            </p>
          )}

          {!rev && !ocupado && (
            <>
              <h3>O que o agente vai conferir</h3>
              <p>
                Quando você salvar, o agente lê o seu texto junto com o cronograma da Bossa e com o que aconteceu na Aurora. Ele não reescreve por estilo. Aponta só o que o
                Bruno precisa saber e não está no texto, ou o que não bate com o cronograma.
              </p>
              <p className="nota">Se o e-mail já estiver completo, a resposta é “Pronto para enviar”, sem sugestões.</p>
            </>
          )}

          {rev && res && !ocupado && (
            <>
              <Vivo modelo={rev.modelo} ms={rev.ms} oQue="Revisão" />
              {mudouDesdeRevisao && (
                <p className="aviso">O texto no editor mudou depois desta revisão. Ela se refere à versão anterior. Use “Revisar novamente” se quiser uma nova leitura.</p>
              )}
              {res.pronto_para_enviar ? (
                <>
                  <h3 className="pronto">
                    <span aria-hidden="true">✓</span> Pronto para enviar
                  </h3>
                  <p>{res.resumo}</p>
                  <p className="nota">Nenhuma mudança sugerida.</p>
                </>
              ) : (
                <>
                  <h3>Sugestão de revisão</h3>
                  <p>{res.resumo}</p>

                  <h4>Seu texto</h4>
                  <div className="texto-original">{rev.entrada}</div>

                  <h4>E-mail proposto</h4>
                  <p className="legenda-diff">
                    <del>riscado: sai do texto</del> <ins>sublinhado: entra no texto</ins>
                  </p>
                  <Diferencas antes={rev.entrada} depois={res.email_proposto} />

                  {res.mudancas.length > 0 && (
                    <>
                      <h4>Por que cada mudança</h4>
                      <ol className="mudancas">
                        {res.mudancas.map((m, i) => (
                          <li key={i}>
                            <p>
                              <strong>{m.o_que}</strong> {m.por_que}
                            </p>
                            <p className="fontes">
                              <span className="fontes-rotulo">Fonte:</span>
                              <Fonte id={FONTE_DA_MUDANCA[m.fonte].id} rotulo={FONTE_DA_MUDANCA[m.fonte].rotulo} />
                            </p>
                          </li>
                        ))}
                      </ol>
                    </>
                  )}

                  {r.dispensada ? (
                    <p className="nota">Você manteve o texto original.</p>
                  ) : (
                    <div className="linha-botoes">
                      <button type="button" className="botao botao-principal" disabled={igualSugestao} onClick={aplicar}>
                        {igualSugestao ? "Sugestão aplicada" : "Aplicar sugestão"}
                      </button>
                      <button
                        type="button"
                        className="botao"
                        onClick={() => {
                          campo.current?.focus();
                          setAviso("Ajuste o texto com as suas palavras. Depois você pode pedir nova revisão ou simular o envio.");
                        }}
                      >
                        Editar
                      </button>
                      <button type="button" className="botao" onClick={manter}>
                        Manter original
                      </button>
                    </div>
                  )}
                </>
              )}

              {res.tom.tem_observacao && (
                <aside className="tom">
                  <h4>Observação de tom, só para você</h4>
                  {res.tom.trecho && <blockquote>{res.tom.trecho}</blockquote>}
                  <p>{res.tom.leitura_possivel}</p>
                  {res.tom.alternativa && (
                    <p>
                      <strong>Uma alternativa:</strong> {res.tom.alternativa}
                    </p>
                  )}
                  <p className="nota">Esta observação não vai para a Maria nem entra no registro.</p>
                </aside>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
