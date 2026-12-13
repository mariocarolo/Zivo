import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import * as z from "zod/v4";
import { avaliarComModelo, montarRevisao, type CriteriosModelo, type RevisaoModelo } from "../email";
import { ESFORCO, clienteIA } from "./cliente";
import { EsquemaAvaliacao, EsquemaRevisao } from "./esquemas";
import { entreMarcas, sistemaAvaliacao, sistemaRevisao } from "./prompts";
import type { RespostaAvaliacao, RespostaRevisao } from "./tipos";

/* ------------------------------ Erros ------------------------------ */

export class ErroModelo extends Error {
  constructor(
    mensagem: string,
    public codigo: "modelo" | "recusa" | "limite" = "modelo",
    public detalhe?: string,
    /** Só para o log do servidor. Nunca vai para o visitante. */
    public interno?: string,
    /** O serviço recusou por credencial ou crédito (HTTP 401, 402 ou 403). */
    public semAcesso = false,
  ) {
    super(mensagem);
  }
}

function traduzirErro(e: unknown): ErroModelo {
  if (e instanceof ErroModelo) return e;
  if (e instanceof Anthropic.RateLimitError) {
    return new ErroModelo("O serviço de IA está com muitas chamadas agora. Tente de novo em um minuto.", "limite");
  }
  if (e instanceof Anthropic.APIError) {
    const corpo = typeof e.message === "string" ? e.message.slice(0, 300) : "";
    if (e.status === 401 || e.status === 402 || e.status === 403) {
      return new ErroModelo(
        "O serviço de IA recusou a chamada do servidor.",
        "modelo",
        `HTTP ${e.status}. Quem publicou a demonstração precisa conferir a credencial e o crédito do serviço de IA.`,
        corpo,
        true,
      );
    }
    return new ErroModelo("O serviço de IA não respondeu como esperado.", "modelo", `HTTP ${e.status ?? "sem código"}.`, corpo);
  }
  return new ErroModelo("Não foi possível falar com o serviço de IA.", "modelo", undefined, e instanceof Error ? e.message.slice(0, 300) : undefined);
}

/** Primeiro objeto JSON do texto, do primeiro "{" ao último "}". */
function extrairJson(texto: string): unknown {
  const inicio = texto.indexOf("{");
  const fim = texto.lastIndexOf("}");
  if (inicio < 0 || fim <= inicio) throw new Error("sem JSON");
  return JSON.parse(texto.slice(inicio, fim + 1));
}

async function gerar<T>(
  sistema: string,
  conteudo: Anthropic.MessageParam["content"],
  esquema: z.ZodType<T>,
): Promise<{ dados: T; modelo: string; ms: number }> {
  const { client, modelo, rotulo } = await clienteIA();
  const inicio = Date.now();
  const mensagens: Anthropic.MessageParam[] = [{ role: "user", content: conteudo }];

  // Caminho principal: saída estruturada, validada pelo esquema.
  try {
    const resposta = await client.messages.parse({
      model: modelo,
      max_tokens: 4000,
      system: sistema,
      messages: mensagens,
      output_config: { effort: ESFORCO, format: zodOutputFormat(esquema) },
    });
    if (resposta.stop_reason === "refusal") throw new ErroModelo("O modelo se recusou a analisar este conteúdo.", "recusa");
    if (!resposta.parsed_output) throw new ErroModelo("O modelo devolveu uma resposta incompleta.", "modelo", `stop_reason=${resposta.stop_reason}`);
    return { dados: resposta.parsed_output, modelo: rotulo, ms: Date.now() - inicio };
  } catch (e) {
    // Só segue adiante se o serviço rejeitou o formato do pedido (HTTP 400), por exemplo
    // quando o intermediário não aceita o parâmetro de saída estruturada.
    if (!(e instanceof Anthropic.APIError) || e.status !== 400) throw traduzirErro(e);
    console.error("[ia] pedido estruturado rejeitado (400); nova chamada pedindo JSON no texto");
  }

  // Segunda chamada real ao mesmo modelo, com o mesmo conteúdo: pede o JSON no texto e valida com o mesmo esquema.
  try {
    const resposta = await client.messages.create({
      model: modelo,
      max_tokens: 4000,
      system: `${sistema}\n\nResponda somente com um objeto JSON válido, sem texto antes ou depois, seguindo este esquema JSON:\n${JSON.stringify(z.toJSONSchema(esquema))}`,
      messages: mensagens,
    });
    if (resposta.stop_reason === "refusal") throw new ErroModelo("O modelo se recusou a analisar este conteúdo.", "recusa");
    const texto = resposta.content.map((bloco) => (bloco.type === "text" ? bloco.text : "")).join("");
    let lido;
    try {
      lido = esquema.safeParse(extrairJson(texto));
    } catch {
      throw new ErroModelo("O modelo devolveu uma resposta que não consegui ler.", "modelo", `stop_reason=${resposta.stop_reason}`);
    }
    if (!lido.success) throw new ErroModelo("O modelo devolveu uma resposta fora do formato esperado.", "modelo");
    return { dados: lido.data, modelo: rotulo, ms: Date.now() - inicio };
  } catch (e) {
    throw traduzirErro(e);
  }
}

/* ------------------------------ Chamadas ------------------------------ */

/**
 * Revisão do rascunho. O modelo devolve critérios, um texto revisado e uma explicação
 * curta; o que chega à interface é o resultado da validação em código (lib/email.ts).
 * Uma resposta que não passa na validação é tratada como falha, nunca como revisão.
 */
export async function revisarEmail(corpo: string): Promise<RespostaRevisao> {
  const { dados, modelo, ms } = await gerar<RevisaoModelo>(sistemaRevisao(), [{ type: "text", text: `Rascunho do João, entre as marcas:\n\n${entreMarcas("rascunho", corpo)}` }], EsquemaRevisao);
  const resultado = montarRevisao(corpo, dados);
  if ("invalida" in resultado) {
    throw new ErroModelo("A revisão devolvida pelo modelo não passou na conferência do protótipo.", "modelo", undefined, resultado.invalida);
  }
  return { ...resultado, modelo, ms };
}

/** Classificação do texto que o João envia sem ter pedido revisão. Mesmos critérios, mesma conferência. */
export async function avaliarEmail(corpo: string): Promise<RespostaAvaliacao> {
  const { dados, modelo, ms } = await gerar<{ email: CriteriosModelo }>(sistemaAvaliacao(), [{ type: "text", text: `E-mail enviado pelo João, entre as marcas:\n\n${entreMarcas("email", corpo)}` }], EsquemaAvaliacao);
  return { avaliacao: avaliarComModelo(corpo, dados.email), modelo, ms };
}
