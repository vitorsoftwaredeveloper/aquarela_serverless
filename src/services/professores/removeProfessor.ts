import { ProfessorRepository } from "../../repositories/professor.repository";
import { UsuarioRepository } from "../../repositories/usuario.repository";
import { removeCognitoUser } from "../../libs/cognito";
import { IUsuario } from "../../types/usuarios";
import { httpError, STATUS_CODE } from "../../utils/errors";
import {
  apagarCadastroProfessor,
  assertProfessorNaoEhUnicoDeTurma,
  desvincularProfessorDasTurmas,
} from "../shared/professorCadastro";

export const removeProfessorService = async (
  professorId: string,
): Promise<void> => {
  const professor = await ProfessorRepository.findById(professorId);
  if (!professor) {
    throw httpError(
      STATUS_CODE.NOT_FOUND,
      "NOT_FOUND",
      "Professor não encontrado.",
    );
  }

  const totalTurmas = await assertProfessorNaoEhUnicoDeTurma(professorId);
  await desvincularProfessorDasTurmas(professorId, totalTurmas);

  const usuarioVinculado = (await UsuarioRepository.findById(
    (professor as any).usuarioId,
  )) as IUsuario | null;

  if (usuarioVinculado) {
    // Tolera usuário já ausente no Cognito para não travar a limpeza do banco
    // (mesmo padrão de removeUsuario.ts).
    try {
      await removeCognitoUser(usuarioVinculado.email);
    } catch (err) {
      if ((err as { name?: string }).name !== "UserNotFoundException") {
        throw err;
      }
    }
    await UsuarioRepository.deleteOne({ _id: usuarioVinculado._id });
  }

  await apagarCadastroProfessor({
    _id: professorId,
    foto: (professor as any).foto,
  });
};
