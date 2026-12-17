import {
  createPresignedDownloadUrl,
  deleteObject,
  getFotosBucket,
} from "../../libs/s3";
import { IAnexoReferencia } from "../../types/anexos";

const DOWNLOAD_URL_EXPIRA_EM_SEGUNDOS = 60 * 60;

export type ComUrl<T> = T & { url?: string };

export type ComAnexosUrl<T> = Omit<T, "anexos"> & {
  anexos: ComUrl<IAnexoReferencia>[];
};

export const urlDeLeitura = async (
  key?: string,
): Promise<string | undefined> =>
  key && getFotosBucket()
    ? createPresignedDownloadUrl({
        key,
        expiresIn: DOWNLOAD_URL_EXPIRA_EM_SEGUNDOS,
      })
    : undefined;

export const withUrls = <T extends { key: string }>(
  arquivos: T[] = [],
): Promise<ComUrl<T>[]> =>
  Promise.all(
    arquivos.map(async (arquivo) => ({
      ...arquivo,
      url: await urlDeLeitura(arquivo.key),
    })),
  );

export const withAnexosUrl = async <T extends { anexos: IAnexoReferencia[] }>(
  registro: T,
): Promise<ComAnexosUrl<T>> => ({
  ...registro,
  anexos: await withUrls(registro.anexos),
});

export const removerArquivo = async (key?: string): Promise<void> => {
  if (!key || !getFotosBucket()) return;

  try {
    await deleteObject(key);
  } catch (error) {
    console.error("falha ao remover arquivo do S3", { key, error });
  }
};

export const removerArquivos = async (
  arquivos: { key: string }[] = [],
): Promise<void> => {
  await Promise.all(arquivos.map(({ key }) => removerArquivo(key)));
};
