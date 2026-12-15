import { db } from "../../libs/mongo";
import { ProfessorRepository } from "../../repositories/professor.repository";
import { TurmaRepository } from "../../repositories/turma.repository";
import { IProfessor } from "../../types/professores";
import { httpError, STATUS_CODE } from "../../utils/errors";
import { removerFotoDoBucket } from "./fotoProfessor";

export const assertProfessorNaoEhUnicoDeTurma = async (
  professorId: string,
): Promise<number> => {
  const turmasVinculadas = await TurmaRepository.find({
    professorIds: professorId,
  });
  const turmaOndeEhUnico = turmasVinculadas.find(
    (turma: any) => turma.professorIds.length === 1,
  );
  if (turmaOndeEhUnico) {
    throw httpError(
      STATUS_CODE.CONFLICT,
      "PROFESSOR_COM_TURMA_VINCULADA",
      "Não é possível remover: professor é o único responsável por uma turma. Adicione outro professor antes.",
    );
  }
  return turmasVinculadas.length;
};

export const desvincularProfessorDasTurmas = async (
  professorId: string,
  totalTurmas: number,
): Promise<void> => {
  if (totalTurmas === 0) return;
  await db();
  await TurmaRepository.model.updateMany(
    { professorIds: professorId },
    { $pull: { professorIds: professorId } },
  );
};

export const apagarCadastroProfessor = async (
  professor: Pick<IProfessor, "_id" | "foto">,
): Promise<void> => {
  await ProfessorRepository.deleteOne({ _id: professor._id });
  await removerFotoDoBucket(professor.foto);
};
