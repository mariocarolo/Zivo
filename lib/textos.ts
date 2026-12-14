/**
 * Textos que dependem do estado da sessão: painel do João, conversas com o People OS
 * e relatório da Maria.
 *
 * Tudo aqui é código determinístico sobre os registros e sobre a avaliação do e-mail
 * de fato enviado. Nenhum texto vem do modelo de IA, e nenhum texto para a gestão
 * cita o conteúdo da captura pessoal que o João apresentou nem o histórico de
 * rascunhos dele.
 */

import { dataComDia, dataCurta, hora, pct } from "./datas";
import { aplicacaoNoClienteB, efeitosDaDecisao, recomendacao } from "./delegacao";
import { ausentes, classificar, pontos, pontosNegados, presentes, type Origem } from "./email";
import { adocao, nivelAlcancado, prazos, type Fracao } from "./kpi";
import {
  AGENTE,
  CLIENTES,
  CRONOGRAMA,
  ETAPAS,
  FILA_ENGENHARIA,
  HABILITADOS_CLIENTE_B,
  INICIO_CLIENTE_B,
  INICIO_USO_CLIENTE_B,
  JANELAS_USO,
  KPIS,
  KPIS_ORDEM,
  META_ADOCAO,
  NIVEL_ROTULO,
  PESSOAS,
  PLANILHAS,
  TREINAMENTO_PRESENCIAL,
  prazoDaEtapa,
  type Cliente,
  type FonteId,
  type KpiId,
  type Nivel,
} from "./records";
import { PASSO_EQUIPE, envio, hojeDe, hojeMaria, momento, momentoMaria, registroEnviado, type Envio, type Sessao } from "./sessao";

const pA = PLANILHAS.a;
const pB = PLANILHAS.b;

export const QUINZENA_ABERTA = `A quinzena ainda está aberta. O ${AGENTE} está conferindo com o João os registros de um evento desta semana e só traz o resumo a você quando ela fechar.`;

/* ------------------------------------------------------------------ */
/* Cliente A: a conversa do People OS com o João (Evento 2)            */
/* ------------------------------------------------------------------ */

/**
 * A pergunta do People OS, com o que os dois e-mails do projeto mostram. Texto fixo,
 * em três parágrafos. O atraso no envio da planilha e o atraso do teste são eventos diferentes.
 */
export const PERGUNTA_CLIENTE_A = [
  "João, o teste do Cliente A aconteceu na quarta-feira, 02/Set, dois dias úteis depois do previsto.",
  "Conferi os dois e-mails enviados ao André. Você solicitou a planilha e reforçou o pedido, mas não encontrei nenhuma comunicação sobre as consequências de um eventual atraso no envio da planilha de fornecedores.",
  "Você chegou a avisá-lo por outro canal? Se sim, anexe o registro aqui.",
];

/**
 * A resposta do People OS depois que o João envia a captura. São dois parágrafos de
 * texto fixo: não há leitura de imagem nem chamada de IA neste evento.
 */
export const RESPOSTA_CLIENTE_A = {
  analise:
    "João, você avisou o cliente antecipadamente sobre o risco de atraso. Entretanto, poderia ter sido mais específico sobre as consequências. O André sabia que um atraso poderia comprometer o cronograma, mas talvez não soubesse que perderíamos a janela de importação da Engenharia e precisaríamos remarcar o teste de segunda-feira.",
  dicaRotulo: "Dica:",
  dica: "ao solicitar uma entrega, explique o prazo, o que depende dela e qual será o impacto de um eventual atraso. Formalize essas informações pelo e-mail do projeto.",
};

/** O que a Maria lê sobre o Cliente A. Um resumo profissional: sem imagem, sem citação e sem o texto da conversa pessoal. */
export const RESUMO_CLIENTE_A =
  "A planilha de fornecedores do Cliente A chegou depois do prazo, e o teste aconteceu dois dias úteis depois do previsto. João reforçou o pedido antes do vencimento, mas avisou o cliente só de forma genérica sobre as consequências de um atraso no envio.";

