import { randomUUID } from "crypto";
import { PagamentoRepository } from "../../repositories/pagamento.repository";
import { criarCobrancaPix, VALIDADE_PIX_MINUTOS } from "../../libs/mercadopago";
import { IPagamento } from "../../types/pagamentos";
import { IUsuario } from "../../types/usuarios";
import { loadCriancaAcessivel } from "../shared/criancaAccess";
import { httpError, isDuplicateKeyError, STATUS_CODE } from "../../utils/errors";
import { buscarPagamento } from "./buscarPagamento";
import { assertMensalidadePagavel, buscarMensalidade } from "./mensalidadeAPagar";

export const createPagamentoService = async (
  requester: IUsuario,
  mensalidadeId: string,
): Promise<IPagamento> => {
  const mensalidade = await buscarMensalidade(mensalidadeId);
  await loadCriancaAcessivel(requester, mensalidade.criancaId);
  assertMensalidadePagavel(mensalidade);

  const pendente = await PagamentoRepository.findOne({
    mensalidadeId,
    status: "pendente",
  });
  if (pendente) {
    throw httpError(
      STATUS_CODE.CONFLICT,
      "PAGAMENTO_PENDENTE",
      `Já existe um pagamento pendente para esta mensalidade. Aguarde a resolução do pagamento até ${VALIDADE_PIX_MINUTOS} minutos após a criação.`,
    );
  }

  let reserva: IPagamento;
  try {
    reserva = await PagamentoRepository.insertOne({
      mensalidadeId,
      criancaId: mensalidade.criancaId,
      metodo: "pix",
      provedor: "mercadopago",
      txid: randomUUID(),
      valor: mensalidade.valor,
      status: "pendente",
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw httpError(
        STATUS_CODE.CONFLICT,
        "PAGAMENTO_PENDENTE",
        "Já existe um pagamento pendente para esta mensalidade.",
      );
    }
    throw error;
  }

  try {
    const cobranca = await criarCobrancaPix({
      valor: mensalidade.valor,
      descricao: `Mensalidade ${mensalidade.mes}/${mensalidade.ano}`,
      payerEmail: requester.email,
      mensalidadeId: String(mensalidade._id),
    });

    await PagamentoRepository.updateOne(
      { _id: reserva._id },
      {
        $set: {
          providerPaymentId: cobranca.providerPaymentId,
          pixCopiaECola: cobranca.pixCopiaECola,
          qrBase64: cobranca.qrBase64,
        },
      },
    );

    return await buscarPagamento({ _id: reserva._id });
  } catch (error) {
    // MercadoPago falhou: remove a reserva pra não deixar um pendente sem QR
    // travando o índice único (e a próxima tentativa do responsável).
    await PagamentoRepository.deleteOne({ _id: reserva._id });
    throw error;
  }
};
