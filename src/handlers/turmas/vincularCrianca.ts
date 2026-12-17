import { APIGatewayProxyResult } from "aws-lambda";
import { withErrorHandling } from "../../middlewares/errorHandler";
import { requireRole } from "../../middlewares/roleGuard";
import { validateBody } from "../../middlewares/validate";
import { vincularCriancaSchema } from "../../schemas/turmas/vincularCrianca.schema";
import { vincularCriancaTurma } from "../../services/shared/vincularCriancaTurma";
import { sendSuccessResponse } from "../../utils/http";

export const execute = withErrorHandling(
  requireRole("admin", "coordenacao")(async (event): Promise<APIGatewayProxyResult> => {
    const payload = validateBody(vincularCriancaSchema, event.body);

    const crianca = await vincularCriancaTurma(
      payload.criancaId,
      event.pathParameters.id,
    );

    return sendSuccessResponse(crianca);
  }),
);
