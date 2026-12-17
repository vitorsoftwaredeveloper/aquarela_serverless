import { PagamentoRepository } from "../../repositories/pagamento.repository";
import { inicioMesBrasil, TIMEZONE_BRASIL } from "../../utils/date";

export const arredondar = (valor: number): number =>
  Math.round(valor * 100) / 100;

export const somar = (valores: number[]): number =>
  valores.reduce((soma, valor) => soma + valor, 0);

export const janelaDoAno = (ano: number) => ({
  $gte: inicioMesBrasil(ano, 1),
  $lt: inicioMesBrasil(ano + 1, 1),
});

export const mesBrasil = (campo: string) => ({
  $month: { date: campo, timezone: TIMEZONE_BRASIL },
});

export const anosComPagamento = async (antesDe?: Date): Promise<number[]> => {
  const anos = await PagamentoRepository.aggregate<{ _id: number }>([
    {
      $match: {
        status: "pago",
        pagoEm: { $ne: null, ...(antesDe && { $lt: antesDe }) },
      },
    },
    {
      $group: {
        _id: { $year: { date: "$pagoEm", timezone: TIMEZONE_BRASIL } },
      },
    },
  ]);

  return anos.map((item) => item._id).sort((a, b) => a - b);
};
