import { PagamentoRepository } from "../../repositories/pagamento.repository";
import { IPagamento } from "../../types/pagamentos";
import { exigirEncontrado } from "../../utils/errors";

export const buscarPagamento = async (
  filtro: { _id: string } | { txid: string },
): Promise<IPagamento> =>
  exigirEncontrado(
    await PagamentoRepository.findOne(filtro),
    "Pagamento não encontrado.",
  );
