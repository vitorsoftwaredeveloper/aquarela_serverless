import { tornarOpcionais } from "../shared/tornarOpcionais";
import { createUsuarioSchema } from "./createUsuario.schema";

export const updateUsuarioSchema = tornarOpcionais(createUsuarioSchema, [
  "email",
]);
