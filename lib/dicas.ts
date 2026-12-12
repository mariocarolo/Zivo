/**
 * Dicas de desenvolvimento do painel do João.
 *
 * São textos fixos, escolhidos por regra a partir do momento da história e das
 * evidências já aceitas. Nenhuma chamada de IA é feita para gerá-las. Um evento
 * futuro nunca influencia uma dica anterior, e nenhuma dica fala de senioridade.
 */

import { fatosAurora } from "./fatos";
import type { FonteId, KpiId } from "./records";
import { momento, situacaoBossa, type Sessao } from "./sessao";

export type RegraDica = "A" | "B" | "C" | "D" | "E" | "F" | "G";

export interface Dica {
  regra: RegraDica;
  kpi: KpiId;
  texto: string;
  /** A evidência que escolheu esta dica. */
  base: string;
  fontes: FonteId[];
}

/** Regra H: sem evidência suficiente, não há dica. */
export function dicas(s: Sessao): Partial<Record<KpiId, Dica>> {
  const m = momento(s);
  const sit = situacaoBossa(s);
  const f = fatosAurora(s);
  const saida: Partial<Record<KpiId, Dica>> = {};

  // Gestão de prazos
  if (m >= 3 && sit === "independente") {
    saida.prazos = {
      regra: "C",
      kpi: "prazos",
      texto: "Antes de confirmar datas com o próximo cliente, confira se a Engenharia tem outras importações na mesma semana.",
      base: "Na Bossa, você já explicou ao cliente o que dependia do prazo. Na Aurora, a importação entrou em uma fila com outros quatro projetos.",
      fontes: ["email-bossa-enviado", "fila-engenharia"],
    };
  } else if (m >= 3 && (sit === "com_apoio" || sit === "sugerido")) {
    saida.prazos = {
      regra: "D",
      kpi: "prazos",
      texto: "Na próxima comunicação parecida, escreva a sua versão antes de consultar o agente.",
      base: "Na Bossa, a explicação do que dependia do prazo chegou ao cliente com apoio do agente.",
      fontes: ["email-bossa-enviado"],
    };
  } else if (m >= 3 && sit === "ausente") {
    saida.prazos = {
      regra: "E",
      kpi: "prazos",
      texto: "Ao pedir um dado ao cliente, ligue o prazo aos próximos marcos: o que a Engenharia faz em seguida e qual teste depende disso.",
      base: "Na Bossa, o e-mail enviado não dizia o que dependia do prazo.",
      fontes: ["email-bossa-enviado", "cronograma-bossa"],
    };
  } else if (m >= 0 && f.avisoAntesDoPrazo === "confirmado") {
    saida.prazos = {
      regra: "A",
      kpi: "prazos",
      texto: "Registre as dependências no canal oficial do projeto, além de avisar o cliente por onde for mais rápido.",
      base: "Na Aurora, você avisou o cliente antes do prazo, por fora do e-mail do projeto.",
      fontes: ["evidencia-anexada", "emails-aurora"],
    };
  } else if (m >= 0) {
    saida.prazos = {
      regra: "B",
      kpi: "prazos",
      texto: "Explique as dependências já no primeiro pedido ao cliente: o que depende da data e o que muda se ela passar.",
      base:
        f.avisoAntesDoPrazo === "sem_data"
          ? "Na Aurora, o registro anexado mostra o aviso ao cliente, mas sem data visível."
          : "Nos registros disponíveis da Aurora, não foi possível confirmar esse aviso antes do prazo. Isso não quer dizer que ele não aconteceu.",
      fontes: f.origemDoAviso ? ["evidencia-anexada", "emails-aurora"] : ["emails-aurora"],
    };
  }

  // Aceite na primeira validação
  if (m >= 5) {
    saida.aceite = {
      regra: "F",
      kpi: "aceite",
      texto: "Quando áreas diferentes do cliente pedirem coisas diferentes, alinhe os requisitos entre elas antes de configurar.",
      base: "Na Bossa, a linha de exemplo que você mandou fez o Financeiro pedir um campo que Compras não tinha citado.",
      fontes: ["emails-bossa-relatorio", "entregas-bossa"],
    };
  }

  // Adoção após o início do uso
  if (m >= 5) {
    saida.adocao = {
      regra: "G",
      kpi: "adocao",
      texto: "Compartilhe com o time de Treinamento o que você descobriu sobre quem perdeu a primeira turma.",
      base: "Você investigou o uso baixo por conta própria e soube pelo cliente que duas áreas estavam fora no dia do treinamento.",
      fontes: ["emails-bossa-uso", "convite-treinamento"],
    };
  }

  return saida;
}
