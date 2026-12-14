/**
 * A equipe da Maria: dez pessoas em quatro categorias que não se sobrepõem.
 *
 * O João é o único caso com história na demonstração, derivado do estado da
 * sessão. Os outros nove formam uma base fictícia fixa e aparecem só em número:
 * não há perfis, histórias nem fluxos para eles. A visão da Maria e a visão da
 * liderança saem desta mesma função, então os totais nunca divergem.
 * Não há IA aqui.
 */

import { ausentes, classificar, COM_APOIO, pontos, pontosNegados, presentes } from "./email";
import { efeitosDaDecisao, recomendacao } from "./delegacao";
import { adocao, prazos } from "./kpi";
import { AGENTE, META_ADOCAO, PESSOAS } from "./records";
import { pct } from "./datas";
import { envio, hojeMaria, momento, momentoMaria, type Sessao } from "./sessao";
import { RESUMO_CLIENTE_A } from "./textos";

export type Categoria = "prontos" | "intervencao" | "acompanhamento" | "sem_intervencao";

export const CATEGORIAS: Categoria[] = ["prontos", "intervencao", "acompanhamento", "sem_intervencao"];

export const ROTULO_CATEGORIA: Record<Categoria, string> = {
  prontos: "Prontos para assumir mais responsabilidades",
  intervencao: "Intervenção recomendada",
  acompanhamento: "Em acompanhamento",
  sem_intervencao: "Sem necessidade de intervenção",
};

/** Os outros nove colaboradores (fictício, estável): uma prontidão aguardando decisão, uma intervenção, dois em acompanhamento, cinco sem ação. */
export const DEMAIS: Record<Categoria, number> = { prontos: 1, intervencao: 1, acompanhamento: 2, sem_intervencao: 5 };

export interface JoaoNaEquipe {
  categoria: Categoria;
  /** Uma linha: o que aconteceu. */
  situacao: string;
  /** Uma linha: o que a Maria faz, se é que precisa fazer algo. */
  acao: string;
  /** Há uma decisão esperando a Maria. */
  decisaoPendente: boolean;
  /** A situação se apoia no registro que o João apresentou. A gestão vê só o rótulo, nunca o arquivo. */
  usaRegistro: boolean;
}

export interface VisaoEquipe {
  ate: string;
  /** Verdadeiro enquanto o People OS ainda confere com o João os registros do Cliente A. */
  quinzenaAberta: boolean;
  pessoas: number;
  joao: JoaoNaEquipe;
  totais: Record<Categoria, number>;
  /** Entre os prontos: ampliações já aprovadas e ampliações aguardando decisão. */
  aprovadas: number;
  pendentes: number;
  detalhe: Record<Categoria, string>;
}

const SEM_ACAO = "Nenhuma ação sua é necessária.";

