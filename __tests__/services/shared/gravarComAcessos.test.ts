import { UsuarioRepository } from "../../../src/repositories/usuario.repository";
import { removerConta } from "../../../src/services/shared/removerConta";
import { gravarComAcessos } from "../../../src/services/shared/responsavelAcesso";
import { createUsuarioService } from "../../../src/services/usuarios/createUsuario";
import { IResponsavel } from "../../../src/types/criancas";

jest.mock("../../../src/repositories/usuario.repository", () => ({
  UsuarioRepository: { findOne: jest.fn() },
}));
jest.mock("../../../src/services/usuarios/createUsuario");
jest.mock("../../../src/services/shared/removerConta");

const responsavel = (nome: string, cpf: string): IResponsavel => ({
  nome,
  cpf,
  parentesco: "Mãe",
  telefone: "11999990000",
  email: `${nome}@x.com`,
  podeRetirar: true,
});
const ana = responsavel("ana", "39053344705");
const bia = responsavel("bia", "11144477735");

describe("gravarComAcessos", () => {
  beforeEach(() => {
    (removerConta as jest.Mock).mockResolvedValue(undefined);
    (createUsuarioService as jest.Mock).mockImplementation(
      async ({ nome, email }) => ({
        _id: `id-${nome}`,
        nome,
        email,
        senhaTemporaria: "temp",
      }),
    );
  });

  it("apaga só as contas que criou quando a gravação falha", async () => {
    (UsuarioRepository.findOne as jest.Mock).mockImplementation(
      async ({ email }) =>
        email === "ana@x.com" ? { _id: "antiga", papel: "responsavel" } : null,
    );

    await expect(
      gravarComAcessos([ana, bia], [], async () => {
        throw new Error("banco fora");
      }),
    ).rejects.toThrow("banco fora");

    expect((removerConta as jest.Mock).mock.calls).toEqual([
      [{ _id: "id-bia", email: "bia@x.com" }],
    ]);
  });

  it("apaga a primeira conta quando a segunda não pode ser criada", async () => {
    (UsuarioRepository.findOne as jest.Mock).mockResolvedValue(null);
    (createUsuarioService as jest.Mock)
      .mockResolvedValueOnce({ _id: "id-ana", nome: "ana", email: "ana@x.com" })
      .mockRejectedValueOnce(new Error("cognito fora"));
    const gravar = jest.fn();

    await expect(gravarComAcessos([ana, bia], [], gravar)).rejects.toThrow(
      "cognito fora",
    );

    expect(gravar).not.toHaveBeenCalled();
    expect(removerConta).toHaveBeenCalledTimes(1);
  });

  it("grava o responsável sem email sem criar conta", async () => {
    (UsuarioRepository.findOne as jest.Mock).mockResolvedValue(null);
    const biaSemEmail = { ...bia, email: undefined };

    const { responsaveis, acessosCriados } = await gravarComAcessos(
      [ana, biaSemEmail],
      [],
      jest.fn(),
    );

    expect(responsaveis?.[1].usuarioId).toBeUndefined();
    expect(acessosCriados.map(({ nome }) => nome)).toEqual(["ana"]);
    expect(createUsuarioService).toHaveBeenCalledTimes(1);
  });

  it("cria a conta quando o email é informado depois", async () => {
    (UsuarioRepository.findOne as jest.Mock).mockResolvedValue(null);

    const { responsaveis } = await gravarComAcessos(
      [bia],
      [{ ...bia, email: undefined }],
      jest.fn(),
    );

    expect(responsaveis?.[0].usuarioId).toBe("id-bia");
  });

  it("grava sem mexer em contas quando não há responsáveis no pedido", async () => {
    const gravar = jest.fn();

    const resultado = await gravarComAcessos(undefined, [ana], gravar);

    expect(gravar).toHaveBeenCalledWith(undefined);
    expect(resultado).toEqual({ responsaveis: undefined, acessosCriados: [] });
  });
});
