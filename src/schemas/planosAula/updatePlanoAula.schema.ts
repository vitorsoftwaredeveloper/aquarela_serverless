import { tornarOpcionais } from "../shared/tornarOpcionais";
import { createPlanoAulaSchema } from "./createPlanoAula.schema";

export const updatePlanoAulaSchema = tornarOpcionais(createPlanoAulaSchema);