/* ------------------------------------------------------------------ */
/* Cliente B: o que o e-mail enviado comunicou                         */
/* ------------------------------------------------------------------ */

const APOIO_VOCE: Record<Origem, string> = {
  sugestao: ", com apoio do People OS",
  revisao: ", com apoio do People OS",
  editado: ", a partir da sugestão do People OS que você ajustou",
  proprio: "",
};

const PRAZO_DO_CRONOGRAMA = `${dataComDia(pB.prazo)}, às ${hora(pB.prazo)}`;

/** Quando a revisão ao vivo não respondeu, a leitura do texto enviado é só a verificação local, e isso é dito. */
export const LEITURA_LOCAL = `A revisão ao vivo do ${AGENTE} não estava disponível. Esta leitura usa uma verificação automática simples do texto enviado.`;

/** O que o People OS diz ao João logo depois do envio. Só credita o que está no texto enviado. */
export function feedbackDoEnvio(e: Envio): string {
  const a = e.avaliacao;
  const sit = classificar(a);
  const local = a.fonte === "local";
  const tres = "o prazo, a dependência da Engenharia e o impacto de um atraso";
  if (sit === "completa") {
    const fecho = "Foi o que faltou no Cliente A.";
    if (e.origem === "sugestao") return `E-mail enviado. Você usou a sugestão do ${AGENTE}: o Bruno recebeu ${tres} antes do vencimento. ${fecho}`;
    if (e.origem === "revisao") return `E-mail enviado. Você enviou a versão revisada pelo ${AGENTE}: o Bruno recebeu ${tres} antes do vencimento. ${fecho}`;
    if (e.origem === "editado") return `E-mail enviado. Você ajustou a sugestão do ${AGENTE} e manteve os três pontos: ${tres}. ${fecho}`;
    return `E-mail enviado. Sua mensagem informou ao Bruno ${tres} antes do vencimento. ${fecho}`;
  }
  if (sit === "parcial") {
    const faltam = ausentes(a);
    if (!faltam.length) return "E-mail enviado. Sua mensagem informou os três pontos, mas trouxe uma informação que não consta do cronograma do Cliente B.";
    return `E-mail enviado. Sua mensagem informou ${pontos(presentes(a))}. ${local ? "Não foi possível confirmar" : "Faltou informar"} ${pontos(faltam)}.`;
  }
  if (a.prazo === "incorreto") return `E-mail enviado. O prazo informado na mensagem não confere com o cronograma, que diz ${PRAZO_DO_CRONOGRAMA}.`;
  return local ? `E-mail enviado. Não foi possível confirmar na mensagem ${pontosNegados(ausentes(a))}.` : `E-mail enviado. A mensagem não informou ${pontosNegados(ausentes(a))}.`;
}

/** O e-mail enviado, em uma frase, para o painel do João. */
function emailParaJoao(e: Envio): string {
  const a = e.avaliacao;
  const sit = classificar(a);
  if (sit === "completa") return `No Cliente B, você informou ao Bruno o prazo, a dependência da Engenharia e o impacto de um atraso${APOIO_VOCE[e.origem]}.`;
  if (sit === "parcial") {
    const faltam = ausentes(a);
    if (!faltam.length) return "No Cliente B, seu e-mail informou os três pontos, mas trouxe uma informação que não consta do cronograma.";
    return `No Cliente B, seu e-mail informou ${pontos(presentes(a))}. ${a.fonte === "local" ? "Não foi possível confirmar" : "Faltou informar"} ${pontos(faltam)}.`;
  }
  if (a.prazo === "incorreto") return "No Cliente B, o prazo informado no seu e-mail não confere com o cronograma.";
  return a.fonte === "local" ? `No Cliente B, não foi possível confirmar no seu e-mail ${pontosNegados(ausentes(a))}.` : `No Cliente B, seu e-mail não informou ${pontosNegados(ausentes(a))}.`;
}

