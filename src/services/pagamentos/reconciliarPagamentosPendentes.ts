import { PagamentoRepository } from "../../repositories/pagamento.repository";
import { cobrancaPixVencida } from "./validadePix";
import { sincronizarComProvedor } from "./sincronizarComProvedor";

export const reconciliarPagamentosPendentesService = async (): Promise<{
  verificados: number;
  confirmados: number;
  removidos: number;
}> => {
  const pendentes = await PagamentoRepository.find({
    status: "pendente",
    providerPaymentId: { $exists: true },
  });

  let confirmados = 0;
  let removidos = 0;
  for (const pagamento of pendentes) {
    try {
      await sincronizarComProvedor(pagamento.providerPaymentId as string);

      const atualizado = await PagamentoRepository.findById(pagamento._id);

      if (!atualizado || atualizado.status !== "pendente") {
        confirmados += 1;
        continue;
      }

      if (cobrancaPixVencida(atualizado, new Date())) {
        await PagamentoRepository.deleteOne({ _id: atualizado._id });
        removidos += 1;
      } else {
        await PagamentoRepository.updateOne(
          { _id: atualizado._id },
          {
            $set: {
              tentativasReconciliacao:
                (atualizado.tentativasReconciliacao ?? 0) + 1,
            },
          },
        );
      }
    } catch (error) {
      console.error("reconciliarPagamentosPendentes falhou", {
        pagamentoId: pagamento._id,
        providerPaymentId: pagamento.providerPaymentId,
        message: (error as Error)?.message,
      });
    }
  }

  return { verificados: pendentes.length, confirmados, removidos };
};
