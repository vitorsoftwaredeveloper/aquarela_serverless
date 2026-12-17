import { tornarOpcionais } from "../shared/tornarOpcionais";
import { createAvisoSchema } from "./createAviso.schema";

export const updateAvisoSchema = tornarOpcionais(createAvisoSchema);
