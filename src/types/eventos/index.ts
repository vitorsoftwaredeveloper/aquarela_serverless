import { IAnexoReferencia } from "../anexos";

export const MAX_FOTOS_POR_EVENTO = 50;

export interface IFotoEvento extends IAnexoReferencia {
  legenda?: string;
  ordem: number;
  enviadoPor: string;
  enviadoEm: Date;
}

export interface IEvento {
  _id: string;
  titulo: string;
  descricao?: string;
  data: Date;
  turmaId?: string | null;
  autorId: string;
  fotos: IFotoEvento[];
  publicado: boolean;
  publicadoEm?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ICreateEventoPayload {
  titulo: string;
  descricao?: string;
  data: string;
  turmaId?: string | null;
}

export type IUpdateEventoPayload = Partial<ICreateEventoPayload>;

export interface IFotoDeclarada extends IAnexoReferencia {
  legenda?: string;
}

export interface IAdicionarFotosPayload {
  fotos: IFotoDeclarada[];
}

export interface IFotoAtualizacao {
  key: string;
  legenda?: string;
  ordem: number;
}

export interface IAtualizarFotosPayload {
  fotos: IFotoAtualizacao[];
}

export interface IListEventosFilters {
  turmaId?: string;
  ano?: number;
}
