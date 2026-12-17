import { PlanoAulaRepository } from "../../repositories/planoAula.repository";
import { IPlanoAula, IUpdatePlanoAulaPayload } from "../../types/planosAula";
import { IUsuario } from "../../types/usuarios";
import { loadTurmaAcessivel } from "../shared/turmaAccess";
import { buscarPlanoAula, loadPlanoAulaAcessivel } from "./loadPlanoAula";

export const updatePlanoAulaService = async (
  requester: IUsuario,
  planoAulaId: string,
  payload: IUpdatePlanoAulaPayload,
): Promise<IPlanoAula> => {
  const plano = await loadPlanoAulaAcessivel(requester, planoAulaId);

  if (payload.turmaId && payload.turmaId !== String(plano.turmaId)) {
    await loadTurmaAcessivel(requester, payload.turmaId);
  }

  await PlanoAulaRepository.updateOne({ _id: planoAulaId }, { $set: payload });

  return buscarPlanoAula(planoAulaId);
};
