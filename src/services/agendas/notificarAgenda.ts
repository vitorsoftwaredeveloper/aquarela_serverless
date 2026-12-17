import { IAgendaDiaria } from "../../types/agendas";
import { ICrianca } from "../../types/criancas";
import { enviarNotificacao } from "../notificacoes/enviarNotificacao";
import { usuarioIdsVinculados } from "../shared/destinatarios";

export const notificarAgenda = (
  agenda: IAgendaDiaria,
  crianca: ICrianca,
  situacao: "já está disponível" | "foi atualizada",
): Promise<void> =>
  enviarNotificacao(usuarioIdsVinculados(crianca.responsaveis), {
    titulo: "Aquarela Kids",
    corpo: `A agenda de hoje de ${crianca.nome} ${situacao}`,
    dados: {
      criancaId: String(agenda.criancaId),
      agendaId: String(agenda._id),
      url: `/agenda/${agenda.criancaId}`,
    },
  });
