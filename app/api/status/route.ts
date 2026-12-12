import { estadoIA } from "@/lib/ai/estado";
import { ok } from "@/lib/ai/http";

export const runtime = "nodejs";
export const maxDuration = 30;
export const dynamic = "force-dynamic";

/** Diz à interface se a IA está respondendo. Não recebe nem devolve nada do visitante. */
export async function GET() {
  return ok(await estadoIA());
}
