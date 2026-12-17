import { deleteObject, getFotosBucket } from "../../../src/libs/s3";
import { AvisoRepository } from "../../../src/repositories/aviso.repository";
import { CriancaRepository } from "../../../src/repositories/crianca.repository";
import { EventoRepository } from "../../../src/repositories/evento.repository";
import { PlanoAulaRepository } from "../../../src/repositories/planoAula.repository";
import { TurmaRepository } from "../../../src/repositories/turma.repository";
import { removeTurmaService } from "../../../src/services/turmas/removeTurma";

jest.mock("../../../src/repositories/aviso.repository");
jest.mock("../../../src/repositories/crianca.repository");
jest.mock("../../../src/repositories/evento.repository");
jest.mock("../../../src/repositories/planoAula.repository");
jest.mock("../../../src/repositories/turma.repository");
jest.mock("../../../src/libs/s3");

describe("removeTurmaService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getFotosBucket as jest.Mock).mockReturnValue("bucket");
    (TurmaRepository.findById as jest.Mock).mockResolvedValue({ _id: "t-1" });
    (CriancaRepository.count as jest.Mock).mockResolvedValue(0);
    (EventoRepository.find as jest.Mock).mockResolvedValue([
      { _id: "e-1", fotos: [{ key: "mural/a.jpg" }, { key: "mural/b.jpg" }] },
      { _id: "e-2", fotos: [] },
    ]);
  });

  it("leva junto avisos, planos, eventos e as fotos no S3", async () => {
    await removeTurmaService("t-1");

    for (const repositorio of [
      AvisoRepository,
      PlanoAulaRepository,
      EventoRepository,
    ]) {
      expect(repositorio.deleteMany).toHaveBeenCalledWith({ turmaId: "t-1" });
    }
    expect((deleteObject as jest.Mock).mock.calls.flat()).toEqual([
      "mural/a.jpg",
      "mural/b.jpg",
    ]);
    expect(TurmaRepository.deleteOne).toHaveBeenCalledWith({ _id: "t-1" });
  });

  it("não apaga nada enquanto houver criança na turma", async () => {
    (CriancaRepository.count as jest.Mock).mockResolvedValue(1);

    await expect(removeTurmaService("t-1")).rejects.toMatchObject({
      code: "TURMA_COM_CRIANCAS_VINCULADAS",
    });

    expect(EventoRepository.deleteMany).not.toHaveBeenCalled();
    expect(deleteObject).not.toHaveBeenCalled();
  });
});
