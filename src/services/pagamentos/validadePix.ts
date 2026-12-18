import { VALIDADE_PIX_MINUTOS } from "../../libs/mercadopago";
import { IPagamento } from "../../types/pagamentos";

const FOLGA_MINUTOS = 10;

export const inicioDasCobrancasValidas = (agora: Date): Date =>
  new Date(agora.getTime() - (VALIDADE_PIX_MINUTOS + FOLGA_MINUTOS) * 60_000);

export const cobrancaPixVencida = (
  pagamento: Pick<IPagamento, "createdAt">,
  agora: Date,
): boolean =>
  !pagamento.createdAt ||
  new Date(pagamento.createdAt) <= inicioDasCobrancasValidas(agora);