/** A mesma avaliação na voz de cada um, para acompanhar a cópia do e-mail enviado. */
export const avaliacaoDoEnvio = (e: Envio, voz: "joao" | "maria"): string => (voz === "joao" ? emailParaJoao(e) : aplicacaoNoClienteB(e, true));

/** O resultado do projeto no Cliente B é fixo: não depende do e-mail enviado. */
export const RESULTADO_CLIENTE_B = "O teste aconteceu na data combinada.";
export const SEM_RELACAO_COM_EMAIL = "Os registros não mostram se o e-mail teve relação com o prazo cumprido.";

/**
 * A mensagem do People OS sobre a segunda medição (Evento 5.1). Os números saem das
 * medições registradas. A mensagem reconhece a iniciativa do João sem atribuir a ela,
 * sozinha, a melhora da adoção.
 */
function segundaMedicao(): string[] {
  const u = adocao(JANELAS_USO[JANELAS_USO.length - 1].fim);
  if (u.estado !== "medido" || u.janelas.length < 2) return [];
  const [m1, m2] = u.janelas;
  return [
    `João, temos uma boa notícia! A adoção do Cliente B passou de ${pct(m1.num, m1.den)} para ${pct(m2.num, m2.den)}, superando a meta de ${META_ADOCAO}%. Agora, ${m2.num} dos ${m2.den} usuários já realizaram um pedido pelo sistema.`,
    "Quero destacar sua iniciativa de investigar a ausência de algumas equipes no treinamento, antes mesmo de receber os primeiros resultados. Isso permitiu que o Bruno identificasse e corrigisse rapidamente uma falha na comunicação interna.",
    "Parabéns pela proatividade! Vale levar essa prática para as próximas implantações.",
  ];
}

/** As mensagens fixas do People OS na conversa do João, por evento. */
export const CONVERSA = {
  clienteB: {
    prazo: `João, no Cliente B, a planilha de fornecedores precisa chegar até ${PRAZO_DO_CRONOGRAMA}. A Engenharia reservou a ${dataComDia(pB.importacaoReservada)}, para importar os dados, e o teste está previsto para ${dataComDia(pB.testeCombinado)}.`,
    sugestao: "É uma situação parecida com a do Cliente A. Deixei uma sugestão de e-mail para o Bruno com o prazo, o que depende dele e o impacto de um atraso. Você pode enviar como está, ajustar ou escrever o seu.",
    resultado: `A planilha do Bruno chegou na ${dataComDia(pB.recebida)}, às ${hora(pB.recebida)}, dentro do prazo. A Engenharia importou os dados na sexta, e o teste aconteceu hoje, na data combinada.`,
  },
  adocao: [
    "João, na primeira medição do Cliente B, 19 dos 50 usuários fizeram um pedido pelo sistema. A adoção ficou em 38%, abaixo da meta de 75%.",
    "Antes mesmo dessa medição, você percebeu que algumas equipes não participaram do treinamento e procurou o Bruno por iniciativa própria. Ele confirmou que o convite não chegou a todos e já enviou o material a quem ficou de fora.",
    "Foi importante investigar essa ausência sem esperar pelo resultado. Vou acompanhar a próxima medição, em 30/Out, para ver como a adoção evolui.",
  ],
  segundaMedicao: segundaMedicao(),
};

/* ------------------------------------------------------------------ */
/* Painel do João                                                      */
/* ------------------------------------------------------------------ */

