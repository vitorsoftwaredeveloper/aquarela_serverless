import { limparAnexosOrfaosService } from "../../../src/services/anexos/limparAnexosOrfaos";
import { deleteObject, listObjectsByPrefix } from "../../../src/libs/s3";
import { AgendaRepository } from "../../../src/repositories/agenda.repository";
import { EventoRepository } from "../../../src/repositories/evento.repository";
import { MensagemRepository } from "../../../src/repositories/mensagem.repository";

jest.mock("../../../src/libs/s3");
jest.mock("../../../src/repositories/agenda.repository", () => ({
  AgendaRepository: { distinct: jest.fn() },
}));
jest.mock("../../../src/repositories/evento.repository", () => ({
  EventoRepository: { distinct: jest.fn() },
}));
jest.mock("../../../src/repositories/mensagem.repository", () => ({
  MensagemRepository: { distinct: jest.fn() },
}));

const horasAtras = (h: number) => new Date(Date.now() - h * 60 * 60 * 1000);

const mockBucket = (keys: Record<string, Date>) =>
  (listObjectsByPrefix as jest.Mock).mockImplementation(
    async (prefixo: string) =>
      Object.entries(keys)
        .filter(([key]) => key.startsWith(prefixo))
        .map(([key, lastModified]) => ({ key, lastModified })),
  );

const keysApagadas = () =>
  (deleteObject as jest.Mock).mock.calls.map(([key]) => key).sort();

describe("limparAnexosOrfaos", () => {
  beforeEach(() => {
    for (const repository of [
      AgendaRepository,
      EventoRepository,
      MensagemRepository,
    ]) {
      (repository.distinct as jest.Mock).mockResolvedValue([]);
    }
  });

  it("apaga órfãos com mais de 24h dos três escopos e mantém os recentes", async () => {
    mockBucket({
      "mensagens/velho.pdf": horasAtras(48),
      "mensagens/novo.pdf": horasAtras(1),
      "agendas/velho.jpg": horasAtras(48),
      "eventos/velho.png": horasAtras(48),
    });

    const resultado = await limparAnexosOrfaosService();

    expect(resultado).toEqual({ removidos: 3 });
    expect(keysApagadas()).toEqual([
      "agendas/velho.jpg",
      "eventos/velho.png",
      "mensagens/velho.pdf",
    ]);
  });

  it("nunca apaga arquivo antigo ainda vinculado a um documento", async () => {
    mockBucket({
      "mensagens/em-uso.pdf": horasAtras(48),
      "agendas/em-uso.jpg": horasAtras(48),
      "eventos/em-uso.png": horasAtras(48),
    });
    (MensagemRepository.distinct as jest.Mock).mockResolvedValue([
      "mensagens/em-uso.pdf",
    ]);
    (AgendaRepository.distinct as jest.Mock).mockResolvedValue([
      "agendas/em-uso.jpg",
    ]);
    (EventoRepository.distinct as jest.Mock).mockResolvedValue([
      "eventos/em-uso.png",
    ]);

    expect(await limparAnexosOrfaosService()).toEqual({ removidos: 0 });
    expect(deleteObject).not.toHaveBeenCalled();
  });
});
