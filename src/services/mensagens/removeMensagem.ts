import { isGestao } from "../../types/auth";
import { MensagemRepository } from "../../repositories/mensagem.repository";
import { IUsuario } from "../../types/usuarios";
import { exigirEncontrado, httpError, STATUS_CODE } from "../../utils/errors";
import { removerArquivos } from "../shared/arquivos";

export const removeMensagemService = async (
  requester: IUsuario,
  mensagemId: string,
): Promise<void> => {
  const mensagem = exigirEncontrado(
    await MensagemRepository.findById(mensagemId),
    "Mensagem não encontrada.",
  );

  if (
    !isGestao(requester.papel) &&
    String(mensagem.autorId) !== String(requester._id)
  ) {
    throw httpError(
      STATUS_CODE.FORBIDDEN,
      "FORBIDDEN",
      "Apenas o autor ou a administração podem remover esta mensagem.",
    );
  }

  await MensagemRepository.deleteOne({ _id: mensagemId });
  await removerArquivos(mensagem.anexos);
};
