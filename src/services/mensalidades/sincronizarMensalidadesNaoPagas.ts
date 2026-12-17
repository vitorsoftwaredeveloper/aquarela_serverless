import { MensalidadeRepository } from "../../repositories/mensalidade.repository";
import { PagamentoRepository } from "../../repositories/pagamento.repository";
import { IFinanceiroCrianca } from "../../types/criancas";
import { STATUS_EM_ABERTO } from "../../types/mensalidades";
import { hojeMeiaNoiteBrasil } from "../../utils/date";

export const sincronizarMensalidadesNaoPagas = async (
  criancaId: string,
  financeiro: IFinanceiroCrianca,
): Promise<number> => {
  const filtroNaoPagas = { criancaId, status: { $ne: "pago" } };

  const naoPagas = await MensalidadeRepository.find(filtroNaoPagas, {
    _id: 1,
  });

  if (naoPagas.length === 0) return 0;

  const hoje = hojeMeiaNoiteBrasil();

  await MensalidadeRepository.updateMany(
    filtroNaoPagas,
    [
      {
        $set: {
          valor: financeiro.valorMensalidade,
          vencimento: {
            $dateFromParts: {
              year: "$ano",
              month: "$mes",
              day: financeiro.diaVencimento,
            },
          },
        },
      },
      {
        $set: {
          status: {
            $cond: [
              { $in: ["$status", STATUS_EM_ABERTO] },
              {
                $cond: [{ $lt: ["$vencimento", hoje] }, "atrasado", "aberto"],
              },
              "$status",
            ],
          },
        },
      },
    ],
    { updatePipeline: true },
  );

  await PagamentoRepository.deleteMany({
    mensalidadeId: { $in: naoPagas.map((mensalidade) => mensalidade._id) },
    status: { $ne: "pago" },
    valor: { $ne: financeiro.valorMensalidade },
  });

  return naoPagas.length;
};
