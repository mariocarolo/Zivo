# ABC Software · Performance contínua (protótipo, revisão V2)

Protótipo para o caso **Rethinking Performance Management** (Forward Deployed, Zivo). O enunciado está em `Case-Study-FD-Zivo.pdf`.

Tudo aqui é fictício: a ABC Software, os clientes Aurora e Bossa, as pessoas, os e-mails, os cronogramas, as equipes e os números. O Slack e o editor de e-mail são simulações. Nenhuma mensagem real é enviada.

## A aposta

Gestão de desempenho é aumentar, de forma contínua, a capacidade das pessoas de decidir bem e assumir responsabilidade com autonomia crescente. O agente faz o trabalho de reunir e conferir registros, e sabe quando **não** intervir. Cinco princípios orientam o desenho:

1. **Autonomia.** O colaborador vê os próprios resultados, sem régua por senioridade, e recebe uma dica acionável.
2. **Desenvolvimento contínuo.** O feedback chega um dia útil depois do evento, e a próxima entrega parecida mostra se ele foi aplicado.
3. **Avaliação justa.** Resultado e comportamento ficam separados; o agente pergunta antes de concluir; ausência de registro não é prova de ausência.
4. **Delegação progressiva.** Mais responsabilidade vem de mais de uma evidência, com supervisão proporcional ao que já foi observado.
5. **Responsabilidade humana.** A gestora decide o que delegar. Promoção e remuneração continuam em um processo formal, com decisão humana.

## Estrutura: três capítulos, sete eventos

| Capítulo | Evento | Quando | Quem | O que acontece |
| --- | --- | --- | --- | --- |
| 1. Entender o desempenho | 1 | Semana 2 · sex, 21/08 | João | Painel do João em uma sexta comum, antes de qualquer problema. |
| | 2 | Semana 4 · sex, 04/09 | João | O teste da Aurora atrasou dois dias úteis. O agente pergunta antes de registrar; o João anexa um registro. |
| | 3 | Semana 4 | Maria | Visão priorizada da equipe (12 pessoas) e relatório do João sob demanda. |
| 2. Desenvolver o colaborador | 4 | Semanas 6 e 7 · 14/09 e 21/09 | João | Mesma dependência na Bossa: e-mail ao Bruno, revisão, envio simulado e resultado. |
| | 5 | Semanas 8 a 10 · sex, 16/10 | João | Uso baixo (19 de 50): o João age antes do aviso. |
| 3. Tomar melhores decisões | 6 | Semana 12 · sex, 30/10 | Maria | Recomendação de delegação; a Maria aceita, ajusta a supervisão ou não delega. |
| | 7 | Semana 12 | Liderança | Sinais agregados, um padrão que não é de uma pessoa só e as medidas de um piloto. |

A abertura apresenta a pergunta do caso, o João e a Maria. **Próximo evento** e **Evento anterior** andam no roteiro sem apagar as escolhas; **Reiniciar** apaga a sessão deste navegador.

## Como testar em 8 a 12 minutos

1. **Abertura e evento 1.** Clique em **Conhecer o trabalho do João**. Veja projetos, indicadores até 21/08 e o próximo foco.
2. **Evento 2.** Abra **Ver os 3 e-mails**. Clique em **Usar exemplo** (captura fictícia de WhatsApp de terça, 25/08). Com a IA ativa, teste também **Testar outros casos** ou **Anexar evidência própria**. Veja o bloco **O que será registrado no relatório da Maria**.
3. **Evento 3.** Como Maria, veja a equipe e abra o relatório do João. Ela lê um resumo, nunca o conteúdo do registro pessoal.
4. **Evento 4.** Abra o e-mail. Para testar a revisão, apague e escreva: `Bruno, tudo bem? Pode mandar a planilha de fornecedores até sexta, 18/09, às 16h? Obrigado, João.` e clique em **Salvar rascunho**. Escolha **Aplicar sugestão**, **Editar** ou **Manter original** e depois **Simular envio**.
5. **Evento 5.** Veja as dicas no painel do João.
6. **Evento 6.** Como Maria, leia a recomendação, o porquê e as incertezas. Aceite, ajuste ou escolha **Não delegar agora**. Troque para o João e veja o que ele recebe.
7. **Evento 7.** Veja a visão da liderança e **Encaminhar proposta para validação** (ação simulada).
8. **Volte** ao evento 2, anexe outro registro e avance de novo: a decisão da Maria pede reconfirmação.

