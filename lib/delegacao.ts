/**
 * Recomendação de autonomia para a Maria. Regra em código, sem IA.
 *
 * A pergunta é uma só: quanta autonomia o João deve ter na próxima implantação?
 * A recomendação considera o histórico dos dois projetos: os prazos cumpridos, a
 * qualidade do que ele comunicou ao cliente e a iniciativa na adoção. Um único
 * e-mail não define a avaliação, e usar o agente para escrever não muda nada:
 * o que conta é o conteúdo do que foi enviado. A decisão é da Maria.
 */

import { fatosClienteA } from "./fatos";
import { adocao, prazos } from "./kpi";
import { ACOMPANHAMENTO_ATUAL, META_ADOCAO, type FonteId } from "./records";
import { decisaoVigente, situacaoClienteB, type NivelAutonomia, type Sessao, type SituacaoClienteB } from "./sessao";
import { pct } from "./datas";

export const NIVEIS: Record<NivelAutonomia, { curto: string; recomendacao: string; detalhe: string; paraJoao: string; acompanhamento: string }> = {
  pontual: {
    curto: "João conduz a próxima implantação com acompanhamento pontual",
    recomendacao: "Ampliar a autonomia do João na próxima implantação, com acompanhamento pontual da Maria.",
    detalhe: "João planeja e conduz a implantação. Você acompanha em dois pontos combinados: depois do cronograma aceito pelo cliente e depois do início do uso.",
    paraJoao:
      "Você conduz a próxima implantação, do planejamento ao início do uso. A Maria acompanha com você em dois pontos combinados: depois do cronograma aceito pelo cliente e depois do início do uso.",
    acompanhamento: "Conversar com o João depois do cronograma aceito pelo cliente e depois do início do uso.",
  },
  cronograma: {
    curto: "João conduz a próxima implantação com revisão prévia do cronograma pela Maria",
    recomendacao: "Ampliar a autonomia do João na próxima implantação, com revisão prévia do cronograma pela Maria.",
    detalhe: "João planeja e conduz a implantação. Antes de o cronograma ser combinado com o cliente, você revisa as datas e as dependências.",
    paraJoao: "Você conduz a próxima implantação. Antes de combinar o cronograma com o cliente, a Maria revisa com você as datas e as dependências.",
    acompanhamento: "Revisar com o João as datas e as dependências do cronograma antes de ele ser combinado com o cliente.",
  },
  conjunta: {
    curto: "João e Maria conduzem juntos o planejamento da próxima implantação",
    recomendacao: "João e Maria conduzem juntos o planejamento da próxima implantação.",
    detalhe: "Vocês montam o cronograma juntos. João prepara as datas e as dependências; você participa das reuniões de planejamento com o cliente.",
    paraJoao: "Você e a Maria conduzem juntos o planejamento da próxima implantação. A preparação das datas e das dependências fica com você.",
    acompanhamento: "Planejar a próxima implantação com o João e observar como ele trata prazos e dependências.",
  },
  manter: {
    curto: "Manter o nível atual de acompanhamento",
    recomendacao: "Manter o nível atual de acompanhamento na próxima implantação.",
    detalhe: "Você continua montando o cronograma com o cliente e acompanhando de perto o planejamento. João conduz a execução.",
    paraJoao: "A Maria decidiu manter o nível atual de acompanhamento na próxima implantação. Ela conversa com você sobre o próximo passo.",
    acompanhamento: "",
  },
};

export const ORDEM_NIVEIS: NivelAutonomia[] = ["pontual", "cronograma", "conjunta", "manter"];

export interface Recomendacao {
  /** Como o e-mail enviado ao Cliente B foi avaliado, só pelo conteúdo. */
  situacao: SituacaoClienteB;
  nivel: NivelAutonomia;
  texto: string;
  porQue: { texto: string; fontes: FonteId[] }[];
  atencao: string[];
  /** Se a Maria mantiver o nível atual: quando e com base em quê o assunto volta. */
  seManter: string;
}

const NIVEL_POR_SITUACAO: Record<SituacaoClienteB, NivelAutonomia> = {
  aplicado: "pontual",
  parcial: "cronograma",
  oportunidade: "conjunta",
  sem_envio: "manter",
  pendente: "manter",
};

