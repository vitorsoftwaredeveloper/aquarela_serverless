import {
  createCognitoUser,
  removeCognitoUser,
} from "../../../src/libs/cognito";
import { provisionarConta } from "../../../src/services/usuarios/provisionarConta";
import { assertEmailLivre } from "../../../src/services/usuarios/verificarEmail";

jest.mock("../../../src/libs/cognito");
jest.mock("../../../src/services/usuarios/verificarEmail", () => ({
  assertEmailLivre: jest.fn(),
  normalizarEmail: (email: string) => email.trim().toLowerCase(),
}));

describe("provisionarConta", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    (createCognitoUser as jest.Mock).mockResolvedValue({
      sub: "sub-1",
      temporaryPassword: "Temp123!",
    });
    (removeCognitoUser as jest.Mock).mockResolvedValue(undefined);
  });

  it("devolve o cadastro com a senha temporária", async () => {
    await expect(
      provisionarConta("Ana@Exemplo.com", "professor", async (conta) => conta),
    ).resolves.toEqual({
      cognitoSub: "sub-1",
      email: "ana@exemplo.com",
      senhaTemporaria: "Temp123!",
    });
    expect(removeCognitoUser).not.toHaveBeenCalled();
  });

  it("não cria conta quando o e-mail está em uso", async () => {
    (assertEmailLivre as jest.Mock).mockRejectedValue(new Error("EM_USO"));
    await expect(
      provisionarConta("ana@exemplo.com", "professor", async () => ({})),
    ).rejects.toThrow("EM_USO");
    expect(createCognitoUser).not.toHaveBeenCalled();
  });

  it("desfaz a conta do Cognito quando o cadastro falha", async () => {
    const falha = new Error("banco fora do ar");
    await expect(
      provisionarConta("ana@exemplo.com", "professor", async () => {
        throw falha;
      }),
    ).rejects.toBe(falha);
    expect(removeCognitoUser).toHaveBeenCalledWith("ana@exemplo.com");
  });

  it("chave duplicada vira e-mail em uso, mesmo se o rollback falhar", async () => {
    (removeCognitoUser as jest.Mock).mockRejectedValue(new Error("throttling"));
    await expect(
      provisionarConta("ana@exemplo.com", "professor", async () => {
        throw Object.assign(new Error("dup"), { code: 11000 });
      }),
    ).rejects.toMatchObject({ statusCode: 409, code: "EMAIL_IN_USE" });
  });
});
