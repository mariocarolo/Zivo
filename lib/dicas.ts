/**
 * Dicas de desenvolvimento do painel do João.
 *
 * São textos fixos, escolhidos por regra a partir do momento da história e das
 * evidências já aceitas. Nenhuma chamada de IA é feita para gerá-las. Um evento
 * futuro nunca influencia uma dica anterior, e nenhuma dica fala de senioridade.
 *
 * Uma dica nunca pede ao João que evite o agente. Quando o trabalho entregue foi
 * adequado, a dica aponta para uma capacidade diferente; quando faltou algo, ela
 * nasce do que faltou no conteúdo, e não de como o texto foi produzido.
 */

import { fatosClienteA, orientacao } from "./fatos";
import type { KpiId } from "./records";
import { momento, situacaoClienteB, type Sessao } from "./sessao";

export type RegraDica = "formalizar" | "primeiro_email" | "engenharia" | "data_limite" | "pedido_claro" | "dependencias" | "conferir_data" | "comunicado";

export interface Dica {
  regra: RegraDica;
  kpi: KpiId;
  texto: string;
}

export const TEXTO_DICA: Record<RegraDica, string> = {
  formalizar: "Se combinar um prazo ou uma entrega por telefone ou por outro canal, formalize o que foi acordado por e-mail.",
  primeiro_email: "Ao pedir um dado ao cliente, explique já no primeiro e-mail o que depende do prazo.",
  engenharia: "Antes de confirmar o próximo cronograma, consulte a Engenharia sobre outras implantações previstas para o mesmo período.",
  data_limite: "Na próxima solicitação, informe também a data e a hora limite para o envio dos dados.",
  pedido_claro: "Na próxima solicitação, diga exatamente o que o cliente precisa enviar.",
  dependencias: "Na próxima solicitação, explique também quais atividades dependem do recebimento dos dados e o que pode acontecer se o prazo não for cumprido.",
  conferir_data: "Antes de enviar um prazo ao cliente, confira a data e a hora com o cronograma do projeto.",
  comunicado: "Que tal incluir no cronograma uma confirmação de que o cliente comunicou oficialmente o início da utilização do sistema aos colaboradores?",
};

/** A mesma orientação, no tom da conversa com o agente. */
export const DICA_NA_CONVERSA: Record<"formalizar" | "primeiro_email", string> = {
  formalizar: "Se o alinhamento for feito por telefone ou por outro canal, formalize o que foi combinado por e-mail.",
  primeiro_email: TEXTO_DICA.primeiro_email,
};

/** Sem evidência suficiente, não há dica. */
export function dicas(s: Sessao): Partial<Record<KpiId, Dica>> {
  const m = momento(s);
  const saida: Partial<Record<KpiId, Dica>> = {};
  const prazo = (regra: RegraDica) => (saida.prazos = { regra, kpi: "prazos", texto: TEXTO_DICA[regra] });

  if (m >= 3) {
    const env = s.rascunho.enviado;
    const sit = situacaoClienteB(s);
    if (sit === "aplicado") prazo("engenharia");
    else if (env && env.fatos.impacto !== "presente") prazo("dependencias");
    else if (env && env.fatos.prazo === "incorreto") prazo("conferir_data");
    else if (env && env.fatos.prazo === "ausente") prazo("data_limite");
    else if (env && env.fatos.pedido !== "claro") prazo("pedido_claro");
  } else if (m >= 1 || (m === 0 && s.evidencias.length > 0)) {
    // O feedback sobre o Cliente A só existe depois de o João responder à pergunta do agente.
    prazo(orientacao(fatosClienteA(s)));
  }

  if (m >= 5) saida.adocao = { regra: "comunicado", kpi: "adocao", texto: TEXTO_DICA.comunicado };

  return saida;
}
