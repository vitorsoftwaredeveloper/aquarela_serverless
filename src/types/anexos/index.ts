export const ESCOPOS_ANEXO = ["mensagem", "agenda", "mural"] as const;
export type EscopoAnexo = (typeof ESCOPOS_ANEXO)[number];

export type TipoAnexo =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "application/pdf";

export const EXTENSAO_POR_TIPO: Record<TipoAnexo, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export const MAX_ANEXOS = 5;

export interface ICriarUploadUrlAnexoPayload {
  escopo: EscopoAnexo;
  nome: string;
  contentType: string;
  tamanho: number;
}

export interface ICriarUploadUrlAnexoResponse {
  key: string;
  uploadUrl: string;
  expiraEm: number;
}

export interface IAnexoReferencia {
  key: string;
  nome: string;
  contentType: string;
  tamanho: number;
}
