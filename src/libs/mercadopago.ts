import { MercadoPagoConfig, Payment } from "mercadopago";
import { randomUUID } from "crypto";
import { readSecret } from "./secret";

export const resolveMercadoPagoWebhookSecret = (): Promise<string> =>
  readSecret("MERCADOPAGO_WEBHOOK_SECRET");

let config: MercadoPagoConfig | null = null;

const getConfig = async (): Promise<MercadoPagoConfig> => {
  if (!config) {
    const accessToken = await readSecret("MERCADOPAGO_ACCESS_TOKEN");
    config = new MercadoPagoConfig({ accessToken });
  }
  return config;
};

export const VALIDADE_PIX_MINUTOS = 60;

const FUSO_BRASIL = "-03:00";

const expiracaoNoFusoBrasil = (agora: Date): string => {
  const limite = new Date(agora.getTime() + VALIDADE_PIX_MINUTOS * 60_000);
  const local = new Date(limite.getTime() - 3 * 60 * 60_000);
  return `${local.toISOString().slice(0, 23)}${FUSO_BRASIL}`;
};

export interface ICobrancaPix {
  providerPaymentId: string;
  pixCopiaECola: string;
  qrBase64: string;
}

export const criarCobrancaPix = async (params: {
  valor: number;
  descricao: string;
  payerEmail: string;
  mensalidadeId: string;
}): Promise<ICobrancaPix> => {
  const mpConfig = await getConfig();
  const payment = new Payment(mpConfig);

  const result = await payment.create({
    body: {
      transaction_amount: params.valor,
      description: params.descricao,
      payment_method_id: "pix",
      payer: { email: params.payerEmail },
      external_reference: params.mensalidadeId,
      date_of_expiration: expiracaoNoFusoBrasil(new Date()),
    },
    requestOptions: { idempotencyKey: randomUUID() },
  });

  const transactionData = result.point_of_interaction?.transaction_data;
  if (!result.id || !transactionData?.qr_code) {
    throw new Error("Falha ao gerar cobrança PIX no MercadoPago.");
  }

  return {
    providerPaymentId: String(result.id),
    pixCopiaECola: transactionData.qr_code,
    qrBase64: transactionData.qr_code_base64 ?? "",
  };
};

export interface IPagamentoMercadoPago {
  status?: string;
  mensalidadeId?: string;
  valor?: number;
}

/**
 * Sempre busca o pagamento na API do MercadoPago em vez de confiar no corpo
 * do webhook — recomendação oficial de segurança (o body da notificação não
 * é autenticado, só o header `x-signature`).
 */
export const buscarPagamento = async (
  providerPaymentId: string,
): Promise<IPagamentoMercadoPago> => {
  const mpConfig = await getConfig();
  const payment = new Payment(mpConfig);

  const result = await payment.get({ id: providerPaymentId });

  return {
    status: result.status,
    mensalidadeId: result.external_reference ?? undefined,
    valor: result.transaction_amount ?? undefined,
  };
};
