import { Payment } from "mercadopago";
import { criarCobrancaPix } from "../../src/libs/mercadopago";

jest.mock("mercadopago", () => ({
  MercadoPagoConfig: jest.fn(),
  Payment: jest.fn(),
}));
jest.mock("../../src/libs/secret", () => ({
  readSecret: jest.fn().mockResolvedValue("token"),
}));

describe("criarCobrancaPix", () => {
  const create = jest.fn();

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-18T15:00:00.000Z"));
    create.mockResolvedValue({
      id: 123,
      point_of_interaction: {
        transaction_data: { qr_code: "copia", qr_code_base64: "qr" },
      },
    });
    (Payment as unknown as jest.Mock).mockImplementation(() => ({ create }));
  });

  afterEach(() => jest.useRealTimers());

  it("vence em 1 hora, no fuso de Brasília, e leva a mensalidade como referência", async () => {
    await criarCobrancaPix({
      valor: 890,
      descricao: "Mensalidade 12/2026",
      payerEmail: "mae@example.com",
      mensalidadeId: "mens-1",
    });

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({
          external_reference: "mens-1",
          date_of_expiration: "2026-12-18T13:00:00.000-03:00",
        }),
      }),
    );
  });
});
