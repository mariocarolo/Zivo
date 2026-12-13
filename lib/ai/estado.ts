import "server-only";

/**
 * Interruptor da revisão ao vivo do e-mail (Evento 4), a única chamada de IA da
 * demonstração. Enquanto o padrão for "inativa", o servidor não chama o modelo:
 * a rota responde que a revisão não está disponível e a interface segue com a
 * sugestão original e com a verificação local do texto enviado. Editar e enviar
 * nunca dependem deste interruptor.
 *
 * Para ligar: defina IA_MODO=ativa no servidor (na Vercel, em Settings >
 * Environment Variables, seguido de um novo deploy).
 */
const MODO_PADRAO: "ativa" | "inativa" = "inativa";

export const iaDesligada = () => (process.env.IA_MODO || MODO_PADRAO).trim().toLowerCase() !== "ativa";
