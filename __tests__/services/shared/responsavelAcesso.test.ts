import {
  assertResponsaveisElegiveis,
  ensureResponsavelUsuario,
} from "../../../src/services/shared/responsavelAcesso";
import { UsuarioRepository } from "../../../src/repositories/usuario.repository";
import { createUsuarioService } from "../../../src/services/usuarios/createUsuario";
import { cognitoUserExists } from "../../../src/libs/cognito";

jest.mock("../../../src/repositories/usuario.repository");
jest.mock("../../../src/services/usuarios/createUsuario", () => ({
  createUsuarioService: jest.fn(),
}));
jest.mock("../../../src/libs/cognito", () => ({
  cognitoUserExists: jest.fn(),
}));

const responsavel = (email?: string, nome = "Ana") =>
  ({
    nome,
    cpf: "529.982.247-25",
    parentesco: "Mãe",
    telefone: "11999990000",
    email,
    podeRetirar: true,
  }) as any;

const mockUsuarioPorEmail = (porEmail: Record<string, unknown>) =>
  (UsuarioRepository.findOne as jest.Mock).mockImplementation(
    async ({ email }: { email: string }) => porEmail[email] ?? null,
  );

describe("assertResponsaveisElegiveis", () => {
  beforeEach(() => {
    mockUsuarioPorEmail({});
    (cognitoUserExists as jest.Mock).mockResolvedValue(false);
  });

  it("aceita emails livres e responsáveis já cadastrados", async () => {
    mockUsuarioPorEmail({
      "joao@exemplo.com": { _id: "u1", nome: "João", papel: "responsavel" },
    });

    await expect(
      assertResponsaveisElegiveis([
        responsavel("joao@exemplo.com", "João"),
        responsavel("nova@exemplo.com"),
      ], []),
    ).resolves.toBeUndefined();
  });

  it("dispensa o email a partir do segundo responsável", async () => {
    await expect(
      assertResponsaveisElegiveis(
        [
          responsavel("ana@exemplo.com"),
          responsavel(undefined, "Pedro"),
          responsavel(undefined, "Rita"),
        ],
        [],
      ),
    ).resolves.toBeUndefined();
  });

  it("exige o email do primeiro responsável", async () => {
    await expect(
      assertResponsaveisElegiveis([responsavel()], []),
    ).rejects.toMatchObject({ statusCode: 400, code: "EMAIL_OBRIGATORIO" });
  });

  it("não deixa apagar o email de quem já tem conta", async () => {
    const pedro = { ...responsavel(undefined, "Pedro"), cpf: "11144477735" };

    await expect(
      assertResponsaveisElegiveis(
        [responsavel("ana@exemplo.com"), pedro],
        [{ ...pedro, email: "pedro@exemplo.com", usuarioId: "u2" }],
      ),
    ).rejects.toMatchObject({ statusCode: 400, code: "EMAIL_OBRIGATORIO" });
  });

  it("recusa email de professor com 409 e aponta o email", async () => {
    mockUsuarioPorEmail({
      "carla@exemplo.com": { _id: "u1", nome: "Carla", papel: "professor" },
    });

    await expect(
      assertResponsaveisElegiveis([responsavel("Carla@Exemplo.com")], []),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "EMAIL_IN_USE",
      details: { email: "carla@exemplo.com" },
      message: expect.stringContaining("professor"),
    });
  });

  it("não reavalia o email de quem já é responsável da criança", async () => {
    mockUsuarioPorEmail({
      "carla@exemplo.com": { _id: "u1", nome: "Carla", papel: "professor" },
    });
    const jaCadastrado = responsavel("carla@exemplo.com");

    await expect(
      assertResponsaveisElegiveis([jaCadastrado], [jaCadastrado]),
    ).resolves.toBeUndefined();
  });

  it("recusa email que só existe no Cognito", async () => {
    (cognitoUserExists as jest.Mock).mockResolvedValue(true);

    await expect(
      assertResponsaveisElegiveis([responsavel("orfao@exemplo.com")], []),
    ).rejects.toMatchObject({ statusCode: 409, code: "EMAIL_IN_USE" });
  });

  it("recusa o mesmo email em dois responsáveis antes de consultar o banco", async () => {
    await expect(
      assertResponsaveisElegiveis([
        responsavel("ana@exemplo.com"),
        responsavel(" ANA@exemplo.com ", "Pedro"),
      ], []),
    ).rejects.toMatchObject({ statusCode: 400, code: "EMAIL_DUPLICADO" });

    expect(UsuarioRepository.findOne).not.toHaveBeenCalled();
  });
});

describe("ensureResponsavelUsuario", () => {
  beforeEach(() => {
    mockUsuarioPorEmail({});
    (createUsuarioService as jest.Mock).mockResolvedValue({
      _id: "u-novo",
      nome: "Ana",
      email: "ana@exemplo.com",
      papel: "responsavel",
      senhaTemporaria: "Temp123!",
    });
  });

  it("reaproveita responsável existente sem criar acesso", async () => {
    mockUsuarioPorEmail({
      "ana@exemplo.com": { _id: "u1", nome: "Ana", papel: "responsavel" },
    });

    await expect(
      ensureResponsavelUsuario(responsavel("ana@exemplo.com")),
    ).resolves.toEqual({ usuarioId: "u1" });
    expect(createUsuarioService).not.toHaveBeenCalled();
  });

  it("não vincula responsável ao usuário de um professor", async () => {
    mockUsuarioPorEmail({
      "carla@exemplo.com": { _id: "u1", nome: "Carla", papel: "professor" },
    });

    await expect(
      ensureResponsavelUsuario(responsavel("carla@exemplo.com")),
    ).rejects.toMatchObject({ statusCode: 409, code: "EMAIL_IN_USE" });
    expect(createUsuarioService).not.toHaveBeenCalled();
  });

  it("cria acesso de responsável quando o email é novo", async () => {
    await expect(
      ensureResponsavelUsuario(responsavel("ana@exemplo.com")),
    ).resolves.toEqual({
      usuarioId: "u-novo",
      acessoCriado: {
        nome: "Ana",
        email: "ana@exemplo.com",
        senhaTemporaria: "Temp123!",
      },
    });
    expect(createUsuarioService).toHaveBeenCalledWith(
      expect.objectContaining({ email: "ana@exemplo.com", papel: "responsavel" }),
    );
  });
});
