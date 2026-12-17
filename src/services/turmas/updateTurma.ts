import { TurmaRepository } from "../../repositories/turma.repository";
import { ITurma, IUpdateTurmaPayload } from "../../types/turmas";
import { buscarTurma } from "../shared/turmaAccess";
import { validarTurma } from "./validarTurma";

export const updateTurmaService = async (
  turmaId: string,
  payload: IUpdateTurmaPayload,
): Promise<ITurma> => {
  const turma = await buscarTurma(turmaId);
  await validarTurma(
    payload.faixaEtaria ?? turma.faixaEtaria,
    payload.professorIds,
  );

  await TurmaRepository.updateOne({ _id: turmaId }, { $set: payload });

  return buscarTurma(turmaId);
};
