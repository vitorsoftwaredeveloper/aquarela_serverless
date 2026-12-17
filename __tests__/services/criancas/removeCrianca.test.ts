import { removeCriancaService } from "../../../src/services/criancas/removeCrianca";
import { CriancaRepository } from "../../../src/repositories/crianca.repository";
import { AgendaRepository } from "../../../src/repositories/agenda.repository";
import { MensagemRepository } from "../../../src/repositories/mensagem.repository";
import { MensalidadeRepository } from "../../../src/repositories/mensalidade.repository";
import { PagamentoRepository } from "../../../src/repositories/pagamento.repository";
import { UsuarioRepository } from "../../../src/repositories/usuario.repository";
import { removeUsuarioService } from "../../../src/services/usuarios/removeUsuario";
import { deleteObject, getFotosBucket } from "../../../src/libs/s3";

jest.mock("../../../src/repositories/crianca.repository", () => ({
  CriancaRepository: {
    findById: jest.fn(),
    deleteOne: jest.fn(),
    count: jest.fn(),
  },
}));
jest.mock("../../../src/repositories/agenda.repository", () => ({
  AgendaRepository: { deleteMany: jest.fn() },
}));
jest.mock("../../../src/repositories/mensagem.repository", () => ({
  MensagemRepository: { find: jest.fn(), deleteMany: jest.fn() },
}));
jest.mock("../../../src/repositories/mensalidade.repository", () => ({
  MensalidadeRepository: { deleteMany: jest.fn() },
}));
jest.mock("../../../src/repositories/pagamento.repository", () => ({
  PagamentoRepository: { deleteMany: jest.fn() },
}));
jest.mock("../../../src/repositories/usuario.repository", () => ({
  UsuarioRepository: {
    updateMany: jest.fn(),
    findById: jest.fn(),
  },
}));
jest.mock("../../../src/services/usuarios/removeUsuario", () => ({
  removeUsuarioService: jest.fn(),
}));
jest.mock("../../../src/libs/s3");

const crianca = {
  _id: "crianca-1",
  foto: "criancas/crianca-1/a.jpg",
  responsaveis: [],
};

describe("removeCriancaService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (CriancaRepository.findById as jest.Mock).mockResolvedValue(crianca);
    (MensagemRepository.find as jest.Mock).mockResolvedValue([]);
    (getFotosBucket as jest.Mock).mockReturnValue("bucket");
    (CriancaRepository.count as jest.Mock).mockResolvedValue(0);
  });

  it("lança 404 quando a criança não existe", async () => {
    (CriancaRepository.findById as jest.Mock).mockResolvedValue(null);

    await expect(removeCriancaService("crianca-1")).rejects.toMatchObject({
      statusCode: 404,
      code: "NOT_FOUND",
    });
    expect(MensagemRepository.deleteMany).not.toHaveBeenCalled();
  });

  it("apaga em cadeia agenda, mensalidades, pagamentos e mensagens da criança", async () => {
    await removeCriancaService("crianca-1");

    expect(AgendaRepository.deleteMany).toHaveBeenCalledWith({
      criancaId: "crianca-1",
    });
    expect(MensalidadeRepository.deleteMany).toHaveBeenCalledWith({
      criancaId: "crianca-1",
    });
    expect(PagamentoRepository.deleteMany).toHaveBeenCalledWith({
      criancaId: "crianca-1",
    });
    expect(MensagemRepository.deleteMany).toHaveBeenCalledWith({
      criancaId: "crianca-1",
    });
    expect(CriancaRepository.deleteOne).toHaveBeenCalledWith({
      _id: "crianca-1",
    });
  });

  it("remove do bucket a foto da criança e os anexos das mensagens apagadas", async () => {
    let mensagens = [
      { _id: "msg-1", anexos: [{ key: "mensagens/a.pdf" }] },
      { _id: "msg-2", anexos: [{ key: "mensagens/b.png" }] },
    ];
    (MensagemRepository.find as jest.Mock).mockImplementation(
      async () => mensagens,
    );
    (MensagemRepository.deleteMany as jest.Mock).mockImplementation(
      async () => {
        mensagens = [];
      },
    );

    await removeCriancaService("crianca-1");

    const keys = (deleteObject as jest.Mock).mock.calls.map(([key]) => key);
    expect(keys.sort()).toEqual([
      "criancas/crianca-1/a.jpg",
      "mensagens/a.pdf",
      "mensagens/b.png",
    ]);
  });

  describe("acesso dos responsáveis", () => {
    beforeEach(() => {
      (CriancaRepository.findById as jest.Mock).mockResolvedValue({
        ...crianca,
        responsaveis: [{ usuarioId: "usuario-1" }],
      });
      (UsuarioRepository.findById as jest.Mock).mockResolvedValue({
        _id: "usuario-1",
        papel: "responsavel",
      });
    });

    it("remove a conta de quem não tem outra criança", async () => {
      await removeCriancaService("crianca-1");

      expect(removeUsuarioService).toHaveBeenCalledWith("usuario-1");
    });

    it("mantém a conta de quem ainda é responsável por outra criança", async () => {
      (CriancaRepository.count as jest.Mock).mockResolvedValue(1);

      await removeCriancaService("crianca-1");

      expect(removeUsuarioService).not.toHaveBeenCalled();
    });

    it("mantém a conta vinculada que não é de responsável", async () => {
      (UsuarioRepository.findById as jest.Mock).mockResolvedValue({
        _id: "usuario-1",
        papel: "professor",
      });

      await removeCriancaService("crianca-1");

      expect(removeUsuarioService).not.toHaveBeenCalled();
    });
  });
});
