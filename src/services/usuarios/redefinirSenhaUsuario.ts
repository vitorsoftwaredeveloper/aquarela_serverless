import { adminSetUserPassword } from "../../libs/cognito";
import { IRedefinirSenhaPayload } from "../../types/usuarios";
import { httpError, STATUS_CODE } from "../../utils/errors";
import { buscarUsuario } from "./buscarUsuario";

export const redefinirSenhaUsuarioService = async (
  usuarioId: string,
  payload: IRedefinirSenhaPayload,
): Promise<void> => {
  const usuario = await buscarUsuario(usuarioId);

  try {
    await adminSetUserPassword(usuario.email, payload.novaSenha);
  } catch (error) {
    if ((error as { name?: string }).name === "InvalidPasswordException") {
      throw httpError(
        STATUS_CODE.UNPROCESSABLE_ENTITY,
        "SENHA_INVALIDA",
        "A senha não atende aos requisitos mínimos do Cognito.",
      );
    }
    throw error;
  }
};
