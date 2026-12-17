export const STATUS_MENSALIDADE = ["aberto", "pago", "atrasado", "cancelado"] as const;
export type StatusMensalidade = (typeof STATUS_MENSALIDADE)[number];

export const STATUS_EM_ABERTO: StatusMensalidade[] = ["aberto", "atrasado"];

export const GATILHOS_COBRANCA = ["dia05", "dia20", "manual"] as const;
export type GatilhoCobranca = (typeof GATILHOS_COBRANCA)[number];

export interface ICobranca {
  enviadaEm: Date;
  canal: "push";
  gatilho: GatilhoCobranca;
}

export interface IMensalidade {
  _id: string;
  criancaId: string;
  ano: number;
  mes: number;
  valor: number;
  vencimento: Date;
  status: StatusMensalidade;
  pagamentoId?: string;
  inadimplenteDesde?: Date;
  cobrancas?: ICobranca[];
  createdAt?: Date;
  updatedAt?: Date;
}