/** O que o e-mail enviado comunicou, descrito pelo conteúdo. */
function comunicacao(s: Sessao, sit: SituacaoClienteB): string {
  const f = s.rascunho.enviado?.fatos;
  if (!f) return "Não há e-mail do João ao cliente sobre a planilha do Cliente B. A comunicação de prazos e dependências não pôde ser observada.";
  if (sit === "aplicado") return "Comunicou corretamente o prazo e as dependências do projeto, aplicando o aprendizado do Cliente A.";
  if (sit === "parcial") {
    const falta = f.prazo === "ausente" ? "o e-mail não dizia até quando a planilha deveria chegar" : "o e-mail não deixava claro o que o cliente deveria enviar";
    return `Explicou ao cliente o que dependia da planilha, aplicando em parte o aprendizado do Cliente A: ${falta}.`;
  }
  const partes: string[] = [];
  if (f.prazo === "incorreto") partes.push(`citou um prazo diferente do cronograma${f.data_citada ? ` (“${f.data_citada}”)` : ""}`);
  if (f.impacto !== "presente") partes.push("não explicou o que dependia do prazo");
  return `O e-mail enviado ao Cliente B ${partes.join(" e ")}. A planilha chegou no prazo mesmo assim; o resultado do projeto não diz nada sobre a comunicação.`;
}

export function recomendacao(s: Sessao): Recomendacao {
  const sit = situacaoClienteB(s);
  const f = fatosClienteA(s);
  const nivel = NIVEL_POR_SITUACAO[sit];
  const b = prazos("2026-10-30").porCliente.b!;
  const u = adocao("2026-10-30");
  const [m1, m2] = u.estado === "medido" ? u.janelas : [];

  const texto =
    sit === "sem_envio" || sit === "pendente"
      ? "Manter o nível atual de acompanhamento e observar a próxima comunicação de prazo do João a um cliente. As evidências sobre esse ponto ainda são insuficientes."
      : NIVEIS[nivel].recomendacao;

  const atencao = [
    "Os resultados refletem duas implantações. A próxima experiência permitirá observar se os comportamentos se mantêm em um novo contexto.",
    ...(sit === "oportunidade" ? ["Um único e-mail não define o desempenho do João. A recomendação considera também os resultados dos dois projetos e a iniciativa na adoção."] : []),
    ...(f.avisoAntesDoPrazo === "sem_data" ? ["No Cliente A, o registro do aviso ao cliente não tem data comprovada."] : []),
    ...(f.avisoAntesDoPrazo === "nao_confirmado"
      ? ["No Cliente A, os registros não confirmam que as consequências do atraso foram comunicadas antes do prazo. Isso não permite concluir que o aviso não aconteceu."]
      : []),
  ];

  const seManter =
    sit === "aplicado" || sit === "parcial"
      ? "Reavaliar no fechamento da próxima implantação do João, com base nos prazos que ele comunicar ao cliente e nos resultados do projeto."
      : "Reavaliar depois da próxima comunicação de prazo do João a um cliente: se ela trouxer a data correta e o que depende dela, a conversa sobre autonomia volta.";

  return {
    situacao: sit,
    nivel,
    texto,
    porQue: [
      {
        texto: b.num === b.den ? `Concluiu as ${b.den} etapas do Cliente B dentro do prazo.` : `Concluiu ${b.num} das ${b.den} etapas do Cliente B dentro do prazo.`,
        fontes: ["cronograma-b"],
      },
      { texto: comunicacao(s, sit), fontes: s.rascunho.enviado ? ["email-cliente-b-enviado", "cronograma-b"] : ["cronograma-b"] },
      {
        texto: "Identificou uma possível barreira à adoção durante o treinamento presencial e tomou a iniciativa de investigá-la com o cliente.",
        fontes: ["emails-adocao"],
      },
      {
        texto: m1 && m2 ? `A utilização passou de ${pct(m1.num, m1.den)} para ${pct(m2.num, m2.den)} na medição seguinte, superando a meta de ${META_ADOCAO}%.` : "",
        fontes: ["uso-cliente-b"],
      },
    ],
    atencao,
    seManter,
  };
}

/** O que a decisão registrada muda para cada um. Só existe enquanto a decisão vale. */
export function efeitosDaDecisao(s: Sessao): { titulo: string; paraJoao: string; acompanhamento: string } | null {
  const d = decisaoVigente(s);
  if (!d) return null;
  const n = NIVEIS[d.escolha];
  return {
    titulo: d.escolha === "manter" ? "Você decidiu manter o nível atual de acompanhamento." : `Decisão registrada: ${n.curto}.`,
    paraJoao: n.paraJoao,
    acompanhamento: d.escolha === "manter" ? recomendacao(s).seManter : n.acompanhamento,
  };
}

export const NIVEL_ATUAL = ACOMPANHAMENTO_ATUAL;

/** O mesmo ponto de partida, na voz de quem decide. */
export const NIVEL_ATUAL_PARA_MARIA = "Hoje, você acompanha de perto o planejamento das implantações do João: é você quem monta o cronograma com o cliente, e ele conduz a execução.";

export const LIMITE_DA_DECISAO = "É uma decisão de desenvolvimento, não uma promoção. Promoção e remuneração continuam no processo formal, com decisão humana.";
