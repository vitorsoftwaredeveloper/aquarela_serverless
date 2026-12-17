import { APIGatewayProxyResult } from "aws-lambda";
import { withErrorHandling } from "../../middlewares/errorHandler";
import { requireRole } from "../../middlewares/roleGuard";
import { validateBody } from "../../middlewares/validate";
import { moverCriancaTurmaSchema } from "../../schemas/criancas/moverCriancaTurma.schema";
import { vincularCriancaTurma } from "../../services/shared/vincularCriancaTurma";
import { sendSuccessResponse } from "../../utils/http";

export const execute = withErrorHandling(
  requireRole("admin", "coordenacao")(async (event): Promise<APIGatewayProxyResult> => {
    const payload = validateBody(moverCriancaTurmaSchema, event.body);

    const crianca = await vincularCriancaTurma(
      event.pathParameters.id,
      payload.turmaId,
    );

    return sendSuccessResponse(crianca);
  }),
);
