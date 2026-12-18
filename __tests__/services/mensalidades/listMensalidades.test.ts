import { MensalidadeRepository } from "../../../src/repositories/mensalidade.repository";
import { PagamentoRepository } from "../../../src/repositories/pagamento.repository";
import { listMensalidadesService } from "../../../src/services/mensalidades/listMensalidades";

jest.mock("../../../src/services/shared/criancaAccess");
jest.mock("../../../src/services/shared/mensalidadeStatus");
jest.mock("../../../src/repositories/mensalidade.repository", () => ({
  MensalidadeRepository: { find: jest.fn() },
}));
jest.mock("../../../src/repositories/pagamento.repository", () => ({
  PagamentoRepository: { find: jest.fn() },
}));

const responsavel = { _id: "u-1", papel: "responsavel" } as any;

describe("listMensalidadesService", () => {
  beforeEach(() => jest.resetAllMocks());

  it("mensalidade paga traz forma, data e id do pagamento para o recibo", async () => {
    const pagoEm = new Date("2026-12-10T14:00:00.000Z");
    (MensalidadeRepository.find as jest.Mock).mockResolvedValue([
      { _id: "m1", status: "pago", pagamentoId: "p1" },
      { _id: "m2", status: "aberto" },
    ]);
    (PagamentoRepository.find as jest.Mock).mockResolvedValue([
      { _id: "p1", metodo: "dinheiro", pagoEm, txid: "tx-1", valor: 890 },
    ]);

    const lista = await listMensalidadesService(responsavel, "c1");

    expect(lista[0].pagamento).toEqual({
      metodo: "dinheiro",
      pagoEm,
      txid: "tx-1",
      valor: 890,
    });
    expect(lista[1].pagamento).toBeUndefined();
  });

  it("sem mensalidade paga não consulta pagamentos", async () => {
    (MensalidadeRepository.find as jest.Mock).mockResolvedValue([
      { _id: "m2", status: "aberto" },
    ]);

    await listMensalidadesService(responsavel, "c1");

    expect(PagamentoRepository.find).not.toHaveBeenCalled();
  });
});
