import { IAnexoReferencia } from "../anexos";

export const REFEICOES = ["cafe", "almoco", "lanche", "janta"] as const;
export type Refeicao = (typeof REFEICOES)[number];
export const ACEITACOES = ["tudo", "parte", "recusou"] as const;
export type Aceitacao = (typeof ACEITACOES)[number];
export const HUMORES = ["feliz", "tranquilo", "neutro", "choroso"] as const;
export type Humor = (typeof HUMORES)[number];
export const TIPOS_INTERCORRENCIA = ["febre", "queda", "doenca", "outro"] as const;
export type TipoIntercorrencia = (typeof TIPOS_INTERCORRENCIA)[number];
export const STATUS_TAREFA_CASA = ["feito", "nao_feito", "incompleto"] as const;
export type StatusTarefaCasa = (typeof STATUS_TAREFA_CASA)[number];
export const STATUS_PRESENCA = ["presente", "falta", "atrasado"] as const;
export type StatusPresenca = (typeof STATUS_PRESENCA)[number];

export interface IAlimentacaoItem {
  refeicao: Refeicao;
  aceitacao: Aceitacao;
  obs?: string;
}

export interface ISonoItem {
  inicio: string;
  fim: string;
}

export interface IHigiene {
  fraldas?: number;
  obs?: string;
}

export interface IMedicacaoAdministrada {
  nome: string;
  dose: string;
  hora: string;
  aplicadaPor: string;
}

export interface IIntercorrencia {
  tipo: TipoIntercorrencia;
  descricao: string;
  hora: string;
  notificado?: boolean;
}

export interface ITarefaCasa {
  status: StatusTarefaCasa;
  observacao?: string;
}

export interface IPresenca {
  status: StatusPresenca;
  horaChegada?: string;
  justificativa?: string;
}

export interface IProfessorResumo {
  _id: string;
  nome: string;
  fotoUrl?: string;
}

export interface IAgendaDiaria {
  _id: string;
  criancaId: string;
  turmaId: string;
  data: Date;
  registradoPor: string;
  professor?: IProfessorResumo;
  alimentacao: IAlimentacaoItem[];
  sono: ISonoItem[];
  atividades: string[];
  humor?: Humor;
  higiene?: IHigiene;
  medicacoesAdministradas: IMedicacaoAdministrada[];
  intercorrencias: IIntercorrencia[];
  observacoes?: string;
  tarefaCasa?: ITarefaCasa;
  presenca?: IPresenca;
  anexos: IAnexoReferencia[];
  enviadaEm?: Date | null;
  ultimoEnvioEm?: Date | null;
  enviosCount?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ICreateAgendaPayload {
  criancaId: string;
  data: string;
  alimentacao?: IAlimentacaoItem[];
  sono?: ISonoItem[];
  atividades?: string[];
  humor?: Humor;
  higiene?: IHigiene;
  medicacoesAdministradas?: IMedicacaoAdministrada[];
  intercorrencias?: IIntercorrencia[];
  observacoes?: string;
  tarefaCasa?: ITarefaCasa;
  presenca?: IPresenca;
  anexos?: IAnexoReferencia[];
}

export type IUpdateAgendaPayload = Partial<
  Omit<ICreateAgendaPayload, "criancaId" | "data">
>;

export interface IFrequenciaAgenda {
  criancaId: string;
  de: string;
  ate: string;
  presente: number;
  falta: number;
  atrasado: number;
  total: number;
}
