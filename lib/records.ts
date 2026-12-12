/**
 * Registros-fonte fictícios da demonstração.
 *
 * Tudo que o protótipo mostra (linha do tempo, KPIs, e-mails, contexto enviado
 * ao modelo de IA e relatórios da Maria) é derivado deste arquivo. Não há outro
 * lugar com datas ou números.
 */

export type Nivel = "junior" | "pleno" | "senior";
export type Cliente = "aurora" | "bossa";

export const INICIO_SEMANA_1 = "2026-08-10"; // segunda-feira

export const PESSOAS = {
  joao: {
    nome: "João",
    cargo: "Analista Pleno de Implantação",
    empresa: "ABC Software",
    nivel: "pleno" as Nivel,
    gestora: "Maria",
    desde: "2024-03-04",
  },
  maria: {
    nome: "Maria",
    cargo: "Gerente de Implantação",
    empresa: "ABC Software",
    diretos: 12,
  },
  andre: { nome: "André", area: "Compras", empresa: "Aurora" },
  bruno: { nome: "Bruno", area: "Compras", empresa: "Bossa" },
} as const;

export const CLIENTES: Record<Cliente, { nome: string; contato: string; semanas: string }> = {
  aurora: { nome: "Aurora", contato: "André", semanas: "semanas 1 a 4" },
  bossa: { nome: "Bossa", contato: "Bruno", semanas: "semanas 5 a 8" },
};

/* ------------------------------------------------------------------ */
/* Marcos: datas combinadas com o cliente                              */
/* ------------------------------------------------------------------ */

export interface Marco {
  id: string;
  cliente: Cliente;
  nome: string;
  /** Data original combinada com o cliente. É a que vale para a métrica. */
  combinado: string;
  realizado: string;
  remarcacao?: { motivo: string };
}

export const MARCOS: Marco[] = [
  { id: "a-m1", cliente: "aurora", nome: "Cronograma aceito pela Aurora", combinado: "2026-08-14", realizado: "2026-08-14" },
  { id: "a-m2", cliente: "aurora", nome: "Fluxo de aprovação configurado", combinado: "2026-08-21", realizado: "2026-08-20" },
  {
    id: "a-m3",
    cliente: "aurora",
    nome: "Teste do pedido de compra com Compras",
    combinado: "2026-08-31",
    realizado: "2026-09-02",
    remarcacao: {
      motivo:
        "A planilha de fornecedores chegou na segunda, 31/08. O prazo era quinta, 27/08, às 12h. A Engenharia importou na terça e o teste foi na quarta.",
    },
  },
  { id: "a-m4", cliente: "aurora", nome: "Treinamento dos aprovadores", combinado: "2026-09-04", realizado: "2026-09-04" },
  { id: "b-m1", cliente: "bossa", nome: "Cronograma aceito pela Bossa", combinado: "2026-09-11", realizado: "2026-09-10" },
  { id: "b-m2", cliente: "bossa", nome: "Fluxo de aprovação configurado", combinado: "2026-09-16", realizado: "2026-09-16" },
  { id: "b-m3", cliente: "bossa", nome: "Teste do pedido de compra com Compras", combinado: "2026-09-21", realizado: "2026-09-21" },
  { id: "b-m4", cliente: "bossa", nome: "Início do uso", combinado: "2026-10-02", realizado: "2026-10-02" },
];

/* ------------------------------------------------------------------ */
/* Insumo do cliente: a planilha de fornecedores autorizados           */
/* ------------------------------------------------------------------ */

export interface PlanilhaFornecedores {
  cliente: Cliente;
  responsavel: string;
  campos: string;
  prazo: string; // ISO com hora
  recebida: string;
  importacaoReservada: string;
  importacaoFeita: string;
  testeCombinado: string;
  testeRealizado: string;
}

