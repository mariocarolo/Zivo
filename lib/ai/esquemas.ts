import * as z from "zod/v4";

/** Formato que o modelo precisa devolver. Usado nas chamadas e na validação das respostas gravadas. */

export const EsquemaEvidencia = z.object({
  legivel: z.boolean(),
  tipo_registro: z.enum(["captura_de_conversa", "email", "outro"]),
  transcricao: z.string(),
  assunto: z.enum(["planilha_fornecedores_aurora", "outro_cliente_ou_projeto", "outro_assunto", "indeterminado"]),
  trecho: z.string(),
  mostra_prazo: z.boolean(),
  mostra_impacto: z.boolean(),
  momento: z.enum(["antes_do_prazo", "depois_do_prazo", "indeterminado"]),
  momento_base: z.enum(["data_visivel", "inferido_do_texto", "sem_indicacao"]),
  momento_detalhe: z.string(),
  comprova: z.string(),
  nao_comprova: z.string(),
  conclusao: z.enum(["impacto_a_tempo", "impacto_sem_data", "so_prazo", "fora_do_prazo", "outro_cliente", "sem_relacao", "ilegivel"]),
  mensagem: z.string(),
});

export const EsquemaFatos = z.object({
  prazo: z.enum(["correto", "incorreto", "ausente"]),
  data_citada: z.string(),
  impacto: z.enum(["presente", "ausente"]),
  pedido: z.enum(["claro", "vago"]),
});

export const EsquemaRevisao = z.object({
  pronto_para_enviar: z.boolean(),
  resumo: z.string(),
  email_proposto: z.string(),
  mudancas: z.array(
    z.object({
      o_que: z.string(),
      por_que: z.string(),
      fonte: z.enum(["cronograma_planilha", "cronograma_importacao", "cronograma_teste", "papel_do_bruno", "aprendizado_aurora"]),
    }),
  ),
  tom: z.object({ tem_observacao: z.boolean(), trecho: z.string(), leitura_possivel: z.string(), alternativa: z.string() }),
  original: EsquemaFatos,
  proposto: EsquemaFatos,
});

