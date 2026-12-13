/**
 * Textos que dependem do estado da sessão: painel do João, conversa com o agente,
 * relatório da Maria e medidas do piloto.
 * Tudo aqui é código determinístico sobre os registros. Nada vem do modelo de IA,
 * e nenhum texto cita o conteúdo do registro pessoal que o João anexou.
 *
 * Nenhum texto distingue um e-mail escrito pelo João de um e-mail sugerido pelo
 * agente: o que se descreve é o conteúdo que o cliente recebeu.
 */

import type { LeituraCasoA } from "./ai/tipos";
import { dataComDia, dataCurta, diasUteisEntre, hora, pct, pontos } from "./datas";
import { LIMITE_DA_DECISAO, NIVEIS, efeitosDaDecisao, recomendacao } from "./delegacao";
import { ATRASO_DO_TESTE, SEM_CAUSA, fatosClienteA, resumoParaMaria } from "./fatos";
import { adocao, prazos, type Fracao } from "./kpi";
import {
  CLIENTES,
  CRONOGRAMA,
  ETAPAS,
  FILA_ENGENHARIA,
  HABILITADOS_CLIENTE_B,
  INICIO_CLIENTE_B,
  INICIO_USO_CLIENTE_B,
  KPIS,
  META_ADOCAO,
  PLANILHAS,
  TREINAMENTO_PRESENCIAL,
  nomeDaEtapa,
  prazoDaEtapa,
  type Cliente,
  type FonteId,
  type KpiId,
} from "./records";
import { decisaoDesatualizada, decisaoVigente, hojeDe, leituraCasoA, momento, situacaoClienteB, type Sessao, type SituacaoClienteB } from "./sessao";

const pA = PLANILHAS.a;
const pB = PLANILHAS.b;

/* ------------------------------------------------------------------ */
/* O que a Maria vê e quando                                           */
/* ------------------------------------------------------------------ */

/**
 * A Maria recebe o resumo quando a quinzena fecha. Enquanto o agente ainda está
 * conferindo os registros do Cliente A com o João (momento 0), ela vê a situação de 21/Ago.
 */
export const momentoMaria = (s: Sessao): number => (momento(s) === 0 ? -1 : momento(s));
export const hojeMaria = (s: Sessao): string => (momento(s) === 0 ? "2026-08-21" : hojeDe(s));

export const QUINZENA_ABERTA =
  "A quinzena ainda está aberta. O agente está conferindo com o João os registros de um evento desta semana e só traz o resumo a você quando ela fecha. O que ele anexar muda o que você vai ler.";

/* ------------------------------------------------------------------ */
/* Cliente A: a conversa do agente com o João                          */
/* ------------------------------------------------------------------ */

export const FEEDBACK_CLIENTE_A_EM = "2026-09-03T09:02";

/** A pergunta do agente, com o que os e-mails do projeto mostram. Texto fixo. */
export const PERGUNTA_CLIENTE_A = {
  abertura: "João, o teste do Cliente A aconteceu na quarta, 02/Set, dois dias úteis depois do previsto. Antes de registrar qualquer leitura, conferi os três e-mails do projeto sobre a planilha de fornecedores:",
  emails: [
    "1º e-mail (segunda-feira, 24/Ago, 09h10): e-mail com o prazo para envio dos dados do cliente (27/Ago, às 12h) mencionado de forma clara.",
    "2º e-mail (quarta-feira, 26/Ago, 15h20): você voltou ao assunto e ofereceu ajuda com o formato do arquivo.",
    "3º e-mail (quinta-feira, 27/Ago, 14h05): você explicou o que dependia da planilha, duas horas depois do prazo.",
  ],
  pergunta: "Você avisou o André, antes do prazo, sobre o que dependia da planilha? Se avisou por outro canal, anexe o registro aqui.",
};

