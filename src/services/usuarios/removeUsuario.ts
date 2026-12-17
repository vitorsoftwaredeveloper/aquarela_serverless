import { CriancaRepository } from "../../repositories/crianca.repository";
import { ProfessorRepository } from "../../repositories/professor.repository";
import { httpError, STATUS_CODE } from "../../utils/errors";
import {
  assertProfessorNaoEhUnicoDeTurma,
  removerCadastroProfessor,
} from "../shared/professorCadastro";
import { removerConta } from "../shared/removerConta";
import { buscarUsuario } from "./buscarUsuario";

export const removeUsuarioService = async (
  usuarioId: string,
): Promise<void> => {
  const usuario = await buscarUsuario(usuarioId);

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

  const professor = await ProfessorRepository.findOne({ usuarioId });
  if (professor) await assertProfessorNaoEhUnicoDeTurma(professor);

  await removerConta(usuario);
  if (professor) await removerCadastroProfessor(professor);
};
