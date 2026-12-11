"use client";

import { useRef, useState } from "react";
import { LIMITES, type EntradaEvidencia, type RespostaEvidencia } from "@/lib/ai/tipos";
import { chamar } from "@/lib/api";
import { prepararArquivo, type ArquivoPronto } from "@/lib/arquivo";
import { FORCA } from "@/lib/ai/tipos";
import { leituraAurora, leituraDepois, novoId, podeAnexar, type Evidencia } from "@/lib/sessao";
import { NAO_MUDA_AURORA, SEM_MUDANCA, feedbackAurora } from "@/lib/textos";
import { useApp } from "./contexto";

const EXEMPLO = { arquivo: "/exemplos/whatsapp-terca.png", nome: "whatsapp-terca.png" };

const OUTROS = [
  { arquivo: EXEMPLO.arquivo, nome: EXEMPLO.nome, rotulo: "Mensagem de terça com prazo e impacto (o exemplo)", formato: "PNG" },
  { arquivo: "/exemplos/email-so-prazo.eml", nome: "email-so-prazo.eml", rotulo: "E-mail que reforça só o prazo", formato: "EML" },
  { arquivo: "/exemplos/whatsapp-depois-do-prazo.png", nome: "whatsapp-depois-do-prazo.png", rotulo: "Mensagem enviada depois do prazo", formato: "PNG" },
  { arquivo: "/exemplos/whatsapp-outro-cliente.png", nome: "whatsapp-outro-cliente.png", rotulo: "Conversa sobre outro cliente", formato: "PNG" },
];

export function Vivo({ modelo, ms, oQue }: { modelo: string; ms: number; oQue: string }) {
  return (
    <p className="vivo">
      <span className="vivo-marca" aria-hidden="true" />
      {oQue} gerada agora pelo modelo de IA, a partir do que você enviou · {modelo} · {(ms / 1000).toFixed(1).replace(".", ",")} s
    </p>
  );
}

interface Falha {
  texto: string;
  detalhe?: string;
  repetir?: () => void;
}