/** A conclusão do agente sobre o Cliente A, conforme os registros disponíveis. Texto fixo, escolhido por regra. */
export function feedbackClienteA(leitura: LeituraCasoA): { titulo: string; texto: string } {
  switch (leitura) {
    case "impacto_a_tempo":
      return {
        titulo: "Você avisou o cliente antes do prazo.",
        texto: "O registro mostra que você explicou ao André o que dependia da planilha antes de quinta-feira, às 12h. A comunicação aconteceu fora do e-mail do projeto.",
      };
    case "impacto_sem_data":
      return {
        titulo: "Aviso registrado, sem data comprovada.",
        texto: "O registro mostra que você explicou ao André o que dependia da planilha. A data do envio não aparece, então não é possível afirmar que foi antes de quinta-feira, às 12h.",
      };
    case "so_prazo":
      return {
        titulo: "Prazo reforçado com o cliente.",
        texto: "O registro confirma que você reforçou o prazo com o André. Ele não mostra quando o André soube o que dependia da planilha.",
      };
    default:
      return {
        titulo: "Nenhum aviso anterior ao prazo foi encontrado.",
        texto: "Nos e-mails do projeto, a explicação do que dependia da planilha só aparece na quinta-feira, às 14h05, depois do prazo. Isso não quer dizer que você não avisou antes: quer dizer que não há registro desse aviso.",
      };
  }
}

/** O resultado do projeto não muda com o registro: o que muda é a leitura da comunicação. */
export const TESTE_CONTINUA = "O teste continua registrado com dois dias úteis de atraso.";

/** Por que um registro não mudou a conclusão. */
export const SEM_MUDANCA: Record<"fora_do_prazo" | "outro_cliente" | "sem_relacao" | "ilegivel" | "repetido", string> = {
  fora_do_prazo: "A mensagem é posterior ao prazo de quinta-feira, 27/Ago, às 12h. Ela não mostra um aviso anterior ao prazo.",
  outro_cliente: "O registro trata de outro cliente ou de outro projeto, e não da planilha do Cliente A.",
  sem_relacao: "O registro não trata do prazo da planilha do Cliente A nem do que dependia dele.",
  ilegivel: "Não foi possível ler o texto do arquivo. Envie uma captura mais nítida ou o e-mail em texto.",
  repetido: "Este registro não acrescenta ao que já estava anexado.",
};

export const CONCLUSAO_MANTIDA = "A conclusão anterior continua valendo.";

/* ------------------------------------------------------------------ */
/* Cliente B: o que o e-mail enviado comunicou                         */
/* ------------------------------------------------------------------ */

type Voz = "joao" | "maria";

/**
 * O e-mail enviado ao Bruno, descrito só pelo conteúdo. A mesma descrição vale para
 * um texto escrito pelo João, para a sugestão aceita e para a sugestão editada.
 */
export function emailAoBruno(s: Sessao, v: Voz): string | null {
  const f = s.rascunho.enviado?.fatos;
  if (!f) return null;
  const sit = situacaoClienteB(s);
  const eu = v === "joao";
  if (sit === "aplicado") return eu ? "Você comunicou ao Bruno o prazo e o que dependia do recebimento da planilha." : "No e-mail ao Bruno, João informou o prazo e explicou o que dependia do recebimento da planilha.";
  if (sit === "parcial") {
    const falta = f.prazo === "ausente" ? "Faltou a data limite para o envio." : "O pedido não deixava claro o que o cliente deveria enviar.";
    return `${eu ? "Você explicou ao Bruno o que dependia do recebimento da planilha." : "No e-mail ao Bruno, João explicou o que dependia do recebimento da planilha."} ${falta}`;
  }
  const partes: string[] = [];
  if (f.prazo === "incorreto") partes.push(`o prazo citado${f.data_citada ? ` (“${f.data_citada}”)` : ""} é diferente do cronograma, que diz ${dataComDia(pB.prazo)}, às ${hora(pB.prazo)}`);
  if (f.impacto !== "presente") partes.push("faltou explicar o que dependia do recebimento da planilha");
  const texto = partes.join("; ");
  return `${eu ? "No seu e-mail ao Bruno" : "No e-mail do João ao Bruno"}, ${texto}.`;
}

/** O resultado do projeto no Cliente B é fixo e independe do e-mail enviado. */
export const RESULTADO_CLIENTE_B = "O teste do Cliente B aconteceu na data combinada.";

export const SEM_RELACAO_COM_EMAIL = "Os registros não mostram se o e-mail teve relação com o prazo cumprido.";

