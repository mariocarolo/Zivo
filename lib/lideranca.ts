/**
 * Perspectiva da liderança (CEO e CHRO), no Evento 7: só a equipe de dez pessoas
 * da Maria, em números. Sem ranking, sem nota individual e sem IA.
 *
 * Os totais são os mesmos da visão da Maria (lib/equipe.ts). A linha de progresso
 * só existe quando o e-mail de fato enviado ao Cliente B a sustenta.
 */

import { classificar, COM_APOIO, pontos, presentes } from "./email";
import { equipe, type VisaoEquipe } from "./equipe";
import { envio, type Sessao } from "./sessao";

export interface VisaoLideranca {
  equipe: VisaoEquipe;
  /** Uma linha sobre o progresso do João na comunicação com o Cliente B. Nula quando o e-mail enviado não a sustenta. */
  progresso: string | null;
}

export function progressoNoClienteB(s: Sessao): string | null {
  const e = envio(s);
  if (!e) return null;
  const sit = classificar(e.avaliacao);
  if (sit === "completa") {
    const apoio = COM_APOIO[e.origem];
    return `Na comunicação com o Cliente B, João antecipou o prazo, a dependência da Engenharia e o impacto de um atraso${apoio ? ` ${apoio}` : ""}.`;
  }
  // Aplicação parcial: só o que está no texto enviado entra na linha.
  if (sit === "parcial" && !e.avaliacao.semApoio) return `Na comunicação com o Cliente B, João antecipou ${pontos(presentes(e.avaliacao))}.`;
  return null;
}

export function lideranca(s: Sessao): VisaoLideranca {
  return { equipe: equipe(s, 6), progresso: progressoNoClienteB(s) };
}

/** O fechamento da demonstração: três benefícios, um por público. Texto fixo. */
export const IMPACTO_ESPERADO: { publico: string; texto: string }[] = [
  { publico: "Gestores", texto: "Menos tempo consolidando avaliações e mais tempo para orientar a equipe e decidir onde intervir." },
  { publico: "Colaboradores", texto: "Feedback enquanto a situação ainda é recente e apoio para aplicar o aprendizado na próxima oportunidade." },
  { publico: "Liderança", texto: "Visibilidade sobre riscos e oportunidades de desenvolvimento ao longo do ano, sem esperar o fim do semestre." },
];
