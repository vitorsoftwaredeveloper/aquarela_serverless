import { CriancaRepository } from "../../../src/repositories/crianca.repository";
import { ProfessorRepository } from "../../../src/repositories/professor.repository";
import { UsuarioRepository } from "../../../src/repositories/usuario.repository";
import { removerConta } from "../../../src/services/shared/removerConta";
import { removeOutroUsuarioService } from "../../../src/services/usuarios/removeUsuario";
import { AuthClaims } from "../../../src/types/auth";

jest.mock("../../../src/repositories/crianca.repository", () => ({
  CriancaRepository: { count: jest.fn() },
}));
jest.mock("../../../src/repositories/professor.repository", () => ({
  ProfessorRepository: { findOne: jest.fn() },
}));
jest.mock("../../../src/repositories/usuario.repository", () => ({
  UsuarioRepository: { findById: jest.fn() },
}));
jest.mock("../../../src/services/shared/removerConta");

const admin = { sub: "sub-admin", role: "admin" } as AuthClaims;

describe("removeOutroUsuarioService", () => {
  beforeEach(() => {
    (removerConta as jest.Mock).mockClear();
    (CriancaRepository.count as jest.Mock).mockResolvedValue(0);
    (ProfessorRepository.findOne as jest.Mock).mockResolvedValue(null);
  });

  it("impede o admin de apagar a própria conta", async () => {
    (UsuarioRepository.findById as jest.Mock).mockResolvedValue({
      _id: "u1",
      cognitoSub: "sub-admin",
    });

    await expect(removeOutroUsuarioService(admin, "u1")).rejects.toMatchObject({
      statusCode: 409,
      code: "PROPRIA_CONTA",
    });
    expect(removerConta).not.toHaveBeenCalled();
  });

  it("apaga a conta de outra pessoa", async () => {
    const outra = { _id: "u2", cognitoSub: "sub-outra" };
    (UsuarioRepository.findById as jest.Mock).mockResolvedValue(outra);

    await removeOutroUsuarioService(admin, "u2");

    expect(removerConta).toHaveBeenCalledWith(outra);
  });
});
