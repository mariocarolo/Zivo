import * as z from "zod/v4";
import { avaliarEmail, revisarEmail } from "@/lib/ai/chamadas";
import { iaDesligada } from "@/lib/ai/estado";
import { erro, ok, responderFalha } from "@/lib/ai/http";
import { permitir } from "@/lib/ai/limites";
import { LIMITES } from "@/lib/ai/tipos";
import { limparTexto } from "@/lib/email";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const Corpo = z.object({
  sessao: z.string().min(8).max(80),
  /** revisar: avalia o rascunho e propõe uma versão. avaliar: só classifica o texto que está sendo enviado. */
  modo: z.enum(["revisar", "avaliar"]),
  corpo: z.string().min(1).max(LIMITES.emailCaracteres),
});

/** A única rota de IA da demonstração: a revisão do e-mail ao Bruno (Evento 4). Não guarda nada do visitante. */
export async function POST(req: Request) {
  let bruto: unknown;
  try {
    bruto = await req.json();
  } catch {
    return erro(400, { erro: "Não consegui ler o rascunho.", codigo: "entrada" });
  }
  const lido = Corpo.safeParse(bruto);
  if (!lido.success) {
    return erro(400, { erro: `O e-mail precisa ter texto e no máximo ${LIMITES.emailCaracteres.toLocaleString("pt-BR")} caracteres.`, codigo: "entrada" });
  }
  const { sessao, modo } = lido.data;
  const corpo = limparTexto(lido.data.corpo);
  if (!corpo) return erro(400, { erro: "O e-mail está vazio.", codigo: "entrada" });

  if (iaDesligada()) {
    return erro(503, { erro: "A revisão ao vivo está desligada nesta publicação.", codigo: "configuracao" });
  }

  const limite = permitir(req, sessao);
  if (!limite.ok) return erro(429, { erro: limite.motivo, codigo: "limite" });

  try {
    return ok(modo === "revisar" ? await revisarEmail(corpo) : await avaliarEmail(corpo));
  } catch (e) {
    return responderFalha(e);
  }
}
