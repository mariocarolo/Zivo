import "server-only";

/**
 * Limites de uso para uma demonstração pública. Ficam em memória, por instância
 * do servidor: o suficiente para conter abuso casual sem banco de dados. Um
 * produto real usaria um contador compartilhado e as regras do firewall.
 */

interface Janela {
  max: number;
  ms: number;
}

const POR_IP: Janela = { max: 40, ms: 60 * 60 * 1000 };
const POR_SESSAO: Janela = { max: 24, ms: 60 * 60 * 1000 };
const GLOBAL: Janela = { max: 600, ms: 24 * 60 * 60 * 1000 };

const registros = new Map<string, number[]>();

function consumir(chave: string, j: Janela, agora: number): boolean {
  const lista = (registros.get(chave) ?? []).filter((t) => agora - t < j.ms);
  if (lista.length >= j.max) {
    registros.set(chave, lista);
    return false;
  }
  lista.push(agora);
  registros.set(chave, lista);
  return true;
}

export function permitir(req: Request, sessao: string): { ok: true } | { ok: false; motivo: string } {
  const agora = Date.now();
  if (registros.size > 5000) registros.clear();
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "desconhecido";
  if (!consumir("global", GLOBAL, agora)) return { ok: false, motivo: "A demonstração atingiu o limite de chamadas de IA por hoje. Tente amanhã." };
  if (!consumir(`ip:${ip}`, POR_IP, agora)) return { ok: false, motivo: "Muitas chamadas de IA vindas da sua rede na última hora. Tente de novo mais tarde." };
  if (!consumir(`s:${sessao}`, POR_SESSAO, agora)) return { ok: false, motivo: "Esta sessão atingiu o limite de chamadas de IA por hora. Tente de novo mais tarde." };
  return { ok: true };
}
