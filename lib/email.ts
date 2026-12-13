/**
 * O e-mail do João ao Bruno (Evento 4): critérios, verificação local e procedência.
 *
 * O aprendizado do Cliente A são três pontos, informados antes do vencimento:
 * o prazo, o que depende dele e a consequência de um atraso. Tudo o que as telas
 * dizem sobre o e-mail enviado sai da avaliação desses três pontos no texto que
 * foi de fato enviado. Rascunho, revisão recusada e sugestão apenas aberta não
 * são evidência.
 *
 * Este arquivo é código puro, usado pelo servidor (para validar a resposta do
 * modelo) e pelo navegador (para a verificação local, quando a revisão ao vivo
 * não está disponível). Nenhuma decisão aqui vem de texto livre do modelo.
 */

import { diffArrays, diffWordsWithSpace } from "diff";
import { SUGESTAO_CLIENTE_B } from "./records";

/* ------------------------------------------------------------------ */
/* Tipos                                                               */
/* ------------------------------------------------------------------ */

/** O que o modelo devolve para um texto: os três critérios e, se houver, o trecho com fato sem apoio. */
export interface CriteriosModelo {
  prazo: "correto" | "incorreto" | "ausente";
  dependencia: boolean;
  consequencia: boolean;
  fato_sem_apoio: string;
}

/** A resposta bruta do modelo a um pedido de revisão. */
export interface RevisaoModelo {
  rascunho: CriteriosModelo;
  precisa_de_ajuste: boolean;
  texto_revisado: string;
  revisado: CriteriosModelo;
  explicacao: string;
}

export type Criterio = "prazo" | "dependencia" | "consequencia";

/** A avaliação aceita de um texto, depois da conferência em código. */
export interface Avaliacao {
  prazo: "presente" | "ausente" | "incorreto";
  dependencia: "presente" | "ausente";
  consequencia: "presente" | "ausente";
  /** O texto afirma sobre o projeto algo que não está nos fatos permitidos. */
  semApoio: boolean;
  /**
   * De onde vem a avaliação: do People OS ao vivo (conferida em código), da verificação
   * local (quando a revisão ao vivo não respondeu) ou fixa (a sugestão original, cujo
   * conteúdo é conhecido).
   */
  fonte: "people_os" | "local" | "fixa";
}

/** Como o aprendizado do Cliente A apareceu no e-mail enviado. */
export type Aplicacao = "completa" | "parcial" | "nao_demonstrada";

/**
 * De onde veio o texto enviado:
 *  - sugestao: a sugestão original do People OS, sem alterações;
 *  - revisao: a versão revisada pelo People OS, aceita pelo João;
 *  - editado: a sugestão do People OS com ajustes do João (o texto ainda é, na maior parte, o dela);
 *  - proprio: um texto que não deriva da sugestão.
 */
export type Origem = "sugestao" | "revisao" | "editado" | "proprio";

export interface Ajuste {
  texto: string;
  explicacao: string;
}

/** O resultado de uma revisão ao vivo, já validado. Sem ajuste: o rascunho já cumpre os critérios. */
export interface ResultadoRevisao {
  avaliacao: Avaliacao;
  ajuste: Ajuste | null;
}

/* ------------------------------------------------------------------ */
/* Verificação local: regras simples e conservadoras sobre o texto     */
/* ------------------------------------------------------------------ */

const semAcento = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** Datas do cronograma que um e-mail ao Bruno pode citar: dia do mês de setembro e dia da semana. */
const DATAS: Record<number, string> = { 14: "segunda", 17: "quinta", 18: "sexta", 21: "segunda" };
const DIAS = ["segunda", "terca", "quarta", "quinta", "sexta", "sabado", "domingo"];

export interface LeituraLocal {
  /** O texto cita o dia do prazo (quinta ou 17/Set). */
  temDia: boolean;
  /** O texto cita a hora do prazo (12h ou meio-dia). */
  temHora: boolean;
  /** Alguma data, dia da semana ou hora do texto não bate com o cronograma. */
  conflito: boolean;
  dependencia: boolean;
  consequencia: boolean;
}

