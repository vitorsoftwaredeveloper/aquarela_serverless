import { updateCriancaService } from "../../../src/services/criancas/updateCrianca";
import { CriancaRepository } from "../../../src/repositories/crianca.repository";
import { UsuarioRepository } from "../../../src/repositories/usuario.repository";
import { createUsuarioService } from "../../../src/services/usuarios/createUsuario";
import {
  deleteObject,
  getFotosBucket,
  putObject,
} from "../../../src/libs/s3";
import { sincronizarMensalidadesNaoPagas } from "../../../src/services/mensalidades/sincronizarMensalidadesNaoPagas";

jest.mock("../../../src/repositories/crianca.repository");
jest.mock("../../../src/repositories/usuario.repository");
jest.mock("../../../src/libs/cognito", () => ({
  cognitoUserExists: jest.fn().mockResolvedValue(false),
}));
jest.mock("../../../src/services/usuarios/createUsuario", () => ({
  createUsuarioService: jest.fn(),
}));
jest.mock(
  "../../../src/services/mensalidades/sincronizarMensalidadesNaoPagas",
  () => ({ sincronizarMensalidadesNaoPagas: jest.fn() }),
);
jest.mock("../../../src/libs/s3");

const admin = { _id: "admin-1", papel: "admin" } as any;
const responsavel = {
  _id: "usuario-9",
  papel: "responsavel",
  criancasVinculadas: ["crianca-1"],
} as any;

const FOTO = {
  contentType: "image/jpeg" as const,
  base64: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 1, 1, 1]).toString("base64"),
};
const KEY_NOVA_FOTO = /^criancas\/crianca-1\/[0-9a-f-]{36}\.jpg$/;

const mockCrianca = (extra: Record<string, unknown> = {}) =>
  (CriancaRepository.findById as jest.Mock).mockResolvedValue({
    _id: "crianca-1",
    nome: "Diego",
    responsaveis: [{ usuarioId: "usuario-9", nome: "Ana", cpf: "1" }],
    auditoria: [],
    ...extra,
  });

