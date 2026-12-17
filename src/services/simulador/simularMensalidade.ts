import { exigirEncontrado } from "../../utils/errors";
import { getConfigPrecosService } from "../configPrecos/getConfigPrecos";

export interface ISimulacaoResultado {
  plano: string;
  meses: number;
  valorMensalCheio: number;
  percentualDesconto: number;
  valorMensalComDesconto: number;
  total: number;
}

export const simularMensalidadeService = async (
  planoNome: string,
  meses: number,
): Promise<ISimulacaoResultado> => {
  const { planos } = await getConfigPrecosService();
  const plano = exigirEncontrado(
    planos.find(
    (item) => item.nome.trim().toLowerCase() === planoNome.trim().toLowerCase(),
    ),
    "Plano não encontrado.",
  );

  const percentualDesconto = (plano.descontos ?? [])
    .filter((desconto) => meses >= desconto.meses)
    .reduce((maior, desconto) => Math.max(maior, desconto.percentual), 0);

  const valorMensalComDesconto = plano.valorMensal * (1 - percentualDesconto / 100);

  return {
    plano: plano.nome,
    meses,
    valorMensalCheio: plano.valorMensal,
    percentualDesconto,
    valorMensalComDesconto: Number(valorMensalComDesconto.toFixed(2)),
    total: Number((valorMensalComDesconto * meses).toFixed(2)),
  };
};
