"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { dataLonga, hora } from "@/lib/datas";
import { FONTES, type Email, type FonteId } from "@/lib/records";
import { useApp } from "./contexto";

/** Painel lateral modal. Usa <dialog>, então o foco fica preso e Esc fecha. */
export function Gaveta({
  aberta,
  aoFechar,
  titulo,
  sobretitulo,
  children,
  estreita,
}: {
  aberta: boolean;
  aoFechar: () => void;
  titulo: string;
  sobretitulo?: string;
  children: ReactNode;
  estreita?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberta && !d.open) d.showModal();
    if (!aberta && d.open) d.close();
  }, [aberta]);

  return (
    <dialog
      ref={ref}
      className={estreita ? "gaveta gaveta-estreita" : "gaveta"}
      aria-labelledby={id}
      onClose={aoFechar}
      onClick={(e) => {
        if (e.target === ref.current) aoFechar();
      }}
    >
      {aberta && (
        <div className="gaveta-dentro">
          <header className="gaveta-topo">
            <div>
              {sobretitulo && <p className="gaveta-sistema">{sobretitulo}</p>}
              <h2 id={id}>{titulo}</h2>
            </div>
            <button type="button" className="botao botao-quieto" onClick={aoFechar}>
              Fechar
            </button>
          </header>
          <div className="gaveta-corpo">{children}</div>
        </div>
      )}
    </dialog>
  );
}

/** Referência clicável a um registro-fonte. */
export function Fonte({ id, rotulo }: { id: FonteId; rotulo?: string }) {
  const { abrirFonte } = useApp();
  return (
    <button type="button" className="fonte" onClick={() => abrirFonte(id)}>
      <span className="fonte-marca" aria-hidden="true" />
      {rotulo ?? FONTES[id].titulo}
    </button>
  );
}

export function Fontes({ ids, rotulo = "Fontes" }: { ids: FonteId[]; rotulo?: string }) {
  if (!ids.length) return null;
  return (
    <p className="fontes">
      <span className="fontes-rotulo">{rotulo}:</span>
      {ids.map((id) => (
        <Fonte key={id} id={id} />
      ))}
    </p>
  );
}

export function CartaEmail({ email, ordem, total, resposta }: { email: Email; ordem?: number; total?: number; resposta?: boolean }) {
  return (
    <article className={resposta ? "email email-resposta" : "email"}>
      <header>
        {ordem && total && (
          <p className="email-ordem">
            E-mail {ordem} de {total}
          </p>
        )}
        <dl className="email-campos">
          <div>
            <dt>De</dt>
            <dd>{email.de}</dd>
          </div>
          <div>
            <dt>Para</dt>
            <dd>{email.para}</dd>
          </div>
          <div>
            <dt>Enviado</dt>
            <dd>
              <time dateTime={email.quando}>
                {dataLonga(email.quando)}, às {hora(email.quando)}
              </time>
            </dd>
          </div>
          <div>
            <dt>Assunto</dt>
            <dd>{email.assunto}</dd>
          </div>
        </dl>
      </header>
      <div className="email-corpo">
        {email.corpo.split("\n\n").map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </article>
  );
}

export function Situacao({ tipo, children }: { tipo: "ok" | "atencao" | "neutro" | "erro"; children: ReactNode }) {
  return <span className={`situacao situacao-${tipo}`}>{children}</span>;
}

/** Texto com parágrafos separados por linha em branco. */
export function Paragrafos({ texto, className }: { texto: string; className?: string }) {
  return (
    <>
      {texto
        .split(/\n{2,}/)
        .filter((p) => p.trim())
        .map((p, i) => (
          <p key={i} className={className}>
            {p}
          </p>
        ))}
    </>
  );
}
