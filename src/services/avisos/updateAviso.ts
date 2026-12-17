import { AvisoRepository } from "../../repositories/aviso.repository";
import { IAviso, IUpdateAvisoPayload } from "../../types/avisos";
import { buscarTurmaDestino } from "../shared/turmaAccess";
import { buscarAviso } from "./buscarAviso";

export const updateAvisoService = async (
  avisoId: string,
  payload: IUpdateAvisoPayload,
): Promise<IAviso> => {
  await buscarAviso(avisoId);
  if (payload.turmaId) await buscarTurmaDestino(payload.turmaId);

  await AvisoRepository.updateOne({ _id: avisoId }, { $set: payload });

  return buscarAviso(avisoId);
};
