import { CriancaRepository } from "../../repositories/crianca.repository";
import { isGestao } from "../../types/auth";
import { ICrianca, IResponsavel } from "../../types/criancas";
import { IUsuario } from "../../types/usuarios";
import { onlyDigits } from "../../utils/cpf";
import { exigirEncontrado, httpError, STATUS_CODE } from "../../utils/errors";
import { assertSemCamposExclusivos } from "./camposExclusivos";
import { assertProfessorDaTurma } from "./turmaAccess";

/**
 * Vínculo responsável ↔ criança. Duas fontes porque `criancasVinculadas` no
 * usuário é um atalho de leitura que crianças antigas podem não ter — o
 * `usuarioId` gravado no responsável embutido cobre esses casos.
 */
export const isResponsavelDaCrianca = (
  crianca: ICrianca,
  usuario: IUsuario,
): boolean =>
  crianca.responsaveis.some(
    (responsavel) => String(responsavel.usuarioId ?? "") === String(usuario._id),
  ) ||
  (usuario.criancasVinculadas ?? []).some(
    (id) => String(id) === String(crianca._id),
  );

export const buscarCrianca = async (criancaId: string): Promise<ICrianca> =>
  exigirEncontrado(
    await CriancaRepository.findById(criancaId),
    "Criança não encontrada.",
  );

export const assertResponsavelDaCrianca = (
  requester: IUsuario,
  crianca: ICrianca,
): void => {
  if (!isResponsavelDaCrianca(crianca, requester)) {
    throw httpError(
      STATUS_CODE.FORBIDDEN,
      "FORBIDDEN",
      "Acesso permitido apenas ao próprio filho.",
    );
  }
};

const assertProfessorDaCrianca = async (
  requester: IUsuario,
  crianca: ICrianca,
): Promise<void> => {
  if (!crianca.turmaId) {
    throw httpError(
      STATUS_CODE.CONFLICT,
      "CRIANCA_SEM_TURMA",
      "Criança não está vinculada a uma turma.",
    );
  }
  await assertProfessorDaTurma(requester, crianca.turmaId);
};

export const loadCriancaDaTurmaDoProfessor = async (
  requester: IUsuario,
  criancaId: string,
): Promise<ICrianca> => {
  const crianca = await buscarCrianca(criancaId);
  await assertProfessorDaCrianca(requester, crianca);
  return crianca;
};

export const loadCriancaAcessivel = async (
  requester: IUsuario,
  criancaId: string,
): Promise<ICrianca> => {
  const crianca = await buscarCrianca(criancaId);

  if (requester.papel === "professor") {
    await assertProfessorDaCrianca(requester, crianca);
  }
  if (requester.papel === "responsavel") {
    assertResponsavelDaCrianca(requester, crianca);
  }

  return crianca;
};

/**
 * Campos que só o admin altera. `financeiro` fora daqui deixaria o
 * responsável baixar a própria mensalidade.
 */
const CAMPOS_EXCLUSIVOS_ADMIN = ["financeiro"] as const;

export const assertPodeEditarCrianca = (
  requester: IUsuario,
  crianca: ICrianca,
  payload: Partial<Record<(typeof CAMPOS_EXCLUSIVOS_ADMIN)[number], unknown>>,
): void => {
  if (isGestao(requester.papel)) return;

  assertResponsavelDaCrianca(requester, crianca);
  assertSemCamposExclusivos(payload, CAMPOS_EXCLUSIVOS_ADMIN);
};

const podeRetirarExclusivoAdmin = () =>
  httpError(
    STATUS_CODE.FORBIDDEN,
    "PODE_RETIRAR_EXCLUSIVO_ADMIN",
    "Apenas a administração pode autorizar quem pode retirar a criança.",
  );

const responsavelExclusivoAdmin = () =>
  httpError(
    STATUS_CODE.FORBIDDEN,
    "RESPONSAVEL_EXCLUSIVO_ADMIN",
    "Apenas a administração pode adicionar um novo responsável.",
  );

export const assertMutacaoResponsaveis = (
  requester: IUsuario,
  crianca: Pick<ICrianca, "responsaveis">,
  payload: Partial<Pick<ICrianca, "responsaveis">>,
): void => {
  if (isGestao(requester.papel) || !payload.responsaveis) return;

  const porCpf = new Map<string, IResponsavel>(
    crianca.responsaveis.map((responsavel) => [
      onlyDigits(responsavel.cpf),
      responsavel,
    ]),
  );
  const porUsuarioId = new Map<string, IResponsavel>(
    crianca.responsaveis
      .filter((responsavel) => responsavel.usuarioId)
      .map((responsavel) => [String(responsavel.usuarioId), responsavel]),
  );
  const casados = new Set<IResponsavel>();

  for (const novo of payload.responsaveis) {
    const porCpfMatch = porCpf.get(onlyDigits(novo.cpf));
    const porUsuarioIdMatch = novo.usuarioId
      ? porUsuarioId.get(String(novo.usuarioId))
      : undefined;

    if (
      porCpfMatch &&
      porUsuarioIdMatch &&
      porCpfMatch !== porUsuarioIdMatch
    ) {
      throw responsavelExclusivoAdmin();
    }

    const existente = porCpfMatch ?? porUsuarioIdMatch;

    if (!existente) {
      throw responsavelExclusivoAdmin();
    }

    casados.add(existente);

    if (
      String(existente.usuarioId ?? "") !== String(novo.usuarioId ?? "") ||
      existente.podeRetirar !== novo.podeRetirar
    ) {
      throw podeRetirarExclusivoAdmin();
    }
  }

  for (const antigo of crianca.responsaveis) {
    if (antigo.podeRetirar && !casados.has(antigo)) {
      throw podeRetirarExclusivoAdmin();
    }
  }
};
