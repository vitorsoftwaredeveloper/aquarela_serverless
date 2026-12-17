import { AvisoRepository } from "../../repositories/aviso.repository";
import { CriancaRepository } from "../../repositories/crianca.repository";
import { EventoRepository } from "../../repositories/evento.repository";
import { PlanoAulaRepository } from "../../repositories/planoAula.repository";
import { TurmaRepository } from "../../repositories/turma.repository";
import { httpError, STATUS_CODE } from "../../utils/errors";
import { removerArquivos } from "../shared/arquivos";
import { buscarTurma } from "../shared/turmaAccess";

export const removeTurmaService = async (turmaId: string): Promise<void> => {
  await buscarTurma(turmaId);

  if ((await CriancaRepository.count({ turmaId })) > 0) {
    throw httpError(
      STATUS_CODE.CONFLICT,
      "TURMA_COM_CRIANCAS_VINCULADAS",
      "Não é possível remover: há crianças vinculadas a esta turma. Realoque-as antes.",
    );
  }

  const eventos = await EventoRepository.find({ turmaId }, { fotos: 1 });

  await AvisoRepository.deleteMany({ turmaId });
  await PlanoAulaRepository.deleteMany({ turmaId });
  await EventoRepository.deleteMany({ turmaId });
  await removerArquivos(eventos.flatMap((evento) => evento.fotos ?? []));

  await TurmaRepository.deleteOne({ _id: turmaId });
};
