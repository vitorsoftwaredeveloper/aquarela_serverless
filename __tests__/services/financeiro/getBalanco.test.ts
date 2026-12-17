import { getBalancoService } from "../../../src/services/financeiro/getBalanco";
import { PagamentoRepository } from "../../../src/repositories/pagamento.repository";
import { DespesaRepository } from "../../../src/repositories/despesa.repository";
import { RelatorioAnualRepository } from "../../../src/repositories/relatorioAnual.repository";

jest.mock("../../../src/repositories/pagamento.repository", () => ({
  PagamentoRepository: { aggregate: jest.fn() },
}));
jest.mock("../../../src/repositories/despesa.repository", () => ({
  DespesaRepository: { aggregate: jest.fn() },
}));
jest.mock("../../../src/repositories/relatorioAnual.repository", () => ({
  RelatorioAnualRepository: { findOne: jest.fn() },
}));

const mesGmt3 = (date: Date): number =>
  new Date(date.getTime() - 3 * 60 * 60 * 1000).getUTCMonth() + 1;

const mesUtc = (date: Date): number => date.getUTCMonth() + 1;

const simulateAggregate =
  (docs: Array<{ data: Date; valor: number }>) =>
  async (pipeline: any[]): Promise<Array<{ _id: number; total: number }>> => {
    const match = pipeline[0].$match;
    const { $gte, $lt } = match.pagoEm ?? match.data;
    const mesDoDoc = pipeline[1].$group._id.$month.timezone ? mesGmt3 : mesUtc;
    const totals = new Map<number, number>();
    for (const doc of docs) {
      if (doc.data < $gte || doc.data >= $lt) continue;
      const mes = mesDoDoc(doc.data);
      totals.set(mes, (totals.get(mes) ?? 0) + doc.valor);
    }
    return Array.from(totals, ([_id, total]) => ({ _id, total }));
  };

describe("getBalancoService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Ano aberto por padrão: sem snapshot, agrega ao vivo.
    (RelatorioAnualRepository.findOne as jest.Mock).mockResolvedValue(null);
  });

  it("conta pagamento de 31/07 23h GMT-3 em julho, mesmo pertencendo à mensalidade de agosto", async () => {
    const pagamentoTardio = {
      data: new Date("2026-08-01T02:00:00.000Z"), // 31/07/2026 23:00 GMT-3
      valor: 500,
    };
    (PagamentoRepository.aggregate as jest.Mock).mockImplementation(
      simulateAggregate([pagamentoTardio]),
    );
    (DespesaRepository.aggregate as jest.Mock).mockImplementation(
      simulateAggregate([]),
    );

    const [julho, agosto] = await Promise.all([
      getBalancoService("2026-07"),
      getBalancoService("2026-08"),
    ]);

    expect(julho[0].entradas).toBe(500);
    expect(agosto[0].entradas).toBe(0);
  });

  it("soma despesa datada de 01/08 em agosto e a de 01/01 no próprio ano", async () => {
    const despesaDeAgosto = { data: new Date("2026-08-01"), valor: 120 };
    const despesaDeJaneiro = { data: new Date("2027-01-01"), valor: 50 };
    (PagamentoRepository.aggregate as jest.Mock).mockImplementation(
      simulateAggregate([]),
    );
    (DespesaRepository.aggregate as jest.Mock).mockImplementation(
      simulateAggregate([despesaDeAgosto, despesaDeJaneiro]),
    );

    const [julho, agosto, dezembro, janeiro] = await Promise.all([
      getBalancoService("2026-07"),
      getBalancoService("2026-08"),
      getBalancoService("2026-12"),
      getBalancoService("2027-01"),
    ]);

    expect(julho[0].despesas).toBe(0);
    expect(agosto[0].despesas).toBe(120);
    expect(dezembro[0].despesas).toBe(0);
    expect(janeiro[0].despesas).toBe(50);
  });

  it("sem período, usa o ano de Brasília mesmo depois das 21h de 31/12", async () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-31T22:00:00-03:00"));
    (PagamentoRepository.aggregate as jest.Mock).mockResolvedValue([]);
    (DespesaRepository.aggregate as jest.Mock).mockResolvedValue([]);

    const balanco = await getBalancoService();
    jest.useRealTimers();

    expect(balanco[0].ano).toBe(2026);
  });

  it("calcula saldo por mês num período anual", async () => {
    (PagamentoRepository.aggregate as jest.Mock).mockResolvedValue([
      { _id: 3, total: 1000 },
    ]);
    (DespesaRepository.aggregate as jest.Mock).mockResolvedValue([
      { _id: 3, total: 400 },
    ]);

    const balanco = await getBalancoService("2026");

    expect(balanco).toHaveLength(12);
    expect(balanco[2]).toEqual({
      ano: 2026,
      mes: 3,
      entradas: 1000,
      despesas: 400,
      saldo: 600,
    });
    expect(balanco[0]).toEqual({
      ano: 2026,
      mes: 1,
      entradas: 0,
      despesas: 0,
      saldo: 0,
    });
  });
});

describe("getBalancoService · ano já expurgado pelo cron anual", () => {
  const snapshot = {
    ano: 2024,
    meses: [
      { mes: 1, pagamentos: 5000, despesas: 2000, saldo: 3000, quantidadePagamentos: 6 },
      { mes: 2, pagamentos: 4000, despesas: 1500, saldo: 2500, quantidadePagamentos: 5 },
    ],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (RelatorioAnualRepository.findOne as jest.Mock).mockResolvedValue(snapshot);
    (PagamentoRepository.aggregate as jest.Mock).mockResolvedValue([]);
    (DespesaRepository.aggregate as jest.Mock).mockResolvedValue([]);
  });

  it("serve do fechamento em vez de devolver zero: os pagamentos do ano não existem mais", async () => {
    const balanco = await getBalancoService("2024");

    expect(balanco[0]).toEqual({
      ano: 2024,
      mes: 1,
      entradas: 5000,
      despesas: 2000,
      saldo: 3000,
    });
    // Regressão: agregar ao vivo aqui daria 0 e o gráfico do dashboard
    // (que navega até 2020) mostraria um ano inteiro vazio.
    expect(PagamentoRepository.aggregate).not.toHaveBeenCalled();
  });

  it("respeita o recorte YYYY-MM em cima do fechamento", async () => {
    const balanco = await getBalancoService("2024-02");

    expect(balanco).toHaveLength(1);
    expect(balanco[0]).toMatchObject({ ano: 2024, mes: 2, entradas: 4000 });
  });
});
