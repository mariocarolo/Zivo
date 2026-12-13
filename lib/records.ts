/**
 * Registros-fonte fictícios da demonstração.
 *
 * Tudo que o protótipo mostra (linha do tempo, indicadores, e-mails, contexto
 * enviado ao modelo de IA e relatórios da Maria) é derivado deste arquivo. Não
 * há outro lugar com datas ou números.
 *
 * A GC Software é a empresa fictícia que usa a solução. A Zivo é quem fornece a
 * solução de gestão de desempenho (o agente aparece como People OS). Cliente A e
 * Cliente B são clientes da GC Software.
 */

export type Nivel = "junior" | "pleno" | "senior";
export type Cliente = "a" | "b";

export const INICIO_SEMANA_1 = "2026-08-10"; // segunda-feira

export const EMPRESA = "GC Software";

/** Nome do agente da Zivo dentro da GC Software (no Slack e nos textos). */
export const AGENTE = "People OS";

export const PESSOAS = {
  joao: {
    nome: "João",
    cargo: "Analista Júnior de Implantação",
    empresa: EMPRESA,
    nivel: "junior" as Nivel,
    gestora: "Maria",
    responsabilidades: "Executa e acompanha as etapas combinadas com os clientes.",
  },
  maria: {
    nome: "Maria",
    cargo: "Gerente de Implantação",
    empresa: EMPRESA,
    /** Pessoas na equipe da Maria, com o João. */
    diretos: 10,
    responsabilidades: "Planeja as implantações e combina os cronogramas com os clientes.",
  },
  andre: { nome: "André", area: "Compras", empresa: "Cliente A" },
  bruno: { nome: "Bruno", area: "Compras", empresa: "Cliente B" },
} as const;

export const CLIENTES: Record<Cliente, { nome: string; contato: string }> = {
  a: { nome: "Cliente A", contato: "André" },
  b: { nome: "Cliente B", contato: "Bruno" },
};

/** Ponto de partida da decisão da Maria: quem faz o quê hoje. */
export const ACOMPANHAMENTO_ATUAL = "Hoje, a Maria planeja as implantações e combina os cronogramas com os clientes. O João executa e acompanha as etapas combinadas.";

/* ------------------------------------------------------------------ */
/* Etapas dos projetos: dez por cliente                                */
/* ------------------------------------------------------------------ */

export interface Etapa {
  id: string;
  cliente: Cliente;
  numero: number;
  /** Só as etapas que participam da história têm nome descritivo. */
  nome?: string;
  /** Data original combinada com o cliente. */
  combinado: string;
  /**
   * Nova data acordada com o cliente antes de o prazo original vencer. Quando existe,
   * é ela que vale para o indicador. Nenhuma etapa da demonstração usa este campo.
   */
  prazoAcordado?: string;
  realizado: string;
  /** Remarcada depois de o prazo já ter sido perdido: fica registrada e não muda o prazo do indicador. */
  remarcada?: true;
}

export const ETAPAS: Etapa[] = [
  { id: "a-1", cliente: "a", numero: 1, combinado: "2026-08-11", realizado: "2026-08-11" },
  { id: "a-2", cliente: "a", numero: 2, nome: "Cronograma aceito pelo cliente", combinado: "2026-08-14", realizado: "2026-08-14" },
  { id: "a-3", cliente: "a", numero: 3, combinado: "2026-08-18", realizado: "2026-08-18" },
  { id: "a-4", cliente: "a", numero: 4, nome: "Fluxo de aprovação configurado", combinado: "2026-08-21", realizado: "2026-08-20" },
  { id: "a-5", cliente: "a", numero: 5, combinado: "2026-08-25", realizado: "2026-08-25" },
  { id: "a-6", cliente: "a", numero: 6, combinado: "2026-08-26", realizado: "2026-08-26" },
  {
    id: "a-7",
    cliente: "a",
    numero: 7,
    nome: "Teste do pedido de compra com Compras",
    combinado: "2026-08-31",
    realizado: "2026-09-02",
    remarcada: true,
  },
  { id: "a-8", cliente: "a", numero: 8, combinado: "2026-09-01", realizado: "2026-09-01" },
  { id: "a-9", cliente: "a", numero: 9, combinado: "2026-09-03", realizado: "2026-09-03" },
  { id: "a-10", cliente: "a", numero: 10, nome: "Treinamento dos aprovadores", combinado: "2026-09-04", realizado: "2026-09-04" },

  { id: "b-1", cliente: "b", numero: 1, combinado: "2026-09-08", realizado: "2026-09-08" },
  { id: "b-2", cliente: "b", numero: 2, nome: "Cronograma aceito pelo cliente", combinado: "2026-09-11", realizado: "2026-09-10" },
  { id: "b-3", cliente: "b", numero: 3, combinado: "2026-09-15", realizado: "2026-09-15" },
  { id: "b-4", cliente: "b", numero: 4, nome: "Fluxo de aprovação configurado", combinado: "2026-09-16", realizado: "2026-09-16" },
  { id: "b-5", cliente: "b", numero: 5, nome: "Teste do pedido de compra com Compras", combinado: "2026-09-21", realizado: "2026-09-21" },
  { id: "b-6", cliente: "b", numero: 6, combinado: "2026-09-24", realizado: "2026-09-24" },
  { id: "b-7", cliente: "b", numero: 7, combinado: "2026-09-29", realizado: "2026-09-29" },
  { id: "b-8", cliente: "b", numero: 8, nome: "Início do uso", combinado: "2026-10-02", realizado: "2026-10-02" },
  { id: "b-9", cliente: "b", numero: 9, nome: "Treinamento presencial dos usuários", combinado: "2026-10-13", realizado: "2026-10-13" },
  { id: "b-10", cliente: "b", numero: 10, combinado: "2026-10-27", realizado: "2026-10-27" },
];

