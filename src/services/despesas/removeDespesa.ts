import { DespesaRepository } from "../../repositories/despesa.repository";
import { buscarDespesa } from "./buscarDespesa";

export const removeDespesaService = async (despesaId: string): Promise<void> => {
  await buscarDespesa(despesaId);
  await DespesaRepository.deleteOne({ _id: despesaId });
};
