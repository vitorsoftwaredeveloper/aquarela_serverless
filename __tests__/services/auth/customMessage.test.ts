import { CustomMessageTriggerEvent } from "aws-lambda";
import { customMessageService } from "../../../src/services/auth/customMessage";
import { UsuarioRepository } from "../../../src/repositories/usuario.repository";

jest.mock("../../../src/repositories/usuario.repository", () => ({
  UsuarioRepository: { findOne: jest.fn() },
}));

const findOne = UsuarioRepository.findOne as jest.Mock;

const buildEvent = (
  triggerSource: string,
  userAttributes: Record<string, string> = {
    sub: "sub-123",
    email: "ana@email.com",
  },
): CustomMessageTriggerEvent =>
  ({
    triggerSource,
    userName: "ana@email.com",
    request: { userAttributes, codeParameter: "{####}" },
    response: { smsMessage: "", emailMessage: "", emailSubject: "" },
  }) as unknown as CustomMessageTriggerEvent;

describe("customMessageService", () => {
  const originalUrl = process.env.FRONTEND_URL;

  beforeEach(() => {
    process.env.FRONTEND_URL = "https://app.aquarela.com";
  });

  afterAll(() => {
    process.env.FRONTEND_URL = originalUrl;
  });

  it("monta o e-mail de redefinição com o nome do usuário", async () => {
    findOne.mockResolvedValue({ nome: "Ana Souza" });

    const result = await customMessageService(
      buildEvent("CustomMessage_ForgotPassword"),
    );

    expect(findOne).toHaveBeenCalledWith({ cognitoSub: "sub-123" }, { nome: 1 });
    expect(result.response.emailSubject).toBe(
      "Crie uma nova senha na Aquarela Kids",
    );
    expect(result.response.emailMessage).toContain("Oi, Ana.");
    expect(result.response.emailMessage).toContain(
      "/redefinir-senha#u=sub-123&amp;c={####}",
    );
  });

  it("segue sem nome quando o banco falha", async () => {
    findOne.mockRejectedValue(new Error("down"));

    const result = await customMessageService(
      buildEvent("CustomMessage_ForgotPassword"),
    );

    expect(result.response.emailMessage).toContain("Oi. Recebemos");
  });

  it("segue sem nome quando o banco demora", async () => {
    jest.useFakeTimers();
    findOne.mockReturnValue(new Promise(() => undefined));

    const pending = customMessageService(
      buildEvent("CustomMessage_ForgotPassword"),
    );
    await jest.advanceTimersByTimeAsync(2500);
    const result = await pending;

    expect(result.response.emailMessage).toContain("Oi. Recebemos");
    jest.useRealTimers();
  });

  it("não mexe em outros gatilhos", async () => {
    const event = buildEvent("CustomMessage_AdminCreateUser");
    const result = await customMessageService(event);

    expect(findOne).not.toHaveBeenCalled();
    expect(result.response.emailMessage).toBe("");
  });

  it("mantém o e-mail padrão sem FRONTEND_URL", async () => {
    delete process.env.FRONTEND_URL;
    const result = await customMessageService(
      buildEvent("CustomMessage_ForgotPassword"),
    );

    expect(result.response.emailMessage).toBe("");
  });
});
