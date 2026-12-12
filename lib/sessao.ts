import { FORCA, type Conclusao, type FatosEmail, type LeituraAurora, type RespostaEvidencia, type RevisaoEmail } from "./ai/tipos";
import { ASSUNTO_BOSSA, SUGESTAO_BOSSA } from "./records";

export type Persona = "joao" | "maria" | "lideranca";
export type Aba = "painel" | "slack";

/* ------------------------------------------------------------------ */
/* Três capítulos, sete eventos                                        */
/* ------------------------------------------------------------------ */

export const CAPITULOS = ["Entender o desempenho", "Desenvolver o colaborador", "Tomar melhores decisões"] as const;

export interface Passo {
  id: "inicio" | "aurora" | "equipe" | "bossa" | "adocao" | "decisao" | "lideranca";
  capitulo: 1 | 2 | 3;
  semanas: string;
  curto: string;
  titulo: string;
  /** Uma frase: o que fazer aqui. O detalhe fica nas telas e em "Sobre a demonstração". */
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
    id: "aurora",
    capitulo: 1,
    semanas: "Semana 4",
    curto: "Teste da Aurora",
    titulo: "O teste da Aurora atrasou dois dias. Que feedback o João merece receber?",
    guia: "Abra os e-mails e anexe um registro. A leitura do caso muda conforme o que ele mostra.",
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
    id: "bossa",
    capitulo: 2,
    semanas: "Semanas 6 e 7",
    curto: "E-mail da Bossa",
    titulo: "Na Bossa, a mesma dependência aparece de novo",
    guia: "Envie o e-mail ao Bruno: a sugestão do agente, um ajuste ou um texto seu. Só o envio conta.",
    onde: { persona: "joao", aba: "slack" },
  },
  {
    id: "adocao",
    capitulo: 2,
    semanas: "Semanas 8 a 10",
    curto: "Adoção e iniciativa",
    titulo: "Só 19 de 50 pessoas enviaram um pedido. O João agiu antes do aviso",
    guia: "Veja o que ele fez por conta própria e a dica para as próximas implantações.",
    onde: { persona: "joao", aba: "painel" },
  },
  {
    id: "decisao",
    capitulo: 3,
    semanas: "Semana 12",
    curto: "Decisão da Maria",
    titulo: "Quanta autonomia a Maria dá ao João no próximo cliente?",
    guia: "A recomendação depende do que o João fez na Bossa. A decisão é dela.",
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
export const PASSO_AURORA = 1;
export const PASSO_EQUIPE = 2;
export const PASSO_BOSSA = 3;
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
  /** Leitura que valia antes deste registro, para mostrar o antes e o depois. */
  antes: LeituraAurora;
  resposta: RespostaEvidencia;
}

/**
 * independente: o João escreveu a explicação sozinho; com_apoio: ela entrou depois da revisão;
 * sugerido: o texto enviado partiu da sugestão de e-mail do agente; ausente: não explicou.
 */
export type PontoBossa = "independente" | "com_apoio" | "sugerido" | "ausente";

export interface Envio {
  assunto: string;
  corpo: string;
  em: number;
  fatos: FatosEmail;
  /** De onde veio o texto enviado. */
  caminho: "original" | "sugestao" | "editado" | "sem_revisao";
  ponto: PontoBossa;
}

export interface Rascunho {
  assunto: string;
  corpo: string;
  /** Último texto salvo. */
  salvo: string | null;
  revisao: { entrada: string; resultado: RevisaoEmail; modelo: string; ms: number; em: number; gravada: boolean; ajustada?: boolean } | null;
  /** Fatos do primeiro rascunho do próprio João que foi revisado: o que ele escreveu antes de qualquer apoio. */
  primeira: FatosEmail | null;
  dispensada: boolean;
  enviado: Envio | null;
}

/** Quanta supervisão acompanha a reunião inicial do próximo cliente. */
export type NivelDelegacao = "autonomia" | "pauta_previa" | "conjunta";

