import { APIGatewayProxyResult } from "aws-lambda";
import { paraHttpError, STATUS_CODE } from "./errors";

export const sendErrorResponse = (error: unknown): APIGatewayProxyResult => {
  const { statusCode, code, message, details } = paraHttpError(error);

  return {
    statusCode,
    body: JSON.stringify({
      error: { code, message, ...(details ? { details } : {}) },
    }),
  };
};

export const sendSuccessResponse = (
  data?: unknown,
  statusCode: number = STATUS_CODE.SUCCESS,
): APIGatewayProxyResult => ({
  statusCode,
  body: statusCode === STATUS_CODE.NO_CONTENT
    ? ""
    : JSON.stringify(data === undefined ? {} : { data }),
});