export const PLANILHAS: Record<Cliente, PlanilhaFornecedores> = {
  aurora: {
    cliente: "aurora",
    responsavel: "André · Compras da Aurora",
    campos: "nome do fornecedor, CNPJ e código interno",
    prazo: "2026-08-27T12:00",
    recebida: "2026-08-31T10:32",
    importacaoReservada: "2026-08-28",
    importacaoFeita: "2026-09-01",
    testeCombinado: "2026-08-31",
    testeRealizado: "2026-09-02",
  },
  bossa: {
    cliente: "bossa",
    responsavel: "Bruno · Compras da Bossa",
    campos: "nome do fornecedor, CNPJ e código interno",
    prazo: "2026-09-17T12:00",
    recebida: "2026-09-17T10:40",
    importacaoReservada: "2026-09-18",
    importacaoFeita: "2026-09-18",
    testeCombinado: "2026-09-21",
    testeRealizado: "2026-09-21",
  },
};

export const FILA_ENGENHARIA = {
  semana: "2026-08-31",
  outrosProjetos: 4,
  mensagem: {
    de: "Engenharia · ABC Software",
    quando: "2026-08-31T11:05",
    canal: "#eng-implantacao",
    corpo:
      "Fila de importação desta semana: além da Aurora, quatro projetos aguardam importação de dados. A planilha da Aurora chegou hoje às 10h32. A sexta reservada para ela passou, então a importação entra na fila e fica para amanhã, terça.",
  },
  texto:
    "Na semana de 31/08, a Engenharia tinha outros quatro projetos aguardando importação de dados. Os registros não mostram quanto do atraso do teste da Aurora veio dessa fila.",
};

export const O_QUE_E_TESTAR =
  "Testar é o cliente criar um pedido de compra de exemplo, escolher um fornecedor autorizado e conferir se o pedido chega ao aprovador certo.";

/* ------------------------------------------------------------------ */
/* Entregas: o que o cliente confere e aceita                          */
/* ------------------------------------------------------------------ */

export interface Entrega {
  id: string;
  cliente: Cliente;
  nome: string;
  revisao: string;
  aceitaNaPrimeira: boolean;
  devolucao?: { motivo: string; requisitoOriginal: string; origemRequisito: string; aceitaEm: string };
}

export const ENTREGAS: Entrega[] = [
  { id: "a-d1", cliente: "aurora", nome: "Desenho do fluxo de aprovação", revisao: "2026-08-19", aceitaNaPrimeira: true },
  {
    id: "a-d2",
    cliente: "aurora",
    nome: "Relatório de pedidos por centro de custo",
    revisao: "2026-08-26",
    aceitaNaPrimeira: false,
    devolucao: {
      motivo: "Faltava a coluna de centro de custo.",
      requisitoOriginal:
        "O relatório mostra, para cada pedido de compra: fornecedor, valor, centro de custo e aprovador.",
      origemRequisito: "Ata de requisitos da Aurora, 13/08, item 4",
      aceitaEm: "2026-08-28",
    },
  },
  { id: "a-d3", cliente: "aurora", nome: "Roteiro do teste", revisao: "2026-08-28", aceitaNaPrimeira: true },
  { id: "b-d1", cliente: "bossa", nome: "Desenho do fluxo de aprovação", revisao: "2026-09-15", aceitaNaPrimeira: true },
  { id: "b-d2", cliente: "bossa", nome: "Roteiro do teste", revisao: "2026-09-18", aceitaNaPrimeira: true },
  { id: "b-d3", cliente: "bossa", nome: "Relatório de pedidos por centro de custo", revisao: "2026-09-24", aceitaNaPrimeira: true },
];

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

export const ASSUNTO_AURORA = "Cadastro de fornecedores para o teste da Aurora";

