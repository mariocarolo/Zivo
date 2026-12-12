/**
 * Recomendação de delegação para a Maria. Regra em código, sem IA.
 *
 * A oportunidade é sempre a mesma: conduzir a reunião inicial com Compras e
 * Financeiro do próximo cliente. O que muda é quanta supervisão acompanha,
 * conforme o que os registros mostram. A decisão é da Maria.
 */

import { fatosAurora } from "./fatos";
import type { FonteId } from "./records";
import { decisaoVigente, situacaoBossa, type NivelDelegacao, type Sessao } from "./sessao";

export type Cenario = "A" | "B" | "C" | "D";

export const NIVEIS: Record<NivelDelegacao, { curto: string; texto: string; paraJoao: string; acompanhamento: string }> = {
  autonomia: {
    curto: "João conduz; Maria revisa o plano depois",
    texto: "Delegar ao João a condução da reunião inicial com Compras e Financeiro do próximo cliente. Maria revisa o plano de implantação após a reunião.",
    paraJoao: "Você conduz a reunião inicial com Compras e Financeiro do próximo cliente. A Maria revisa com você o plano de implantação depois da reunião.",
    acompanhamento: "Revisar com o João o plano de implantação que sair da reunião.",
  },
  pauta_previa: {
    curto: "João conduz; Maria revisa a pauta antes",
    texto: "Delegar ao João a condução da reunião inicial, com uma revisão prévia da pauta e das principais dependências do projeto pela Maria.",
    paraJoao: "Você conduz a reunião inicial com Compras e Financeiro do próximo cliente. Antes dela, a Maria revisa com você a pauta e as principais dependências do projeto.",
    acompanhamento: "Revisar a pauta e as dependências com o João antes da reunião.",
  },
  conjunta: {
    curto: "João e Maria conduzem juntos",
    texto: "Propor que João conduza a reunião inicial em conjunto com Maria, assumindo a preparação e a apresentação das principais dependências do projeto.",
    paraJoao: "Você conduz a reunião inicial do próximo cliente em conjunto com a Maria. A preparação e a apresentação das principais dependências do projeto ficam com você.",
    acompanhamento: "Conduzir a reunião com o João e observar como ele apresenta as dependências.",
  },
};

export interface Recomendacao {
  cenario: Cenario;
  nivel: NivelDelegacao;
  texto: string;
  porQue: { texto: string; fontes: FonteId[] }[];
  incertezas: string[];
  /** Se a Maria não delegar: o que acontece em seguida e o que reabre a conversa. */
  seNaoDelegar: string;
}

