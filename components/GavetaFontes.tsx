"use client";

import { dataComDia, dataCurta, diasUteisEntre, hora, pct } from "@/lib/datas";
import { classificar, type Avaliacao } from "@/lib/email";
import { prazos } from "@/lib/kpi";
import {
  AGENTE,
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
  PLANILHAS,
  REMETENTE_JOAO,
  TREINAMENTO_PRESENCIAL,
  nomeDaEtapa,
  prazoDaEtapa,
  type Cliente,
  type FonteId,
} from "@/lib/records";
import { envio } from "@/lib/sessao";
import { LEITURA_LOCAL, avaliacaoDoEnvio } from "@/lib/textos";
import { CartaEmail, Gaveta, Situacao } from "./base";
import { useApp } from "./contexto";

/** As etapas do projeto e a sequência da planilha de fornecedores, só com o que já aconteceu na data de quem olha. */
function Cronograma({ cliente }: { cliente: Cliente }) {
  const { hoje } = useApp();
  const etapas = ETAPAS.filter((e) => e.cliente === cliente);
  const p = PLANILHAS[cliente];
  const feito = (data: string) => data.slice(0, 10) <= hoje;
  const vencidas = prazos(hoje).porCliente[cliente];
  const concluidas = etapas.filter((e) => feito(e.realizado)).length;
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
      <p className="nota">
        Até {dataCurta(hoje)}: {concluidas}/{etapas.length} etapas concluídas
        {vencidas ? ` e ${vencidas.num}/${vencidas.den} etapas concluídas dentro do prazo.` : ". Nenhuma etapa com prazo vencido até aqui."}
        {etapas.some((e) => e.remarcada && feito(e.realizado)) && " Uma etapa remarcada depois de o prazo vencer continua contando pelo prazo original."}
      </p>

      <h3>Planilha de fornecedores</h3>
      <dl className="fatos">
        <div>
          <dt>Prazo de envio</dt>
          <dd>
            {dataComDia(p.prazo)}, às {hora(p.prazo)} ({p.responsavel})
          </dd>
        </div>
        <div>
          <dt>Recebimento</dt>
          <dd>{feito(p.recebida) ? `${dataComDia(p.recebida)}, às ${hora(p.recebida)}` : "ainda não recebida"}</dd>
        </div>
        <div>
          <dt>Importação pela Engenharia</dt>
          <dd>
            reservada para {dataComDia(p.importacaoReservada)}
            {feito(p.importacaoFeita) && (p.importacaoFeita === p.importacaoReservada ? "; feita no dia reservado" : `; feita na ${dataComDia(p.importacaoFeita)}`)}
          </dd>
        </div>
        <div>
          <dt>Teste do pedido de compra</dt>
          <dd>
            previsto para {dataComDia(p.testeCombinado)}
            {feito(p.testeRealizado) && (p.testeRealizado === p.testeCombinado ? "; aconteceu na data" : `; aconteceu na ${dataComDia(p.testeRealizado)}`)}
          </dd>
        </div>
      </dl>
    </>
  );
}

