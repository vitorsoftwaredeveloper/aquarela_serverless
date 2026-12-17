import { randomUUID } from "crypto";
import { PagamentoRepository } from "../../repositories/pagamento.repository";
import { withTransaction } from "../../repositories/transaction";
import {
  ICreatePagamentoManualPayload,
  IPagamento,
} from "../../types/pagamentos";
import { IUsuario } from "../../types/usuarios";
import {
  assertMensalidadePagavel,
  baixarMensalidadePagavel,
  buscarMensalidade,
} from "./mensalidadeAPagar";

export const createPagamentoManualService = async (
  requester: IUsuario,
  payload: ICreatePagamentoManualPayload,
): Promise<IPagamento> => {
  const mensalidade = await buscarMensalidade(payload.mensalidadeId);
  assertMensalidadePagavel(mensalidade);

  return withTransaction(async (session) => {
    const pagamento = await PagamentoRepository.insertOne(
      {
        mensalidadeId: mensalidade._id,
        criancaId: mensalidade.criancaId,
        metodo: "dinheiro",
        provedor: "manual",
        txid: randomUUID(),
        valor: payload.valor,
        status: "pago",
        pagoEm: new Date(),
        recebidoPor: requester._id,
      },
      { session },
    );

    await baixarMensalidadePagavel(
      { mensalidadeId: mensalidade._id, pagamentoId: pagamento._id },
      session,
    );

    return pagamento;
  });
};
