import { IProfessor } from "../../types/professores";
import { IUsuario } from "../../types/usuarios";
import { withFotoUrl } from "../shared/fotoUpload";
import { assertDonoDoProfessor } from "../shared/professorAccess";
import { buscarProfessor } from "../shared/professorCadastro";

export const getProfessorByIdService = async (
  requester: IUsuario,
  professorId: string,
): Promise<IProfessor> => {
  const professor = await buscarProfessor(professorId);
  if (requester.papel === "professor") {
    assertDonoDoProfessor(professor, requester);
  }

  return withFotoUrl(professor);
};
