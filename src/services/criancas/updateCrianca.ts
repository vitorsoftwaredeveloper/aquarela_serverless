import { CriancaRepository } from "../../repositories/crianca.repository";
import {
  IUpdateCriancaPayload,
  IUpdateCriancaResult,
} from "../../types/criancas";
import { IUsuario } from "../../types/usuarios";
import { diaMesDeData } from "../../utils/date";
import { sincronizarMensalidadesNaoPagas } from "../mensalidades/sincronizarMensalidadesNaoPagas";
import { removerArquivo } from "../shared/arquivos";
import { appendAuditoria } from "../shared/auditoriaCrianca";
import {
  assertMutacaoResponsaveis,
  assertPodeEditarCrianca,
  buscarCrianca,
} from "../shared/criancaAccess";
import { usuarioIdsVinculados } from "../shared/destinatarios";
import { salvarFotoBase64, withFotoUrl } from "../shared/fotoUpload";
import {
  assertCpfsResponsaveis,
  assertResponsaveisElegiveis,
  gravarComAcessos,
} from "../shared/responsavelAcesso";
import { isGestao } from "../../types/auth";
import {
  propagarContatosAlterados,
  sincronizarCriancasVinculadas,
} from "../shared/vinculoResponsavel";

export const updateCriancaService = async (
  requester: IUsuario,
  criancaId: string,
  payload: IUpdateCriancaPayload,
): Promise<IUpdateCriancaResult> => {
  const crianca = await buscarCrianca(criancaId);

  assertPodeEditarCrianca(requester, crianca, payload);
  assertMutacaoResponsaveis(requester, crianca, payload);

  if (payload.responsaveis) {
    assertCpfsResponsaveis(payload.responsaveis);
    await assertResponsaveisElegiveis(
      payload.responsaveis,
      crianca.responsaveis,
    );
  }

  const camposAlterados = Object.keys(payload);
  const { foto, consentimentoImagem, ...camposDiretos } = payload;
  const dataNascimento =
    payload.dataNascimento && new Date(payload.dataNascimento);

  const { responsaveis, acessosCriados } = await gravarComAcessos(
    payload.responsaveis,
    crianca.responsaveis,
    async (vinculados) => {
      await CriancaRepository.updateOne(
        { _id: criancaId },
        {
          $set: {
            ...camposDiretos,
            ...(vinculados && { responsaveis: vinculados }),
            ...(dataNascimento && {
              dataNascimento,
              nascimentoDiaMes: diaMesDeData(dataNascimento),
            }),
            ...(consentimentoImagem !== undefined && {
              consentimentoImagem: {
                aceito: consentimentoImagem,
                aceitoEm: new Date(),
                registradoPor: requester._id,
              },
            }),
            ...(foto && {
              foto: await salvarFotoBase64("criancas", criancaId, foto),
            }),
            ...(camposAlterados.length > 0 && {
              auditoria: appendAuditoria(
                crianca,
                requester._id,
                camposAlterados,
              ),
            }),
          },
        },
      );
    },
  );

  if (payload.financeiro) {
    await sincronizarMensalidadesNaoPagas(criancaId, payload.financeiro);
  }

  if (foto) await removerArquivo(crianca.foto);

  if (responsaveis) {
    await sincronizarCriancasVinculadas(
      String(crianca._id),
      usuarioIdsVinculados(crianca.responsaveis),
      usuarioIdsVinculados(responsaveis),
    );
    await propagarContatosAlterados(
      requester,
      isGestao(requester.papel),
      crianca.responsaveis,
      responsaveis,
    );
  }

  return {
    crianca: await withFotoUrl(await buscarCrianca(criancaId)),
    acessosResponsaveis: acessosCriados,
  };
};
