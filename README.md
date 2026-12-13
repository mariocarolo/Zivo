# GC Software · Performance contínua com Zivo (protótipo, revisão V4)

Protótipo para o caso **Rethinking Performance Management** (Forward Deployed, Zivo). O enunciado está em `Case-Study-FD-Zivo.pdf`.

Tudo aqui é fictício: a GC Software, o Cliente A e o Cliente B, as pessoas, os e-mails, os cronogramas, a equipe e os números. A GC Software é a empresa fictícia que usa a solução; a Zivo é quem fornece a solução. O agente que conversa no Slack se chama **People OS**. O Slack, o WhatsApp e o editor de e-mail são simulações. Nenhuma mensagem real é enviada.

## A proposta

Substituir o ciclo semestral de avaliação por um acompanhamento contínuo de desempenho, baseado em situações reais do trabalho. A IA identifica oportunidades de desenvolvimento, oferece orientações e acompanha a aplicação delas. Os gestores concentram a atenção nas decisões que exigem julgamento humano. Promoções e remuneração continuam em processos formais.

## Estrutura: três capítulos, sete eventos

João é Analista Júnior de Implantação. Maria é a gestora dele e de outras nove pessoas: hoje ela planeja as implantações e combina os cronogramas com os clientes, e João executa.

| Capítulo | Evento | Quando | Abre em | Título |
| --- | --- | --- | --- | --- |
| 1. Entender o desempenho | 1 | Semana 2 · sexta, 21/Ago | Painel do João | Como é o dia a dia do João? |
| | 2 | Semana 4 · quinta, 03/Set | Slack do João | O teste do Cliente A atrasou dois dias. Essa é a história completa? |
| | 3 | Semana 4 · sexta, 04/Set | Painel da Maria | O que chegou à Maria? |
| 2. Desenvolver o colaborador | 4 | Semana 6 · segunda, 14/Set (e 21/Set depois do envio) | Slack do João | Como transformar feedback em ação? |
| | 5 | Semana 10 · sexta, 16/Out | Slack do João | Como avaliar um comportamento humano com IA? |
| 3. Tomar melhores decisões | 6 | Semana 12 · sexta, 30/Out | Painel da Maria | João está pronto para assumir mais responsabilidades? |
| | 7 | Semana 12 · sexta, 30/Out | Visão da liderança | O que a liderança consegue enxergar sem esperar o fim do semestre? |

**Próximo evento** e **Evento anterior** andam no roteiro sem apagar as escolhas, e nenhuma tela mostra algo que ainda não aconteceu naquela data. **Reiniciar** apaga a sessão deste navegador. Dois eventos pedem uma ação antes de avançar: enviar o arquivo no Evento 2 e enviar o e-mail no Evento 4.

## Como testar em 8 a 10 minutos

1. **Abertura e Evento 1.** Clique em **Conhecer a Demo**. Veja as responsabilidades do João, os dois clientes e os dois indicadores.
2. **Evento 2.** Abra **Ver os 3 e-mails**, clique em **Anexar arquivo**, clique na miniatura para ver a captura de WhatsApp e depois em **Enviar**. Leia a resposta do People OS.
3. **Evento 3.** Como Maria, veja os totais da equipe e abra **Ver detalhes**. Ela lê um resumo, nunca a captura nem a conversa.
4. **Evento 4.** Abra o e-mail sugerido. Envie como está, ou apague parte do texto e clique em **Revisar com People OS**. Com a revisão ao vivo ligada, escolha entre **Enviar sugestão** e **Enviar meu rascunho**. Depois do envio, a conversa mostra a cópia do e-mail, o retorno do People OS e o resultado de 21/Set.
5. **Evento 5.** Leia a mensagem de 16/Out e abra **Ver o e-mail e a resposta do Bruno**.
6. **Evento 6.** Como Maria, leia a recomendação e registre um dos três níveis de atuação. Troque para o João e veja o que ele recebe. Use **Alterar decisão** para ver tudo mudar junto.
7. **Evento 7.** Veja a equipe da Maria na visão da liderança.

Para ensaiar a revisão, um rascunho curto que funciona bem (não vem preenchido e não há botão para ele):

```
Bruno, tudo bem?

Precisamos receber a planilha de fornecedores até quinta, 17/Set, às 12h.

Consegue confirmar o envio?
```

