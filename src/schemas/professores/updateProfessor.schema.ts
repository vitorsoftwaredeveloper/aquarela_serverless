import { tornarOpcionais } from "../shared/tornarOpcionais";
import { createProfessorSchema } from "./createProfessor.schema";

export const updateProfessorSchema = tornarOpcionais(createProfessorSchema, [
  "cpf",
]);
