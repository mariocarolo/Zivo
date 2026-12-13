/**
 * Respostas gravadas, usadas somente quando a IA da demonstração está inativa.
 *
 * Como foram obtidas: em 13/Dez de 2026, fora do site, um modelo Claude recebeu as
 * instruções atuais do agente (`sistemaEvidencia("inicial")` e
 * `sistemaRevisao("impacto_a_tempo")`), o mesmo formato de resposta e as mesmas
 * entradas que a demonstração envia: a captura `public/exemplos/whatsapp-terca.png`
 * e o e-mail sugerido ao Bruno. O conteúdo abaixo é a resposta do modelo, sem edição.
 *
 * Não são chamadas feitas pelo servidor da demonstração, e a interface nunca as
 * apresenta como resposta gerada na hora. A conclusão continua sendo calculada
 * pelas mesmas regras em código (`conciliar`), como em uma resposta ao vivo.
 */

import { conciliar, type AnaliseEvidencia, type RespostaEvidencia, type RevisaoEmail } from "./ai/tipos";
import { validarAnalise, validarRevisao } from "./ai/validacao";
import { SUGESTAO_CLIENTE_B } from "./records";

export const GRAVADA_EM = "2026-12-13";

export const EXEMPLO_GRAVADO = { arquivo: "/exemplos/whatsapp-terca.png", nome: "whatsapp-terca.png" };

export const ANALISE_GRAVADA: AnaliseEvidencia = {
  "legivel": true,
  "tipo_registro": "captura_de_conversa",
  "transcricao": "terça-feira, 25/Ago\nAndré, preciso da planilha de fornecedores até quinta, às 12h. Sem ela, não conseguimos cadastrar os fornecedores na sexta para você testar o pedido na segunda.\n19:12",
  "assunto": "planilha_fornecedores_cliente_a",
  "trecho": "Sem ela, não conseguimos cadastrar os fornecedores na sexta para você testar o pedido na segunda.",
  "mostra_prazo": true,
  "mostra_impacto": true,
  "momento": "antes_do_prazo",
  "momento_base": "data_visivel",
  "momento_detalhe": "O separador de data da conversa mostra terça-feira, 25/Ago, e a mensagem tem carimbo de 19h12, o que fica antes do prazo de quinta, 27/Ago, às 12h.",
  "comprova": "O registro mostra uma mensagem que se dirige a André no próprio texto, pede a planilha de fornecedores até quinta, às 12h, e explica que sem ela não há cadastro dos fornecedores na sexta para o teste do pedido na segunda. O separador de data da conversa indica terça-feira, 25/Ago.",
  "nao_comprova": "O registro não comprova quem enviou nem quem recebeu a mensagem, nem que o André a leu ou entendeu. O separador de data não mostra o ano e o texto não cita o Cliente A pelo nome.",
  "conclusao": "impacto_a_tempo"
};

export const REVISAO_GRAVADA: RevisaoEmail = {
  "pronto_para_enviar": true,
  "resumo": "O rascunho já diz o que enviar, o prazo de quinta, 17/Set, às 12h, e o que depende da planilha, então pode ser enviado como está.",
  "email_proposto": SUGESTAO_CLIENTE_B,
  "mudancas": [],
  "tom": {
    "tem_observacao": false,
    "trecho": "",
    "leitura_possivel": "",
    "alternativa": ""
  },
  "original": {
    "prazo": "correto",
    "data_citada": "quinta, 17/Set, às 12h",
    "impacto": "presente",
    "pedido": "claro"
  },
  "proposto": {
    "prazo": "correto",
    "data_citada": "quinta, 17/Set, às 12h",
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
export const revisaoGravada = (): RevisaoEmail => validarRevisao(REVISAO_GRAVADA, SUGESTAO_CLIENTE_B).revisao;

/** A revisão gravada vale só para o e-mail sugerido, palavra por palavra. */
export const valeRevisaoGravada = (corpo: string) => corpo.trim() === SUGESTAO_CLIENTE_B;