## O que é IA ao vivo, o que é regra e o que é conteúdo predefinido

| Parte | Como funciona |
| --- | --- |
| Leitura do registro anexado (Aurora) | **IA ao vivo.** O modelo lê o arquivo e extrai fatos. A conclusão sai de regra em código (`derivarConclusao`, `conciliar`). |
| Revisão do e-mail ao Bruno (Bossa) | **IA ao vivo.** Uma chamada no primeiro **Salvar rascunho**; depois, só em **Revisar novamente**. |
| Registro do e-mail enviado | **IA ao vivo**, só quando o texto enviado não é nenhum dos dois que a revisão já leu. |
| Se a leitura do caso muda, o que a Aurora significa na Bossa, o que a Maria lê | **Texto fixo escolhido por regra** (`lib/fatos.ts`, `lib/textos.ts`). O modelo não escreve essas conclusões. |
| Indicadores, datas, mensagens do agente | **Cálculo e roteiro em código**, a partir de `lib/records.ts`, sempre até a data do evento atual. |
| Dicas do painel do João | **Conteúdo predefinido e condicional** (`lib/dicas.ts`, regras A a H). Nenhuma chamada de IA. |
| Recomendação de delegação | **Regra em código** (`lib/delegacao.ts`, cenários A a D). Nenhuma chamada de IA. |
| Visão da equipe, visão da liderança, medidas do piloto | **Dados fictícios e textos fixos** (`lib/equipe.ts`, `lib/lideranca.ts`). |
| IA Inativa | Duas **respostas gravadas** (`lib/gravadas.ts`), sempre identificadas como gravadas. |

Navegar, trocar de papel, abrir gavetas, redimensionar ou recarregar não faz chamadas de IA.

### Fatos da Aurora em um só lugar

Na versão anterior, depois de um aviso de terça aceito na Aurora, a revisão do e-mail da Bossa chegou a dizer que “na Aurora a falta dessa explicação antes do prazo atrasou o teste”. A causa não era uma frase: a instrução da revisão trazia um resumo próprio da Aurora, com tom causal, separado do que a regra tinha concluído. A correção foi estrutural:

- `lib/fatos.ts` guarda os fatos aceitos sobre a Aurora (aviso confirmado, sem data ou não confirmado; por qual canal; resultado; fila da Engenharia; **causa não estabelecida**) e as frases fixas que usam esses fatos. Todo texto posterior parte daí.
- A instrução da revisão recebe esses fatos só para não contradizê-los, e o modelo é instruído a não escrever sobre a Aurora. A fonte “aprendizado da Aurora” saiu do formato de resposta.
- `lib/ai/validacao.ts` retira do texto livre do modelo qualquer frase que cite a Aurora na revisão, que opine sobre a leitura do caso ou que atribua causa ao atraso. Vale para respostas ao vivo e gravadas. Quando retira algo, a tela avisa.
- O sistema distingue: não há registro; houve aviso fora do canal oficial; a causa do atraso não foi estabelecida.

### Dicas (regras)

| Regra | Indicador | Condição | Dica |
| --- | --- | --- | --- |
| A | Prazos | Aurora, aviso antes do prazo comprovado | Registrar as dependências também no canal oficial do projeto. |
| B | Prazos | Aurora, aviso não comprovado | Explicar as dependências já no primeiro pedido ao cliente. |
| C | Prazos | Bossa, explicação sem apoio do agente | Conferir a fila da Engenharia antes de confirmar datas. |
| D | Prazos | Bossa, explicação com apoio ou a partir da sugestão | Escrever a própria versão antes de consultar o agente. |
| E | Prazos | Bossa, explicação ausente | Ligar o prazo aos próximos marcos. |
| F | Aceite | A partir da semana 8 | Alinhar requisitos entre áreas do cliente antes de configurar. |
| G | Adoção | A partir da semana 8 | Compartilhar com Treinamento o que descobriu sobre a primeira turma. |
| H | Qualquer | Sem evidência suficiente | Nenhuma dica. |

