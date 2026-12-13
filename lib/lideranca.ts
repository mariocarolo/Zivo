/**
 * Perspectiva da liderança (CEO e CHRO), na semana 12.
 *
 * Conteúdo fixo e dados fictícios agregados, sem IA. A linha da equipe da Maria
 * é calculada a partir da mesma visão que a Maria vê; as outras três equipes de
 * Implantação são fictícias e existem para dar escala ao exemplo.
 * Não há ranking, nota, distribuição forçada nem previsão sobre pessoas.
 *
 * O progresso depois do feedback olha só se o aprendizado apareceu no trabalho
 * entregue. Usar o agente para fazer o trabalho não entra na conta.
 */

import { equipe } from "./equipe";
import { decisaoVigente, situacaoClienteB, type Sessao } from "./sessao";

export interface LinhaEquipe {
  gestor: string;
  pessoas: number;
  decisao: number;
  acompanhamento: number;
  semIntervencao: number;
  /** Das decisões pendentes, quantas são propostas de mais autonomia e quantas pedem conversa de desenvolvimento. */
  autonomia: number;
  desenvolvimento: number;
  /** Dos casos em acompanhamento, quantos ainda não têm evidência suficiente para qualquer conclusão. */
  semEvidencia: number;
}

const OUTRAS: LinhaEquipe[] = [
  { gestor: "Renato", pessoas: 11, decisao: 1, acompanhamento: 2, semIntervencao: 8, autonomia: 1, desenvolvimento: 0, semEvidencia: 1 },
  { gestor: "Sílvia", pessoas: 12, decisao: 0, acompanhamento: 3, semIntervencao: 9, autonomia: 0, desenvolvimento: 0, semEvidencia: 1 },
  { gestor: "Tiago", pessoas: 11, decisao: 2, acompanhamento: 1, semIntervencao: 8, autonomia: 1, desenvolvimento: 1, semEvidencia: 0 },
];

/** Feedbacks acompanhados até a oportunidade comparável seguinte, sem contar o do João (fictício). */
const APLICACAO_OUTROS = { aplicaram: 9, aindaApresentam: 2, semEvidencia: 2 };

export interface Atraso {
  gestor: string;
  cliente: string;
  etapa: string;
  diasUteis: number;
  aguardavaEngenharia: boolean;
}

/**
 * Os 12 atrasos de etapas de implantação mais recentes da área, somando as quatro
 * equipes (fictício). É um conjunto de projetos, não de pessoas: não tem relação
 * com o tamanho da equipe da Maria. O do Cliente A é o do João.
 */
export const ATRASOS: Atraso[] = [
  { gestor: "Maria", cliente: "Cliente A", etapa: "Teste do pedido de compra", diasUteis: 2, aguardavaEngenharia: true },
  { gestor: "Maria", cliente: "Cliente C", etapa: "Teste do pedido de compra", diasUteis: 3, aguardavaEngenharia: true },
  { gestor: "Maria", cliente: "Cliente D", etapa: "Treinamento dos aprovadores", diasUteis: 2, aguardavaEngenharia: false },
  { gestor: "Renato", cliente: "Cliente E", etapa: "Carga inicial de fornecedores", diasUteis: 4, aguardavaEngenharia: true },
  { gestor: "Renato", cliente: "Cliente F", etapa: "Treinamento dos aprovadores", diasUteis: 1, aguardavaEngenharia: false },
  { gestor: "Renato", cliente: "Cliente G", etapa: "Teste do pedido de compra", diasUteis: 2, aguardavaEngenharia: true },
  { gestor: "Sílvia", cliente: "Cliente H", etapa: "Fluxo de aprovação configurado", diasUteis: 2, aguardavaEngenharia: false },
  { gestor: "Sílvia", cliente: "Cliente I", etapa: "Teste do pedido de compra", diasUteis: 5, aguardavaEngenharia: true },
  { gestor: "Sílvia", cliente: "Cliente J", etapa: "Início do uso", diasUteis: 3, aguardavaEngenharia: true },
  { gestor: "Tiago", cliente: "Cliente K", etapa: "Cronograma aceito pelo cliente", diasUteis: 1, aguardavaEngenharia: false },
  { gestor: "Tiago", cliente: "Cliente L", etapa: "Teste do pedido de compra", diasUteis: 2, aguardavaEngenharia: true },
  { gestor: "Tiago", cliente: "Cliente M", etapa: "Carga inicial de fornecedores", diasUteis: 3, aguardavaEngenharia: true },
];

export interface VisaoLideranca {
  equipes: LinhaEquipe[];
  total: LinhaEquipe;
  aplicacao: { aplicaram: number; aindaApresentam: number; semEvidencia: number; total: number };
  atrasos: { total: number; aguardavamEngenharia: number };
  /** A decisão da Maria sobre o João, se ela ampliou a autonomia dele. */
  autonomiasDecididas: number;
}

export function lideranca(s: Sessao): VisaoLideranca {
  const v = equipe(s);
  const maria: LinhaEquipe = {
    gestor: "Maria",
    pessoas: v.pessoas,
    decisao: v.totais.decisao,
    acompanhamento: v.totais.acompanhamento,
    semIntervencao: v.totais.sem_intervencao,
    autonomia: v.joao.categoria === "decisao" ? 1 : 0,
    desenvolvimento: 0,
    semEvidencia: 0,
  };
  const equipes = [maria, ...OUTRAS];
  const soma = (k: keyof Omit<LinhaEquipe, "gestor">) => equipes.reduce((n, e) => n + e[k], 0);
  const total: LinhaEquipe = {
    gestor: "Implantação",
    pessoas: soma("pessoas"),
    decisao: soma("decisao"),
    acompanhamento: soma("acompanhamento"),
    semIntervencao: soma("semIntervencao"),
    autonomia: soma("autonomia"),
    desenvolvimento: soma("desenvolvimento"),
    semEvidencia: soma("semEvidencia"),
  };

  // O caso do João entra pelo conteúdo do e-mail enviado, sem olhar como o texto foi escrito.
  const a = { ...APLICACAO_OUTROS };
  const sit = situacaoClienteB(s);
  if (sit === "aplicado" || sit === "parcial") a.aplicaram++;
  else if (sit === "oportunidade") a.aindaApresentam++;
  else a.semEvidencia++;

  const d = decisaoVigente(s);
  return {
    equipes,
    total,
    aplicacao: { ...a, total: a.aplicaram + a.aindaApresentam + a.semEvidencia },
    atrasos: { total: ATRASOS.length, aguardavamEngenharia: ATRASOS.filter((x) => x.aguardavaEngenharia).length },
    autonomiasDecididas: d && d.escolha !== "manter" ? 1 : 0,
  };
}

/** Um exemplo de aprendizado organizacional. Texto fixo; a ação é simulada. */
export const PROPOSTA = {
  padrao: "Em 8 dos últimos 12 atrasos de implantação, os projetos aguardavam a importação de dados pela Engenharia.",
  ressalva: "É uma coincidência frequente, não uma causa comprovada. Em parte desses projetos, o dado do cliente também chegou depois do prazo, como no Cliente A.",
  recomendacao: "Investigar a capacidade e o processo de priorização da Engenharia antes de atribuir os atrasos ao desempenho individual dos analistas de implantação.",
  proposta: "Incluir uma validação de capacidade da Engenharia antes de confirmar as datas de implantação com novos clientes.",
  decisao: "A mudança de processo depende de decisão humana: Diretoria de Operações e liderança de Engenharia.",
  metrica: "Atrasos de implantação em que o projeto aguardava importação pela Engenharia, por trimestre. Hoje: 8 de 12.",
};
