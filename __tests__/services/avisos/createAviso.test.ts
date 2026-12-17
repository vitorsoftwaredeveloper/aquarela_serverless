import { AvisoRepository } from "../../../src/repositories/aviso.repository";
import { createAvisoService } from "../../../src/services/avisos/createAviso";
import { enviarNotificacao } from "../../../src/services/notificacoes/enviarNotificacao";
import { IUsuario } from "../../../src/types/usuarios";

jest.mock("../../../src/repositories/aviso.repository", () => ({
  AvisoRepository: { insertOne: jest.fn() },
}));
jest.mock("../../../src/services/shared/destinatarios", () => ({
  destinatariosDaTurmaOuEscola: jest.fn().mockResolvedValue(["u1"]),
}));
jest.mock("../../../src/services/notificacoes/enviarNotificacao");

it("devolve o aviso salvo mesmo quando a notificação falha", async () => {
  const aviso = { _id: "a1", titulo: "Reunião" };
  (AvisoRepository.insertOne as jest.Mock).mockResolvedValue(aviso);
  (enviarNotificacao as jest.Mock).mockRejectedValue(new Error("FCM fora"));

  await expect(
    createAvisoService({ _id: "admin" } as IUsuario, {
      titulo: "Reunião",
      corpo: "Às 18h",
    }),
  ).resolves.toEqual(aviso);
});
