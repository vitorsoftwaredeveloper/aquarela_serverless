import { UsuarioRepository } from "../../repositories/usuario.repository";
import { ProfessorRepository } from "../../repositories/professor.repository";
import { changeCognitoUserGroup } from "../../libs/cognito";
import { IUpdateUsuarioPayload, IUsuario } from "../../types/usuarios";
import { IProfessor } from "../../types/professores";
import { httpError, STATUS_CODE } from "../../utils/errors";
import {
  apagarCadastroProfessor,
  assertProfessorNaoEhUnicoDeTurma,
  desvincularProfessorDasTurmas,
} from "../shared/professorCadastro";

export const updateUsuarioService = async (
  usuarioId: string,
  payload: IUpdateUsuarioPayload,
): Promise<IUsuario> => {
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

  const trocaDePapel = !!payload.papel && payload.papel !== usuario.papel;

  const professor = trocaDePapel
    ? ((await ProfessorRepository.findOne({
        usuarioId: usuario._id,
      })) as IProfessor | null)
    : null;

  if (trocaDePapel && payload.papel === "professor" && !professor) {
    throw httpError(
      STATUS_CODE.UNPROCESSABLE_ENTITY,
      "PROFESSOR_SEM_CADASTRO",
      "Para tornar este usuário professor, remova-o e cadastre pela tela Professores.",
    );
  }

  const deixaDeSerProfessor =
    trocaDePapel && payload.papel !== "professor" && !!professor;

  const totalTurmas = deixaDeSerProfessor
    ? await assertProfessorNaoEhUnicoDeTurma(String(professor!._id))
    : 0;

  if (trocaDePapel) {
    await changeCognitoUserGroup(usuario.email, usuario.papel, payload.papel!);
  }

  if (deixaDeSerProfessor) {
    await desvincularProfessorDasTurmas(String(professor!._id), totalTurmas);
    await apagarCadastroProfessor(professor!);
    await UsuarioRepository.updateOne(
      { _id: usuarioId },
      { $set: payload, $unset: { professorId: "" } },
    );
  } else {
    await UsuarioRepository.updateOne({ _id: usuarioId }, { $set: payload });
  }

  return (await UsuarioRepository.findById(usuarioId)) as IUsuario;
};
