import { JSONSchemaType } from "ajv";

export const tornarOpcionais = <T, K extends keyof T & string = never>(
  schema: JSONSchemaType<T>,
  camposDeFora: K[] = [],
) => {
  const regras: [string, object][] = Object.entries(schema.properties);
  const obrigatorios: string[] = schema.required ?? [];

  return {
    type: "object",
    properties: Object.fromEntries(
      regras
        .filter(([campo]) => !(camposDeFora as string[]).includes(campo))
        .map(([campo, regra]) => [
          campo,
          obrigatorios.includes(campo) ? regra : { ...regra, nullable: true },
        ]),
    ),
    required: [],
    additionalProperties: false,
  } as unknown as JSONSchemaType<Partial<Omit<T, K>>>;
};
