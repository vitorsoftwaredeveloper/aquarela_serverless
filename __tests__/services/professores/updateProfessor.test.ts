import { ProfessorRepository } from "../../../src/repositories/professor.repository";
import { UsuarioRepository } from "../../../src/repositories/usuario.repository";
import { updateProfessorService } from "../../../src/services/professores/updateProfessor";

jest.mock("../../../src/repositories/professor.repository");
jest.mock("../../../src/repositories/usuario.repository");
jest.mock("../../../src/repositories/turma.repository");
jest.mock("../../../src/libs/cognito");
jest.mock("../../../src/libs/s3");

const admin = { _id: "admin-1", papel: "admin" } as any;

describe("updateProfessorService", () => {
  it("nome e telefone novos chegam à conta do usuário, a formação não", async () => {
    (ProfessorRepository.findById as jest.Mock).mockResolvedValue({
      _id: "prof-1",
      usuarioId: "usuario-1",
      email: "ana@aquarela.com",
    });

    await updateProfessorService(admin, "prof-1", {
      nome: "Ana Souza",
      telefone: "11999990000",
      formacao: "Pedagogia",
    });

    expect(UsuarioRepository.updateOne).toHaveBeenCalledWith(
      { _id: "usuario-1" },
      { $set: { nome: "Ana Souza", telefone: "11999990000" } },
    );
  });
});
