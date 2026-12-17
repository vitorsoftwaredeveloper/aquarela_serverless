import { Role } from "../auth";

export interface IUsuario {
  _id: string;
  cognitoSub: string;
  nome: string;
  email: string;
  papel: Role;
  telefone?: string;
  criancasVinculadas?: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ICreateUsuarioPayload {
  nome: string;
  email: string;
  papel: Role;
  telefone?: string;
}

export interface ICreateUsuarioResult extends IUsuario {
  senhaTemporaria: string;
}

export type IUpdateUsuarioPayload = Partial<
  Omit<ICreateUsuarioPayload, "email">
>;

export interface IRedefinirSenhaPayload {
  novaSenha: string;
}

export const CONTEXTOS_EMAIL = ["professor", "usuario", "responsavel"] as const;
export type ContextoEmail = (typeof CONTEXTOS_EMAIL)[number];

export type StatusEmail = "LIVRE" | "RESPONSAVEL_EXISTENTE" | "EM_USO";

export interface IVerificarEmailPayload {
  email: string;
  contexto: ContextoEmail;
}

export interface IVerificacaoEmail {
  status: StatusEmail;
  papel?: Role;
  nome?: string;
}
