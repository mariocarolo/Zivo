"use client";

import { dataComDia, dataCurta, diasUteisEntre, hora, pct } from "@/lib/datas";
import { aceite, prazos } from "@/lib/kpi";
import {
  EMAILS_AURORA,
  EMAILS_BOSSA_RELATORIO,
  EMAILS_BOSSA_USO,
  FILA_ENGENHARIA,
  FONTES,
  HABILITADOS_BOSSA,
  JANELAS_USO,
  NIVEL_ROTULO,
  O_QUE_E_TESTAR,
  PESSOAS,
  PLANILHAS,
  TREINAMENTOS,
  MARCOS,
  type Cliente,
  type FonteId,
} from "@/lib/records";
import { ORIGEM_DO_REGISTRO, fatosAurora, resumoParaMaria } from "@/lib/fatos";
import { evidenciaDecisiva, momento } from "@/lib/sessao";
import { CartaEmail, Gaveta, Situacao } from "./base";
import { useApp } from "./contexto";

function Cronograma({ cliente }: { cliente: Cliente }) {
  const { hoje } = useApp();
  const marcos = MARCOS.filter((m) => m.cliente === cliente);
  const p = PLANILHAS[cliente];
  const feito = (data: string) => data.slice(0, 10) <= hoje;
  const vencidos = prazos(hoje).porCliente[cliente];
  return (
    <>
      <p className="nota">{O_QUE_E_TESTAR}</p>
      <h3>Marcos combinados com o cliente</h3>
      <div className="tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th scope="col">Marco</th>
              <th scope="col">Combinado</th>
              <th scope="col">Realizado</th>
              <th scope="col">Situação</th>
            </tr>
          </thead>
          <tbody>
            {marcos.map((m) => {
              const ok = feito(m.realizado);
              const naData = m.realizado <= m.combinado;
              return (
                <tr key={m.id}>
                  <th scope="row">{m.nome}</th>
                  <td data-rotulo="Combinado">{dataCurta(m.combinado)}</td>
                  <td data-rotulo="Realizado">{ok ? dataCurta(m.realizado) : "ainda não aconteceu"}</td>
                  <td>
                    {!ok ? (
                      <Situacao tipo="neutro">Previsto</Situacao>
                    ) : naData ? (
                      <Situacao tipo="ok">Na data</Situacao>
                    ) : (
                      <Situacao tipo="atencao">{diasUteisEntre(m.combinado, m.realizado)} dias úteis depois</Situacao>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {vencidos && (
        <p className="nota">
          Até {dataCurta(hoje)}: {vencidos.num} de {vencidos.den} marcos vencidos concluídos na data combinada.
        </p>
      )}
      {marcos.filter((m) => m.remarcacao && feito(m.realizado)).map((m) => (
        <p key={m.id} className="nota">
          <strong>Motivo da remarcação do teste:</strong> {m.remarcacao!.motivo}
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
            combinado para {dataComDia(p.testeCombinado)}
            {feito(p.testeRealizado) ? (p.testeRealizado === p.testeCombinado ? "; aconteceu na data" : `; aconteceu na ${dataComDia(p.testeRealizado)}`) : ""}
          </dd>
        </div>
      </dl>
    </>
  );
}

function Entregas({ cliente }: { cliente: Cliente }) {
  const { hoje } = useApp();
  const lista = aceite(hoje).entregas.filter((e) => e.cliente === cliente);
  if (!lista.length) return <p className="nota">Nenhuma entrega da {cliente === "aurora" ? "Aurora" : "Bossa"} foi revisada até {dataCurta(hoje)}.</p>;
  return (
    <>
      <p className="nota">Entrega é o que o cliente confere e aceita, como um relatório ou um roteiro de teste.</p>
      <ul className="lista-registros">
        {lista.map((e) => (
          <li key={e.id}>
            <p className="registro-titulo">
              {e.nome}
              {e.aceitaNaPrimeira ? <Situacao tipo="ok">Aceita na primeira revisão</Situacao> : <Situacao tipo="atencao">Devolvida na primeira revisão</Situacao>}
            </p>
            <p className="registro-meta">Revisada pelo cliente em {dataCurta(e.revisao)}</p>
            {e.devolucao && (
              <div className="devolucao">
                <p>
                  <strong>Motivo da devolução:</strong> {e.devolucao.motivo}
                </p>
                <p>
                  <strong>Requisito original</strong> ({e.devolucao.origemRequisito}):
                </p>
                <blockquote>{e.devolucao.requisitoOriginal}</blockquote>
                <p>O centro de custo já estava no requisito combinado. Não foi um pedido novo do cliente. Aceita em {dataCurta(e.devolucao.aceitaEm)}, depois da correção.</p>
              </div>
            )}
          </li>
        ))}
      </ul>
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
        Conta quem enviou pelo menos um pedido de compra real pelo sistema. Fazer login ou participar de treinamento não conta. Base: {HABILITADOS_BOSSA} pessoas
        habilitadas na Bossa.
      </p>
      {fechadas.map((j, i) => (
        <section key={j.id}>
          <h3>
            {i + 1}ª medição: {dataCurta(j.inicio)} a {dataCurta(j.fim)}
          </h3>
          <p className="numero-destaque">
            {j.enviaramPedido} de {HABILITADOS_BOSSA} enviaram um pedido de compra <span>({pct(j.enviaramPedido, HABILITADOS_BOSSA)})</span>
          </p>
          <p className="nota">
            {j.fizeramLogin} de {HABILITADOS_BOSSA} fizeram login no período. Login não entra na conta.
          </p>
          <div className="tabela-rolagem">
            <table className="tabela">
              <thead>
                <tr>
                  <th scope="col">Área</th>
                  <th scope="col">Habilitadas</th>
                  <th scope="col">Enviaram pedido</th>
                </tr>
              </thead>
              <tbody>
                {j.porArea.map((a) => (
                  <tr key={a.area}>
                    <th scope="row">{a.area}</th>
                    <td data-rotulo="Habilitadas">{a.habilitados}</td>
                    <td data-rotulo="Enviaram pedido">
                      {a.enviaram} de {a.habilitados}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      {fechadas.length > 1 && (
        <p className="nota">
          Entre as duas medições houve a segunda turma de treinamento, em 20/10. O aumento veio depois dela. A exportação não mostra quanto do aumento se deve ao
          treinamento.
        </p>
      )}
    </>
  );
}

function Conteudo({ id }: { id: FonteId }) {
  const { s } = useApp();
  switch (id) {
    case "emails-aurora":
      return (
        <>
          <p className="nota">Somente leitura. São os três e-mails que o agente leu antes de falar com o João.</p>
          {EMAILS_AURORA.map((e, i) => (
            <CartaEmail key={e.id} email={e} ordem={i + 1} total={EMAILS_AURORA.length} />
          ))}
          <p className="nota">Prazo combinado para a planilha: quinta, 27/08, às 12h. Só o terceiro e-mail explica o que dependia do prazo, e ele foi enviado às 14h05.</p>
        </>
      );
    case "cronograma-aurora":
      return <Cronograma cliente="aurora" />;
    case "cronograma-bossa":
      return <Cronograma cliente="bossa" />;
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
    case "entregas-aurora":
      return <Entregas cliente="aurora" />;
    case "entregas-bossa":
      return <Entregas cliente="bossa" />;
    case "emails-bossa-relatorio":
      return (
        <>
          {EMAILS_BOSSA_RELATORIO.map((e, i) => (
            <CartaEmail key={e.id} email={e} ordem={i + 1} total={EMAILS_BOSSA_RELATORIO.length} />
          ))}
        </>
      );
    case "emails-bossa-uso":
      return (
        <>
          <p className="nota">O João escreveu antes de a primeira medição fechar, em 16/10, e sem aviso do agente.</p>
          {EMAILS_BOSSA_USO.map((e, i) => (
            <CartaEmail key={e.id} email={e} ordem={i + 1} total={EMAILS_BOSSA_USO.length} />
          ))}
        </>
      );
    case "convite-treinamento": {
      const t = TREINAMENTOS.segundo;
      return (
        <>
          <dl className="fatos">
            <div>
              <dt>Evento</dt>
              <dd>{t.titulo}</dd>
            </div>
            <div>
              <dt>Quando</dt>
              <dd>
                {dataComDia(t.quando)}, das {hora(t.quando)} às {hora(t.fim)}
              </dd>
            </div>
            <div>
              <dt>Organizador</dt>
              <dd>{t.organizador}</dd>
            </div>
            <div>
              <dt>Convite enviado</dt>
              <dd>
                {dataComDia(t.enviadoEm)}, às {hora(t.enviadoEm)}
              </dd>
            </div>
            <div>
              <dt>Convidados</dt>
              <dd>{t.convidados} pessoas de Operações, Comercial e outras áreas que não participaram em 30/09</dd>
            </div>
            {momento(s) >= 6 && (
              <div>
                <dt>Presença</dt>
                <dd>
                  {t.presentes} de {t.convidados} convidados
                </dd>
              </div>
            )}
          </dl>
          <p className="email-corpo">{t.descricao}</p>
          <p className="nota">
            Primeira turma: {dataCurta(TREINAMENTOS.primeiro.quando)}, com {TREINAMENTOS.primeiro.presentes} das {TREINAMENTOS.primeiro.habilitados} pessoas habilitadas.
          </p>
        </>
      );
    }
    case "uso-bossa":
      return <Uso />;
    case "rh-joao":
      return (
        <dl className="fatos">
          <div>
            <dt>Cargo</dt>
            <dd>{PESSOAS.joao.cargo}</dd>
          </div>
          {s.persona !== "joao" && (
            <div>
              <dt>Nível</dt>
              <dd>{NIVEL_ROTULO[PESSOAS.joao.nivel]}</dd>
            </div>
          )}
          <div>
            <dt>Gestora</dt>
            <dd>
              {PESSOAS.maria.nome}, {PESSOAS.maria.cargo} ({PESSOAS.maria.diretos} pessoas na equipe)
            </dd>
          </div>
          <div>
            <dt>Na ABC desde</dt>
            <dd>{dataCurta(PESSOAS.joao.desde)}/2024</dd>
          </div>
        </dl>
      );
    case "email-bossa-enviado": {
      const env = s.rascunho.enviado;
      if (!env) return <p className="nota">Nenhum e-mail ao Bruno foi enviado nesta sessão.</p>;
      return (
        <>
          <p className="nota">Envio simulado. Nenhum e-mail real saiu desta demonstração.</p>
          <CartaEmail
            email={{ id: "bossa-enviado", de: "João · ABC Software", para: "Bruno · Compras da Bossa", quando: "2026-09-14T10:20", assunto: env.assunto, corpo: env.corpo }}
          />
        </>
      );
    }
    case "evidencia-anexada": {
      // A gestão e a liderança nunca veem o arquivo, a citação nem o texto da conversa pessoal: só o resumo.
      if (s.persona !== "joao") {
        return (
          <>
            <p className="nota">{ORIGEM_DO_REGISTRO}</p>
            <h3>Resumo do registro</h3>
            <blockquote>{resumoParaMaria(fatosAurora(s))}</blockquote>
            <p className="nota">O arquivo original e o conteúdo da conversa ficam só com o João. Este resumo é o texto que ele viu antes de o relatório chegar a você.</p>
          </>
        );
      }
      const e = evidenciaDecisiva(s);
      if (!e) return <p className="nota">Nenhum registro anexado mudou a leitura do caso.</p>;
      return (
        <>
          <p className="nota">Registro que você anexou na conversa privada com o agente. A Maria não vê este arquivo nem o trecho abaixo; ela lê só o resumo.</p>
          {e.miniatura && <img className="anexo-imagem" src={e.miniatura} alt={`Miniatura do registro anexado: ${e.nome}`} />}
          <h3>Trecho citado pelo modelo</h3>
          <blockquote>{e.resposta.analise.trecho || "Sem trecho citado."}</blockquote>
          <dl className="fatos">
            <div>
              <dt>Quando foi enviado</dt>
              <dd>{e.resposta.analise.momento_detalhe}</dd>
            </div>
            <div>
              <dt>O que mostra</dt>
              <dd>{e.resposta.analise.comprova}</dd>
            </div>
            <div>
              <dt>O que não mostra</dt>
              <dd>{e.resposta.analise.nao_comprova}</dd>
            </div>
          </dl>
          <h3>O que a Maria lê</h3>
          <blockquote>{resumoParaMaria(fatosAurora(s))}</blockquote>
        </>
      );
    }
  }
}

export function GavetaFontes() {
  const { s, fonte, fecharFonte } = useApp();
  const base = fonte ? FONTES[fonte] : null;
  const meta = base && fonte === "evidencia-anexada" && s.persona !== "joao" ? { ...base, titulo: "Resumo do registro enviado pelo João" } : base;
  return (
    <Gaveta aberta={!!fonte} aoFechar={fecharFonte} titulo={meta?.titulo ?? ""} sobretitulo={meta?.sistema}>
      {meta?.ficticia && <p className="aviso-ficticio">{meta.ficticia}</p>}
      {fonte && <Conteudo id={fonte} />}
    </Gaveta>
  );
}
