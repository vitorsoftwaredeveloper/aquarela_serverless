import { AgendaRepository } from "../../repositories/agenda.repository";
import { IUpdateAgendaPayload, IAgendaDiaria } from "../../types/agendas";
import { IUsuario } from "../../types/usuarios";
import { validarAnexosVinculados } from "../anexos/validarAnexoVinculado";
import { buscarAgenda, loadAgendaDoProfessor } from "./buscarAgenda";
import { registroDaAgenda } from "./registroDaAgenda";

export const updateAgendaService = async (
  requester: IUsuario,
  agendaId: string,
  payload: IUpdateAgendaPayload,
): Promise<IAgendaDiaria> => {
  await loadAgendaDoProfessor(requester, agendaId);

  await validarAnexosVinculados("agenda", payload.anexos);

  await AgendaRepository.updateOne(
    { _id: agendaId },
    { $set: registroDaAgenda(payload, null) },
  );

  return buscarAgenda(agendaId);
};
