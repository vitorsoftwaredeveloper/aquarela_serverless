import { UsuarioRepository } from "../../repositories/usuario.repository";
import { CriancaRepository } from "../../repositories/crianca.repository";
import { ProfessorRepository } from "../../repositories/professor.repository";
import { DispositivoRepository } from "../../repositories/dispositivo.repository";
import { removeCognitoUser } from "../../libs/cognito";
import { IUsuario } from "../../types/usuarios";
import { IProfessor } from "../../types/professores";
import { httpError, STATUS_CODE } from "../../utils/errors";
import {
  apagarCadastroProfessor,
  assertProfessorNaoEhUnicoDeTurma,
  desvincularProfessorDasTurmas,
} from "../shared/professorCadastro";

export const removeUsuarioService = async (
  usuarioId: string,
): Promise<void> => {
  const usuario = (await UsuarioRepository.findById(
    usuarioId,
  )) as IUsuario | null;

  if (!usuario) {
    throw httpError(
      STATUS_CODE.NOT_FOUND,
      "NOT_FOUND",
      "Usuário não encontrado.",
    );
  }

  const criancasVinculadas = await CriancaRepository.count({
    "responsaveis.usuarioId": usuarioId,
  });
  if (criancasVinculadas > 0) {
    throw httpError(
      STATUS_CODE.CONFLICT,
      "USUARIO_COM_VINCULOS",
      "Usuário é responsável por crianças. Desvincule antes de excluir.",
    );
  }

  const professor = (await ProfessorRepository.findOne({
    usuarioId,
  })) as IProfessor | null;
  const totalTurmas = professor
    ? await assertProfessorNaoEhUnicoDeTurma(String(professor._id))
    : 0;

  // Hard delete: remove do Cognito e do banco.
  // Tolera usuário já ausente no Cognito para não travar a limpeza do banco.
  try {
    await removeCognitoUser(usuario.email);
  } catch (err) {
    if ((err as { name?: string }).name !== "UserNotFoundException") {
      throw err;
    }
  }

  await UsuarioRepository.deleteOne({ _id: usuarioId });

  if (professor) {
    await desvincularProfessorDasTurmas(String(professor._id), totalTurmas);
    await apagarCadastroProfessor(professor);
  }

  await DispositivoRepository.model.deleteMany({ usuarioId });
};
