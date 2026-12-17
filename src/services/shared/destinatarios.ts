import { CriancaRepository } from "../../repositories/crianca.repository";
import { UsuarioRepository } from "../../repositories/usuario.repository";
import { IResponsavel } from "../../types/criancas";
import { idsUnicos } from "../../utils/colecoes";

export const usuarioIdsVinculados = (
  responsaveis: Pick<IResponsavel, "usuarioId">[] = [],
): string[] => idsUnicos(responsaveis.map(({ usuarioId }) => usuarioId));

export const destinatariosDaTurmaOuEscola = async (
  turmaId?: string | null,
): Promise<string[]> => {
  if (!turmaId) {
    const usuarios = await UsuarioRepository.find({}, { _id: 1 });
    return usuarios.map((usuario) => String(usuario._id));
  }

  const criancas = await CriancaRepository.find(
    { turmaId },
    { responsaveis: 1 },
  );
  return usuarioIdsVinculados(
    criancas.flatMap((crianca) => crianca.responsaveis ?? []),
  );
};
