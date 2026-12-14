import { classificar, type Aplicacao, type Avaliacao, type Origem, type ResultadoRevisao } from "./email";
import { ASSUNTO_CLIENTE_B, SUGESTAO_CLIENTE_B, type Nivel } from "./records";

export type Persona = "joao" | "maria" | "lideranca";
export type Aba = "painel" | "slack";

/* ------------------------------------------------------------------ */
/* Três capítulos, sete eventos e um passo intermediário (5.1)         */
/* ------------------------------------------------------------------ */

export const CAPITULOS = ["Entender o desempenho", "Desenvolver o colaborador", "Tomar melhores decisões"] as const;

export interface Passo {
  id: "inicio" | "clienteA" | "equipe" | "clienteB" | "adocao" | "medicao2" | "decisao" | "lideranca";
  /** Como o evento aparece ao visitante: "1" a "7", e "5.1" para o passo entre os Eventos 5 e 6. */
  numero: string;
  capitulo: 1 | 2 | 3;
  semanas: string;
  /** Nome curto, para o trilho. */
  curto: string;
  titulo: string;
  subtitulo: string;
  /** Onde o evento acontece; a interface oferece o atalho. */
  onde: { persona: Persona; aba: Aba };
}

export const PASSOS: Passo[] = [
  {
    id: "inicio",
    numero: "1",
    capitulo: 1,
    semanas: "Semana 2",
    curto: "Dia a dia do João",
    titulo: "Como é o dia a dia do João?",
    subtitulo: "Conheça seus projetos, suas responsabilidades e os indicadores que acompanham seu trabalho.",
    onde: { persona: "joao", aba: "painel" },
  },
  {
    id: "clienteA",
    numero: "2",
    capitulo: 1,
    semanas: "Semana 4",
    curto: "Teste do Cliente A",
    titulo: "O teste do Cliente A atrasou dois dias. Essa é a história completa?",
    subtitulo: "O agente investiga o que aconteceu e busca informações adicionais antes de chegar a uma conclusão.",
    onde: { persona: "joao", aba: "slack" },
  },
  {
    id: "equipe",
    numero: "3",
    capitulo: 1,
    semanas: "Semana 4",
    curto: "Visão da Maria",
    titulo: "O que chegou à Maria?",
    subtitulo: "Veja como o agente identifica quais situações realmente precisam da atenção da gestora.",
    onde: { persona: "maria", aba: "painel" },
  },
  {
    id: "clienteB",
    numero: "4",
    capitulo: 2,
    semanas: "Semana 6",
    curto: "E-mail ao Cliente B",
    titulo: "Como transformar feedback em ação?",
    subtitulo: "Uma situação semelhante acontece no Cliente B. O agente utiliza o aprendizado anterior para ajudar João a se antecipar ao problema.",
    onde: { persona: "joao", aba: "slack" },
  },
  {
    id: "adocao",
    numero: "5",
    capitulo: 2,
    semanas: "Semana 10",
    curto: "Iniciativa no treinamento",
    titulo: "Como avaliar um comportamento humano com IA?",
    subtitulo: "Durante um treinamento presencial, João identificou uma possível barreira à adoção e procurou o cliente antes da primeira medição.",
    onde: { persona: "joao", aba: "slack" },
  },
  {
    id: "medicao2",
    numero: "5.1",
    capitulo: 2,
    semanas: "Semana 12",
    curto: "Segunda medição",
    titulo: "O que aconteceu duas semanas depois?",
    subtitulo: "A segunda medição de adoção foi concluída. Veja como o agente acompanha os resultados e reconhece a iniciativa do João.",
    onde: { persona: "joao", aba: "slack" },
  },
  {
    id: "decisao",
    numero: "6",
    capitulo: 3,
    semanas: "Semana 12",
    curto: "Decisão da Maria",
    titulo: "João está pronto para assumir mais responsabilidades?",
    subtitulo: "Com base nas evidências acumuladas, Maria decide quanta autonomia conceder ao João na próxima implantação.",
    onde: { persona: "maria", aba: "painel" },
  },
  {
    id: "lideranca",
    numero: "7",
    capitulo: 3,
    semanas: "Semana 12",
    curto: "Visão da liderança",
    titulo: "O que a liderança consegue enxergar sem esperar o fim do semestre?",
    subtitulo: "O agente apresenta uma visão contínua do desempenho, dos riscos e das oportunidades de desenvolvimento na equipe da Maria.",
    onde: { persona: "lideranca", aba: "painel" },
  },
];

