import { AvisoRepository } from "../../repositories/aviso.repository";
import { ICreateAvisoPayload, IAviso } from "../../types/avisos";
import { IUsuario } from "../../types/usuarios";
import { enviarNotificacao } from "../notificacoes/enviarNotificacao";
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

  try {
    await enviarNotificacao(
      await destinatariosDaTurmaOuEscola(payload.turmaId),
      {
        titulo: payload.titulo,
        corpo: payload.corpo,
        dados: { avisoId: String(aviso._id) },
      },
    );
  } catch (error) {
    console.error("falha ao notificar novo aviso", {
      avisoId: String(aviso._id),
      error,
    });
  }

  return aviso;
};
