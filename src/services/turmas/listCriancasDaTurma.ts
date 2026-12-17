import { AgendaRepository } from "../../repositories/agenda.repository";
import { CriancaRepository } from "../../repositories/crianca.repository";
import { ICrianca } from "../../types/criancas";
import { IUsuario } from "../../types/usuarios";
import { hojeMeiaNoiteBrasil } from "../../utils/date";
import { withFotoUrls } from "../shared/fotoUpload";
import { loadTurmaAcessivel } from "../shared/turmaAccess";

export const listCriancasDaTurmaService = async (
  requester: IUsuario,
  turmaId: string,
): Promise<ICrianca[]> => {
  await loadTurmaAcessivel(requester, turmaId);

  const criancas = await CriancaRepository.find({ turmaId }, null, {
    sort: { nome: 1 },
  });
  if (criancas.length === 0) return criancas;

  const agendasHoje = await AgendaRepository.find(
    { turmaId, data: hojeMeiaNoiteBrasil() },
    { criancaId: 1, enviadaEm: 1 },
  );
  const agendaPorCrianca = new Map(
    agendasHoje.map((agenda) => [String(agenda.criancaId), agenda]),
  );

  return withFotoUrls(
    criancas.map((crianca) => {
      const agenda = agendaPorCrianca.get(String(crianca._id));
      return {
        ...crianca,
        agendaRegistradaHoje: Boolean(agenda),
        agendaEnviadaHoje: Boolean(agenda?.enviadaEm),
      };
    }),
  );
};
