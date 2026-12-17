import { AgendaRepository } from "../../repositories/agenda.repository";
import { CriancaRepository } from "../../repositories/crianca.repository";
import { ProfessorRepository } from "../../repositories/professor.repository";
import { TurmaRepository } from "../../repositories/turma.repository";
import { ITurma } from "../../types/turmas";
import { IUsuario } from "../../types/usuarios";
import { idsUnicos, indexarPorId } from "../../utils/colecoes";
import { hojeMeiaNoiteBrasil } from "../../utils/date";
import { resolveProfessorId } from "../shared/requester";

const contarPorTurma = (
  docs: { turmaId?: unknown }[],
): ((turma: ITurma) => number) => {
  const totais = new Map<string, number>();
  for (const { turmaId } of docs) {
    const chave = String(turmaId);
    totais.set(chave, (totais.get(chave) ?? 0) + 1);
  }
  return (turma) => totais.get(String(turma._id)) ?? 0;
};

const withProfessores = async (turmas: ITurma[]): Promise<ITurma[]> => {
  const professores = await ProfessorRepository.find(
    { _id: { $in: idsUnicos(turmas.flatMap((turma) => turma.professorIds)) } },
    { nome: 1, email: 1 },
  );
  const professorPorId = indexarPorId(
    professores.map(({ _id, nome, email }) => ({
      _id: String(_id),
      nome,
      email,
    })),
  );

  return turmas.map((turma) => {
    const professoresDaTurma = turma.professorIds.flatMap(
      (id) => professorPorId.get(String(id)) ?? [],
    );
    return {
      ...turma,
      professores: professoresDaTurma,
      professorId: String(turma.professorIds[0]),
      professor: professoresDaTurma[0] ?? null,
    };
  });
};

export const listTurmasService = async (
  requester: IUsuario,
): Promise<ITurma[]> => {
  const ehProfessor = requester.papel === "professor";

  const turmas = await TurmaRepository.find(
    ehProfessor ? { professorIds: await resolveProfessorId(requester) } : {},
    null,
    { sort: { nome: 1 } },
  );
  if (turmas.length === 0) return turmas;

  const daTurma = { turmaId: { $in: turmas.map((turma) => turma._id) } };
  const [turmasComProfessor, criancas, agendasHoje] = await Promise.all([
    withProfessores(turmas),
    CriancaRepository.find(daTurma, { turmaId: 1 }),
    ehProfessor
      ? AgendaRepository.find(
          { ...daTurma, data: hojeMeiaNoiteBrasil() },
          { turmaId: 1 },
        )
      : [],
  ]);

  const totalCriancas = contarPorTurma(criancas);
  const totalRegistradas = contarPorTurma(agendasHoje);

  return turmasComProfessor.map((turma) => ({
    ...turma,
    totalCriancas: totalCriancas(turma),
    ...(ehProfessor && {
      agendasPendentes: Math.max(
        0,
        totalCriancas(turma) - totalRegistradas(turma),
      ),
    }),
  }));
};
