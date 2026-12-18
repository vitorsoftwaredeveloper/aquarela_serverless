import { PagamentoRepository } from "../../../src/repositories/pagamento.repository";
import { reconciliarPagamentosPendentesService } from "../../../src/services/pagamentos/reconciliarPagamentosPendentes";
import { removerPagamentosNaoPagosService } from "../../../src/services/pagamentos/removerPagamentosNaoPagos";
import { sincronizarComProvedor } from "../../../src/services/pagamentos/sincronizarComProvedor";

jest.mock("../../../src/services/pagamentos/sincronizarComProvedor");
jest.mock("../../../src/repositories/pagamento.repository", () => ({
  PagamentoRepository: {
    find: jest.fn(),
    findById: jest.fn(),
    updateOne: jest.fn(),
    deleteOne: jest.fn(),
    deleteMany: jest.fn(),
  },
}));

const AGORA = new Date("2026-12-18T15:00:00.000Z");
const minutosAtras = (minutos: number) =>
  new Date(AGORA.getTime() - minutos * 60_000);

const pendenteCriadoHa = (minutos: number) => {
  const pagamento = {
    _id: "pag-1",
    status: "pendente",
    providerPaymentId: "mp-1",
    createdAt: minutosAtras(minutos),
  };
  (PagamentoRepository.find as jest.Mock).mockResolvedValue([pagamento]);
  (PagamentoRepository.findById as jest.Mock).mockResolvedValue(pagamento);
};

describe("reconciliarPagamentosPendentes", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.useFakeTimers().setSystemTime(AGORA);
    (sincronizarComProvedor as jest.Mock).mockResolvedValue(undefined);
  });

  afterEach(() => jest.useRealTimers());

  it("mantém a cobrança enquanto o QR ainda pode ser pago", async () => {
    pendenteCriadoHa(65);

    const resultado = await reconciliarPagamentosPendentesService();

    expect(PagamentoRepository.deleteOne).not.toHaveBeenCalled();
    expect(resultado.removidos).toBe(0);
  });

  it("remove a cobrança depois que o QR venceu", async () => {
    pendenteCriadoHa(75);

    const resultado = await reconciliarPagamentosPendentesService();

    expect(PagamentoRepository.deleteOne).toHaveBeenCalledWith({
      _id: "pag-1",
    });
    expect(resultado.removidos).toBe(1);
  });
});

describe("removerPagamentosNaoPagos", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.useFakeTimers().setSystemTime(AGORA);
    (PagamentoRepository.deleteMany as jest.Mock).mockResolvedValue({
      deletedCount: 0,
    });
  });

  afterEach(() => jest.useRealTimers());

  it("poupa cobrança cujo QR ainda vale", async () => {
    await removerPagamentosNaoPagosService();

    expect(PagamentoRepository.deleteMany).toHaveBeenCalledWith({
      status: { $ne: "pago" },
      createdAt: { $lt: minutosAtras(70) },
    });
  });
});
