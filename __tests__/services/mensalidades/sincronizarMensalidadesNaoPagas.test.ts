import { sincronizarMensalidadesNaoPagas } from "../../../src/services/mensalidades/sincronizarMensalidadesNaoPagas";
import { MensalidadeRepository } from "../../../src/repositories/mensalidade.repository";
import { PagamentoRepository } from "../../../src/repositories/pagamento.repository";
import { marcarInadimplentesService } from "../../../src/services/financeiro/marcarInadimplentes";

jest.mock("../../../src/repositories/mensalidade.repository", () => ({
  MensalidadeRepository: {
    find: jest.fn(),
    updateMany: jest.fn(),
  },
}));
jest.mock("../../../src/repositories/pagamento.repository", () => ({
  PagamentoRepository: { deleteMany: jest.fn() },
}));
jest.mock("../../../src/services/financeiro/marcarInadimplentes");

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

  it("só considera atrasada depois que o dia do vencimento termina em Brasília", async () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-05T23:59:00-03:00"));
    (MensalidadeRepository.find as jest.Mock).mockResolvedValue([{ _id: "m1" }]);

    await sincronizarMensalidadesNaoPagas("crianca-1", financeiro);
    jest.useRealTimers();

    const [, pipeline] = (MensalidadeRepository.updateMany as jest.Mock).mock
      .calls[0];
    const [, corte] = pipeline[1].$set.status.$cond[1].$cond[0].$lt;
    expect(corte).toEqual(new Date("2026-12-05"));
  });

  it("vencimento novo refaz a inadimplência da criança na hora", async () => {
    (MensalidadeRepository.find as jest.Mock).mockResolvedValue([{ _id: "m1" }]);

    await sincronizarMensalidadesNaoPagas("crianca-1", financeiro);

    const [, pipeline] = (MensalidadeRepository.updateMany as jest.Mock).mock
      .calls[0];
    expect(pipeline).toContainEqual({ $unset: "inadimplenteDesde" });
    expect(marcarInadimplentesService).toHaveBeenCalledWith({
      criancaId: "crianca-1",
    });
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
