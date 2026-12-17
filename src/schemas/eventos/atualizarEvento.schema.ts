import { tornarOpcionais } from "../shared/tornarOpcionais";
import { criarEventoSchema } from "./criarEvento.schema";

export const atualizarEventoSchema = tornarOpcionais(criarEventoSchema);