/** "O que observamos": uma leitura curta por indicador, sempre do que já aconteceu. */
export function observamos(s: Sessao): Record<KpiId, string | null> {
  const m = momento(s);
  const e = envio(s);

  let prazo: string;
  if (m < 0) prazo = "O fluxo de aprovação do Cliente A ficou pronto um dia antes do prazo.";
  else if (m < 3 || !e) {
    const atraso = "O teste do Cliente A aconteceu dois dias úteis depois do previsto.";
    prazo = registroEnviado(s) ? `${atraso} Você avisou o cliente antes do prazo, mas sem detalhar o que dependia da planilha.` : atraso;
  } else prazo = `${emailParaJoao(e)} ${RESULTADO_CLIENTE_B}`;

  const ad =
    m >= 6
      ? `A adoção passou de 38% para 82% na segunda medição, acima da meta de ${META_ADOCAO}%. Antes da primeira medição, você havia investigado por iniciativa própria a ausência de equipes no treinamento.`
      : m >= 5
        ? "Antes da primeira medição, você percebeu que algumas equipes não participaram do treinamento e procurou o Bruno por iniciativa própria. Ele confirmou que o convite não chegou a todos e enviou o material a quem ficou de fora."
        : null;

  return { prazos: prazo, adocao: ad };
}

export interface Projeto {
  cliente: Cliente;
  nome: string;
  situacao: string;
  /** O projeto já começou na data de referência. */
  comecou: boolean;
  /** Progresso: etapas já concluídas, do total do projeto. */
  concluidas: number;
  total: number;
  /** Pontualidade: das etapas com prazo vencido até a data, quantas foram concluídas dentro dele. Nulo: nenhuma venceu ainda. */
  noPrazo: Fracao | null;
  proximos: string[];
  fonte: FonteId;
}

/** Os dois projetos do João, só com o que já se sabe na data. Progresso e pontualidade são contas diferentes. */
export function projetos(s: Sessao): Projeto[] {
  const hoje = hojeDe(s);
  const p = prazos(hoje);
  return (["a", "b"] as Cliente[]).map((cliente) => {
    const etapas = ETAPAS.filter((e) => e.cliente === cliente);
    const base = { cliente, nome: CLIENTES[cliente].nome, total: etapas.length, fonte: CRONOGRAMA[cliente] };
    if (cliente === "b" && hoje < INICIO_CLIENTE_B) {
      return { ...base, situacao: `Começa em ${dataCurta(INICIO_CLIENTE_B)}.`, comecou: false, concluidas: 0, noPrazo: null, proximos: [`Início do projeto: ${dataComDia(INICIO_CLIENTE_B)}`] };
    }
    const concluidas = etapas.filter((e) => e.realizado <= hoje).length;
    const futuras = etapas.filter((e) => prazoDaEtapa(e) > hoje);
    const planilha = PLANILHAS[cliente];

    const pendentes: { data: string; texto: string }[] = [];
    if (planilha.prazo.slice(0, 10) > hoje) {
      pendentes.push({ data: planilha.prazo.slice(0, 10), texto: `Planilha de fornecedores do ${CLIENTES[cliente].contato}: até ${dataComDia(planilha.prazo)}, às ${hora(planilha.prazo)}` });
    }
    for (const e of futuras) pendentes.push({ data: prazoDaEtapa(e), texto: `${e.nome}: ${dataComDia(prazoDaEtapa(e))}` });
    const proximos = pendentes
      .sort((x, y) => x.data.localeCompare(y.data))
      .slice(0, 3)
      .map((x) => x.texto);

    const situacao =
      cliente === "b" && hoje >= INICIO_USO_CLIENTE_B ? `Em uso desde ${dataCurta(INICIO_USO_CLIENTE_B)}.` : futuras.length ? "Em implantação." : `Implantação concluída em ${dataCurta(etapas[etapas.length - 1].realizado)}.`;
    return { ...base, situacao, comecou: true, concluidas, noPrazo: p.porCliente[cliente] ?? null, proximos };
  });
}

export interface Foco {
  texto: string;
  /** Atalho para a conversa com o People OS, quando a ação está lá. */
  conversa?: string;
}

