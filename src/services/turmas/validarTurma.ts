import { ProfessorRepository } from "../../repositories/professor.repository";
import { ITurma } from "../../types/turmas";
import { idsUnicos } from "../../utils/colecoes";
import { httpError, STATUS_CODE } from "../../utils/errors";

export const validarTurma = async (
  faixaEtaria: ITurma["faixaEtaria"],
  professorIds?: string[],
): Promise<void> => {
  if (faixaEtaria.min > faixaEtaria.max) {
    throw httpError(
      STATUS_CODE.BAD_REQUEST,
      "FAIXA_ETARIA_INVALIDA",
      "Idade mínima não pode ser maior que a máxima.",
    );
  }
  if (!professorIds) return;

  const encontrados = await ProfessorRepository.count({
    _id: { $in: professorIds },
  });
  if (encontrados !== idsUnicos(professorIds).length) {
    throw httpError(
      STATUS_CODE.NOT_FOUND,
      "PROFESSOR_NOT_FOUND",
      "Professor não encontrado.",
    );
  }
};
