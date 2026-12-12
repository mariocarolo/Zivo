/**
 * Respostas gravadas, usadas somente quando a IA da demonstração está inativa
 * (sem crédito, sem credencial ou com o serviço fora do ar).
 *
 * Como foram obtidas: em 12/12/2026, fora do site, um modelo Claude recebeu as
 * mesmas instruções do agente (`sistemaEvidencia("inicial")` e
 * `sistemaRevisao("impacto_a_tempo")`), o mesmo formato de resposta e as mesmas
 * entradas que a demonstração envia: a captura `public/exemplos/whatsapp-terca.png`
 * e o e-mail sugerido ao Bruno. O texto abaixo é a resposta do modelo, sem edição.
 *
 * Não são chamadas feitas pelo servidor da demonstração e a interface nunca as
 * apresenta como resposta gerada na hora. A conclusão continua sendo calculada
 * pelas mesmas regras em código (`conciliar`), como em uma resposta ao vivo.
 */

import { conciliar, type AnaliseEvidencia, type RespostaEvidencia, type RevisaoEmail } from "./ai/tipos";
import { SUGESTAO_BOSSA } from "./records";

export const GRAVADA_EM = "2026-12-12";

export const EXEMPLO_GRAVADO = { arquivo: "/exemplos/whatsapp-terca.png", nome: "whatsapp-terca.png" };

export const ANALISE_GRAVADA: AnaliseEvidencia = {
  legivel: true,
  tipo_registro: "captura_de_conversa",
  transcricao:
    '[Separador de data: 25 de agosto de 2026]\nMensagem enviada, 19:12: "André, preciso da planilha de fornecedores até quinta ao meio-dia. Sem ela, não conseguimos cadastrar os fornecedores na sexta para você testar o pedido na segunda."',
  assunto: "planilha_fornecedores_aurora",
  trecho: "André, preciso da planilha de fornecedores até quinta ao meio-dia. Sem ela, não conseguimos cadastrar os fornecedores na sexta para você testar o pedido na segunda.",
  mostra_prazo: true,
  mostra_impacto: true,
  momento: "antes_do_prazo",
  momento_base: "data_visivel",
  momento_detalhe:
    "O separador da conversa mostra 25 de agosto de 2026 e a mensagem tem carimbo 19:12, ou seja, terça à noite, antes do prazo de quinta, 27/08, 12h.",
  comprova:
    "O registro mostra uma mensagem com data visível de 25/08/2026, antes do prazo, dirigida ao André dentro do texto, que pede a planilha de fornecedores até quinta ao meio-dia e explica que sem ela o cadastro de sexta e o teste do pedido de segunda ficam inviáveis.",
  nao_comprova:
    "O registro não mostra que a mensagem foi lida pelo André nem que ela está no e-mail do projeto; e não muda a data em que o teste aconteceu, quarta, 02/09.",
  conclusao: "impacto_a_tempo",
  mensagem:
    'Li a captura de 25 de agosto de 2026, às 19:12, em que você escreve ao André: "Sem ela, não conseguimos cadastrar os fornecedores na sexta para você testar o pedido na segunda." Isso comprova que você explicou a consequência do atraso antes do prazo de quinta ao meio-dia, então a minha leitura muda nesse ponto. O que ela não comprova é que o André leu a mensagem, e o aviso ficou fora do e-mail do projeto, que é o registro que a Aurora e a ABC consultam. A data em que o teste aconteceu continua sendo quarta, 02/09.',
};

export const REVISAO_GRAVADA: RevisaoEmail = {
  pronto_para_enviar: true,
  resumo:
    "O rascunho já diz o que enviar, traz o prazo certo (quinta, 17/09, às 12h) e mostra que a importação de sexta e o teste de segunda dependem da planilha, então pode ser enviado como está.",
  email_proposto: SUGESTAO_BOSSA,
  mudancas: [],
  tom: { tem_observacao: false, trecho: "", leitura_possivel: "", alternativa: "" },
  original: { prazo: "correto", data_citada: "até quinta, 17/09, às 12h", impacto: "presente", pedido: "claro" },
  proposto: { prazo: "correto", data_citada: "até quinta, 17/09, às 12h", impacto: "presente", pedido: "claro" },
};

export const MODELO_GRAVADO = "resposta gravada";

/** A leitura gravada do exemplo, no mesmo formato de uma resposta ao vivo e passando pela mesma regra. */
export function evidenciaGravada(): RespostaEvidencia {
  const { conclusao, divergiu } = conciliar(ANALISE_GRAVADA);
  return { analise: ANALISE_GRAVADA, conclusao, divergiu, trechoConfere: null, modelo: MODELO_GRAVADO, ms: 0 };
}

/** A revisão gravada vale só para o e-mail sugerido, palavra por palavra. */
export const valeRevisaoGravada = (corpo: string) => corpo.trim() === SUGESTAO_BOSSA;
