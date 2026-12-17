import { ProfessorRepository } from "../../repositories/professor.repository";
import { removerArquivo } from "../shared/arquivos";
import { buscarProfessor } from "../shared/professorCadastro";

export const removeFotoProfessorService = async (
  professorId: string,
): Promise<void> => {
  const professor = await buscarProfessor(professorId);

  if (!professor.foto) return;

  await ProfessorRepository.updateOne(
    { _id: professorId },
    { $unset: { foto: "" } },
  );

  await removerArquivo(professor.foto);
};
