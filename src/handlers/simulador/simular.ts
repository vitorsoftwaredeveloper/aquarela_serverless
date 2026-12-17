import { APIGatewayProxyResult } from "aws-lambda";
import { withErrorHandling } from "../../middlewares/errorHandler";
import { requireQuery } from "../../middlewares/validate";
import { simularMensalidadeService } from "../../services/simulador/simularMensalidade";
import { sendSuccessResponse } from "../../utils/http";
import { httpError, STATUS_CODE } from "../../utils/errors";

export const execute = withErrorHandling(
  async (event): Promise<APIGatewayProxyResult> => {
    const query = requireQuery(event.queryStringParameters, "plano", "meses");

    const meses = Number(query.meses);
    if (!Number.isInteger(meses) || meses < 1) {
      throw httpError(
        STATUS_CODE.BAD_REQUEST,
        "BAD_REQUEST",
        "Parâmetro meses deve ser um inteiro positivo.",
      );
    }

    const resultado = await simularMensalidadeService(query.plano, meses);

    return sendSuccessResponse(resultado);
  },
);
