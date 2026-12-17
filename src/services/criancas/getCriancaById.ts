import { ICrianca } from "../../types/criancas";
import { IUsuario } from "../../types/usuarios";
import {
  assertResponsavelDaCrianca,
  buscarCrianca,
} from "../shared/criancaAccess";
import { withFotoUrl } from "../shared/fotoUpload";
import { assertProfessorDaTurma } from "../shared/turmaAccess";

export const getCriancaByIdService = async (
  requester: IUsuario,
  criancaId: string,
): Promise<ICrianca> => {
  const crianca = await buscarCrianca(criancaId);

  if (requester.papel === "professor") {
    await assertProfessorDaTurma(requester, crianca.turmaId);
  }
  if (requester.papel === "responsavel") {
    assertResponsavelDaCrianca(requester, crianca);
  }

  return withFotoUrl(crianca);
};
