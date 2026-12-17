import { PipelineStage } from "mongoose";
import { DespesaRepository } from "../../repositories/despesa.repository";
import { PagamentoRepository } from "../../repositories/pagamento.repository";
import { RelatorioAnualRepository } from "../../repositories/relatorioAnual.repository";
import { IRelatorioAnualMes } from "../../types/relatorios";
import {
  arredondar,
  janelaDoAno,
  janelaDoAnoCalendario,
  mesBrasil,
  mesCalendario,
} from "./anoFinanceiro";

const MESES = Array.from({ length: 12 }, (_, indice) => indice + 1);

interface IAgregadoMes {
  _id: number;
  total: number;
  quantidade: number;
}

const totalPorMes = (
  filtro: Record<string, unknown>,
  mes: Record<string, unknown>,
): PipelineStage[] => [
  { $match: filtro },
  {
    $group: {
      _id: mes,
      total: { $sum: "$valor" },
      quantidade: { $sum: 1 },
    },
  },
];

const porMes = (agregados: IAgregadoMes[]) =>
  new Map(agregados.map((item) => [item._id, item]));

export const agregarMesesDoAno = async (
  ano: number,
): Promise<IRelatorioAnualMes[]> => {
  const [pagamentosPorMes, despesasPorMes] = await Promise.all([
    PagamentoRepository.aggregate<IAgregadoMes>(
      totalPorMes(
        { status: "pago", pagoEm: janelaDoAno(ano) },
        mesBrasil("$pagoEm"),
      ),
    ).then(porMes),
    DespesaRepository.aggregate<IAgregadoMes>(
      totalPorMes(
        { data: janelaDoAnoCalendario(ano) },
        mesCalendario("$data"),
      ),
    ).then(porMes),
  ]);

  return MESES.map((mes) => {
    const pagamentos = arredondar(pagamentosPorMes.get(mes)?.total ?? 0);
    const despesas = arredondar(despesasPorMes.get(mes)?.total ?? 0);
    return {
      mes,
      pagamentos,
      despesas,
      saldo: arredondar(pagamentos - despesas),
      quantidadePagamentos: pagamentosPorMes.get(mes)?.quantidade ?? 0,
    };
  });
};

export const getMesesDoAno = async (
  ano: number,
): Promise<IRelatorioAnualMes[]> => {
  const consolidado = await RelatorioAnualRepository.findOne({ ano });

  return consolidado?.meses?.length
    ? consolidado.meses
    : agregarMesesDoAno(ano);
};
