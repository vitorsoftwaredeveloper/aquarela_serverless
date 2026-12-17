import { limparDadosAnoAnteriorService } from "../../../src/services/manutencao/limparDadosAnoAnterior";
import { AgendaRepository } from "../../../src/repositories/agenda.repository";
import { MensagemRepository } from "../../../src/repositories/mensagem.repository";
import { PagamentoRepository } from "../../../src/repositories/pagamento.repository";
import { RelatorioAnualRepository } from "../../../src/repositories/relatorioAnual.repository";
import { deleteObject, getFotosBucket } from "../../../src/libs/s3";
import { gerarRelatorioAnualService } from "../../../src/services/relatorios/gerarRelatorioAnual";

jest.mock("../../../src/repositories/agenda.repository", () => ({
  AgendaRepository: { find: jest.fn(), deleteMany: jest.fn() },
}));
jest.mock("../../../src/repositories/mensagem.repository", () => ({
  MensagemRepository: { find: jest.fn(), deleteMany: jest.fn() },
}));
jest.mock("../../../src/repositories/pagamento.repository", () => ({
  PagamentoRepository: { aggregate: jest.fn(), deleteMany: jest.fn() },
}));
jest.mock("../../../src/repositories/relatorioAnual.repository", () => ({
  RelatorioAnualRepository: { find: jest.fn() },
}));
jest.mock("../../../src/libs/s3");
jest.mock("../../../src/services/relatorios/gerarRelatorioAnual", () => ({
  gerarRelatorioAnualService: jest.fn(),
}));

const viradaNoBrasil = new Date("2027-01-01T03:00:00Z");

describe("limparDadosAnoAnteriorService", () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(viradaNoBrasil);
    (RelatorioAnualRepository.find as jest.Mock).mockResolvedValue([]);
    (getFotosBucket as jest.Mock).mockReturnValue("bucket");
    (AgendaRepository.find as jest.Mock).mockResolvedValue([]);
    (MensagemRepository.find as jest.Mock).mockResolvedValue([]);
    (PagamentoRepository.aggregate as jest.Mock).mockResolvedValue([]);
    (AgendaRepository.deleteMany as jest.Mock).mockResolvedValue({
      deletedCount: 0,
    });
    (MensagemRepository.deleteMany as jest.Mock).mockResolvedValue({
      deletedCount: 0,
    });
    (PagamentoRepository.deleteMany as jest.Mock).mockResolvedValue({
      deletedCount: 0,
    });
  });

  afterEach(() => jest.useRealTimers());

  it("expurga agendas, mensagens e pagamentos baixados antes de 1º de janeiro, mantendo PIX de dezembro pago em janeiro", async () => {
    await limparDadosAnoAnteriorService();

    expect(AgendaRepository.deleteMany).toHaveBeenCalledWith({
      data: { $lt: new Date("2027-01-01T00:00:00Z") },
    });
    expect(MensagemRepository.deleteMany).toHaveBeenCalledWith({
      createdAt: { $lt: viradaNoBrasil },
    });
    expect(PagamentoRepository.deleteMany).toHaveBeenCalledWith({
      status: "pago",
      pagoEm: { $lt: viradaNoBrasil },
    });
  });

  it("consolida o fechamento de cada ano com pagamento antigo antes de apagar", async () => {
    (PagamentoRepository.aggregate as jest.Mock).mockResolvedValue([
      { _id: 2025 },
      { _id: 2024 },
    ]);
    const chamadas: string[] = [];
    (gerarRelatorioAnualService as jest.Mock).mockImplementation(
      async (ano: number) => {
        chamadas.push(`relatorio-${ano}`);
      },
    );
    (PagamentoRepository.deleteMany as jest.Mock).mockImplementation(
      async () => {
        chamadas.push("deleteMany");
        return { deletedCount: 3 };
      },
    );

    const resultado = await limparDadosAnoAnteriorService();

    expect(gerarRelatorioAnualService).toHaveBeenCalledWith(2024);
    expect(gerarRelatorioAnualService).toHaveBeenCalledWith(2025);
    expect(chamadas).toEqual([
      "relatorio-2024",
      "relatorio-2025",
      "deleteMany",
    ]);
    expect(resultado.anosConsolidados).toEqual([2024, 2025]);
  });

  it("não refaz o fechamento de um ano já fechado", async () => {
    (PagamentoRepository.aggregate as jest.Mock).mockResolvedValue([
      { _id: 2025 },
      { _id: 2026 },
    ]);
    (RelatorioAnualRepository.find as jest.Mock).mockResolvedValue([
      { ano: 2025 },
    ]);

    const resultado = await limparDadosAnoAnteriorService();

    expect(gerarRelatorioAnualService).not.toHaveBeenCalledWith(2025);
    expect(resultado.anosConsolidados).toEqual([2026]);
  });

  it("remove do bucket os anexos das agendas e mensagens apagadas", async () => {
    let agendas = [{ anexos: [{ key: "agendas/a.jpg" }] }];
    let mensagens = [{ anexos: [{ key: "mensagens/c.png" }] }];
    (AgendaRepository.find as jest.Mock).mockImplementation(
      async () => agendas,
    );
    (MensagemRepository.find as jest.Mock).mockImplementation(
      async () => mensagens,
    );
    (AgendaRepository.deleteMany as jest.Mock).mockImplementation(async () => {
      agendas = [];
      return { deletedCount: 1 };
    });
    (MensagemRepository.deleteMany as jest.Mock).mockImplementation(
      async () => {
        mensagens = [];
        return { deletedCount: 1 };
      },
    );

    await limparDadosAnoAnteriorService();

    const keys = (deleteObject as jest.Mock).mock.calls.map(([key]) => key);
    expect(keys.sort()).toEqual(["agendas/a.jpg", "mensagens/c.png"]);
  });

  it("retorna a contagem de cada coleção expurgada", async () => {
    (AgendaRepository.deleteMany as jest.Mock).mockResolvedValue({
      deletedCount: 4,
    });
    (MensagemRepository.deleteMany as jest.Mock).mockResolvedValue({
      deletedCount: 7,
    });
    (PagamentoRepository.deleteMany as jest.Mock).mockResolvedValue({
      deletedCount: 9,
    });

    const resultado = await limparDadosAnoAnteriorService();

    expect(resultado).toEqual({
      anosConsolidados: [],
      agendasRemovidas: 4,
      mensagensRemovidas: 7,
      pagamentosRemovidos: 9,
    });
  });
});
