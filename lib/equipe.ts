/**
 * Visão da equipe da Maria: quem precisa de atenção e qual decisão está pendente.
 *
 * O João é o único caso derivado das evidências da sessão. Os outros onze
 * colaboradores são fictícios e leves: existem para mostrar que a Maria recebe
 * uma lista priorizada, e não doze relatórios. Não há IA aqui.
 */

import { NIVEIS } from "./delegacao";
import { fatosAurora } from "./fatos";
import { PESSOAS } from "./records";
import { decisaoDesatualizada, decisaoVigente, momento, situacaoBossa, type Sessao } from "./sessao";
import { hojeMaria, momentoMaria } from "./textos";

export type Categoria = "decisao" | "acompanhamento" | "sem_intervencao";

export interface Membro {
  id: string;
  nome: string;
  cargo: string;
  categoria: Categoria;
  situacao: string;
  acao: string;
}

export const ROTULO_CATEGORIA: Record<Categoria, { um: string; varios: string }> = {
  decisao: { um: "decisão pendente", varios: "decisões pendentes" },
  acompanhamento: { um: "situação em acompanhamento", varios: "situações em acompanhamento" },
  sem_intervencao: { um: "sem necessidade de intervenção imediata", varios: "sem necessidade de intervenção imediata" },
};

const SEM = "Nenhuma intervenção necessária neste momento.";
const DEMAIS = ["Beatriz", "Caio", "Daniela", "Eduardo", "Fernanda", "Gustavo", "Helena", "Igor", "Larissa"];

function joao(s: Sessao, m: number): Membro {
  const base = { id: "joao", nome: "João", cargo: PESSOAS.joao.cargo };
  const f = fatosAurora(s);
  const sit = situacaoBossa(s);
  if (m < 0) return { ...base, categoria: "sem_intervencao", situacao: "Aurora dentro do cronograma: 2 de 2 marcos na data.", acao: SEM };
  if (m <= 2) {
    return f.avisoAntesDoPrazo === "confirmado"
      ? {
          ...base,
          categoria: "sem_intervencao",
          situacao: "Teste da Aurora dois dias úteis depois do combinado. Há evidência de que ele avisou o cliente antes do prazo.",
          acao: SEM,
        }
      : {
          ...base,
          categoria: "acompanhamento",
          situacao: "Teste da Aurora dois dias úteis depois do combinado. É um atraso isolado, e a Engenharia tinha fila na mesma semana.",
          acao: "Acompanhar a próxima entrega comparável",
        };
  }
  if (m === 3) {
    return sit === "ausente"
      ? {
          ...base,
          categoria: "acompanhamento",
          situacao: "Prazo da Bossa cumprido. O e-mail ao cliente não explicou o que dependia do prazo.",
          acao: "Acompanhar a próxima entrega comparável",
        }
      : {
          ...base,
          categoria: "sem_intervencao",
          situacao: sit === "independente" ? "Na Bossa, explicou ao cliente o que dependia do prazo, sem apoio do agente." : "Na Bossa, explicou ao cliente o que dependia do prazo, com apoio do agente.",
          acao: SEM,
        };
  }
  if (m === 5) {
    return {
      ...base,
      categoria: "acompanhamento",
      situacao: "Uso da Bossa abaixo da meta acordada. Ele investigou por conta própria e marcou uma segunda turma de treinamento.",
      acao: "Acompanhar a segunda medição, em 30/10",
    };
  }
  const d = decisaoVigente(s);
  if (d) {
    return {
      ...base,
      categoria: "acompanhamento",
      situacao: d.escolha === "nao_delegar" ? "Você decidiu não delegar a reunião inicial agora." : `Delegação registrada: ${NIVEIS[d.escolha].curto}.`,
      acao: d.escolha === "nao_delegar" ? "Reavaliar na próxima entrega comparável" : "Acompanhar a reunião inicial do próximo cliente",
    };
  }
  return {
    ...base,
    categoria: "decisao",
    situacao:
      sit === "ausente"
        ? "Bons resultados e iniciativa na implantação da Bossa. A comunicação de dependências ao cliente ainda não apareceu."
        : "Demonstrou evolução e iniciativa na implantação da Bossa.",
    acao: decisaoDesatualizada(s) ? "Reconfirmar a decisão de delegação" : "Avaliar delegação",
  };
}

function ana(m: number): Membro {
  const base = { id: "ana", nome: "Ana", cargo: "Analista de Implantação" };
  if (m < 1) return { ...base, categoria: "sem_intervencao", situacao: SEM, acao: SEM };
  if (m < 6) {
    return {
      ...base,
      categoria: "acompanhamento",
      situacao: m < 5 ? "Duas entregas devolvidas pelo cliente por falta de um requisito combinado. O agente enviou uma orientação." : "Nova devolução pelo mesmo motivo, depois da orientação.",
      acao: "Acompanhar a próxima entrega",
    };
  }
  return { ...base, categoria: "decisao", situacao: "Dificuldade recorrente em entregas semelhantes mesmo após orientações anteriores.", acao: "Avaliar conversa de desenvolvimento" };
}

function pedro(m: number): Membro {
  const base = { id: "pedro", nome: "Pedro", cargo: "Analista de Implantação" };
  if (m < 6) return { ...base, categoria: "sem_intervencao", situacao: SEM, acao: SEM };
  return {
    ...base,
    categoria: "acompanhamento",
    situacao: "Queda recente em um indicador, ainda sem evidência suficiente para concluir que há um problema.",
    acao: "Acompanhar",
  };
}

export interface VisaoEquipe {
  ate: string;
  /** Verdadeiro enquanto o agente ainda confere com o João os registros da Aurora. */
  quinzenaAberta: boolean;
  membros: Membro[];
  totais: Record<Categoria, number>;
}

const ORDEM: Categoria[] = ["decisao", "acompanhamento", "sem_intervencao"];

export function equipe(s: Sessao): VisaoEquipe {
  const m = momentoMaria(s);
  const membros: Membro[] = [
    joao(s, m),
    ana(m),
    pedro(m),
    ...DEMAIS.map((nome) => ({ id: nome.toLowerCase(), nome, cargo: "Analista de Implantação", categoria: "sem_intervencao" as Categoria, situacao: SEM, acao: SEM })),
  ].sort((a, b) => ORDEM.indexOf(a.categoria) - ORDEM.indexOf(b.categoria));
  const totais: Record<Categoria, number> = { decisao: 0, acompanhamento: 0, sem_intervencao: 0 };
  for (const x of membros) totais[x.categoria]++;
  return { ate: hojeMaria(s), quinzenaAberta: momento(s) === 0, membros, totais };
}
