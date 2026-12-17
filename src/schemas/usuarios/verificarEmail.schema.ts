import { JSONSchemaType } from "ajv";
import {
  CONTEXTOS_EMAIL,
  IVerificarEmailPayload,
} from "../../types/usuarios";

export const verificarEmailSchema: JSONSchemaType<IVerificarEmailPayload> = {
  type: "object",
  properties: {
    email: { type: "string", format: "email" },
    contexto: { type: "string", enum: CONTEXTOS_EMAIL },
  },
  required: ["email", "contexto"],
  additionalProperties: false,
};