/** As mensagens fixas do agente na conversa do João, por evento. */
export const CONVERSA = {
  clienteB: {
    prazo: `João, no Cliente B, o prazo para recebimento da planilha de fornecedores vence na ${dataComDia(pB.prazo)}, às ${hora(pB.prazo)}. A Engenharia reservou a ${dataComDia(pB.importacaoReservada)}, para importar os dados, e o teste está marcado para ${dataComDia(pB.testeCombinado)}.`,
    sugestao: "Deixei uma sugestão de e-mail para o Bruno. Você pode enviar como está, ajustar ou escrever o seu.",
    enviado: "E-mail enviado. O registro foi atualizado.",
    resultado: `A planilha do Bruno chegou na ${dataComDia(pB.recebida)}, às ${hora(pB.recebida)}, dentro do prazo. A Engenharia importou os dados na sexta, e o teste aconteceu hoje, na data combinada.`,
  },
  adocao:
    "João, a primeira medição do Cliente B fechou em 38%, abaixo da meta de 75%. Vi que você já havia procurado o Bruno após o treinamento presencial e que ele confirmou o envio do comunicado aos usuários. Vou acompanhar a próxima medição, em 30/Out, para verificar como a utilização evoluiu.",
  segundaMedicao: "João, a segunda medição do Cliente B fechou em 82%, acima da meta de 75%. São 41 de 50 usuários habilitados com pelo menos um pedido de compra, +44 p.p. em relação à primeira medição.",
};

/* ------------------------------------------------------------------ */
/* Comportamentos observados (para a Maria)                            */
/* ------------------------------------------------------------------ */

export interface Observacao {
  id: string;
  kpi: KpiId;
  quando: string;
  texto: string;
  fontes: FonteId[];
}

/**
 * Observações já registradas, da mais antiga para a mais recente, na voz que a Maria lê.
 * `m` é o momento de quem lê: a Maria só recebe o que a quinzena fechada já trouxe.
 */
export function observacoes(s: Sessao, m: number = momentoMaria(s)): Observacao[] {
  const f = fatosClienteA(s);
  const lista: Observacao[] = [];

  lista.push({
    id: "a-fluxo",
    kpi: "prazos",
    quando: "2026-08-20",
    texto: "Fluxo de aprovação do Cliente A configurado em 20/Ago, um dia antes do prazo.",
    fontes: ["cronograma-a"],
  });
  if (m >= 1) {
    lista.push({
      id: "a-planilha",
      kpi: "prazos",
      quando: "2026-09-02",
      texto: resumoParaMaria(f),
      fontes: f.origemDoRegistro ? ["emails-cliente-a", "cronograma-a", "evidencia-anexada"] : ["emails-cliente-a", "cronograma-a"],
    });
  }
  if (m >= 3) {
    const email = emailAoBruno(s, "maria");
    lista.push({
      id: "b-planilha",
      kpi: "prazos",
      quando: "2026-09-21",
      texto: email
        ? `${email} A planilha chegou na ${dataComDia(pB.recebida)}, às ${hora(pB.recebida)}, dentro do prazo, e o teste aconteceu em ${dataCurta(pB.testeRealizado)}, na data combinada. ${SEM_RELACAO_COM_EMAIL}`
        : `Não há e-mail do João ao Bruno sobre a planilha na semana do prazo. A planilha chegou na ${dataComDia(pB.recebida)}, dentro do prazo, e o teste aconteceu em ${dataCurta(pB.testeRealizado)}, na data combinada.`,
      fontes: email ? ["email-cliente-b-enviado", "cronograma-b"] : ["cronograma-b"],
    });
  }
  if (m >= 5) {
    lista.push({
      id: "b-iniciativa",
      kpi: "adocao",
      quando: "2026-10-14",
      texto: `No treinamento presencial de ${dataCurta(TREINAMENTO_PRESENCIAL)}, João percebeu a ausência de alguns participantes e procurou o Bruno por iniciativa própria. O Bruno confirmou que parte dos colaboradores não sabia que o sistema estava em operação e enviou o comunicado geral em 14/Out.`,
      fontes: ["emails-adocao"],
    });
    lista.push({
      id: "b-medicao-1",
      kpi: "adocao",
      quando: "2026-10-16",
      texto: `Primeira medição: 19 de ${HABILITADOS_CLIENTE_B} usuários habilitados realizaram um pedido de compra (38%). O comunicado foi enviado antes de a medição fechar.`,
      fontes: ["uso-cliente-b"],
    });
  }
  if (m >= 6) {
    lista.push({
      id: "b-medicao-2",
      kpi: "adocao",
      quando: "2026-10-30",
      texto: `Segunda medição: 41 de ${HABILITADOS_CLIENTE_B} (82%), acima da meta de ${META_ADOCAO}%. Os dados mostram a sequência dos fatos, não quanto do aumento se deve ao comunicado.`,
      fontes: ["uso-cliente-b"],
    });
  }
  return lista;
}

