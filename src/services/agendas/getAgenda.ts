import { AgendaRepository } from "../../repositories/agenda.repository";
import { ProfessorRepository } from "../../repositories/professor.repository";
import { IAgendaDiaria } from "../../types/agendas";
import { IUsuario } from "../../types/usuarios";
import { exigirEncontrado } from "../../utils/errors";
import { ComAnexosUrl, withAnexosUrl } from "../shared/arquivos";
import { loadCriancaAcessivel } from "../shared/criancaAccess";
import { resumirProfessor } from "./resumirProfessor";

export const getAgendaService = async (
  requester: IUsuario,
  criancaId: string,
  data: string,
): Promise<ComAnexosUrl<IAgendaDiaria>> => {
  await loadCriancaAcessivel(requester, criancaId);

  const agenda = exigirEncontrado(
    await AgendaRepository.findOne({ criancaId, data: new Date(data) }),
    "Registro de agenda não encontrado para esta data.",
  );

  const professor = await ProfessorRepository.findById(agenda.registradoPor, {
    nome: 1,
    foto: 1,
  });

  return {
    ...(await withAnexosUrl(agenda)),
    ...(professor && { professor: await resumirProfessor(professor) }),
  };
};
