import { PlanoAulaRepository } from "../../repositories/planoAula.repository";
import { ICreatePlanoAulaPayload, IPlanoAula } from "../../types/planosAula";
import { IUsuario } from "../../types/usuarios";
import { resolveProfessorId } from "../shared/requester";
import { loadTurmaAcessivel } from "../shared/turmaAccess";

export const createPlanoAulaService = async (
  requester: IUsuario,
  payload: ICreatePlanoAulaPayload,
): Promise<IPlanoAula> => {
  const turma = await loadTurmaAcessivel(requester, payload.turmaId);

  const professorId =
    requester.papel === "professor"
      ? await resolveProfessorId(requester)
      : turma.professorIds[0];

  return PlanoAulaRepository.insertOne({
    turmaId: payload.turmaId,
    professorId,
    titulo: payload.titulo,
    descricao: payload.descricao,
    data: payload.data,
    objetivos: payload.objetivos,
    materiais: payload.materiais,
  });
};
