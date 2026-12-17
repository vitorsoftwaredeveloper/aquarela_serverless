import { TurmaRepository } from "../../repositories/turma.repository";
import { ICreateTurmaPayload, ITurma } from "../../types/turmas";
import { validarTurma } from "./validarTurma";

export const createTurmaService = async (
  payload: ICreateTurmaPayload,
): Promise<ITurma> => {
  await validarTurma(payload.faixaEtaria, payload.professorIds);

  return TurmaRepository.insertOne({
    nome: payload.nome,
    descricao: payload.descricao,
    faixaEtaria: payload.faixaEtaria,
    professorIds: payload.professorIds,
    capacidade: payload.capacidade,
  });
};
