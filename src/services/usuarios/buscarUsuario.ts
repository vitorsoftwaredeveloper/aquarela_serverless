import { UsuarioRepository } from "../../repositories/usuario.repository";
import { IUsuario } from "../../types/usuarios";
import { exigirEncontrado } from "../../utils/errors";

export const buscarUsuario = async (usuarioId: string): Promise<IUsuario> =>
  exigirEncontrado(
    await UsuarioRepository.findById(usuarioId),
    "Usuário não encontrado.",
  );
