/**
 * Perspectiva da liderança (CEO e CHRO), na semana 12.
 *
 * Conteúdo fixo e dados fictícios agregados, sem IA. A linha da equipe da Maria
 * é calculada a partir da mesma visão que a Maria vê; as outras três equipes de
 * Implantação são fictícias e existem para dar escala ao exemplo.
 * Não há ranking, nota, distribuição forçada nem previsão sobre pessoas.
 */

import { equipe } from "./equipe";
import { decisaoVigente, situacaoBossa, type Sessao } from "./sessao";

export interface LinhaEquipe {
  gestor: string;
  pessoas: number;
  decisao: number;
  acompanhamento: number;
  semIntervencao: number;
  /** Das decisões pendentes, quantas são propostas de delegação e quantas pedem conversa de desenvolvimento. */
  delegacao: number;
  desenvolvimento: number;
  /** Dos casos em acompanhamento, quantos ainda não têm evidência suficiente para qualquer conclusão. */
  semEvidencia: number;
}

const OUTRAS: LinhaEquipe[] = [
  { gestor: "Renato", pessoas: 11, decisao: 1, acompanhamento: 2, semIntervencao: 8, delegacao: 1, desenvolvimento: 0, semEvidencia: 1 },
  { gestor: "Sílvia", pessoas: 12, decisao: 0, acompanhamento: 3, semIntervencao: 9, delegacao: 0, desenvolvimento: 0, semEvidencia: 1 },
  { gestor: "Tiago", pessoas: 11, decisao: 2, acompanhamento: 1, semIntervencao: 8, delegacao: 1, desenvolvimento: 1, semEvidencia: 0 },
];

/** Casos de feedback acompanhados até a entrega comparável seguinte, nas outras três equipes (fictício). */
const APLICACAO_OUTRAS = { semApoio: 5, comApoio: 4, naoAplicou: 2, semEvidencia: 2 };

export interface Atraso {
  gestor: string;
  cliente: string;
  marco: string;
  diasUteis: number;
  aguardavaEngenharia: boolean;
}

/** Os 12 atrasos de marcos de implantação mais recentes da área (fictício). O da Aurora é o do João. */
export const ATRASOS: Atraso[] = [
  { gestor: "Maria", cliente: "Aurora", marco: "Teste do pedido de compra", diasUteis: 2, aguardavaEngenharia: true },
  { gestor: "Maria", cliente: "Cedro", marco: "Teste do pedido de compra", diasUteis: 3, aguardavaEngenharia: true },
  { gestor: "Maria", cliente: "Nimbo", marco: "Treinamento dos aprovadores", diasUteis: 2, aguardavaEngenharia: false },
  { gestor: "Renato", cliente: "Dunas", marco: "Carga inicial de fornecedores", diasUteis: 4, aguardavaEngenharia: true },
  { gestor: "Renato", cliente: "Estela", marco: "Treinamento dos aprovadores", diasUteis: 1, aguardavaEngenharia: false },
  { gestor: "Renato", cliente: "Farol", marco: "Teste do pedido de compra", diasUteis: 2, aguardavaEngenharia: true },
  { gestor: "Sílvia", cliente: "Girassol", marco: "Fluxo de aprovação configurado", diasUteis: 2, aguardavaEngenharia: false },
  { gestor: "Sílvia", cliente: "Horizonte", marco: "Teste do pedido de compra", diasUteis: 5, aguardavaEngenharia: true },
  { gestor: "Sílvia", cliente: "Ipê", marco: "Início do uso", diasUteis: 3, aguardavaEngenharia: true },
  { gestor: "Tiago", cliente: "Jade", marco: "Cronograma aceito pelo cliente", diasUteis: 1, aguardavaEngenharia: false },
  { gestor: "Tiago", cliente: "Lume", marco: "Teste do pedido de compra", diasUteis: 2, aguardavaEngenharia: true },
  { gestor: "Tiago", cliente: "Maré", marco: "Carga inicial de fornecedores", diasUteis: 3, aguardavaEngenharia: true },
];

export interface VisaoLideranca {
  equipes: LinhaEquipe[];
  total: LinhaEquipe;
  aplicacao: { semApoio: number; comApoio: number; naoAplicou: number; semEvidencia: number; total: number };
  atrasos: { total: number; aguardavamEngenharia: number };
  /** A decisão da Maria sobre o João, se já foi registrada. */
  delegacoesDecididas: number;
}

export function lideranca(s: Sessao): VisaoLideranca {
  const v = equipe(s);
  const joao = v.membros.find((m) => m.id === "joao")!;
  const maria: LinhaEquipe = {
    gestor: "Maria",
    pessoas: v.membros.length,
    decisao: v.totais.decisao,
    acompanhamento: v.totais.acompanhamento,
    semIntervencao: v.totais.sem_intervencao,
    delegacao: joao.categoria === "decisao" ? 1 : 0,
    desenvolvimento: v.membros.filter((m) => m.categoria === "decisao" && m.id !== "joao").length,
    semEvidencia: v.membros.filter((m) => m.id === "pedro" && m.categoria === "acompanhamento").length,
  };
  const equipes = [maria, ...OUTRAS];
  const soma = (k: keyof Omit<LinhaEquipe, "gestor">) => equipes.reduce((n, e) => n + e[k], 0);
  const total: LinhaEquipe = {
    gestor: "Implantação",
    pessoas: soma("pessoas"),
    decisao: soma("decisao"),
    acompanhamento: soma("acompanhamento"),
    semIntervencao: soma("semIntervencao"),
    delegacao: soma("delegacao"),
    desenvolvimento: soma("desenvolvimento"),
    semEvidencia: soma("semEvidencia"),
  };

  const a = { ...APLICACAO_OUTRAS };
  const sit = situacaoBossa(s);
  if (sit === "independente") a.semApoio++;
  else if (sit === "com_apoio" || sit === "sugerido") a.comApoio++;
  else if (sit === "ausente") a.naoAplicou++;
  else a.semEvidencia++;

  const d = decisaoVigente(s);
  return {
    equipes,
    total,
    aplicacao: { ...a, total: a.semApoio + a.comApoio + a.naoAplicou + a.semEvidencia },
    atrasos: { total: ATRASOS.length, aguardavamEngenharia: ATRASOS.filter((x) => x.aguardavaEngenharia).length },
    delegacoesDecididas: d && d.escolha !== "nao_delegar" ? 1 : 0,
  };
}

/** Um exemplo de aprendizado organizacional. Texto fixo; a ação é simulada. */
export const PROPOSTA = {
  padrao: "Em 8 dos últimos 12 atrasos de implantação, os projetos aguardavam a importação de dados pela Engenharia.",
  ressalva:
    "É uma coincidência frequente, não uma causa comprovada. Em parte desses projetos, o dado do cliente também chegou depois do prazo, como na Aurora.",
  recomendacao:
    "Investigar a capacidade e o processo de priorização da Engenharia antes de atribuir os atrasos ao desempenho individual dos analistas de implantação.",
  proposta: "Incluir uma validação de capacidade da Engenharia antes de confirmar as datas de implantação com novos clientes.",
  decisao: "A mudança de processo depende de decisão humana: Diretoria de Operações e liderança de Engenharia.",
  metrica: "Atrasos de implantação em que o projeto aguardava importação pela Engenharia, por trimestre. Hoje: 8 de 12.",
};