/* ------------------------------------------------------------------ */
/* Painel do João                                                      */
/* ------------------------------------------------------------------ */

/** "O que observamos": uma leitura curta por indicador, sempre do que já aconteceu. */
export function observamos(s: Sessao): Record<KpiId, string | null> {
  const m = momento(s);
  const sit = situacaoClienteB(s);
  const leitura = leituraCasoA(s);

  let prazo: string;
  if (m < 0) prazo = "O fluxo de aprovação do Cliente A ficou pronto um dia antes do prazo.";
  else if (m < 3) {
    const atraso = "O teste do Cliente A aconteceu dois dias úteis depois do previsto.";
    if (m === 0 && s.evidencias.length === 0) prazo = atraso;
    else
      prazo =
        leitura === "impacto_a_tempo"
          ? `${atraso} Você havia comunicado as consequências do atraso antes do prazo, por um canal fora do e-mail do projeto.`
          : leitura === "impacto_sem_data"
            ? `${atraso} O registro que você anexou mostra o seu aviso ao cliente, sem data comprovada.`
            : leitura === "so_prazo"
              ? `${atraso} Você informou e reforçou o prazo. Os registros não mostram quando o cliente soube o que dependia dele.`
              : `${atraso} Você informou o prazo desde o primeiro e-mail. A explicação do que dependia dele só aparece depois do prazo.`;
  } else if (sit === "sem_envio") {
    prazo = RESULTADO_CLIENTE_B;
  } else {
    const email = emailAoBruno(s, "joao");
    prazo = sit === "oportunidade" ? `${RESULTADO_CLIENTE_B} ${email}` : `${email} ${RESULTADO_CLIENTE_B}`;
  }

  const ad =
    m >= 6
      ? `A utilização passou de 38% para 82% na segunda medição, acima da meta de ${META_ADOCAO}%. Você havia procurado o Bruno por iniciativa própria, e ele enviou o comunicado geral aos usuários.`
      : m >= 5
        ? "Durante o treinamento presencial, você percebeu a ausência de alguns participantes e procurou o Bruno por iniciativa própria. Ele confirmou que parte dos colaboradores ainda não sabia que o sistema estava em operação e enviou um comunicado geral."
        : null;

  return { prazos: prazo, adocao: ad };
}

export interface Projeto {
  cliente: Cliente;
  nome: string;
  situacao: string;
  /** Etapas com prazo vencido e quantas foram concluídas dentro dele. */
  etapas: Fracao | null;
  /** Etapas já concluídas, de 10. */
  concluidas: number;
  total: number;
  proximos: string[];
  fonte: FonteId;
}

