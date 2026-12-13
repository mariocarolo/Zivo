/**
 * Dicas do painel do João. Textos fixos, escolhidos por regra a partir do momento
 * da história e do que já aconteceu. Nenhuma chamada de IA. Um evento futuro nunca
 * influencia uma dica anterior, e nenhuma dica fala de senioridade ou compara o
 * João com colegas.
 */

import { ausentes, classificar, pontos } from "./email";
import type { KpiId } from "./records";
import { envio, momento, registroEnviado, type Sessao } from "./sessao";

/** A dica do Cliente A, igual à da conversa com o People OS. */
export const DICA_CLIENTE_A =
  "ao solicitar uma entrega, explique o prazo, o que depende dela e qual será o impacto de um eventual atraso. Formalize essas informações pelo e-mail do projeto.";

const maiuscula = (t: string) => t[0].toUpperCase() + t.slice(1);

export function dicas(s: Sessao): Partial<Record<KpiId, string>> {
  const m = momento(s);
  const saida: Partial<Record<KpiId, string>> = {};
  const e = envio(s);

  if (m >= 3 && e) {
    const a = e.avaliacao;
    const sit = classificar(a);
    if (sit === "completa") saida.prazos = "Mantenha esse padrão nas próximas solicitações: prazo, dependência e impacto, sempre antes do vencimento.";
    else if (a.prazo === "incorreto") saida.prazos = "Antes de enviar um prazo ao cliente, confira a data e a hora no cronograma do projeto.";
    else if (ausentes(a).length) saida.prazos = `Na próxima solicitação, informe também ${pontos(ausentes(a))}.`;
    else saida.prazos = "Na próxima solicitação, use só as informações que constam do cronograma do projeto.";
  } else if (m >= 0 && registroEnviado(s)) {
    // O feedback sobre o Cliente A só existe depois de o João responder à pergunta do People OS.
    saida.prazos = maiuscula(DICA_CLIENTE_A);
  }

  if (m >= 5) saida.adocao = "Antes do próximo treinamento, confirme com o cliente se o convite chegou a todas as equipes.";
  return saida;
}