export const ULTIMO_PASSO = PASSOS.length - 1;
export const PASSO_CLIENTE_A = 1;
export const PASSO_EQUIPE = 2;
export const PASSO_CLIENTE_B = 3;
export const PASSO_ADOCAO = 4;
export const PASSO_MEDICAO2 = 5;
export const PASSO_DECISAO = 6;
export const PASSO_LIDERANCA = 7;
/** Os eventos principais continuam sendo sete: o 5.1 é um passo dentro da sequência, sem número próprio. */
export const TOTAL_EVENTOS = PASSOS.filter((p) => /^\d+$/.test(p.numero)).length;

/* ------------------------------------------------------------------ */
/* Estado da sessão de cada visitante (fica só no navegador)           */
/* ------------------------------------------------------------------ */

/**
 * A captura de WhatsApp do Evento 2, na conversa do João com o People OS:
 * ainda não anexada, anexada ao campo de mensagem ou já enviada.
 */
export type Registro = "nenhum" | "anexado" | "enviado";

/** O e-mail que o João enviou ao Bruno: o texto exato, de onde veio e como foi avaliado. */
export interface Envio {
  assunto: string;
  corpo: string;
  em: number;
  origem: Origem;
  avaliacao: Avaliacao;
}

/** Uma revisão ao vivo do People OS, guardada junto com o texto exato que ela leu. */
export interface Revisao {
  entrada: string;
  resultado: ResultadoRevisao;
  em: number;
}

export interface Rascunho {
  corpo: string;
  /** Vale só enquanto o rascunho for o texto que ela leu. Qualquer edição a descarta. */
  revisao: Revisao | null;
  enviado: Envio | null;
}

/** Nível de atuação do João na próxima implantação. O cargo dele não muda. */
export type NivelAtuacao = Nivel;

export interface DecisaoMaria {
  escolha: NivelAtuacao;
  em: number;
}

export const VERSAO = 9;

export interface Sessao {
  v: typeof VERSAO;
  id: string;
  /** Verdadeiro enquanto a tela de abertura está aberta. */
  intro: boolean;
  passo: number;
  persona: Persona;
  aba: Aba;
  registro: Registro;
  rascunho: Rascunho;
  decisao: DecisaoMaria | null;
  uso: { revisoes: number };
}

export const CHAVE = "z-performance-sessao";

