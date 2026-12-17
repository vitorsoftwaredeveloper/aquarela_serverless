import { JSONSchemaType } from "ajv";
import {
  IAtualizarFotosPayload,
  MAX_FOTOS_POR_EVENTO,
} from "../../types/eventos";

const fotoAtualizacaoSchema = {
  type: "object",
  properties: {
    key: { type: "string", minLength: 1 },
    legenda: { type: "string", nullable: true },
    ordem: { type: "number", minimum: 0 },
  },
  required: ["key", "ordem"],
  additionalProperties: false,
} as const;

export const atualizarFotosEventoSchema: JSONSchemaType<IAtualizarFotosPayload> =
  {
    type: "object",
    properties: {
      fotos: {
        type: "array",
        items: fotoAtualizacaoSchema,
        minItems: 1,
        maxItems: MAX_FOTOS_POR_EVENTO,
      },
    },
    required: ["fotos"],
    additionalProperties: false,
  };
