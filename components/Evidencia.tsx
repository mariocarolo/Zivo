"use client";

import { useRef, useState } from "react";
import { FORCA, LIMITES, type EntradaEvidencia, type RespostaEvidencia } from "@/lib/ai/tipos";
import { chamar } from "@/lib/api";
import { prepararArquivo, type ArquivoPronto } from "@/lib/arquivo";
import { DICA_NA_CONVERSA } from "@/lib/dicas";
import { ROTULO_DO_REGISTRO, fatosClienteA, orientacao, resumoParaMaria } from "@/lib/fatos";
import { EXEMPLO_GRAVADO, evidenciaGravada } from "@/lib/gravadas";
import { leituraCasoA, leituraDepois, novoId, podeAnexar, type Evidencia } from "@/lib/sessao";
import { CONCLUSAO_MANTIDA, SEM_MUDANCA, TESTE_CONTINUA, feedbackClienteA } from "@/lib/textos";
import { useApp } from "./contexto";

const EXEMPLO = EXEMPLO_GRAVADO;

const OUTROS = [
  { arquivo: EXEMPLO.arquivo, nome: EXEMPLO.nome, rotulo: "Mensagem de terça com prazo e impacto (o exemplo)", formato: "PNG" },
  { arquivo: "/exemplos/email-so-prazo.eml", nome: "email-so-prazo.eml", rotulo: "E-mail que reforça só o prazo", formato: "EML" },
  { arquivo: "/exemplos/whatsapp-depois-do-prazo.png", nome: "whatsapp-depois-do-prazo.png", rotulo: "Mensagem enviada depois do prazo", formato: "PNG" },
  { arquivo: "/exemplos/whatsapp-outro-cliente.png", nome: "whatsapp-outro-cliente.png", rotulo: "Conversa sobre outro cliente", formato: "PNG" },
];

/**
 * Etiqueta curta de origem de uma resposta: gravada (IA inativa) ou lida na hora pelo modelo.
 * Uma resposta gravada nunca aparece como resposta feita na hora. A explicação técnica fica em "Sobre a demonstração".
 */
export function Origem({ gravada, ms }: { gravada: boolean; ms?: number }) {
  return gravada ? (
    <p className="origem origem-gravada">
      <span className="origem-marca" aria-hidden="true" />
      Resposta gravada
    </p>
  ) : (
    <p className="origem origem-viva">
      <span className="origem-marca" aria-hidden="true" />
      Resposta do modelo de IA, agora{ms ? ` · ${(ms / 1000).toFixed(1).replace(".", ",")} s` : ""}
    </p>
  );
}

/** "IA Ativa" ou "IA Inativa": o único indicador global do modo da demonstração. */
export function SeloIA() {
  const { ia } = useApp();
  const rotulo = ia === "ativa" ? "IA Ativa" : ia === "inativa" ? "IA Inativa" : "Verificando a IA";
  const explica =
    ia === "ativa"
      ? "O que você anexar ou escrever é lido por um modelo de IA na hora."
      : ia === "inativa"
        ? "A IA ao vivo está desligada. A demonstração segue com o exemplo e com respostas gravadas."
        : "Consultando o servidor para saber se o modelo de IA está respondendo.";
  return (
    <span className={`selo-ia selo-ia-${ia}`} role="status" title={explica}>
      <span className="selo-ia-marca" aria-hidden="true" />
      {rotulo}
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
        { id: novoId(), nome: pronto.nome, tipo: pronto.tipo, origem, miniatura: pronto.miniatura, previa: pronto.previa, em: Date.now(), gravada, antes: leituraCasoA(x), resposta },
      ],
      uso: { ...x.uso, evidencias: x.uso.evidencias + 1 },
    }));

  const analisar = async (pronto: ArquivoPronto, origem: Evidencia["origem"]) => {
    setFalha(null);
    setPendente({ nome: pronto.entrada.nome, miniatura: pronto.miniatura });
    const r = await chamar<RespostaEvidencia>("/api/evidencia", { sessao: s.id, leitura: leituraCasoA(s), entrada: pronto.entrada satisfies EntradaEvidencia });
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
            Nada foi registrado. A conclusão continua como estava.
            {inativa && " Com a IA inativa, você pode seguir com o exemplo."}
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
          <p className="nota">O exemplo é uma mensagem fictícia de WhatsApp de terça-feira, 25/Ago. Com a IA inativa, só ele está disponível.</p>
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
          <p className="nota">O exemplo é uma mensagem fictícia de WhatsApp de terça-feira, 25/Ago. Formatos aceitos: {LIMITES.formatos}.</p>
          <details className="outros-casos" onToggle={(e) => e.currentTarget.open && aquecer()}>
            <summary>Testar outros casos</summary>
            <p className="nota">Arquivos fictícios para ver quando a conclusão muda em parte ou não muda.</p>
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

/**
 * A conclusão do agente depois de um registro: uma só, curta, em texto fixo escolhido por regra
 * a partir dos fatos que o modelo extraiu. No último registro, vêm também a dica e o resumo
 * que a Maria vai receber.
 */
export function RespostaDoAgente({ e, ultima }: { e: Evidencia; ultima: boolean }) {
  const { s, abrirFonte } = useApp();
  const c = e.resposta.conclusao;
  const depois = leituraDepois(e.antes, c);
  const mudou = depois !== e.antes;
  const semEfeito = FORCA[c] === 0 ? SEM_MUDANCA[c as keyof typeof SEM_MUDANCA] : SEM_MUDANCA.repetido;
  const conclusao = feedbackClienteA(depois);
  const f = fatosClienteA(s);

  return (
    <div className="resposta-evidencia">
      <div className={mudou ? "veredito veredito-mudou" : "veredito"}>
        {mudou ? (
          <>
            <p className="veredito-titulo">{conclusao.titulo}</p>
            <p>{conclusao.texto}</p>
          </>
        ) : (
          <>
            <p className="veredito-titulo">A conclusão não mudou.</p>
            <p>
              {semEfeito} {CONCLUSAO_MANTIDA}
            </p>
          </>
        )}
        <p>{TESTE_CONTINUA}</p>
      </div>

      {ultima && (
        <>
          <p className="conversa-dica">
            <strong>Dica:</strong> {DICA_NA_CONVERSA[orientacao(f)]}
          </p>
          <div className="previa-maria">
            <p className="previa-maria-rotulo">Resumo que a Maria vai receber</p>
            <p>{resumoParaMaria(f)}</p>
            {f.origemDoRegistro && <p className="nota">{ROTULO_DO_REGISTRO}</p>}
          </div>
        </>
      )}

      <div className="resposta-rodape">
        <Origem gravada={e.gravada} ms={e.resposta.ms} />
        <button type="button" className="botao botao-quieto" onClick={() => abrirFonte("evidencia-anexada")}>
          Ver o registro
        </button>
      </div>
    </div>
  );
}
