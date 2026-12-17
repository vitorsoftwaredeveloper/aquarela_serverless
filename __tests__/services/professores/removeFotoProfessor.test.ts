import { deleteObject, getFotosBucket } from "../../../src/libs/s3";
import { ProfessorRepository } from "../../../src/repositories/professor.repository";
import { removeFotoProfessorService } from "../../../src/services/professores/removeFotoProfessor";

jest.mock("../../../src/repositories/professor.repository", () => ({
  ProfessorRepository: { findById: jest.fn(), updateOne: jest.fn() },
}));
jest.mock("../../../src/libs/s3");

describe("removeFotoProfessorService", () => {
  beforeEach(() => {
    (getFotosBucket as jest.Mock).mockReturnValue("bucket");
  });

  it("desvincula a foto do cadastro e apaga o arquivo", async () => {
    (ProfessorRepository.findById as jest.Mock).mockResolvedValue({
      _id: "p1",
      foto: "professores/p1/a.jpg",
    });

    await removeFotoProfessorService("p1");

    expect(ProfessorRepository.updateOne).toHaveBeenCalledWith(
      { _id: "p1" },
      { $unset: { foto: "" } },
    );
    expect(deleteObject).toHaveBeenCalledWith("professores/p1/a.jpg");
  });

  it("não faz nada quando o professor não tem foto", async () => {
    (ProfessorRepository.findById as jest.Mock).mockResolvedValue({
      _id: "p1",
    });

    await removeFotoProfessorService("p1");

    expect(ProfessorRepository.updateOne).not.toHaveBeenCalled();
  });

  it("responde 404 para professor inexistente", async () => {
    (ProfessorRepository.findById as jest.Mock).mockResolvedValue(null);

    await expect(removeFotoProfessorService("p1")).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});
