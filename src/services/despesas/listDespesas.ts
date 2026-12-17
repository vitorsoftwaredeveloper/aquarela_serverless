import { DespesaRepository } from "../../repositories/despesa.repository";
import { IDespesa } from "../../types/despesas";
import { filtroPeriodo } from "../../utils/date";

export interface IListDespesasFilters {
  categoria?: string;
  de?: string;
  ate?: string;
}

export const listDespesasService = async (
  filters: IListDespesasFilters,
): Promise<IDespesa[]> =>
  DespesaRepository.find(
    {
      ...(filters.categoria && { categoria: filters.categoria }),
      ...filtroPeriodo("data", filters),
    },
    null,
    { sort: { data: -1 } },
  );
