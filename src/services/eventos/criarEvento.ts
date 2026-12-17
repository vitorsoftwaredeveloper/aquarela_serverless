import { EventoRepository } from "../../repositories/evento.repository";
import { ICreateEventoPayload, IEvento } from "../../types/eventos";
import { IUsuario } from "../../types/usuarios";
import { assertDestinoDoEvento } from "../shared/eventoAccess";

export const criarEventoService = async (
  requester: IUsuario,
  payload: ICreateEventoPayload,
): Promise<IEvento> => {
  await assertDestinoDoEvento(requester, payload.turmaId);

  return EventoRepository.insertOne({
    titulo: payload.titulo,
    descricao: payload.descricao,
    data: new Date(payload.data),
    turmaId: payload.turmaId,
    autorId: requester._id,
    fotos: [],
    publicado: false,
  });
};
