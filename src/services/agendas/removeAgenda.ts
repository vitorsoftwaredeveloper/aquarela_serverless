import { AgendaRepository } from "../../repositories/agenda.repository";
import { IUsuario } from "../../types/usuarios";
import { loadAgendaDoProfessor } from "./buscarAgenda";

export const removeAgendaService = async (
  requester: IUsuario,
  agendaId: string,
): Promise<void> => {
  await loadAgendaDoProfessor(requester, agendaId);
  await AgendaRepository.deleteOne({ _id: agendaId });
};
