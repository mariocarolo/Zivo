# Z Software · Performance contínua com Zivo (protótipo, revisão V3)

Protótipo para o caso **Rethinking Performance Management** (Forward Deployed, Zivo). O enunciado está em `Case-Study-FD-Zivo.pdf`.

Tudo aqui é fictício: a Z Software, o Cliente A e o Cliente B, as pessoas, os e-mails, os cronogramas, as equipes e os números. A Z Software é a empresa fictícia que usa a solução; a Zivo é quem fornece a solução. O Slack e o editor de e-mail são simulações. Nenhuma mensagem real é enviada.

## A aposta

Gestão de desempenho é aumentar, de forma contínua, a capacidade das pessoas de decidir bem e assumir responsabilidade com autonomia crescente. O agente reúne e confere registros, pergunta antes de concluir e sabe quando **não** intervir.

1. **Autonomia.** O colaborador vê os próprios resultados, sem régua por senioridade, e recebe uma dica acionável.
2. **Desenvolvimento contínuo.** O feedback chega perto do evento, e a próxima entrega comparável mostra se ele foi aplicado.
3. **Avaliação justa.** Resultado e comportamento ficam separados; ausência de registro não é prova de ausência.
4. **O conteúdo conta, não a ferramenta.** O sistema avalia o e-mail que foi enviado. Escrever sozinho, aceitar a sugestão do agente ou editar a sugestão dá no mesmo.
5. **Responsabilidade humana.** A gestora decide quanta autonomia dar. Promoção e remuneração continuam em um processo formal, com decisão humana.

## Estrutura: três capítulos, sete eventos

| Capítulo | Evento | Quando | Quem | O que acontece |
| --- | --- | --- | --- | --- |
| 1. Entender o desempenho | 1 | Semana 2 · sexta-feira, 21/Ago | João | Painel do João em uma sexta comum, antes de qualquer problema. |
| | 2 | Semana 4 · quinta-feira, 03/Set | João | O teste do Cliente A atrasou dois dias úteis. O agente pergunta antes de registrar; o João anexa um registro. |
| | 3 | Semana 4 · sexta-feira, 04/Set | Maria | Resumo da equipe de 10 pessoas: o João e os demais 9 colaboradores. |
| 2. Desenvolver o colaborador | 4 | Semanas 6 e 7 · 14/Set e 21/Set | João | Mesma dependência no Cliente B: e-mail ao Bruno, revisão, envio simulado. Depois do envio, a demonstração segue sozinha para o evento 5. |
| | 5 | Semana 10 · sexta-feira, 16/Out | João | Primeira medição de uso: 19 de 50 (38%). O João já havia procurado o Bruno depois do treinamento presencial. |
| 3. Tomar melhores decisões | 6 | Semana 12 · sexta-feira, 30/Out | Maria | Segunda medição: 41 de 50 (82%). Quanta autonomia o João deve ter na próxima implantação? |
| | 7 | Semana 12 | Liderança | Sinais agregados, um padrão que não é de uma pessoa só e as medidas de um piloto. |

A abertura traz a pergunta do caso em três blocos (Contexto, Cenário atual, Demo). **Próximo evento** e **Evento anterior** andam no roteiro sem apagar as escolhas; **Reiniciar** apaga a sessão deste navegador.

## Como testar em 8 a 10 minutos

1. **Abertura e evento 1.** Clique em **Conhecer a Demo**. Veja Cliente A, Cliente B, o próximo foco e os dois indicadores.
2. **Evento 2.** Abra **Ver os 3 e-mails** e clique em **Usar exemplo** (captura fictícia de WhatsApp de terça-feira, 25/Ago). Veja a conclusão, a dica e o resumo que a Maria vai receber.
3. **Evento 3.** Como Maria, leia o resumo e abra **Ver detalhes**. Ela lê um resumo, nunca o conteúdo do registro pessoal.
4. **Evento 4.** Abra o e-mail sugerido e clique em **Simular envio**. A demonstração vai para o evento 5 e confirma: “E-mail enviado. O registro foi atualizado.”
5. **Evento 5.** Veja a primeira medição de uso, o e-mail do João e a resposta do Bruno.
6. **Evento 6.** Como Maria, leia a recomendação, o porquê e o ponto de atenção. Escolha uma das quatro opções. Troque para o João e veja o que muda para ele.
7. **Evento 7.** Veja a visão da liderança e **Encaminhar proposta para validação** (ação simulada).