/** "Seu próximo foco": uma coisa só, a próxima. É orientação prática, sem comparação com níveis ou colegas. */
export function focoJoao(s: Sessao): Foco {
  switch (momento(s)) {
    case -1:
      return {
        texto: `A planilha de fornecedores do Cliente A precisa chegar até ${dataComDia(pA.prazo)}, às ${hora(pA.prazo)}. A Engenharia reservou a ${dataComDia(pA.importacaoReservada)}, para importar os dados, e o teste está previsto para ${dataComDia(pA.testeCombinado)}.`,
      };
    case 0:
      return { texto: `O ${AGENTE} tem uma pergunta sobre o teste do Cliente A, que aconteceu dois dias úteis depois do previsto.`, conversa: `Ver a conversa com o ${AGENTE}` };
    case 1:
      return { texto: `O Cliente B começa em ${dataCurta(INICIO_CLIENTE_B)} e também depende de uma planilha de fornecedores.` };
    case 2:
      return { texto: `Pedir ao Bruno a planilha de fornecedores do Cliente B. O prazo vence na ${PRAZO_DO_CRONOGRAMA}.`, conversa: `Abrir a conversa com o ${AGENTE}` };
    case 3:
      return { texto: `O Cliente B começa a usar o sistema em ${dataCurta(INICIO_USO_CLIENTE_B)}. O treinamento presencial dos usuários está marcado para ${dataComDia(TREINAMENTO_PRESENCIAL)}.` };
    case 5:
      return { texto: "Acompanhar a adoção do Cliente B até a próxima medição, em 30/Out." };
    case 6:
      return { texto: `A adoção do Cliente B chegou a 82% na segunda medição, acima da meta de ${META_ADOCAO}%. Leve para as próximas implantações a prática de conferir cedo a participação das equipes no treinamento.` };
    default: {
      const efeito = efeitosDaDecisao(s);
      if (efeito) return { texto: efeito.paraJoao };
      return { texto: `A segunda medição do Cliente B fechou em 82%, acima da meta de ${META_ADOCAO}%. A Maria ainda vai definir o seu nível de atuação na próxima implantação.` };
    }
  }
}

/* ------------------------------------------------------------------ */
/* Relatório do João para a Maria (sob demanda)                        */
/* ------------------------------------------------------------------ */

export interface Motivo {
  texto: string;
  fontes: FonteId[];
  /** O motivo se apoia no registro que o João apresentou. A gestão vê o rótulo, nunca o arquivo. */
  registro?: boolean;
}

export interface RelatorioMaria {
  ate: string;
  /** "Recomendação" quando há uma decisão para a Maria; "Ação recomendada" no resto. */
  titulo: string;
  acao: string;
  /** O raciocínio, uma vez só, com as evidências para conferir. */
  porQue: Motivo[];
  /** Fila da Engenharia: aparece só no Evento 3. */
  contexto: { texto: string; fonte: FonteId } | null;
  temDecisao: boolean;
}

