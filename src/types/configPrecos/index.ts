export interface IDesconto {
  meses: number;
  percentual: number;
}

export const TIPOS_PLANO = ["integral", "meioPeriodo"] as const;
export type TipoPlano = (typeof TIPOS_PLANO)[number];

export interface IPlano {
  nome: string;
  tipo: TipoPlano;
  valorMensal: number;
  valorDiario?: number;
  descontos?: IDesconto[];
}

export interface IInadimplenciaConfig {
  diasCarencia: number;
}

export interface IConfigPrecos {
  _id: string;
  planos: IPlano[];
  inadimplencia: IInadimplenciaConfig;
  atualizadoPor?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IUpdateConfigPrecosPayload {
  planos: IPlano[];
  inadimplencia: IInadimplenciaConfig;
}
