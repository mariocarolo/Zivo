/**
 * Visão da equipe da Maria: quem precisa de atenção e qual decisão está pendente.
 *
 * A Maria lidera 10 pessoas. O João é o único caso com história na demonstração,
 * derivado das evidências da sessão. Os outros nove aparecem só de forma agregada:
 * existem para mostrar que ela recebe um resumo priorizado, e não dez relatórios.
 * Não há IA aqui.
 */

import { NIVEIS } from "./delegacao";
import { fatosClienteA, resumoParaMaria } from "./fatos";
import { prazos } from "./kpi";
import { PESSOAS } from "./records";
import { decisaoDesatualizada, decisaoVigente, momento, situacaoClienteB, type Sessao } from "./sessao";
import { hojeMaria, momentoMaria } from "./textos";

export type Categoria = "decisao" | "acompanhamento" | "sem_intervencao";

export interface Membro {
  nome: string;
  cargo: string;
  categoria: Categoria;
  situacao: string;
  acao: string;
}

export const ROTULO_CATEGORIA: Record<Categoria, { um: string; varios: string }> = {
  decisao: { um: "decisão pendente", varios: "decisões pendentes" },
  acompanhamento: { um: "situação em acompanhamento", varios: "situações em acompanhamento" },
  sem_intervencao: { um: "colaborador sem necessidade de intervenção imediata", varios: "colaboradores sem necessidade de intervenção imediata" },
};

export const SEM_INTERVENCAO = "Nenhuma intervenção necessária neste momento.";

function joao(s: Sessao, m: number): Membro {
  const base = { nome: "João", cargo: PESSOAS.joao.cargo };
  const f = fatosClienteA(s);
  const sit = situacaoClienteB(s);
  if (m < 0) {
    const a = prazos(hojeMaria(s)).porCliente.a!;
    return { ...base, categoria: "sem_intervencao", situacao: `Cliente A dentro do cronograma: ${a.num} de ${a.den} etapas concluídas dentro do prazo.`, acao: SEM_INTERVENCAO };
  }
  if (m <= 2) {
    return f.avisoAntesDoPrazo === "confirmado"
      ? { ...base, categoria: "sem_intervencao", situacao: resumoParaMaria(f), acao: SEM_INTERVENCAO }
      : { ...base, categoria: "acompanhamento", situacao: resumoParaMaria(f), acao: "Acompanhar a próxima entrega comparável" };
  }
  if (m === 3) {
    if (sit === "aplicado") {
      return { ...base, categoria: "sem_intervencao", situacao: "No Cliente B, comunicou ao cliente o prazo e o que dependia da planilha. O teste aconteceu na data combinada.", acao: SEM_INTERVENCAO };
    }
    if (sit === "parcial") {
      return {
        ...base,
        categoria: "sem_intervencao",
        situacao: "No Cliente B, explicou ao cliente o que dependia da planilha; o pedido ficou incompleto em um ponto. O teste aconteceu na data combinada.",
        acao: SEM_INTERVENCAO,
      };
    }
    return {
      ...base,
      categoria: "acompanhamento",
      situacao: "Teste do Cliente B realizado na data combinada. O e-mail ao cliente sobre a planilha ainda tem um ponto a desenvolver.",
      acao: "Acompanhar a próxima comunicação de prazo",
    };
  }
  if (m === 5) {
    return {
      ...base,
      categoria: "acompanhamento",
      situacao: "Utilização do Cliente B abaixo da meta na primeira medição. João já havia procurado o cliente por iniciativa própria.",
      acao: "Acompanhar a segunda medição, em 30/Out",
    };
  }
  const d = decisaoVigente(s);
  if (d) {
    return {
      ...base,
      categoria: "acompanhamento",
      situacao: d.escolha === "manter" ? "Você decidiu manter o nível atual de acompanhamento." : `Decisão registrada: ${NIVEIS[d.escolha].curto}.`,
      acao: d.escolha === "manter" ? "Reavaliar na próxima implantação" : "Acompanhar a próxima implantação",
    };
  }
  return {
    ...base,
    categoria: "decisao",
    situacao:
      sit === "aplicado" || sit === "parcial"
        ? "Demonstrou evolução na comunicação com o cliente e iniciativa durante a implantação do Cliente B."
        : sit === "oportunidade"
          ? "Mostrou iniciativa e bons resultados na implantação do Cliente B. A comunicação de prazos e dependências ainda tem um ponto a desenvolver."
          : "Mostrou iniciativa e bons resultados na implantação do Cliente B. A comunicação de prazos ao cliente não pôde ser observada.",
    acao: decisaoDesatualizada(s) ? "Reconfirmar a decisão de autonomia" : "Avaliar autonomia na próxima implantação",
  };
}

export interface VisaoEquipe {
  ate: string;
  /** Verdadeiro enquanto o agente ainda confere com o João os registros do Cliente A. */
  quinzenaAberta: boolean;
  /** Pessoas na equipe, com o João. */
  pessoas: number;
  joao: Membro;
  /** Os outros colaboradores, só em número: nenhum pede intervenção. */
  demais: number;
  totais: Record<Categoria, number>;
}

export function equipe(s: Sessao): VisaoEquipe {
  const m = momentoMaria(s);
  const j = joao(s, m);
  const demais = PESSOAS.maria.diretos - 1;
  const totais: Record<Categoria, number> = { decisao: 0, acompanhamento: 0, sem_intervencao: demais };
  totais[j.categoria]++;
  return { ate: hojeMaria(s), quinzenaAberta: momento(s) === 0, pessoas: PESSOAS.maria.diretos, joao: j, demais, totais };
}
