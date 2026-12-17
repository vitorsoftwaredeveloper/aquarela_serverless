import { PagamentoRepository } from "../../../src/repositories/pagamento.repository";
import { getPagamentoStatusService } from "../../../src/services/pagamentos/getPagamentoStatus";
import { sincronizarComProvedor } from "../../../src/services/pagamentos/sincronizarComProvedor";
import { loadCriancaAcessivel } from "../../../src/services/shared/criancaAccess";

jest.mock("../../../src/repositories/pagamento.repository", () => ({
  PagamentoRepository: {
    findOne: jest.fn(),
    insertOne: jest.fn(),
    updateOne: jest.fn(),
    updateMany: jest.fn(),
    deleteOne: jest.fn(),
  },
}));
jest.mock("../../../src/services/pagamentos/sincronizarComProvedor");
jest.mock("../../../src/services/shared/criancaAccess");

const responsavel = { _id: "u-1", papel: "responsavel" } as any;
const pendente = {
  _id: "pag-1",
  txid: "tx-1",
  criancaId: "c-1",
  status: "pendente",
  providerPaymentId: "mp-1",
};

const encontra = (...pagamentos: object[]) =>
  pagamentos.forEach((pagamento) =>
    (PagamentoRepository.findOne as jest.Mock).mockResolvedValueOnce(pagamento),
  );

describe("getPagamentoStatusService", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("consulta o provedor e devolve o estado atualizado", async () => {
    encontra(pendente, { ...pendente, status: "pago" });
    await expect(
      getPagamentoStatusService(responsavel, "tx-1"),
    ).resolves.toMatchObject({ status: "pago" });
    expect(sincronizarComProvedor).toHaveBeenCalledWith("mp-1");
  });

  it("não repete a consulta antes de 10 segundos", async () => {
    encontra({ ...pendente, ultimaConsultaProvedorEm: new Date() });
    await getPagamentoStatusService(responsavel, "tx-1");
    expect(sincronizarComProvedor).not.toHaveBeenCalled();
  });

  it("provedor fora do ar não derruba o polling", async () => {
    encontra(pendente, pendente);
    (sincronizarComProvedor as jest.Mock).mockRejectedValue(new Error("503"));
    await expect(
      getPagamentoStatusService(responsavel, "tx-1"),
    ).resolves.toMatchObject({ status: "pendente" });
  });

  it("não devolve o QR de um pagamento já pago", async () => {
    encontra({ ...pendente, status: "pago", qrBase64: "qr", pixCopiaECola: "x" });
    const pagamento = await getPagamentoStatusService(responsavel, "tx-1");
    expect(pagamento).not.toHaveProperty("qrBase64");
    expect(pagamento).not.toHaveProperty("pixCopiaECola");
  });

  it("barra quem não tem acesso à criança antes de consultar o provedor", async () => {
    encontra(pendente);
    (loadCriancaAcessivel as jest.Mock).mockRejectedValue(new Error("403"));
    await expect(
      getPagamentoStatusService(responsavel, "tx-1"),
    ).rejects.toThrow("403");
    expect(sincronizarComProvedor).not.toHaveBeenCalled();
  });
});
