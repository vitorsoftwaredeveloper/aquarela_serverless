import { AvisoRepository } from "../../repositories/aviso.repository";
import { IAviso } from "../../types/avisos";
import { exigirEncontrado } from "../../utils/errors";

export const buscarAviso = async (avisoId: string): Promise<IAviso> =>
  exigirEncontrado(
    await AvisoRepository.findById(avisoId),
    "Aviso não encontrado.",
  );
