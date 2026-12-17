import { tornarOpcionais } from "../shared/tornarOpcionais";
import { createAgendaSchema } from "./createAgenda.schema";

export const updateAgendaSchema = tornarOpcionais(createAgendaSchema, [
  "criancaId",
  "data",
]);
