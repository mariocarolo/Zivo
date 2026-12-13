"use client";

import { useRef, useState } from "react";
import { LIMITES, type EntradaEvidencia, type RespostaEvidencia } from "@/lib/ai/tipos";
import { chamar } from "@/lib/api";
import { prepararArquivo, type ArquivoPronto } from "@/lib/arquivo";
import { FORCA } from "@/lib/ai/tipos";
import { dataCurta } from "@/lib/datas";
import { EXEMPLO_GRAVADO, GRAVADA_EM, evidenciaGravada } from "@/lib/gravadas";
import { leituraAurora, leituraDepois, novoId, podeAnexar, type Evidencia } from "@/lib/sessao";
import { NAO_MUDA_AURORA, SEM_MUDANCA, feedbackAurora } from "@/lib/textos";
import { useApp } from "./contexto";

const EXEMPLO = EXEMPLO_GRAVADO;

const OUTROS = [
  { arquivo: EXEMPLO.arquivo, nome: EXEMPLO.nome, rotulo: "Mensagem de terça com prazo e impacto (o exemplo)", formato: "PNG" },
  { arquivo: "/exemplos/email-so-prazo.eml", nome: "email-so-prazo.eml", rotulo: "E-mail que reforça só o prazo", formato: "EML" },
  { arquivo: "/exemplos/whatsapp-depois-do-prazo.png", nome: "whatsapp-depois-do-prazo.png", rotulo: "Mensagem enviada depois do prazo", formato: "PNG" },
  { arquivo: "/exemplos/whatsapp-outro-cliente.png", nome: "whatsapp-outro-cliente.png", rotulo: "Conversa sobre outro cliente", formato: "PNG" },
];

/** Marca do que o modelo gerou na hora. */
export function Vivo({ modelo, ms, oQue }: { modelo: string; ms: number; oQue: string }) {
  return (
    <p className="vivo">
      <span className="vivo-marca" aria-hidden="true" />
      {oQue} gerada agora pelo modelo de IA · {modelo} · {(ms / 1000).toFixed(1).replace(".", ",")} s
    </p>
  );
}

/** Marca de uma resposta gravada, usada quando a IA está inativa. Nunca aparece como resposta feita na hora. */
export function Gravada({ oQue, entrada }: { oQue: string; entrada: string }) {
  return (
    <p className="gravada">
      <span className="gravada-marca" aria-hidden="true" />
      {oQue} gravada, não gerada agora. A IA está inativa. Em {dataCurta(GRAVADA_EM)}/2026, fora deste site, um modelo de IA recebeu {entrada} e as mesmas instruções do
      agente; o texto é a resposta que ele deu.
    </p>
  );
}

/** "IA Ativa" ou "IA Inativa": diz ao visitante se o que ele enviar será lido por um modelo agora. */
export function SeloIA({ comTexto = false }: { comTexto?: boolean }) {
  const { ia } = useApp();
  const rotulo = ia === "ativa" ? "IA Ativa" : ia === "inativa" ? "IA Inativa" : "Verificando a IA";
  const explica =
    ia === "ativa"
      ? "O que você anexar ou escrever é lido por um modelo de IA na hora, e a leitura muda o resto da demonstração."
      : ia === "inativa"
        ? "A IA ao vivo está desligada ou indisponível. A demonstração segue com o exemplo e com respostas gravadas, sempre com o mesmo resultado."
        : "Consultando o servidor para saber se o modelo de IA está respondendo.";
  return (
    <span className="selo-ia-grupo">
      <span className={`selo-ia selo-ia-${ia}`} role="status" title={explica}>
        <span className="selo-ia-marca" aria-hidden="true" />
        {rotulo}
      </span>
      {comTexto && <span className="selo-ia-texto">{explica}</span>}
    </span>
  );
}

interface Falha {
  texto: string;
  detalhe?: string;
  repetir?: () => void;
}