/** Os três e-mails-fonte da Aurora. São fixos. */
export const EMAILS_AURORA: Email[] = [
  {
    id: "aurora-1",
    de: "João · ABC Software",
    para: "André · Compras da Aurora",
    quando: "2026-08-24T09:10",
    assunto: ASSUNTO_AURORA,
    corpo:
      "André, você consegue me enviar até quinta, às 12h, a planilha dos fornecedores autorizados da Aurora? Precisamos do nome, CNPJ e código interno de cada um. Obrigado, João.",
  },
  {
    id: "aurora-2",
    de: "João · ABC Software",
    para: "André · Compras da Aurora",
    quando: "2026-08-26T15:20",
    assunto: ASSUNTO_AURORA,
    corpo:
      "André, conseguiu localizar o arquivo? Se algum campo estiver difícil de exportar, me avise que eu ajudo a conferir o formato. João.",
  },
  {
    id: "aurora-3",
    de: "João · ABC Software",
    para: "André · Compras da Aurora",
    quando: "2026-08-27T14:05",
    assunto: ASSUNTO_AURORA,
    corpo:
      "André, ainda não recebemos a planilha. A Engenharia reservou a sexta para cadastrar os fornecedores. Se o arquivo chegar só na segunda, teremos que remarcar o teste em que você cria um pedido e confere quem recebe a aprovação. Quando consegue enviar? João.",
  },
];

/** Texto do WhatsApp de exemplo. O agente não tem acesso a ele: só entra se o João anexar. */
export const WHATSAPP_EXEMPLO = {
  quando: "2026-08-25T19:12",
  texto:
    "André, preciso da planilha de fornecedores até quinta ao meio-dia. Sem ela, não conseguimos cadastrar os fornecedores na sexta para você testar o pedido na segunda.",
};

export const ASSUNTO_BOSSA = "Planilha de fornecedores para o teste da Bossa";

/**
 * E-mail que o agente sugere ao João na Bossa. O João pode enviar como está,
 * ajustar ou apagar e escrever o seu. Com a IA inativa, é o e-mail de exemplo.
 */
export const SUGESTAO_BOSSA =
  "Bruno, poderia por favor nos enviar a planilha de fornecedores até quinta, 17/09, às 12h? O time de Engenharia reservou a sexta, 18/09, para importar, e o teste está marcado para segunda, 21/09. Obrigado. João";

export const EMAILS_BOSSA_RELATORIO: Email[] = [
  {
    id: "bossa-rel-1",
    de: "João · ABC Software",
    para: "Bruno · Compras da Bossa",
    quando: "2026-09-22T10:15",
    assunto: "Relatório de pedidos: confirme os campos antes de eu configurar",
    corpo:
      "Bruno, antes de configurar o relatório quero confirmar os campos com um exemplo. Uma linha ficaria assim:\n\nFornecedor: Papelaria Central · Valor: R$ 1.250,00 · Centro de custo: 3020 Operações · Aprovador: Carla\n\nÉ isso que o Financeiro espera ver? Falta algum campo? João.",
  },
  {
    id: "bossa-rel-2",
    de: "Bruno · Compras da Bossa",
    para: "João · ABC Software",
    quando: "2026-09-22T16:40",
    assunto: "Re: Relatório de pedidos: confirme os campos antes de eu configurar",
    corpo: "João, é isso. O Financeiro pediu também a data do pedido. O resto está certo. Bruno.",
  },
];

export const EMAILS_BOSSA_USO: Email[] = [
  {
    id: "bossa-uso-1",
    de: "João · ABC Software",
    para: "Bruno · Compras da Bossa",
    quando: "2026-10-13T11:20",
    assunto: "Uso do sistema de compras na Bossa: primeiros dez dias",
    corpo:
      "Bruno, olhei o uso desde o início, em 02/10. Até ontem, 15 das 50 pessoas habilitadas tinham enviado pelo menos um pedido de compra pelo sistema. Em Operações e no Comercial, quase ninguém enviou.\n\nVocê sabe se essas equipes tiveram dificuldade de acesso ou ficaram com dúvida no treinamento? Se ajudar, eu acompanho o primeiro pedido com alguém de cada área. João.",
  },
  {
    id: "bossa-uso-2",
    de: "Bruno · Compras da Bossa",
    para: "João · ABC Software",
    quando: "2026-10-14T09:05",
    assunto: "Re: Uso do sistema de compras na Bossa: primeiros dez dias",
    corpo:
      "João, acho que sei o que houve. No dia do treinamento, 30/09, Operações e Comercial estavam na convenção de vendas, fora do escritório. Quem não participou continua pedindo compra por e-mail, como antes. Dá para repetir o treinamento para esse grupo? Bruno.",
  },
];

