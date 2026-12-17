import { ClientSession } from "mongoose";
import { MensalidadeRepository } from "../../repositories/mensalidade.repository";
import { PagamentoRepository } from "../../repositories/pagamento.repository";
import { IMensalidade, StatusMensalidade } from "../../types/mensalidades";
import { exigirEncontrado, httpError, STATUS_CODE } from "../../utils/errors";

export const buscarMensalidade = async (
  mensalidadeId: string,
): Promise<IMensalidade> =>
  exigirEncontrado(
    await MensalidadeRepository.findById(mensalidadeId),
    "Mensalidade não encontrada.",
  );

const mensalidadePagaError = () =>
  httpError(
    STATUS_CODE.CONFLICT,
    "MENSALIDADE_PAGA",
    "Esta mensalidade já está paga.",
  );

const STATUS_NAO_PAGAVEIS: StatusMensalidade[] = ["pago", "cancelado"];

export const assertMensalidadePagavel = ({
  status,
}: Pick<IMensalidade, "status">): void => {
  if (status === "pago") throw mensalidadePagaError();
  if (status === "cancelado") {
    throw httpError(
      STATUS_CODE.CONFLICT,
      "MENSALIDADE_CANCELADA",
      "Esta mensalidade está cancelada.",
    );
  }
};

interface IBaixa {
  mensalidadeId: string;
  pagamentoId: string;
}

const registrarBaixa = async (
  { mensalidadeId, pagamentoId }: IBaixa,
  statusRecusados: StatusMensalidade[],
  session: ClientSession,
): Promise<boolean> => {
  const { matchedCount } = await MensalidadeRepository.updateOne(
    { _id: mensalidadeId, status: { $nin: statusRecusados } },
    {
      $set: { status: "pago", pagamentoId },
      $unset: { inadimplenteDesde: "" },
    },
    { session },
  );
  await PagamentoRepository.updateMany(
    { mensalidadeId, status: "pendente", _id: { $ne: pagamentoId } },
    { $set: { status: "expirado" } },
    { session },
  );
  return matchedCount > 0;
};

export const baixarMensalidade = async (
  baixa: IBaixa,
  session: ClientSession,
): Promise<void> => {
  await registrarBaixa(baixa, [], session);
};

export const baixarMensalidadePagavel = async (
  baixa: IBaixa,
  session: ClientSession,
): Promise<void> => {
  if (!(await registrarBaixa(baixa, STATUS_NAO_PAGAVEIS, session))) {
    throw mensalidadePagaError();
  }
};
