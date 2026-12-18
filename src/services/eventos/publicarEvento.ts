import { EventoRepository } from "../../repositories/evento.repository";
import { IUsuario } from "../../types/usuarios";
import { enviarNotificacao } from "../notificacoes/enviarNotificacao";
import { notificarSemFalhar } from "../notificacoes/notificarSemFalhar";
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

  await notificarSemFalhar(
    "publicacao de evento",
    { eventoId: String(evento._id) },
    async () =>
      enviarNotificacao(await destinatariosDaTurmaOuEscola(evento.turmaId), {
        titulo: "Aquarela Kids",
        corpo: `Novas fotos do evento ${evento.titulo}`,
        dados: {
          eventoId: String(evento._id),
          url: `/mural?evento=${evento._id}`,
        },
      }),
  );

  return { ...(await buscarEventoComFotos(eventoId)), notificado: true };
};