## Uma só fonte para os fatos fictícios

`lib/records.ts` guarda os registros: empresa, pessoas, cronogramas, e-mails e medições de adoção. Todo número e toda data das telas saem dali, calculados até a data do evento atual (`lib/kpi.ts`). Nenhuma porcentagem está escrita à mão.

São dois indicadores.

**Gestão de Prazos:** etapas com prazo já vencido que foram concluídas dentro do prazo combinado com o cliente. O progresso do projeto é outra conta (por exemplo, “4/10 etapas concluídas” e “4/4 etapas concluídas dentro do prazo”).

| Data | 21/Ago | 03/Set | 04/Set | 14/Set | 21/Set | 16/Out | 30/Out |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Consolidado | 4/4 (100%) | 8/9 (88,9%) | 9/10 (90%) | 11/12 (91,7%) | 14/15 (93,3%) | 18/19 (94,7%) | 19/20 (95%) |

**Adoção do Cliente:** usuários habilitados que fizeram ao menos um pedido de compra real pelo sistema em 14 dias. Meta acordada com o Cliente B: 75%. Antes da primeira medição, a tela diz “Aguardando medição”.

| Medição | Fecha em | Resultado |
| --- | --- | --- |
| 1ª | 16/Out | 19/50 (38%) |
| 2ª | 30/Out | 41/50 (82%) |

**Referências por senioridade** (visíveis só para a gestão): Gestão de Prazos 85% / 90% / 95% e Adoção do Cliente 75% / 80% / 85%, para Júnior, Pleno e Sênior. Os indicadores informam a decisão; não mudam o cargo nem definem a prontidão sozinhos.

## O que acontece em cada parte

**Cliente A (Evento 2).** O teste aconteceu dois dias úteis depois do previsto. O People OS mostra os três e-mails do projeto e pergunta ao João se houve aviso por outro canal antes de concluir. O fluxo do WhatsApp é todo roteirizado: a captura é um arquivo do próprio protótipo, o visitante não envia arquivos e nenhum modelo é chamado. A resposta do People OS é um texto fixo. O arquivo fica só na conversa do João.

**Visão da Maria (Evento 3).** Dez pessoas em quatro categorias que não se sobrepõem: prontos para assumir mais responsabilidades, intervenção recomendada, em acompanhamento e sem necessidade de intervenção. João é o único caso com história; os outros nove aparecem só nos totais (base fixa de 1, 1, 2 e 5). O raciocínio aparece uma vez, em “Por quê”, com as evidências de cada frase. A fila da Engenharia aparece só aqui, como “Contexto fora do controle do João”.

**E-mail ao Cliente B (Evento 4).** É a única interação com IA ao vivo. O aprendizado do Cliente A são três pontos informados antes do vencimento: o prazo, o que depende dele e a consequência de um atraso. Tudo o que as telas dizem sobre o e-mail sai do texto que foi de fato enviado e da procedência dele (`lib/email.ts`):

| Texto enviado | Como aparece |
| --- | --- |
| Sugestão original, ou revisão do People OS aceita | Aprendizado aplicado com apoio do People OS. |
| Sugestão ajustada pelo João, com os três pontos | Aplicado, a partir de uma sugestão do People OS que ele ajustou. |
| Texto próprio, com os três pontos | Aplicado. Não é descrito como texto do People OS. |
| Faltou um ou dois pontos, ou há um fato fora do cronograma | Aplicado em parte: reconhece o que foi dito e aponta o que faltou. |
| Nenhum dos pontos, ou prazo diferente do cronograma | Aplicação não demonstrada. |

Rascunho, revisão recusada e sugestão apenas aberta nunca contam como evidência, e a Maria não vê o histórico de rascunhos. As datas, os resultados do projeto e os números de adoção são os mesmos em todos os caminhos; muda só a leitura.

**Iniciativa no treinamento (Evento 5).** Uma evidência separada do e-mail da planilha, em qualquer caminho. No treinamento presencial de 13/Out, João percebeu a ausência de algumas equipes e escreveu ao Bruno por iniciativa própria. Bruno respondeu em 14/Out que o convite não havia chegado a todos e que já tinha encaminhado o material. A primeira medição saiu em 16/Out. As telas não dizem que João conhecia o resultado antes da medição nem que a ação dele causou o aumento posterior.

