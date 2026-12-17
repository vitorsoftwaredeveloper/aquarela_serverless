export const STATUS_PAGAMENTO = ["pendente", "pago", "expirado", "falhou"] as const;
export type StatusPagamento = (typeof STATUS_PAGAMENTO)[number];
export const METODOS_PAGAMENTO = ["pix", "dinheiro"] as const;
export type MetodoPagamento = (typeof METODOS_PAGAMENTO)[number];
export const PROVEDORES_PAGAMENTO = ["mercadopago", "manual"] as const;
export type ProvedorPagamento = (typeof PROVEDORES_PAGAMENTO)[number];

export interface IPagamento {
  _id: string;
  mensalidadeId: string;
  criancaId: string;
  metodo: MetodoPagamento;
  provedor: ProvedorPagamento;
  txid: string;
  providerPaymentId?: string;
  valor: number;
  status: StatusPagamento;
  pixCopiaECola?: string;
  qrBase64?: string;
  recebidoPor?: string;
  pagoEm?: Date;
  tentativasReconciliacao?: number;
  ultimaConsultaProvedorEm?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ICreatePagamentoPayload {
  mensalidadeId: string;
}

export interface ICreatePagamentoManualPayload {
  mensalidadeId: string;
  valor: number;
}
