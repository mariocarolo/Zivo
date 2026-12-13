import { FORCA, type Conclusao, type FatosEmail, type LeituraCasoA, type RespostaEvidencia, type RevisaoEmail } from "./ai/tipos";
import { ASSUNTO_CLIENTE_B, SUGESTAO_CLIENTE_B } from "./records";

export type Persona = "joao" | "maria" | "lideranca";
export type Aba = "painel" | "slack";

/* ------------------------------------------------------------------ */
/* Três capítulos, sete eventos                                        */
/* ------------------------------------------------------------------ */

export const CAPITULOS = ["Entender o desempenho", "Desenvolver o colaborador", "Tomar melhores decisões"] as const;

export interface Passo {
  id: "inicio" | "clienteA" | "equipe" | "clienteB" | "adocao" | "decisao" | "lideranca";
  capitulo: 1 | 2 | 3;
  semanas: string;
  curto: string;
  titulo: string;
  /** Uma frase: o que acontece aqui. O detalhe fica nas telas e em "Sobre a demonstração". */
  guia: string;
  /** Onde o evento acontece; a interface oferece o atalho. */
  onde: { persona: Persona; aba: Aba };
}

export const PASSOS: Passo[] = [
  {
    id: "inicio",
    capitulo: 1,
    semanas: "Semana 2",
    curto: "Painel do João",
    titulo: "O trabalho do João em uma sexta-feira comum",
    guia: "Projetos, indicadores e o próximo foco dele, antes de qualquer problema.",
    onde: { persona: "joao", aba: "painel" },
  },
  {
    id: "clienteA",
    capitulo: 1,
    semanas: "Semana 4",
    curto: "Teste do Cliente A",
    titulo: "O teste do Cliente A atrasou dois dias. Que feedback o João merece receber?",
    guia: "Abra os e-mails e anexe um registro. A conclusão depende do que ele mostra.",
    onde: { persona: "joao", aba: "slack" },
  },
  {
    id: "equipe",
    capitulo: 1,
    semanas: "Semana 4",
    curto: "Visão da Maria",
    titulo: "O que chega à Maria, e o que não chega",
    guia: "Um resumo da equipe com o que pede atenção. O relatório do João abre sob demanda.",
    onde: { persona: "maria", aba: "painel" },
  },
  {
    id: "clienteB",
    capitulo: 2,
    semanas: "Semana 6",
    curto: "E-mail ao Cliente B",
    titulo: "No Cliente B, a mesma dependência aparece de novo",
    guia: "Envie o e-mail ao Bruno: a sugestão do agente, um ajuste ou um texto seu. O que conta é o conteúdo enviado.",
    onde: { persona: "joao", aba: "slack" },
  },
  {
    id: "adocao",
    capitulo: 2,
    semanas: "Semana 10",
    curto: "Adoção e iniciativa",
    titulo: "19 de 50 usuários fizeram um pedido. João já havia tomado uma iniciativa.",
    guia: "Durante um treinamento presencial, João identificou uma situação que os dados de utilização, sozinhos, não explicavam.",
    onde: { persona: "joao", aba: "painel" },
  },
  {
    id: "decisao",
    capitulo: 3,
    semanas: "Semana 12",
    curto: "Decisão da Maria",
    titulo: "Quanta autonomia João deve ter na próxima implantação?",
    guia: "A recomendação se apoia no trabalho que o João entregou. A decisão é da Maria.",
    onde: { persona: "maria", aba: "painel" },
  },
  {
    id: "lideranca",
    capitulo: 3,
    semanas: "Semana 12",
    curto: "Visão da liderança",
    titulo: "O que a liderança enxerga sem esperar o fim do ciclo",
    guia: "Um padrão que não é de uma pessoa só, e como um piloto mediria o resultado.",
    onde: { persona: "lideranca", aba: "painel" },
  },
];

export const ULTIMO_PASSO = PASSOS.length - 1;
export const PASSO_CLIENTE_A = 1;
export const PASSO_EQUIPE = 2;
export const PASSO_CLIENTE_B = 3;
export const PASSO_ADOCAO = 4;
export const PASSO_DECISAO = 5;
export const PASSO_LIDERANCA = 6;

/* ------------------------------------------------------------------ */
/* Estado da sessão de cada visitante (fica só no navegador)           */
/* ------------------------------------------------------------------ */

export interface Evidencia {
  id: string;
  nome: string;
  tipo: "imagem" | "texto";
  origem: "exemplo" | "upload";
  /** Miniatura (data URL pequena) ou começo do texto, para mostrar na conversa do João. */
  miniatura?: string;
  previa?: string;
  em: number;
  /** Verdadeiro quando a resposta é a gravada (IA inativa), e não uma leitura feita na hora. */
  gravada: boolean;
  /** Leitura que valia antes deste registro. */
  antes: LeituraCasoA;
  resposta: RespostaEvidencia;
}