/** Ações para anexar um registro à conversa. O exemplo passa pelo mesmo caminho de um arquivo enviado pelo visitante. */
export function AnexarEvidencia() {
  const { s, mudar } = useApp();
  const entrada = useRef<HTMLInputElement>(null);
  const [pendente, setPendente] = useState<{ nome: string; miniatura?: string } | null>(null);
  const [falha, setFalha] = useState<Falha | null>(null);

  if (!podeAnexar(s)) return null;
  const cheio = s.evidencias.length >= LIMITES.evidenciasPorSessao;

  const analisar = async (pronto: ArquivoPronto, origem: Evidencia["origem"]) => {
    setFalha(null);
    setPendente({ nome: pronto.entrada.nome, miniatura: pronto.miniatura });
    const r = await chamar<RespostaEvidencia>("/api/evidencia", { sessao: s.id, leitura: leituraAurora(s), entrada: pronto.entrada satisfies EntradaEvidencia });
    setPendente(null);
    if (!r.ok) {
      setFalha({ texto: r.erro.erro, detalhe: r.erro.detalhe, repetir: r.erro.codigo === "entrada" ? undefined : () => void analisar(pronto, origem) });
      return;
    }
    mudar((x) => ({
      ...x,
      evidencias: [
        ...x.evidencias,
        {
          id: novoId(),
          nome: pronto.entrada.nome,
          tipo: pronto.entrada.tipo,
          origem,
          miniatura: pronto.miniatura,
          previa: pronto.previa,
          em: Date.now(),
          antes: leituraAurora(x),
          resposta: r.dados,
        },
      ],
      uso: { ...x.uso, evidencias: x.uso.evidencias + 1 },
    }));
  };

  const receber = async (arquivo: File, origem: Evidencia["origem"]) => {
    setFalha(null);
    const pronto = await prepararArquivo(arquivo);
    if ("erro" in pronto) {
      setFalha({ texto: pronto.erro });
      return;
    }
    await analisar(pronto, origem);
  };

  const usar = async (caminho: string, nome: string) => {
    setFalha(null);
    try {
      const r = await fetch(caminho);
      if (!r.ok) throw new Error(String(r.status));
      const blob = await r.blob();
      await receber(new File([blob], nome, { type: blob.type }), "exemplo");
    } catch {
      setFalha({ texto: "Não consegui carregar o arquivo de exemplo. Tente de novo.", repetir: () => void usar(caminho, nome) });
    }
  };

  const ocupado = !!pendente;

  return (
    <div className="anexar">
      {pendente && (
        <div className="pendente" role="status">
          {pendente.miniatura && <img src={pendente.miniatura} alt="" />}
          <p>
            <strong>Lendo {pendente.nome}.</strong> O modelo de IA está lendo o conteúdo do arquivo. Costuma levar de 5 a 20 segundos.
          </p>
        </div>
      )}
      {falha && (
        <div className="falha" role="alert">
          <p>
            <strong>{falha.texto}</strong>
          </p>
          {falha.detalhe && <p className="falha-detalhe">{falha.detalhe}</p>}
          <p>Nada foi registrado. A leitura do caso continua como estava.</p>
          {falha.repetir && (
            <button type="button" className="botao" onClick={falha.repetir}>
              Tentar novamente
            </button>
          )}
        </div>
      )}
      {cheio ? (
        <p className="nota">Esta demonstração aceita até {LIMITES.evidenciasPorSessao} registros por sessão. Use Reiniciar demonstração para testar outros.</p>
      ) : (
        <>
          <div className="linha-botoes">
            <button type="button" className="botao botao-principal" disabled={ocupado} onClick={() => void usar(EXEMPLO.arquivo, EXEMPLO.nome)}>
              Usar exemplo
            </button>
            <button type="button" className="botao" disabled={ocupado} onClick={() => entrada.current?.click()}>
              Anexar evidência
            </button>
            <input
              ref={entrada}
              type="file"
              className="so-leitor"
              tabIndex={-1}
              aria-label="Anexar evidência"
              accept="image/png,image/jpeg,image/webp,text/plain,message/rfc822,.txt,.eml"
              onChange={(e) => {
                const arquivo = e.target.files?.[0];
                e.target.value = "";
                if (arquivo) void receber(arquivo, "upload");
              }}
            />
          </div>
          <p className="nota">
            O exemplo é uma captura fictícia de WhatsApp do João para o André. Ela é enviada ao modelo como qualquer arquivo seu. Formatos aceitos: {LIMITES.formatos}. Imagens
            de até 12 MB, texto de até {LIMITES.textoCaracteres.toLocaleString("pt-BR")} caracteres. O modelo lê o texto do registro. Nome e foto do contato não entram na
            análise.
          </p>
          <details className="outros-casos">
            <summary>Testar outros casos</summary>
            <p className="nota">Arquivos fictícios para ver quando a leitura muda em parte ou não muda. Você também pode baixar, alterar e anexar.</p>
            <ul>
              {OUTROS.map((o) => (
                <li key={o.arquivo}>
                  <span>
                    {o.rotulo} ({o.formato})
                  </span>
                  <span className="linha-botoes">
                    <button type="button" className="botao botao-quieto" disabled={ocupado} onClick={() => void usar(o.arquivo, o.nome)}>
                      Usar
                    </button>
                    <a className="botao botao-quieto" href={o.arquivo} download={o.nome}>
                      Baixar
                    </a>
                  </span>
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
    </div>
  );
}

/** O que o João anexou, como aparece na conversa. */
export function AnexoDoJoao({ e }: { e: Evidencia }) {
  return (
    <div className="anexo">
      {e.miniatura ? <img className="anexo-imagem" src={e.miniatura} alt={`Captura anexada: ${e.nome}`} /> : <pre className="anexo-texto">{e.previa}</pre>}
      <p className="nota">
        {e.nome} · {e.origem === "exemplo" ? "arquivo de exemplo" : "arquivo enviado por você"}
      </p>
    </div>
  );
}

/** A resposta do modelo e o efeito dela na leitura do caso: antes, registro novo, o que mudou. */
export function RespostaDoAgente({ e }: { e: Evidencia }) {
  const a = e.resposta.analise;
  const c = e.resposta.conclusao;
  const depois = leituraDepois(e.antes, c);
  const mudou = depois !== e.antes;
  const semEfeito = FORCA[c] === 0 ? SEM_MUDANCA[c as keyof typeof SEM_MUDANCA] : SEM_MUDANCA.repetido;

  return (
    <div className="resposta-evidencia">
      <Vivo modelo={e.resposta.modelo} ms={e.resposta.ms} oQue="Resposta" />
      <p>{a.mensagem}</p>

      <dl className="tres-partes">
        <div>
          <dt>Leitura anterior</dt>
          <dd>
            <strong>{feedbackAurora(e.antes).titulo}.</strong> {feedbackAurora(e.antes).texto}
          </dd>
        </div>
        <div>
          <dt>O que o registro mostra</dt>
          <dd>
            {a.trecho ? <blockquote>{a.trecho}</blockquote> : <p>O modelo não encontrou um trecho para citar.</p>}
            {e.resposta.trechoConfere === false && <p className="nota">O trecho citado não aparece literalmente no arquivo. Confira no original.</p>}
            <ul className="lista-simples">
              {a.momento_detalhe && (
                <li>
                  <strong>Quando:</strong> {a.momento_detalhe}
                </li>
              )}
              {a.comprova && (
                <li>
                  <strong>Comprova:</strong> {a.comprova}
                </li>
              )}
              {a.nao_comprova && (
                <li>
                  <strong>Não comprova:</strong> {a.nao_comprova}
                </li>
              )}
            </ul>
          </dd>
        </div>
        <div className={mudou ? "mudou" : "nao-mudou"}>
          <dt>{mudou ? "O que mudou" : "Nada muda"}</dt>
          <dd>
            {mudou ? (
              <>
                <strong>{feedbackAurora(depois).titulo}.</strong> {feedbackAurora(depois).texto}
              </>
            ) : (
              semEfeito
            )}
            <p className="nota">{NAO_MUDA_AURORA}</p>
          </dd>
        </div>
      </dl>

      {e.resposta.divergiu && (
        <p className="nota">A conclusão escrita pelo modelo e a regra do protótipo divergiram neste registro. Valeu a leitura mais conservadora.</p>
      )}
      {a.transcricao && (
        <details>
          <summary>Ver o texto que o modelo leu no arquivo</summary>
          <pre className="anexo-texto">{a.transcricao}</pre>
        </details>
      )}
    </div>
  );
}
