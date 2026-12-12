import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { ErroConfiguracao, clienteIA } from "./cliente";
import type { EstadoIA } from "./tipos";

/**
 * A IA da demonstração está respondendo? A interface mostra "IA Ativa" ou
 * "IA Inativa" a partir daqui. Com a IA inativa, a demonstração segue com as
 * respostas gravadas (lib/gravadas.ts), sempre identificadas como gravadas.
 *
 * A verificação é uma chamada mínima e real ao modelo, guardada em memória por
 * alguns minutos para não gastar a cada visita. IA_MODO=inativa força o modo
 * inativo sem chamar o modelo (útil para revisar a história com respostas fixas).
 */

const VALE_ATIVA_MS = 10 * 60 * 1000;
const VALE_INATIVA_MS = 2 * 60 * 1000;

let guardado: { estado: EstadoIA; ate: number } | null = null;
let emCurso: Promise<EstadoIA> | null = null;

export const iaForcadaInativa = () => (process.env.IA_MODO || "").trim().toLowerCase() === "inativa";

/** Chamado pelas rotas depois de cada chamada real: evita uma verificação à parte. */
export function anotarIA(funcionou: boolean, motivo?: EstadoIA["motivo"]) {
  if (iaForcadaInativa()) return;
  guardado = funcionou
    ? { estado: { ia: "ativa" }, ate: Date.now() + VALE_ATIVA_MS }
    : { estado: { ia: "inativa", motivo: motivo ?? "servico" }, ate: Date.now() + VALE_INATIVA_MS };
}

/** Depois de uma falha que não diz nada sobre crédito ou credencial: a próxima consulta verifica de novo. */
export function esquecerIA() {
  guardado = null;
}

async function verificar(): Promise<EstadoIA> {
  try {
    const { client, modelo } = await clienteIA();
    await client.messages.create({ model: modelo, max_tokens: 16, messages: [{ role: "user", content: "Responda apenas: ok" }] }, { timeout: 15_000, maxRetries: 0 });
    return { ia: "ativa" };
  } catch (e) {
    if (e instanceof ErroConfiguracao) return { ia: "inativa", motivo: "configuracao" };
    const status = e instanceof Anthropic.APIError ? e.status : undefined;
    console.error("[ia] verificacao:", status ?? (e instanceof Error ? e.name : typeof e));
    return { ia: "inativa", motivo: status === 401 || status === 402 || status === 403 ? "credito_ou_credencial" : "servico" };
  }
}

export async function estadoIA(): Promise<EstadoIA> {
  if (iaForcadaInativa()) return { ia: "inativa", motivo: "forcada" };
  if (guardado && guardado.ate > Date.now()) return guardado.estado;
  emCurso ??= verificar().finally(() => {
    emCurso = null;
  });
  const estado = await emCurso;
  guardado = { estado, ate: Date.now() + (estado.ia === "ativa" ? VALE_ATIVA_MS : VALE_INATIVA_MS) };
  return estado;
}