/** O e-mail que o João enviou ao Bruno. Só o conteúdo final conta; de onde o texto veio não é registrado. */
export interface Envio {
  assunto: string;
  corpo: string;
  em: number;
  fatos: FatosEmail;
}

export interface Rascunho {
  assunto: string;
  corpo: string;
  /** Último texto salvo. */
  salvo: string | null;
  revisao: { entrada: string; resultado: RevisaoEmail; modelo: string; ms: number; em: number; gravada: boolean; ajustada?: boolean } | null;
  dispensada: boolean;
  enviado: Envio | null;
}

/** Quanta autonomia o João tem na próxima implantação. "manter" conserva o acompanhamento de hoje. */
export type NivelAutonomia = "pontual" | "cronograma" | "conjunta" | "manter";

export interface DecisaoMaria {
  escolha: NivelAutonomia;
  /** Evidências que valiam quando a decisão foi tomada. Se mudarem, a decisão pede reconfirmação. */
  base: string;
  em: number;
}

export interface Sessao {
  v: 7;
  id: string;
  /** Verdadeiro enquanto a tela de abertura está aberta. */
  intro: boolean;
  passo: number;
  persona: Persona;
  aba: Aba;
  evidencias: Evidencia[];
  rascunho: Rascunho;
  decisao: DecisaoMaria | null;
  /** A liderança encaminhou a proposta de processo para validação (simulação). */
  proposta: boolean;
  uso: { evidencias: number; revisoes: number };
}

export const CHAVE = "z-performance-sessao";

