import Ajv, { JSONSchemaType } from "ajv";
import addFormats from "ajv-formats";
import { httpError, STATUS_CODE } from "../utils/errors";

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

const parseRequestBody = (body: string | null | undefined): any => {
  if (!body) {
    throw httpError(
      STATUS_CODE.BAD_REQUEST,
      "BAD_REQUEST",
      "Corpo da requisição vazio.",
    );
  }

  try {
    return JSON.parse(body);
  } catch {
    throw httpError(STATUS_CODE.BAD_REQUEST, "BAD_REQUEST", "JSON inválido.");
  }
};

export const validateBody = <T>(
  schema: JSONSchemaType<T>,
  body: string | null | undefined,
): T => {
  const data = parseRequestBody(body);
  const validateFn = ajv.compile<T>(schema);
  const valid = validateFn(data);

  if (!valid) {
    throw httpError(
      STATUS_CODE.BAD_REQUEST,
      "VALIDATION_ERROR",
      "Erro de validação.",
      validateFn.errors,
    );
  }

  return data as T;
};

const listaEmPortugues = new Intl.ListFormat("pt-BR");

export const requireQuery = <K extends string>(
  query: Record<string, string | undefined> | null | undefined,
  ...obrigatorios: K[]
): Record<string, string | undefined> & Record<K, string> => {
  const parametros = query ?? {};

  if (obrigatorios.some((nome) => !parametros[nome])) {
    const nomes = listaEmPortugues.format(obrigatorios);
    throw httpError(
      STATUS_CODE.BAD_REQUEST,
      "BAD_REQUEST",
      obrigatorios.length === 1
        ? `Parâmetro ${nomes} é obrigatório.`
        : `Parâmetros ${nomes} são obrigatórios.`,
    );
  }

  return parametros as Record<string, string | undefined> & Record<K, string>;
};
