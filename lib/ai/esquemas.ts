import * as z from "zod/v4";

/** Formato que o modelo precisa devolver. A resposta é validada por este esquema antes de qualquer regra. */

export const EsquemaCriterios = z.object({
  prazo: z.enum(["correto", "incorreto", "ausente"]),
  dependencia: z.boolean(),
  consequencia: z.boolean(),
  fato_sem_apoio: z.string(),
});

export const EsquemaRevisao = z.object({
  rascunho: EsquemaCriterios,
  precisa_de_ajuste: z.boolean(),
  texto_revisado: z.string(),
  revisado: EsquemaCriterios,
  explicacao: z.string(),
});

export const EsquemaAvaliacao = z.object({ email: EsquemaCriterios });