/** "Etapa 3" ou "Etapa 7: Teste do pedido de compra com Compras". */
export const nomeDaEtapa = (e: Etapa): string => (e.nome ? `Etapa ${e.numero}: ${e.nome}` : `Etapa ${e.numero}`);

/** O prazo que vale para o indicador: a data original ou a nova data acordada com o cliente. */
export const prazoDaEtapa = (e: Etapa): string => e.prazoAcordado ?? e.combinado;

const etapa = (id: string) => ETAPAS.find((e) => e.id === id)!;
export const INICIO_CLIENTE_B = etapa("b-1").combinado;
export const INICIO_USO_CLIENTE_B = etapa("b-8").realizado;
export const TREINAMENTO_PRESENCIAL = etapa("b-9").realizado;

/* ------------------------------------------------------------------ */
/* Insumo do cliente: a planilha de fornecedores autorizados           */
/* ------------------------------------------------------------------ */

export interface PlanilhaFornecedores {
  cliente: Cliente;
  responsavel: string;
  prazo: string; // ISO com hora
  recebida: string;
  importacaoReservada: string;
  importacaoFeita: string;
  testeCombinado: string;
  testeRealizado: string;
}

export const PLANILHAS: Record<Cliente, PlanilhaFornecedores> = {
  a: {
    cliente: "a",
    responsavel: "André · Compras do Cliente A",
    prazo: "2026-08-27T12:00",
    recebida: "2026-08-31T10:32",
    importacaoReservada: "2026-08-28",
    importacaoFeita: "2026-09-01",
    testeCombinado: etapa("a-7").combinado,
    testeRealizado: etapa("a-7").realizado,
  },
  b: {
    cliente: "b",
    responsavel: "Bruno · Compras do Cliente B",
    prazo: "2026-09-17T12:00",
    recebida: "2026-09-17T10:40",
    importacaoReservada: "2026-09-18",
    importacaoFeita: "2026-09-18",
    testeCombinado: etapa("b-5").combinado,
    testeRealizado: etapa("b-5").realizado,
  },
};

export const FILA_ENGENHARIA = {
  semana: "2026-08-31",
  outrosProjetos: 4,
  mensagem: {
    de: `Engenharia · ${EMPRESA}`,
    quando: "2026-08-31T11:05",
    canal: "#eng-implantacao",
    corpo:
      "Fila de importação desta semana: além do Cliente A, quatro projetos aguardam importação de dados. A planilha do Cliente A chegou hoje às 10h32. A sexta reservada para ela passou, então a importação entra na fila e fica para amanhã, terça.",
  },
  texto:
    "Na semana de 31/Ago, a Engenharia tinha outros quatro projetos aguardando importação de dados. Os registros não mostram quanto do atraso do teste do Cliente A veio dessa fila.",
};

/* ------------------------------------------------------------------ */
/* E-mails (Google Workspace)                                          */
/* ------------------------------------------------------------------ */

export interface Email {
  id: string;
  de: string;
  para: string;
  quando: string; // ISO com hora
  assunto: string;
  corpo: string;
}

const JOAO = `João · ${EMPRESA}`;
const ANDRE = "André · Compras do Cliente A";
const BRUNO = "Bruno · Compras do Cliente B";
export const REMETENTE_JOAO = JOAO;
export const DESTINATARIO_BRUNO = BRUNO;

export const ASSUNTO_CLIENTE_A = "Cadastro de fornecedores para o teste do Cliente A";

