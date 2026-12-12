"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { FonteId } from "@/lib/records";
import type { EstadoIA } from "@/lib/ai/tipos";
import { CHAVE, PASSOS, ULTIMO_PASSO, sessaoInicial, travaDoPasso, type Aba, type Persona, type Sessao } from "@/lib/sessao";

/** "verificando" dura só o tempo da consulta ao servidor, ao abrir a página. */
export type ModoIA = "verificando" | "ativa" | "inativa";

interface App {
  s: Sessao;
  /** Falso até a sessão do visitante ser lida do navegador. */
  pronto: boolean;
  hoje: string;
  mudar: (fn: (s: Sessao) => Sessao) => void;
  reiniciar: () => void;
  avancar: () => void;
  voltar: () => void;
  /** Se a IA da demonstração está respondendo. Inativa: valem as respostas gravadas. */
  ia: ModoIA;
  /** Consulta o servidor de novo, por exemplo depois de uma chamada que falhou. */
  conferirIA: () => Promise<ModoIA>;
  ir: (persona: Persona, aba: Aba) => void;
  fonte: FonteId | null;
  abrirFonte: (id: FonteId) => void;
  fecharFonte: () => void;
  quinzena: number | null;
  verQuinzena: (q: number | null) => void;
  editorAberto: boolean;
  abrirEditor: (aberto: boolean) => void;
}

const Contexto = createContext<App | null>(null);

const VAZIA: Sessao = { ...sessaoInicialEstavel() };

/** Sessão de espera, igual no servidor e no navegador, usada só até a leitura do armazenamento local. */
function sessaoInicialEstavel(): Sessao {
  return {
    v: 5,
    id: "",
    passo: 0,
    persona: "joao",
    aba: "slack",
    evidencias: [],
    rascunho: { assunto: "", corpo: "", salvo: null, revisao: null, primeira: null, dispensada: false, enviado: null },
    decisao: null,
    uso: { evidencias: 0, revisoes: 0 },
  };
}

function ler(): Sessao | null {
  try {
    const bruto = window.localStorage.getItem(CHAVE);
    if (!bruto) return null;
    const o = JSON.parse(bruto) as Partial<Sessao>;
    const valida =
      o &&
      o.v === 5 &&
      typeof o.id === "string" &&
      o.id.length >= 8 &&
      Number.isInteger(o.passo) &&
      (o.passo as number) >= 0 &&
      (o.passo as number) <= ULTIMO_PASSO &&
      (o.persona === "joao" || o.persona === "maria") &&
      (o.aba === "painel" || o.aba === "slack") &&
      Array.isArray(o.evidencias) &&
      typeof o.rascunho === "object" &&
      o.rascunho !== null &&
      typeof o.rascunho.corpo === "string" &&
      typeof o.uso === "object";
    return valida ? (o as Sessao) : null;
  } catch {
    return null;
  }
}

export function Provedor({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Sessao>(VAZIA);
  const [pronto, setPronto] = useState(false);
  const [fonte, setFonte] = useState<FonteId | null>(null);
  const [quinzena, setQuinzena] = useState<number | null>(null);
  const [editorAberto, setEditorAberto] = useState(false);
  const [ia, setIa] = useState<ModoIA>("verificando");
  const gravar = useRef(false);

  const conferirIA = useCallback(async (): Promise<ModoIA> => {
    // "?ia=inativa" no endereço força o modo inativo neste navegador, sem consultar o servidor.
    let modo: ModoIA = "inativa";
    if (new URLSearchParams(window.location.search).get("ia") !== "inativa") {
      try {
        const r = await fetch("/api/status", { cache: "no-store" });
        const estado = (await r.json()) as EstadoIA;
        modo = r.ok && estado.ia === "ativa" ? "ativa" : "inativa";
      } catch {
        modo = "inativa";
      }
    }
    setIa(modo);
    return modo;
  }, []);

  useEffect(() => {
    void conferirIA();
  }, [conferirIA]);

  useEffect(() => {
    setS(ler() ?? sessaoInicial());
    setPronto(true);
    gravar.current = true;
  }, []);

  useEffect(() => {
    if (!gravar.current || !s.id) return;
    try {
      window.localStorage.setItem(CHAVE, JSON.stringify(s));
    } catch {
      // Armazenamento cheio ou bloqueado: a sessão continua valendo enquanto a página estiver aberta.
    }
  }, [s]);

  const mudar = useCallback((fn: (s: Sessao) => Sessao) => setS((atual) => fn(atual)), []);

  const reiniciar = useCallback(() => {
    setFonte(null);
    setQuinzena(null);
    setEditorAberto(false);
    setS(sessaoInicial());
    window.scrollTo({ top: 0 });
  }, []);

  const avancar = useCallback(() => {
    setQuinzena(null);
    setEditorAberto(false);
    setS((atual) => {
      if (atual.passo >= ULTIMO_PASSO || travaDoPasso(atual)) return atual;
      const passo = atual.passo + 1;
      return { ...atual, passo, ...PASSOS[passo].onde };
    });
    window.scrollTo({ top: 0 });
  }, []);

  /** Volta um evento. Nada do que o visitante fez é apagado; as telas só mostram o que já existia naquela semana. */
  const voltar = useCallback(() => {
    setQuinzena(null);
    setEditorAberto(false);
    setS((atual) => {
      if (atual.passo <= 0) return atual;
      const passo = atual.passo - 1;
      return { ...atual, passo, ...PASSOS[passo].onde };
    });
    window.scrollTo({ top: 0 });
  }, []);

  const ir = useCallback((persona: Persona, aba: Aba) => {
    setS((atual) => ({ ...atual, persona, aba }));
  }, []);

  const valor = useMemo<App>(
    () => ({
      s,
      pronto,
      hoje: PASSOS[s.passo].hoje,
      mudar,
      reiniciar,
      avancar,
      voltar,
      ia,
      conferirIA,
      ir,
      fonte,
      abrirFonte: setFonte,
      fecharFonte: () => setFonte(null),
      quinzena,
      verQuinzena: setQuinzena,
      editorAberto,
      abrirEditor: setEditorAberto,
    }),
    [s, pronto, mudar, reiniciar, avancar, voltar, ia, conferirIA, ir, fonte, quinzena, editorAberto],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useApp(): App {
  const app = useContext(Contexto);
  if (!app) throw new Error("useApp fora do Provedor");
  return app;
}
