import { IUpdateAgendaPayload } from "../../types/agendas";

export const registroDaAgenda = (
  payload: IUpdateAgendaPayload,
  valorAusente: null | undefined,
) => ({
  alimentacao: payload.alimentacao ?? [],
  sono: payload.sono ?? [],
  atividades: payload.atividades ?? [],
  humor: payload.humor ?? valorAusente,
  higiene: payload.higiene ?? valorAusente,
  medicacoesAdministradas: payload.medicacoesAdministradas ?? [],
  intercorrencias: (payload.intercorrencias ?? []).map((item) => ({
    ...item,
    notificado: item.notificado ?? false,
  })),
  observacoes: payload.observacoes ?? valorAusente,
  tarefaCasa: payload.tarefaCasa ?? valorAusente,
  presenca: payload.presenca ?? valorAusente,
  anexos: payload.anexos ?? [],
});
