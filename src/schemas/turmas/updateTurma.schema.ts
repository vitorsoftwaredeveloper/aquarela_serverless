import { tornarOpcionais } from "../shared/tornarOpcionais";
import { createTurmaSchema } from "./createTurma.schema";

export const updateTurmaSchema = tornarOpcionais(createTurmaSchema);
