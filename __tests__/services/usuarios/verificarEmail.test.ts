import {
  assertEmailLivre,
  verificarEmailService,
} from "../../../src/services/usuarios/verificarEmail";
import { UsuarioRepository } from "../../../src/repositories/usuario.repository";
import { cognitoUserExists } from "../../../src/libs/cognito";

jest.mock("../../../src/repositories/usuario.repository");
jest.mock("../../../src/libs/cognito", () => {
  const { httpError } = jest.requireActual("../../../src/utils/errors");
  return {
    cognitoUserExists: jest.fn(),
    emailEmUsoError: () =>
      httpError(409, "EMAIL_IN_USE", "Já existe um usuário com este email."),
  };
});

const mockUsuario = (usuario: Record<string, unknown> | null) =>
  (UsuarioRepository.findOne as jest.Mock).mockResolvedValue(usuario);

describe("verificarEmailService", () => {
  beforeEach(() => {
    mockUsuario(null);
    (cognitoUserExists as jest.Mock).mockResolvedValue(false);
  });

  it("normaliza o email antes de buscar", async () => {
    await verificarEmailService("  Ana@Exemplo.COM ", "professor");

    expect(UsuarioRepository.findOne).toHaveBeenCalledWith({
      email: "ana@exemplo.com",
    });
    expect(cognitoUserExists).toHaveBeenCalledWith("ana@exemplo.com");
  });

  it("devolve LIVRE quando não existe no banco nem no Cognito", async () => {
    await expect(
      verificarEmailService("ana@exemplo.com", "professor"),
    ).resolves.toEqual({ status: "LIVRE" });
  });

  it("devolve EM_USO quando só existe no Cognito", async () => {
    (cognitoUserExists as jest.Mock).mockResolvedValue(true);

    await expect(
      verificarEmailService("ana@exemplo.com", "responsavel"),
    ).resolves.toEqual({ status: "EM_USO" });
  });

  it("devolve RESPONSAVEL_EXISTENTE para responsável no contexto de responsável", async () => {
    mockUsuario({ _id: "u1", nome: "Ana", papel: "responsavel" });

    await expect(
      verificarEmailService("ana@exemplo.com", "responsavel"),
    ).resolves.toEqual({
      status: "RESPONSAVEL_EXISTENTE",
      papel: "responsavel",
      nome: "Ana",
    });
    expect(cognitoUserExists).not.toHaveBeenCalled();
  });

  it("devolve EM_USO para professor no contexto de responsável", async () => {
    mockUsuario({ _id: "u1", nome: "Carla", papel: "professor" });

    await expect(
      verificarEmailService("carla@exemplo.com", "responsavel"),
    ).resolves.toEqual({ status: "EM_USO", papel: "professor", nome: "Carla" });
  });

  it("devolve EM_USO para responsável no contexto de professor", async () => {
    mockUsuario({ _id: "u1", nome: "Ana", papel: "responsavel" });

    await expect(
      verificarEmailService("ana@exemplo.com", "professor"),
    ).resolves.toMatchObject({ status: "EM_USO", papel: "responsavel" });
  });
});

describe("assertEmailLivre", () => {
  beforeEach(() => {
    mockUsuario(null);
    (cognitoUserExists as jest.Mock).mockResolvedValue(false);
  });

  it("passa quando o email está livre", async () => {
    await expect(assertEmailLivre("nova@exemplo.com")).resolves.toBeUndefined();
  });

  it("lança 409 quando já existe usuário com o email", async () => {
    mockUsuario({ _id: "u1", nome: "Ana", papel: "responsavel" });

    await expect(assertEmailLivre("ana@exemplo.com")).rejects.toMatchObject({
      statusCode: 409,
      code: "EMAIL_IN_USE",
    });
  });

  it("lança 409 quando o email só existe no Cognito", async () => {
    (cognitoUserExists as jest.Mock).mockResolvedValue(true);

    await expect(assertEmailLivre("orfao@exemplo.com")).rejects.toMatchObject({
      statusCode: 409,
    });
  });
});
