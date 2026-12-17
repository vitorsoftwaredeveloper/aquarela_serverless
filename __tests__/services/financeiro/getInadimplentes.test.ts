import { getInadimplentesService } from "../../../src/services/financeiro/getInadimplentes";
import { MensalidadeRepository } from "../../../src/repositories/mensalidade.repository";
import { CriancaRepository } from "../../../src/repositories/crianca.repository";

jest.mock("../../../src/repositories/mensalidade.repository", () => ({
  MensalidadeRepository: { find: jest.fn() },
}));
jest.mock("../../../src/repositories/crianca.repository", () => ({
  CriancaRepository: { find: jest.fn() },
}));

describe("getInadimplentesService", () => {
  beforeEach(() => jest.clearAllMocks());

  it("devolve cada mensalidade com a criança dela", async () => {
    (MensalidadeRepository.find as jest.Mock).mockResolvedValue([
      {
        _id: "m1",
        criancaId: "c1",
        valor: 500,
        inadimplenteDesde: new Date("2026-09-10T03:00:00.000Z"),
      },
    ]);
    (CriancaRepository.find as jest.Mock).mockResolvedValue([
      { _id: "c1", nome: "Sofia", responsaveis: [] },
    ]);

    const resultado = await getInadimplentesService();

    expect(resultado).toEqual([
      {
        mensalidade: {
          _id: "m1",
          criancaId: "c1",
          valor: 500,
          inadimplenteDesde: new Date("2026-09-10T03:00:00.000Z"),
        },
        crianca: { _id: "c1", nome: "Sofia", responsaveis: [] },
      },
    ]);
  });

  it("devolve lista vazia sem consultar crianças quando não há inadimplente", async () => {
    (MensalidadeRepository.find as jest.Mock).mockResolvedValue([]);

    const resultado = await getInadimplentesService();

    expect(resultado).toEqual([]);
    expect(CriancaRepository.find).not.toHaveBeenCalled();
  });
});
