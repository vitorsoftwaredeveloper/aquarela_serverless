import { AvisoRepository } from "../../repositories/aviso.repository";
import { buscarAviso } from "./buscarAviso";

export const removeAvisoService = async (avisoId: string): Promise<void> => {
  await buscarAviso(avisoId);
  await AvisoRepository.deleteOne({ _id: avisoId });
};
