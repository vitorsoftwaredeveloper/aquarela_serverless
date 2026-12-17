import { updateCognitoUserEmail } from "../../libs/cognito";
import { ProfessorRepository } from "../../repositories/professor.repository";
import { UsuarioRepository } from "../../repositories/usuario.repository";
import { IProfessor, IUpdateProfessorPayload } from "../../types/professores";
import { IUsuario } from "../../types/usuarios";
import { removerArquivo } from "../shared/arquivos";
import { salvarFotoBase64, withFotoUrl } from "../shared/fotoUpload";
import { assertPodeEditarProfessor } from "../shared/professorAccess";
import {
  buscarProfessor,
  copiarDadosParaUsuario,
} from "../shared/professorCadastro";
import { assertEmailLivre, normalizarEmail } from "../usuarios/verificarEmail";

const trocarEmail = async (
  professor: IProfessor,
  email: string,
): Promise<void> => {
  await assertEmailLivre(email);
  await updateCognitoUserEmail(professor.email, email);
  await UsuarioRepository.updateOne(
    { _id: professor.usuarioId },
    { $set: { email } },
  );
};

export const updateProfessorService = async (
  requester: IUsuario,
  professorId: string,
  payload: IUpdateProfessorPayload,
): Promise<IProfessor> => {
  const professor = await buscarProfessor(professorId);

  assertPodeEditarProfessor(requester, professor, payload);

  const email = payload.email && normalizarEmail(payload.email);
  if (email && email !== professor.email) await trocarEmail(professor, email);

  const { foto, ...camposDiretos } = payload;
  await ProfessorRepository.updateOne(
    { _id: professorId },
    {
      $set: {
        ...camposDiretos,
        ...(email && { email }),
        ...(foto && {
          foto: await salvarFotoBase64("professores", professorId, foto),
        }),
      },
    },
  );

  await copiarDadosParaUsuario(professor, payload);
  if (foto) await removerArquivo(professor.foto);

  return withFotoUrl(await buscarProfessor(professorId));
};