/** Os dois projetos do João: situação e próximos compromissos, só com o que já se sabe na data. */
export function projetos(s: Sessao): Projeto[] {
  const hoje = hojeDe(s);
  const p = prazos(hoje);
  return (["a", "b"] as Cliente[]).map((cliente) => {
    const etapas = ETAPAS.filter((e) => e.cliente === cliente);
    const base = { cliente, nome: CLIENTES[cliente].nome, total: etapas.length, fonte: CRONOGRAMA[cliente] };
    if (cliente === "b" && hoje < INICIO_CLIENTE_B) {
      return { ...base, situacao: `Começa em ${dataCurta(INICIO_CLIENTE_B)}.`, etapas: null, concluidas: 0, proximos: [] };
    }
    const feitas = p.porCliente[cliente] ?? null;
    const concluidas = etapas.filter((e) => e.realizado <= hoje).length;
    const futuras = etapas.filter((e) => prazoDaEtapa(e) > hoje);
    const planilha = PLANILHAS[cliente];

    const pendentes: { data: string; texto: string }[] = [];
    if (planilha.prazo.slice(0, 10) > hoje) {
      pendentes.push({ data: planilha.prazo.slice(0, 10), texto: `Planilha de fornecedores do ${CLIENTES[cliente].contato}: até ${dataComDia(planilha.prazo)}, às ${hora(planilha.prazo)}` });
    }
    // As etapas com nome são as que o João precisa enxergar; as demais só entram se não houver outra.
    const comNome = futuras.filter((e) => e.nome);
    for (const e of comNome.length ? comNome : futuras.slice(0, 1)) {
      pendentes.push({ data: prazoDaEtapa(e), texto: `${e.nome ?? nomeDaEtapa(e)}: ${dataComDia(prazoDaEtapa(e))}` });
    }
    const proximos = pendentes
      .sort((x, y) => x.data.localeCompare(y.data))
      .slice(0, 3)
      .map((x) => x.texto);

    const situacao =
      cliente === "b" && hoje >= INICIO_USO_CLIENTE_B ? `Em uso desde ${dataCurta(INICIO_USO_CLIENTE_B)}.` : futuras.length ? "Em implantação." : `Implantação concluída em ${dataCurta(etapas[etapas.length - 1].realizado)}.`;
    return { ...base, situacao, etapas: feitas, concluidas, proximos };
  });
}

export interface Foco {
  texto: string;
  /** Atalho para a conversa com o agente, quando a ação está lá. */
  conversa?: string;
}

/** "Seu próximo foco": uma coisa só, a próxima. */
export function focoJoao(s: Sessao): Foco {
  switch (momento(s)) {
    case -1:
      return {
        texto: `A planilha de fornecedores do Cliente A precisa chegar até ${dataComDia(pA.prazo)}, às ${hora(pA.prazo)}. A Engenharia reservou a ${dataComDia(pA.importacaoReservada)}, para importar os fornecedores, e o teste com Compras do Cliente A está marcado para ${dataComDia(pA.testeCombinado)}.`,
      };
    case 0:
      return { texto: "O agente tem uma pergunta sobre o teste do Cliente A, que aconteceu dois dias úteis depois do previsto.", conversa: "Ver a conversa com o agente" };
    case 1:
      return { texto: `O Cliente B começa em ${dataCurta(INICIO_CLIENTE_B)} e também depende de uma planilha de fornecedores.` };
    case 2:
      return { texto: `Pedir ao Bruno a planilha de fornecedores do Cliente B. O prazo vence na ${dataComDia(pB.prazo)}, às ${hora(pB.prazo)}.`, conversa: "Abrir a conversa com o agente" };
    case 3:
      return { texto: `O Cliente B começa a usar o sistema em ${dataCurta(INICIO_USO_CLIENTE_B)}. O treinamento presencial dos usuários está marcado para ${dataComDia(TREINAMENTO_PRESENCIAL)}.` };
    case 5:
      return { texto: "Acompanhar a utilização do Cliente B até a próxima medição, em 30/Out, e compartilhar o resultado com o Bruno." };
    default: {
      const efeito = efeitosDaDecisao(s);
      if (efeito) return { texto: efeito.paraJoao };
      return { texto: `A segunda medição do Cliente B fechou em 82%, acima da meta de ${META_ADOCAO}%. Compartilhe o resultado com o Bruno, como combinado.` };
    }
  }
}

/* ------------------------------------------------------------------ */
/* Relatório do João para a Maria (sob demanda)                        */
/* ------------------------------------------------------------------ */

export interface LinhaRelatorio {
  kpi: KpiId;
  nome: string;
  /** "9 de 10" */
  resultado: string;
  percentual: string | null;
  variacao: string | null;
  denominador: string;
  /** Posição frente à referência interna de pleno. Só a gestão vê. */
  situacao: "abaixo" | "na_referencia" | "sem_medida";
  observacoes: Observacao[];
}

