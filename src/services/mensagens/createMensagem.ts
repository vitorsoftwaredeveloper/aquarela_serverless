import { MensagemRepository } from "../../repositories/mensagem.repository";
import { ProfessorRepository } from "../../repositories/professor.repository";
import { TurmaRepository } from "../../repositories/turma.repository";
import { ICrianca } from "../../types/criancas";
import { ICreateMensagemPayload, IMensagem } from "../../types/mensagens";
import { IUsuario } from "../../types/usuarios";
import { loadCriancaAcessivel } from "../shared/criancaAccess";
import { validarAnexosVinculados } from "../anexos/validarAnexoVinculado";
import { enviarNotificacao } from "../notificacoes/enviarNotificacao";
import { notificarSemFalhar } from "../notificacoes/notificarSemFalhar";
import { ComAnexosUrl, withAnexosUrl } from "../shared/arquivos";
import { usuarioIdsVinculados } from "../shared/destinatarios";

const resolveDestinatarios = async (
  autor: IUsuario,
  crianca: ICrianca,
): Promise<string[]> => {
  if (autor.papel !== "responsavel") {
    return usuarioIdsVinculados(crianca.responsaveis);
  }
  if (!crianca.turmaId) return [];

  const turma = await TurmaRepository.findById(crianca.turmaId);
  if (!turma) return [];

  return usuarioIdsVinculados(
    await ProfessorRepository.find({ _id: { $in: turma.professorIds } }),
  );
};

export const createMensagemService = async (
  requester: IUsuario,
  payload: ICreateMensagemPayload,
): Promise<ComAnexosUrl<IMensagem>> => {
  const crianca = await loadCriancaAcessivel(requester, payload.criancaId);

  await validarAnexosVinculados("mensagem", payload.anexos);

  const mensagem = await MensagemRepository.insertOne({
    criancaId: crianca._id,
    turmaId: crianca.turmaId ?? undefined,
    autorId: requester._id,
    autorNome: requester.nome,
    autorPapel: requester.papel as "professor" | "responsavel",
    corpo: payload.corpo,
    anexos: payload.anexos ?? [],
  });

  await notificarSemFalhar(
    "novo recado",
    { mensagemId: String(mensagem._id) },
    async () => {
      const destinatarios = await resolveDestinatarios(requester, crianca);
      const url =
        requester.papel === "responsavel"
          ? `/professor/recados/${crianca._id}`
          : `/recados/${crianca._id}`;
      await enviarNotificacao(destinatarios, {
        titulo: "Novo recado",
        corpo: `Novo recado sobre ${crianca.nome}`,
        dados: {
          mensagemId: String(mensagem._id),
          criancaId: String(crianca._id),
          url,
        },
      });
    },
  );

  return withAnexosUrl(mensagem);
};
