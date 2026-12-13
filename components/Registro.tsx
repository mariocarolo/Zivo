"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AGENTE, WHATSAPP_EXEMPLO } from "@/lib/records";
import { podeAnexar, registroAnexado } from "@/lib/sessao";
import { useApp } from "./contexto";

/**
 * A captura de WhatsApp do Evento 2. O fluxo é todo roteirizado: o arquivo é o exemplo
 * que vem com a demonstração, nenhum arquivo do visitante é aceito e nenhuma chamada de
 * IA é feita. A imagem só aparece na conversa do João.
 */

const DESCRICAO = `Captura de WhatsApp de terça-feira, 25/Ago, às 19h12. Mensagem do João para o André: “${WHATSAPP_EXEMPLO.texto}”`;

/** Visualizador da imagem: centralizado, sobre o fundo escurecido e desfocado. Fecha no X, com Esc ou com um clique fora. */
function Visualizador({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    // showModal guarda o elemento em foco e o <dialog> devolve o foco a ele ao fechar. A rolagem da página não muda.
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);

  return (
    <dialog
      ref={ref}
      className="visualizador"
      aria-labelledby={id}
      onClose={aoFechar}
      onClick={(e) => {
        if (e.target === ref.current) aoFechar();
      }}
    >
      {aberto && (
        <figure className="visualizador-dentro">
          <figcaption className="visualizador-topo">
            <span id={id}>{WHATSAPP_EXEMPLO.nome}</span>
            <button type="button" className="visualizador-fechar" aria-label="Fechar a imagem" onClick={aoFechar}>
              <span aria-hidden="true">×</span>
            </button>
          </figcaption>
          <img src={WHATSAPP_EXEMPLO.arquivo} alt={DESCRICAO} width={WHATSAPP_EXEMPLO.largura} height={WHATSAPP_EXEMPLO.altura} />
        </figure>
      )}
    </dialog>
  );
}

/** A captura como anexo: uma miniatura que abre a imagem. Ver a imagem não anexa, não envia e não muda nada. */
export function Captura({ onde }: { onde: "campo" | "mensagem" }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button type="button" className={`captura captura-${onde}`} aria-haspopup="dialog" onClick={() => setAberto(true)}>
        <img src={WHATSAPP_EXEMPLO.arquivo} alt="" width={WHATSAPP_EXEMPLO.largura} height={WHATSAPP_EXEMPLO.altura} />
        <span className="captura-legenda">
          <span className="captura-nome">{WHATSAPP_EXEMPLO.nome}</span>
          <span className="captura-acao">Ver imagem</span>
        </span>
      </button>
      <Visualizador aberto={aberto} aoFechar={() => setAberto(false)} />
    </>
  );
}

/** Campo de mensagem do João no Evento 2: anexar o arquivo e, depois, enviar. São dois passos. */
export function CompositorRegistro() {
  const { s, mudar } = useApp();
  // Deixa a imagem no cache do navegador, para a miniatura aparecer assim que o arquivo é anexado.
  useEffect(() => {
    new Image().src = WHATSAPP_EXEMPLO.arquivo;
  }, []);
  if (!podeAnexar(s)) return null;
  const anexado = registroAnexado(s);

  return (
    <div className="compositor" role="group" aria-label={`Mensagem para o ${AGENTE}`}>
      {anexado && (
        <div className="compositor-anexo">
          <Captura onde="campo" />
          <button type="button" className="link" onClick={() => mudar((x) => ({ ...x, registro: "nenhum" }))}>
            Remover
          </button>
        </div>
      )}
      <div className="compositor-linha">
        <button type="button" className="botao" disabled={anexado} onClick={() => mudar((x) => ({ ...x, registro: "anexado" }))}>
          <span className="clipe" aria-hidden="true" />
          {anexado ? "Arquivo anexado" : "Anexar arquivo"}
        </button>
        <span className="compositor-campo" aria-hidden="true">
          {anexado ? "1 arquivo pronto para enviar" : `Mensagem para o ${AGENTE}`}
        </span>
        <button type="button" className="botao botao-principal" disabled={!anexado} onClick={() => mudar((x) => ({ ...x, registro: "enviado" }))}>
          Enviar
        </button>
      </div>
      <p className="nota compositor-dica">
        {anexado
          ? "O arquivo ainda não foi enviado. Clique na miniatura para ver a imagem."
          : `Arquivo disponível: ${WHATSAPP_EXEMPLO.nome}, a captura da mensagem que o João mandou ao André por WhatsApp na terça-feira, 25/Ago.`}
      </p>
    </div>
  );
}
