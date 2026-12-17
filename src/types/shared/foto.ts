import { TipoAnexo } from "../anexos";

export type TipoImagemFoto = Exclude<TipoAnexo, "application/pdf">;

export interface IFotoUpload {
  contentType: TipoImagemFoto;
  base64: string;
}

export const TIPOS_IMAGEM_PERMITIDOS: TipoImagemFoto[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export const TAMANHO_MAXIMO_FOTO_BYTES = 2 * 1024 * 1024;

export const TAMANHO_MAXIMO_FOTO_BASE64 =
  Math.ceil(TAMANHO_MAXIMO_FOTO_BYTES / 3) * 4;