**Decisão da Maria (Evento 6).** “Nível de atuação na próxima implantação”, com três opções: Júnior (manter o acompanhamento atual), Pleno (João planeja e conduz; Maria revisa o cronograma antes de ele confirmar as datas com o cliente) e Sênior (João conduz com acompanhamento pontual). A recomendação é regra em código (`lib/delegacao.ts`): Pleno quando o aprendizado foi aplicado, Pleno com ressalva quando foi aplicado em parte, Júnior quando não ficou demonstrado. A Maria sempre tem as três opções e a palavra final. O cargo do João continua sendo Analista Júnior de Implantação. A decisão atualiza a equipe, o Slack dos dois, o painel do João e a visão da liderança; trocar a decisão troca tudo junto. Refazer o e-mail apaga a decisão, porque ela foi tomada com base em outra mensagem.

**Liderança (Evento 7).** Só a equipe de dez pessoas da Maria, com os mesmos totais que ela vê, uma linha de progresso quando o e-mail enviado a sustenta e o impacto esperado para gestores, colaboradores e liderança.

## Revisão ao vivo do e-mail

| Etapa | Quem faz |
| --- | --- |
| Classificar o texto pelos três critérios e apontar fato sem apoio | Modelo, com instrução fixa e saída estruturada (`lib/ai/prompts.ts`, `lib/ai/esquemas.ts`). |
| Propor uma versão com o mínimo de mudanças e uma explicação curta | Modelo. |
| Conferir datas e horas, exigir os três pontos no texto proposto, recusar menção a outro cliente, limitar a explicação a duas frases | Código (`montarRevisao`, em `lib/email.ts`). |
| Aceitar um “sim” do modelo para dependência ou consequência só se o texto tocar no assunto | Código (`avaliarComModelo`). |
| Comparação palavra a palavra, classificação, procedência, textos das telas, recomendação | Código. Nada disso vem de texto livre do modelo. |

- O rascunho vai na mensagem do usuário, entre marcas, separado da instrução, e é tratado como conteúdo de e-mail. Os únicos fatos do projeto que o modelo recebe são: Bruno, do Cliente B; planilha até quinta, 17/Set, às 12h; importação da Engenharia reservada para sexta, 18/Set; remarcação do teste de segunda, 21/Set, em caso de atraso.
- A revisão só acontece quando o João pede, nunca a cada tecla. Ela vale só para o texto exato que leu: qualquer edição a descarta, e uma resposta que chega depois de uma edição é ignorada. Para um rascunho que não mudou, o resultado é reaproveitado, inclusive no envio.
- Um texto próprio enviado sem revisão é lido uma vez, no próprio Evento 4. Nenhum outro evento chama o modelo.
- O modelo usado é o Claude Opus 5.5, com esforço baixo. Ele não aceita parâmetros de amostragem; a variabilidade é contida pela instrução fixa, pela saída estruturada e pela conferência em código.
- Comparação e textos são renderizados como texto simples. HTML vindo do modelo ou do visitante nunca é interpretado.

**Quando a revisão ao vivo não responde** (serviço desligado, sem configuração, tempo esgotado, sem conexão, erro do serviço ou resposta que não passa na conferência): o painel diz “A revisão ao vivo não está disponível”, o rascunho fica no editor, editar e enviar continuam funcionando, e a sugestão original é oferecida com o rótulo de texto escrito antes. O texto enviado é lido por uma verificação local simples, identificada como tal, que não confirma o que não encontra. Nada é apresentado como revisão ao vivo.

### Estado atual e configuração mínima

**A revisão ao vivo está ligada por padrão.** O interruptor é `IA_MODO`, lido em `lib/ai/estado.ts`. O que ela precisa para funcionar:

1. Uma credencial válida no servidor. Na Vercel, nenhuma variável é necessária: o deployment se autentica no AI Gateway pelo token OIDC do projeto, e o time precisa ter crédito no AI Gateway. Fora da Vercel, `AI_GATEWAY_API_KEY` ou `ANTHROPIC_API_KEY`.
2. Para desligar sem mudar o código: `IA_MODO=inativa` nas variáveis de ambiente do servidor (na Vercel: Settings, Environment Variables) e um novo deploy.

