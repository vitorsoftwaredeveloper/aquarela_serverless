import { CriancaRepository } from "../../repositories/crianca.repository";
import {
  IAcessoResponsavelCriado,
  ICrianca,
  IResponsavel,
  IUpdateCriancaPayload,
  IUpdateCriancaResult,
} from "../../types/criancas";
import { IUsuario } from "../../types/usuarios";
import { isValidCpf, onlyDigits } from "../../utils/cpf";
import { httpError, STATUS_CODE } from "../../utils/errors";
import { diaMesDeData } from "../../utils/date";
import { sincronizarMensalidadesNaoPagas } from "../mensalidades/sincronizarMensalidadesNaoPagas";
import { appendAuditoria } from "../shared/auditoriaCrianca";
import {
  assertMutacaoResponsaveis,
  assertPodeEditarCrianca,
} from "../shared/criancaAccess";
import {
  removerFotoDoBucket,
  salvarFotoBase64,
  withFotoUrl,
} from "../shared/fotoCrianca";
import {
  assertEmailsResponsaveisUnicos,
  assertResponsaveisElegiveis,
  ensureResponsavelUsuario,
} from "../shared/responsavelAcesso";
import {
  sincronizarCriancasVinculadas,
  usuarioIdsVinculados,
} from "../shared/vinculoResponsavel";

export const updateCriancaService = async (
  requester: IUsuario,
  criancaId: string,
  payload: IUpdateCriancaPayload,
): Promise<IUpdateCriancaResult> => {
  const crianca = (await CriancaRepository.findById(
    criancaId,
  )) as ICrianca | null;
  if (!crianca) {
    throw httpError(
      STATUS_CODE.NOT_FOUND,
      "NOT_FOUND",
      "Criança não encontrada.",
    );
  }

  assertPodeEditarCrianca(requester, crianca, payload);
  assertMutacaoResponsaveis(requester, crianca, payload);

  if (payload.responsaveis) {
    for (const responsavel of payload.responsaveis) {
      if (!isValidCpf(responsavel.cpf)) {
        throw httpError(
          STATUS_CODE.BAD_REQUEST,
          "INVALID_CPF",
          `CPF do responsável "${responsavel.nome}" inválido.`,
        );
      }
    }
  }

  const acessosResponsaveis: IAcessoResponsavelCriado[] = [];
  let responsaveisComAcesso: IResponsavel[] | undefined;

  if (payload.responsaveis) {
    const porCpfExistente = new Map<string, IResponsavel>(
      crianca.responsaveis.map((responsavel) => [
        onlyDigits(responsavel.cpf),
        responsavel,
      ]),
    );

    assertEmailsResponsaveisUnicos(payload.responsaveis);
    await assertResponsaveisElegiveis(
      payload.responsaveis.filter(
        (responsavel) => !porCpfExistente.has(onlyDigits(responsavel.cpf)),
      ),
    );

    responsaveisComAcesso = [];
    for (const responsavel of payload.responsaveis) {
      const existente = porCpfExistente.get(onlyDigits(responsavel.cpf));

      if (existente) {
        responsaveisComAcesso.push({
          ...responsavel,
          usuarioId: existente.usuarioId,
        });
        continue;
      }

      const { usuarioId, acessoCriado } =
        await ensureResponsavelUsuario(responsavel);
      if (acessoCriado) acessosResponsaveis.push(acessoCriado);
      responsaveisComAcesso.push({ ...responsavel, usuarioId });
    }
  }

  const camposAlterados = Object.keys(payload);
  const { foto, consentimentoImagem, ...camposDiretos } = payload;
  const update: Record<string, unknown> = {
    ...camposDiretos,
    ...(responsaveisComAcesso && { responsaveis: responsaveisComAcesso }),
    ...(payload.dataNascimento && {
      dataNascimento: new Date(payload.dataNascimento),
      nascimentoDiaMes: diaMesDeData(new Date(payload.dataNascimento)),
    }),
    ...(consentimentoImagem !== undefined && {
      consentimentoImagem: {
        aceito: consentimentoImagem,
        aceitoEm: new Date(),
        registradoPor: requester._id,
      },
    }),
  };

  // Grava a imagem antes do update: se o S3 falhar, o cadastro fica intacto.
  const fotoAnterior = crianca.foto;
  if (foto) {
    update.foto = await salvarFotoBase64(criancaId, foto);
  }

  if (camposAlterados.length > 0) {
    update.auditoria = appendAuditoria(crianca, requester._id, camposAlterados);
  }

  await CriancaRepository.updateOne({ _id: criancaId }, { $set: update });

  if (payload.financeiro) {
    await sincronizarMensalidadesNaoPagas(criancaId, payload.financeiro);
  }

  // Só depois da troca gravada, para não perder a foto antiga se o update falhar.
  if (foto && fotoAnterior && fotoAnterior !== update.foto) {
    await removerFotoDoBucket(fotoAnterior);
  }

  if (responsaveisComAcesso) {
    await sincronizarCriancasVinculadas(
      String(crianca._id),
      usuarioIdsVinculados(crianca.responsaveis),
      usuarioIdsVinculados(responsaveisComAcesso),
    );
  }

  const criancaAtualizada = withFotoUrl(
    (await CriancaRepository.findById(criancaId)) as ICrianca,
  ) as Promise<ICrianca>;

  return {
    crianca: await criancaAtualizada,
    acessosResponsaveis,
  };
};
