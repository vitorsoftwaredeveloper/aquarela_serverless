export type Role = "admin" | "coordenacao" | "professor" | "responsavel";

export const ROLES: Role[] = ["admin", "coordenacao", "professor", "responsavel"];

export const PAPEIS_GESTAO: Role[] = ["admin", "coordenacao"];

export const isGestao = (papel: Role | undefined): boolean =>
  papel !== undefined && PAPEIS_GESTAO.includes(papel);

export interface AuthClaims {
  sub: string;
  email: string;
  groups: Role[];
  role: Role;
}