export function novoId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `s-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
}

export const ASSUNTO = ASSUNTO_CLIENTE_B;

export function rascunhoInicial(): Rascunho {
  return { corpo: SUGESTAO_CLIENTE_B, revisao: null, enviado: null };
}

export function sessaoInicial(): Sessao {
  return { v: VERSAO, id: novoId(), intro: true, passo: 0, persona: "joao", aba: "painel", registro: "nenhum", rascunho: rascunhoInicial(), decisao: null, uso: { revisoes: 0 } };
}

/**
 * Lê uma sessão salva. Qualquer coisa que não seja exatamente o formato desta versão
 * é descartada, para que textos e decisões de versões antigas nunca se misturem.
 */
export function sessaoSalva(bruto: unknown): Sessao | null {
  const o = bruto as Partial<Sessao> | null;
  if (!o || typeof o !== "object" || o.v !== VERSAO) return null;
  const r = o.rascunho as Partial<Rascunho> | undefined;
  const valida =
    typeof o.intro === "boolean" &&
    typeof o.id === "string" &&
    o.id.length >= 8 &&
    Number.isInteger(o.passo) &&
    (o.passo as number) >= 0 &&
    (o.passo as number) <= ULTIMO_PASSO &&
    (o.persona === "joao" || o.persona === "maria" || (o.persona === "lideranca" && o.passo === PASSO_LIDERANCA)) &&
    (o.aba === "painel" || o.aba === "slack") &&
    (o.registro === "nenhum" || o.registro === "anexado" || o.registro === "enviado") &&
    !!r &&
    typeof r.corpo === "string" &&
    (r.enviado === null || (typeof r.enviado === "object" && typeof r.enviado.corpo === "string" && typeof r.enviado.avaliacao === "object")) &&
    (r.revisao === null || (typeof r.revisao === "object" && typeof r.revisao.entrada === "string")) &&
    (o.decisao === null || (typeof o.decisao === "object" && ["junior", "pleno", "senior"].includes(o.decisao.escolha))) &&
    typeof o.uso === "object" &&
    o.uso !== null &&
    typeof o.uso.revisoes === "number";
  if (!valida) return null;
  // Um evento adiante exige as ações dos anteriores: sem elas, a sessão não é desta versão da história.
  if ((o.passo as number) > PASSO_CLIENTE_A && o.registro !== "enviado") return null;
  if ((o.passo as number) > PASSO_CLIENTE_B && !r!.enviado) return null;
  return o as Sessao;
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
 *   5 primeira medição, 16/Out           6 segunda medição, 30/Out (Evento 5.1)
 *   7 30/Out, com a recomendação e a decisão da Maria (Eventos 6 e 7)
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
    case "medicao2":
      return 6;
    default:
      return 7;
  }
}

const HOJE: Record<number, string> = { [-1]: "2026-08-21", 0: "2026-09-03", 1: "2026-09-04", 2: "2026-09-14", 3: "2026-09-21", 5: "2026-10-16", 6: "2026-10-30", 7: "2026-10-30" };

/** Data de referência: nada posterior a ela entra nos indicadores nem nas fontes. */
export const hojeDe = (s: Tempo): string => HOJE[momento(s)];

/**
 * A Maria recebe o resumo quando a quinzena fecha. Enquanto o People OS ainda está
 * conferindo os registros do Cliente A com o João (momento 0), ela vê a situação de 21/Ago.
 */
export const momentoMaria = (s: Tempo): number => (momento(s) === 0 ? -1 : momento(s));
export const hojeMaria = (s: Tempo): string => HOJE[momentoMaria(s)];

/* ------------------------------------------------------------------ */
/* Cliente A: o registro que o João apresentou                         */
/* ------------------------------------------------------------------ */

/** O João já enviou a captura ao People OS, no momento que a tela mostra? Antes do Evento 2, nunca. */
export const registroEnviado = (s: Pick<Sessao, "passo" | "registro">): boolean => s.passo >= PASSO_CLIENTE_A && s.registro === "enviado";

/** A captura está no campo de mensagem, ainda sem enviar. Só existe no Evento 2. */
export const registroAnexado = (s: Pick<Sessao, "passo" | "registro">): boolean => s.passo === PASSO_CLIENTE_A && s.registro === "anexado";

/* ------------------------------------------------------------------ */
/* Cliente B: o que o e-mail enviado comunicou                         */
/* ------------------------------------------------------------------ */

/** O e-mail enviado, visível só a partir do Evento 4. Rascunho e revisão recusada nunca contam. */
export const envio = (s: Tempo): Envio | null => (s.passo >= PASSO_CLIENTE_B ? s.rascunho.enviado : null);

export type SituacaoClienteB = Aplicacao | "pendente";

/** Como o aprendizado do Cliente A apareceu no e-mail enviado. "pendente" enquanto não há envio visível. */
export function situacaoClienteB(s: Tempo): SituacaoClienteB {
  const e = envio(s);
  return e ? classificar(e.avaliacao) : "pendente";
}

/**
 * Dois eventos pedem uma ação antes de avançar: enviar o registro no Cliente A e
 * enviar o e-mail no Cliente B. Com isso, todo evento seguinte tem as duas evidências.
 */
export function travaDoPasso(s: Pick<Sessao, "passo" | "registro" | "rascunho">): string | null {
  if (s.passo === PASSO_CLIENTE_A && s.registro !== "enviado") return "Para avançar, anexe e envie o arquivo na conversa do João.";
  if (s.passo === PASSO_CLIENTE_B && !s.rascunho.enviado) return "Para avançar, envie o e-mail ao Bruno.";
  return null;
}

export const podeAnexar = (s: Pick<Sessao, "passo" | "registro">) => s.passo === PASSO_CLIENTE_A && s.registro !== "enviado";
export const podeEscrever = (s: Tempo) => s.passo === PASSO_CLIENTE_B && !s.rascunho.enviado;

/* ------------------------------------------------------------------ */
/* A decisão da Maria                                                  */
/* ------------------------------------------------------------------ */

/** A decisão só aparece a partir do Evento 6. Refazer o e-mail apaga a decisão (ver `refazerEmail`). */
export const decisaoVigente = (s: Pick<Sessao, "passo" | "decisao">): DecisaoMaria | null => (s.passo >= PASSO_DECISAO ? s.decisao : null);

/* ------------------------------------------------------------------ */
/* Transições                                                          */
/* ------------------------------------------------------------------ */

/** Registra o envio simulado. O texto guardado é exatamente o que o João escolheu enviar. */
export function comEnvio(s: Sessao, corpo: string, origem: Origem, avaliacao: Avaliacao): Sessao {
  return { ...s, rascunho: { corpo, revisao: null, enviado: { assunto: ASSUNTO, corpo, em: Date.now(), origem, avaliacao } }, decisao: null };
}

/**
 * Refaz o e-mail: o envio anterior deixa de existir, e com ele tudo o que dependia
 * dele. A decisão da Maria é apagada, porque foi tomada com base em outra mensagem.
 */
export function refazerEmail(s: Sessao): Sessao {
  return { ...s, rascunho: rascunhoInicial(), decisao: null };
}