export const TREINAMENTOS = {
  primeiro: { quando: "2026-09-30T14:00", presentes: 27, habilitados: 50 },
  segundo: {
    quando: "2026-10-20T10:00",
    fim: "2026-10-20T11:00",
    titulo: "Treinamento: como enviar um pedido de compra (2ª turma)",
    organizador: "João · ABC Software",
    convidados: 23,
    presentes: 21,
    enviadoEm: "2026-10-14T14:30",
    descricao:
      "Para quem não participou em 30/09. Cada pessoa cria um pedido de compra real da sua área durante a sessão: escolhe o fornecedor autorizado, informa o valor e o centro de custo e envia para aprovação.",
  },
};

/* ------------------------------------------------------------------ */
/* Exportação de uso do produto (fonte fictícia)                       */
/* ------------------------------------------------------------------ */

export const HABILITADOS_BOSSA = 50;

export interface JanelaUso {
  id: "j1" | "j2";
  inicio: string;
  fim: string;
  enviaramPedido: number;
  fizeramLogin: number;
  porArea: { area: string; habilitados: number; enviaram: number }[];
}

export const JANELAS_USO: JanelaUso[] = [
  {
    id: "j1",
    inicio: "2026-10-03",
    fim: "2026-10-16",
    enviaramPedido: 19,
    fizeramLogin: 34,
    porArea: [
      { area: "Compras", habilitados: 6, enviaram: 6 },
      { area: "Financeiro", habilitados: 9, enviaram: 6 },
      { area: "Administrativo", habilitados: 9, enviaram: 3 },
      { area: "Operações", habilitados: 14, enviaram: 3 },
      { area: "Comercial", habilitados: 12, enviaram: 1 },
    ],
  },
  {
    id: "j2",
    inicio: "2026-10-17",
    fim: "2026-10-30",
    enviaramPedido: 41,
    fizeramLogin: 47,
    porArea: [
      { area: "Compras", habilitados: 6, enviaram: 6 },
      { area: "Financeiro", habilitados: 9, enviaram: 8 },
      { area: "Administrativo", habilitados: 9, enviaram: 6 },
      { area: "Operações", habilitados: 14, enviaram: 12 },
      { area: "Comercial", habilitados: 12, enviaram: 9 },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Definições dos indicadores (valores ilustrativos)                   */
/* ------------------------------------------------------------------ */

export type KpiId = "prazos" | "aceite" | "adocao";

export interface KpiDef {
  id: KpiId;
  nome: string;
  definicao: string;
  metas: Record<Nivel, number>;
  comportamentos: Record<Nivel, string>;
}

export const KPIS: Record<KpiId, KpiDef> = {
  prazos: {
    id: "prazos",
    nome: "Gestão de prazos",
    definicao:
      "Marcos concluídos na data combinada com o cliente ÷ marcos já vencidos. Vale a data original. A remarcação fica registrada com o motivo, mas não muda a conta.",
    metas: { junior: 85, pleno: 90, senior: 95 },
    comportamentos: {
      junior: "Percebe que falta um dado do cliente e avisa cedo quem lidera o projeto.",
      pleno: "Combina quem envia o quê e até quando, explica o que depende do prazo e acompanha.",
      senior: "Resolve conflitos de prioridade entre projetos e combina os novos prazos com os clientes.",
    },
  },
  aceite: {
    id: "aceite",
    nome: "Aceite na primeira validação",
    definicao:
      "Entregas aceitas pelo cliente na primeira revisão ÷ entregas revisadas. Entrega é o que o cliente confere e aceita, como um relatório ou um roteiro. Marco é uma data.",
    metas: { junior: 75, pleno: 80, senior: 90 },
    comportamentos: {
      junior: "Confere a entrega com os requisitos escritos.",
      pleno: "Tira as dúvidas com um exemplo concreto do cliente antes de configurar.",
      senior: "Alinha requisitos conflitantes e testes de aceite entre as áreas do cliente.",
    },
  },
  adocao: {
    id: "adocao",
    nome: "Adoção após o início do uso",
    definicao:
      "Pessoas habilitadas que enviaram pelo menos um pedido de compra real em 14 dias ÷ 50 pessoas habilitadas. Login e presença em treinamento não contam.",
    metas: { junior: 75, pleno: 75, senior: 75 },
    comportamentos: {
      junior: "Identifica o uso baixo e organiza o acompanhamento com o suporte.",
      pleno: "Investiga por conta própria se a barreira é acesso, produto ou treinamento e confere o uso depois.",
      senior: "Trata com Produto e Treinamento as barreiras que se repetem entre clientes.",
    },
  },
};

export const NIVEL_ROTULO: Record<Nivel, string> = { junior: "Júnior", pleno: "Pleno", senior: "Sênior" };

/* ------------------------------------------------------------------ */
/* Catálogo de fontes                                                  */
/* ------------------------------------------------------------------ */

export type FonteId =
  | "emails-aurora"
  | "cronograma-aurora"
  | "cronograma-bossa"
  | "fila-engenharia"
  | "entregas-aurora"
  | "entregas-bossa"
  | "emails-bossa-relatorio"
  | "emails-bossa-uso"
  | "convite-treinamento"
  | "uso-bossa"
  | "rh-joao"
  | "email-bossa-enviado"
  | "evidencia-anexada";

export const FONTES: Record<FonteId, { sistema: string; titulo: string; ficticia?: string }> = {
  "emails-aurora": { sistema: "Google Workspace · Gmail", titulo: "3 e-mails do João para o André" },
  "cronograma-aurora": { sistema: "Google Workspace · Planilhas", titulo: "Cronograma da Aurora" },
  "cronograma-bossa": { sistema: "Google Workspace · Planilhas", titulo: "Cronograma da Bossa" },
  "fila-engenharia": { sistema: "Slack · #eng-implantacao", titulo: "Fila da Engenharia na semana de 31/08" },
  "entregas-aurora": { sistema: "Google Workspace · Planilhas", titulo: "Entregas validadas pela Aurora" },
  "entregas-bossa": { sistema: "Google Workspace · Planilhas", titulo: "Entregas validadas pela Bossa" },
  "emails-bossa-relatorio": { sistema: "Google Workspace · Gmail", titulo: "Exemplo de linha do relatório, enviado ao Bruno" },
  "emails-bossa-uso": { sistema: "Google Workspace · Gmail", titulo: "E-mail do João sobre o uso e resposta do Bruno" },
  "convite-treinamento": { sistema: "Google Workspace · Agenda", titulo: "Convite da 2ª turma de treinamento" },
  "uso-bossa": {
    sistema: "Exportação de uso do produto",
    titulo: "Pedidos de compra enviados na Bossa",
    ficticia: "Fonte fictícia criada para a demonstração, além de Slack, Google Workspace e sistema de RH.",
  },
  "rh-joao": { sistema: "Sistema de RH", titulo: "Cadastro do João" },
  "email-bossa-enviado": { sistema: "Google Workspace · Gmail", titulo: "E-mail enviado ao Bruno (simulado)" },
  "evidencia-anexada": { sistema: "Registro enviado pelo colaborador · não verificado nos sistemas da empresa", titulo: "Registro anexado pelo João" },
};
