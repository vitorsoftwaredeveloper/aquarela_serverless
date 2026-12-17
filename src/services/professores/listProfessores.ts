import { ProfessorRepository } from "../../repositories/professor.repository";
import { TurmaRepository } from "../../repositories/turma.repository";
import { IProfessor } from "../../types/professores";
import { acrescentarNoGrupo } from "../../utils/colecoes";
import { withFotoUrls } from "../shared/fotoUpload";

export const listProfessoresService = async (): Promise<IProfessor[]> => {
  const professores = await ProfessorRepository.find({}, null, {
    sort: { nome: 1 },
  });

  const turmas = await TurmaRepository.find(
    { professorIds: { $in: professores.map((professor) => professor._id) } },
    { nome: 1, professorIds: 1 },
    { sort: { nome: 1 } },
  );

  const turmasPorProfessor = new Map<string, { _id: string; nome: string }[]>();
  for (const turma of turmas) {
    for (const professorId of turma.professorIds) {
      acrescentarNoGrupo(turmasPorProfessor, String(professorId), {
        _id: String(turma._id),
        nome: turma.nome,
      });
    }
  }

  return withFotoUrls(
    professores.map((professor) => ({
      ...professor,
      turmas: turmasPorProfessor.get(String(professor._id)) ?? [],
    })),
  );
};
