import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import * as z from "zod/v4";
import { ESFORCO, clienteIA } from "./cliente";
import { sistemaEvidencia, sistemaRegistro, sistemaRevisao } from "./prompts";
import {
  conciliar,
  type AnaliseEvidencia,
  type EntradaEvidencia,
  type FatosEmail,
  type LeituraAurora,
  type RespostaEvidencia,
  type RespostaRegistro,
  type RespostaRevisao,
  type RevisaoEmail,
} from "./tipos";

/* ------------------------------ Esquemas ------------------------------ */

const EsquemaEvidencia = z.object({
  legivel: z.boolean(),
  tipo_registro: z.enum(["captura_de_conversa", "email", "outro"]),
  transcricao: z.string(),
  assunto: z.enum(["planilha_fornecedores_aurora", "outro_cliente_ou_projeto", "outro_assunto", "indeterminado"]),
  trecho: z.string(),
  mostra_prazo: z.boolean(),
  mostra_impacto: z.boolean(),
  momento: z.enum(["antes_do_prazo", "depois_do_prazo", "indeterminado"]),
  momento_base: z.enum(["data_visivel", "inferido_do_texto", "sem_indicacao"]),
  momento_detalhe: z.string(),
  comprova: z.string(),
  nao_comprova: z.string(),
  conclusao: z.enum(["impacto_a_tempo", "impacto_sem_data", "so_prazo", "fora_do_prazo", "outro_cliente", "sem_relacao", "ilegivel"]),
  mensagem: z.string(),
});

const EsquemaFatos = z.object({
  prazo: z.enum(["correto", "incorreto", "ausente"]),
  data_citada: z.string(),
  impacto: z.enum(["presente", "ausente"]),
  pedido: z.enum(["claro", "vago"]),
});

const EsquemaRevisao = z.object({
  pronto_para_enviar: z.boolean(),
  resumo: z.string(),
  email_proposto: z.string(),
  mudancas: z.array(
    z.object({
      o_que: z.string(),
      por_que: z.string(),
      fonte: z.enum(["cronograma_planilha", "cronograma_importacao", "cronograma_teste", "papel_do_bruno", "aprendizado_aurora"]),
    }),
  ),
  tom: z.object({ tem_observacao: z.boolean(), trecho: z.string(), leitura_possivel: z.string(), alternativa: z.string() }),
  original: EsquemaFatos,
  proposto: EsquemaFatos,
});

/* ------------------------------ Erros ------------------------------ */

export class ErroModelo extends Error {
  constructor(
    mensagem: string,
    public codigo: "modelo" | "recusa" | "limite" = "modelo",
    public detalhe?: string,
    /** Só para o log do servidor. Nunca vai para o visitante. */
    public interno?: string,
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
      max_tokens: 6000,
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
      max_tokens: 6000,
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

const semEspacos = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

export async function lerEvidencia(entrada: EntradaEvidencia, leitura: LeituraAurora): Promise<RespostaEvidencia> {
  const conteudo: Anthropic.ContentBlockParam[] =
    entrada.tipo === "imagem"
      ? [
          { type: "image", source: { type: "base64", media_type: entrada.mediaType, data: entrada.base64 } },
          { type: "text", text: "Este é o registro que o João anexou (imagem). Leia o conteúdo e responda no formato pedido." },
        ]
      : [
          {
            type: "text",
            text: `Este é o registro que o João anexou (arquivo de texto). O conteúdo está entre as marcas <anexo>.\n\n<anexo>\n${entrada.texto}\n</anexo>\n\nLeia o conteúdo e responda no formato pedido.`,
          },
        ];
  const { dados, modelo, ms } = await gerar<AnaliseEvidencia>(sistemaEvidencia(leitura), conteudo, EsquemaEvidencia);
  const { conclusao, divergiu } = conciliar(dados);
  const trechoConfere =
    entrada.tipo === "texto" && dados.trecho.trim() ? semEspacos(entrada.texto).includes(semEspacos(dados.trecho)) : null;
  return { analise: dados, conclusao, divergiu, trechoConfere, modelo, ms };
}

export async function revisarEmail(corpo: string, leitura: LeituraAurora): Promise<RespostaRevisao> {
  const { dados, modelo, ms } = await gerar<RevisaoEmail>(
    sistemaRevisao(leitura),
    [{ type: "text", text: `Rascunho do João, entre as marcas <rascunho>:\n\n<rascunho>\n${corpo}\n</rascunho>` }],
    EsquemaRevisao,
  );
  // Garantia em código: se está pronto, a proposta é o próprio texto, sem mudanças inventadas.
  const revisao: RevisaoEmail = dados.pronto_para_enviar
    ? { ...dados, email_proposto: corpo, mudancas: [], proposto: dados.original }
    : { ...dados, email_proposto: dados.email_proposto.trim() || corpo };
  return { revisao, modelo, ms };
}

export async function registrarEnvio(corpo: string): Promise<RespostaRegistro> {
  const { dados, modelo, ms } = await gerar<FatosEmail>(
    sistemaRegistro(),
    [{ type: "text", text: `E-mail enviado, entre as marcas <email>:\n\n<email>\n${corpo}\n</email>` }],
    EsquemaFatos,
  );
  return { fatos: dados, modelo, ms };
}