export interface RelatorioMaria {
  ate: string;
  acao: string;
  porQue: { texto: string; fontes: FonteId[] }[];
  incertezas: string[];
  /** O resumo se apoia em um registro trazido pelo João, não verificado nos sistemas da empresa. */
  registroDoColaborador: boolean;
  /** Há uma decisão de autonomia para tomar. */
  temDecisao: boolean;
  linhas: LinhaRelatorio[];
  contexto: { texto: string; fonte: FonteId } | null;
}

const situacao = (f: Fracao, meta: number): LinhaRelatorio["situacao"] => (f.valor >= meta ? "na_referencia" : "abaixo");

function linhas(s: Sessao, ate: string, m: number): LinhaRelatorio[] {
  const obs = observacoes(s, m);
  const p = prazos(ate);
  const u = adocao(ate);
  const doKpi = (k: KpiId) => obs.filter((o) => o.kpi === k).reverse();
  const partes = [p.porCliente.a && `${p.porCliente.a.den} do Cliente A`, p.porCliente.b && `${p.porCliente.b.den} do Cliente B`].filter(Boolean).join(" e ");

  const linhaAdocao: LinhaRelatorio =
    u.estado === "medido"
      ? {
          kpi: "adocao",
          nome: KPIS.adocao.nome,
          resultado: `${u.atual.num} de ${u.atual.den}`,
          percentual: pct(u.atual.num, u.atual.den),
          variacao: u.variacaoPontos !== null ? pontos(u.variacaoPontos) : null,
          denominador: `${HABILITADOS_CLIENTE_B} usuários habilitados no Cliente B, medição de ${dataCurta(u.atual.inicio)} a ${dataCurta(u.atual.fim)}. Meta acordada com o cliente: ${META_ADOCAO}%.`,
          situacao: situacao(u.atual, KPIS.adocao.metas.pleno),
          observacoes: doKpi("adocao"),
        }
      : {
          kpi: "adocao",
          nome: KPIS.adocao.nome,
          resultado: u.estado === "aguardando" ? "Aguardando início do uso." : "Medição em andamento.",
          percentual: null,
          variacao: null,
          denominador:
            u.estado === "aguardando" ? "Nenhum cliente do João começou a usar o sistema ainda." : `O Cliente B começou a usar em ${dataCurta(INICIO_USO_CLIENTE_B)}. A primeira medição de 14 dias fecha em ${dataCurta(u.fechaEm)}.`,
          situacao: "sem_medida",
          observacoes: [],
        };

  return [
    {
      kpi: "prazos",
      nome: KPIS.prazos.nome,
      resultado: `${p.num} de ${p.den}`,
      percentual: pct(p.num, p.den),
      variacao: null,
      denominador: `${p.den} etapas com prazo já vencido: ${partes}.`,
      situacao: situacao(p, KPIS.prazos.metas.pleno),
      observacoes: doKpi("prazos"),
    },
    linhaAdocao,
  ];
}