/** Os três e-mails-fonte do Cliente A. São fixos. */
export const EMAILS_CLIENTE_A: Email[] = [
  {
    id: "cliente-a-1",
    de: JOAO,
    para: ANDRE,
    quando: "2026-08-24T09:10",
    assunto: ASSUNTO_CLIENTE_A,
    corpo:
      "André, você consegue me enviar até quinta, 27/Ago, às 12h, a planilha dos fornecedores autorizados de vocês? Precisamos do nome, CNPJ e código interno de cada um. Obrigado, João.",
  },
  {
    id: "cliente-a-2",
    de: JOAO,
    para: ANDRE,
    quando: "2026-08-26T15:20",
    assunto: ASSUNTO_CLIENTE_A,
    corpo: "André, conseguiu localizar o arquivo? Se algum campo estiver difícil de exportar, me avise que eu ajudo a conferir o formato. João.",
  },
  {
    id: "cliente-a-3",
    de: JOAO,
    para: ANDRE,
    quando: "2026-08-27T14:05",
    assunto: ASSUNTO_CLIENTE_A,
    corpo:
      "André, ainda não recebemos a planilha. A Engenharia reservou a sexta para cadastrar os fornecedores. Se o arquivo chegar só na segunda, teremos que remarcar o teste em que você cria um pedido e confere quem recebe a aprovação. Quando consegue enviar? João.",
  },
];

/**
 * A captura de WhatsApp disponível na demonstração. O agente não tem acesso a ela:
 * só entra na conversa se o João anexar e enviar, e fica só com ele. O texto abaixo
 * é exatamente o que aparece na imagem (ver scripts/gerar-exemplos.mjs).
 */
export const WHATSAPP_EXEMPLO = {
  arquivo: "/exemplos/whatsapp-andre-25-ago.png",
  nome: "whatsapp-andre-25-ago.png",
  largura: 1206,
  altura: 688,
  quando: "2026-08-25T19:12",
  texto:
    "André, tudo bem? Só reforçando que precisamos receber a planilha até quinta ao meio-dia. Se atrasar, corremos o risco de comprometer o cronograma da implantação. Consegue me confirmar se está tudo certo?",
};

export const ASSUNTO_CLIENTE_B = "Planilha de fornecedores para o teste do Cliente B";

/**
 * E-mail que o People OS sugere ao João no Cliente B. Já vem escrito no editor:
 * o João pode enviar como está, encurtar, ajustar ou trocar o texto inteiro.
 */
export const SUGESTAO_CLIENTE_B = [
  "Bruno, tudo bem?",
  "Precisamos receber a planilha de fornecedores até quinta, 17/Set, às 12h. A Engenharia reservou a sexta-feira para importar os dados. Caso a planilha chegue após esse prazo, precisaremos remarcar o teste previsto para segunda-feira, 21/Set.",
  "Consegue confirmar se conseguimos cumprir esse prazo?",
].join("\n\n");

/** Quando o e-mail ao Bruno sobre a planilha é enviado, na história. */
export const ENVIO_AO_BRUNO = "2026-09-14T10:20";

/**
 * Treinamento presencial do Cliente B: o que o João percebeu e o que fez em seguida,
 * por iniciativa própria, antes da primeira medição de adoção. O convite não chegou
 * a todas as equipes. São dois e-mails da mesma conversa, fixos.
 */
export const ASSUNTO_TREINAMENTO = "Treinamento de hoje | Participação das equipes";

export const EMAILS_ADOCAO: Email[] = [
  {
    id: "adocao-1",
    de: JOAO,
    para: BRUNO,
    quando: "2026-10-13T16:42",
    assunto: ASSUNTO_TREINAMENTO,
    corpo:
      "Bruno, boa tarde!\n\nPercebi que algumas das equipes que a gente esperava no treinamento de hoje não estavam presentes. Você consegue confirmar se o convite chegou a todos os usuários do sistema?\n\nSe alguém ficou de fora, posso ajudar a organizar uma sessão de reforço.\n\nAbraço,\nJoão",
  },
  {
    id: "adocao-2",
    de: BRUNO,
    para: JOAO,
    quando: "2026-10-14T09:12",
    assunto: `Re: ${ASSUNTO_TREINAMENTO}`,
    corpo:
      "Oi, João!\n\nFui conferir a lista de distribuição e vi que algumas equipes ficaram de fora do convite. Por isso, parte dos usuários nem ficou sabendo do treinamento.\n\nJá encaminhei o material para quem não recebeu o convite e pedi aos responsáveis de cada equipe que me avisem se alguém precisar de uma sessão de reforço.\n\nObrigado por perceber isso!\nBruno",
  },
];

