export const STATUS_CODE = {
  SUCCESS: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
};

const DUPLICATE_KEY_ERROR_CODE = 11000;

export interface HttpErrorShape {
  statusCode: number;
  code: string;
  message: string;
  details?: unknown;
}

export class HttpError extends Error implements HttpErrorShape {
  statusCode: number;
  code: string;
  details?: unknown;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export const httpError = (
  statusCode: number,
  code: string,
  message: string,
  details?: unknown,
): HttpError => new HttpError(statusCode, code, message, details);

export const emailEmUsoError = (): HttpError =>
  httpError(
    STATUS_CODE.CONFLICT,
    "EMAIL_IN_USE",
    "Já existe um usuário com este email.",
  );

export const isDuplicateKeyError = (error: unknown): boolean =>
  (error as { code?: unknown } | null)?.code === DUPLICATE_KEY_ERROR_CODE;

const isIdMalformado = (error: unknown): boolean => {
  const { name, kind } = (error ?? {}) as { name?: unknown; kind?: unknown };
  return name === "CastError" && kind === "ObjectId";
};

export const paraHttpError = (error: unknown): HttpError => {
  if (error instanceof HttpError) return error;

  if (isIdMalformado(error)) {
    return httpError(
      STATUS_CODE.BAD_REQUEST,
      "ID_INVALIDO",
      "Identificador inválido.",
    );
  }

  return httpError(
    STATUS_CODE.INTERNAL_SERVER_ERROR,
    "INTERNAL_SERVER_ERROR",
    "Algo deu errado do nosso lado. Tente de novo em instantes.",
  );
};

export const exigirEncontrado = <T>(
  registro: T | null | undefined,
  mensagem: string,
  code = "NOT_FOUND",
): T => {
  if (!registro) throw httpError(STATUS_CODE.NOT_FOUND, code, mensagem);
  return registro;
};
