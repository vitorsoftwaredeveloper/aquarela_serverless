import { tornarOpcionais } from "../shared/tornarOpcionais";
import { createDespesaSchema } from "./createDespesa.schema";

export const updateDespesaSchema = tornarOpcionais(createDespesaSchema);