export interface DecisaoMaria {
  escolha: NivelDelegacao | "nao_delegar";
  /** Evidências que valiam quando a decisão foi tomada. Se mudarem, a decisão pede reconfirmação. */
  base: string;
  em: number;
}

export interface Sessao {
  v: 6;
  id: string;
  /** Verdadeiro enquanto a tela de apresentação da ABC Software está aberta. */
  intro: boolean;
  passo: number;
  persona: Persona;
  aba: Aba;
  evidencias: Evidencia[];
  /** O João sinalizou que a interpretação que vai para a Maria está incorreta. */
  contestada: boolean;
  rascunho: Rascunho;
  decisao: DecisaoMaria | null;
  /** A liderança encaminhou a proposta de processo para validação (simulação). */
  proposta: boolean;
  uso: { evidencias: number; revisoes: number };
}

export const CHAVE = "abc-performance-sessao";

export function novoId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `s-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
}

export function rascunhoInicial(): Rascunho {
  return { assunto: ASSUNTO_BOSSA, corpo: SUGESTAO_BOSSA, salvo: null, revisao: null, primeira: null, dispensada: false, enviado: null };
}

export function sessaoInicial(): Sessao {
  return {
    v: 6,
    id: novoId(),
    intro: true,
    passo: 0,
    persona: "joao",
    aba: "painel",
    evidencias: [],
    contestada: false,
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
 *  -1 sexta 21/08 (semana 2)        0 Aurora, 03 e 04/09        1 quinzena fechada em 04/09
 *   2 Bossa, 14/09, antes do envio  3 Bossa, 21/09, depois do envio
 *   5 primeira medição, 16/10       6 segunda medição, 30/10
 */
export function momento(s: Tempo): number {
  switch (PASSOS[s.passo].id) {
    case "inicio":
      return -1;
    case "aurora":
      return 0;
    case "equipe":
      return 1;
    case "bossa":
      return s.rascunho.enviado ? 3 : 2;
    case "adocao":
      return 5;
    default:
      return 6;
  }
}

const HOJE: Record<number, string> = { [-1]: "2026-08-21", 0: "2026-09-04", 1: "2026-09-04", 2: "2026-09-14", 3: "2026-09-21", 5: "2026-10-16", 6: "2026-10-30" };

/** Data de referência: nada posterior a ela entra nos indicadores nem nas fontes. */
export const hojeDe = (s: Tempo): string => HOJE[momento(s)];

/* ------------------------------------------------------------------ */
/* Derivações                                                          */
/* ------------------------------------------------------------------ */

const LEITURA_POR_FORCA: LeituraAurora[] = ["inicial", "so_prazo", "impacto_sem_data", "impacto_a_tempo"];

type ComEvidencias = Pick<Sessao, "evidencias" | "passo">;

/** Registros que já existem no momento atual: antes do evento da Aurora, nenhum. */
const registros = (s: ComEvidencias) => (s.passo < PASSO_AURORA ? [] : s.evidencias);

/** A leitura do comportamento na Aurora é a mais forte entre os registros anexados. */
export function leituraAurora(s: ComEvidencias): LeituraAurora {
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

/** O João discorda da interpretação registrada. Só vale a partir do evento da Aurora. */
export const leituraContestada = (s: Pick<Sessao, "passo" | "contestada">): boolean => s.passo >= PASSO_AURORA && s.contestada;

/** Leitura depois de somar um registro à leitura anterior. */
export function leituraDepois(antes: LeituraAurora, c: Conclusao): LeituraAurora {
  return LEITURA_POR_FORCA[Math.max(LEITURA_POR_FORCA.indexOf(antes), FORCA[c])];
}

export const MUDA_LEITURA = (c: Conclusao) => FORCA[c] > 0;

export type SituacaoBossa = PontoBossa | "nao_enviado" | "pendente";

/**
 * O que o João comunicou ao Bruno. Só o envio simulado conta; rascunho salvo não.
 * Antes da semana da Bossa nada aparece, mesmo que o visitante tenha voltado no roteiro.
 */
export function situacaoBossa(s: Tempo): SituacaoBossa {
  if (s.passo < PASSO_BOSSA) return "pendente";
  if (s.rascunho.enviado) return s.rascunho.enviado.ponto;
  return s.passo > PASSO_BOSSA ? "nao_enviado" : "pendente";
}

const palavras = (t: string) =>
  t
    .toLowerCase()
    .replace(/[^\p{L}\p{N}/]+/gu, " ")
    .trim()
    .split(" ")
    .filter(Boolean);

const TRECHO_COMUM = 8;

/**
 * O texto partiu da sugestão de e-mail do agente? Regra fixa: sim, se ele repete
 * pelo menos oito palavras seguidas da sugestão.
 */
export function partiuDaSugestao(texto: string): boolean {
  const sugestao = palavras(SUGESTAO_BOSSA);
  const alvo = ` ${palavras(texto).join(" ")} `;
  for (let i = 0; i + TRECHO_COMUM <= sugestao.length; i++) {
    if (alvo.includes(` ${sugestao.slice(i, i + TRECHO_COMUM).join(" ")} `)) return true;
  }
  return false;
}

/**
 * Classifica o envio. `primeira` são os fatos do primeiro rascunho do próprio João
 * que foi revisado; `houveRevisao` diz se ele viu alguma revisão antes de enviar;
 * `daSugestao` diz se o texto enviado partiu da sugestão de e-mail do agente.
 */
export function classificarPonto(fatosEnviados: FatosEmail, primeira: FatosEmail | null, houveRevisao: boolean, daSugestao = false): PontoBossa {
  if (fatosEnviados.impacto !== "presente") return "ausente";
  if (daSugestao) return "sugerido";
  if (!houveRevisao || !primeira) return "independente";
  return primeira.impacto === "presente" ? "independente" : "com_apoio";
}

/**
 * Para fins de demonstração, dois eventos pedem uma ação antes de avançar:
 * anexar um registro na Aurora e simular o envio do e-mail na Bossa.
 */
export function travaDoPasso(s: Pick<Sessao, "passo" | "evidencias" | "rascunho">): string | null {
  if (s.passo === PASSO_AURORA && s.evidencias.length === 0) return "Para avançar, anexe um registro na conversa do João.";
  if (s.passo === PASSO_BOSSA && !s.rascunho.enviado) return "Para avançar, simule o envio do e-mail ao Bruno.";
  return null;
}

/** A evidência da Aurora pode ser anexada até a Maria abrir o resumo da quinzena. */
export const podeAnexar = (s: Pick<Sessao, "passo">) => s.passo === PASSO_AURORA || s.passo === PASSO_EQUIPE;
export const podeEscrever = (s: Tempo) => s.passo === PASSO_BOSSA && !s.rascunho.enviado;

/* ------------------------------------------------------------------ */
/* A decisão da Maria e as evidências em que ela se apoiou             */
/* ------------------------------------------------------------------ */

type ParaDecisao = Pick<Sessao, "evidencias" | "contestada" | "rascunho" | "passo" | "decisao">;

/** Resumo das evidências que sustentam a recomendação de delegação. */
export function baseDaDecisao(s: Pick<Sessao, "evidencias" | "contestada" | "rascunho">): string {
  const env = s.rascunho.enviado;
  const leitura = leituraAurora({ evidencias: s.evidencias, passo: ULTIMO_PASSO });
  return [leitura, s.contestada ? "contestada" : "aceita", env?.ponto ?? "sem_envio", env?.fatos.prazo ?? "-"].join("|");
}

/** A decisão só vale enquanto as evidências forem as mesmas, e só aparece a partir da semana 12. */
export function decisaoVigente(s: ParaDecisao): DecisaoMaria | null {
  if (!s.decisao || s.passo < PASSO_DECISAO) return null;
  return s.decisao.base === baseDaDecisao(s) ? s.decisao : null;
}

/** Havia uma decisão, mas o visitante voltou e mudou as evidências: ela precisa ser reconfirmada. */
export const decisaoDesatualizada = (s: ParaDecisao): boolean => !!s.decisao && s.passo >= PASSO_DECISAO && s.decisao.base !== baseDaDecisao(s);