export function relatorioMaria(s: Sessao): RelatorioMaria {
  const m = momentoMaria(s);
  const ate = hojeMaria(s);
  const sit: SituacaoClienteB = situacaoClienteB(s);
  const f = fatosClienteA(s);
  const p = prazos(ate);
  const base = {
    ate,
    linhas: linhas(s, ate, m),
    contexto: m >= 1 ? { texto: FILA_ENGENHARIA.texto, fonte: "fila-engenharia" as FonteId } : null,
    registroDoColaborador: m >= 1 && m <= 2 && f.origemDoRegistro !== null,
  };
  const fontesA: FonteId[] = f.origemDoRegistro ? ["emails-cliente-a", "evidencia-anexada", "cronograma-a"] : ["emails-cliente-a", "cronograma-a"];

  if (m < 0) {
    const a = p.porCliente.a!;
    return {
      ...base,
      acao: "Nenhuma intervenção necessária neste momento.",
      porQue: [{ texto: `Cliente A dentro do cronograma: ${a.num} de ${a.den} etapas concluídas dentro do prazo.`, fontes: ["cronograma-a"] }],
      incertezas: ["São duas semanas de projeto. É cedo para qualquer conclusão."],
      temDecisao: false,
    };
  }
  if (m <= 2) {
    const a = p.porCliente.a!;
    return {
      ...base,
      acao:
        f.avisoAntesDoPrazo === "confirmado"
          ? "Nenhuma intervenção necessária neste momento."
          : `Acompanhar a próxima entrega comparável: a planilha do Cliente B, com prazo em ${dataCurta(pB.prazo)}. Um atraso isolado não pede uma conversa formal.`,
      porQue: [
        { texto: resumoParaMaria(f), fontes: fontesA },
        { texto: `O Cliente A fechou com ${a.num} de ${a.den} etapas dentro do prazo.`, fontes: ["cronograma-a"] },
      ],
      incertezas: [SEM_CAUSA],
      temDecisao: false,
    };
  }
  if (m === 3) {
    return {
      ...base,
      acao: sit === "oportunidade" ? "Acompanhar a próxima comunicação de prazo do João a um cliente." : "Nenhuma intervenção necessária neste momento.",
      porQue: [
        { texto: emailAoBruno(s, "maria") ?? "Não há e-mail do João ao Bruno sobre a planilha.", fontes: s.rascunho.enviado ? ["email-cliente-b-enviado"] : ["cronograma-b"] },
        { texto: `A planilha do Cliente B chegou no prazo e o teste aconteceu em ${dataCurta(pB.testeRealizado)}, na data combinada. ${SEM_RELACAO_COM_EMAIL}`, fontes: ["cronograma-b"] },
      ],
      incertezas: ["É a primeira entrega comparável depois do Cliente A. Uma ocorrência não é um padrão."],
      temDecisao: false,
    };
  }
  if (m === 5) {
    return {
      ...base,
      acao: "Acompanhar a segunda medição de utilização do Cliente B, em 30/Out. João já procurou o cliente por iniciativa própria.",
      porQue: [
        { texto: `Na primeira medição, 19 de ${HABILITADOS_CLIENTE_B} usuários habilitados realizaram um pedido de compra (38%). A meta acordada com o Cliente B é ${META_ADOCAO}%.`, fontes: ["uso-cliente-b"] },
        {
          texto: "No treinamento presencial, João percebeu a ausência de alguns participantes e procurou o Bruno, que confirmou não ter enviado o comunicado geral e o enviou no dia seguinte. O agente não tinha sugerido essa ação.",
          fontes: ["emails-adocao"],
        },
      ],
      incertezas: ["O comunicado foi enviado antes de a primeira medição fechar. A próxima medição mostra como a utilização evoluiu, sem provar a causa."],
      temDecisao: false,
    };
  }
  const r = recomendacao(s);
  return { ...base, acao: r.texto, porQue: r.porQue.filter((x) => x.texto), incertezas: r.atencao, temDecisao: true };
}

/* ------------------------------------------------------------------ */
/* Situação da decisão, para as telas que só precisam do resumo        */
/* ------------------------------------------------------------------ */

export function resumoDaDecisao(s: Sessao): string | null {
  const d = decisaoVigente(s);
  if (d) return d.escolha === "manter" ? "Você decidiu manter o nível atual de acompanhamento." : `Decisão registrada: ${NIVEIS[d.escolha].curto}.`;
  if (decisaoDesatualizada(s)) return "As evidências mudaram depois da sua decisão. Ela precisa ser reconfirmada.";
  return null;
}

export { ATRASO_DO_TESTE, LIMITE_DA_DECISAO };

/* ------------------------------------------------------------------ */
/* Como um piloto mediria o resultado                                  */
/* ------------------------------------------------------------------ */

export interface MedidaPiloto {
  id: string;
  objetivo: "Experiência do colaborador" | "Eficiência operacional" | "Qualidade das decisões sobre pessoas";
  nome: string;
  oQue: string;
  porQue: string;
  comparacao: string;
  nesteCaso: string;
}

