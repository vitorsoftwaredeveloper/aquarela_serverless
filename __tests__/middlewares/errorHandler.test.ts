import mongoose from "mongoose";
import { withErrorHandling } from "../../src/middlewares/errorHandler";
import { CriancaSchema } from "../../src/models/Crianca";
import { httpError } from "../../src/utils/errors";

const responder = async (falhar: () => unknown) => {
  const { statusCode, body } = await withErrorHandling(async () => {
    throw await falhar();
  })({});
  return { statusCode, error: JSON.parse(body).error };
};

describe("withErrorHandling", () => {
  let log: jest.SpyInstance;

  beforeEach(() => {
    log = jest.spyOn(console, "error").mockImplementation();
  });

  afterEach(() => log.mockRestore());

  it("devolve código, mensagem e detalhes do erro de regra", async () => {
    await expect(
      responder(() =>
        httpError(409, "EMAIL_IN_USE", "E-mail em uso.", { email: "a@x.com" }),
      ),
    ).resolves.toEqual({
      statusCode: 409,
      error: {
        code: "EMAIL_IN_USE",
        message: "E-mail em uso.",
        details: { email: "a@x.com" },
      },
    });
  });

  it("esconde a mensagem da falha interna e a mantém no log", async () => {
    const resposta = await responder(() =>
      Object.assign(new Error("UnknownError"), { code: "ECONNRESET" }),
    );

    expect(resposta).toEqual({
      statusCode: 500,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Algo deu errado do nosso lado. Tente de novo em instantes.",
      },
    });
    expect(log).toHaveBeenCalledWith(
      "handler error",
      expect.objectContaining({ message: "UnknownError" }),
    );
  });

  it("responde 400 quando o id da URL não é um ObjectId", async () => {
    const Crianca = mongoose.model("criancaErro", CriancaSchema);

    const resposta = await responder(() =>
      Crianca.findById("abc").then(
        () => null,
        (error) => error,
      ),
    );

    expect(resposta).toEqual({
      statusCode: 400,
      error: { code: "ID_INVALIDO", message: "Identificador inválido." },
    });
  });
});
