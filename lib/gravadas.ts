/**
 * Respostas gravadas, usadas somente quando a IA da demonstração está inativa
 * (sem crédito, sem credencial ou com o serviço fora do ar).
 *
 * Como foram obtidas: em 12/12/2026, fora do site, um modelo Claude recebeu as
 * instruções atuais do agente (`sistemaEvidencia("inicial")` e
 * `sistemaRevisao("impacto_a_tempo")`), o mesmo formato de resposta e as mesmas
 * entradas que a demonstração envia: a captura `public/exemplos/whatsapp-terca.png`
 * e o e-mail sugerido ao Bruno. O texto abaixo é a resposta do modelo, sem edição.
 * Foram regravadas depois da revisão das instruções (o modelo deixou de opinar
 * sobre a leitura do caso e de escrever sobre a Aurora na revisão do e-mail).
 *
 * Não são chamadas feitas pelo servidor da demonstração e a interface nunca as
 * apresenta como resposta gerada na hora. A conclusão continua sendo calculada
 * pelas mesmas regras em código (`conciliar`), como em uma resposta ao vivo.
 */

import { conciliar, type AnaliseEvidencia, type RespostaEvidencia, type RevisaoEmail } from "./ai/tipos";
import { validarAnalise, validarRevisao } from "./ai/validacao";
import { SUGESTAO_BOSSA } from "./records";

export const GRAVADA_EM = "2026-12-12";

export const EXEMPLO_GRAVADO = { arquivo: "/exemplos/whatsapp-terca.png", nome: "whatsapp-terca.png" };

export const ANALISE_GRAVADA: AnaliseEvidencia = {
  "legivel": true,
  "tipo_registro": "captura_de_conversa",
  "transcricao": "[Separador de data: 25 de agosto de 2026]\nMensagem enviada, 19:12: \"André, preciso da planilha de fornecedores até quinta ao meio-dia. Sem ela, não conseguimos cadastrar os fornecedores na sexta para você testar o pedido na segunda.\"",
  "assunto": "planilha_fornecedores_aurora",
  "trecho": "Sem ela, não conseguimos cadastrar os fornecedores na sexta para você testar o pedido na segunda.",
  "mostra_prazo": true,
  "mostra_impacto": true,
  "momento": "antes_do_prazo",
  "momento_base": "data_visivel",
  "momento_detalhe": "A conversa traz o separador de data \"25 de agosto de 2026\" acima da mensagem, com carimbo de 19:12, o que cai na terça, dois dias antes do prazo de quinta, 27/08, 12h.",
  "comprova": "O registro mostra uma mensagem datada de 25 de agosto de 2026, 19:12, dirigida no texto ao André, que informa o prazo da planilha de fornecedores (quinta ao meio-dia) e explica o que dependia dela: o cadastro dos fornecedores na sexta e o teste do pedido na segunda.",
  "nao_comprova": "O registro não autentica quem enviou nem quem recebeu a mensagem, nem estabelece que o André a leu ou entendeu. Também não cita a Aurora pelo nome e não diz nada sobre a causa do atraso do teste.",
  "conclusao": "impacto_a_tempo",
  "mensagem": "Li a captura: ela traz a data de 25 de agosto de 2026, 19:12, e a mensagem \"Sem ela, não conseguimos cadastrar os fornecedores na sexta para você testar o pedido na segunda.\" Isso mostra que você explicou a consequência do atraso da planilha antes do prazo de quinta ao meio-dia. O aviso ficou fora do e-mail do projeto, que é o registro que a Aurora e a ABC consultam. A captura não comprova que o André recebeu ou leu a mensagem, e eu não tenho como autenticar remetente nem destinatário."
};

export const REVISAO_GRAVADA: RevisaoEmail = {
  "pronto_para_enviar": true,
  "resumo": "O rascunho já diz o que enviar, o prazo de quinta, 17/09, às 12h, e o que depende da planilha (importação na sexta e teste na segunda), então pode ser enviado como está.",
  "email_proposto": SUGESTAO_BOSSA,
  "mudancas": [],
  "tom": {
    "tem_observacao": false,
    "trecho": "",
    "leitura_possivel": "",
    "alternativa": ""
  },
  "original": {
    "prazo": "correto",
    "data_citada": "quinta, 17/09, às 12h",
    "impacto": "presente",
    "pedido": "claro"
  },
  "proposto": {
    "prazo": "correto",
    "data_citada": "quinta, 17/09, às 12h",
    "impacto": "presente",
    "pedido": "claro"
  }
};

export const MODELO_GRAVADO = "resposta gravada";

/** A leitura gravada do exemplo, no mesmo formato de uma resposta ao vivo e passando pela mesma regra. */
export function evidenciaGravada(): RespostaEvidencia {
  const { conclusao, divergiu } = conciliar(ANALISE_GRAVADA);
  const { analise, ajustada } = validarAnalise(ANALISE_GRAVADA);
  return { analise, conclusao, divergiu, trechoConfere: null, ajustada, modelo: MODELO_GRAVADO, ms: 0 };
}

/** A revisão gravada, passando pela mesma validação de uma revisão ao vivo. */
export const revisaoGravada = (): RevisaoEmail => validarRevisao(REVISAO_GRAVADA, SUGESTAO_BOSSA).revisao;

/** A revisão gravada vale só para o e-mail sugerido, palavra por palavra. */
export const valeRevisaoGravada = (corpo: string) => corpo.trim() === SUGESTAO_BOSSA;
