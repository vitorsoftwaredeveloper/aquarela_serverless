import { CriancaRepository } from "../../repositories/crianca.repository";
import { TurmaRepository } from "../../repositories/turma.repository";
import { ICrianca } from "../../types/criancas";
import { IUsuario } from "../../types/usuarios";
import { idsUnicos, indexarPorId } from "../../utils/colecoes";
import { httpError, STATUS_CODE } from "../../utils/errors";
import { withFotoUrls } from "../shared/fotoUpload";
import { turmaIdsDoProfessor } from "../shared/turmaAccess";
import { filtroCriancasDoResponsavel } from "../shared/vinculoResponsavel";

export interface IListCriancasFilters {
  turmaId?: string;
  nome?: string;
}

const withTurmaNomes = async (criancas: ICrianca[]): Promise<ICrianca[]> => {
  const turmaIds = idsUnicos(criancas.map((crianca) => crianca.turmaId));
  if (turmaIds.length === 0) return criancas;

  const turmaPorId = indexarPorId(
    await TurmaRepository.find({ _id: { $in: turmaIds } }, { nome: 1 }),
  );

  return criancas.map((crianca) => ({
    ...crianca,
    turmaNome: turmaPorId.get(String(crianca.turmaId))?.nome ?? null,
  }));
};

export const listCriancasService = async (
  requester: IUsuario,
  filters: IListCriancasFilters,
): Promise<ICrianca[]> => {
  const query: Record<string, unknown> = {};
  if (filters.turmaId) query.turmaId = filters.turmaId;

  if (requester.papel === "professor") {
    const turmaIds = await turmaIdsDoProfessor(requester);

    if (filters.turmaId && !turmaIds.includes(filters.turmaId)) {
      throw httpError(
        STATUS_CODE.FORBIDDEN,
        "FORBIDDEN",
        "Acesso permitido apenas às crianças das suas turmas.",
      );
    }

    query.turmaId = filters.turmaId || { $in: turmaIds };
  }

  if (requester.papel === "responsavel") {
    Object.assign(query, filtroCriancasDoResponsavel(requester));
  }

  if (filters.nome) {
    query.nome = {
      $regex: filters.nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i",
    };
  }

  const criancas = await CriancaRepository.find(query, null, {
    sort: { nome: 1 },
  });

  return withFotoUrls(await withTurmaNomes(criancas));
};
