/**
 * Tipos compartilhados entre o servidor (rota de revisão do e-mail) e a interface.
 * A única interação com IA ao vivo da demonstração é a revisão do e-mail do Evento 4.
 */

import type { Avaliacao, ResultadoRevisao } from "../email";

/** Resposta a "revisar": a avaliação do rascunho e, se for o caso, a versão revisada. */
export interface RespostaRevisao extends ResultadoRevisao {
  modelo: string;
  ms: number;
}

/** Resposta a "avaliar": só os critérios do texto que está sendo enviado. */
export interface RespostaAvaliacao {
  avaliacao: Avaliacao;
  modelo: string;
  ms: number;
}

export interface ErroApi {
  erro: string;
  codigo: "limite" | "entrada" | "configuracao" | "modelo" | "recusa";
  detalhe?: string;
}

/* Limites públicos, usados pelo cliente e pelo servidor. */
export const LIMITES = {
  emailCaracteres: 4_000,
  revisoesPorSessao: 12,
} as const;
