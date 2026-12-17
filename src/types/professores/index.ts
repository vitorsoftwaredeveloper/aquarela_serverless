import { IFotoUpload } from "../shared/foto";

export interface IProfessor {
  _id: string;
  usuarioId: string;
  nome: string;
  cpf: string;
  telefone: string;
  email: string;
  formacao?: string;
  foto?: string;
  fotoUrl?: string;
  createdAt?: Date;
  updatedAt?: Date;
  turmas?: { _id: string; nome: string }[];
}

export interface ICreateProfessorPayload {
  nome: string;
  cpf: string;
  telefone: string;
  email: string;
  formacao?: string;
  foto?: IFotoUpload;
}

export interface IProfessorCriado extends IProfessor {
  senhaTemporaria: string;
}

export type IUpdateProfessorPayload = Partial<
  Omit<ICreateProfessorPayload, "cpf">
>;
