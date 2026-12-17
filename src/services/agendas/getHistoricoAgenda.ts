import { AgendaRepository } from "../../repositories/agenda.repository";
import { ProfessorRepository } from "../../repositories/professor.repository";
import { IAgendaDiaria } from "../../types/agendas";
import { IUsuario } from "../../types/usuarios";
import { idsUnicos, indexarPorId } from "../../utils/colecoes";
import { filtroPeriodo } from "../../utils/date";
import { ComAnexosUrl, withAnexosUrl } from "../shared/arquivos";
import { loadCriancaAcessivel } from "../shared/criancaAccess";
import { resumirProfessor } from "./resumirProfessor";

interface IHistoricoAgendaFilters {
  de?: string;
  ate?: string;
}

export const getHistoricoAgendaService = async (
  requester: IUsuario,
  criancaId: string,
  filters: IHistoricoAgendaFilters,
): Promise<ComAnexosUrl<IAgendaDiaria>[]> => {
  await loadCriancaAcessivel(requester, criancaId);

  const agendas = await AgendaRepository.find(
    { criancaId, ...filtroPeriodo("data", filters) },
    null,
    { sort: { data: -1 } },
  );

  const professores = await ProfessorRepository.find(
    { _id: { $in: idsUnicos(agendas.map((agenda) => agenda.registradoPor)) } },
    { nome: 1, foto: 1 },
  );
  const professorPorId = indexarPorId(
    await Promise.all(professores.map(resumirProfessor)),
  );

  return Promise.all(
    agendas.map(async (agenda) => ({
      ...(await withAnexosUrl(agenda)),
      professor: professorPorId.get(String(agenda.registradoPor)),
    })),
  );
};