export function lerLocal(texto: string): LeituraLocal {
  const t = semAcento(texto);
  let conflito = false;
  let temDia = false;

  // Datas: 17/Set, 17/09, 17 de setembro. Qualquer outra data é um fato fora do cronograma.
  const datas = /\b(\d{1,2})\s*(?:\/\s*(set(?:embro)?|\d{1,2}|[a-z]{3,9})\b|\s+de\s+([a-z]{3,9})\b)/g;
  for (const m of t.matchAll(datas)) {
    const dia = Number(m[1]);
    const mes = m[2] ?? m[3] ?? "";
    const setembro = /^set/.test(mes) || mes === "9" || mes === "09";
    if (m[3] && !/^(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)/.test(mes)) continue; // "2 de vocês" não é data
    if (!setembro || !(dia in DATAS)) {
      conflito = true;
      continue;
    }
    if (dia === 17) temDia = true;
    // Dia da semana logo antes da data precisa ser o do calendário: "sexta, 17/Set" está errado.
    const antes = t.slice(Math.max(0, (m.index ?? 0) - 24), m.index);
    const semana = antes.match(/(segunda|terca|quarta|quinta|sexta|sabado|domingo)(?:-feira)?[\s,]*(?:dia\s+)?$/);
    if (semana && semana[1] !== DATAS[dia]) conflito = true;
  }

  // Dias da semana: o cronograma só tem segunda, quinta e sexta.
  for (const d of DIAS) {
    if (!new RegExp(`\\b${d}\\b`).test(t)) continue;
    if (d === "quinta") temDia = true;
    else if (d !== "sexta" && d !== "segunda") conflito = true;
  }

  // Horas: a única hora do cronograma é 12h.
  let temHora = /\bmeio[- ]dia\b/.test(t);
  for (const m of t.matchAll(/\b(\d{1,2})\s*(?:h(?:oras?)?\b|h\s*(\d{2})\b|:(\d{2})\b)/g)) {
    const minutos = Number(m[2] ?? m[3] ?? 0);
    if (Number(m[1]) === 12 && minutos === 0) temHora = true;
    else conflito = true;
  }

  return {
    temDia,
    temHora,
    conflito,
    dependencia: /\bengenharia\b/.test(t) && /\b(import|cadastr|carga|carreg)/.test(t),
    consequencia: /\bteste/.test(t) && /\b(remarc|reagend|adia|atras|nova data|compromet)/.test(t),
  };
}

/** Avaliação só com as regras locais, para quando a revisão ao vivo não respondeu. Na dúvida, não confirma. */
export function avaliarLocal(texto: string): Avaliacao {
  const l = lerLocal(texto);
  return {
    prazo: l.conflito ? "incorreto" : l.temDia && l.temHora ? "presente" : "ausente",
    dependencia: l.dependencia ? "presente" : "ausente",
    consequencia: l.consequencia ? "presente" : "ausente",
    semApoio: false,
    fonte: "local",
  };
}

/**
 * Âncoras amplas: o modelo decide se a dependência e a consequência estão no texto, com
 * qualquer redação, mas um "sim" só vale se o texto ao menos tocar no assunto. Um texto
 * que não fala de importação, da sexta, do teste nem de atraso não recebe esse crédito.
 */
const TOCA_NA_DEPENDENCIA = /\b(engenharia|import|carga|carreg|cadastr|time tecnico|equipe tecnica|janela|sexta|18\s*\/\s*(set|0?9))/;
const TOCA_NA_CONSEQUENCIA = /\b(teste|homolog|valida|segunda|21\s*\/\s*(set|0?9)|remarc|reagend|adia|atras|cronograma)/;

/**
 * Avaliação a partir dos critérios do modelo, conferida em código. O modelo aceita
 * redações equivalentes; as regras locais só entram onde são seguras: datas e horas.
 * Em caso de divergência sobre o prazo, vale a leitura mais conservadora.
 */
export function avaliarComModelo(texto: string, m: CriteriosModelo): Avaliacao {
  const l = lerLocal(texto);
  const t = semAcento(texto);
  const prazo: Avaliacao["prazo"] = l.conflito || m.prazo === "incorreto" ? "incorreto" : m.prazo === "correto" && l.temDia && l.temHora ? "presente" : "ausente";
  return {
    prazo,
    dependencia: m.dependencia && TOCA_NA_DEPENDENCIA.test(t) ? "presente" : "ausente",
    consequencia: m.consequencia && TOCA_NA_CONSEQUENCIA.test(t) ? "presente" : "ausente",
    semApoio: m.fato_sem_apoio.trim().length > 0,
    fonte: "people_os",
  };
}

/** A sugestão original do People OS: conteúdo conhecido, nenhuma chamada é necessária. */
export const AVALIACAO_DA_SUGESTAO: Avaliacao = { prazo: "presente", dependencia: "presente", consequencia: "presente", semApoio: false, fonte: "fixa" };

