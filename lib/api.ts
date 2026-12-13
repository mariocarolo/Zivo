import type { ErroApi } from "./ai/tipos";

export type Resultado<T> = { ok: true; dados: T } | { ok: false; erro: ErroApi };

/**
 * Chamada à rota de revisão do e-mail. Nunca lança: devolve o erro em português para a
 * interface mostrar. `limiteMs` interrompe a espera; o rascunho do visitante não depende dela.
 */
export async function chamar<T>(url: string, corpo: unknown, limiteMs = 45_000): Promise<Resultado<T>> {
  const controle = new AbortController();
  const relogio = setTimeout(() => controle.abort(), limiteMs);
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corpo),
      signal: controle.signal,
    });
    const j = (await r.json().catch(() => null)) as (T & Partial<ErroApi>) | null;
    if (r.ok && j) return { ok: true, dados: j };
    if (j && typeof j.erro === "string" && j.codigo) return { ok: false, erro: j as unknown as ErroApi };
    return { ok: false, erro: { erro: "O servidor respondeu com um erro inesperado.", codigo: "modelo" } };
  } catch {
    return {
      ok: false,
      erro: {
        erro: controle.signal.aborted
          ? "A resposta demorou demais e a chamada foi interrompida."
          : "Não consegui falar com o servidor. Confira a conexão.",
        codigo: "modelo",
      },
    };
  } finally {
    clearTimeout(relogio);
  }
}