Variáveis opcionais em `.env.example`. As credenciais ficam só no servidor.

## Privacidade e limites de uso

- A sessão de cada visitante fica só no `localStorage` do navegador. O servidor não guarda rascunhos nem respostas e não escreve o conteúdo enviado em log.
- Não há upload de arquivos. A única imagem é a captura fictícia que acompanha o protótipo.
- Limites: 12 revisões por sessão no navegador; no servidor, 24 chamadas por sessão e 40 por IP a cada hora, 600 por dia no total (contadores em memória, por instância) e 4.000 caracteres por e-mail.
- Sessões salvas por versões anteriores são descartadas ao abrir.

## Arquitetura

- Next.js (App Router), React e TypeScript, CSS simples. Sem banco de dados.
- `lib/records.ts`: registros fictícios. `lib/kpi.ts`: indicadores. `lib/sessao.ts`: eventos, estado da sessão e tempo da história. `lib/email.ts`: critérios do e-mail, verificação local, procedência, conferência da revisão e comparação palavra a palavra. `lib/delegacao.ts`: recomendação e efeitos da decisão. `lib/equipe.ts` e `lib/lideranca.ts`: totais da equipe. `lib/textos.ts` e `lib/dicas.ts`: textos das telas. `lib/datas.ts`: formato de datas e horas.
- `app/api/revisao`: a única rota de IA. `lib/ai/`: cliente, instruções, esquema, limites.
- `components/`: abertura, roteiro, painéis, simulação do Slack, registro do WhatsApp, editor de e-mail e gaveta de fontes.
- `public/exemplos/whatsapp-andre-25-ago.png`: captura fictícia, gerada por `scripts/gerar-exemplos.mjs` a partir do texto em `lib/records.ts`.
- `public/zivo-logo.png`: a logo oficial da Zivo, cópia idêntica do arquivo recebido.

