import { PagamentoRepository } from "../../repositories/pagamento.repository";
import { inicioDasCobrancasValidas } from "./validadePix";

export const removerPagamentosNaoPagosService = async (): Promise<{
  removidos: number;
}> => {
  const { deletedCount } = await PagamentoRepository.deleteMany({
    status: { $ne: "pago" },
    createdAt: { $lt: inicioDasCobrancasValidas(new Date()) },
  });

  return { removidos: deletedCount };
};
