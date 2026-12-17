import { AgendaRepository } from "../../repositories/agenda.repository";
import { CriancaRepository } from "../../repositories/crianca.repository";
import { MensagemRepository } from "../../repositories/mensagem.repository";
import { MensalidadeRepository } from "../../repositories/mensalidade.repository";
import { PagamentoRepository } from "../../repositories/pagamento.repository";
import { UsuarioRepository } from "../../repositories/usuario.repository";
import { removerArquivo, removerArquivos } from "../shared/arquivos";
import { buscarCrianca } from "../shared/criancaAccess";
import { usuarioIdsVinculados } from "../shared/destinatarios";
import { removeUsuarioService } from "../usuarios/removeUsuario";

export const removeCriancaService = async (
  criancaId: string,
): Promise<void> => {
  const crianca = await buscarCrianca(criancaId);
  const mensagens = await MensagemRepository.find({ criancaId });

  await Promise.all([
    AgendaRepository.deleteMany({ criancaId }),
    MensalidadeRepository.deleteMany({ criancaId }),
    PagamentoRepository.deleteMany({ criancaId }),
    MensagemRepository.deleteMany({ criancaId }),
    UsuarioRepository.updateMany(
      { criancasVinculadas: criancaId },
      { $pull: { criancasVinculadas: criancaId } },
    ),
  ]);

  await CriancaRepository.deleteOne({ _id: criancaId });

  await removerArquivo(crianca.foto);
  await removerArquivos(mensagens.flatMap((mensagem) => mensagem.anexos ?? []));

  for (const usuarioId of usuarioIdsVinculados(crianca.responsaveis)) {
    const aindaVinculado = await CriancaRepository.count({
      "responsaveis.usuarioId": usuarioId,
    });
    if (aindaVinculado > 0) continue;

    const usuario = await UsuarioRepository.findById(usuarioId);
    if (usuario?.papel !== "responsavel") continue;

    await removeUsuarioService(usuarioId);
  }
};