### Delegação (cenários)

| Cenário | Quando | Recomendação |
| --- | --- | --- |
| A | Na Bossa, explicou a dependência sem apoio, com o prazo certo | João conduz a reunião inicial; Maria revisa o plano depois. |
| B | Explicou com apoio do agente | João conduz; Maria revisa a pauta e as dependências antes. |
| C | A explicação não apareceu | João e Maria conduzem juntos; ele prepara e apresenta as dependências. |
| D | Evidências insuficientes ou contraditórias (por exemplo, explicou, mas com a data errada) | Revisão prévia da pauta, com a incerteza declarada. |

A Maria pode aceitar, ajustar a supervisão ou não delegar (com próximo passo e condição de reavaliação). A decisão atualiza a visão da equipe, o próximo foco do João e a conversa dele no Slack. Se uma evidência anterior muda, a decisão fica pendente de reconfirmação e nada é comunicado ao João até lá.

## Quem vê o quê

- **João:** os próprios resultados, por projeto, com o histórico e as fontes; a meta acordada com a Bossa (75% de adoção); uma dica por indicador; a conversa privada com o agente. Não vê referências por senioridade, checklists, a recomendação do agente à Maria nem o relatório dela.
- **Maria:** a visão priorizada da equipe e o relatório do João, que abre com a ação recomendada, o porquê e as incertezas. De um registro pessoal anexado pelo João, ela lê só um resumo, marcado como “enviado pelo colaborador, não verificado nos sistemas da empresa”. Não vê a citação, o canal, rascunhos nem observações de tom. As referências por senioridade ficam em um bloco recolhido do relatório dela.
- **João sobre o que a Maria lê:** ele vê o resumo que vai para ela e pode sinalizar que a interpretação está incorreta; a discordância aparece no relatório.
- **Liderança (CEO e CHRO):** só agregados de 46 pessoas em 4 equipes. Sem ranking, nota ou previsão sobre pessoas, e sem nenhuma comunicação individual.

## Indicadores (valores ilustrativos)

| Indicador | Semana 2 | Semana 4 | Semana 12 |
| --- | --- | --- | --- |
| Gestão de prazos | 2 de 2 (100%) | 3 de 4 (75%) | 7 de 8 (87,5%) |
| Aceite na primeira validação | 1 de 1 (100%) | 2 de 3 (66,7%) | 5 de 6 (83,3%) |
| Adoção após o início do uso | Aguardando início do uso | Aguardando início do uso | 19 de 50 (38%) e depois 41 de 50 (82%), +44 p.p. |

A conta fica em `lib/kpi.ts`. Um registro de comunicação pode mudar a leitura da conduta do João; não muda a data em que o teste aconteceu.

## Visão da liderança e medidas de um piloto

O padrão organizacional usa um conjunto fictício de 12 atrasos (`lib/lideranca.ts`): em 8 deles, o projeto aguardava importação pela Engenharia. A tela apresenta isso como coincidência frequente, não como causa, recomenda investigar a capacidade da Engenharia antes de atribuir atrasos a pessoas e traz uma proposta do agente que depende de decisão humana.

Cinco medidas, em três objetivos, comparadas com o processo semestral atual:

- **Experiência do colaborador:** tempo até o feedback útil; percepção de utilidade e justiça.
- **Eficiência operacional:** tempo gasto pelos gestores com gestão de desempenho.
- **Qualidade das decisões sobre pessoas:** aplicação do feedback na próxima entrega comparável (sem apoio, com apoio da IA, não aplicado ou sem evidência suficiente); sucesso após a delegação.

A demonstração acompanha um caso só: mostra o mecanismo, não prova o efeito, e não estima retorno financeiro.

## IA Ativa e IA Inativa

**Estado atual: a IA ao vivo está desligada por padrão.** O interruptor fica em `lib/ai/estado.ts` (`MODO_PADRAO`). Com ele em "inativa", o servidor não chama o modelo e a demonstração segue com o exemplo e com as duas respostas gravadas, sempre marcadas como “gravada, não gerada agora”. Toda a lógica da IA ativa continua no código (rotas, instruções, regras, validação e testes).