Com a IA ativa (ver abaixo), dá para anexar um arquivo próprio no evento 2, testar outros arquivos de exemplo e escrever o próprio e-mail no evento 4.

## Uma só fonte para os fatos fictícios

`lib/records.ts` guarda os registros: empresa, pessoas, cronogramas, e-mails e dados de utilização. Todo número e toda data das telas saem dali, calculados até a data do evento atual. Nenhuma porcentagem está escrita à mão.

**Etapas.** Cada cliente tem 10 etapas. As que fazem parte da história têm nome; as demais se chamam “Etapa N”.

| | Etapas no prazo | Atraso |
| --- | --- | --- |
| Cliente A | 9 de 10 (90%) | Teste com Compras: previsto para 31/Ago, realizado em 02/Set (dois dias úteis). |
| Cliente B | 10 de 10 (100%) | Nenhum. |
| Consolidado | 19 de 20 (95%) | |

**Gestão de Prazos ao longo da história** (etapas com prazo vencido concluídas dentro do prazo):

| Data | 21/Ago | 03/Set | 04/Set | 14/Set | 21/Set | 16/Out | 30/Out |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Consolidado | 4 de 4 (100%) | 8 de 9 (88,9%) | 9 de 10 (90%) | 11 de 12 (91,7%) | 14 de 15 (93,3%) | 18 de 19 (94,7%) | 19 de 20 (95%) |

**Adoção do Cliente** (usuários habilitados que fizeram um pedido de compra; meta acordada com o Cliente B: 75%):

| Medição | Período | Resultado |
| --- | --- | --- |
| 1ª | 03/Out a 16/Out | 19 de 50 (38%) |
| 2ª | 17/Out a 30/Out | 41 de 50 (82%), +44 p.p. |

O uso começou em 02/Out. No treinamento presencial de 13/Out, o João percebeu ausências e escreveu ao Bruno no mesmo dia, às 16h42. O Bruno respondeu em 14/Out, às 09h12, que parte das pessoas não sabia que o sistema estava em uso e que já tinha enviado o comunicado. As telas mostram a sequência dos fatos e não afirmam que a iniciativa causou o aumento.

São só dois indicadores: **Gestão de Prazos** e **Adoção do Cliente**. A conta fica em `lib/kpi.ts`. Um registro de comunicação pode mudar a leitura da conduta do João; não muda a data em que o teste aconteceu.

## Como o desempenho é avaliado

**Cliente A (evento 2).** O agente não conclui antes de perguntar. A conclusão sai de regra em código (`derivarConclusao` e `conciliar`, em `lib/ai/tipos.ts`), a partir dos fatos que o modelo extrai do registro anexado:

| O que o registro mostra | Conclusão |
| --- | --- |
| Explicação do que dependia da planilha, datada antes do prazo | Você avisou o cliente antes do prazo. |
| A mesma explicação, sem data visível | Aviso registrado, sem data comprovada. |
| Só o prazo reforçado | Prazo reforçado com o cliente. |
| Depois do prazo, outro cliente, ilegível | A conclusão não mudou. |

**Cliente B (evento 4).** Só o conteúdo do e-mail enviado é avaliado (`classificarEnvio`, em `lib/sessao.ts`): o prazo confere com o cronograma? O pedido está claro? O e-mail explica o que depende do recebimento? O registro do envio guarda assunto, corpo, horário e esses fatos. **Não existe campo que diga como o texto foi escrito.**

