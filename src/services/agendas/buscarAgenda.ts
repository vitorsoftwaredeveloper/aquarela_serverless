import { AgendaRepository } from "../../repositories/agenda.repository";
import { IAgendaDiaria } from "../../types/agendas";
import { ICrianca } from "../../types/criancas";
import { IUsuario } from "../../types/usuarios";
import { exigirEncontrado } from "../../utils/errors";
import { loadCriancaDaTurmaDoProfessor } from "../shared/criancaAccess";

export const buscarAgenda = async (agendaId: string): Promise<IAgendaDiaria> =>
  exigirEncontrado(
    await AgendaRepository.findById(agendaId),
    "Registro de agenda não encontrado.",
  );

export const loadAgendaDoProfessor = async (
  requester: IUsuario,
  agendaId: string,
): Promise<{ agenda: IAgendaDiaria; crianca: ICrianca }> => {
  const agenda = await buscarAgenda(agendaId);
  const crianca = await loadCriancaDaTurmaDoProfessor(
    requester,
    agenda.criancaId,
  );
  return { agenda, crianca };
};