**Para reativar:** defina `IA_MODO=ativa` no servidor (na Vercel: Settings, Environment Variables, e um novo deploy) ou mude `MODO_PADRAO` para "ativa".

Com a IA ligada, o selo no topo diz o modo. `GET /api/status` faz uma chamada mínima e real ao modelo e guarda o resultado em memória por alguns minutos. Sem crédito, sem credencial ou com o serviço fora do ar, a demonstração cai para o modo inativo. Se uma chamada falha no meio do uso, a tela mostra o erro, preserva o rascunho e oferece nova tentativa. `?ia=inativa` no endereço força o modo inativo só naquele navegador.

**O que são as respostas gravadas.** Em 12/12/2026, fora do site, um modelo Claude recebeu as instruções atuais do agente (`lib/ai/prompts.ts`), o mesmo formato de resposta e as mesmas entradas que a demonstração envia: a captura `public/exemplos/whatsapp-terca.png` e o e-mail sugerido. As duas respostas estão em `lib/gravadas.ts`, sem edição. A gravação foi feita em uma sessão de agente de programação, e não pela rota do servidor.

## Privacidade e limites de uso

- A sessão de cada visitante fica só no `localStorage` do navegador. O servidor não guarda arquivos, rascunhos ou respostas, e não escreve o conteúdo enviado em log.
- Arquivos aceitos: PNG, JPG ou WebP e TXT ou EML. Imagens são reduzidas no navegador; o servidor confere o tipo real e o tamanho.
- Limites: 8 registros e 12 revisões por sessão; no servidor, 24 chamadas por sessão e 40 por IP a cada hora, e 600 por dia no total (contadores em memória, por instância).
- O agente lê o conteúdo de um registro anexado. Ele não autentica remetente, destinatário nem entrega, e a interface diz isso.

## O que não foi construído, de propósito

Integração com sistema de RH, login e perfis reais, remuneração e promoção, chatbot aberto, notas ou rankings, previsão de desempenho, banco de dados, envio real de mensagens e qualquer chamada de IA além das três descritas.

## Arquitetura

- Next.js (App Router), React e TypeScript, CSS simples. Sem banco de dados.
- `lib/records.ts`: registros fictícios. `lib/kpi.ts`: indicadores. `lib/sessao.ts`: eventos, estado da sessão e tempo da história. `lib/fatos.ts`: fatos aceitos da Aurora. `lib/textos.ts`, `lib/dicas.ts`, `lib/delegacao.ts`, `lib/equipe.ts`, `lib/lideranca.ts`: conteúdo determinístico.
- `app/api/evidencia`, `app/api/revisao`, `app/api/status`: rotas no servidor (`lib/ai/`), com saída estruturada, regra de conciliação e validação do texto.
- `components/`: abertura, roteiro, painel do João, painel da Maria, visão da liderança, simulação do Slack, editor de e-mail e gaveta de fontes.

## Configuração da IA

As credenciais ficam só no servidor. O código tenta, nesta ordem:

1. `ANTHROPIC_API_KEY`: chamada direta à API da Anthropic.
2. `AI_GATEWAY_API_KEY`: Vercel AI Gateway com chave.
3. Sem nenhuma variável, em um deployment na Vercel: AI Gateway autenticado pelo token OIDC do próprio deployment. Não há segredo guardado no projeto.

No caminho 2 ou 3, o time da Vercel precisa ter crédito no AI Gateway: sem crédito, o Gateway responde HTTP 403 e a demonstração fica em **IA Inativa**. Variáveis opcionais: `AI_MODEL`, `AI_MODEL_ANTHROPIC`, `AI_EFFORT` e `IA_MODO` (ver `.env.example`). Nenhuma chamada é feita enquanto `IA_MODO` não for `ativa`.

## Rodar e testar

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

```bash
npm run typecheck
```

