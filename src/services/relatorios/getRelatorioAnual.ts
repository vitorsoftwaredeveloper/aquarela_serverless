import { RelatorioAnualRepository } from "../../repositories/relatorioAnual.repository";
import { anosComPagamento } from "../financeiro/anoFinanceiro";
import { calcularRelatorioAnual } from "./gerarRelatorioAnual";
import { IRelatorioAnualResponse } from "../../types/relatorios";
import { hojeMeiaNoiteBrasil } from "../../utils/date";

const listarAnosDisponiveis = async (): Promise<number[]> => {
  const [consolidados, comPagamento] = await Promise.all([
    RelatorioAnualRepository.find({}, { ano: 1 }),
    anosComPagamento(),
  ]);

  const anos = new Set([
    hojeMeiaNoiteBrasil().getUTCFullYear(),
    ...consolidados.map((item) => item.ano),
    ...comPagamento,
  ]);

  return [...anos].sort((a, b) => b - a);
};

/**
 * Ano fechado pelo cron `limparDadosAnoAnterior` tem snapshot em
 * `relatoriosAnuais` e é servido de lá — os `pagamentos` daquele ano já
 * foram expurgados, então recalcular devolveria zero. Ano ainda aberto é
 * calculado ao vivo.
 */
export const getRelatorioAnualService = async (
  anoParam?: string,
): Promise<IRelatorioAnualResponse> => {
  const ano = Number(anoParam) || hojeMeiaNoiteBrasil().getUTCFullYear();

  const [consolidado, anosDisponiveis] = await Promise.all([
    RelatorioAnualRepository.findOne({ ano }),
    listarAnosDisponiveis(),
  ]);

  if (consolidado) {
    return {
      ano: consolidado.ano,
      consolidadoEm: consolidado.consolidadoEm,
      totais: consolidado.totais,
      meses: consolidado.meses,
      criancas: consolidado.criancas,
      origem: "consolidado",
      anosDisponiveis,
    };
  }

  const calculado = await calcularRelatorioAnual(ano);

  return { ...calculado, origem: "calculado", anosDisponiveis };
};
