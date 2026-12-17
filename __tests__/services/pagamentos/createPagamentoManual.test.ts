import { MensalidadeRepository } from "../../../src/repositories/mensalidade.repository";
import { PagamentoRepository } from "../../../src/repositories/pagamento.repository";
import { createPagamentoManualService } from "../../../src/services/pagamentos/createPagamentoManual";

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

const admin = { _id: "admin-1", papel: "admin" } as any;
const payload = { mensalidadeId: "mens-1", valor: 800 } as any;

const mensalidadeCom = (status: string) =>
  (MensalidadeRepository.findById as jest.Mock).mockResolvedValue({
    _id: "mens-1",
    criancaId: "c-1",
    status,
  });

describe("createPagamentoManualService", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    (PagamentoRepository.insertOne as jest.Mock).mockResolvedValue({
      _id: "pag-1",
    });
    (MensalidadeRepository.updateOne as jest.Mock).mockResolvedValue({
      matchedCount: 1,
    });
  });

  it("registra quem recebeu e expira o PIX pendente", async () => {
    mensalidadeCom("atrasado");

    await expect(
      createPagamentoManualService(admin, payload),
    ).resolves.toEqual({ _id: "pag-1" });

    expect(PagamentoRepository.insertOne).toHaveBeenCalledWith(
      expect.objectContaining({
        metodo: "dinheiro",
        status: "pago",
        valor: 800,
        recebidoPor: "admin-1",
      }),
      { session: "sessao" },
    );
    expect(PagamentoRepository.updateMany).toHaveBeenCalledWith(
      { mensalidadeId: "mens-1", status: "pendente", _id: { $ne: "pag-1" } },
      { $set: { status: "expirado" } },
      { session: "sessao" },
    );
  });

  it.each([
    ["pago", "MENSALIDADE_PAGA"],
    ["cancelado", "MENSALIDADE_CANCELADA"],
  ])("recusa mensalidade %s", async (status, code) => {
    mensalidadeCom(status);
    await expect(
      createPagamentoManualService(admin, payload),
    ).rejects.toMatchObject({ statusCode: 409, code });
    expect(PagamentoRepository.insertOne).not.toHaveBeenCalled();
  });

  it("falha quando o PIX confirma entre a leitura e a baixa", async () => {
    mensalidadeCom("aberto");
    (MensalidadeRepository.updateOne as jest.Mock).mockResolvedValue({
      matchedCount: 0,
    });
    await expect(
      createPagamentoManualService(admin, payload),
    ).rejects.toMatchObject({ statusCode: 409, code: "MENSALIDADE_PAGA" });
  });
});
