import { AgendaRepository } from "../../repositories/agenda.repository";
import { ICreateAgendaPayload, IAgendaDiaria } from "../../types/agendas";
import { IUsuario } from "../../types/usuarios";
import { httpError, isDuplicateKeyError, STATUS_CODE } from "../../utils/errors";
import { validarAnexosVinculados } from "../anexos/validarAnexoVinculado";
import { loadCriancaDaTurmaDoProfessor } from "../shared/criancaAccess";
import { resolveProfessorId } from "../shared/requester";
import { registroDaAgenda } from "./registroDaAgenda";

export const createAgendaService = async (
  requester: IUsuario,
  payload: ICreateAgendaPayload,
): Promise<IAgendaDiaria> => {
  const crianca = await loadCriancaDaTurmaDoProfessor(
    requester,
    payload.criancaId,
  );
  const professorId = await resolveProfessorId(requester);

  await validarAnexosVinculados("agenda", payload.anexos);

  try {
    return await AgendaRepository.insertOne({
      ...registroDaAgenda(payload, undefined),
      criancaId: payload.criancaId,
      turmaId: crianca.turmaId,
      data: new Date(payload.data),
      registradoPor: professorId,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw httpError(
        STATUS_CODE.CONFLICT,
        "AGENDA_JA_EXISTE",
        "Já existe um registro de agenda para esta criança nesta data.",
      );
    }
    throw error;
  }
};
