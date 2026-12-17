import { ProfessorRepository } from "../../repositories/professor.repository";
import { TurmaRepository } from "../../repositories/turma.repository";
import { UsuarioRepository } from "../../repositories/usuario.repository";
import { IProfessor } from "../../types/professores";
import { exigirEncontrado, httpError, STATUS_CODE } from "../../utils/errors";
import { removerArquivo } from "./arquivos";

type DadosDaConta = { nome?: string; telefone?: string };

const dadosDaConta = ({ nome, telefone }: DadosDaConta) => ({
  ...(nome && { nome }),
  ...(telefone && { telefone }),
});

export const copiarDadosParaUsuario = async (
  professor: IProfessor,
  dados: DadosDaConta,
): Promise<void> => {
  await UsuarioRepository.updateOne(
    { _id: professor.usuarioId },
    { $set: dadosDaConta(dados) },
  );
};

export const copiarDadosParaProfessor = async (
  usuarioId: string,
  dados: DadosDaConta,
): Promise<void> => {
  await ProfessorRepository.updateOne(
    { usuarioId },
    { $set: dadosDaConta(dados) },
  );
};

export const buscarProfessor = async (
  professorId: string,
): Promise<IProfessor> =>
  exigirEncontrado(
    await ProfessorRepository.findById(professorId),
    "Professor não encontrado.",
  );

export const assertProfessorNaoEhUnicoDeTurma = async (
  professor: IProfessor,
): Promise<void> => {
  const turmas = await TurmaRepository.find({ professorIds: professor._id });
  if (turmas.some((turma) => turma.professorIds.length === 1)) {
    throw httpError(
      STATUS_CODE.CONFLICT,
      "PROFESSOR_COM_TURMA_VINCULADA",
      "Não é possível remover: professor é o único responsável por uma turma. Adicione outro professor antes.",
    );
  }
};

export const removerCadastroProfessor = async (
  professor: IProfessor,
): Promise<void> => {
  await TurmaRepository.updateMany(
    { professorIds: professor._id },
    { $pull: { professorIds: professor._id } },
  );
  await ProfessorRepository.deleteOne({ _id: professor._id });
  await removerArquivo(professor.foto);
};
