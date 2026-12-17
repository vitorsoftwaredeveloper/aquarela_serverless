import { IEvento, IFotoEvento } from "../../types/eventos";
import { ComUrl, withUrls } from "../shared/arquivos";
import { buscarEvento } from "../shared/eventoAccess";

export type IEventoComFotosUrl = Omit<IEvento, "fotos"> & {
  fotos: ComUrl<IFotoEvento>[];
};

export const withFotosUrl = async (
  evento: IEvento,
): Promise<IEventoComFotosUrl> => ({
  ...evento,
  fotos: await withUrls(evento.fotos),
});

export const buscarEventoComFotos = async (
  eventoId: string,
): Promise<IEventoComFotosUrl> => withFotosUrl(await buscarEvento(eventoId));
