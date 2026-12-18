import { randomUUID } from "crypto";
import {
  buscarPagamento as buscarNoProvedor,
  IPagamentoMercadoPago,
} from "../../libs/mercadopago";
import { MensalidadeRepository } from "../../repositories/mensalidade.repository";
import { PagamentoRepository } from "../../repositories/pagamento.repository";
import { withTransaction } from "../../repositories/transaction";
import { IPagamento } from "../../types/pagamentos";
import { isDuplicateKeyError } from "../../utils/errors";
import { baixarMensalidade } from "./mensalidadeAPagar";

const confirmarPagamento = (pagamento: IPagamento): Promise<void> =>
  withTransaction(async (session) => {
    const { modifiedCount } = await PagamentoRepository.updateOne(
      { _id: pagamento._id, status: { $ne: "pago" } },
      {
        $set: { status: "pago", pagoEm: new Date() },
        $unset: { qrBase64: "", pixCopiaECola: "" },
      },
      { session },
    );
    if (modifiedCount === 0) return;

    await baixarMensalidade(
      {
        mensalidadeId: pagamento.mensalidadeId,
        pagamentoId: pagamento._id,
      },
      session,
    );
  });

const estornarPagamento = (pagamento: IPagamento): Promise<void> =>
  withTransaction(async (session) => {
    await MensalidadeRepository.updateOne(
      { _id: pagamento.mensalidadeId, pagamentoId: pagamento._id },
      { $set: { status: "aberto" }, $unset: { pagamentoId: "" } },
      { session },
    );
    await PagamentoRepository.deleteOne({ _id: pagamento._id }, { session });
  });

const registrarPagamentoSemReserva = async (
  providerPaymentId: string,
  remoto: IPagamentoMercadoPago,
): Promise<void> => {
  const mensalidade =
    remoto.mensalidadeId &&
    (await MensalidadeRepository.findById(remoto.mensalidadeId));

  if (!mensalidade) {
    console.error("MercadoPago aprovado sem mensalidade correspondente", {
      providerPaymentId,
    });
    return;
  }

  try {
    await withTransaction(async (session) => {
      const pagamento = await PagamentoRepository.insertOne(
        {
          mensalidadeId: mensalidade._id,
          criancaId: mensalidade.criancaId,
          metodo: "pix",
          provedor: "mercadopago",
          txid: randomUUID(),
          providerPaymentId,
          valor: remoto.valor ?? mensalidade.valor,
          status: "pago",
          pagoEm: new Date(),
        },
        { session },
      );

      if (mensalidade.status === "pago") {
        console.error("PIX aprovado para mensalidade já paga", {
          providerPaymentId,
          mensalidadeId: String(mensalidade._id),
        });
        return;
      }

      await baixarMensalidade(
        { mensalidadeId: mensalidade._id, pagamentoId: pagamento._id },
        session,
      );
    });
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
  }
};

export const sincronizarComProvedor = async (
  providerPaymentId: string,
): Promise<void> => {
  const pagamento = await PagamentoRepository.findOne({ providerPaymentId });
  const remoto = await buscarNoProvedor(providerPaymentId);

  if (!pagamento) {
    if (remoto.status === "approved") {
      await registrarPagamentoSemReserva(providerPaymentId, remoto);
    }
    return;
  }

  if (remoto.status === "approved" && pagamento.status !== "pago") {
    await confirmarPagamento(pagamento);
  }
  if (remoto.status === "refunded") {
    await estornarPagamento(pagamento);
  }
};
