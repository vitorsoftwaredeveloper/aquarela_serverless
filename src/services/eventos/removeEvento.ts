import { EventoRepository } from "../../repositories/evento.repository";
import { IUsuario } from "../../types/usuarios";
import { removerArquivos } from "../shared/arquivos";
import { loadEventoGerenciavel } from "../shared/eventoAccess";

export const removeEventoService = async (
  requester: IUsuario,
  eventoId: string,
): Promise<void> => {
  const evento = await loadEventoGerenciavel(requester, eventoId);

  await EventoRepository.deleteOne({ _id: eventoId });
  await removerArquivos(evento.fotos);
};
