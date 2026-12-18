import { AvisoRepository } from "../../repositories/aviso.repository";
import { ICreateAvisoPayload, IAviso } from "../../types/avisos";
import { IUsuario } from "../../types/usuarios";
import { enviarNotificacao } from "../notificacoes/enviarNotificacao";
import { notificarSemFalhar } from "../notificacoes/notificarSemFalhar";
import { destinatariosDaTurmaOuEscola } from "../shared/destinatarios";
import { buscarTurmaDestino } from "../shared/turmaAccess";

export const createAvisoService = async (
  requester: IUsuario,
  payload: ICreateAvisoPayload,
): Promise<IAviso> => {
  if (payload.turmaId) await buscarTurmaDestino(payload.turmaId);

  const aviso = await AvisoRepository.insertOne({
    titulo: payload.titulo,
    corpo: payload.corpo,
    autorId: requester._id,
    turmaId: payload.turmaId,
  });

  await notificarSemFalhar(
    "novo aviso",
    { avisoId: String(aviso._id) },
    async () =>
      enviarNotificacao(await destinatariosDaTurmaOuEscola(payload.turmaId), {
        titulo: payload.titulo,
        corpo: payload.corpo,
        dados: { avisoId: String(aviso._id) },
      }),
  );

  return aviso;
};
