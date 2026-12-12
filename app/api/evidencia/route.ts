import * as z from "zod/v4";
import { lerEvidencia } from "@/lib/ai/chamadas";
import { iaForcadaInativa } from "@/lib/ai/estado";
import { erro, okDaIA, responderFalha } from "@/lib/ai/http";
import { permitir } from "@/lib/ai/limites";
import { LIMITES, type EntradaEvidencia } from "@/lib/ai/tipos";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const Corpo = z.object({
  sessao: z.string().min(8).max(80),
  leitura: z.enum(["inicial", "so_prazo", "impacto_sem_data", "impacto_a_tempo"]),
  entrada: z.discriminatedUnion("tipo", [
    z.object({
      tipo: z.literal("imagem"),
      nome: z.string().max(200),
      mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]),
      base64: z.string().min(100).max(Math.ceil((LIMITES.imagemBytes * 4) / 3) + 8),
    }),
    z.object({ tipo: z.literal("texto"), nome: z.string().max(200), texto: z.string().min(1).max(LIMITES.textoCaracteres) }),
  ]),
});

/** Confere os primeiros bytes: o tipo declarado precisa ser o tipo real da imagem. */
function assinaturaConfere(base64: string, mediaType: string): boolean {
  let b: Buffer;
  try {
    b = Buffer.from(base64.slice(0, 64), "base64");
  } catch {
    return false;
  }
  if (mediaType === "image/png") return b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mediaType === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (mediaType === "image/webp") return b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP";
  return false;
}

export async function POST(req: Request) {
  let bruto: unknown;
  try {
    bruto = await req.json();
  } catch {
    return erro(400, { erro: "Não consegui ler o envio.", codigo: "entrada" });
  }
  const lido = Corpo.safeParse(bruto);
  if (!lido.success) {
    return erro(400, { erro: `Arquivo fora do formato aceito. Envie ${LIMITES.formatos}.`, codigo: "entrada" });
  }
  const { sessao, leitura } = lido.data;
  let entrada = lido.data.entrada as EntradaEvidencia;

  if (entrada.tipo === "imagem") {
    if (!/^[A-Za-z0-9+/]+=*$/.test(entrada.base64) || !assinaturaConfere(entrada.base64, entrada.mediaType)) {
      return erro(400, { erro: "O arquivo não é uma imagem PNG, JPG ou WebP válida.", codigo: "entrada" });
    }
  } else {
    // Remove caracteres de controle (menos quebra de linha e tabulação).
    const texto = entrada.texto.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
    if (!texto.trim()) return erro(400, { erro: "O arquivo de texto está vazio.", codigo: "entrada" });
    entrada = { ...entrada, texto };
  }

  if (iaForcadaInativa()) {
    return erro(503, { erro: "A IA desta demonstração está inativa.", codigo: "configuracao", detalhe: "O servidor está configurado para usar só as respostas gravadas." });
  }

  const limite = permitir(req, sessao);
  if (!limite.ok) return erro(429, { erro: limite.motivo, codigo: "limite" });

  try {
    return okDaIA(await lerEvidencia(entrada, leitura));
  } catch (e) {
    return responderFalha(e);
  }
}
