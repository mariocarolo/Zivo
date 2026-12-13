"use client";

import { dataComDia, dataCurta, diasUteisEntre, hora, pct } from "@/lib/datas";
import { prazos } from "@/lib/kpi";
import {
  DESTINATARIO_BRUNO,
  EMAILS_ADOCAO,
  EMAILS_CLIENTE_A,
  ENVIO_AO_BRUNO,
  ETAPAS,
  FILA_ENGENHARIA,
  FONTES,
  HABILITADOS_CLIENTE_B,
  JANELAS_USO,
  META_ADOCAO,
  O_QUE_E_TESTAR,
  PLANILHAS,
  REMETENTE_JOAO,
  nomeDaEtapa,
  prazoDaEtapa,
  type Cliente,
  type FonteId,
} from "@/lib/records";
import { ROTULO_DO_REGISTRO, fatosClienteA, resumoParaMaria } from "@/lib/fatos";
import { evidenciaDecisiva } from "@/lib/sessao";
import { CartaEmail, Gaveta, Situacao } from "./base";
import { useApp } from "./contexto";
import { Origem } from "./Evidencia";

function Cronograma({ cliente }: { cliente: Cliente }) {
  const { hoje } = useApp();
  const etapas = ETAPAS.filter((e) => e.cliente === cliente);
  const p = PLANILHAS[cliente];
  const feito = (data: string) => data.slice(0, 10) <= hoje;
  const vencidas = prazos(hoje).porCliente[cliente];
  return (
    <>
      <h3>Etapas combinadas com o cliente</h3>
      <div className="tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th scope="col">Etapa</th>
              <th scope="col">Prazo</th>
              <th scope="col">Realizado</th>
              <th scope="col">Situação</th>
            </tr>
          </thead>
          <tbody>
            {etapas.map((e) => {
              const ok = feito(e.realizado);
              const noPrazo = e.realizado <= prazoDaEtapa(e);
              return (
                <tr key={e.id}>
                  <th scope="row">{nomeDaEtapa(e)}</th>
                  <td data-rotulo="Prazo">{dataCurta(prazoDaEtapa(e))}</td>
                  <td data-rotulo="Realizado">{ok ? dataCurta(e.realizado) : "ainda não aconteceu"}</td>
                  <td>
                    {!ok ? (
                      <Situacao tipo="neutro">Prevista</Situacao>
                    ) : noPrazo ? (
                      <Situacao tipo="ok">No prazo</Situacao>
                    ) : (
                      <Situacao tipo="atencao">{diasUteisEntre(prazoDaEtapa(e), e.realizado)} dias úteis depois</Situacao>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {vencidas && (
        <p className="nota">
          Até {dataCurta(hoje)}: {vencidas.num} de {vencidas.den} etapas com prazo vencido concluídas dentro do prazo.
        </p>
      )}
      {etapas
        .filter((e) => e.remarcacao && feito(e.realizado))
        .map((e) => (
          <p key={e.id} className="nota">
            <strong>Remarcação registrada na etapa {e.numero}:</strong> {e.remarcacao!.motivo} O prazo considerado no indicador continua sendo {dataCurta(prazoDaEtapa(e))}.
          </p>
        ))}

      <h3>Planilha de fornecedores autorizados</h3>
      <dl className="fatos">
        <div>
          <dt>Quem envia</dt>
          <dd>{p.responsavel}</dd>
        </div>
        <div>
          <dt>O que precisa ter</dt>
          <dd>{p.campos}</dd>
        </div>
        <div>
          <dt>Prazo de envio</dt>
          <dd>
            {dataComDia(p.prazo)}, às {hora(p.prazo)}
          </dd>
        </div>
        <div>
          <dt>Recebida</dt>
          <dd>{feito(p.recebida) ? `${dataComDia(p.recebida)}, às ${hora(p.recebida)}` : "ainda não recebida"}</dd>
        </div>
        <div>
          <dt>Importação pela Engenharia</dt>
          <dd>
            reservada para {dataComDia(p.importacaoReservada)}
            {feito(p.importacaoFeita) && p.importacaoFeita !== p.importacaoReservada ? `; feita na ${dataComDia(p.importacaoFeita)}` : ""}
            {feito(p.importacaoFeita) && p.importacaoFeita === p.importacaoReservada ? "; feita no dia reservado" : ""}
          </dd>
        </div>
        <div>
          <dt>Teste do pedido de compra</dt>
          <dd>
            marcado para {dataComDia(p.testeCombinado)}
            {feito(p.testeRealizado) ? (p.testeRealizado === p.testeCombinado ? "; aconteceu na data" : `; aconteceu na ${dataComDia(p.testeRealizado)}`) : ""}
          </dd>
        </div>
      </dl>
      <p className="nota">{O_QUE_E_TESTAR}</p>
    </>
  );
}

function Uso() {
  const { hoje } = useApp();
  const fechadas = JANELAS_USO.filter((j) => j.fim <= hoje);
  if (!fechadas.length) return <p className="nota">A primeira medição de 14 dias fecha em {dataCurta(JANELAS_USO[0].fim)}.</p>;
  return (
    <>
      <p className="nota">
        Conta quem enviou pelo menos um pedido de compra real em 14 dias. Login e presença em treinamento não contam. Base: {HABILITADOS_CLIENTE_B} usuários habilitados
        no Cliente B. Meta acordada com o cliente: {META_ADOCAO}%.
      </p>
      {fechadas.map((j, i) => (
        <section key={j.id}>
          <h3>
            {i + 1}ª medição: {dataCurta(j.inicio)} a {dataCurta(j.fim)}
          </h3>
          <p className="numero-destaque">
            {j.enviaramPedido} de {HABILITADOS_CLIENTE_B} realizaram um pedido de compra <span>({pct(j.enviaramPedido, HABILITADOS_CLIENTE_B)})</span>
          </p>
          <p className="nota">
            {j.fizeramLogin} de {HABILITADOS_CLIENTE_B} fizeram login no período. Login não entra na conta.
          </p>
        </section>
      ))}
      <p className="nota">
        O Cliente B enviou o comunicado geral aos usuários em 14/Out, antes de a primeira medição fechar. Os dados mostram a sequência dos fatos, não quanto da
        utilização se deve ao comunicado.
      </p>
    </>
  );
}

function Conteudo({ id }: { id: FonteId }) {
  const { s } = useApp();
  switch (id) {
    case "emails-cliente-a":
      return (
        <>
          {EMAILS_CLIENTE_A.map((e, i) => (
            <CartaEmail key={e.id} email={e} ordem={i + 1} total={EMAILS_CLIENTE_A.length} />
          ))}
          <p className="nota">Prazo da planilha: quinta, 27/Ago, às 12h. Só o terceiro e-mail explica o que dependia do prazo, e ele foi enviado às 14h05.</p>
        </>
      );
    case "cronograma-a":
      return <Cronograma cliente="a" />;
    case "cronograma-b":
      return <Cronograma cliente="b" />;
    case "fila-engenharia": {
      const m = FILA_ENGENHARIA.mensagem;
      return (
        <>
          <article className="email">
            <header>
              <dl className="email-campos">
                <div>
                  <dt>Canal</dt>
                  <dd>{m.canal}</dd>
                </div>
                <div>
                  <dt>De</dt>
                  <dd>{m.de}</dd>
                </div>
                <div>
                  <dt>Enviado</dt>
                  <dd>
                    {dataComDia(m.quando)}, às {hora(m.quando)}
                  </dd>
                </div>
              </dl>
            </header>
            <div className="email-corpo">
              <p>{m.corpo}</p>
            </div>
          </article>
          <p className="nota">{FILA_ENGENHARIA.texto}</p>
        </>
      );
    }
    case "emails-adocao":
      return (
        <>
          <p className="nota">O João escreveu por iniciativa própria, depois do treinamento presencial de 13/Out. O agente não havia sugerido essa ação.</p>
          {EMAILS_ADOCAO.map((e, i) => (
            <CartaEmail key={e.id} email={e} ordem={i + 1} total={EMAILS_ADOCAO.length} />
          ))}
        </>
      );
    case "uso-cliente-b":
      return <Uso />;
    case "email-cliente-b-enviado": {
      const env = s.rascunho.enviado;
      if (!env) return <p className="nota">Nenhum e-mail ao Bruno foi enviado nesta sessão.</p>;
      return (
        <>
          <p className="nota">Envio simulado. Nenhum e-mail real saiu desta demonstração.</p>
          <CartaEmail email={{ id: "cliente-b-enviado", de: REMETENTE_JOAO, para: DESTINATARIO_BRUNO, quando: ENVIO_AO_BRUNO, assunto: env.assunto, corpo: env.corpo }} />
        </>
      );
    }
    case "evidencia-anexada": {
      // A gestão e a liderança nunca veem o arquivo, a citação nem o texto da conversa pessoal: só o resumo.
      if (s.persona !== "joao") {
        return (
          <>
            <p className="nota">{ROTULO_DO_REGISTRO}</p>
            <blockquote>{resumoParaMaria(fatosClienteA(s))}</blockquote>
            <p className="nota">O arquivo e o conteúdo da conversa ficam só com o João.</p>
          </>
        );
      }
      const e = evidenciaDecisiva(s) ?? s.evidencias[s.evidencias.length - 1];
      if (!e) return <p className="nota">Nenhum registro anexado.</p>;
      const a = e.resposta.analise;
      return (
        <>
          <p className="nota">A Maria não vê este arquivo nem o trecho abaixo. Ela lê só o resumo.</p>
          {e.miniatura ? <img className="anexo-imagem" src={e.miniatura} alt={`Miniatura do registro anexado: ${e.nome}`} /> : e.previa && <pre className="anexo-texto">{e.previa}</pre>}
          <Origem gravada={e.gravada} ms={e.resposta.ms} />
          <h3>Trecho que importa</h3>
          <blockquote>{a.trecho || "Sem trecho citado."}</blockquote>
          {e.resposta.trechoConfere === false && <p className="nota">O trecho citado não aparece literalmente no arquivo. Confira no original.</p>}
          <dl className="fatos">
            {a.momento_detalhe && (
              <div>
                <dt>Quando</dt>
                <dd>{a.momento_detalhe}</dd>
              </div>
            )}
            {a.comprova && (
              <div>
                <dt>O que mostra</dt>
                <dd>{a.comprova}</dd>
              </div>
            )}
            {a.nao_comprova && (
              <div>
                <dt>O que não mostra</dt>
                <dd>{a.nao_comprova}</dd>
              </div>
            )}
          </dl>
          {e.resposta.divergiu && <p className="nota">O modelo e a regra do protótipo divergiram neste registro. Valeu a conclusão mais conservadora.</p>}
          <h3>O que a Maria lê</h3>
          <blockquote>{resumoParaMaria(fatosClienteA(s))}</blockquote>
        </>
      );
    }
  }
}

export function GavetaFontes() {
  const { s, fonte, fecharFonte } = useApp();
  const base = fonte ? FONTES[fonte] : null;
  const meta = base && fonte === "evidencia-anexada" && s.persona !== "joao" ? { ...base, titulo: "Resumo do registro apresentado pelo João" } : base;
  return (
    <Gaveta aberta={!!fonte} aoFechar={fecharFonte} titulo={meta?.titulo ?? ""} sobretitulo={meta?.sistema}>
      {meta?.ficticia && <p className="aviso-ficticio">{meta.ficticia}</p>}
      {fonte && <Conteudo id={fonte} />}
    </Gaveta>
  );
}