/* ------------------------------------------------------------------ */
/* Classificação e procedência                                         */
/* ------------------------------------------------------------------ */

export const CRITERIOS: Criterio[] = ["prazo", "dependencia", "consequencia"];

export const presentes = (a: Avaliacao): Criterio[] => CRITERIOS.filter((c) => a[c] === "presente");
export const ausentes = (a: Avaliacao): Criterio[] => CRITERIOS.filter((c) => a[c] !== "presente");

/**
 * Regra única: um prazo errado ou nenhum dos três pontos não demonstra o aprendizado;
 * os três pontos sem fato estranho, sim; o resto é aplicação parcial.
 */
export function classificar(a: Avaliacao): Aplicacao {
  if (a.prazo === "incorreto") return "nao_demonstrada";
  const n = presentes(a).length;
  if (n === 0) return "nao_demonstrada";
  if (n === 3 && !a.semApoio) return "completa";
  return "parcial";
}

const normal = (t: string) => t.replace(/\r\n/g, "\n").trim();
export const mesmoTexto = (a: string, b: string) => normal(a) === normal(b);

const palavras = (t: string) => semAcento(t).match(/[a-z0-9]+/g) ?? [];

/** Parcela das palavras do texto que vêm, na mesma ordem, da sugestão original (0 a 1). */
export function parcelaDaSugestao(texto: string): number {
  const p = palavras(texto);
  if (!p.length) return 0;
  const comuns = diffArrays(palavras(SUGESTAO_CLIENTE_B), p).reduce((n, b) => (b.added || b.removed ? n : n + b.value.length), 0);
  return comuns / p.length;
}

/**
 * Procedência de um texto que o João enviou pelo próprio editor. Não é um palpite sobre
 * quem digitou: compara o texto enviado com a sugestão original.
 */
export function origemDoTexto(texto: string): Exclude<Origem, "revisao"> {
  if (mesmoTexto(texto, SUGESTAO_CLIENTE_B)) return "sugestao";
  return parcelaDaSugestao(texto) >= 0.6 ? "editado" : "proprio";
}

/* ------------------------------------------------------------------ */
/* Validação da revisão ao vivo                                        */
/* ------------------------------------------------------------------ */

const MAX_REVISADO = 2000;

