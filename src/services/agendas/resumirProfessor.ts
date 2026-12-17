import { IProfessorResumo } from "../../types/agendas";
import { IProfessor } from "../../types/professores";
import { urlDeLeitura } from "../shared/arquivos";

export const resumirProfessor = async (
  professor: IProfessor,
): Promise<IProfessorResumo> => ({
  _id: String(professor._id),
  nome: professor.nome,
  fotoUrl: await urlDeLeitura(professor.foto),
});