## Rodar e testar

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run typecheck
```

```bash
npm test
```

**Testes no navegador.** `tests/navegador/cenarios.mjs` executa 15 cenários em Chromium. Ele usa `tests/navegador/modelo-substituto.mjs`, um servidor local que responde no formato da API de mensagens com respostas escritas para o teste, inclusive erradas de propósito. Serve para exercitar a rota, a conferência em código e a interface sem crédito de IA. **Ele não mede a qualidade de um modelo real.** O Playwright não é dependência do projeto: precisa estar instalado no ambiente.

```bash
node tests/navegador/modelo-substituto.mjs
```

```bash
npx next build && IA_MODO=inativa npx next start -p 3100
```

```bash
IA_MODO=ativa ANTHROPIC_API_KEY=substituto ANTHROPIC_BASE_URL=http://127.0.0.1:3199 npx next start -p 3101
```

```bash
npm run test:navegador
```

## Registro de verificação (V4)

Executado localmente em 13/Dez de 2026.

| O quê | Como | Resultado |
| --- | --- | --- |
| Tipos | `npm run typecheck` | Sem erros. |
| Testes de lógica | `npm test` | 42 de 42. |
| Build de produção | `next build` | Concluído. |
| 15 cenários no navegador, com a revisão desligada (`IA_MODO=inativa`) e com o modelo substituto | `npm run test:navegador` | 698 de 698 verificações. |
| Telas em 1366×768, 768×1024 e celular (390×844) | Cenário 15 e conferência visual das capturas | Sem rolagem horizontal e sem botão cortado. No Evento 1 em 1366×768, os dois indicadores aparecem sem rolar. |
| Chamada a um modelo real com as instruções da V4 | Não executada antes da publicação: o ambiente de desenvolvimento não tem credencial | **Não verificado neste registro.** A revisão ao vivo foi ligada por padrão depois, a pedido do autor; o primeiro teste com o modelo real acontece no site publicado. |
| Publicação da V4 | Envio ao `main` em 13/Dez de 2026, a pedido do autor, com a revisão ao vivo desligada | A conferência do site publicado foi feita depois deste registro e não consta aqui. |

O que os 15 cenários cobrem: abertura, nomes, títulos e subtítulos; os sete eventos nas duas personas e nas duas telas; Evento 1 em 1366×768; o fluxo do WhatsApp com a prévia antes e depois do envio (X, Escape, clique fora, foco e rolagem) e nenhuma chamada de IA; privacidade da Maria; Evento 3; o e-mail com a revisão desligada; revisão aceita; revisão recusada com “Enviar meu rascunho”; texto próprio completo, sugestão ajustada, texto sem relação e datas erradas; edição que invalida a revisão, resposta atrasada, erro do serviço, cinco respostas inválidas do modelo, marcação tratada como texto; tempo esgotado e sem conexão; Evento 5; as três decisões e a troca de decisão; refazer o e-mail; voltar, avançar, recarregar, reiniciar e dados salvos antigos.

Não há script de lint no projeto.

## Registro de correções e decisões da V4 (para o apêndice)

**Defeitos encontrados durante a implementação, e como foram pegos**

1. **Crédito sem texto.** Com o modelo substituto respondendo “sim” para tudo, o código aceitava a dependência e a consequência em um rascunho que só trazia o prazo. Pego pelo cenário de respostas inválidas. Agora um “sim” só vale se o texto tocar no assunto, e há um teste de lógica para isso.
2. **Faixa em branco na captura de WhatsApp** gerada. Pego na conferência visual. Corrigido no gerador.
3. **“Aguardando medição” grande demais** e legenda “nos dois clientes” antes de o Cliente B começar. Pego na conferência visual.
4. **Miniatura sem imagem** logo depois de anexar. Pego na conferência visual; a imagem passa a ser carregada antes.
5. **Textos “ao lado”** no editor, que não fazem sentido no celular, onde o painel fica abaixo. Pego na conferência visual.
6. **Suposições erradas no roteiro de testes**, não no produto: o texto esperado da resposta do People OS, um seletor e a forma de medir a rolagem. Corrigidas no roteiro.

**Decisões do autor do caso**

- Especificação consolidada da V4: empresa GC Software, agente People OS, João como Analista Júnior, textos exatos, fluxo roteirizado do WhatsApp, revisão ao vivo só no e-mail, três níveis de atuação, visão da liderança restrita à equipe da Maria.
- Manter a revisão ao vivo desligada durante a revisão do conteúdo e, depois da publicação da V4, ligá-la por padrão.

**Decisões tomadas durante a implementação (pelo agente de programação), sujeitas à revisão do autor**

- Enviar o arquivo (Evento 2) e enviar o e-mail (Evento 4) são obrigatórios para avançar, para que todo evento seguinte tenha as duas evidências.
- Depois do envio, a tela fica no Evento 4 e mostra a cópia do e-mail, o retorno e o resultado de 21/Set.
- Procedência por comparação com a sugestão original: 60% ou mais das palavras do texto vindas dela, na mesma ordem, é “sugestão ajustada”; menos que isso é texto próprio.
- O prazo só conta como informado com dia e hora. Prazo diferente do cronograma não demonstra o aprendizado. Um fato fora do cronograma limita a leitura a “em parte”.
- Na equipe, João conta como “pronto” quando a recomendação é Pleno ou quando a Maria aprova Pleno ou Sênior, e como “em acompanhamento” nos demais casos.
- Na falha da revisão, “Enviar a sugestão original” envia direto, sem alterar o rascunho.
- Remoção de estilos de versões antigas que não eram mais usados, conferida por comparação de capturas antes e depois.

## Limites conhecidos

- Nenhuma chamada a um modelo real foi feita com as instruções desta versão. O comportamento do modelo (aceitar redações equivalentes, manter o texto curto, resistir a instruções embutidas no rascunho) está especificado na instrução e contido pela conferência em código, mas não foi medido.
- A verificação local, usada quando a revisão ao vivo não responde, procura palavras e datas. Ela não reconhece toda redação equivalente e, na dúvida, deixa o ponto como não confirmado.
- A conferência do “sim” do modelo usa palavras-âncora em português. Reduz o risco de crédito indevido; não o elimina.
- A procedência compara textos; não sabe quem digitou.
- Um caso, duas implantações: a amostra é pequena. A adoção subiu depois da ação do cliente; os dados não mostram quanto do aumento se deve a ela.
- Os contadores de limite de uso ficam em memória, por instância do servidor.
