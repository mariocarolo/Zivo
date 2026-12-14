/**
 * Nível de atuação do João na próxima implantação: recomendação e efeitos da decisão.
 * Regra em código, sem IA. O modelo não atribui nível a ninguém.
 *
 * A recomendação considera o que já aconteceu: as etapas no prazo, o que o e-mail
 * de fato enviado ao Cliente B comunicou e a iniciativa no treinamento. Os
 * indicadores informam a decisão; não mudam o cargo nem definem a prontidão
 * sozinhos. A Maria sempre tem as três opções e a palavra final.
 */

import { pct } from "./datas";
import { COM_APOIO, ausentes, classificar, pontos, pontosNegados, presentes, type Aplicacao } from "./email";
import { adocao, nivelAlcancado, prazos } from "./kpi";
import { ACOMPANHAMENTO_ATUAL, KPIS, META_ADOCAO, NIVEL_ROTULO, PESSOAS, type FonteId } from "./records";
import { decisaoVigente, envio, type Envio, type NivelAtuacao, type Sessao } from "./sessao";

export const TITULO_DA_DECISAO = "Nível de atuação na próxima implantação";

/** As três opções da Maria, com o texto exato de cada uma. */
export const NIVEIS: Record<NivelAtuacao, { rotulo: string; descricao: string; paraJoao: string; acompanhamento: string }> = {
  junior: {
    rotulo: "Júnior",
    descricao: "Manter o nível atual de acompanhamento. Maria planeja a implantação e combina as datas com o cliente. João executa e acompanha as etapas.",
    paraJoao: "A Maria planeja a implantação e combina as datas com o cliente. Você executa e acompanha as etapas, como hoje. O assunto volta no fechamento da próxima implantação.",
    acompanhamento: "Planejar a próxima implantação e combinar as datas com o cliente, como hoje. Reavaliar no fechamento, com as novas evidências.",
  },
  pleno: {
    rotulo: "Pleno",
    descricao: "João planeja e conduz a implantação. Maria revisa o cronograma antes de João confirmar as datas com o cliente.",
    paraJoao: "Você planeja e conduz a implantação. Antes de você confirmar as datas com o cliente, a Maria revisa o cronograma com você.",
    acompanhamento: "Revisar o cronograma com o João antes de ele confirmar as datas com o cliente.",
  },
  senior: {
    rotulo: "Sênior",
    descricao: "João conduz a implantação com acompanhamento pontual da Maria.",
    paraJoao: "Você conduz a implantação, do planejamento ao início do uso, com acompanhamento pontual da Maria.",
    acompanhamento: "Acompanhar pontualmente a implantação conduzida pelo João.",
  },
};

export const ORDEM_NIVEIS: NivelAtuacao[] = ["junior", "pleno", "senior"];

/** O cargo não muda em nenhum caso. */
export const LIMITE_DA_DECISAO = `O cargo do João continua sendo ${PESSOAS.joao.cargo}. É uma atribuição de desenvolvimento para uma implantação. Promoção e remuneração seguem o processo formal.`;
export const LIMITE_PARA_JOAO = `Seu cargo continua sendo ${PESSOAS.joao.cargo}. É uma atribuição de desenvolvimento para uma implantação. Promoção e remuneração seguem o processo formal.`;

export const NIVEL_ATUAL = ACOMPANHAMENTO_ATUAL;

/* ------------------------------------------------------------------ */
/* O que o e-mail enviado mostrou, em uma frase                        */
/* ------------------------------------------------------------------ */

/**
 * "No Cliente B, ..." para o resumo da gestão. Só credita o que está no texto enviado.
 * `comSujeito` nomeia o João, para a frase funcionar sozinha, fora de um parágrafo sobre ele.
 */
export function aplicacaoNoClienteB(e: Envio, comSujeito = false): string {
  const a = e.avaliacao;
  const sit = classificar(a);
  const local = a.fonte === "local";
  const j = comSujeito ? "João " : "";
  if (sit === "completa") {
    const apoio = COM_APOIO[e.origem];
    if (e.origem === "sugestao" || e.origem === "revisao") return `No Cliente B, ${j}aplicou ${apoio} o que aprendeu no Cliente A.`;
    return `No Cliente B, ${j}aplicou o que aprendeu no Cliente A${apoio ? `, ${apoio}` : ""}.`;
  }
  if (sit === "parcial") {
    const faltam = ausentes(a);
    const inicio = `No Cliente B, ${j}aplicou em parte o que aprendeu no Cliente A:`;
    if (!faltam.length) return `${inicio} o e-mail informou os três pontos, mas trouxe uma informação que não consta do cronograma.`;
    return local
      ? `${inicio} o e-mail informou ${pontos(presentes(a))}; não foi possível confirmar ${pontosNegados(faltam)}.`
      : `${inicio} o e-mail informou ${pontos(presentes(a))}, mas não ${pontosNegados(faltam)}.`;
  }
  const inicio = `No Cliente B, a aplicação do que ${j}aprendeu no Cliente A não ficou demonstrada:`;
  if (a.prazo === "incorreto") return `${inicio} o e-mail informou um prazo diferente do cronograma.`;
  return local ? `${inicio} não foi possível confirmar no e-mail ${pontosNegados(ausentes(a))}.` : `${inicio} o e-mail não informou ${pontosNegados(ausentes(a))}.`;
}

