import { FORCA, type Conclusao, type FatosEmail, type LeituraAurora, type RespostaEvidencia, type RevisaoEmail } from "./ai/tipos";
import { ASSUNTO_BOSSA } from "./records";

export type Persona = "joao" | "maria";
export type Aba = "painel" | "slack";

/* ------------------------------------------------------------------ */
/* Os sete eventos da história                                         */
/* ------------------------------------------------------------------ */

export interface Passo {
  id: "aurora" | "quinzena" | "bossa-prazo" | "bossa-teste" | "bossa-uso" | "adocao-1" | "adocao-2";
  semana: number;
  /** Data de referência: nada posterior a ela aparece no painel. */
  hoje: string;
  titulo: string;
  guia: string;
  /** Onde o evento acontece; a interface oferece o atalho. */
  onde: { persona: Persona; aba: Aba };
}

export const PASSOS: Passo[] = [
  {
    id: "aurora",
    semana: 4,
    hoje: "2026-09-04",
    titulo: "O teste da Aurora atrasou dois dias. Que feedback o João merece receber?",
    guia: "O agente leu o cronograma e os três e-mails do João. Antes de concluir, pergunta se ele avisou o André por outro canal. Abra os e-mails. Depois use o exemplo ou anexe um registro seu e veja o que muda.",
    onde: { persona: "joao", aba: "slack" },
  },
  {
    id: "quinzena",
    semana: 4,
    hoje: "2026-09-04",
    titulo: "A quinzena fecha e a Maria recebe o relatório",
    guia: "A cada 15 dias a Maria recebe, de cada uma das 12 pessoas da equipe, o resultado e um exemplo de comportamento. O texto sobre o João depende do registro que você anexou. Até aqui ainda dá para anexar outro e ver o relatório mudar.",
    onde: { persona: "maria", aba: "painel" },
  },
  {
    id: "bossa-prazo",
    semana: 6,
    hoje: "2026-09-14",
    titulo: "Na Bossa, a planilha do Bruno vence na quinta",
    guia: "É a primeira entrega parecida com a da Aurora. Escreva o e-mail ao Bruno com as suas palavras. A revisão acontece uma vez, quando você salva o rascunho. Só o envio simulado conta como o que o João comunicou.",
    onde: { persona: "joao", aba: "slack" },
  },
  {
    id: "bossa-teste",
    semana: 7,
    hoje: "2026-09-21",
    titulo: "O teste da Bossa acontece na data combinada",
    guia: "As datas da Bossa são fixas na demonstração: o Bruno envia a planilha na quinta, qualquer que seja o e-mail. O que muda é o registro do comportamento do João, que vai para o relatório da Maria.",
    onde: { persona: "joao", aba: "slack" },
  },
  {
    id: "bossa-uso",
    semana: 8,
    hoje: "2026-10-02",
    titulo: "A Bossa começa a usar o sistema",
    guia: "Quatro de quatro marcos na data. A partir de agora a pergunta muda: as pessoas estão enviando pedidos de compra de verdade? A primeira medição leva 14 dias.",
    onde: { persona: "joao", aba: "painel" },
  },
  {
    id: "adocao-1",
    semana: 10,
    hoje: "2026-10-16",
    titulo: "Só 19 de 50 pessoas enviaram um pedido de compra",
    guia: "O João viu o uso baixo antes de a medição fechar e escreveu ao Bruno por conta própria. Abra o e-mail, a resposta, o convite da segunda turma e a exportação de uso.",
    onde: { persona: "joao", aba: "painel" },
  },
  {
    id: "adocao-2",
    semana: 12,
    hoje: "2026-10-30",
    titulo: "Depois da segunda turma, 41 de 50. A Maria decide o que delegar",
    guia: "O uso foi de 38% para 82%. O aumento veio depois do treinamento; os dados não dizem quanto dele se deve ao treinamento. Veja o relatório como Maria e tome a decisão.",
    onde: { persona: "maria", aba: "painel" },
  },
];

export const ULTIMO_PASSO = PASSOS.length - 1;
export const PASSO_BOSSA_PRAZO = 2;

/* ------------------------------------------------------------------ */
/* Estado da sessão de cada visitante (fica só no navegador)           */
/* ------------------------------------------------------------------ */

export interface Evidencia {
  id: string;
  nome: string;
  tipo: "imagem" | "texto";
  origem: "exemplo" | "upload";
  /** Miniatura (data URL pequena) ou começo do texto, para mostrar na conversa. */
  miniatura?: string;
  previa?: string;
  em: number;
  /** Leitura que valia antes deste registro, para mostrar o antes e o depois. */
  antes: LeituraAurora;
  resposta: RespostaEvidencia;
}

