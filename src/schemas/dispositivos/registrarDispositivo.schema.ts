import { JSONSchemaType } from "ajv";
import {
  IRegistrarDispositivoPayload,
  PLATAFORMAS_DISPOSITIVO,
} from "../../types/dispositivos";

export const registrarDispositivoSchema: JSONSchemaType<IRegistrarDispositivoPayload> = {
  type: "object",
  properties: {
    token: { type: "string", minLength: 10 },
    plataforma: { type: "string", enum: PLATAFORMAS_DISPOSITIVO },
    instalado: { type: "boolean", nullable: true },
  },
  required: ["token", "plataforma"],
  additionalProperties: false,
};
