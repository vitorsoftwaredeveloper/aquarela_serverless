import { CriancaRepository } from "../../repositories/crianca.repository";
import { UsuarioRepository } from "../../repositories/usuario.repository";
import { IResponsavel } from "../../types/criancas";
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

type ContatoDoResponsavel = { nome?: string; telefone?: string };

export const copiarContatoParaCriancas = async (
  usuarioId: string,
  { nome, telefone }: ContatoDoResponsavel,
): Promise<void> => {
  const campos = {
    ...(nome && { "responsaveis.$[responsavel].nome": nome }),
    ...(telefone && { "responsaveis.$[responsavel].telefone": telefone }),
  };
  if (Object.keys(campos).length === 0) return;

  await CriancaRepository.updateMany(
    { "responsaveis.usuarioId": usuarioId },
    { $set: campos },
    { arrayFilters: [{ "responsavel.usuarioId": usuarioId }] },
  );
};

export const propagarContatosAlterados = async (
  requester: IUsuario,
  podeAlterarQualquerConta: boolean,
  antes: IResponsavel[],
  depois: IResponsavel[],
): Promise<void> => {
  for (const responsavel of depois) {
    const usuarioId = responsavel.usuarioId && String(responsavel.usuarioId);
    if (!usuarioId) continue;
    if (!podeAlterarQualquerConta && usuarioId !== String(requester._id)) {
      continue;
    }

    const anterior = antes.find(
      (item) => String(item.usuarioId ?? "") === usuarioId,
    );
    const contato = {
      ...(anterior?.nome !== responsavel.nome && { nome: responsavel.nome }),
      ...(anterior?.telefone !== responsavel.telefone && {
        telefone: responsavel.telefone,
      }),
    };
    if (!anterior || (!contato.nome && !contato.telefone)) continue;

    await UsuarioRepository.updateOne(
      { _id: usuarioId, papel: "responsavel" },
      { $set: contato },
    );
    await copiarContatoParaCriancas(usuarioId, contato);
  }
};
