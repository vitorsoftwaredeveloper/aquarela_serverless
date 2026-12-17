import { EventoRepository } from "../../repositories/evento.repository";
import {
  IAdicionarFotosPayload,
  IFotoEvento,
  MAX_FOTOS_POR_EVENTO,
} from "../../types/eventos";
import { IUsuario } from "../../types/usuarios";
import { httpError, STATUS_CODE } from "../../utils/errors";
import { validarAnexosVinculados } from "../anexos/validarAnexoVinculado";
import { loadEventoGerenciavel } from "../shared/eventoAccess";
import { buscarEventoComFotos, IEventoComFotosUrl } from "./eventoComFotos";

export const adicionarFotosService = async (
  requester: IUsuario,
  eventoId: string,
  payload: IAdicionarFotosPayload,
): Promise<IEventoComFotosUrl> => {
  const evento = await loadEventoGerenciavel(requester, eventoId);

  if (evento.fotos.length + payload.fotos.length > MAX_FOTOS_POR_EVENTO) {
    throw httpError(
      STATUS_CODE.UNPROCESSABLE_ENTITY,
      "LIMITE_FOTOS_EXCEDIDO",
      `Evento excede o limite de ${MAX_FOTOS_POR_EVENTO} fotos.`,
    );
  }

  await validarAnexosVinculados("mural", payload.fotos);

  const agora = new Date();
  const novasFotos: IFotoEvento[] = payload.fotos.map((foto, indice) => ({
    key: foto.key,
    nome: foto.nome,
    contentType: foto.contentType,
    tamanho: foto.tamanho,
    legenda: foto.legenda,
    ordem: evento.fotos.length + indice,
    enviadoPor: requester._id,
    enviadoEm: agora,
  }));

  await EventoRepository.updateOne(
    { _id: eventoId },
    { $push: { fotos: { $each: novasFotos } } },
  );

  return buscarEventoComFotos(eventoId);
};