function joao(s: Sessao, m: number): JoaoNaEquipe {
  const acompanha = (situacao: string, acao: string, usaRegistro = false): JoaoNaEquipe => ({ categoria: "acompanhamento", situacao, acao, decisaoPendente: false, usaRegistro });

  if (m < 0) {
    const a = prazos(hojeMaria(s)).porCliente.a!;
    return acompanha(`Cliente A dentro do cronograma: ${a.num}/${a.den} etapas concluídas dentro do prazo.`, SEM_ACAO);
  }
  if (m <= 2) {
    return acompanha(
      RESUMO_CLIENTE_A,
      `${SEM_ACAO} O ${AGENTE} já orientou o João e acompanha a próxima entrega parecida, no Cliente B.`,
      true,
    );
  }
  if (m === 3) {
    const e = envio(s)!;
    const a = e.avaliacao;
    const sit = classificar(a);
    const teste = "O teste aconteceu na data combinada.";
    if (sit === "completa") {
      const apoio = COM_APOIO[e.origem];
      return acompanha(`No Cliente B, João antecipou ao cliente o prazo, a dependência da Engenharia e o impacto de um atraso${apoio ? `, ${apoio}` : ""}. ${teste}`, SEM_ACAO);
    }
    if (sit === "parcial") {
      const faltam = ausentes(a);
      const falta = !faltam.length ? "trouxe uma informação que não consta do cronograma" : `${a.fonte === "local" ? "não foi possível confirmar" : "não informou"} ${pontosNegados(faltam)}`;
      return acompanha(`No Cliente B, o e-mail do João informou ${pontos(presentes(a))}; ${falta}. ${teste}`, `${SEM_ACAO} O ${AGENTE} já orientou o João.`);
    }
    return acompanha(
      `No Cliente B, o e-mail do João ${a.prazo === "incorreto" ? "informou um prazo diferente do cronograma" : `não informou ${pontosNegados(ausentes(a))}`}. ${teste}`,
      `${SEM_ACAO} O ${AGENTE} orientou o João e acompanha a próxima comunicação de prazo.`,
    );
  }
  if (m === 5) {
    return acompanha(
      `Adoção do Cliente B em 38% na primeira medição, abaixo da meta de ${META_ADOCAO}%. João já havia investigado, por iniciativa própria, a ausência de equipes no treinamento.`,
      "Acompanhar a segunda medição, em 30/Out.",
    );
  }

  if (m === 6) {
    // Evento 5.1: a segunda medição fechou, e a recomendação sobre a próxima implantação ainda não foi apresentada.
    const u = adocao(hojeMaria(s));
    const resultado = u.estado === "medido" ? pct(u.atual.num, u.atual.den) : "";
    return acompanha(
      `Adoção do Cliente B em ${resultado} na segunda medição, acima da meta de ${META_ADOCAO}%. João havia investigado, por iniciativa própria, a ausência de equipes no treinamento.`,
      SEM_ACAO,
    );
  }

  const efeito = efeitosDaDecisao(s);
  if (efeito) {
    return { categoria: efeito.ampliacao ? "prontos" : "acompanhamento", situacao: efeito.titulo, acao: efeito.acompanhamento, decisaoPendente: false, usaRegistro: false };
  }
  const p = prazos(hojeMaria(s));
  const u = adocao(hojeMaria(s));
  const r = recomendacao(s);
  return {
    // Com a recomendação de manter o nível atual, o João segue em acompanhamento até a Maria decidir.
    categoria: r?.nivel === "pleno" ? "prontos" : "acompanhamento",
    situacao: `João concluiu ${p.num} das ${p.den} etapas no prazo${u.estado === "medido" ? `, e a adoção do Cliente B chegou a ${pct(u.atual.num, u.atual.den)}` : ""}.`,
    acao: "Decidir o nível de atuação do João na próxima implantação.",
    decisaoPendente: true,
    usaRegistro: false,
  };
}

const NUMERO = ["Nenhuma", "Uma", "Duas", "Três"];

function detalheProntos(aprovadas: number, pendentes: number): string {
  if (aprovadas && pendentes) return `${NUMERO[aprovadas]} ampliação aprovada e ${pendentes === 1 ? "outra" : `outras ${NUMERO[pendentes].toLowerCase()}`} aguardando decisão.`;
  if (aprovadas) return `${NUMERO[aprovadas]} ${aprovadas === 1 ? "ampliação aprovada" : "ampliações aprovadas"}.`;
  return pendentes === 1 ? "Uma ampliação aguardando decisão." : `${NUMERO[pendentes]} ampliações aguardando decisão.`;
}

/** `m` é o momento de quem olha. A liderança sempre olha o fechamento, em 30/Out. */
export function equipe(s: Sessao, m: number = momentoMaria(s)): VisaoEquipe {
  const j = joao(s, m);
  const totais = { ...DEMAIS };
  totais[j.categoria]++;
  const aprovadas = j.categoria === "prontos" && !j.decisaoPendente ? 1 : 0;
  const pendentes = totais.prontos - aprovadas;
  return {
    ate: hojeMaria(s),
    quinzenaAberta: momento(s) === 0,
    pessoas: PESSOAS.maria.diretos,
    joao: j,
    totais,
    aprovadas,
    pendentes,
    detalhe: {
      prontos: detalheProntos(aprovadas, pendentes),
      intervencao: "Uma conversa com a gestão é recomendada.",
      acompanhamento: "Aguardando novas evidências.",
      sem_intervencao: "Nenhuma ação imediata.",
    },
  };
}