/** Ações para anexar um registro à conversa. Com a IA ativa, o exemplo passa pelo mesmo caminho de um arquivo enviado pelo visitante. */
export function AnexarEvidencia() {
  const { s, mudar, ia, conferirIA } = useApp();
  const entrada = useRef<HTMLInputElement>(null);
  const [pendente, setPendente] = useState<{ nome: string; miniatura?: string } | null>(null);
  const [falha, setFalha] = useState<Falha | null>(null);
  const [aquecido, setAquecido] = useState(false);

  if (!podeAnexar(s)) return null;
  const cheio = s.evidencias.length >= LIMITES.evidenciasPorSessao;
  const inativa = ia === "inativa";
  const exemploGravadoJaUsado = s.evidencias.some((e) => e.gravada);

  const registrar = (pronto: { nome: string; tipo: Evidencia["tipo"]; miniatura?: string; previa?: string }, origem: Evidencia["origem"], resposta: RespostaEvidencia, gravada: boolean) =>
    mudar((x) => ({
      ...x,
      evidencias: [
        ...x.evidencias,
        { id: novoId(), nome: pronto.nome, tipo: pronto.tipo, origem, miniatura: pronto.miniatura, previa: pronto.previa, em: Date.now(), gravada, antes: leituraAurora(x), resposta },
      ],
      // Um registro novo pode mudar o resumo que vai para a Maria: a sinalização anterior deixa de valer.
      contestada: false,
      uso: { ...x.uso, evidencias: x.uso.evidencias + 1 },
    }));

  const analisar = async (pronto: ArquivoPronto, origem: Evidencia["origem"]) => {
    setFalha(null);
    setPendente({ nome: pronto.entrada.nome, miniatura: pronto.miniatura });
    const r = await chamar<RespostaEvidencia>("/api/evidencia", { sessao: s.id, leitura: leituraAurora(s), entrada: pronto.entrada satisfies EntradaEvidencia });
    if (!r.ok) {
      // Uma falha do serviço pode significar que a IA ficou inativa: confere antes de oferecer nova tentativa.
      const modo = r.erro.codigo === "entrada" || r.erro.codigo === "limite" || r.erro.codigo === "recusa" ? "ativa" : await conferirIA();
      setPendente(null);
      setFalha({
        texto: r.erro.erro,
        detalhe: r.erro.detalhe,
        repetir: r.erro.codigo === "entrada" || modo !== "ativa" ? undefined : () => void analisar(pronto, origem),
      });
      return;
    }
    setPendente(null);
    registrar({ nome: pronto.entrada.nome, tipo: pronto.entrada.tipo, miniatura: pronto.miniatura, previa: pronto.previa }, origem, r.dados, false);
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

  /** IA inativa: o exemplo entra com a resposta gravada. Nenhuma chamada ao modelo é feita. */
  const usarGravado = async () => {
    setFalha(null);
    let miniatura: string | undefined;
    try {
      const r = await fetch(EXEMPLO.arquivo);
      if (r.ok) {
        const blob = await r.blob();
        const pronto = await prepararArquivo(new File([blob], EXEMPLO.nome, { type: blob.type }));
        if (!("erro" in pronto)) miniatura = pronto.miniatura;
      }
    } catch {
      // Sem a miniatura, o registro entra do mesmo jeito: a resposta gravada não depende dela.
    }
    registrar({ nome: EXEMPLO.nome, tipo: "imagem", miniatura }, "exemplo", evidenciaGravada(), true);
  };

  /** Deixa os arquivos de exemplo no cache do navegador assim que a lista é aberta. */
  const aquecer = () => {
    if (aquecido) return;
    setAquecido(true);
    for (const o of OUTROS) void fetch(o.arquivo).catch(() => undefined);
  };

  const ocupado = !!pendente || ia === "verificando";

  return (
    <div className="anexar">
      <p className="anexar-modo">
        <SeloIA comTexto />
      </p>
      {pendente && (
        <div className="pendente" role="status">
          {pendente.miniatura && <img src={pendente.miniatura} alt="" />}
          <p>
            <strong>Lendo {pendente.nome}.</strong> O arquivo já foi carregado. Agora o modelo de IA está lendo o conteúdo, o que costuma levar de 5 a 20 segundos.
          </p>
        </div>
      )}
      {falha && (
        <div className="falha" role="alert">
          <p>
            <strong>{falha.texto}</strong>
          </p>
          {falha.detalhe && <p className="falha-detalhe">{falha.detalhe}</p>}
          <p>
            Nada foi registrado. A leitura do caso continua como estava.
            {inativa && " Com a IA inativa, você pode seguir com o exemplo e a resposta gravada."}
          </p>
          {falha.repetir && !inativa && (
            <button type="button" className="botao" onClick={falha.repetir}>
              Tentar novamente
            </button>
          )}
        </div>
      )}
      {cheio ? (
        <p className="nota">Esta demonstração aceita até {LIMITES.evidenciasPorSessao} registros por sessão. Use Reiniciar para testar outros.</p>
      ) : inativa ? (
        <>
          <div className="linha-botoes">
            <button type="button" className="botao botao-principal" disabled={exemploGravadoJaUsado} onClick={() => void usarGravado()}>
              {exemploGravadoJaUsado ? "Exemplo anexado" : "Usar exemplo"}
            </button>
            <button type="button" className="botao" disabled>
              Anexar evidência própria
            </button>
          </div>
          <p className="nota">
            Com a IA inativa, vale só o exemplo: uma mensagem fictícia de WhatsApp de terça-feira, 25/08, com uma resposta gravada. Arquivos próprios e os outros casos voltam
            quando a IA estiver ativa.
          </p>
        </>
      ) : (
        <>
          <div className="linha-botoes">
            <button type="button" className="botao botao-principal" disabled={ocupado} onClick={() => void usar(EXEMPLO.arquivo, EXEMPLO.nome)}>
              Usar exemplo
            </button>
            <button type="button" className="botao" disabled={ocupado} onClick={() => entrada.current?.click()}>
              Anexar evidência própria
            </button>
            <input
              ref={entrada}
              type="file"
              className="so-leitor"
              tabIndex={-1}
              aria-hidden="true"
              accept="image/png,image/jpeg,image/webp,text/plain,message/rfc822,.txt,.eml"
              onChange={(e) => {
                const arquivo = e.target.files?.[0];
                e.target.value = "";
                if (arquivo) void receber(arquivo, "upload");
              }}
            />
          </div>
          <p className="nota">
            O exemplo é uma captura fictícia de WhatsApp de terça-feira, 25/08, enviada ao modelo como qualquer arquivo seu. Formatos: {LIMITES.formatos}.
          </p>
          <details className="outros-casos" onToggle={(e) => e.currentTarget.open && aquecer()}>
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
        {e.gravada && " · IA inativa"}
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
      <div className={mudou ? "veredito veredito-mudou" : "veredito"}>
        <p className="veredito-rotulo">{mudou ? "O que mudou" : "Nada muda"}</p>
        <p>
          {mudou ? (
            <>
              <strong>{feedbackAurora(depois).titulo}.</strong> {feedbackAurora(depois).texto}
            </>
          ) : (
            semEfeito
          )}
        </p>
        <p className="nota">{NAO_MUDA_AURORA} Este bloco é texto fixo, escolhido por regra a partir dos fatos que o modelo extraiu.</p>
      </div>

      {e.gravada ? <Gravada oQue="Leitura" entrada="este mesmo exemplo" /> : <Vivo modelo={e.resposta.modelo} ms={e.resposta.ms} oQue="Leitura" />}
      <p>{a.mensagem}</p>

      <details className="registro-detalhes">
        <summary>Ver o que o registro mostra e a leitura anterior</summary>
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
                    <strong>Mostra:</strong> {a.comprova}
                  </li>
                )}
                {a.nao_comprova && (
                  <li>
                    <strong>Não mostra:</strong> {a.nao_comprova}
                  </li>
                )}
              </ul>
            </dd>
          </div>
        </dl>
        {a.transcricao && (
          <>
            <p className="nota">{e.gravada ? "Texto que o modelo leu no arquivo, na gravação:" : "Texto que o modelo leu no arquivo:"}</p>
            <pre className="anexo-texto">{a.transcricao}</pre>
          </>
        )}
        <p className="nota">O agente leu o conteúdo do arquivo. Ele não tem como autenticar quem enviou, quem recebeu nem se a mensagem foi entregue.</p>
      </details>

      {e.resposta.divergiu && (
        <p className="nota">A conclusão escrita pelo modelo e a regra do protótipo divergiram neste registro. Valeu a leitura mais conservadora.</p>
      )}
      {e.resposta.ajustada && (
        <p className="nota">A validação do protótipo retirou do texto do modelo uma frase que opinava sobre a leitura do caso ou sobre a causa do atraso. Essas conclusões saem só das regras.</p>
      )}
    </div>
  );
}
