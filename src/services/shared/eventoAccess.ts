import { EventoRepository } from "../../repositories/evento.repository";
import { isGestao } from "../../types/auth";
import { IEvento } from "../../types/eventos";
import { IUsuario } from "../../types/usuarios";
import { exigirEncontrado, httpError, STATUS_CODE } from "../../utils/errors";
import { assertProfessorDaTurma } from "./turmaAccess";

export const buscarEvento = async (eventoId: string): Promise<IEvento> =>
  exigirEncontrado(
    await EventoRepository.findById(eventoId),
    "Evento não encontrado.",
  );

export const loadEventoGerenciavel = async (
  requester: IUsuario,
  eventoId: string,
): Promise<IEvento> => {
  const evento = await buscarEvento(eventoId);
  if (isGestao(requester.papel)) return evento;

  if (requester.papel !== "professor") {
    throw httpError(
      STATUS_CODE.FORBIDDEN,
      "FORBIDDEN",
      "Acesso permitido apenas à administração e professores.",
    );
  }

  if (!evento.turmaId) {
    throw httpError(
      STATUS_CODE.FORBIDDEN,
      "FORBIDDEN",
      "Apenas a administração gerencia eventos da escola inteira.",
    );
  }

  await assertProfessorDaTurma(requester, evento.turmaId);
  return evento;
};