export function medidasPiloto(s: Sessao): MedidaPiloto[] {
  const dias = diasUteisEntre(pA.testeRealizado, FEEDBACK_CLIENTE_A_EM);
  const sit = situacaoClienteB(s);
  const aplicou: Record<SituacaoClienteB, string> = {
    pendente: "Ainda não observado.",
    aplicado: "Aprendizado aplicado: no Cliente B, o e-mail do João informou o prazo e explicou o que dependia dele.",
    parcial: "Aprendizado parcialmente aplicado: no Cliente B, o e-mail explicou o que dependia do prazo, com um ponto incompleto.",
    oportunidade: "Oportunidade de desenvolvimento ainda presente: no Cliente B, o e-mail enviado não comunicou corretamente o prazo ou o que dependia dele.",
    sem_envio: "Evidência insuficiente: não houve e-mail do João ao cliente sobre a planilha.",
  };
  const d = decisaoVigente(s);
  return [
    {
      id: "tempo-feedback",
      objetivo: "Experiência do colaborador",
      nome: "Tempo até o feedback útil",
      oQue: "Dias úteis entre um evento de trabalho e o primeiro feedback específico que a pessoa recebe sobre ele.",
      porQue: "Feedback só ajuda enquanto a pessoa ainda pode agir sobre a situação ou sobre a próxima parecida.",
      comparacao: "No processo atual, o mesmo intervalo é medido em uma amostra de avaliações do último ciclo: da data do evento citado até a conversa semestral.",
      nesteCaso: `${dias} dia útil entre o teste do Cliente A (${dataCurta(pA.testeRealizado)}) e a conversa com o agente (${dataCurta(FEEDBACK_CLIENTE_A_EM)}).`,
    },
    {
      id: "percepcao",
      objetivo: "Experiência do colaborador",
      nome: "Percepção dos colaboradores sobre utilidade e justiça dos feedbacks",
      oQue: "Pesquisa curta e anônima, a cada trimestre: o feedback foi útil? Foi justo com o que estava ao meu alcance?",
      porQue: "Feedback rápido que a pessoa considera injusto ou invasivo piora a experiência em vez de melhorar.",
      comparacao: "As mesmas perguntas são feitas a quem continua no ciclo semestral.",
      nesteCaso: "Não medido na demonstração.",
    },
    {
      id: "tempo-gestores",
      objetivo: "Eficiência operacional",
      nome: "Tempo gasto pelos gestores com gestão de desempenho",
      oQue: "Horas por gestor por mês, no total: ler resumos e relatórios do agente, conversar com a equipe e cumprir o ciclo formal.",
      porQue: "Se o agente só troca a avaliação semestral por uma fila de alertas, o gestor não ganhou tempo.",
      comparacao: "O registro de horas dos gestores do piloto é comparado com o levantamento do último ciclo semestral, por pessoa avaliada.",
      nesteCaso: "Não medido na demonstração.",
    },
    {
      id: "aplicacao",
      objetivo: "Qualidade das decisões sobre pessoas",
      nome: "Aplicação do feedback na oportunidade comparável seguinte",
      oQue: "Na entrega seguinte parecida, o aprendizado apareceu no trabalho entregue? Quatro respostas: aplicado, parcialmente aplicado, oportunidade ainda presente ou evidência insuficiente.",
      porQue: "Mostra se o feedback mudou o trabalho. Conta o conteúdo do que foi entregue; usar o agente para fazer o trabalho não muda a resposta.",
      comparacao: "O processo atual não tem esse registro. A linha de base vem de uma revisão manual, pelos gestores, de uma amostra de casos do último ciclo.",
      nesteCaso: aplicou[sit],
    },
    {
      id: "autonomia",
      objetivo: "Qualidade das decisões sobre pessoas",
      nome: "Sucesso após a ampliação de autonomia",
      oQue: "Das ampliações de autonomia decididas, quantas se sustentaram no nível de acompanhamento combinado, na avaliação do gestor ao fim da implantação seguinte.",
      porQue: "É o resultado que importa: decisões melhores sobre quanta autonomia dar e a quem.",
      comparacao: "Decisões de autonomia tomadas no mesmo período por gestores fora do piloto, avaliadas com o mesmo critério.",
      nesteCaso: !d
        ? "Ainda sem decisão registrada pela Maria."
        : d.escolha === "manter"
          ? "A Maria manteve o nível atual de acompanhamento. Nada a medir neste caso."
          : "Ainda não medido: a próxima implantação do João não aconteceu.",
    },
  ];
}
