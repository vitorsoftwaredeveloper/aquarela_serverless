import { EventoRepository } from "../../repositories/evento.repository";
import { IUpdateEventoPayload } from "../../types/eventos";
import { IUsuario } from "../../types/usuarios";
import {
  assertDestinoDoEvento,
  loadEventoGerenciavel,
} from "../shared/eventoAccess";
import { buscarEventoComFotos, IEventoComFotosUrl } from "./eventoComFotos";

export const atualizarEventoService = async (
  requester: IUsuario,
  eventoId: string,
  payload: IUpdateEventoPayload,
): Promise<IEventoComFotosUrl> => {
  await loadEventoGerenciavel(requester, eventoId);
  if (payload.turmaId !== undefined) {
    await assertDestinoDoEvento(requester, payload.turmaId);
  }

  await EventoRepository.updateOne(
    { _id: eventoId },
    {
      $set: {
        ...payload,
        ...(payload.data && { data: new Date(payload.data) }),
      },
    },
  );

  return buscarEventoComFotos(eventoId);
};
