import { PlanoAulaRepository } from "../../repositories/planoAula.repository";
import { IUsuario } from "../../types/usuarios";
import { loadPlanoAulaAcessivel } from "./loadPlanoAula";

export const removePlanoAulaService = async (
  requester: IUsuario,
  planoAulaId: string,
): Promise<void> => {
  await loadPlanoAulaAcessivel(requester, planoAulaId);
  await PlanoAulaRepository.deleteOne({ _id: planoAulaId });
};
