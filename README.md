# ABC Software · Performance contínua (protótipo)

Protótipo para o caso **Rethinking Performance Management** (Forward Deployed, Zivo). O enunciado está em `Case-Study-FD-Zivo.pdf`.

Tudo aqui é fictício: a ABC Software, os clientes Aurora e Bossa, as pessoas, os e-mails, os cronogramas e os números. O Slack e o editor de e-mail são simulações. Nenhuma mensagem real é enviada.

## A aposta

O feedback deve chegar quando a pessoa ainda pode agir. O agente lê um evento de trabalho, verifica o que estava ao alcance da pessoa, pergunta antes de concluir, oferece apoio e confere a próxima entrega parecida. A gestora decide o que delegar. Promoção e remuneração continuam em um processo formal, com decisão humana.

A história abre com a pergunta: **“O teste da Aurora atrasou dois dias. Que feedback o João merece receber?”**

## Como testar em cinco minutos

1. A página abre no Slack do João, na semana 4. Abra **Ver os 3 e-mails**.
2. Clique em **Usar exemplo** (uma captura fictícia de WhatsApp) ou em **Anexar evidência** e envie um arquivo seu. Em **Testar outros casos** há arquivos para os ramos em que a leitura muda em parte ou não muda.
3. **Próximo evento** fecha a quinzena. Troque para a Maria e veja o relatório mudar conforme o que foi anexado.
4. No evento seguinte, clique em **Escrever e-mail**, escreva ao Bruno com as suas palavras e clique em **Salvar rascunho**. A revisão acontece nesse primeiro salvamento. Depois use **Aplicar sugestão**, **Editar** ou **Manter original**, e **Simular envio**.
5. Avance até a semana 12 e tome a decisão como Maria.

**Reiniciar demonstração** apaga a sessão deste navegador e volta ao início.

## O que é IA ao vivo e o que é roteiro

| Parte | Como funciona |
| --- | --- |
| Leitura do registro anexado | Chamada real a um modelo de IA no servidor, com o conteúdo do arquivo (imagem ou texto). O arquivo de exemplo passa pelo mesmo caminho de um arquivo enviado pelo visitante. O código não olha o nome do arquivo. |
| Revisão do e-mail ao Bruno | Chamada real, com o texto digitado, o cronograma da Bossa e a leitura atual do caso Aurora. Uma chamada no primeiro **Salvar rascunho**; depois, só em **Revisar novamente**. |
| Registro do envio | Se o texto enviado é o original ou a sugestão, usa os fatos que a revisão já extraiu. Se foi editado, faz uma chamada curta para registrar o que o texto diz. |
| Mensagens do agente, datas, números | Roteiro fixo, derivado de `lib/records.ts`. |
| Conclusões | Regras em código. O modelo extrai fatos e escreve a explicação; `lib/ai/tipos.ts` (`derivarConclusao`, `conciliar`) decide se a leitura muda. Se o modelo e a regra divergem, vale a leitura mais conservadora. |

Se a chamada falha, a tela mostra o erro, preserva o rascunho e oferece nova tentativa. Não existe resposta de reserva apresentada como se fosse do modelo.

## Os dois fluxos

**Aurora (semanas 1 a 4).** O André precisava enviar a planilha de fornecedores até quinta, 27/08, às 12h. Enviou na segunda, 31/08. O teste passou de segunda para quarta. O agente leu três e-mails do João; só o terceiro, enviado às 14h05 de quinta, explica o que dependia do prazo. Antes de concluir, o agente pergunta ao João se houve aviso por outro canal.

| O registro anexado mostra | O que acontece |
| --- | --- |
| Prazo e impacto, com data visível antes do prazo | Feedback revisado, com reconhecimento |
| Impacto, sem data visível | Explicação reconhecida; o momento fica em aberto |
| Só o prazo | Reforço reconhecido; o momento do aviso de impacto fica em aberto |
| Mensagem depois do prazo, outro cliente, sem relação, ilegível | Explicação do motivo; a leitura anterior continua |

Em todos os ramos a Aurora fica com 3 de 4 marcos na data.

**Bossa (semanas 5 a 8).** Mesma dependência, com o Bruno. O João escreve o e-mail; só o envio simulado conta como o que ele comunicou. O registro distingue se a explicação do que depende do prazo apareceu sem apoio, depois da revisão, ou não apareceu. As datas da Bossa são fixas: o e-mail muda o registro do comportamento, não o resultado do projeto.

## Indicadores (valores ilustrativos)

