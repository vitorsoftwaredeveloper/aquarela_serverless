import { JSONSchemaType } from "ajv";
import {
  IAdicionarFotosPayload,
  MAX_FOTOS_POR_EVENTO,
} from "../../types/eventos";
import { anexoSchema } from "../shared/anexo.schema";

const fotoSchema = {
  ...anexoSchema,
  properties: {
    ...anexoSchema.properties,
    legenda: { type: "string", nullable: true },
  },
} as const;

export const adicionarFotosEventoSchema: JSONSchemaType<IAdicionarFotosPayload> =
  {
    type: "object",
    properties: {
      fotos: {
        type: "array",
        items: fotoSchema,
        minItems: 1,
        maxItems: MAX_FOTOS_POR_EVENTO,
      },
    },
    required: ["fotos"],
    additionalProperties: false,
  };
