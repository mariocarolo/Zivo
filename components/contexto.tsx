"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { FonteId } from "@/lib/records";
import { CHAVE, PASSOS, PASSO_LIDERANCA, ULTIMO_PASSO, VERSAO, hojeDe, hojeMaria, rascunhoInicial, sessaoInicial, sessaoSalva, travaDoPasso, type Aba, type Persona, type Sessao } from "@/lib/sessao";

interface App {
  s: Sessao;
  /** Falso até a sessão do visitante ser lida do navegador. */
  pronto: boolean;
  /** Data de referência de quem está olhando: a Maria só vê o que a quinzena fechada já trouxe. */
  hoje: string;
  /** Sai da tela de apresentação e abre o primeiro evento. */
  iniciar: () => void;
  mudar: (fn: (s: Sessao) => Sessao) => void;
  reiniciar: () => void;
  avancar: () => void;
  voltar: () => void;
  ir: (persona: Persona, aba: Aba) => void;
  fonte: FonteId | null;
  abrirFonte: (id: FonteId) => void;
  fecharFonte: () => void;
  /** Relatório do João aberto na tela da Maria. Nulo: vale o padrão do evento. */
  relatorioAberto: boolean | null;
  verRelatorio: (aberto: boolean | null) => void;
  editorAberto: boolean;
  abrirEditor: (aberto: boolean) => void;
  /** Confirmação curta e passageira, mostrada no topo do conteúdo. */
  aviso: string | null;
  avisar: (texto: string) => void;
}

const Contexto = createContext<App | null>(null);

/** Sessão de espera, igual no servidor e no navegador, usada só até a leitura do armazenamento local. */
const VAZIA: Sessao = { v: VERSAO, id: "", intro: true, passo: 0, persona: "joao", aba: "painel", registro: "nenhum", rascunho: rascunhoInicial(), decisao: null, uso: { revisoes: 0 } };

/** Sessões de versões anteriores da demonstração são descartadas: a história recomeça do zero. */
function ler(): Sessao | null {
  try {
    const bruto = window.localStorage.getItem(CHAVE);
    return bruto ? sessaoSalva(JSON.parse(bruto)) : null;
  } catch {
    return null;
  }
}

export function Provedor({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Sessao>(VAZIA);
  const [pronto, setPronto] = useState(false);
  const [fonte, setFonte] = useState<FonteId | null>(null);
  const [relatorioAberto, setRelatorioAberto] = useState<boolean | null>(null);
  const [editorAberto, setEditorAberto] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const relogioDoAviso = useRef<number | null>(null);
  const gravar = useRef(false);

  const avisar = useCallback((texto: string) => {
    if (relogioDoAviso.current) window.clearTimeout(relogioDoAviso.current);
    setAviso(texto);
    relogioDoAviso.current = window.setTimeout(() => setAviso(null), 8000);
  }, []);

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
    setAviso(null);
    setFonte(null);
    setRelatorioAberto(null);
    setEditorAberto(false);
    setS(sessaoInicial());
    window.scrollTo({ top: 0 });
  }, []);

  const avancar = useCallback(() => {
    setAviso(null);
    setRelatorioAberto(null);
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
    setAviso(null);
    setRelatorioAberto(null);
    setEditorAberto(false);
    setS((atual) => {
      if (atual.passo <= 0) return atual;
      const passo = atual.passo - 1;
      return { ...atual, passo, ...PASSOS[passo].onde };
    });
    window.scrollTo({ top: 0 });
  }, []);

  const iniciar = useCallback(() => {
    setS((atual) => ({ ...atual, intro: false, passo: 0, ...PASSOS[0].onde }));
    window.scrollTo({ top: 0 });
  }, []);

  const ir = useCallback((persona: Persona, aba: Aba) => {
    // A visão da liderança só existe no último evento e não tem conversa no Slack.
    setS((atual) => {
      if (persona === "lideranca" && atual.passo !== PASSO_LIDERANCA) return atual;
      return { ...atual, persona, aba: persona === "lideranca" ? "painel" : aba };
    });
  }, []);

  const valor = useMemo<App>(
    () => ({
      s,
      pronto,
      hoje: s.persona === "joao" ? hojeDe(s) : hojeMaria(s),
      iniciar,
      mudar,
      reiniciar,
      avancar,
      voltar,
      ir,
      fonte,
      abrirFonte: setFonte,
      fecharFonte: () => setFonte(null),
      relatorioAberto,
      verRelatorio: setRelatorioAberto,
      editorAberto,
      abrirEditor: setEditorAberto,
      aviso,
      avisar,
    }),
    [s, pronto, iniciar, mudar, reiniciar, avancar, voltar, ir, fonte, relatorioAberto, editorAberto, aviso, avisar],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useApp(): App {
  const app = useContext(Contexto);
  if (!app) throw new Error("useApp fora do Provedor");
  return app;
}
