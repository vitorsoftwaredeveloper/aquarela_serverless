import { isGestao } from "../../types/auth";
import { EventoRepository } from "../../repositories/evento.repository";
import { IListEventosFilters } from "../../types/eventos";
import { IUsuario } from "../../types/usuarios";
import { filtroTurmasVisiveis } from "../shared/turmaAccess";
import { IEventoComFotosUrl, withFotosUrl } from "./eventoComFotos";

export const listEventosService = async (
  requester: IUsuario,
  filters: IListEventosFilters,
): Promise<IEventoComFotosUrl[]> => {
  const query: Record<string, unknown> = isGestao(requester.papel)
    ? {}
    : await filtroTurmasVisiveis(requester);

  if (requester.papel === "responsavel") {
    query.publicado = true;
  }

  if (filters.turmaId) {
    query.turmaId = filters.turmaId;
  }

  if (filters.ano) {
    query.data = {
      $gte: new Date(Date.UTC(filters.ano, 0, 1)),
      $lt: new Date(Date.UTC(filters.ano + 1, 0, 1)),
    };
  }

  const eventos = await EventoRepository.find(query, null, {
    sort: { data: -1 },
  });

  return Promise.all(eventos.map(withFotosUrl));
};
