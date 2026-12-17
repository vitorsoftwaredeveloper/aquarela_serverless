import { buscarPagamento as buscarNoProvedor } from "../../libs/mercadopago";
import { MensalidadeRepository } from "../../repositories/mensalidade.repository";
import { PagamentoRepository } from "../../repositories/pagamento.repository";
import { withTransaction } from "../../repositories/transaction";
import { IPagamento } from "../../types/pagamentos";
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

export const sincronizarComProvedor = async (
  providerPaymentId: string,
): Promise<void> => {
  const pagamento = await PagamentoRepository.findOne({ providerPaymentId });

  if (!pagamento) {
    console.warn("MercadoPago sem pagamento correspondente", {
      providerPaymentId,
    });
    return;
  }

  const remoto = await buscarNoProvedor(providerPaymentId);

  if (remoto.status === "approved" && pagamento.status !== "pago") {
    await confirmarPagamento(pagamento);
  }
  if (remoto.status === "refunded") {
    await estornarPagamento(pagamento);
  }
};
