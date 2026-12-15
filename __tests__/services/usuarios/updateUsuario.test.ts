import { updateUsuarioService } from "../../../src/services/usuarios/updateUsuario";
import { UsuarioRepository } from "../../../src/repositories/usuario.repository";
import { ProfessorRepository } from "../../../src/repositories/professor.repository";
import { TurmaRepository } from "../../../src/repositories/turma.repository";
import { changeCognitoUserGroup } from "../../../src/libs/cognito";
import { removerFotoDoBucket } from "../../../src/services/shared/fotoProfessor";

jest.mock("../../../src/libs/mongo", () => ({ db: jest.fn() }));
jest.mock("../../../src/repositories/usuario.repository", () => ({
  UsuarioRepository: { findById: jest.fn(), updateOne: jest.fn() },
}));
jest.mock("../../../src/repositories/professor.repository", () => ({
  ProfessorRepository: { findOne: jest.fn(), deleteOne: jest.fn() },
}));
jest.mock("../../../src/repositories/turma.repository", () => ({
  TurmaRepository: { find: jest.fn(), model: { updateMany: jest.fn() } },
}));
jest.mock("../../../src/libs/cognito", () => ({
  changeCognitoUserGroup: jest.fn(),
}));
jest.mock("../../../src/services/shared/fotoProfessor", () => ({
  removerFotoDoBucket: jest.fn(),
}));

const professora = {
  _id: "usuario-1",
  email: "maria@aquarela.com",
  papel: "professor",
};
const cadastro = { _id: "prof-1", usuarioId: "usuario-1", foto: "fotos/prof-1.jpg" };

describe("updateUsuarioService — troca de papel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (UsuarioRepository.findById as jest.Mock).mockResolvedValue(professora);
    (ProfessorRepository.findOne as jest.Mock).mockResolvedValue(cadastro);
    (TurmaRepository.find as jest.Mock).mockResolvedValue([]);
  });

  it("professor que vira coordenação perde o cadastro e sai das turmas", async () => {
    (TurmaRepository.find as jest.Mock).mockResolvedValue([
      { _id: "turma-1", professorIds: ["prof-1", "prof-2"] },
    ]);

    await updateUsuarioService("usuario-1", { papel: "coordenacao" });

    expect(changeCognitoUserGroup).toHaveBeenCalledWith(
      "maria@aquarela.com",
      "professor",
      "coordenacao",
    );
    expect(TurmaRepository.model.updateMany).toHaveBeenCalledWith(
      { professorIds: "prof-1" },
      { $pull: { professorIds: "prof-1" } },
    );
    expect(ProfessorRepository.deleteOne).toHaveBeenCalledWith({ _id: "prof-1" });
    expect(removerFotoDoBucket).toHaveBeenCalledWith("fotos/prof-1.jpg");
    expect(UsuarioRepository.updateOne).toHaveBeenCalledWith(
      { _id: "usuario-1" },
      { $set: { papel: "coordenacao" }, $unset: { professorId: "" } },
    );
  });

  it("bloqueia a troca quando o professor é o único de uma turma, sem mexer no Cognito", async () => {
    (TurmaRepository.find as jest.Mock).mockResolvedValue([
      { _id: "turma-1", professorIds: ["prof-1"] },
    ]);

    await expect(
      updateUsuarioService("usuario-1", { papel: "coordenacao" }),
    ).rejects.toMatchObject({ code: "PROFESSOR_COM_TURMA_VINCULADA" });

    expect(changeCognitoUserGroup).not.toHaveBeenCalled();
    expect(ProfessorRepository.deleteOne).not.toHaveBeenCalled();
    expect(UsuarioRepository.updateOne).not.toHaveBeenCalled();
  });

  it("recusa virar professor sem cadastro em professores", async () => {
    (UsuarioRepository.findById as jest.Mock).mockResolvedValue({
      ...professora,
      papel: "coordenacao",
    });
    (ProfessorRepository.findOne as jest.Mock).mockResolvedValue(null);

    await expect(
      updateUsuarioService("usuario-1", { papel: "professor" }),
    ).rejects.toMatchObject({ code: "PROFESSOR_SEM_CADASTRO", statusCode: 422 });

    expect(changeCognitoUserGroup).not.toHaveBeenCalled();
  });

  it("edição sem troca de papel não toca no cadastro de professor", async () => {
    await updateUsuarioService("usuario-1", { nome: "Maria Heloísa" });

    expect(ProfessorRepository.findOne).not.toHaveBeenCalled();
    expect(ProfessorRepository.deleteOne).not.toHaveBeenCalled();
    expect(changeCognitoUserGroup).not.toHaveBeenCalled();
    expect(UsuarioRepository.updateOne).toHaveBeenCalledWith(
      { _id: "usuario-1" },
      { $set: { nome: "Maria Heloísa" } },
    );
  });
});
