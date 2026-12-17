import { PagamentoRepository } from "../../repositories/pagamento.repository";

export const removerPagamentosNaoPagosService = async (): Promise<{
  removidos: number;
}> => {
  const { deletedCount } = await PagamentoRepository.deleteMany({
    status: { $ne: "pago" },
  });

  return { removidos: deletedCount };
};
