import { Types } from "mongoose";
import { hashForLookup } from "../../libs/crypto";
import { CriancaRepository } from "../../repositories/crianca.repository";
import { MensalidadeRepository } from "../../repositories/mensalidade.repository";
import {
  ICreateCriancaPayload,
  ICreateCriancaResult,
  IResponsavel,
} from "../../types/criancas";
import { IUsuario } from "../../types/usuarios";
import { isValidCpf } from "../../utils/cpf";
import { diaMesDeData } from "../../utils/date";
import {
  httpError,
  isDuplicateKeyError,
  STATUS_CODE,
} from "../../utils/errors";
import { gerarMensalidadesIniciais } from "../mensalidades/gerarMensalidades";
import { removerArquivo } from "../shared/arquivos";
import { buscarCrianca } from "../shared/criancaAccess";
import { usuarioIdsVinculados } from "../shared/destinatarios";
import {
  salvarFotoBase64,
  validarFotoBase64,
  withFotoUrl,
} from "../shared/fotoUpload";
import {
  assertCpfsResponsaveis,
  assertResponsaveisElegiveis,
  gravarComAcessos,
} from "../shared/responsavelAcesso";
import { buscarTurma } from "../shared/turmaAccess";
import { sincronizarCriancasVinculadas } from "../shared/vinculoResponsavel";

const cpfEmUsoError = () =>
  httpError(
    STATUS_CODE.CONFLICT,
    "CPF_IN_USE",
    "Já existe uma criança cadastrada com este CPF.",
  );

const assertPodeCadastrar = async (
  payload: ICreateCriancaPayload,
): Promise<void> => {
  if (!isValidCpf(payload.cpf)) {
    throw httpError(
      STATUS_CODE.BAD_REQUEST,
      "INVALID_CPF",
      "CPF da criança inválido.",
    );
  }

  if (!payload.consentimentoLgpd) {
    throw httpError(
      STATUS_CODE.UNPROCESSABLE_ENTITY,
      "CONSENTIMENTO_LGPD_OBRIGATORIO",
      "É necessário confirmar o consentimento LGPD para cadastrar a criança.",
    );
  }

  assertCpfsResponsaveis(payload.responsaveis);
  if (payload.turmaId) await buscarTurma(payload.turmaId);

  const cpfHash = await hashForLookup(payload.cpf);
  if (await CriancaRepository.findOne({ cpfHash })) throw cpfEmUsoError();

  await assertResponsaveisElegiveis(payload.responsaveis, []);
  if (payload.foto) validarFotoBase64(payload.foto);
};

const gravarCadastro = async (
  criancaId: Types.ObjectId,
  requester: IUsuario,
  payload: ICreateCriancaPayload,
  responsaveis: IResponsavel[],
): Promise<void> => {
  const foto =
    payload.foto &&
    (await salvarFotoBase64("criancas", String(criancaId), payload.foto));
  const dataNascimento = new Date(payload.dataNascimento);

  try {
    const crianca = await CriancaRepository.insertOne({
      _id: criancaId,
      nome: payload.nome,
      dataNascimento,
      nascimentoDiaMes: diaMesDeData(dataNascimento),
      cpf: payload.cpf,
      foto,
      turmaId: payload.turmaId ?? null,
      responsaveis,
      saude: payload.saude ?? {},
      financeiro: payload.financeiro,
      consentimentoLgpd: { aceito: true, aceitoEm: new Date() },
      consentimentoImagem: payload.consentimentoImagem
        ? {
            aceito: true,
            aceitoEm: new Date(),
            registradoPor: requester._id,
          }
        : undefined,
      auditoria: [],
    });

    await gerarMensalidadesIniciais(crianca);
  } catch (error) {
    await MensalidadeRepository.deleteMany({ criancaId });
    await CriancaRepository.deleteOne({ _id: criancaId });
    await removerArquivo(foto);
    throw isDuplicateKeyError(error) ? cpfEmUsoError() : error;
  }
};

export const createCriancaService = async (
  requester: IUsuario,
  payload: ICreateCriancaPayload,
): Promise<ICreateCriancaResult> => {
  await assertPodeCadastrar(payload);

  const criancaId = new Types.ObjectId();
  const { responsaveis, acessosCriados } = await gravarComAcessos(
    payload.responsaveis,
    [],
    (vinculados = []) =>
      gravarCadastro(criancaId, requester, payload, vinculados),
  );

  await sincronizarCriancasVinculadas(
    String(criancaId),
    [],
    usuarioIdsVinculados(responsaveis),
  );

  return {
    crianca: await withFotoUrl(await buscarCrianca(String(criancaId))),
    acessosResponsaveis: acessosCriados,
  };
};
