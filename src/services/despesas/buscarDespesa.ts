import { DespesaRepository } from "../../repositories/despesa.repository";
import { IDespesa } from "../../types/despesas";
import { exigirEncontrado } from "../../utils/errors";

export const buscarDespesa = async (despesaId: string): Promise<IDespesa> =>
  exigirEncontrado(
    await DespesaRepository.findById(despesaId),
    "Despesa não encontrada.",
  );
