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

  describe("pagamento aprovado sem registro no banco (cobrança já removida)", () => {
    beforeEach(() => {
      (PagamentoRepository.findOne as jest.Mock).mockResolvedValue(null);
      (PagamentoRepository.insertOne as jest.Mock).mockResolvedValue({
        _id: "pag-novo",
      });
    });

    it("grava o pagamento e baixa a mensalidade da cobrança", async () => {
      (buscarPagamento as jest.Mock).mockResolvedValue({
        status: "approved",
        mensalidadeId: "mens-1",
        valor: 890,
      });
      (MensalidadeRepository.findById as jest.Mock).mockResolvedValue({
        _id: "mens-1",
        criancaId: "crianca-1",
        valor: 890,
        status: "atrasado",
      });

      await sincronizarComProvedor("mp-tardio");

      expect(PagamentoRepository.insertOne).toHaveBeenCalledWith(
        expect.objectContaining({
          mensalidadeId: "mens-1",
          providerPaymentId: "mp-tardio",
          status: "pago",
          valor: 890,
        }),
        { session: "sessao" },
      );
      expect(MensalidadeRepository.updateOne).toHaveBeenCalledWith(
        expect.objectContaining({ _id: "mens-1" }),
        expect.objectContaining({
          $set: { status: "pago", pagamentoId: "pag-novo" },
        }),
        { session: "sessao" },
      );
    });

    it("mensalidade já paga por outro meio: registra o dinheiro sem trocar a baixa", async () => {
      jest.spyOn(console, "error").mockImplementation(() => undefined);
      (buscarPagamento as jest.Mock).mockResolvedValue({
        status: "approved",
        mensalidadeId: "mens-1",
        valor: 890,
      });
      (MensalidadeRepository.findById as jest.Mock).mockResolvedValue({
        _id: "mens-1",
        criancaId: "crianca-1",
        valor: 890,
        status: "pago",
      });

      await sincronizarComProvedor("mp-tardio");

      expect(PagamentoRepository.insertOne).toHaveBeenCalled();
      expect(MensalidadeRepository.updateOne).not.toHaveBeenCalled();
    });

    it("webhook repetido em paralelo: o índice único barra o segundo sem erro", async () => {
      (buscarPagamento as jest.Mock).mockResolvedValue({
        status: "approved",
        mensalidadeId: "mens-1",
      });
      (MensalidadeRepository.findById as jest.Mock).mockResolvedValue({
        _id: "mens-1",
        criancaId: "crianca-1",
        valor: 890,
        status: "aberto",
      });
      (PagamentoRepository.insertOne as jest.Mock).mockRejectedValue({
        code: 11000,
      });

      await expect(sincronizarComProvedor("mp-tardio")).resolves.toBeUndefined();
    });

    it("não aprovado: nada é gravado", async () => {
      noProvedor("pending");
      await sincronizarComProvedor("mp-x");
      expect(PagamentoRepository.insertOne).not.toHaveBeenCalled();
    });
  });
});