| Conteúdo do e-mail enviado | Rótulo | Recomendação para a Maria |
| --- | --- | --- |
| Prazo certo, pedido claro e dependências explicadas | Aprendizado aplicado | João conduz a próxima implantação com acompanhamento pontual. |
| Dependências explicadas, mas falta a data limite ou o pedido não está claro | Aprendizado parcialmente aplicado | João conduz, com revisão prévia do cronograma pela Maria. |
| Prazo diferente do cronograma ou dependências não explicadas | Oportunidade de desenvolvimento ainda presente | João e Maria conduzem juntos o planejamento. |
| Nenhum e-mail enviado | Evidência insuficiente | Manter o nível atual de acompanhamento. |

A Maria escolhe entre as quatro opções; a recomendação é só o ponto de partida. A decisão atualiza a visão da equipe, o próximo foco do João e a conversa dele no Slack. Se uma evidência anterior muda, a decisão fica pendente de reconfirmação e nada é comunicado ao João até lá.

**Dicas do painel do João** (`lib/dicas.ts`): textos predefinidos, escolhidos por regra a partir do que faltou no conteúdo. Nenhuma dica pede ao João que evite o agente, e nenhuma fala de senioridade.

## Quem vê o quê

- **João:** os dois projetos, o próximo foco e os dois indicadores, com as fontes de cada cartão; uma dica por indicador; a conversa privada com o agente. Não vê referências por senioridade, a recomendação do agente à Maria nem o relatório dela.
- **Maria:** o resumo da equipe de 10 pessoas e o detalhe do João, com a recomendação, o porquê e o ponto de atenção. De um registro pessoal anexado pelo João, ela lê só um resumo, marcado como “Registro apresentado pelo colaborador.” Não vê o arquivo, a citação nem o canal. As referências por senioridade ficam em um bloco recolhido.
- **Liderança (CEO e CHRO):** só agregados de 44 pessoas em 4 equipes. Sem ranking, nota ou previsão sobre pessoas.

## Visão da liderança e medidas de um piloto

- **Progresso depois do feedback:** 10 de 14 colaboradores aplicaram o feedback na oportunidade comparável seguinte; dois ainda apresentam a dificuldade e dois não têm evidências suficientes. O caso do João entra nessa conta conforme o conteúdo do e-mail enviado.
- **Padrão organizacional:** em 8 dos últimos 12 atrasos de implantação, os projetos aguardavam a importação de dados pela Engenharia. São 12 projetos, não 12 pessoas. A tela apresenta isso como coincidência frequente, não como causa comprovada.
- **Cinco medidas de um piloto**, comparadas com o processo semestral atual: tempo até o feedback útil; percepção dos colaboradores sobre utilidade e justiça dos feedbacks; tempo gasto pelos gestores com gestão de desempenho; aplicação do feedback na oportunidade comparável seguinte; sucesso após a ampliação de autonomia.

A demonstração acompanha um caso só: mostra o mecanismo, não prova o efeito, e não estima retorno financeiro.

## IA Ativa e IA Inativa

Um único indicador no topo diz o estado: **IA Ativa** ou **IA Inativa**. As explicações técnicas ficam em **Sobre a demonstração**.

**Estado atual: IA Inativa, por configuração intencional.** O interruptor fica em `lib/ai/estado.ts` (`MODO_PADRAO = "inativa"`). Foi um pedido do autor do caso enquanto o conteúdo é revisado; não é uma falha de crédito, de credencial ou do serviço. Com a IA inativa, o servidor não chama nenhum modelo, as rotas de IA respondem 503 e a demonstração usa o exemplo e duas respostas gravadas, sempre marcadas como **Resposta gravada**.

**Para reativar:** defina `IA_MODO=ativa` no servidor (na Vercel: Settings, Environment Variables, e um novo deploy) ou mude `MODO_PADRAO` para `"ativa"`. Nada mais precisa mudar: rotas, instruções, regras, validação e testes continuam no código.

**Com a IA ativa, o modelo é chamado em três pontos:**