/* ------------------------------------------------------------------ */
/* Exportação de uso do produto (fonte fictícia)                       */
/* ------------------------------------------------------------------ */

export const HABILITADOS_CLIENTE_B = 50;

/** Meta de adoção acordada com o Cliente B. É um alvo operacional do projeto. */
export const META_ADOCAO = 75;

export interface JanelaUso {
  id: "j1" | "j2";
  inicio: string;
  fim: string;
  /** Usuários habilitados que fizeram ao menos um pedido de compra real na janela. */
  enviaramPedido: number;
}

export const JANELAS_USO: JanelaUso[] = [
  { id: "j1", inicio: "2026-10-03", fim: "2026-10-16", enviaramPedido: 19 },
  { id: "j2", inicio: "2026-10-17", fim: "2026-10-30", enviaramPedido: 41 },
];

/* ------------------------------------------------------------------ */
/* Definições dos indicadores (valores ilustrativos)                   */
/* ------------------------------------------------------------------ */

export type KpiId = "prazos" | "adocao";

export interface KpiDef {
  id: KpiId;
  nome: string;
  /** Uma linha, para o painel do João. */
  definicao: string;
  /** Referências internas por senioridade. Só a gestão vê. */
  metas: Record<Nivel, number>;
  comportamentos: Record<Nivel, string>;
}

export const KPIS: Record<KpiId, KpiDef> = {
  prazos: {
    id: "prazos",
    nome: "Gestão de Prazos",
    definicao: "Etapas com prazo já vencido que foram concluídas dentro do prazo combinado com o cliente.",
    metas: { junior: 85, pleno: 90, senior: 95 },
    comportamentos: {
      junior: "Executa as etapas no prazo e avisa cedo quando uma entrega do cliente pode atrasar.",
      pleno: "Antecipa ao cliente o prazo, o que depende dele e o impacto de um atraso.",
      senior: "Planeja o cronograma e negocia novos prazos entre projetos e clientes.",
    },
  },
  adocao: {
    id: "adocao",
    nome: "Adoção do Cliente",
    definicao: "Usuários habilitados que fizeram ao menos um pedido de compra real pelo sistema em 14 dias.",
    // A meta acordada com o Cliente B (75%) é outra coisa: é um alvo do projeto, não uma referência de senioridade.
    metas: { junior: 75, pleno: 80, senior: 85 },
    comportamentos: {
      junior: "Acompanha a adoção e sinaliza quando ela fica abaixo da meta.",
      pleno: "Investiga por iniciativa própria o que impede a adoção e age com o cliente.",
      senior: "Trata com Produto e Treinamento as barreiras que se repetem entre clientes.",
    },
  },
};

export const KPIS_ORDEM: KpiId[] = ["prazos", "adocao"];

export const NIVEL_ROTULO: Record<Nivel, string> = { junior: "Júnior", pleno: "Pleno", senior: "Sênior" };

/* ------------------------------------------------------------------ */
/* Catálogo de fontes                                                  */
/* ------------------------------------------------------------------ */

export type FonteId = "emails-cliente-a" | "cronograma-a" | "cronograma-b" | "fila-engenharia" | "emails-adocao" | "uso-cliente-b" | "email-cliente-b-enviado";

export const FONTES: Record<FonteId, { sistema: string; titulo: string; ficticia?: string }> = {
  "emails-cliente-a": { sistema: "Google Workspace · Gmail", titulo: "3 e-mails do João para o André" },
  "cronograma-a": { sistema: "Google Workspace · Planilhas", titulo: "Cronograma do Cliente A" },
  "cronograma-b": { sistema: "Google Workspace · Planilhas", titulo: "Cronograma do Cliente B" },
  "fila-engenharia": { sistema: "Slack · #eng-implantacao", titulo: "Fila da Engenharia na semana de 31/Ago" },
  "emails-adocao": { sistema: "Google Workspace · Gmail", titulo: "E-mail do João e resposta do Bruno" },
  "uso-cliente-b": {
    sistema: "Exportação de uso do produto",
    titulo: "Medições de adoção do Cliente B",
    ficticia: "Fonte fictícia criada para a demonstração, além de Slack, Google Workspace e sistema de RH.",
  },
  "email-cliente-b-enviado": { sistema: "Google Workspace · Gmail", titulo: "E-mail enviado ao Bruno (simulado)" },
};

/** Como o resumo da gestão identifica o que veio do João. É um rótulo, não um link: a gestão nunca abre o arquivo. */
export const ROTULO_DO_REGISTRO = "Registro apresentado pelo colaborador";

export const CRONOGRAMA: Record<Cliente, FonteId> = { a: "cronograma-a", b: "cronograma-b" };
