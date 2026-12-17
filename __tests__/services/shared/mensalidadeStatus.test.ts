import { MensalidadeRepository } from "../../../src/repositories/mensalidade.repository";
import { atualizarMensalidadesAtrasadas } from "../../../src/services/shared/mensalidadeStatus";

jest.mock("../../../src/repositories/mensalidade.repository", () => ({
  MensalidadeRepository: { updateMany: jest.fn() },
}));

const vencimento = new Date("2026-12-10");

const atrasadaEm = async (agora: string): Promise<boolean> => {
  jest.useFakeTimers().setSystemTime(new Date(agora));
  await atualizarMensalidadesAtrasadas({ criancaId: "c-1" });
  const [filtro] = (MensalidadeRepository.updateMany as jest.Mock).mock.lastCall;
  return vencimento < filtro.vencimento.$lt;
};

describe("atualizarMensalidadesAtrasadas", () => {
  afterEach(() => jest.useRealTimers());

  it.each([
    ["2026-12-09T21:30:00-03:00", false],
    ["2026-12-10T10:00:00-03:00", false],
    ["2026-12-10T23:59:00-03:00", false],
    ["2026-12-11T00:01:00-03:00", true],
  ])("vencimento dia 10, agora %s: atrasada = %s", async (agora, esperado) => {
    expect(await atrasadaEm(agora)).toBe(esperado);
  });
});