export function recomendacao(s: Sessao): Recomendacao {
  const sit = situacaoBossa(s);
  const env = s.rascunho.enviado;
  const f = fatosAurora(s);
  const prazoDivergente = !!env && env.fatos.prazo !== "correto";

  let cenario: Cenario;
  if (sit === "ausente") cenario = "C";
  else if (sit === "nao_enviado" || sit === "pendente" || prazoDivergente) cenario = "D";
  else cenario = sit === "independente" ? "A" : "B";

  const nivel: NivelDelegacao = cenario === "A" ? "autonomia" : cenario === "C" ? "conjunta" : "pauta_previa";

  const comunicacao: Record<Cenario, string> = {
    A: "Na Bossa, explicou ao cliente o que dependia do prazo, sem apoio do agente.",
    B:
      sit === "sugerido"
        ? "Na Bossa, o e-mail ao cliente explicou o que dependia do prazo. O texto partiu de uma sugestão do agente. Usar o apoio não é falha: mostra o que ainda não foi observado sem ele."
        : "Na Bossa, o e-mail ao cliente explicou o que dependia do prazo depois da revisão do agente. Usar o apoio não é falha: mostra o que ainda não foi observado sem ele.",
    C: "Na Bossa, o e-mail enviado ao cliente não explicou o que dependia do prazo. O prazo foi cumprido mesmo assim; o resultado não diz nada sobre a comunicação.",
    D: prazoDivergente
      ? `Na Bossa, as evidências apontam em direções diferentes: o e-mail ao cliente ${sit === "ausente" ? "não explicou" : "explicou"} o que dependia do prazo, mas ${env!.fatos.prazo === "incorreto" ? "citou uma data diferente da do cronograma" : "não disse até quando a planilha deveria chegar"}.`
      : "Não há e-mail do João ao cliente sobre a planilha da Bossa. A comunicação de dependências não pôde ser observada.",
  };

  const aurora =
    f.avisoAntesDoPrazo === "confirmado"
      ? "Na Aurora, há evidência de aviso ao cliente antes do prazo, fora do canal oficial do projeto."
      : f.avisoAntesDoPrazo === "sem_data"
        ? "Na Aurora, há um registro de aviso ao cliente sem data comprovada."
        : "Na Aurora, os registros não confirmam o aviso das consequências antes do prazo.";

  const texto =
    cenario === "D"
      ? "Delegar ao João a condução da reunião inicial, com uma revisão prévia da pauta, das datas e das principais dependências do projeto pela Maria, e reavaliar o nível de supervisão depois dessa reunião. As evidências sobre a comunicação de dependências ainda são insuficientes ou contraditórias."
      : NIVEIS[nivel].texto;

  const incertezas = [
    "São dois projetos e uma entrega comparável. É pouco para um padrão; a reunião delegada é mais uma evidência, não uma conclusão.",
    ...(cenario === "B" ? ["Ainda não foi observado como o João comunica dependências sem apoio do agente."] : []),
    ...(cenario === "C" ? ["Um e-mail não define o desempenho do João. O prazo da Bossa foi cumprido, e os registros não mostram se o e-mail teve relação com isso."] : []),
    ...(f.contestada ? ["O João discorda da interpretação registrada sobre a Aurora. Vale ouvir a versão dele antes de decidir."] : []),
    "O aumento de uso veio depois da segunda turma; os dados não mostram quanto dele se deve ao treinamento.",
  ];

  const seNaoDelegar =
    cenario === "A"
      ? "O agente volta ao assunto no fechamento do próximo projeto do João. Condição para reavaliar: uma nova entrega em que ele comunique prazo e dependências ao cliente sem apoio."
      : cenario === "C"
        ? "O agente acompanha a próxima comunicação de prazo do João a um cliente. Condição para reavaliar: um e-mail em que ele explique, antes do prazo, o que depende da data."
        : "O agente acompanha a próxima comunicação de prazo do João a um cliente. Condição para reavaliar: ele explicar o que depende da data antes de consultar o agente.";

  return {
    cenario,
    nivel,
    texto,
    porQue: [
      { texto: "Na Bossa, 4 de 4 marcos na data combinada e 3 de 3 entregas aceitas na primeira revisão.", fontes: ["cronograma-bossa", "entregas-bossa"] },
      { texto: comunicacao[cenario], fontes: env ? ["email-bossa-enviado", "cronograma-bossa"] : ["cronograma-bossa"] },
      {
        texto: "Investigou o uso baixo por conta própria, antes de qualquer aviso. Depois da segunda turma, o uso foi de 19 para 41 das 50 pessoas habilitadas.",
        fontes: ["emails-bossa-uso", "uso-bossa"],
      },
      { texto: aurora, fontes: f.origemDoAviso ? ["emails-aurora", "evidencia-anexada"] : ["emails-aurora"] },
    ],
    incertezas,
    seNaoDelegar,
  };
}

/** O que a decisão registrada muda para cada um. Só existe enquanto a decisão vale. */
export function efeitosDaDecisao(s: Sessao): { titulo: string; paraJoao: string; acompanhamento: string } | null {
  const d = decisaoVigente(s);
  if (!d) return null;
  if (d.escolha === "nao_delegar") {
    const r = recomendacao(s);
    return {
      titulo: "Você decidiu não delegar a reunião inicial agora.",
      paraJoao: "A Maria decidiu não delegar a reunião inicial do próximo cliente agora. Ela conversa com você sobre o próximo passo.",
      acompanhamento: r.seNaoDelegar,
    };
  }
  const n = NIVEIS[d.escolha];
  return { titulo: `Decisão registrada: ${n.curto}.`, paraJoao: n.paraJoao, acompanhamento: n.acompanhamento };
}

export const LIMITE_DA_DELEGACAO = "É uma oportunidade de desenvolvimento, não uma promoção. Promoção e remuneração continuam no processo formal, com decisão humana.";
