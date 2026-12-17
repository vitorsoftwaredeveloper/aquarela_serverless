import { PlanoAulaRepository } from "../../repositories/planoAula.repository";
import { IPlanoAula } from "../../types/planosAula";
import { IUsuario } from "../../types/usuarios";
import { resolveProfessorId } from "../shared/requester";
import { loadTurmaAcessivel } from "../shared/turmaAccess";

interface IListPlanosAulaFilters {
  turmaId?: string;
}

export const listPlanosAulaService = async (
  requester: IUsuario,
  filters: IListPlanosAulaFilters,
): Promise<IPlanoAula[]> => {
  const query: Record<string, unknown> = {};

  if (filters.turmaId) {
    await loadTurmaAcessivel(requester, filters.turmaId);
    query.turmaId = filters.turmaId;
  } else if (requester.papel === "professor") {
    query.professorId = await resolveProfessorId(requester);
  }

  return PlanoAulaRepository.find(query, null, {
    sort: { data: -1 },
  });
};