/** Medições de adoção do Cliente B: períodos, usuários, pedidos reais, meta e resultado. Só janelas já fechadas. */
function Uso() {
  const { hoje } = useApp();
  const fechadas = JANELAS_USO.filter((j) => j.fim <= hoje);
  if (!fechadas.length) {
    return (
      <p className="nota">
        Aguardando medição. A primeira janela de 14 dias fecha em {dataCurta(JANELAS_USO[0].fim)}.
      </p>
    );
  }
  return (
    <>
      <div className="tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th scope="col">Medição</th>
              <th scope="col">Período</th>
              <th scope="col">Usuários habilitados</th>
              <th scope="col">Com pedido real</th>
              <th scope="col">Meta</th>
              <th scope="col">Resultado</th>
            </tr>
          </thead>
          <tbody>
            {fechadas.map((j, i) => (
              <tr key={j.id}>
                <th scope="row">{i + 1}ª medição</th>
                <td data-rotulo="Período">
                  {dataCurta(j.inicio)} a {dataCurta(j.fim)}
                </td>
                <td data-rotulo="Usuários habilitados">{HABILITADOS_CLIENTE_B}</td>
                <td data-rotulo="Com pedido real">{j.enviaramPedido}</td>
                <td data-rotulo="Meta">{META_ADOCAO}%</td>
                <td data-rotulo="Resultado">
                  <Situacao tipo={(j.enviaramPedido / HABILITADOS_CLIENTE_B) * 100 >= META_ADOCAO ? "ok" : "atencao"}>{pct(j.enviaramPedido, HABILITADOS_CLIENTE_B)}</Situacao>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="nota">
        A adoção conta os usuários habilitados que fizeram ao menos um pedido de compra real pelo sistema em cada janela de 14 dias. Presença em treinamento não é
        adoção. A meta de {META_ADOCAO}% foi acordada com o Cliente B.
      </p>
    </>
  );
}

const SITUACAO_DO_PONTO: Record<Avaliacao["prazo"], { tipo: "ok" | "atencao" | "neutro"; texto: string }> = {
  presente: { tipo: "ok", texto: "Informado" },
  ausente: { tipo: "neutro", texto: "Não informado" },
  incorreto: { tipo: "atencao", texto: "Diferente do cronograma" },
};

/** A cópia do e-mail de fato enviado e o que ele comunicou. Nunca mostra rascunhos nem revisões recusadas. */
function EmailEnviado() {
  const { s } = useApp();
  const env = envio(s);
  if (!env) return <p className="nota">Nenhum e-mail ao Bruno foi enviado até aqui.</p>;
  const a = env.avaliacao;
  const local = a.fonte === "local";
  const naoConfirmado = { tipo: "neutro" as const, texto: "Não confirmado" };
  const ponto = (v: Avaliacao["prazo"]) => (local && v === "ausente" ? naoConfirmado : SITUACAO_DO_PONTO[v]);
  const pontos: { nome: string; v: Avaliacao["prazo"] }[] = [
    { nome: "Prazo da planilha", v: a.prazo },
    { nome: "O que depende do prazo", v: a.dependencia },
    { nome: "Impacto de um atraso", v: a.consequencia },
  ];
  return (
    <>
      <p className="nota">Envio simulado. Nenhum e-mail real saiu desta demonstração.</p>
      <CartaEmail email={{ id: "cliente-b-enviado", de: REMETENTE_JOAO, para: DESTINATARIO_BRUNO, quando: ENVIO_AO_BRUNO, assunto: env.assunto, corpo: env.corpo }} />
      <h3>O que o e-mail comunicou</h3>
      <p>{avaliacaoDoEnvio(env, s.persona === "joao" ? "joao" : "maria")}</p>
      <ul className="pontos-do-email" data-aplicacao={classificar(a)}>
        {pontos.map((p) => (
          <li key={p.nome}>
            <span>{p.nome}</span>
            <Situacao tipo={ponto(p.v).tipo}>{ponto(p.v).texto}</Situacao>
          </li>
        ))}
      </ul>
      {local && <p className="nota">{LEITURA_LOCAL}</p>}
    </>
  );
}

function Conteudo({ id }: { id: FonteId }) {
  switch (id) {
    case "emails-cliente-a":
      return (
        <>
          {EMAILS_CLIENTE_A.map((e, i) => (
            <CartaEmail key={e.id} email={e} ordem={i + 1} total={EMAILS_CLIENTE_A.length} />
          ))}
          <p className="nota">
            Prazo de envio da planilha: {dataComDia(PLANILHAS.a.prazo)}, às {hora(PLANILHAS.a.prazo)}. Os dois e-mails pedem a planilha e reforçam o prazo. Nenhum deles explica as
            consequências de um eventual atraso no envio.
          </p>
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
          <p className="nota">
            O João escreveu por iniciativa própria, depois do treinamento presencial de {dataCurta(TREINAMENTO_PRESENCIAL)} e antes da primeira medição de adoção. O {AGENTE}{" "}
            não havia sugerido essa ação.
          </p>
          <div className="conversa-email" aria-label="Conversa por e-mail entre João e Bruno">
            {EMAILS_ADOCAO.map((e, i) => (
              <CartaEmail key={e.id} email={e} ordem={i + 1} total={EMAILS_ADOCAO.length} resposta={i > 0} />
            ))}
          </div>
        </>
      );
    case "uso-cliente-b":
      return <Uso />;
    case "email-cliente-b-enviado":
      return <EmailEnviado />;
  }
}

export function GavetaFontes() {
  const { fonte, fecharFonte } = useApp();
  const meta = fonte ? FONTES[fonte] : null;
  return (
    <Gaveta aberta={!!fonte} aoFechar={fecharFonte} titulo={meta?.titulo ?? ""} sobretitulo={meta?.sistema}>
      {meta?.ficticia && <p className="aviso-ficticio">{meta.ficticia}</p>}
      {fonte && <Conteudo id={fonte} />}
    </Gaveta>
  );
}
