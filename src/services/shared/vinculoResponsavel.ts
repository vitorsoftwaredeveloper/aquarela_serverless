import { UsuarioRepository } from "../../repositories/usuario.repository";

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