/** Texto simples: sem caracteres de controle, quebras normalizadas, no máximo duas linhas em branco seguidas. */
export function limparTexto(t: string): string {
  return t
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** No máximo duas frases, em uma linha. Não quebra em "17/Set" nem em "12h". */
export function duasFrases(t: string): string {
  const frases = limparTexto(t)
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?…])\s+(?=[\p{Lu}"“(])/u)
    .filter(Boolean);
  const texto = frases.slice(0, 2).join(" ");
  return texto.length > 360 ? "" : texto;
}

const NOME: Record<Criterio, string> = {
  prazo: "o prazo",
  dependencia: "a janela de importação da Engenharia",
  consequencia: "o risco de remarcação do teste",
};

/** "a, b e c" */
export function lista(itens: string[]): string {
  if (itens.length <= 1) return itens[0] ?? "";
  return `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`;
}

/** Explicação montada em código a partir dos critérios, usada quando a do modelo não serve. */
export function explicacaoPadrao(a: Avaliacao): string {
  const faltam = ausentes(a).filter((c) => !(c === "prazo" && a.prazo === "incorreto"));
  const inclui = faltam.length ? `Incluí ${lista(faltam.map((c) => NOME[c]))}, conforme o aprendizado do Cliente A.` : "";
  if (a.prazo === "incorreto") return `O prazo do rascunho não confere com o cronograma, então corrigi para quinta, 17/Set, às 12h. ${inclui}`.trim();
  if (a.prazo === "presente" && faltam.length) return `O prazo está claro, mas o Bruno ainda não sabe o que depende dessa entrega. ${inclui}`;
  if (faltam.length) return `O rascunho ainda não informa tudo o que o Bruno precisa para agir. ${inclui}`;
  return "Retirei uma informação que não consta do cronograma do Cliente B.";
}

const MENCIONA_CLIENTE_A = /(?<!\p{L})[Cc]liente A(?![\p{L}\p{N}])|(?<!\p{L})[Aa]ndr[ée](?!\p{L})/u;

/**
 * Transforma a resposta do modelo no resultado que a interface usa, ou a recusa.
 * A revisão proposta só é aceita se as regras locais confirmarem, no texto dela, os
 * três pontos e nenhuma data fora do cronograma. O modelo não decide nada sozinho.
 */
export function montarRevisao(rascunho: string, r: RevisaoModelo): ResultadoRevisao | { invalida: string } {
  const avaliacao = avaliarComModelo(rascunho, r.rascunho);
  // O rascunho já cumpre os critérios: nenhuma reescrita é oferecida, mesmo que o modelo tenha mandado uma.
  if (classificar(avaliacao) === "completa") return { avaliacao, ajuste: null };

  const texto = limparTexto(r.texto_revisado);
  if (!texto) return { invalida: "sem texto revisado" };
  if (texto.length > MAX_REVISADO) return { invalida: "texto revisado longo demais" };
  if (mesmoTexto(texto, rascunho)) return { invalida: "texto revisado igual ao rascunho" };
  const l = lerLocal(texto);
  if (l.conflito) return { invalida: "texto revisado com data fora do cronograma" };
  if (!(l.temDia && l.temHora && l.dependencia && l.consequencia)) return { invalida: "texto revisado sem os três pontos" };
  if (MENCIONA_CLIENTE_A.test(texto) && !MENCIONA_CLIENTE_A.test(rascunho)) return { invalida: "texto revisado cita outro cliente" };

  return { avaliacao, ajuste: { texto, explicacao: duasFrases(r.explicacao) || explicacaoPadrao(avaliacao) } };
}

/** A avaliação da versão revisada que o João aceitou: os três pontos foram confirmados em código na validação. */
export const AVALIACAO_DA_REVISAO: Avaliacao = { prazo: "presente", dependencia: "presente", consequencia: "presente", semApoio: false, fonte: "people_os" };

/* ------------------------------------------------------------------ */
/* Frases compartilhadas                                               */
/* ------------------------------------------------------------------ */

const PONTO: Record<Criterio, string> = {
  prazo: "o prazo",
  dependencia: "a dependência da Engenharia",
  consequencia: "o impacto de um atraso",
};

export const pontos = (cs: Criterio[]): string => lista(cs.map((c) => PONTO[c]));

/** "nem" na negação: "o prazo, a dependência da Engenharia nem o impacto de um atraso". */
export const pontosNegados = (cs: Criterio[]): string => (cs.length <= 1 ? pontos(cs) : `${cs.slice(0, -1).map((c) => PONTO[c]).join(", ")} nem ${PONTO[cs[cs.length - 1]]}`);

/** Como a procedência entra em uma frase sobre o e-mail completo. Texto próprio não leva atribuição. */
export const COM_APOIO: Record<Origem, string> = {
  sugestao: "com apoio do People OS",
  revisao: "com apoio do People OS",
  editado: "a partir de uma sugestão do People OS que ele ajustou",
  proprio: "",
};

/* ------------------------------------------------------------------ */
/* Comparação palavra a palavra                                        */
/* ------------------------------------------------------------------ */

export interface Trecho {
  tipo: "igual" | "sai" | "entra";
  texto: string;
}

/**
 * Compara o rascunho com a versão revisada, palavra a palavra, a partir de texto simples.
 * A interface só usa `tipo` para escolher a marcação; o texto nunca é tratado como HTML.
 * Um espaço simples entre duas mudanças entra nas duas, para a leitura não ficar picada.
 * Vale sempre: os trechos "igual" + "sai" recompõem o rascunho; "igual" + "entra", a revisão.
 */
export function diferencas(antes: string, depois: string): Trecho[] {
  const saida: Trecho[] = [];
  let sai = "";
  let entra = "";
  let espaco = "";
  const fechar = () => {
    if (sai) saida.push({ tipo: "sai", texto: sai });
    if (entra) saida.push({ tipo: "entra", texto: entra });
    sai = "";
    entra = "";
  };
  for (const p of diffWordsWithSpace(antes, depois)) {
    if (p.added || p.removed) {
      sai += espaco;
      entra += espaco;
      espaco = "";
      if (p.removed) sai += p.value;
      else entra += p.value;
      continue;
    }
    // Espaço simples logo depois de uma mudança: espera para ver se vem outra mudança em seguida.
    if ((sai || entra) && !espaco && /^[ \t]+$/.test(p.value)) {
      espaco = p.value;
      continue;
    }
    fechar();
    const igual = espaco + p.value;
    espaco = "";
    const ultimo = saida[saida.length - 1];
    if (ultimo?.tipo === "igual") ultimo.texto += igual;
    else saida.push({ tipo: "igual", texto: igual });
  }
  fechar();
  if (espaco) saida.push({ tipo: "igual", texto: espaco });
  return saida;
}
