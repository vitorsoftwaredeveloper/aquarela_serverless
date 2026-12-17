import { UsuarioRepository } from "../../repositories/usuario.repository";
import {
  assertProfessorNaoEhUnicoDeTurma,
  buscarProfessor,
  removerCadastroProfessor,
} from "../shared/professorCadastro";
import { removerConta } from "../shared/removerConta";

export const removeProfessorService = async (
  professorId: string,
): Promise<void> => {
  const professor = await buscarProfessor(professorId);
  await assertProfessorNaoEhUnicoDeTurma(professor);

  const usuario = await UsuarioRepository.findById(professor.usuarioId);
  if (usuario) await removerConta(usuario);

  await removerCadastroProfessor(professor);
};
