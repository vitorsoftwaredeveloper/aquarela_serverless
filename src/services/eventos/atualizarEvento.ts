import { EventoRepository } from "../../repositories/evento.repository";
import { IUpdateEventoPayload } from "../../types/eventos";
import { IUsuario } from "../../types/usuarios";
import { loadEventoGerenciavel } from "../shared/eventoAccess";
import { loadTurmaAcessivel } from "../shared/turmaAccess";
import { buscarEventoComFotos, IEventoComFotosUrl } from "./eventoComFotos";

export const atualizarEventoService = async (
  requester: IUsuario,
  eventoId: string,
  payload: IUpdateEventoPayload,
): Promise<IEventoComFotosUrl> => {
  await loadEventoGerenciavel(requester, eventoId);
  if (payload.turmaId) {
    await loadTurmaAcessivel(requester, payload.turmaId, "TURMA_NOT_FOUND");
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
