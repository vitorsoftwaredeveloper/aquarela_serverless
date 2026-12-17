import { Types } from "mongoose";
import { ProfessorRepository } from "../../repositories/professor.repository";
import { withTransaction } from "../../repositories/transaction";
import { UsuarioRepository } from "../../repositories/usuario.repository";
import {
  ICreateProfessorPayload,
  IProfessorCriado,
} from "../../types/professores";
import { isValidCpf } from "../../utils/cpf";
import { httpError, STATUS_CODE } from "../../utils/errors";
import { removerArquivo } from "../shared/arquivos";
import {
  salvarFotoBase64,
  validarFotoBase64,
  withFotoUrl,
} from "../shared/fotoUpload";
import { provisionarConta } from "../usuarios/provisionarConta";

export const createProfessorService = async (
  payload: ICreateProfessorPayload,
): Promise<IProfessorCriado> => {
  if (!isValidCpf(payload.cpf)) {
    throw httpError(STATUS_CODE.BAD_REQUEST, "INVALID_CPF", "CPF inválido.");
  }
  if (payload.foto) validarFotoBase64(payload.foto);

  return provisionarConta(
    payload.email,
    "professor",
    async ({ cognitoSub, email }) => {
      const professorId = new Types.ObjectId();
      const foto = payload.foto
        ? await salvarFotoBase64(
            "professores",
            String(professorId),
            payload.foto,
          )
        : undefined;

      try {
        const professor = await withTransaction(async (session) => {
          const usuario = await UsuarioRepository.insertOne(
            {
              cognitoSub,
              nome: payload.nome,
              email,
              papel: "professor",
              telefone: payload.telefone,
            },
            { session },
          );

          return ProfessorRepository.insertOne(
            {
              _id: professorId,
              usuarioId: usuario._id,
              nome: payload.nome,
              cpf: payload.cpf,
              telefone: payload.telefone,
              email,
              formacao: payload.formacao,
              foto,
            },
            { session },
          );
        });

        return await withFotoUrl(professor);
      } catch (error) {
        await removerArquivo(foto);
        throw error;
      }
    },
  );
};