/* ------------------------------------------------------------------ */
/* Recomendação                                                        */
/* ------------------------------------------------------------------ */

export interface Recomendacao {
  aplicacao: Aplicacao;
  nivel: NivelAtuacao;
  /** O parágrafo de situação: quatro frases, cada uma com a sua evidência. */
  porQue: { texto: string; fontes: FonteId[] }[];
  texto: string;
}

const NIVEL_POR_APLICACAO: Record<Aplicacao, NivelAtuacao> = { completa: "pleno", parcial: "pleno", nao_demonstrada: "junior" };

/** "João atingiu as referências de Pleno nos dois indicadores", a partir dos resultados calculados. */
function referenciasAtingidas(prazo: number, uso: number | null): string {
  const np = nivelAlcancado(prazo, "prazos");
  const na = uso === null ? null : nivelAlcancado(uso, "adocao");
  const ref = (n: NivelAtuacao | "abaixo") => (n === "abaixo" ? "ficou abaixo da referência de Júnior" : `atingiu a referência de ${NIVEL_ROTULO[n]}`);
  if (na === null) return `João ${ref(np)} em ${KPIS.prazos.nome}`;
  if (np === na && np !== "abaixo") return `João atingiu as referências de ${NIVEL_ROTULO[np]} nos dois indicadores`;
  return `João ${ref(np)} em ${KPIS.prazos.nome} e ${ref(na)} em ${KPIS.adocao.nome}`;
}

const INICIATIVA = "demonstrou iniciativa ao investigar a baixa participação no treinamento";
const PLENO = "Como ainda não conduziu o planejamento de uma implantação, recomendo que assuma essa responsabilidade com revisão prévia do cronograma pela Maria.";

/** A recomendação em texto. O nível depende do e-mail de fato enviado; os indicadores entram como contexto. */
const TEXTO: Record<Aplicacao, (indicadores: string) => string> = {
  completa: (i) => `${i} e ${INICIATIVA}. ${PLENO}`,
  parcial: (i) => `${i} e ${INICIATIVA}. ${PLENO} Nessa revisão, vale conferir como ele comunica ao cliente o que depende de cada prazo.`,
  nao_demonstrada: (i) =>
    `${i} e ${INICIATIVA}. Mesmo assim, recomendo manter o nível atual de acompanhamento na próxima implantação: falta observar João antecipando a um cliente o prazo, o que depende dele e o impacto de um atraso.`,
};

/** Só existe quando há e-mail enviado, isto é, do Evento 4 em diante. A tela só a mostra no Evento 6. */
export function recomendacao(s: Sessao): Recomendacao | null {
  const e = envio(s);
  if (!e) return null;
  const aplicacao = classificar(e.avaliacao);
  const nivel = NIVEL_POR_APLICACAO[aplicacao];
  const p = prazos("2026-10-30");
  const u = adocao("2026-10-30");
  const [m1, m2] = u.estado === "medido" ? u.janelas : [];

  return {
    aplicacao,
    nivel,
    porQue: [
      { texto: `João concluiu ${p.num} das ${p.den} etapas no prazo.`, fontes: ["cronograma-a", "cronograma-b"] },
      { texto: aplicacaoNoClienteB(e), fontes: ["email-cliente-b-enviado"] },
      { texto: "Por iniciativa própria, investigou a ausência de algumas equipes no treinamento.", fontes: ["emails-adocao"] },
      { texto: m1 && m2 ? `A adoção passou de ${pct(m1.num, m1.den)} para ${pct(m2.num, m2.den)}, acima da meta de ${META_ADOCAO}%.` : "", fontes: ["uso-cliente-b"] },
    ],
    texto: TEXTO[aplicacao](referenciasAtingidas(p.valor, u.estado === "medido" ? u.atual.valor : null)),
  };
}

/** O parágrafo de situação, em texto corrido (para o Slack da Maria). */
export const resumoDaRecomendacao = (r: Recomendacao): string => r.porQue.map((x) => x.texto).filter(Boolean).join(" ");

/* ------------------------------------------------------------------ */
/* Efeitos da decisão                                                  */
/* ------------------------------------------------------------------ */

export interface Efeitos {
  escolha: NivelAtuacao;
  /** "Nível de atuação na próxima implantação: Pleno." */
  titulo: string;
  /** O que a Maria passa a fazer. No nível Pleno, a revisão vem antes da confirmação com o cliente. */
  acompanhamento: string;
  /** A mensagem que o João recebe no Slack e vê no painel. */
  paraJoao: string;
  /** A decisão amplia a responsabilidade do João em relação a hoje? */
  ampliacao: boolean;
}

/** O que a decisão registrada muda para cada um. Tudo o que fala da decisão, em qualquer tela, sai daqui. */
export function efeitosDaDecisao(s: Pick<Sessao, "passo" | "decisao">): Efeitos | null {
  const d = decisaoVigente(s);
  if (!d) return null;
  const n = NIVEIS[d.escolha];
  return {
    escolha: d.escolha,
    titulo: `${TITULO_DA_DECISAO}: ${n.rotulo}.`,
    acompanhamento: n.acompanhamento,
    paraJoao: `A Maria definiu o seu nível de atuação na próxima implantação: ${n.rotulo}${d.escolha === "junior" ? ", o nível atual" : ""}. ${n.paraJoao}`,
    ampliacao: d.escolha !== "junior",
  };
}
