import { EventoRepository } from "../../repositories/evento.repository";
import { IUsuario } from "../../types/usuarios";
import { exigirEncontrado } from "../../utils/errors";
import { removerArquivo } from "../shared/arquivos";
import { loadEventoGerenciavel } from "../shared/eventoAccess";

export const removerFotoService = async (
  requester: IUsuario,
  eventoId: string,
  fotoKey: string,
): Promise<void> => {
  const evento = await loadEventoGerenciavel(requester, eventoId);

  exigirEncontrado(
    evento.fotos.find((foto) => foto.key === fotoKey),
    "Foto não encontrada no evento.",
  );

  await EventoRepository.updateOne(
    { _id: eventoId },
    { $pull: { fotos: { key: fotoKey } } },
  );

  await removerArquivo(fotoKey);
};
