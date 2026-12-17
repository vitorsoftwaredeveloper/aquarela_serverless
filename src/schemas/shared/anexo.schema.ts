export const anexoSchema = {
  type: "object",
  properties: {
    key: { type: "string", minLength: 1 },
    nome: { type: "string", minLength: 1 },
    contentType: { type: "string", minLength: 1 },
    tamanho: { type: "number", exclusiveMinimum: 0 },
  },
  required: ["key", "nome", "contentType", "tamanho"],
  additionalProperties: false,
} as const;
