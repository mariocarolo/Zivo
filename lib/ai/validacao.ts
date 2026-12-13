/**
 * Validação determinística do texto que o modelo escreve.
 *
 * O modelo extrai fatos e redige explicações. Ele não decide o que o Cliente A
 * significou, não diz se a leitura do caso mudou e não atribui causa ao atraso:
 * essas conclusões são texto fixo, escolhido por regra (ver `lib/fatos.ts` e
 * `lib/textos.ts`). As funções abaixo retiram do texto livre do modelo qualquer
 * frase que entre nesses assuntos, antes de a resposta chegar à interface. Valem
 * igualmente para as respostas ao vivo e para as gravadas.
 */

import type { AnaliseEvidencia, RevisaoEmail } from "./tipos";

/** Divide em frases sem quebrar abreviações de data como "17/Set" ou "12h". */
export function frases(texto: string): string[] {
  return texto
    .split(/(?<=[.!?…])\s+(?=[\p{Lu}"“(])/u)
    .map((f) => f.trim())
    .filter(Boolean);
}

/**
 * Menção ao Cliente A ou ao contato dele. "Cliente A" exige o A maiúsculo e isolado,
 * para não confundir com "ao cliente a planilha". `\b` não reconhece letras acentuadas:
 * o fim de "André" é marcado pela ausência de outra letra.
 */
const MENCIONA_CLIENTE_A = /(?<!\p{L})[Cc]liente A(?![\p{L}\p{N}])|(?<!\p{L})[Aa]ndr[ée](?!\p{L})/u;

/** O modelo afirma se a leitura do caso muda ou não: quem diz isso é a regra em código. */
const FALA_DA_LEITURA =
  /\b(minha|nossa) leitura\b|\bleitura (do caso|anterior|atual|inicial)\b|\b(muda|mudou|mudam|altera|alterou|mantenho|mantém|confirma|confirmou|revejo|revi|atualizo|atualizei)\s+(a |essa |esta )?leitura\b|\ba leitura\s+(não\s+)?(muda|mudou|fica|continua|permanece|segue|se mantém|está mantida|é mantida)\b|\bfica como estava\b/i;

/** Atribuição de causa ao atraso. Os registros não estabelecem causa. */
const ATRIBUI_CAUSA =
  /(atras\w+|remarca\w+)[^.!?]{0,80}\b(por causa|porque|por conta|devido|em razão|em função|graças|culpa|causad\w+|provocad\w+|motivad\w+)\b|\b(por causa|porque|por conta|devido|em razão|em função|culpa|causou|provocou|levou a|resultou n\w+|fez com que)\b[^.!?]{0,80}(atras\w+|remarca\w+)|\b(falta|ausência) (de|da|dessa|desse|do) (aviso|explicação|comunicação)[^.!?]{0,60}(atras\w+|remarca\w+)|(atras\w+|remarca\w+)[^.!?]{0,60}\b(falta|ausência) (de|da|dessa|desse|do) (aviso|explicação|comunicação)/i;

const sem = (texto: string, proibidas: RegExp[]): string =>
  frases(texto)
    .filter((f) => !proibidas.some((r) => r.test(f)))
    .join(" ");

/** Texto da revisão do e-mail do Cliente B: nenhuma frase sobre o Cliente A, nenhuma atribuição de causa. */
export const semClienteA = (texto: string): string => sem(texto, [MENCIONA_CLIENTE_A, ATRIBUI_CAUSA]);

/** O que o modelo diz que o registro comprova ou não: sem veredito sobre a leitura e sem causa do atraso. */
export const semVeredito = (texto: string): string => sem(texto, [FALA_DA_LEITURA, ATRIBUI_CAUSA]);

const PORQUE_PADRAO: Record<RevisaoEmail["mudancas"][number]["fonte"], string> = {
  cronograma_planilha: "O cronograma do Cliente B marca o envio da planilha para quinta, 17/Set, às 12h.",
  cronograma_importacao: "A Engenharia reservou a sexta, 18/Set, para importar os fornecedores.",
  cronograma_teste: "O teste com Compras do Cliente B está marcado para segunda, 21/Set.",
  papel_do_bruno: "Só o Cliente B pode confirmar quais fornecedores autoriza.",
};

/**
 * Aplica a validação à revisão. `rascunho` é o texto que o João escreveu: se ele
 * mesmo citou o Cliente A no e-mail, a proposta pode manter; se não citou, a proposta
 * não pode introduzir outro cliente em um e-mail para o Cliente B.
 */
export function validarRevisao(r: RevisaoEmail, rascunho: string): { revisao: RevisaoEmail; ajustada: boolean } {
  const resumo = semClienteA(r.resumo) || (r.pronto_para_enviar ? "O e-mail já diz o que enviar, até quando e o que depende do prazo." : "Veja abaixo o que o Bruno ainda precisa saber para agir.");
  const mudancas = r.mudancas.map((m) => ({
    ...m,
    o_que: semClienteA(m.o_que) || "Ajuste no texto",
    por_que: semClienteA(m.por_que) || PORQUE_PADRAO[m.fonte],
  }));
  const proposto = MENCIONA_CLIENTE_A.test(rascunho) ? r.email_proposto : sem(r.email_proposto, [MENCIONA_CLIENTE_A]) || rascunho;
  const tom = r.tom.tem_observacao
    ? { ...r.tom, leitura_possivel: semClienteA(r.tom.leitura_possivel), alternativa: semClienteA(r.tom.alternativa) }
    : r.tom;
  const revisao: RevisaoEmail = { ...r, resumo, mudancas, email_proposto: proposto, tom: tom.tem_observacao && !tom.leitura_possivel ? { tem_observacao: false, trecho: "", leitura_possivel: "", alternativa: "" } : tom };
  const ajustada = JSON.stringify(revisao) !== JSON.stringify(r);
  return { revisao, ajustada };
}

/** Aplica a validação à leitura do registro. Os fatos extraídos não mudam; só os textos livres. */
export function validarAnalise(a: AnaliseEvidencia): { analise: AnaliseEvidencia; ajustada: boolean } {
  const analise: AnaliseEvidencia = {
    ...a,
    comprova: semVeredito(a.comprova),
    nao_comprova: semVeredito(a.nao_comprova),
    momento_detalhe: semVeredito(a.momento_detalhe),
  };
  return { analise, ajustada: analise.comprova !== a.comprova || analise.nao_comprova !== a.nao_comprova || analise.momento_detalhe !== a.momento_detalhe };
}