| Ponto | O que o modelo faz | O que fica em código |
| --- | --- | --- |
| Leitura do registro anexado (evento 2) | Lê o arquivo e extrai fatos. | A conclusão (`conciliar`) e os textos de conclusão. |
| Revisão do e-mail ao Bruno (evento 4) | Lê o rascunho e, se faltar algo, propõe uma versão com o motivo de cada mudança. | Os fatos do cronograma e a validação do texto. |
| Registro do e-mail enviado | Extrai os fatos do texto enviado, quando ele não é um texto que a revisão já leu. | A classificação e a recomendação. |

Navegar, trocar de papel, abrir fontes ou recarregar não faz chamadas de IA. Indicadores, dicas, recomendação de autonomia, visão da equipe e visão da liderança são cálculo e conteúdo predefinido.

Se uma chamada falha no meio do uso, a tela avisa, preserva o rascunho e oferece nova tentativa. Sem crédito, sem credencial ou com o serviço fora do ar, o indicador passa para IA Inativa. Nenhuma resposta gravada é apresentada como resposta feita na hora.

**O que são as respostas gravadas.** Em 13/Dez de 2026, fora do site, um modelo Claude recebeu as instruções atuais do agente (`lib/ai/prompts.ts`), o mesmo formato de resposta e as mesmas entradas que a demonstração envia: a captura `public/exemplos/whatsapp-terca.png` e o e-mail sugerido. As duas respostas estão em `lib/gravadas.ts`, sem edição, e passam pelas mesmas regras e pela mesma validação de uma resposta ao vivo. A gravação foi feita em uma sessão de agente de programação, e não pela rota do servidor.

## Privacidade e limites de uso

- A sessão de cada visitante fica só no `localStorage` do navegador. O servidor não guarda arquivos, rascunhos ou respostas, e não escreve o conteúdo enviado em log.
- Arquivos aceitos: PNG, JPG ou WebP e TXT ou EML. Imagens são reduzidas no navegador; o servidor confere o tipo real e o tamanho.
- Limites: 8 registros e 12 revisões por sessão; no servidor, 24 chamadas por sessão e 40 por IP a cada hora, e 600 por dia no total (contadores em memória, por instância).
- O agente lê o conteúdo de um registro anexado. Ele não autentica remetente, destinatário nem entrega.
- As credenciais ficam só no servidor.

## O que não foi construído, de propósito

Integração com sistema de RH, login e perfis reais, remuneração e promoção, chatbot aberto, notas ou rankings, previsão de desempenho, banco de dados, envio real de mensagens e qualquer chamada de IA além das três descritas.

## Arquitetura

- Next.js (App Router), React e TypeScript, CSS simples. Sem banco de dados.
- `lib/records.ts`: registros fictícios. `lib/kpi.ts`: indicadores. `lib/sessao.ts`: eventos, estado da sessão, tempo da história e classificação do e-mail enviado. `lib/fatos.ts`: fatos aceitos sobre o Cliente A. `lib/textos.ts`, `lib/dicas.ts`, `lib/delegacao.ts`, `lib/equipe.ts`, `lib/lideranca.ts`: conteúdo determinístico. `lib/datas.ts`: formato único de datas (DD/Mmm) e horas (12h, 09h10).
- `app/api/evidencia`, `app/api/revisao`, `app/api/status`: rotas no servidor (`lib/ai/`), com saída estruturada, regra de conciliação e validação do texto.
- `components/`: abertura, roteiro, painel do João, painel da Maria, visão da liderança, simulação do Slack, editor de e-mail e gaveta de fontes.
- `public/zivo-logo.png`: a logo oficial da Zivo, cópia idêntica do arquivo recebido. No topo, ela aparece por uma janela de recorte que esconde as margens brancas do arquivo; a imagem não é redesenhada, recolorida nem distorcida.

## Configuração da IA

O código tenta, nesta ordem:

1. `ANTHROPIC_API_KEY`: chamada direta à API da Anthropic.
2. `AI_GATEWAY_API_KEY`: Vercel AI Gateway com chave.
3. Sem nenhuma variável, em um deployment na Vercel: AI Gateway autenticado pelo token OIDC do próprio deployment. Não há segredo guardado no projeto.

No caminho 2 ou 3, o time da Vercel precisa ter crédito no AI Gateway. Variáveis opcionais: `AI_MODEL`, `AI_MODEL_ANTHROPIC`, `AI_EFFORT` e `IA_MODO` (ver `.env.example`). Nenhuma chamada é feita enquanto `IA_MODO` não for `ativa`.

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

`npm test` cobre: nomes e formatos antigos ausentes de todos os arquivos do produto; os dois indicadores; as 10 etapas por cliente e as contas por data; a história da adoção; as regras da evidência do Cliente A; a privacidade do que chega à gestão; a neutralidade quanto ao uso do agente; a classificação do e-mail enviado; as dicas; a recomendação e a decisão de autonomia; os totais da equipe e da liderança; a validação do texto do modelo; as respostas gravadas; e a IA inativa por padrão.

**Testes no navegador.** `tests/navegador/cenarios.mjs` executa os 13 testes da revisão V3 em Chromium. Ele usa `tests/navegador/modelo-substituto.mjs`, um servidor local que responde no formato da API de mensagens, inclusive com respostas erradas de propósito, para exercitar rotas, regras e validação sem crédito de IA. **Ele não mede a qualidade de um modelo real.** O Playwright não é dependência do projeto: precisa estar instalado no ambiente.

```bash
node tests/navegador/modelo-substituto.mjs
```

```bash
npx next build && npx next start -p 3100
```

```bash
IA_MODO=ativa ANTHROPIC_API_KEY=substituto ANTHROPIC_BASE_URL=http://127.0.0.1:3199 npx next start -p 3101
```

```bash
node tests/navegador/cenarios.mjs
```

## Registro de verificação (V3)

| O quê | Como | Resultado |
| --- | --- | --- |
| Tipos | `npm run typecheck` | Sem erros. |
| Testes de lógica | `npm test` | 49 de 49. |
| Build | `next build` | Concluído. |
| 13 testes no navegador, com a IA inativa e com o modelo substituto | `tests/navegador/cenarios.mjs`, em 13/Dez de 2026 | 812 de 812 verificações, nos 13 testes. |
| Telas em 1366×768, 1440×900, 1920×1080 e celular (390×844) | Teste 13 e conferência visual das capturas | Sem rolagem horizontal, sem texto cortado e topo em uma linha nas três resoluções de computador. Um defeito no topo da abertura em celular foi encontrado e corrigido. |
| Chamadas a um modelo real pelo servidor com as instruções da V3 | Não executado: a IA está desligada por configuração | **Não testado.** Fazer ao reativar a IA. |
| Publicação da V3 em produção | Envio ao `main` em 13/Dez de 2026, depois da revisão do autor | Publicado em https://zivo-gamma.vercel.app. |
| Produção depois da publicação, com a IA inativa | Testes 1, 2, 3, 9 e 11 de `tests/navegador/cenarios.mjs` contra o site publicado; rotas de IA por requisição direta | 447 de 447 verificações. Rotas de IA: 503 para corpo válido e 400 para corpo malformado. Os testes com IA ativa não rodam em produção. |

Não há script de lint no projeto.

## Registro de correções, erros de IA e decisões (para o apêndice)

**Erros e suposições incorretas encontrados na V3, e como foram pegos**