export type PontoBossa = "independente" | "com_apoio" | "ausente";

export interface Envio {
  assunto: string;
  corpo: string;
  em: number;
  fatos: FatosEmail;
  /** De onde veio o texto enviado. */
  caminho: "original" | "sugestao" | "editado" | "sem_revisao";
  /** O ponto de fundo (explicar o que depende do prazo) apareceu sem apoio, com apoio ou não apareceu. */
  ponto: PontoBossa;
}

export interface Rascunho {
  assunto: string;
  corpo: string;
  /** Último texto salvo. */
  salvo: string | null;
  revisao: { entrada: string; resultado: RevisaoEmail; modelo: string; ms: number; em: number } | null;
  /** Fatos do primeiro rascunho revisado: é o que o João escreveu antes de qualquer apoio. */
  primeira: FatosEmail | null;
  dispensada: boolean;
  enviado: Envio | null;
}

export interface Sessao {
  v: 4;
  id: string;
  passo: number;
  persona: Persona;
  aba: Aba;
  evidencias: Evidencia[];
  rascunho: Rascunho;
  decisao: { delegou: boolean; em: number } | null;
  uso: { evidencias: number; revisoes: number };
}

export const CHAVE = "abc-performance-sessao";

export function novoId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `s-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
}

export function sessaoInicial(): Sessao {
  return {
    v: 4,
    id: novoId(),
    passo: 0,
    persona: "joao",
    aba: "slack",
    evidencias: [],
    rascunho: { assunto: ASSUNTO_BOSSA, corpo: "", salvo: null, revisao: null, primeira: null, dispensada: false, enviado: null },
    decisao: null,
    uso: { evidencias: 0, revisoes: 0 },
  };
}

/* ------------------------------------------------------------------ */
/* Derivações                                                          */
/* ------------------------------------------------------------------ */

const LEITURA_POR_FORCA: LeituraAurora[] = ["inicial", "so_prazo", "impacto_sem_data", "impacto_a_tempo"];

/** A leitura do comportamento na Aurora é a mais forte entre os registros anexados. */
export function leituraAurora(s: Pick<Sessao, "evidencias">): LeituraAurora {
  const forca = s.evidencias.reduce((max, e) => Math.max(max, FORCA[e.resposta.conclusao]), 0);
  return LEITURA_POR_FORCA[forca];
}

/** O registro que sustenta a leitura atual, se houver. */
export function evidenciaDecisiva(s: Pick<Sessao, "evidencias">): Evidencia | null {
  let melhor: Evidencia | null = null;
  for (const e of s.evidencias) {
    const f = FORCA[e.resposta.conclusao];
    if (f > 0 && (!melhor || f > FORCA[melhor.resposta.conclusao])) melhor = e;
  }
  return melhor;
}

/** Leitura depois de somar um registro à leitura anterior. */
export function leituraDepois(antes: LeituraAurora, c: Conclusao): LeituraAurora {
  return LEITURA_POR_FORCA[Math.max(LEITURA_POR_FORCA.indexOf(antes), FORCA[c])];
}

export const MUDA_LEITURA = (c: Conclusao) => FORCA[c] > 0;

export type SituacaoBossa = PontoBossa | "nao_enviado" | "pendente";

/** O que o João comunicou ao Bruno. Só o envio simulado conta; rascunho salvo não. */
export function situacaoBossa(s: Pick<Sessao, "rascunho" | "passo">): SituacaoBossa {
  if (s.rascunho.enviado) return s.rascunho.enviado.ponto;
  return s.passo > PASSO_BOSSA_PRAZO ? "nao_enviado" : "pendente";
}

/**
 * Classifica o envio. `primeira` são os fatos do primeiro rascunho revisado
 * (o que o João escreveu sozinho); `houveRevisao` diz se ele viu alguma
 * sugestão antes de enviar.
 */
export function classificarPonto(fatosEnviados: FatosEmail, primeira: FatosEmail | null, houveRevisao: boolean): PontoBossa {
  if (fatosEnviados.impacto !== "presente") return "ausente";
  if (!houveRevisao || !primeira) return "independente";
  return primeira.impacto === "presente" ? "independente" : "com_apoio";
}

/** A evidência da Aurora só pode ser anexada até o fechamento da quinzena. */
export const podeAnexar = (s: Pick<Sessao, "passo">) => s.passo <= 1;
export const podeEscrever = (s: Pick<Sessao, "passo" | "rascunho">) => s.passo === PASSO_BOSSA_PRAZO && !s.rascunho.enviado;