describe("updateCriancaService", () => {
  beforeEach(() => {
    mockCrianca();
    (getFotosBucket as jest.Mock).mockReturnValue("bucket");
    (putObject as jest.Mock).mockResolvedValue(undefined);
    (UsuarioRepository.findOne as jest.Mock).mockResolvedValue(null);
    (UsuarioRepository.updateOne as jest.Mock).mockResolvedValue(undefined);
    (createUsuarioService as jest.Mock).mockResolvedValue({
      _id: "usuario-novo",
      nome: "Beatriz",
      email: "bia@example.com",
      papel: "responsavel",
      senhaTemporaria: "Temp123!",
    });
  });

  it("grava a nova foto, audita e apaga a anterior", async () => {
    mockCrianca({ foto: "criancas/crianca-1/antiga.jpg" });

    await updateCriancaService(admin, "crianca-1", { foto: FOTO });

    const [, update] = (CriancaRepository.updateOne as jest.Mock).mock.calls[0];
    expect(update.$set.foto).toMatch(KEY_NOVA_FOTO);
    expect(update.$set.auditoria[0]).toMatchObject({
      usuarioId: "admin-1",
      campos: ["foto"],
    });
    expect(deleteObject).toHaveBeenCalledWith(
      "criancas/crianca-1/antiga.jpg",
    );
  });

  it("não grava o objeto base64 no documento", async () => {
    await updateCriancaService(admin, "crianca-1", {
      nome: "Diego Souza",
      foto: FOTO,
    });

    const [, update] = (CriancaRepository.updateOne as jest.Mock).mock.calls[0];
    expect(update.$set.foto).toMatch(KEY_NOVA_FOTO);
    expect(update.$set.nome).toBe("Diego Souza");
  });

  it("preserva o cadastro quando o upload da foto falha", async () => {
    mockCrianca({ foto: "criancas/crianca-1/antiga.jpg" });
    (putObject as jest.Mock).mockRejectedValue(new Error("S3 fora do ar"));

    await expect(
      updateCriancaService(admin, "crianca-1", { foto: FOTO }),
    ).rejects.toThrow("S3 fora do ar");

    expect(CriancaRepository.updateOne).not.toHaveBeenCalled();
    expect(deleteObject).not.toHaveBeenCalled();
  });

  it("propaga o novo financeiro para as mensalidades não pagas", async () => {
    mockCrianca({ financeiro: { valorMensalidade: 750, diaVencimento: 5 } });

    await updateCriancaService(admin, "crianca-1", {
      financeiro: { valorMensalidade: 1, diaVencimento: 5 },
    });

    expect(sincronizarMensalidadesNaoPagas).toHaveBeenCalledWith("crianca-1", {
      valorMensalidade: 1,
      diaVencimento: 5,
    });
  });

  it("não mexe em mensalidade quando o payload não traz financeiro", async () => {
    await updateCriancaService(admin, "crianca-1", { nome: "Diego Souza" });

    expect(sincronizarMensalidadesNaoPagas).not.toHaveBeenCalled();
  });

  describe("responsável", () => {
    it("edita o próprio filho", async () => {
      await updateCriancaService(responsavel, "crianca-1", {
        saude: { alergias: ["amendoim"] },
        foto: FOTO,
      });

      expect(CriancaRepository.updateOne).toHaveBeenCalled();
    });

    it("é barrado em financeiro (evita baixar a própria mensalidade)", async () => {
      await expect(
        updateCriancaService(responsavel, "crianca-1", {
          financeiro: { valorMensalidade: 1, diaVencimento: 5 },
        }),
      ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN" });

      expect(CriancaRepository.updateOne).not.toHaveBeenCalled();
    });

    it("é barrado em criança de terceiro", async () => {
      mockCrianca({ _id: "crianca-2", responsaveis: [] });

      await expect(
        updateCriancaService(responsavel, "crianca-2", { nome: "Outro" }),
      ).rejects.toMatchObject({ statusCode: 403 });
    });

    describe("mutação de responsaveis (OPS-01)", () => {
      const anaComUsuario = {
        usuarioId: "usuario-9",
        nome: "Ana",
        cpf: "529.982.247-25",
        parentesco: "Mãe",
        telefone: "11999990000",
        email: "ana@example.com",
        podeRetirar: false,
      };
      const avoSemUsuario = {
        nome: "Beatriz",
        cpf: "111.444.777-35",
        parentesco: "Avó",
        telefone: "11999991111",
        email: "bia@example.com",
        podeRetirar: false,
      };

      it("adicionar um novo responsável é barrado, mesmo com podeRetirar:false", async () => {
        mockCrianca({ responsaveis: [anaComUsuario] });

        await expect(
          updateCriancaService(responsavel, "crianca-1", {
            responsaveis: [anaComUsuario, avoSemUsuario],
          }),
        ).rejects.toMatchObject({
          statusCode: 403,
          code: "RESPONSAVEL_EXCLUSIVO_ADMIN",
        });

        expect(CriancaRepository.updateOne).not.toHaveBeenCalled();
      });

      it("adicionar um novo responsável com podeRetirar:true também é barrado", async () => {
        mockCrianca({ responsaveis: [anaComUsuario] });

        await expect(
          updateCriancaService(responsavel, "crianca-1", {
            responsaveis: [
              anaComUsuario,
              { ...avoSemUsuario, podeRetirar: true },
            ],
          }),
        ).rejects.toMatchObject({
          statusCode: 403,
          code: "RESPONSAVEL_EXCLUSIVO_ADMIN",
        });

        expect(CriancaRepository.updateOne).not.toHaveBeenCalled();
      });

      it("informar o email de quem não tinha é barrado", async () => {
        mockCrianca({
          responsaveis: [
            anaComUsuario,
            { ...avoSemUsuario, email: undefined },
          ],
        });

        await expect(
          updateCriancaService(responsavel, "crianca-1", {
            responsaveis: [anaComUsuario, avoSemUsuario],
          }),
        ).rejects.toMatchObject({
          statusCode: 403,
          code: "RESPONSAVEL_EXCLUSIVO_ADMIN",
        });
      });

      it("alterar podeRetirar de false para true é barrado", async () => {
        mockCrianca({ responsaveis: [anaComUsuario] });

        await expect(
          updateCriancaService(responsavel, "crianca-1", {
            responsaveis: [{ ...anaComUsuario, podeRetirar: true }],
          }),
        ).rejects.toMatchObject({
          statusCode: 403,
          code: "PODE_RETIRAR_EXCLUSIVO_ADMIN",
        });
      });

      it("alterar podeRetirar de true para false também é barrado", async () => {
        mockCrianca({
          responsaveis: [{ ...anaComUsuario, podeRetirar: true }],
        });

        await expect(
          updateCriancaService(responsavel, "crianca-1", {
            responsaveis: [{ ...anaComUsuario, podeRetirar: false }],
          }),
        ).rejects.toMatchObject({
          statusCode: 403,
          code: "PODE_RETIRAR_EXCLUSIVO_ADMIN",
        });
      });

      it("remover entrada com podeRetirar:true é barrado", async () => {
        mockCrianca({
          responsaveis: [
            { ...anaComUsuario, podeRetirar: true },
            avoSemUsuario,
          ],
        });

        await expect(
          updateCriancaService(responsavel, "crianca-1", {
            responsaveis: [avoSemUsuario],
          }),
        ).rejects.toMatchObject({
          statusCode: 403,
          code: "PODE_RETIRAR_EXCLUSIVO_ADMIN",
        });
      });

      it("remover entrada com podeRetirar:false passa", async () => {
        mockCrianca({ responsaveis: [anaComUsuario, avoSemUsuario] });

        await updateCriancaService(responsavel, "crianca-1", {
          responsaveis: [anaComUsuario],
        });

        expect(CriancaRepository.updateOne).toHaveBeenCalled();
      });

      it("alterar usuarioId de uma entrada é barrado", async () => {
        mockCrianca({ responsaveis: [avoSemUsuario] });

        await expect(
          updateCriancaService(responsavel, "crianca-1", {
            responsaveis: [{ ...avoSemUsuario, usuarioId: "usuario-novo" }],
          }),
        ).rejects.toMatchObject({
          statusCode: 403,
          code: "PODE_RETIRAR_EXCLUSIVO_ADMIN",
        });
      });

      it("trocar o CPF de quem já está na lista é barrado (vira pessoa nova)", async () => {
        mockCrianca({ responsaveis: [anaComUsuario] });

        await expect(
          updateCriancaService(responsavel, "crianca-1", {
            responsaveis: [
              {
                ...anaComUsuario,
                nome: "Terceiro",
                cpf: "390.533.447-05",
                email: "terceiro@example.com",
              },
            ],
          }),
        ).rejects.toMatchObject({
          statusCode: 403,
          code: "RESPONSAVEL_EXCLUSIVO_ADMIN",
        });

        expect(CriancaRepository.updateOne).not.toHaveBeenCalled();
      });

      it("repetir a mesma pessoa duas vezes na lista é barrado", async () => {
        mockCrianca({ responsaveis: [anaComUsuario] });

        await expect(
          updateCriancaService(responsavel, "crianca-1", {
            responsaveis: [anaComUsuario, anaComUsuario],
          }),
        ).rejects.toMatchObject({
          statusCode: 403,
          code: "RESPONSAVEL_EXCLUSIVO_ADMIN",
        });
      });

      it("responsável não renomeia a conta do outro responsável", async () => {
        const joao = { ...anaComUsuario, usuarioId: "usuario-joao", nome: "João", cpf: "390.533.447-05", email: "joao@example.com" };
        mockCrianca({ responsaveis: [anaComUsuario, joao] });

        await updateCriancaService(responsavel, "crianca-1", {
          responsaveis: [anaComUsuario, { ...joao, nome: "Outro Nome" }],
        });

        const alvos = (UsuarioRepository.updateOne as jest.Mock).mock.calls.map(
          ([filtro]) => filtro._id,
        );
        expect(alvos).not.toContain("usuario-joao");
      });

      it("editar nome/telefone/cpf de uma entrada passa", async () => {
        mockCrianca({ responsaveis: [anaComUsuario] });

        await updateCriancaService(responsavel, "crianca-1", {
          responsaveis: [
            {
              ...anaComUsuario,
              nome: "Ana Souza",
              telefone: "11988887777",
              cpf: "529.982.247-25",
            },
          ],
        });

        expect(CriancaRepository.updateOne).toHaveBeenCalled();
      });

      it("reordenar o array não muda o resultado (casamento não é por índice)", async () => {
        mockCrianca({
          responsaveis: [
            { ...anaComUsuario, podeRetirar: true },
            avoSemUsuario,
          ],
        });

        await updateCriancaService(responsavel, "crianca-1", {
          responsaveis: [
            avoSemUsuario,
            { ...anaComUsuario, podeRetirar: true },
          ],
        });

        expect(CriancaRepository.updateOne).toHaveBeenCalled();
      });

      it("admin pode conceder podeRetirar livremente", async () => {
        mockCrianca({ responsaveis: [anaComUsuario] });

        await updateCriancaService(admin, "crianca-1", {
          responsaveis: [{ ...anaComUsuario, podeRetirar: true }],
        });

        expect(CriancaRepository.updateOne).toHaveBeenCalled();
      });

      it("admin pode adicionar um novo responsável livremente", async () => {
        mockCrianca({ responsaveis: [anaComUsuario] });

        await updateCriancaService(admin, "crianca-1", {
          responsaveis: [anaComUsuario, avoSemUsuario],
        });

        expect(CriancaRepository.updateOne).toHaveBeenCalled();
      });

      describe("acesso automático (novo responsável no admin)", () => {
        it("cria o usuário e devolve a senha temporária em acessosResponsaveis", async () => {
          mockCrianca({ responsaveis: [anaComUsuario] });

          const resultado = await updateCriancaService(admin, "crianca-1", {
            responsaveis: [anaComUsuario, avoSemUsuario],
          });

          expect(createUsuarioService).toHaveBeenCalledWith({
            nome: avoSemUsuario.nome,
            email: avoSemUsuario.email,
            papel: "responsavel",
            telefone: avoSemUsuario.telefone,
          });
          expect(resultado.acessosResponsaveis).toEqual([
            {
              nome: "Beatriz",
              email: "bia@example.com",
              senhaTemporaria: "Temp123!",
            },
          ]);

          const [, update] = (CriancaRepository.updateOne as jest.Mock).mock
            .calls[0];
          expect(update.$set.responsaveis).toEqual([
            anaComUsuario,
            { ...avoSemUsuario, usuarioId: "usuario-novo" },
          ]);

          expect(UsuarioRepository.updateOne).toHaveBeenCalledWith(
            { _id: "usuario-novo" },
            { $addToSet: { criancasVinculadas: "crianca-1" } },
          );
        });

        it("reaproveita usuário existente por email, sem gerar acesso novo", async () => {
          mockCrianca({ responsaveis: [anaComUsuario] });
          (UsuarioRepository.findOne as jest.Mock).mockResolvedValue({
            _id: "usuario-existente",
            email: avoSemUsuario.email,
            papel: "responsavel",
          });

          const resultado = await updateCriancaService(admin, "crianca-1", {
            responsaveis: [anaComUsuario, avoSemUsuario],
          });

          expect(createUsuarioService).not.toHaveBeenCalled();
          expect(resultado.acessosResponsaveis).toEqual([]);

          const [, update] = (CriancaRepository.updateOne as jest.Mock).mock
            .calls[0];
          expect(update.$set.responsaveis).toEqual([
            anaComUsuario,
            { ...avoSemUsuario, usuarioId: "usuario-existente" },
          ]);
        });

        it("recusa email que já pertence a um professor, sem gravar nada", async () => {
          mockCrianca({ responsaveis: [anaComUsuario] });
          (UsuarioRepository.findOne as jest.Mock).mockResolvedValue({
            _id: "usuario-professor",
            nome: "Prof. Carla",
            email: avoSemUsuario.email,
            papel: "professor",
          });

          await expect(
            updateCriancaService(admin, "crianca-1", {
              responsaveis: [anaComUsuario, avoSemUsuario],
            }),
          ).rejects.toMatchObject({ statusCode: 409, code: "EMAIL_IN_USE" });

          expect(createUsuarioService).not.toHaveBeenCalled();
          expect(CriancaRepository.updateOne).not.toHaveBeenCalled();
        });

        it("recusa responsável novo com o email de um já vinculado", async () => {
          mockCrianca({ responsaveis: [anaComUsuario] });

          await expect(
            updateCriancaService(admin, "crianca-1", {
              responsaveis: [
                anaComUsuario,
                { ...avoSemUsuario, email: anaComUsuario.email.toUpperCase() },
              ],
            }),
          ).rejects.toMatchObject({ statusCode: 400, code: "EMAIL_DUPLICADO" });

          expect(createUsuarioService).not.toHaveBeenCalled();
          expect(CriancaRepository.updateOne).not.toHaveBeenCalled();
        });

        it("não cria acesso para responsável já vinculado (mesmo CPF)", async () => {
          mockCrianca({ responsaveis: [anaComUsuario] });

          const resultado = await updateCriancaService(admin, "crianca-1", {
            responsaveis: [{ ...anaComUsuario, nome: "Ana Souza" }],
          });

          expect(createUsuarioService).not.toHaveBeenCalled();
          expect(UsuarioRepository.findOne).not.toHaveBeenCalled();
          expect(resultado.acessosResponsaveis).toEqual([]);
        });
      });

      describe("sincronização de criancasVinculadas", () => {
        const joaoComUsuario = {
          usuarioId: "usuario-joao",
          nome: "Joao",
          cpf: "111.444.777-35",
          parentesco: "Pai",
          telefone: "11999991111",
          email: "joao@example.com",
          podeRetirar: true,
        };

        it("desvincula o responsável removido da criança", async () => {
          mockCrianca({ responsaveis: [anaComUsuario, joaoComUsuario] });

          await updateCriancaService(admin, "crianca-1", {
            responsaveis: [anaComUsuario],
          });

          expect(UsuarioRepository.updateOne).toHaveBeenCalledWith(
            { _id: "usuario-joao" },
            { $pull: { criancasVinculadas: "crianca-1" } },
          );
        });

        it("não mexe em quem continua na lista", async () => {
          mockCrianca({ responsaveis: [anaComUsuario, joaoComUsuario] });

          await updateCriancaService(admin, "crianca-1", {
            responsaveis: [anaComUsuario],
          });

          const alvos = (
            UsuarioRepository.updateOne as jest.Mock
          ).mock.calls.map(([filtro]) => filtro._id);
          expect(alvos).not.toContain("usuario-9");
        });

        it("não toca no vínculo quando o payload não traz responsaveis", async () => {
          mockCrianca({ responsaveis: [anaComUsuario, joaoComUsuario] });

          await updateCriancaService(admin, "crianca-1", { nome: "Diego" });

          expect(UsuarioRepository.updateOne).not.toHaveBeenCalled();
        });

        it("nome e telefone novos vão para a conta e para as outras fichas", async () => {
          mockCrianca({ responsaveis: [anaComUsuario] });

          await updateCriancaService(admin, "crianca-1", {
            responsaveis: [
              { ...anaComUsuario, nome: "Ana Souza", telefone: "11988887777" },
            ],
          });

          expect(UsuarioRepository.updateOne).toHaveBeenCalledWith(
            { _id: "usuario-9", papel: "responsavel" },
            { $set: { nome: "Ana Souza", telefone: "11988887777" } },
          );
          expect(CriancaRepository.updateMany).toHaveBeenCalledWith(
            { "responsaveis.usuarioId": "usuario-9" },
            {
              $set: {
                "responsaveis.$[responsavel].nome": "Ana Souza",
                "responsaveis.$[responsavel].telefone": "11988887777",
              },
            },
            { arrayFilters: [{ "responsavel.usuarioId": "usuario-9" }] },
          );
        });

        it("ignora usuarioId forjado no payload e mantém o gravado no banco", async () => {
          mockCrianca({ responsaveis: [anaComUsuario] });

          await updateCriancaService(admin, "crianca-1", {
            responsaveis: [{ ...anaComUsuario, usuarioId: "usuario-intruso" }],
          });

          const [, update] = (CriancaRepository.updateOne as jest.Mock).mock
            .calls[0];
          expect(update.$set.responsaveis[0].usuarioId).toBe("usuario-9");
          expect(UsuarioRepository.updateOne).not.toHaveBeenCalled();
        });
      });
    });
  });

  it("404 quando a criança não existe", async () => {
    (CriancaRepository.findById as jest.Mock).mockResolvedValue(null);

    await expect(
      updateCriancaService(admin, "crianca-1", { nome: "X" }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});
