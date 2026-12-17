import { CriancaRepository } from "../../../src/repositories/crianca.repository";
import { TurmaRepository } from "../../../src/repositories/turma.repository";
import {
  loadCriancaAcessivel,
  loadCriancaDaTurmaDoProfessor,
} from "../../../src/services/shared/criancaAccess";
import {
  assertDestinoDoEvento,
  loadEventoGerenciavel,
} from "../../../src/services/shared/eventoAccess";
import { resolveProfessorId } from "../../../src/services/shared/requester";
import {
  filtroTurmasVisiveis,
  loadTurmaAcessivel,
} from "../../../src/services/shared/turmaAccess";
import { EventoRepository } from "../../../src/repositories/evento.repository";

jest.mock("../../../src/repositories/crianca.repository", () => ({
  CriancaRepository: { findById: jest.fn(), find: jest.fn() },
}));
jest.mock("../../../src/repositories/turma.repository", () => ({
  TurmaRepository: { findById: jest.fn(), find: jest.fn() },
}));
jest.mock("../../../src/repositories/evento.repository", () => ({
  EventoRepository: { findById: jest.fn() },
}));
jest.mock("../../../src/services/shared/requester", () => ({
  resolveProfessorId: jest.fn(),
}));

const admin = { _id: "a", papel: "admin" } as any;
const professor = { _id: "u-prof", papel: "professor" } as any;
const responsavel = {
  _id: "u-resp",
  papel: "responsavel",
  criancasVinculadas: ["c-1"],
} as any;

const proibido = { statusCode: 403, code: "FORBIDDEN" };

const turmaDe = (...professorIds: string[]) =>
  (TurmaRepository.findById as jest.Mock).mockResolvedValue({
    _id: "t-1",
    professorIds,
  });

const criancaCom = (dados: object) =>
  (CriancaRepository.findById as jest.Mock).mockResolvedValue({
    _id: "c-1",
    turmaId: "t-1",
    responsaveis: [],
    ...dados,
  });

const eventoCom = (dados: object) =>
  (EventoRepository.findById as jest.Mock).mockResolvedValue({
    _id: "e-1",
    ...dados,
  });

beforeEach(() => {
  jest.resetAllMocks();
  (resolveProfessorId as jest.Mock).mockResolvedValue("p-1");
});

describe("loadTurmaAcessivel", () => {
  it("professor acessa a turma que leciona", async () => {
    turmaDe("p-2", "p-1");
    await expect(loadTurmaAcessivel(professor, "t-1")).resolves.toMatchObject({
      _id: "t-1",
    });
  });

  it("professor é barrado na turma de outro; admin não", async () => {
    turmaDe("p-2");
    await expect(loadTurmaAcessivel(professor, "t-1")).rejects.toMatchObject(
      proibido,
    );
    await expect(loadTurmaAcessivel(admin, "t-1")).resolves.toBeDefined();
  });

  it("turma inexistente é 404", async () => {
    (TurmaRepository.findById as jest.Mock).mockResolvedValue(null);
    await expect(loadTurmaAcessivel(admin, "t-1")).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});

describe("acesso à criança", () => {
  it("responsável acessa só o próprio filho", async () => {
    criancaCom({});
    await expect(
      loadCriancaAcessivel(responsavel, "c-1"),
    ).resolves.toBeDefined();

    criancaCom({ _id: "c-2" });
    await expect(
      loadCriancaAcessivel(responsavel, "c-2"),
    ).rejects.toMatchObject(proibido);
  });

  it("reconhece o responsável pelo vínculo gravado na criança", async () => {
    criancaCom({ _id: "c-2", responsaveis: [{ usuarioId: "u-resp" }] });
    await expect(
      loadCriancaAcessivel(responsavel, "c-2"),
    ).resolves.toBeDefined();
  });

  it("professor acessa só crianças das suas turmas", async () => {
    criancaCom({});
    turmaDe("p-1");
    await expect(
      loadCriancaDaTurmaDoProfessor(professor, "c-1"),
    ).resolves.toBeDefined();

    turmaDe("p-2");
    await expect(
      loadCriancaAcessivel(professor, "c-1"),
    ).rejects.toMatchObject(proibido);
  });

  it("criança sem turma é 409 para o professor", async () => {
    criancaCom({ turmaId: null });
    await expect(
      loadCriancaAcessivel(professor, "c-1"),
    ).rejects.toMatchObject({ statusCode: 409, code: "CRIANCA_SEM_TURMA" });
  });
});

describe("loadEventoGerenciavel", () => {
  it("professor gerencia evento da sua turma, não o da escola inteira", async () => {
    turmaDe("p-1");
    eventoCom({ turmaId: "t-1" });
    await expect(
      loadEventoGerenciavel(professor, "e-1"),
    ).resolves.toBeDefined();

    eventoCom({ turmaId: undefined });
    await expect(
      loadEventoGerenciavel(professor, "e-1"),
    ).rejects.toMatchObject(proibido);
  });

  it("responsável nunca gerencia evento", async () => {
    eventoCom({ turmaId: "t-1" });
    await expect(
      loadEventoGerenciavel(responsavel, "e-1"),
    ).rejects.toMatchObject(proibido);
  });
});

describe("assertDestinoDoEvento", () => {
  it("só a gestão deixa o evento para a escola inteira", async () => {
    await expect(assertDestinoDoEvento(admin, null)).resolves.toBeUndefined();
    await expect(assertDestinoDoEvento(professor, null)).rejects.toMatchObject(
      proibido,
    );
  });

  it("professor não manda evento para turma de outro", async () => {
    turmaDe("p-2");
    await expect(
      assertDestinoDoEvento(professor, "t-1"),
    ).rejects.toMatchObject(proibido);
  });
});

describe("filtroTurmasVisiveis", () => {
  it("responsável vê o geral e as turmas dos filhos", async () => {
    (CriancaRepository.find as jest.Mock).mockResolvedValue([
      { turmaId: "t-1" },
      { turmaId: "t-1" },
      { turmaId: null },
    ]);
    await expect(filtroTurmasVisiveis(responsavel)).resolves.toEqual({
      $or: [{ turmaId: null }, { turmaId: { $in: ["t-1"] } }],
    });
    expect(CriancaRepository.find).toHaveBeenCalledWith(
      {
        $or: [
          { _id: { $in: ["c-1"] } },
          { "responsaveis.usuarioId": "u-resp" },
        ],
      },
      { turmaId: 1 },
    );
  });
});
