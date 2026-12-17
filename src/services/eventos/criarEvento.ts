import { EventoRepository } from "../../repositories/evento.repository";
import { ICreateEventoPayload, IEvento } from "../../types/eventos";
import { IUsuario } from "../../types/usuarios";
import { httpError, STATUS_CODE } from "../../utils/errors";
import { loadTurmaAcessivel } from "../shared/turmaAccess";

export const criarEventoService = async (
  requester: IUsuario,
  payload: ICreateEventoPayload,
): Promise<IEvento> => {
  if (requester.papel === "professor" && !payload.turmaId) {
    throw httpError(
      STATUS_CODE.FORBIDDEN,
      "FORBIDDEN",
      "Professor só cria evento vinculado a uma turma.",
    );
  }

  if (payload.turmaId) {
    await loadTurmaAcessivel(requester, payload.turmaId, "TURMA_NOT_FOUND");
  }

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
