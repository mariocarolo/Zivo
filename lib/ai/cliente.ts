import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { getVercelOidcToken } from "@vercel/oidc";

/**
 * Credenciais ficam só no servidor. Três caminhos, nesta ordem:
 *  1. ANTHROPIC_API_KEY: chamada direta à API da Anthropic.
 *  2. AI_GATEWAY_API_KEY: Vercel AI Gateway com chave.
 *  3. Sem variável nenhuma, em produção na Vercel: AI Gateway autenticado pelo
 *     token OIDC do próprio deployment. Nenhum segredo guardado no projeto.
 */

export class ErroConfiguracao extends Error {}

const GATEWAY = "https://ai-gateway.vercel.sh";

export interface ClienteIA {
  client: Anthropic;
  modelo: string;
  rotulo: string;
}

const ROTULOS: Record<string, string> = {
  "anthropic/claude-opus-5.5": "Claude Opus 5.5",
  "claude-opus-5-5": "Claude Opus 5.5",
  "anthropic/claude-sonnet-5.5": "Claude Sonnet 5.5",
  "claude-sonnet-5-5": "Claude Sonnet 5.5",
};

export async function clienteIA(): Promise<ClienteIA> {
  if (process.env.ANTHROPIC_API_KEY) {
    const modelo = process.env.AI_MODEL_ANTHROPIC || "claude-opus-5-5";
    return { client: new Anthropic({ maxRetries: 1, timeout: 55_000 }), modelo, rotulo: ROTULOS[modelo] ?? modelo };
  }
  let token = process.env.AI_GATEWAY_API_KEY || null;
  if (!token) {
    try {
      token = await getVercelOidcToken();
    } catch {
      token = null;
    }
  }
  if (!token) {
    throw new ErroConfiguracao(
      "Nenhuma credencial de IA no servidor. Em produção na Vercel o token OIDC do deployment é usado automaticamente; fora dela, defina AI_GATEWAY_API_KEY ou ANTHROPIC_API_KEY.",
    );
  }
  const modelo = process.env.AI_MODEL || "anthropic/claude-opus-5.5";
  return {
    client: new Anthropic({ baseURL: GATEWAY, authToken: token, apiKey: null, maxRetries: 1, timeout: 55_000 }),
    modelo,
    rotulo: ROTULOS[modelo] ?? modelo,
  };
}

export type Esforco = "low" | "medium" | "high";
export const ESFORCO: Esforco = (["low", "medium", "high"] as const).includes(process.env.AI_EFFORT as Esforco)
  ? (process.env.AI_EFFORT as Esforco)
  : "low";
