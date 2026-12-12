/**
 * Tipos compartilhados entre o servidor (rotas de IA) e a interface.
 * Os campos em snake_case são exatamente o que o modelo devolve.
 */

/* ------------------------- Leitura de evidência ------------------------- */

export type Conclusao =
  | "impacto_a_tempo"
  | "impacto_sem_data"
  | "so_prazo"
  | "fora_do_prazo"
  | "outro_cliente"
  | "sem_relacao"
  | "ilegivel";

export interface AnaliseEvidencia {
  legivel: boolean;
  tipo_registro: "captura_de_conversa" | "email" | "outro";
  transcricao: string;
  assunto: "planilha_fornecedores_aurora" | "outro_cliente_ou_projeto" | "outro_assunto" | "indeterminado";
  trecho: string;
  mostra_prazo: boolean;
  mostra_impacto: boolean;
  momento: "antes_do_prazo" | "depois_do_prazo" | "indeterminado";
  momento_base: "data_visivel" | "inferido_do_texto" | "sem_indicacao";
  momento_detalhe: string;
  comprova: string;
  nao_comprova: string;
  conclusao: Conclusao;
  mensagem: string;
}

/** Quanto a conclusão muda a leitura do comportamento do João. Zero não muda nada. */
export const FORCA: Record<Conclusao, number> = {
  impacto_a_tempo: 3,
  impacto_sem_data: 2,
  so_prazo: 1,
  fora_do_prazo: 0,
  outro_cliente: 0,
  sem_relacao: 0,
  ilegivel: 0,
};

/**
 * Regra de negócio, em código: a conclusão é derivada dos fatos que o modelo
 * extraiu, e não da palavra final do modelo. Se as duas divergirem, vale a mais
 * conservadora (ver `conciliar`).
 */
export function derivarConclusao(a: AnaliseEvidencia): Conclusao {
  if (!a.legivel) return "ilegivel";
  if (a.assunto === "outro_cliente_ou_projeto") return "outro_cliente";
  if (a.assunto !== "planilha_fornecedores_aurora") return "sem_relacao";
  if (!a.mostra_prazo && !a.mostra_impacto) return "sem_relacao";
  if (a.momento === "depois_do_prazo") return "fora_do_prazo";
  if (a.mostra_impacto) {
    return a.momento === "antes_do_prazo" && a.momento_base === "data_visivel" ? "impacto_a_tempo" : "impacto_sem_data";
  }
  return "so_prazo";
}

export function conciliar(a: AnaliseEvidencia): { conclusao: Conclusao; divergiu: boolean } {
  const regra = derivarConclusao(a);
  if (regra === a.conclusao) return { conclusao: regra, divergiu: false };
  if (FORCA[regra] === FORCA[a.conclusao]) return { conclusao: regra, divergiu: true };
  return { conclusao: FORCA[regra] < FORCA[a.conclusao] ? regra : a.conclusao, divergiu: true };
}

export type EntradaEvidencia =
  | { tipo: "imagem"; nome: string; mediaType: "image/jpeg" | "image/png" | "image/webp"; base64: string }
  | { tipo: "texto"; nome: string; texto: string };

export interface RespostaEvidencia {
  analise: AnaliseEvidencia;
  conclusao: Conclusao;
  divergiu: boolean;
  /** Para anexos de texto: o trecho citado foi encontrado literalmente no arquivo? */
  trechoConfere: boolean | null;
  /** A validação em código retirou alguma frase do texto livre do modelo. */
  ajustada?: boolean;
  modelo: string;
  ms: number;
}

/* --------------------------- Revisão de e-mail --------------------------- */

export interface FatosEmail {
  prazo: "correto" | "incorreto" | "ausente";
  data_citada: string;
  impacto: "presente" | "ausente";
  pedido: "claro" | "vago";
}

export type FonteRevisao =
  | "cronograma_planilha"
  | "cronograma_importacao"
  | "cronograma_teste"
  | "papel_do_bruno";

export interface RevisaoEmail {
  pronto_para_enviar: boolean;
  resumo: string;
  email_proposto: string;
  mudancas: { o_que: string; por_que: string; fonte: FonteRevisao }[];
  tom: { tem_observacao: boolean; trecho: string; leitura_possivel: string; alternativa: string };
  original: FatosEmail;
  proposto: FatosEmail;
}

export interface RespostaRevisao {
  revisao: RevisaoEmail;
  /** A validação em código retirou alguma frase do texto livre do modelo. */
  ajustada?: boolean;
  modelo: string;
  ms: number;
}

export interface RespostaRegistro {
  fatos: FatosEmail;
  modelo: string;
  ms: number;
}

export type LeituraAurora = "inicial" | "so_prazo" | "impacto_sem_data" | "impacto_a_tempo";

/** Se a IA da demonstração está respondendo, e por que não, quando não está. */
export interface EstadoIA {
  ia: "ativa" | "inativa";
  motivo?: "forcada" | "configuracao" | "credito_ou_credencial" | "servico";
}

export interface ErroApi {
  erro: string;
  codigo: "limite" | "entrada" | "configuracao" | "modelo" | "recusa";
  detalhe?: string;
}

/* Limites públicos, usados pelo cliente e pelo servidor. */
export const LIMITES = {
  imagemBytes: 3_500_000,
  textoCaracteres: 20_000,
  emailCaracteres: 4_000,
  evidenciasPorSessao: 8,
  revisoesPorSessao: 12,
  formatos: "PNG, JPG ou WebP (captura de conversa) e TXT ou EML (e-mail em texto)",
} as const;
