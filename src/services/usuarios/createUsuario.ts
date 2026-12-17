import { UsuarioRepository } from "../../repositories/usuario.repository";
import {
  ICreateUsuarioPayload,
  ICreateUsuarioResult,
} from "../../types/usuarios";
import { provisionarConta } from "./provisionarConta";

export const createUsuarioService = async (
  payload: ICreateUsuarioPayload,
): Promise<ICreateUsuarioResult> =>
  provisionarConta(payload.email, payload.papel, (conta) =>
    UsuarioRepository.insertOne({
      ...conta,
      nome: payload.nome,
      papel: payload.papel,
      telefone: payload.telefone,
    }),
  );
