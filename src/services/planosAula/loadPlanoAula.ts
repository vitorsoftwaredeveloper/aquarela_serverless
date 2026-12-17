import { PlanoAulaRepository } from "../../repositories/planoAula.repository";
import { IPlanoAula } from "../../types/planosAula";
import { IUsuario } from "../../types/usuarios";
import { exigirEncontrado } from "../../utils/errors";
import { loadTurmaAcessivel } from "../shared/turmaAccess";

export const buscarPlanoAula = async (
  planoAulaId: string,
): Promise<IPlanoAula> =>
  exigirEncontrado(
    await PlanoAulaRepository.findById(planoAulaId),
    "Plano de aula não encontrado.",
  );

export const loadPlanoAulaAcessivel = async (
  requester: IUsuario,
  planoAulaId: string,
): Promise<IPlanoAula> => {
  const plano = await buscarPlanoAula(planoAulaId);
  await loadTurmaAcessivel(requester, plano.turmaId);
  return plano;
};
