import { AgendaRepository } from "../../repositories/agenda.repository";
import { IAgendaDiaria } from "../../types/agendas";
import { IUsuario } from "../../types/usuarios";
import { buscarAgenda, loadAgendaDoProfessor } from "./buscarAgenda";
import { notificarAgenda } from "./notificarAgenda";
import { notificarSemFalhar } from "../notificacoes/notificarSemFalhar";

const DEBOUNCE_MS = 10 * 60 * 1000;

export const enviarAgendaService = async (
  requester: IUsuario,
  agendaId: string,
): Promise<IAgendaDiaria & { notificado: boolean; motivo?: "DEBOUNCE" }> => {
  const { agenda, crianca } = await loadAgendaDoProfessor(requester, agendaId);

  const agora = new Date();
  const ultimoEnvio = agenda.ultimoEnvioEm ?? agenda.enviadaEm;
  if (
    ultimoEnvio &&
    agora.getTime() - new Date(ultimoEnvio).getTime() < DEBOUNCE_MS
  ) {
    return { ...agenda, notificado: false, motivo: "DEBOUNCE" };
  }

  const primeiraVez = !agenda.enviadaEm;

  await notificarSemFalhar("agenda", { agendaId: String(agendaId) }, () =>
    notificarAgenda(
      agenda,
      crianca,
      primeiraVez ? "já está disponível" : "foi atualizada",
    ),
  );

  await AgendaRepository.updateOne(
    { _id: agendaId },
    {
      $set: {
        ultimoEnvioEm: agora,
        ...(primeiraVez ? { enviadaEm: agora } : {}),
      },
      $inc: { enviosCount: 1 },
    },
  );

  return { ...(await buscarAgenda(agendaId)), notificado: true };
};
