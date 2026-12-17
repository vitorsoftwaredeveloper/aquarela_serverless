import { randomUUID } from "crypto";
import { putObject } from "../../libs/s3";
import { EXTENSAO_POR_TIPO } from "../../types/anexos";
import {
  IFotoUpload,
  TAMANHO_MAXIMO_FOTO_BYTES,
  TipoImagemFoto,
} from "../../types/shared/foto";
import { httpError, STATUS_CODE } from "../../utils/errors";
import { urlDeLeitura } from "./arquivos";

export type PrefixoFoto = "criancas" | "professores";

/**
 * Confere os bytes iniciais contra o `contentType` declarado. Sem isso, um
 * SVG ou HTML rotulado como `image/jpeg` seria gravado e depois servido com
 * esse Content-Type pelo S3 — o cliente é quem declara, então não dá para
 * confiar nele.
 */
const ASSINATURA_POR_TIPO: Record<TipoImagemFoto, (bytes: Buffer) => boolean> =
  {
    "image/jpeg": (bytes) =>
      bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
    "image/png": (bytes) =>
      bytes
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    "image/webp": (bytes) =>
      bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
      bytes.subarray(8, 12).toString("ascii") === "WEBP",
  };

export const validarFotoBase64 = (foto: IFotoUpload): Buffer => {
  const bytes = Buffer.from(foto.base64, "base64");

  if (bytes.length === 0) {
    throw httpError(
      STATUS_CODE.BAD_REQUEST,
      "FOTO_INVALIDA",
      "Conteúdo da foto vazio ou não é base64 válido.",
    );
  }

  if (bytes.length > TAMANHO_MAXIMO_FOTO_BYTES) {
    throw httpError(
      STATUS_CODE.UNPROCESSABLE_ENTITY,
      "FOTO_MUITO_GRANDE",
      `A foto excede o limite de ${TAMANHO_MAXIMO_FOTO_BYTES / (1024 * 1024)}MB. Redimensione antes de enviar.`,
    );
  }

  if (!ASSINATURA_POR_TIPO[foto.contentType](bytes)) {
    throw httpError(
      STATUS_CODE.UNPROCESSABLE_ENTITY,
      "TIPO_IMAGEM_INVALIDO",
      `O conteúdo enviado não é um arquivo ${foto.contentType} válido.`,
    );
  }

  return bytes;
};

export const salvarFotoBase64 = async (
  prefixo: PrefixoFoto,
  entidadeId: string,
  foto: IFotoUpload,
): Promise<string> => {
  const body = validarFotoBase64(foto);
  const key = `${prefixo}/${entidadeId}/${randomUUID()}.${EXTENSAO_POR_TIPO[foto.contentType]}`;
  await putObject({ key, body, contentType: foto.contentType });

  return key;
};

export const withFotoUrl = async <T extends { foto?: string }>(
  entidade: T,
): Promise<T & { fotoUrl?: string }> => {
  const fotoUrl = await urlDeLeitura(entidade.foto);
  return fotoUrl ? { ...entidade, fotoUrl } : entidade;
};

export const withFotoUrls = <T extends { foto?: string }>(
  entidades: T[],
): Promise<(T & { fotoUrl?: string })[]> =>
  Promise.all(entidades.map(withFotoUrl));
