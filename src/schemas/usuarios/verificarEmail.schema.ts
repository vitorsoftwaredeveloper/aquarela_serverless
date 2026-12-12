import { JSONSchemaType } from "ajv";
import { IVerificarEmailPayload } from "../../types/usuarios";

export const verificarEmailSchema: JSONSchemaType<IVerificarEmailPayload> = {
  type: "object",
  properties: {
    email: { type: "string", format: "email" },
    contexto: { type: "string", enum: ["professor", "usuario", "responsavel"] },
  },
  required: ["email", "contexto"],
  additionalProperties: false,
};