`npm test` (32 testes) cobre os indicadores nas semanas 2, 4 e 12, as regras da evidência, os fatos da Aurora, a regressão da contradição entre eventos, a validação do texto do modelo, a privacidade do que chega à gestão, a ausência de critérios por senioridade nas telas do João, as dicas, os cenários de delegação, a invalidação da decisão, os totais da equipe e da liderança e o modo IA Inativa.

**Cenários no navegador.** `tests/navegador/cenarios.mjs` executa os 12 cenários de QA em Chromium, em 1366×768, 1440×900, 1920×1080 e celular. Ele usa `tests/navegador/modelo-substituto.mjs`, um servidor local que responde no formato da API de mensagens, inclusive com respostas erradas de propósito, para exercitar rotas, regras e validação sem crédito de IA. O Playwright não é dependência do projeto: precisa estar instalado no ambiente.

```bash
node tests/navegador/modelo-substituto.mjs
```

```bash
IA_MODO=ativa ANTHROPIC_API_KEY=substituto ANTHROPIC_BASE_URL=http://127.0.0.1:3199 npx next start -p 3101
```

```bash
node tests/navegador/cenarios.mjs
```

## Registro de verificação

| O quê | Como | Resultado |
| --- | --- | --- |
| Tipos | `npm run typecheck` | Sem erros. |
| Testes unitários | `npm test` | 32 de 32. |
| Build | `next build` | Concluído. |
| 12 cenários no navegador, com modelo substituto e com a IA inativa | `tests/navegador/cenarios.mjs`, em 12/12/2026 | 403 de 403 verificações. |
| Instruções novas com um modelo real | Fora do site, em 12/12/2026: quatro arquivos de exemplo e três e-mails | Leituras esperadas; nenhuma frase sobre a leitura do caso, a causa do atraso ou a Aurora na revisão. |
| Chamadas reais pelo servidor de produção com as instruções da V2 | Pendente até a publicação da V2 | Não executado. A versão anterior foi verificada em produção em 12/12/2026. |

Não há script de lint no projeto.

## Erros de IA encontrados e correções

1. **Contradição entre eventos.** A revisão da Bossa atribuiu o atraso da Aurora à falta de um aviso que o próprio sistema tinha aceitado. Corrigido na origem (fatos centralizados, instrução, formato de resposta e validação), com teste de regressão.
2. **Veredito em texto livre.** O modelo escreveu “minha leitura fica como estava” em um caso que a regra registra como mudança parcial. O modelo deixou de ser perguntado sobre isso, e a validação retira frases desse tipo.
3. **Excesso de causa nos textos fixos.** Dois textos escritos durante o desenvolvimento afirmavam mais do que os registros mostram (por exemplo, que o atraso “não veio de falta de aviso”). Reescritos para dizer só o que os registros estabelecem.
4. **Exposição de registro pessoal.** O relatório da Maria trazia a citação literal do WhatsApp. Agora ela lê só o resumo.
5. **Validação com falha em nome acentuado.** A primeira versão do validador não reconhecia “André” no fim de palavra (`\b` não trata letras acentuadas). Encontrado pelo teste unitário e corrigido.
6. **Validação ampla demais.** A primeira versão retirava qualquer frase com “a leitura”, inclusive “não consegui fazer a leitura do anexo”. Restringida a frases sobre a leitura do caso, com teste.
7. **Resposta gravada desatualizada.** A resposta gravada tinha sido obtida com a instrução antiga e perdia uma frase na validação. Regravada com a instrução atual.

## Limites conhecidos

- Um caso, duas implantações: a amostra é pequena e a interface diz isso. Com 8 marcos, um atraso deixa prazos em 87,5%.
- O uso subiu depois da segunda turma; os dados não mostram quanto disso se deve ao treinamento.
- O padrão da Engenharia é uma coincidência frequente em dados fictícios, não uma causa comprovada.
- Uma captura sem data visível não comprova o dia do envio; o conteúdo é reconhecido e o momento fica em aberto.
- A validação do texto do modelo é feita por padrões de texto em português. Ela reduz o risco de uma frase indevida chegar à tela; não o elimina para formulações muito diferentes. Por isso as conclusões sensíveis são texto fixo, e não texto do modelo.
- Os contadores de limite de uso ficam em memória, por instância do servidor.
