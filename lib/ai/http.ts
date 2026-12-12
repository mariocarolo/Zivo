import "server-only";
import { NextResponse } from "next/server";
import { ErroModelo } from "./chamadas";
import { ErroConfiguracao } from "./cliente";
import { anotarIA, esquecerIA } from "./estado";
import type { ErroApi } from "./tipos";

export function erro(status: number, corpo: ErroApi) {
  return NextResponse.json(corpo, { status, headers: { "cache-control": "no-store" } });
}

/** Resposta de uma chamada real ao modelo que deu certo. */
export function okDaIA<T>(corpo: T) {
  anotarIA(true);
  return ok(corpo);
}

export function ok<T>(corpo: T) {
  return NextResponse.json(corpo, { headers: { "cache-control": "no-store" } });
}

export function responderFalha(e: unknown) {
  if (e instanceof ErroConfiguracao) {
    anotarIA(false, "configuracao");
    console.error("[ia] configuracao:", e.message);
    return erro(503, { erro: "A IA desta demonstração não está configurada no servidor.", codigo: "configuracao", detalhe: e.message });
  }
  if (e instanceof ErroModelo) {
    // Só o diagnóstico vai para o log; nunca o conteúdo enviado pelo visitante.
    if (e.semAcesso) anotarIA(false, "credito_ou_credencial");
    else if (e.codigo === "modelo") esquecerIA();
    console.error("[ia] falha:", e.codigo, e.detalhe ?? "", e.interno ?? "");
    return erro(e.codigo === "limite" ? 429 : 502, { erro: e.message, codigo: e.codigo, detalhe: e.detalhe });
  }
  console.error("[ia] erro inesperado:", e instanceof Error ? e.name : typeof e);
  return erro(500, { erro: "Erro inesperado ao chamar a IA.", codigo: "modelo" });
}
