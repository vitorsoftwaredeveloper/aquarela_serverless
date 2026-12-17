import { AgendaRepository } from "../../../src/repositories/agenda.repository";
import {
  buscarAgenda,
  loadAgendaDoProfessor,
} from "../../../src/services/agendas/buscarAgenda";
import { updateAgendaService } from "../../../src/services/agendas/updateAgenda";
import { enviarNotificacao } from "../../../src/services/notificacoes/enviarNotificacao";
import { IUsuario } from "../../../src/types/usuarios";

jest.mock("../../../src/repositories/agenda.repository", () => ({
  AgendaRepository: { updateOne: jest.fn() },
}));
jest.mock("../../../src/services/agendas/buscarAgenda");
jest.mock("../../../src/services/notificacoes/enviarNotificacao");

it("editar agenda já enviada não notifica nem altera a data do primeiro envio", async () => {
  const agenda = { _id: "ag1", enviadaEm: new Date("2026-12-16T18:00:00Z") };
  (loadAgendaDoProfessor as jest.Mock).mockResolvedValue({
    agenda,
    crianca: { responsaveis: [{ usuarioId: "u1" }] },
  });
  (buscarAgenda as jest.Mock).mockResolvedValue(agenda);

  await updateAgendaService({ _id: "p1" } as IUsuario, "ag1", {
    observacoes: "dormiu bem",
  });

  const [, alteracao] = (AgendaRepository.updateOne as jest.Mock).mock.calls[0];
  expect(alteracao.$set.observacoes).toBe("dormiu bem");
  expect(alteracao.$set).not.toHaveProperty("enviadaEm");
  expect(enviarNotificacao).not.toHaveBeenCalled();
});