export function novoId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `s-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
}

export function rascunhoInicial(): Rascunho {
  return { assunto: ASSUNTO_CLIENTE_B, corpo: SUGESTAO_CLIENTE_B, salvo: null, revisao: null, dispensada: false, enviado: null };
}

export function sessaoInicial(): Sessao {
  return {
    v: 7,
    id: novoId(),
    intro: true,
    passo: 0,
    persona: "joao",
    aba: "painel",
    evidencias: [],
    rascunho: rascunhoInicial(),
    decisao: null,
    proposta: false,
    uso: { evidencias: 0, revisoes: 0 },
  };
}

/* ------------------------------------------------------------------ */
/* O tempo da história                                                 */
/* ------------------------------------------------------------------ */

type Tempo = Pick<Sessao, "passo" | "rascunho">;

/**
 * Momento da história, na ordem em que as coisas acontecem. Nada posterior ao
 * momento atual aparece nas telas, mesmo que o visitante já tenha passado por lá
 * e voltado.
 *  -1 sexta, 21/Ago (semana 2)           0 Cliente A, quinta, 03/Set  1 quinzena fechada em 04/Set
 *   2 Cliente B, 14/Set, antes do envio  3 Cliente B, 21/Set, depois do envio
 *   5 primeira medição, 16/Out           6 segunda medição, 30/Out
 */
export function momento(s: Tempo): number {
  switch (PASSOS[s.passo].id) {
    case "inicio":
      return -1;
    case "clienteA":
      return 0;
    case "equipe":
      return 1;
    case "clienteB":
      return s.rascunho.enviado ? 3 : 2;
    case "adocao":
      return 5;
    default:
      return 6;
  }
}

const HOJE: Record<number, string> = { [-1]: "2026-08-21", 0: "2026-09-03", 1: "2026-09-04", 2: "2026-09-14", 3: "2026-09-21", 5: "2026-10-16", 6: "2026-10-30" };

/** Data de referência: nada posterior a ela entra nos indicadores nem nas fontes. */
export const hojeDe = (s: Tempo): string => HOJE[momento(s)];

/* ------------------------------------------------------------------ */
/* Cliente A: a leitura do caso                                        */
/* ------------------------------------------------------------------ */

const LEITURA_POR_FORCA: LeituraCasoA[] = ["inicial", "so_prazo", "impacto_sem_data", "impacto_a_tempo"];

type ComEvidencias = Pick<Sessao, "evidencias" | "passo">;

/** Registros que já existem no momento atual: antes do evento do Cliente A, nenhum. */
const registros = (s: ComEvidencias) => (s.passo < PASSO_CLIENTE_A ? [] : s.evidencias);

/** A leitura do comportamento no Cliente A é a mais forte entre os registros anexados. */
export function leituraCasoA(s: ComEvidencias): LeituraCasoA {
  const forca = registros(s).reduce((max, e) => Math.max(max, FORCA[e.resposta.conclusao]), 0);
  return LEITURA_POR_FORCA[forca];
}

/** O registro que sustenta a leitura atual, se houver. */
export function evidenciaDecisiva(s: ComEvidencias): Evidencia | null {
  let melhor: Evidencia | null = null;
  for (const e of registros(s)) {
    const f = FORCA[e.resposta.conclusao];
    if (f > 0 && (!melhor || f > FORCA[melhor.resposta.conclusao])) melhor = e;
  }
  return melhor;
}

/** Leitura depois de somar um registro à leitura anterior. */
export function leituraDepois(antes: LeituraCasoA, c: Conclusao): LeituraCasoA {
  return LEITURA_POR_FORCA[Math.max(LEITURA_POR_FORCA.indexOf(antes), FORCA[c])];
}

/* ------------------------------------------------------------------ */
/* Cliente B: o que o e-mail enviado comunicou                         */
/* ------------------------------------------------------------------ */

/**
 * Avaliação do e-mail enviado ao Bruno, só pelo conteúdo final.
 *
 * Escrever sozinho, aceitar a sugestão do agente ou editar a sugestão dá no mesmo:
 * o agente é uma ferramenta de trabalho, e o que conta é a qualidade do que o
 * cliente recebeu. Nenhum campo desta classificação guarda a origem do texto.
 */
export type Aprendizado = "aplicado" | "parcial" | "oportunidade";

export function classificarEnvio(f: FatosEmail): Aprendizado {
  // Compromisso operacional errado ou dependência não explicada: a oportunidade de desenvolvimento continua.
  if (f.prazo === "incorreto" || f.impacto !== "presente") return "oportunidade";
  // Explicou o que depende do prazo, mas faltou a data limite ou o pedido ficou vago.
  if (f.prazo === "ausente" || f.pedido !== "claro") return "parcial";
  return "aplicado";
}

export const ROTULO_APRENDIZADO: Record<Aprendizado | "sem_envio", string> = {
  aplicado: "Aprendizado aplicado",
  parcial: "Aprendizado parcialmente aplicado",
  oportunidade: "Oportunidade de desenvolvimento ainda presente",
  sem_envio: "Evidência insuficiente",
};

export type SituacaoClienteB = Aprendizado | "sem_envio" | "pendente";

/**
 * O que o João comunicou ao Bruno. Só o envio simulado conta; rascunho salvo não.
 * Antes da semana do Cliente B nada aparece, mesmo que o visitante tenha voltado no roteiro.
 */
export function situacaoClienteB(s: Tempo): SituacaoClienteB {
  if (s.passo < PASSO_CLIENTE_B) return "pendente";
  if (s.rascunho.enviado) return classificarEnvio(s.rascunho.enviado.fatos);
  return s.passo > PASSO_CLIENTE_B ? "sem_envio" : "pendente";
}

/**
 * Para fins de demonstração, dois eventos pedem uma ação antes de avançar:
 * anexar um registro no Cliente A e simular o envio do e-mail no Cliente B.
 */
export function travaDoPasso(s: Pick<Sessao, "passo" | "evidencias" | "rascunho">): string | null {
  if (s.passo === PASSO_CLIENTE_A && s.evidencias.length === 0) return "Para avançar, anexe um registro na conversa do João.";
  if (s.passo === PASSO_CLIENTE_B && !s.rascunho.enviado) return "Para avançar, simule o envio do e-mail ao Bruno.";
  return null;
}

/** O registro do Cliente A é anexado na conversa do evento 2. */
export const podeAnexar = (s: Pick<Sessao, "passo">) => s.passo === PASSO_CLIENTE_A;
export const podeEscrever = (s: Tempo) => s.passo === PASSO_CLIENTE_B && !s.rascunho.enviado;

/* ------------------------------------------------------------------ */
/* A decisão da Maria e as evidências em que ela se apoiou             */
/* ------------------------------------------------------------------ */

type ParaDecisao = Pick<Sessao, "evidencias" | "rascunho" | "passo" | "decisao">;

/** Resumo das evidências que sustentam a recomendação de autonomia. */
export function baseDaDecisao(s: Pick<Sessao, "evidencias" | "rascunho">): string {
  const env = s.rascunho.enviado;
  const leitura = leituraCasoA({ evidencias: s.evidencias, passo: ULTIMO_PASSO });
  return [leitura, env ? classificarEnvio(env.fatos) : "sem_envio", env?.fatos.prazo ?? "-", env?.fatos.impacto ?? "-", env?.fatos.pedido ?? "-"].join("|");
}

/** A decisão só vale enquanto as evidências forem as mesmas, e só aparece a partir da semana 12. */
export function decisaoVigente(s: ParaDecisao): DecisaoMaria | null {
  if (!s.decisao || s.passo < PASSO_DECISAO) return null;
  return s.decisao.base === baseDaDecisao(s) ? s.decisao : null;
}

/** Havia uma decisão, mas o visitante voltou e mudou as evidências: ela precisa ser reconfirmada. */
export const decisaoDesatualizada = (s: ParaDecisao): boolean => !!s.decisao && s.passo >= PASSO_DECISAO && s.decisao.base !== baseDaDecisao(s);
