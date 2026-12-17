import { JSONSchemaType } from "ajv";
import { ICreateUsuarioPayload } from "../../types/usuarios";
import { ROLES } from "../../types/auth";

export const createUsuarioSchema: JSONSchemaType<ICreateUsuarioPayload> = {
  type: "object",
  properties: {
    nome: { type: "string", minLength: 3 },
    email: { type: "string", format: "email" },
    papel: { type: "string", enum: ROLES },
    telefone: { type: "string", nullable: true },
  },
  required: ["nome", "email", "papel"],
  additionalProperties: false,
};
