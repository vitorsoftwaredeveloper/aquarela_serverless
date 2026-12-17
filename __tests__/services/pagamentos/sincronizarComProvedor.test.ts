import { buscarPagamento } from "../../../src/libs/mercadopago";
import { MensalidadeRepository } from "../../../src/repositories/mensalidade.repository";
import { PagamentoRepository } from "../../../src/repositories/pagamento.repository";
import { sincronizarComProvedor } from "../../../src/services/pagamentos/sincronizarComProvedor";

jest.mock("../../../src/libs/mercadopago");
jest.mock("../../../src/repositories/pagamento.repository", () => ({
  PagamentoRepository: {
    findOne: jest.fn(),
    insertOne: jest.fn(),
    updateOne: jest.fn(),
    updateMany: jest.fn(),
    deleteOne: jest.fn(),
  },
}));
jest.mock("../../../src/repositories/mensalidade.repository", () => ({
  MensalidadeRepository: { findById: jest.fn(), updateOne: jest.fn() },
}));
jest.mock("../../../src/repositories/transaction", () => ({
  withTransaction: (operacao: (session: string) => unknown) =>
    operacao("sessao"),
}));

const noProvedor = (status: string) =>
  (buscarPagamento as jest.Mock).mockResolvedValue({ status });

const noBanco = (status: string) =>
  (PagamentoRepository.findOne as jest.Mock).mockResolvedValue({
    _id: "pag-1",
    mensalidadeId: "mens-1",
    status,
  });

describe("sincronizarComProvedor", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(console, "warn").mockImplementation(() => undefined);
    (PagamentoRepository.updateOne as jest.Mock).mockResolvedValue({
      modifiedCount: 1,
    });
    (MensalidadeRepository.updateOne as jest.Mock).mockResolvedValue({
      matchedCount: 1,
    });
  });

  it("aprovado: baixa a mensalidade na mesma transação e apaga o QR", async () => {
    noBanco("pendente");
    noProvedor("approved");

    await sincronizarComProvedor("mp-1");

    expect(PagamentoRepository.updateOne).toHaveBeenCalledWith(
      { _id: "pag-1", status: { $ne: "pago" } },
      {
        $set: { status: "pago", pagoEm: expect.any(Date) },
        $unset: { qrBase64: "", pixCopiaECola: "" },
      },
      { session: "sessao" },
    );
    expect(MensalidadeRepository.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({ _id: "mens-1" }),
      expect.objectContaining({
        $set: { status: "pago", pagamentoId: "pag-1" },
      }),
      { session: "sessao" },
    );
  });

  it("webhook repetido em paralelo não baixa a mensalidade de novo", async () => {
    noBanco("pendente");
    noProvedor("approved");
    (PagamentoRepository.updateOne as jest.Mock).mockResolvedValue({
      modifiedCount: 0,
    });

    await sincronizarComProvedor("mp-1");

    expect(MensalidadeRepository.updateOne).not.toHaveBeenCalled();
  });

  it("pagamento já confirmado não é regravado", async () => {
    noBanco("pago");
    noProvedor("approved");
    await sincronizarComProvedor("mp-1");
    expect(PagamentoRepository.updateOne).not.toHaveBeenCalled();
  });

  it("estorno reabre só a mensalidade baixada por este pagamento e o remove", async () => {
    noBanco("pago");
    noProvedor("refunded");

    await sincronizarComProvedor("mp-1");

    expect(MensalidadeRepository.updateOne).toHaveBeenCalledWith(
      { _id: "mens-1", pagamentoId: "pag-1" },
      { $set: { status: "aberto" }, $unset: { pagamentoId: "" } },
      { session: "sessao" },
    );
    expect(PagamentoRepository.deleteOne).toHaveBeenCalledWith(
      { _id: "pag-1" },
      { session: "sessao" },
    );
  });

  it("notificação sem pagamento correspondente não consulta o provedor", async () => {
    (PagamentoRepository.findOne as jest.Mock).mockResolvedValue(null);
    await sincronizarComProvedor("mp-x");
    expect(buscarPagamento).not.toHaveBeenCalled();
  });
});
