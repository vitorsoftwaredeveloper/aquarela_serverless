import { EventoRepository } from "../../repositories/evento.repository";
import { IUsuario } from "../../types/usuarios";
import { enviarNotificacao } from "../notificacoes/enviarNotificacao";
import { destinatariosDaTurmaOuEscola } from "../shared/destinatarios";
import { loadEventoGerenciavel } from "../shared/eventoAccess";
import {
  buscarEventoComFotos,
  IEventoComFotosUrl,
  withFotosUrl,
} from "./eventoComFotos";

export const publicarEventoService = async (
  requester: IUsuario,
  eventoId: string,
): Promise<IEventoComFotosUrl & { notificado: boolean }> => {
  const evento = await loadEventoGerenciavel(requester, eventoId);

  if (evento.publicadoEm) {
    return { ...(await withFotosUrl(evento)), notificado: false };
  }

  await EventoRepository.updateOne(
    { _id: eventoId },
    { $set: { publicado: true, publicadoEm: new Date() } },
  );

  try {
    await enviarNotificacao(await destinatariosDaTurmaOuEscola(evento.turmaId), {
      titulo: "Aquarela Kids",
      corpo: `Novas fotos do evento ${evento.titulo}`,
      dados: {
        eventoId: String(evento._id),
        url: `/mural?evento=${evento._id}`,
      },
    });
  } catch (error) {
    console.error("falha ao notificar publicacao de evento", {
      eventoId: String(evento._id),
      error,
    });
  }

  return { ...(await buscarEventoComFotos(eventoId)), notificado: true };
};