export function relatorioMaria(s: Sessao): RelatorioMaria {
  const m = momentoMaria(s);
  const ate = hojeMaria(s);
  const base = { ate, titulo: "Ação recomendada", contexto: null, temDecisao: false };

  if (m < 0) {
    const a = prazos(ate).porCliente.a!;
    return {
      ...base,
      acao: "Nenhuma ação sua é necessária.",
      porQue: [{ texto: `Cliente A dentro do cronograma: ${a.num}/${a.den} etapas concluídas dentro do prazo. São duas semanas de projeto, cedo para qualquer conclusão.`, fontes: ["cronograma-a"] }],
    };
  }
  if (m <= 2) {
    return {
      ...base,
      acao: `Nenhuma ação sua é necessária. O ${AGENTE} já orientou o João e acompanha a próxima entrega parecida, no Cliente B.`,
      porQue: [
        {
          texto: `A planilha de fornecedores do Cliente A chegou na ${dataComDia(pA.recebida)}, depois do prazo de ${dataComDia(pA.prazo)}. O teste aconteceu na ${dataComDia(pA.testeRealizado)}, dois dias úteis depois do previsto.`,
          fontes: ["cronograma-a"],
        },
        {
          texto: "João pediu a planilha e reforçou o pedido antes do prazo. Também avisou o cliente, mas de forma genérica: não explicou a dependência da Engenharia nem as consequências de um atraso no envio.",
          fontes: ["emails-cliente-a"],
          registro: true,
        },
        { texto: `É orientação de rotina: o ${AGENTE} orientou o João a informar o prazo, o que depende dele e o impacto de um atraso. Um atraso isolado não pede uma conversa formal.`, fontes: [] },
      ],
      // A fila da Engenharia é contexto do atraso do Cliente A e fica só no evento em que a Maria recebe esse resumo.
      contexto: s.passo === PASSO_EQUIPE ? { texto: FILA_ENGENHARIA.texto, fonte: "fila-engenharia" } : null,
    };
  }
  if (m === 3) {
    const e = envio(s)!;
    const sit = classificar(e.avaliacao);
    return {
      ...base,
      acao:
        sit === "completa"
          ? "Nenhuma ação sua é necessária."
          : sit === "parcial"
            ? `Nenhuma ação sua é necessária. O ${AGENTE} já orientou o João.`
            : `Nenhuma ação sua é necessária. O ${AGENTE} orientou o João e acompanha a próxima comunicação de prazo.`,
      porQue: [
        { texto: aplicacaoNoClienteB(e, true), fontes: ["email-cliente-b-enviado"] },
        { texto: `A planilha do Cliente B chegou no prazo e o teste aconteceu em ${dataCurta(pB.testeRealizado)}, na data combinada. ${SEM_RELACAO_COM_EMAIL}`, fontes: ["cronograma-b"] },
      ],
    };
  }
  if (m === 5) {
    return {
      ...base,
      acao: "Acompanhar a segunda medição de adoção do Cliente B, em 30/Out.",
      porQue: [
        { texto: `Na primeira medição, 19 dos ${HABILITADOS_CLIENTE_B} usuários habilitados fizeram um pedido pelo sistema (38%). A meta acordada com o Cliente B é ${META_ADOCAO}%.`, fontes: ["uso-cliente-b"] },
        {
          texto: `No treinamento presencial de ${dataCurta(TREINAMENTO_PRESENCIAL)}, João percebeu a ausência de algumas equipes e procurou o Bruno por iniciativa própria, antes da primeira medição. O Bruno confirmou que o convite não chegou a todos e enviou o material a quem ficou de fora. O ${AGENTE} não havia sugerido essa ação.`,
          fontes: ["emails-adocao"],
        },
        { texto: "A próxima medição mostra como a adoção evolui. Os dados não provam a causa de uma eventual melhora.", fontes: [] },
      ],
    };
  }

  if (m === 6) {
    const u = adocao(ate);
    const [m1, m2] = u.estado === "medido" ? u.janelas : [];
    return {
      ...base,
      acao: `Nenhuma ação sua é necessária por enquanto. O ${AGENTE} reconheceu a iniciativa do João na conversa com ele.`,
      porQue: [
        {
          texto:
            m1 && m2
              ? `Na segunda medição, ${m2.num} dos ${m2.den} usuários habilitados fizeram um pedido pelo sistema (${pct(m2.num, m2.den)}), acima da meta de ${META_ADOCAO}% acordada com o Cliente B. Na primeira, foram ${m1.num} (${pct(m1.num, m1.den)}).`
              : "",
          fontes: ["uso-cliente-b"],
        },
        {
          texto: "Antes da primeira medição, João havia investigado por iniciativa própria a ausência de algumas equipes no treinamento, e o Bruno corrigiu a falha no envio do convite.",
          fontes: ["emails-adocao"],
        },
        { texto: "Os dados não provam que a melhora veio só dessa iniciativa.", fontes: [] },
      ],
    };
  }

  const r = recomendacao(s)!;
  const motivos: Motivo[] = r.porQue.filter((x) => x.texto);
  return { ...base, titulo: "Recomendação", acao: r.texto, porQue: motivos, temDecisao: true };
}

