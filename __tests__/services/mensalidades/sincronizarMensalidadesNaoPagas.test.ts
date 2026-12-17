import { sincronizarMensalidadesNaoPagas } from "../../../src/services/mensalidades/sincronizarMensalidadesNaoPagas";
import { MensalidadeRepository } from "../../../src/repositories/mensalidade.repository";
import { PagamentoRepository } from "../../../src/repositories/pagamento.repository";

jest.mock("../../../src/repositories/mensalidade.repository", () => ({
  MensalidadeRepository: {
    find: jest.fn(),
    updateMany: jest.fn(),
  },
}));
jest.mock("../../../src/repositories/pagamento.repository", () => ({
  PagamentoRepository: { deleteMany: jest.fn() },
}));

const financeiro = { valorMensalidade: 1, diaVencimento: 5 };

describe("sincronizarMensalidadesNaoPagas", () => {
  beforeEach(() => jest.clearAllMocks());

  it("aplica valor e vencimento novos só nas não pagas", async () => {
    (MensalidadeRepository.find as jest.Mock).mockResolvedValue([
      { _id: "m1" },
      { _id: "m2" },
    ]);

    const total = await sincronizarMensalidadesNaoPagas("crianca-1", financeiro);

    expect(total).toBe(2);

    const [filtro, pipeline, options] = (
      MensalidadeRepository.updateMany as jest.Mock
    ).mock.calls[0];
    expect(filtro).toEqual({ criancaId: "crianca-1", status: { $ne: "pago" } });
    expect(pipeline[0].$set.valor).toBe(1);
    expect(pipeline[0].$set.vencimento.$dateFromParts.day).toBe(5);
    expect(options).toEqual({ updatePipeline: true });
  });

  it("remove pagamentos pendentes com valor antigo, preservando os do valor novo", async () => {
    (MensalidadeRepository.find as jest.Mock).mockResolvedValue([{ _id: "m1" }]);

    await sincronizarMensalidadesNaoPagas("crianca-1", financeiro);

    expect(PagamentoRepository.deleteMany).toHaveBeenCalledWith({
      mensalidadeId: { $in: ["m1"] },
      status: { $ne: "pago" },
      valor: { $ne: 1 },
    });
  });

  it("não faz nada quando só existem mensalidades pagas", async () => {
    (MensalidadeRepository.find as jest.Mock).mockResolvedValue([]);

    expect(await sincronizarMensalidadesNaoPagas("crianca-1", financeiro)).toBe(
      0,
    );
    expect(MensalidadeRepository.updateMany).not.toHaveBeenCalled();
    expect(PagamentoRepository.deleteMany).not.toHaveBeenCalled();
  });
});