| Indicador | Semana 4 | Semana 12 | Referência jr / pl / sr |
| --- | --- | --- | --- |
| Gestão de prazos | 3 de 4 (75%) | 7 de 8 (87,5%) | 85 / 90 / 95 |
| Aceite na primeira validação | 2 de 3 (66,7%) | 5 de 6 (83,3%) | 75 / 80 / 90 |
| Adoção após o início do uso | Aguardando início do uso | 19 de 50 (38%) e depois 41 de 50 (82%), +44 p.p. | 75 para todos |

A conta fica em `lib/kpi.ts` e é feita sempre até a data do evento atual, para que a semana 4 não mostre nada da semana 12.

## Premissas

- O agente lê e-mail e agenda de trabalho, Slack, cronogramas e o cadastro de RH. A exportação de uso do produto é uma fonte fictícia a mais.
- O agente não lê WhatsApp nem canais pessoais. Um registro de fora só entra se o João anexar.
- A conversa do João com o agente é privada. A Maria recebe, a cada 15 dias, o resultado de cada indicador com o denominador e a referência, e um comportamento observado com as fontes.
- Rascunhos, observações de tom e registros que não mudaram a leitura não chegam à Maria.
- A fila da Engenharia na semana do atraso entra como contexto, não como alerta.

## Limites conhecidos

- Com 8 marcos, um atraso deixa a gestão de prazos em 87,5%, abaixo da referência de 90% para pleno. A referência só volta a ser alcançável com 10 marcos. A tela avisa que a amostra é pequena.
- O uso subiu depois do segundo treinamento. Os dados não provam que foi por causa dele, e a interface diz isso.
- A adoção mostra só a Bossa; o início de uso da Aurora fica fora das 12 semanas.
- Uma captura de conversa sem data visível não comprova o dia do envio. O protótipo reconhece o conteúdo e deixa o momento em aberto.

## Como um piloto mediria

1. **Tempo até o feedback útil:** dias úteis entre o evento e o feedback privado. No caso, um dia útil.
2. **Aplicação na entrega comparável seguinte:** se o ponto levantado apareceu na próxima entrega parecida, e se apareceu sem apoio, com apoio ou não apareceu.

As duas medidas seriam acompanhadas para a equipe inteira e comparadas com o ciclo atual.

## Privacidade e limites de uso

- A sessão de cada visitante fica só no `localStorage` do navegador. O servidor não guarda arquivos, rascunhos ou respostas, e não escreve o conteúdo enviado em log.
- Arquivos aceitos: PNG, JPG ou WebP (captura de conversa) e TXT ou EML (e-mail em texto). Imagens são reduzidas no navegador; o servidor confere o tipo real pelos primeiros bytes e o tamanho.
- Limites: 8 registros e 12 revisões por sessão; no servidor, 24 chamadas por sessão e 40 por IP a cada hora, e 600 por dia no total (contadores em memória, por instância).

## Arquitetura

- Next.js (App Router), React e TypeScript, CSS simples.
- `lib/records.ts`: único conjunto de registros fictícios. `lib/kpi.ts`: indicadores. `lib/textos.ts`: textos que dependem do estado (painel, relatórios, decisão). `lib/sessao.ts`: os sete eventos e o estado da sessão.
- `app/api/evidencia` e `app/api/revisao`: rotas no servidor que chamam o modelo com saída estruturada (`lib/ai/`).
- `components/`: Painel do João, relatório da Maria, simulação do Slack, editor de e-mail e gaveta de fontes.

## Configuração da IA

As credenciais ficam só no servidor. O código tenta, nesta ordem:

1. `ANTHROPIC_API_KEY`: chamada direta à API da Anthropic.
2. `AI_GATEWAY_API_KEY`: Vercel AI Gateway com chave.
3. Sem nenhuma variável, em um deployment na Vercel: Vercel AI Gateway autenticado pelo token OIDC do próprio deployment. Não há segredo guardado no projeto.

No caminho 2 ou 3, o time da Vercel precisa ter crédito no AI Gateway: sem crédito, o Gateway recusa os modelos usados aqui com HTTP 403 e a tela mostra o erro. Variáveis opcionais: `AI_MODEL`, `AI_MODEL_ANTHROPIC`, `AI_EFFORT` (ver `.env.example`).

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

`npm test` cobre a aritmética das semanas 4 e 12, as regras de leitura da evidência, a classificação do envio, os ramos do relatório da Maria e as diferenças do e-mail.
