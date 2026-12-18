import { changeCognitoUserGroup } from "../../libs/cognito";
import { ProfessorRepository } from "../../repositories/professor.repository";
import { UsuarioRepository } from "../../repositories/usuario.repository";
import { AuthClaims, Role } from "../../types/auth";
import { IUpdateUsuarioPayload, IUsuario } from "../../types/usuarios";
import { httpError, STATUS_CODE } from "../../utils/errors";
import {
  assertProfessorNaoEhUnicoDeTurma,
  copiarDadosParaProfessor,
  removerCadastroProfessor,
} from "../shared/professorCadastro";
import { copiarContatoParaCriancas } from "../shared/vinculoResponsavel";
import { buscarUsuario } from "./buscarUsuario";

const trocarPapel = async (usuario: IUsuario, papel: Role): Promise<void> => {
  const professor = await ProfessorRepository.findOne({
    usuarioId: usuario._id,
  });

  if (papel === "professor" && !professor) {
    throw httpError(
      STATUS_CODE.UNPROCESSABLE_ENTITY,
      "PROFESSOR_SEM_CADASTRO",
      "Para tornar este usuário professor, remova-o e cadastre pela tela Professores.",
    );
  }

  const cadastroARemover = papel === "professor" ? null : professor;
  if (cadastroARemover) {
    await assertProfessorNaoEhUnicoDeTurma(cadastroARemover);
  }

  await changeCognitoUserGroup(usuario.email, usuario.papel, papel);

  if (cadastroARemover) await removerCadastroProfessor(cadastroARemover);
};

export const updateUsuarioService = async (
  usuarioId: string,
  payload: IUpdateUsuarioPayload,
  auth?: Pick<AuthClaims, "sub">,
): Promise<IUsuario> => {
  const usuario = await buscarUsuario(usuarioId);
  const trocaDePapel = !!payload.papel && payload.papel !== usuario.papel;

  if (trocaDePapel && auth && usuario.cognitoSub === auth.sub) {
    throw httpError(
      STATUS_CODE.CONFLICT,
      "PROPRIO_PAPEL",
      "Você não pode trocar o próprio papel. Peça a outro administrador.",
    );
  }

  if (trocaDePapel && payload.papel) {
    await trocarPapel(usuario, payload.papel);
  }

  await UsuarioRepository.updateOne({ _id: usuarioId }, { $set: payload });
  const papel = payload.papel ?? usuario.papel;
  if (papel === "professor") {
    await copiarDadosParaProfessor(usuarioId, payload);
  }
  if (papel === "responsavel") {
    await copiarContatoParaCriancas(usuarioId, payload);
  }

  return buscarUsuario(usuarioId);
};