/* ------------------------------------------------------------------ */
/* Desempenho e referências por senioridade (só a gestão vê)           */
/* ------------------------------------------------------------------ */

export interface Referencia {
  kpi: KpiId;
  nome: string;
  /** "12/13 etapas no prazo (92%)" ou nulo quando ainda não há medição. */
  resultado: string | null;
  valor: number | null;
  /** A referência mais alta que o resultado alcança. "abaixo": nenhuma. Nulo: sem medição. */
  alcanca: Nivel | "abaixo" | null;
  /** O comportamento observado até aqui e o nível de referência a que ele corresponde. Nulo: evidência insuficiente. */
  observado: { texto: string; nivel: Nivel } | null;
}

function comportamento(s: Sessao, k: KpiId, m: number): Referencia["observado"] {
  if (k === "adocao") {
    return m >= 5 ? { nivel: "pleno", texto: "Investigou por iniciativa própria a ausência de equipes no treinamento e acionou o cliente antes da primeira medição." } : null;
  }
  const e = envio(s);
  if (m >= 3 && e) {
    const a = e.avaliacao;
    const sit = classificar(a);
    if (sit === "completa") {
      const apoio = e.origem === "proprio" ? "" : e.origem === "editado" ? ", a partir de uma sugestão do People OS que ele ajustou" : ", com apoio do People OS";
      return { nivel: "pleno", texto: `Antecipou ao Cliente B o prazo, a dependência da Engenharia e o impacto de um atraso${apoio}.` };
    }
    if (sit === "parcial" && ausentes(a).length) return { nivel: "junior", texto: `No e-mail ao Cliente B, informou ${pontos(presentes(a))}, mas não ${pontosNegados(ausentes(a))}.` };
    return { nivel: "junior", texto: "No Cliente A, avisou o cliente antes do prazo de forma genérica. No Cliente B, a aplicação do aprendizado não ficou demonstrada." };
  }
  return m >= 1 ? { nivel: "junior", texto: "No Cliente A, avisou o cliente antes do prazo, de forma genérica, sem explicar o que dependia da entrega." } : null;
}

export function referencias(s: Sessao): Referencia[] {
  const m = momentoMaria(s);
  const ate = hojeMaria(s);
  return KPIS_ORDEM.map((k) => {
    const nome = KPIS[k].nome;
    const observado = comportamento(s, k, m);
    if (k === "prazos") {
      const p = prazos(ate);
      return { kpi: k, nome, resultado: `${p.num}/${p.den} etapas no prazo (${pct(p.num, p.den)})`, valor: p.valor, alcanca: nivelAlcancado(p.valor, k), observado };
    }
    const u = adocao(ate);
    if (u.estado !== "medido") return { kpi: k, nome, resultado: null, valor: null, alcanca: null, observado };
    return { kpi: k, nome, resultado: `${u.atual.num}/${u.atual.den} usuários com pedido real (${pct(u.atual.num, u.atual.den)})`, valor: u.atual.valor, alcanca: nivelAlcancado(u.atual.valor, k), observado };
  });
}

/** Cargo de hoje e, a partir do Evento 6, o nível de atuação proposto ou definido para a próxima implantação. São coisas diferentes. */
export function posicaoDoJoao(s: Sessao): { cargo: string; proxima: string | null } {
  const cargo = `Cargo atual: ${PESSOAS.joao.cargo}.`;
  if (momentoMaria(s) < 7) return { cargo, proxima: null };
  const efeito = efeitosDaDecisao(s);
  if (efeito) return { cargo, proxima: `Nível de atuação definido para a próxima implantação: ${NIVEL_ROTULO[efeito.escolha]}. O cargo não muda.` };
  const r = recomendacao(s);
  return { cargo, proxima: r ? `Nível de atuação recomendado para a próxima implantação: ${NIVEL_ROTULO[r.nivel]}. O cargo não muda.` : null };
}
