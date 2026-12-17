import { JSONSchemaType } from "ajv";
import { MAX_ANEXOS } from "../../types/anexos";
import {
  ICreateMensagemPayload,
  TAMANHO_MAXIMO_MENSAGEM,
} from "../../types/mensagens";
import { anexoSchema } from "../shared/anexo.schema";

export const createMensagemSchema: JSONSchemaType<ICreateMensagemPayload> = {
  type: "object",
  properties: {
    criancaId: { type: "string", minLength: 1 },
    corpo: { type: "string", minLength: 1, maxLength: TAMANHO_MAXIMO_MENSAGEM },
    anexos: {
      type: "array",
      items: anexoSchema,
      maxItems: MAX_ANEXOS,
      nullable: true,
    },
  },
  required: ["criancaId", "corpo"],
  additionalProperties: false,
};
