import { tornarOpcionais } from "../shared/tornarOpcionais";
import { createCriancaSchema } from "./createCrianca.schema";

export const updateCriancaSchema = tornarOpcionais(createCriancaSchema, [
  "cpf",
  "turmaId",
  "consentimentoLgpd",
]);
