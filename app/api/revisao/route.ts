import * as z from "zod/v4";
import { registrarEnvio, revisarEmail } from "@/lib/ai/chamadas";
import { iaForcadaInativa } from "@/lib/ai/estado";
import { erro, okDaIA, responderFalha } from "@/lib/ai/http";
import { permitir } from "@/lib/ai/limites";
import { LIMITES } from "@/lib/ai/tipos";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const Corpo = z.object({
  sessao: z.string().min(8).max(80),
  modo: z.enum(["revisar", "registrar"]),
  leitura: z.enum(["inicial", "so_prazo", "impacto_sem_data", "impacto_a_tempo"]),
  corpo: z.string().min(1).max(LIMITES.emailCaracteres),
});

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
  const { sessao, modo, leitura } = lido.data;
  const corpo = lido.data.corpo.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
  if (!corpo.trim()) return erro(400, { erro: "O e-mail está vazio.", codigo: "entrada" });

  if (iaForcadaInativa()) {
    return erro(503, { erro: "A IA desta demonstração está inativa.", codigo: "configuracao", detalhe: "O servidor está configurado para usar só as respostas gravadas." });
  }

  const limite = permitir(req, sessao);
  if (!limite.ok) return erro(429, { erro: limite.motivo, codigo: "limite" });

  try {
    return okDaIA(modo === "revisar" ? await revisarEmail(corpo, leitura) : await registrarEnvio(corpo));
  } catch (e) {
    return responderFalha(e);
  }
}
