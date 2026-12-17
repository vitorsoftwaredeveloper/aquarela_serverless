import { UsuarioRepository } from "../../repositories/usuario.repository";
import { IUsuario } from "../../types/usuarios";

export const filtroCriancasDoResponsavel = (responsavel: IUsuario) => ({
  $or: [
    { _id: { $in: responsavel.criancasVinculadas ?? [] } },
    { "responsaveis.usuarioId": String(responsavel._id) },
  ],
});

export const sincronizarCriancasVinculadas = async (
  criancaId: string,
  antes: string[],
  depois: string[],
): Promise<void> => {
  const adicionados = depois.filter((usuarioId) => !antes.includes(usuarioId));
  const removidos = antes.filter((usuarioId) => !depois.includes(usuarioId));

  await Promise.all([
    ...adicionados.map((usuarioId) =>
      UsuarioRepository.updateOne(
        { _id: usuarioId },
        { $addToSet: { criancasVinculadas: criancaId } },
      ),
    ),
    ...removidos.map((usuarioId) =>
      UsuarioRepository.updateOne(
        { _id: usuarioId },
        { $pull: { criancasVinculadas: criancaId } },
      ),
    ),
  ]);
};
