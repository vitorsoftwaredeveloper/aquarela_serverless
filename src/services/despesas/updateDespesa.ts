import { DespesaRepository } from "../../repositories/despesa.repository";
import { IDespesa, IUpdateDespesaPayload } from "../../types/despesas";
import { buscarDespesa } from "./buscarDespesa";

export const updateDespesaService = async (
  despesaId: string,
  payload: IUpdateDespesaPayload,
): Promise<IDespesa> => {
  await buscarDespesa(despesaId);

  await DespesaRepository.updateOne(
    { _id: despesaId },
    {
      $set: {
        ...payload,
        ...(payload.data && { data: new Date(payload.data) }),
      },
    },
  );

  return buscarDespesa(despesaId);
};
