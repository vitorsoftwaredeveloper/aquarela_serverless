import { criarMensalidadeSeNaoExiste } from "../../../src/services/mensalidades/criarMensalidadeSeNaoExiste";
import { gerarMensalidadesIniciais } from "../../../src/services/mensalidades/gerarMensalidades";

jest.mock("../../../src/repositories/crianca.repository", () => ({
  CriancaRepository: { find: jest.fn() },
}));
jest.mock(
  "../../../src/services/mensalidades/criarMensalidadeSeNaoExiste",
  () => ({ criarMensalidadeSeNaoExiste: jest.fn() }),
);

const crianca = {
  _id: "c-1",
  financeiro: { valorMensalidade: 500, diaVencimento: 10 },
};

describe("gerarMensalidadesIniciais", () => {
  afterEach(() => jest.useRealTimers());

  it("inclui o mês corrente de Brasília no cadastro depois das 21h do último dia", async () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-10-31T22:00:00-03:00"));

    await gerarMensalidadesIniciais(crianca);

    const competencias = (
      criarMensalidadeSeNaoExiste as jest.Mock
    ).mock.calls.map(([, , ano, mes]) => [ano, mes]);
    expect(competencias).toEqual([
      [2026, 10],
      [2026, 11],
      [2026, 12],
    ]);
  });
});
