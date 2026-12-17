import { CriancaRepository } from "../../repositories/crianca.repository";
import { TurmaRepository } from "../../repositories/turma.repository";
import { ITurma } from "../../types/turmas";
import { IUsuario } from "../../types/usuarios";
import { idsUnicos } from "../../utils/colecoes";
import { exigirEncontrado, httpError, STATUS_CODE } from "../../utils/errors";
import { resolveProfessorId } from "./requester";
import { filtroCriancasDoResponsavel } from "./vinculoResponsavel";

const foraDasSuasTurmas = () =>
  httpError(
    STATUS_CODE.FORBIDDEN,
    "FORBIDDEN",
    "Acesso permitido apenas às suas turmas.",
  );

export const buscarTurma = async (
  turmaId: string,
  code?: string,
): Promise<ITurma> =>
  exigirEncontrado(
    await TurmaRepository.findById(turmaId),
    "Turma não encontrada.",
    code,
  );

export const buscarTurmaDestino = (turmaId: string): Promise<ITurma> =>
  buscarTurma(turmaId, "TURMA_NOT_FOUND");

export const assertProfessorLeciona = async (
  requester: IUsuario,
  turma: ITurma | null,
): Promise<void> => {
  const professorId = await resolveProfessorId(requester);
  if (!turma?.professorIds.map(String).includes(professorId)) {
    throw foraDasSuasTurmas();
  }
};

export const loadTurmaAcessivel = async (
  requester: IUsuario,
  turmaId: string,
  code?: string,
): Promise<ITurma> => {
  const turma = await buscarTurma(turmaId, code);
  if (requester.papel === "professor") {
    await assertProfessorLeciona(requester, turma);
  }
  return turma;
};

export const assertProfessorDaTurma = async (
  requester: IUsuario,
  turmaId?: string | null,
): Promise<void> => {
  if (!turmaId) throw foraDasSuasTurmas();
  await assertProfessorLeciona(
    requester,
    await TurmaRepository.findById(turmaId),
  );
};

export const turmaIdsDoProfessor = async (
  requester: IUsuario,
): Promise<string[]> => {
  const turmas = await TurmaRepository.find(
    { professorIds: await resolveProfessorId(requester) },
    { _id: 1 },
  );
  return turmas.map((turma) => String(turma._id));
};

const turmaIdsVisiveis = async (
  requester: IUsuario,
): Promise<string[]> => {
  if (requester.papel === "professor") return turmaIdsDoProfessor(requester);

  const criancas = await CriancaRepository.find(
    filtroCriancasDoResponsavel(requester),
    { turmaId: 1 },
  );
  return idsUnicos(criancas.map((crianca) => crianca.turmaId));
};

export const filtroTurmasVisiveis = async (requester: IUsuario) => ({
  $or: [
    { turmaId: null },
    { turmaId: { $in: await turmaIdsVisiveis(requester) } },
  ],
});