1. **Vírgula faltando em duas frases geradas por código** (“reservou a sexta, 18/Set para importar…”). Pego pelo teste de lógica que compara o texto com o pedido. Corrigido em `lib/textos.ts`.
2. **Frase “sem sugestão do agente”** no resumo da iniciativa do João sobre adoção. Contrariava a regra de não registrar o uso do agente. Pego pelo teste 5 do navegador. Removida.
3. **Cabeçalhos técnicos de e-mail na conversa.** Ao anexar um arquivo `.eml`, a prévia mostrava “MIME-Version”, “=?UTF-8?Q?…”. Pego pelo teste 4 do navegador (formato de hora proibido na tela). A prévia agora mostra o corpo do e-mail; o modelo continua recebendo o arquivo inteiro.
4. **Topo quebrando em duas linhas no evento 7**, com as três perspectivas e a logo. Pego na conferência visual. O subtítulo aparece só na abertura e o botão virou “Sobre” dentro da demonstração.
5. **Rótulo “Registro apresentado pelo colaborador.” duplicado e fora de lugar** no relatório da Maria. Pego na conferência visual.
6. **Segundo ponto de atenção** na recomendação, que o pedido não trazia. Removido para ficar um só.
7. **Resposta gravada inválida.** A primeira gravação da leitura do exemplo voltou sem um campo obrigatório do formato. O teste que confere as respostas gravadas contra o formato falhou, e a resposta foi gravada de novo.
8. **Suposições erradas no roteiro de testes**, não no produto: o seletor das gavetas (elemento `dialog` nativo), a aba que abre em cada evento e o estado “IA Inativa” que o servidor guarda por dois minutos depois de uma falha simulada. Corrigidas no roteiro.

**Erros de IA encontrados em versões anteriores, que continuam cobertos por teste**

- Contradição entre eventos: a revisão do segundo cliente atribuiu o atraso do primeiro à falta de um aviso que o próprio sistema tinha aceitado. Os fatos aceitos ficam em `lib/fatos.ts`, e a validação retira do texto do modelo qualquer frase sobre o Cliente A na revisão, sobre a leitura do caso ou sobre a causa do atraso.
- Veredito em texto livre do modelo; o modelo deixou de ser perguntado sobre a conclusão.
- Exposição de registro pessoal no relatório da gestora; ela lê só o resumo.

**Decisões humanas (do autor do caso)**

- Simplificar o protótipo e manter três capítulos e sete eventos.
- Renomear empresa e clientes; a Maria lidera 10 pessoas.
- Remover o indicador de aceite na primeira validação.
- Não penalizar o uso de IA: avaliar só o conteúdo final do e-mail.
- Nova história da adoção (treinamento presencial, e-mail do João, resposta do Bruno).
- Textos exatos de vários blocos das telas.
- Manter a IA desligada em produção por enquanto.
- Revisar a V3 em uma versão separada antes de publicar.

**Decisões tomadas durante a implementação (pelo agente de programação), sujeitas à revisão do autor**

- Evento 2 datado de quinta-feira, 03/Set, para que o evento 3 fique na sexta-feira, 04/Set.
- Logo oficial exibida por uma janela de recorte do arquivo original, com o rótulo “com”.
- Subtítulo “Performance contínua” só na abertura; botão “Sobre” curto dentro da demonstração.
- Um único ponto de atenção padrão na recomendação de autonomia.
- A hora dentro da captura fictícia de WhatsApp continua no formato do aplicativo (19:12), porque é parte da imagem.
- Recomendação por conteúdo: aplicado, acompanhamento pontual; parcial, revisão prévia; oportunidade, planejamento conjunto; sem envio, manter.

## Limites conhecidos

- Um caso, duas implantações: a amostra é pequena e a interface diz isso.
- A utilização subiu depois do comunicado do cliente; os dados não mostram quanto do aumento se deve a ele.
- O padrão da Engenharia é uma coincidência frequente em dados fictícios, não uma causa comprovada.
- Uma captura sem data visível não comprova o dia do envio; o conteúdo é reconhecido e o momento fica em aberto.
- A validação do texto do modelo é feita por padrões de texto em português. Ela reduz o risco de uma frase indevida chegar à tela; não o elimina. Por isso as conclusões sensíveis são texto fixo, e não texto do modelo.
- Os contadores de limite de uso ficam em memória, por instância do servidor.
- Com a IA inativa, o e-mail do evento 4 é somente leitura e só o exemplo pode ser anexado no evento 2.
