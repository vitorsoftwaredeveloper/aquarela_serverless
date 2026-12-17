import { CriancaRepository } from "../../repositories/crianca.repository";
import { ICrianca } from "../../types/criancas";
import { httpError, STATUS_CODE } from "../../utils/errors";
import { buscarCrianca } from "./criancaAccess";
import { buscarTurma } from "./turmaAccess";

export const vincularCriancaTurma = async (
  criancaId: string,
  turmaId: string,
): Promise<ICrianca> => {
  await buscarCrianca(criancaId);
  await buscarTurma(turmaId);

  await CriancaRepository.updateOne(
    { _id: criancaId },
    { $set: { turmaId } },
  );

  return buscarCrianca(criancaId);
};

export const desvincularCriancaTurma = async (
  turmaId: string,
  criancaId: string,
): Promise<void> => {
  const crianca = await buscarCrianca(criancaId);

  if (String(crianca.turmaId ?? "") !== String(turmaId)) {
    throw httpError(
      STATUS_CODE.CONFLICT,
      "CRIANCA_NAO_VINCULADA",
      "Esta criança não está vinculada a esta turma.",
    );
  }

  await CriancaRepository.updateOne(
    { _id: criancaId },
    { $set: { turmaId: null } },
  );
};
