import { criarCobrancaPix } from "../../../src/libs/mercadopago";
import { MensalidadeRepository } from "../../../src/repositories/mensalidade.repository";
import { PagamentoRepository } from "../../../src/repositories/pagamento.repository";
import { createPagamentoService } from "../../../src/services/pagamentos/createPagamento";

jest.mock("../../../src/libs/mercadopago");
jest.mock("../../../src/services/shared/criancaAccess");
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

const responsavel = { _id: "u-1", papel: "responsavel", email: "a@b.c" } as any;

describe("createPagamentoService", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    (MensalidadeRepository.findById as jest.Mock).mockResolvedValue({
      _id: "mens-1",
      criancaId: "c-1",
      status: "aberto",
      valor: 800,
      mes: 3,
      ano: 2026,
    });
    (PagamentoRepository.insertOne as jest.Mock).mockResolvedValue({
      _id: "pag-1",
    });
  });

  it("recusa segundo PIX enquanto há um pendente", async () => {
    (PagamentoRepository.findOne as jest.Mock).mockResolvedValue({});
    await expect(
      createPagamentoService(responsavel, "mens-1"),
    ).rejects.toMatchObject({ statusCode: 409, code: "PAGAMENTO_PENDENTE" });
    expect(criarCobrancaPix).not.toHaveBeenCalled();
  });

  it("dois pedidos simultâneos: o índice único barra o segundo", async () => {
    (PagamentoRepository.insertOne as jest.Mock).mockRejectedValue(
      Object.assign(new Error("dup"), { code: 11000 }),
    );
    await expect(
      createPagamentoService(responsavel, "mens-1"),
    ).rejects.toMatchObject({ statusCode: 409, code: "PAGAMENTO_PENDENTE" });
    expect(criarCobrancaPix).not.toHaveBeenCalled();
  });

  it("libera a reserva quando o provedor falha", async () => {
    (criarCobrancaPix as jest.Mock).mockRejectedValue(new Error("MP fora"));
    await expect(
      createPagamentoService(responsavel, "mens-1"),
    ).rejects.toThrow("MP fora");
    expect(PagamentoRepository.deleteOne).toHaveBeenCalledWith({
      _id: "pag-1",
    });
  });
});
