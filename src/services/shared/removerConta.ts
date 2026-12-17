import { removeCognitoUser } from "../../libs/cognito";
import { DispositivoRepository } from "../../repositories/dispositivo.repository";
import { UsuarioRepository } from "../../repositories/usuario.repository";
import { IUsuario } from "../../types/usuarios";

export const removerConta = async (
  usuario: Pick<IUsuario, "_id" | "email">,
): Promise<void> => {
  await removeCognitoUser(usuario.email);
  await UsuarioRepository.deleteOne({ _id: usuario._id });
  await DispositivoRepository.deleteMany({ usuarioId: usuario._id });
};
